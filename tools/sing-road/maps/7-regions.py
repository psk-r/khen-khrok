# วัดเส้นทางที่เสนอทุกภาค: หาเส้นทางบนถนนจริง (Overture) จากจุดเริ่มถึงจุดจบ แล้วนับโค้ง ความชันจากความสูง Copernicus 30 ม.
# python3 7-regions.py   ได้ regions.json และ <ชื่อ>.road.json   ใส่ชื่อด่านต่อท้ายเพื่อวัดเฉพาะด่านนั้น
import sys,json,importlib.util,os,numpy as np,collections,concurrent.futures as cf
HERE=os.path.dirname(os.path.abspath(__file__));sys.path.insert(0,HERE)
import route as R
from scipy.ndimage import gaussian_filter1d as gf
src=open(HERE+'/3-measure.py').read();ns={'__file__':HERE+'/3-measure.py'};exec(src[:src.index("O=json.load(open('routes.json'))")],ns)
W={**R.W,'motorway':1,'residential':2.2,'living_street':2.6,'service':3.2}
# ชื่อ: (จุดเริ่ม, จุดจบ, ช่วงที่เอา กม. (ลบ = เอาท้ายเส้นทาง), กว้างเลน)
P={
'angkhang':((19.8020,99.1671),(19.9020,99.0420),None,2.9),'luangthang':((19.9043,100.2918),(19.8681,100.3385),None,2.8),'phuchifa':((19.7000,100.4200),(19.8414,100.4414),None,3),'doichang':((19.7750,99.6200),(19.8111,99.5568),-16,2.6),'pai':((19.3692,98.4300),(19.5257,98.2719),'peak',3.1),'doitung':((20.2700,99.8570),(20.3245,99.8329),None,2.9),
'khaokho':((16.7893,101.0508),(16.6395,100.9965),None,3),'ayutthaya':((14.3531,100.5894),(14.3432,100.5418),None,3.1),'sukhothai':((17.0087,99.8230),(17.0172,99.7040),None,3.2),'khundan':((14.2131,101.2150),(14.3127,101.3189),None,3.1),'bkk':((13.7668,100.5105),(13.7529,100.4942),None,3.1),
'chon':((13.3350,100.9450),(13.3900,100.9850),None,3.2),'pattaya':((12.9509,100.8875),(12.9203,100.8667),None,3),'burapha':((12.6045,101.8763),(12.5332,101.9426),None,3),'rayong':((12.6214,101.4275),(12.6280,101.6150),None,3),'kohchang':((12.1414,102.2802),(11.9710,102.3130),None,2.9),'prachin':((14.1343,101.3776),(14.3668,101.4056),-30,3),
'sangkhla':((14.7437,98.6329),(15.1371,98.4561),-30,3.1),'srinakarin':((14.0840,99.3982),(14.3900,99.1400),-30,3.1),'musoe':((16.8747,99.1000),(16.7579,98.9158),-22,3.2),'umphang':((16.3000,98.8500),(16.0180,98.8618),-25,2.9),'suanphueng':((13.5433,99.3400),(13.5261,99.2402),None,3),'prachuap':((11.8580,99.8116),(11.7701,99.7952),None,3),
'khaoyai':((14.5081,101.3788),(14.4385,101.3720),None,3),'phuruea':((17.4547,101.3631),(17.5086,101.3483),None,2.9),'chiangkhan':((17.8980,101.6600),(18.0227,101.8828),None,3),'nakhonphanom':((17.3873,104.7934),(17.4817,104.7300),None,3),'phataem':((15.3173,105.4934),(15.4000,105.5080),None,3),'phanomrung':((14.4982,102.9835),(14.5320,102.9400),None,2.9),
'phuket':((7.8200,98.2990),(7.7628,98.3063),None,2.9),'khanom':((9.0107,99.9210),(9.2053,99.8764),None,2.9),'samet':((8.3857,98.4400),(8.2400,98.4460),None,2.9),'ekachai':((7.7798,100.1222),(7.7778,100.3106),None,3.1),'betong':((5.7717,101.0717),(5.9364,101.1864),None,3),'samui':((9.5338,99.9355),(9.4600,100.0420),None,3)}
def graph(k):R.W=W;return R.graph(k)
def one(k):
    import pyarrow.parquet as pq
    s,e,cut,lw=P[k];zone=32648 if s[1]>=102 else 32647;R.T=R.Transformer.from_crs(4326,zone,always_xy=True);ns['INV']=R.Transformer.from_crs(zone,4326,always_xy=True)
    G=graph(k);a,b,p,C=R.path(G,s,e)
    if not p:return k,{'err':'no path','a':a,'b':b}
    X=np.array([R.T.transform(*q) for q in p]);S=np.r_[0,np.hypot(*np.diff(X,axis=0).T).cumsum()];off=[round(float(np.hypot(*(np.array(R.T.transform(q[1],q[0]))-x)))) for q,x in((s,X[0]),(e,X[-1]))]
    f0,f1=0,len(X)
    if cut=='peak':   # 10 กม. สุดท้ายก่อนถึงจุดสูงสุดของเส้นนี้
        f1=int(gf(ns['heights'](X),2).argmax())+1;f0=int(np.searchsorted(S,S[f1-1]-10000));cut=None
    if cut and S[-1]>abs(cut)*1000:
        if cut<0:f0=int(np.searchsorted(S,S[-1]+cut*1000))
        else:f1=int(np.searchsorted(S,cut*1000))+1
    X=X[f0:f1];S=S[f0:f1]-S[f0];C=C[f0:f1-1];cl=collections.Counter()
    for n,(c,_) in enumerate(C):cl[c]+=S[n+1]-S[n]
    rows={r['id']:r for r in pq.read_table(f'raw/{k}.parquet',columns=['id','sources','routes','names']).to_pylist()};ids=[i for _,i in C];refs=collections.Counter();ways=[]
    for n,i in enumerate(ids):
        r=rows[i];q=[x['ref'] for x in (r['routes'] or []) if x.get('ref')] or [((r['names'] or {}).get('primary') or '-')];refs[q[0]]+=S[n+1]-S[n];w=[x['record_id'].split('@')[0][1:] for x in r['sources'] if (x['record_id'] or '').startswith('w')];ways.append([w[0] if w else '',float(S[n+1]-S[n])])
    Q=ns['even'](ns['spline'](X),1);Q=np.c_[gf(Q[:,0],3,mode='nearest'),gf(Q[:,1],3,mode='nearest')];tot=float(np.hypot(*np.diff(Q,axis=0).T).sum());Q=ns['even'](Q,6);st=tot/(len(Q)-1);h=gf(np.maximum(ns['heights'](Q),0),14,mode='nearest');c=ns['curves'](Q)
    n=int(round(200/st));g=(h[n:]-h[:-n])/(n*st);hp=[x for x in c if x[3]>=120 and x[4]<=30];lo,la=ns['INV'].transform(Q[:,0],Q[:,1]);kk=np.abs(np.gradient(np.unwrap(np.arctan2(*np.diff(Q,axis=0).T[::-1])))/st);kk=np.r_[kk,kk[-1]];l=lw*(1+.13*gf(np.clip((kk-1/40)/(1/18-1/40),0,1),2,mode='nearest'));x0,y0=Q.mean(0)
    json.dump({'step':st,'road':[[round(float(x-x0),2),round(float(y0-y),2),round(float(z),2),round(float(w),2),0,0] for (x,y),z,w in zip(Q,h,l)]},open(k+'.road.json','w'))
    return k,{'km':round(tot/1000,2),'h':[round(float(h[0])),round(float(h[-1])),round(float(h.max()))],'up':round(float(np.clip(np.diff(h),0,None).sum())),'avg':round(float(h[-1]-h[0])/tot*100,1),'max200':round(float(g.max())*100,1),'curves':len(c),'L':sum(bool(x[2]>0) for x in c),'R':sum(bool(x[2]<0) for x in c),'hair':len(hp),'rmin':round(float(min([x[4] for x in c] or [999])),1),'ends':[[round(float(la[i]),4),round(float(lo[i]),4)] for i in(0,-1)],'snap':off,'cls':{a:round(b/1000,1) for a,b in cl.most_common()},'refs':[[a,round(b/1000,1)] for a,b in refs.most_common(4)],'ways':ways}
if __name__=='__main__':
    want=sys.argv[1:] or list(P);O=json.load(open('regions.json')) if os.path.exists('regions.json') else {}
    with cf.ProcessPoolExecutor(3) as ex:
        for k,d in ex.map(one,want):O[k]=d;print(k,{a:b for a,b in d.items() if a!='ways'},flush=True)
    json.dump(O,open('regions.json','w'),ensure_ascii=False)
