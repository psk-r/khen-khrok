import pyarrow.parquet as pq,shapely,heapq,collections,numpy as np,json,sys
from pyproj import Transformer
T=Transformer.from_crs(4326,32647,always_xy=True)
# start(lat,lon), end
J={'tubberk':[((16.8846,101.235),(16.8784,101.1111))],
'phukha':[((19.178,100.915),(19.2000,101.0800))],
'inthanon':[((18.4965,98.6712),(18.5887,98.4868)),((18.4250,98.6760),(18.5887,98.4868))],
'namdang':[((19.13,98.90),(19.30,98.60))]}
W={'trunk':1,'primary':1,'secondary':1,'tertiary':1.15,'unclassified':1.6}
def graph(k):
    G=collections.defaultdict(list)
    for r in pq.read_table(f'raw/{k}.parquet').to_pylist():
        if r['subtype']!='road' or r['class'] not in W:continue
        c=[tuple(round(v,7) for v in p) for p in shapely.from_wkb(r['geometry']).coords];P=[T.transform(*p) for p in c]
        for i in range(len(c)-1):
            d=np.hypot(P[i][0]-P[i+1][0],P[i][1]-P[i+1][1]);G[c[i]].append((c[i+1],d*W[r['class']],r['class'],r['id']));G[c[i+1]].append((c[i],d*W[r['class']],r['class'],r['id']))
    return G
def path(G,a,b):
    nr=lambda la,lo:min(G,key=lambda p:(p[0]-lo)**2+(p[1]-la)**2);a,b=nr(*a),nr(*b);D={a:0};pv={};h=[(0,a)]
    while h:
        d,u=heapq.heappop(h)
        if u==b:break
        if d>D[u]:continue
        for v,w,c,i in G[u]:
            if d+w<D.get(v,1e18):D[v]=d+w;pv[v]=(u,c,i);heapq.heappush(h,(d+w,v))
    if b not in pv:return a,b,None,None
    p=[b];C=[]
    while p[-1]!=a:u,c,i=pv[p[-1]];p.append(u);C.append((c,i))
    return a,b,p[::-1],C[::-1]
if __name__=='__main__':
  import rasterio
  for k,js in J.items():
    G=graph(k)
    for s,e in js:
        a,b,p,C=path(G,s,e)
        if not p:print(k,'no path',a,b);continue
        X=np.array([T.transform(*q) for q in p]);L=np.hypot(*np.diff(X,axis=0).T);S=np.r_[0,L.cumsum()]
        def z(lo,la):
            f=f"raw/N{int(la)}_00_E{int(lo):03d}.tif"
            with rasterio.open(f) as r:return next(r.sample([(lo,la)]))[0]
        print('##',k,a,b,'km',round(S[-1]/1000,2),'cls',{c:round(sum(l for l,(x,_) in zip(L,C) if x==c)/1000,1) for c in set(x for x,_ in C)})
        for d in np.linspace(0,S[-1],14):
            i=min(np.searchsorted(S,d),len(p)-1);print('  ',round(S[i]/1000,1),f'{p[i][1]:.4f},{p[i][0]:.4f}',round(float(z(*p[i]))),C[min(i,len(C)-1)][0])
