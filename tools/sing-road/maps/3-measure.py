import os,json,sys,numpy as np,collections,importlib.util
from scipy.ndimage import gaussian_filter1d as gf,map_coordinates,gaussian_filter,uniform_filter1d as uf
import rasterio
from rasterio.transform import rowcol
import route as R
HERE=os.path.dirname(os.path.abspath(__file__))
INV=R.Transformer.from_crs(32647,4326,always_xy=True)
src=open(os.path.join(HERE,'..','4-road.py')).read();ns={'np':np};i=src.index('def even');j=src.index('R=even(spline');exec(src[i:j],ns);even,spline=ns['even'],ns['spline']
def curves(X,st=3):
    Q=even(X,st);a=np.unwrap(np.arctan2(*np.diff(Q,axis=0).T[::-1]));a=gf(a,2,mode='nearest');k=np.gradient(a)/st
    out=[];i=0;n=len(k);on=np.abs(k)>1/150
    while i<n:
        if not on[i]:i+=1;continue
        s=np.sign(k[i]);j=i
        while j<n and on[j] and np.sign(k[j])==s:j+=1
        d=abs(k[i:j].sum()*st)*57.3
        if d>=20:out.append((i*st,j*st,s,d,1/np.abs(k[i:j]).max()))
        i=j
    m=[]   # โค้งทิศเดียวกันที่ห่างกันไม่ถึง 20 ม. นับเป็นโค้งเดียว
    for c in out:
        if m and m[-1][2]==c[2] and c[0]-m[-1][1]<20:p=m[-1];m[-1]=(p[0],c[1],p[2],p[3]+c[3],min(p[4],c[4]))
        else:m.append(c)
    return m
DEM={}
def heights(X):
    lo,la=INV.transform(X[:,0],X[:,1]);h=np.zeros(len(X))
    for t in {(int(a),int(b)) for a,b in zip(la,lo)}:
        if t not in DEM:
            r=rasterio.open(f'raw/N{t[0]:02d}_00_E{t[1]:03d}.tif');DEM[t]=(gaussian_filter(r.read(1).astype(float),.6),~r.transform)
        m=(la.astype(int)==t[0])&(lo.astype(int)==t[1]);A,inv=DEM[t];c,w=inv*(lo[m],la[m]);h[m]=map_coordinates(A,[w-.5,c-.5],order=1,mode='nearest')
    return h
O=json.load(open('routes.json'));res={}
if len(sys.argv)>1:res=json.load(open("res.json"))
for k,CUT in [('suthep',None),('tubberk',17400),('phukha',27100),('inthanon',None),("namdang",None)]:
    if len(sys.argv)>1 and k!=sys.argv[1]:continue
    if k=='suthep':
        m=json.load(open(os.path.join(HERE,'../../../public/sing-doi/suthep/map.json')));r=np.array(m['road']);P=r[:,:2]*[1,-1];h=r[:,2];st=m['step'];lanes=m['lanes'];road=m['road'];tot=st*(len(P)-1);ends=None;tg=None
    else:
        o=O[k];X=np.array([R.T.transform(*q) for q in o['ll']]);S=np.r_[0,np.hypot(*np.diff(X,axis=0).T).cumsum()];f0=0
        if CUT:f0=np.searchsorted(S,S[-1]-CUT);X=X[f0:];S=S[f0:]-S[f0]
        P=even(spline(X),1);P=np.c_[gf(P[:,0],3,mode='nearest'),gf(P[:,1],3,mode='nearest')];tot=np.hypot(*np.diff(P,axis=0).T).sum();P=even(P,6);st=tot/(len(P)-1);h=gf(heights(P),14,mode='nearest')
        w=json.load(open(k+'.w.json'));tg=collections.Counter();C=o['C'][f0:]
        for n,(c,i) in enumerate(C):
            L=S[n+1]-S[n];v=w.get(o['way'][i][0][0].split('@')[0][1:]) or {};tg[(v.get('ref'),v.get('lanes'),v.get('width'),v.get('surface'),v.get('lanes:forward'))]+=L
        u=2 if 0 else 1;lo,la=INV.transform(P[[0,-1],0],P[[0,-1],1]);ends=[(round(a,4),round(b,4)) for a,b in zip(la,lo)]
        kk=np.abs(np.gradient(np.unwrap(np.arctan2(*np.diff(P,axis=0).T[::-1])))/st);kk=np.r_[kk,kk[-1]];LW={'inthanon':3.25,'tubberk':3.0}.get(k,3.1)
        lw=LW*(1+.13*gf(np.clip((kk-1/40)/(1/18-1/40),0,1),2,mode='nearest'));cx,cy=P.mean(0);road=[[round(float(x-cx),2),round(float(cy-y),2),round(float(z),2),round(float(l),2),0,0] for (x,y),z,l in zip(P,h,lw)]
    c=curves(P);n=int(round(200/st));g=(h[n:]-h[:-n])/(n*st);up=np.clip(np.diff(h),0,None).sum();hp=[x for x in c if x[3]>=120 and x[4]<=30]
    d={'km':round(tot/1000,2),'h':[round(float(h[0])),round(float(h[-1])),round(float(h.max()))],'net':round(float(h[-1]-h[0])),'up':round(float(up)),'avg':round(float(h[-1]-h[0])/tot*100,1),'max200':round(float(g.max())*100,1),'min200':round(float(g.min())*100,1),'curves':len(c),'L':sum(x[2]>0 for x in c),'R':sum(x[2]<0 for x in c),'hair':len(hp),'rmin':round(min(x[4] for x in c),1),'perkm':round(len(c)/tot*1000,1),'ends':ends}
    print(k,d);tg and print('   ',[(a,round(b/1000,1)) for a,b in tg.most_common()]);json.dump({'step':st,'road':road},open(f'{k}.road.json','w'));res[k]=d
json.dump(res,open('res.json','w'),default=float)
