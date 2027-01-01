import pyarrow.parquet as pq,shapely,heapq,json,collections,numpy as np
from pyproj import Transformer
T=Transformer.from_crs(4326,32647,always_xy=True)
t=pq.read_table('seg.parquet').to_pylist();G=collections.defaultdict(list)
W={'secondary':1,'tertiary':1.5,'primary':1,'unclassified':3}
for r in t:
    if r['subtype']!='road' or r['class'] not in W: continue
    c=[tuple(round(v,7) for v in p) for p in shapely.from_wkb(r['geometry']).coords];P=[T.transform(*p) for p in c]
    for i in range(len(c)-1):
        d=np.hypot(P[i][0]-P[i+1][0],P[i][1]-P[i+1][1])*W[r['class']];G[c[i]].append((c[i+1],d));G[c[i+1]].append((c[i],d))
nr=lambda lo,la:min(G,key=lambda p:(p[0]-lo)**2+(p[1]-la)**2)
a,b=nr(98.9459,18.8128),nr(98.9200,18.8042);D={a:0};pv={};h=[(0,a)]
while h:
    d,u=heapq.heappop(h)
    if u==b:break
    if d>D[u]:continue
    for v,w in G[u]:
        if d+w<D.get(v,1e18):D[v]=d+w;pv[v]=u;heapq.heappush(h,(d+w,v))
p=[b]
while p[-1]!=a:p.append(pv[p[-1]])
p=p[::-1];X=np.array([T.transform(*q) for q in p]);print(a,b,len(p),'len',np.hypot(*np.diff(X,axis=0).T).sum());np.save('route.npy',X)
