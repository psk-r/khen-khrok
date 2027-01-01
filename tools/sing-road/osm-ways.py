"""อ่านป้ายกำกับของถนนตามเลข id จาก planet-latest.osm.pbf บน S3 โดยค้นแบบแบ่งครึ่ง โหลดเฉพาะก้อนที่ต้องใช้
python3 osm-ways.py <ไฟล์ผล.json> <id> <id> ..."""
import sys,json,zlib,re,urllib.request,concurrent.futures as cf,threading
U='https://osm-pds.s3.amazonaws.com/planet-latest.osm.pbf'
def get(a,n):
    for t in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(U,headers={'Range':f'bytes={a}-{a+n-1}'}),timeout=40) as r:return r.read(),int(r.headers['Content-Range'].split('/')[1])
        except Exception as e:
            if t==3:raise
def vi(b,i):
    r=s=0
    while 1:
        c=b[i];i+=1;r|=(c&127)<<s;s+=7
        if c<128:return r,i
def fields(b):
    i=0
    while i<len(b):
        k,i=vi(b,i);w=k&7
        if w==0:v,i=vi(b,i)
        elif w==2:n,i=vi(b,i);v=b[i:i+n];i+=n
        elif w==5:v=b[i:i+4];i+=4
        elif w==1:v=b[i:i+8];i+=8
        else:raise ValueError('wire')
        yield k>>3,v
def packed(b):
    i=0;o=[]
    while i<len(b):v,i=vi(b,i);o.append(v)
    return o
MARK=re.compile(rb'\x0a\x07OSMData\x18');cache={};lock=threading.Lock()
def block(off):   # ก้อนแรกที่เริ่มหลัง off -> (เริ่ม, จบ, ชนิด, id ต่ำ, id สูง, กลุ่ม, ตารางคำ)
    b,_=get(off,1<<18);n=1<<18
    while 1:
        m=MARK.search(b)
        if m:break
        x,_=get(off+n,1<<21);b+=x;n+=1<<21
    p=off+m.start();size,_i=vi(b,m.end());p2=off+_i
    with lock:
        if p in cache:return cache[p]
    raw=b[_i:_i+size]
    if len(raw)<size:raw+=get(p2+len(raw),size-len(raw))[0]
    d=None
    for f,v in fields(raw):
        if f==1:d=v
        if f==3:d=zlib.decompress(v)
    st=[];gr=[]
    for f,v in fields(d):
        if f==1:st=[x for k,x in fields(v) if k==1]
        if f==2:gr.append(v)
    kind=None;ways=[]
    for g in gr:
        for f,v in fields(g):
            if f in(1,2):kind='n';break
            if f==4:kind='r';break
            if f==3:kind='w';ways.append(v)
    ids=[next(x for k,x in fields(w) if k==1) for w in (ways[:1]+ways[-1:])] if kind=='w' else [0,0]
    r=(p,p2+size,kind,ids[0],ids[-1],ways,st)
    with lock:cache[p]=r
    return r
def pick(r,t):
    for w in r[5]:
        f=list(fields(w))
        if f[0][1]==t:
            k=next((packed(v) for a,v in f if a==2),[]);v=next((packed(x) for a,x in f if a==3),[]);return {r[6][a].decode():r[6][b].decode() for a,b in zip(k,v)}
def find(t):
    lo,hi=0,SIZE   # lo = ท้ายก้อนที่มาก่อนเป้าหมายเสมอ
    while hi-lo>100_000:
        mid=(lo+hi)//2;r=block(mid)
        if r[2]=='n' or r[2]=='w' and r[4]<t:lo=r[1]-1
        elif r[2]=='w' and r[3]<=t:return t,pick(r,t)
        else:hi=mid
    r=block(lo);return t,pick(r,t) if r[2]=='w' else None
SIZE=get(0,16)[1]
if __name__=='__main__':
    with cf.ThreadPoolExecutor(10) as ex:R=dict(ex.map(find,map(int,sys.argv[2:])))
    json.dump(R,open(sys.argv[1],'w'),ensure_ascii=False,indent=0);[print(k,{a:b for a,b in (v or {'':'ไม่พบ'}).items() if a not in('name','name:en','name:th')}) for k,v in R.items()]
