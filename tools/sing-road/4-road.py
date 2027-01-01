"""ทำแนวถนนใหม่จากจุดจริงของ OpenStreetMap โดยไม่เกลี่ยโค้งหักศอกทิ้ง และใส่จำนวนเลนจริง
python3 4-road.py <route.npy> <seg.parquet> <ways.json จาก osm-ways.py> ..."""
import sys,json,pathlib,numpy as np,shapely,pyarrow.parquet as pq
from scipy.ndimage import gaussian_filter1d as gf,map_coordinates,gaussian_filter
from pyproj import Transformer
O=pathlib.Path(__file__).resolve().parents[2]/'public/sing-doi/suthep';m=json.load(open(O/'map.json'));X=np.load(sys.argv[1]);cx,cy=m.setdefault('origin',[492978,2079023])   # จุดศูนย์ของแผนที่ (UTM 47N) ต้องคงเดิมให้ตรงกับ dem.bin และ sat.jpg
W={};[W.update({k:v for k,v in json.load(open(f)).items() if v}) for f in sys.argv[3:]]
def even(P,st):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];n=int(round(s[-1]/st));q=np.linspace(0,s[-1],n+1);return np.c_[np.interp(q,s,P[:,0]),np.interp(q,s,P[:,1])]
def spline(P,k=12):   # centripetal Catmull-Rom ผ่านทุกจุดจริง
    P=P[np.r_[True,np.hypot(*np.diff(P,axis=0).T)>.5]];Q=np.vstack([2*P[0]-P[1],P,2*P[-1]-P[-2]]);o=[]
    for i in range(len(Q)-3):
        p=Q[i:i+4];t=np.r_[0,np.cumsum(np.sqrt(np.hypot(*np.diff(p,axis=0).T)))];u=np.linspace(t[1],t[2],k,endpoint=False)[:,None];L=lambda a,b,ta,tb:(tb-u)/(tb-ta)*a+(u-ta)/(tb-ta)*b
        A=[L(p[j],p[j+1],t[j],t[j+1]) for j in range(3)];B=[L(A[j],A[j+1],t[j],t[j+2]) for j in range(2)];o.append(L(B[0],B[1],t[1],t[2]))
    return np.vstack(o+[P[-1:]])
R=even(spline(X),1);R=np.c_[gf(R[:,0],3,mode='nearest'),gf(R[:,1],3,mode='nearest')];ln=shapely.LineString(R);R=even(R,6);st=ln.length/(len(R)-1)
nx,ny,C=m['nx'],m['ny'],m['cell'];dem=np.fromfile(O/'dem.bin','<u2').reshape(ny,nx)/10;low=gaussian_filter(dem,.6);x=R[:,0]-cx;z=cy-R[:,1]
h=gf(map_coordinates(low,[(z-m['z0'])/C,(x-m['x0'])/C],order=1),14,mode='nearest');g=np.diff(h)/st
T=Transformer.from_crs(4326,32647,always_xy=True);raw=shapely.LineString(X);L=[]
for r in pq.read_table(sys.argv[2],columns=['subtype','class','geometry','sources']).to_pylist():
    if r['subtype']!='road' or r['class']!='secondary':continue
    G=shapely.transform(shapely.from_wkb(r['geometry']),lambda c:np.c_[T.transform(c[:,0],c[:,1])])
    if G.distance(raw)>1 or G.intersection(raw.buffer(2)).length<.6*G.length:continue
    for s in r['sources']:
        w=W.get(s['record_id'][1:].split('@')[0])
        if not w or 'lanes' not in w:continue
        a,b=s['between'] or (0,1);p,q=[ln.project(G.interpolate(f,normalized=True)) for f in(a,b)];n=int(w['lanes']);u,d=int(w.get('lanes:forward',n/2)),int(w.get('lanes:backward',n/2))
        if w.get('oneway')=='yes':u=d=n   # ถนนแยกทิศ: อีกฝั่งกว้างเท่ากัน
        if p>q:p,q,u,d=q,p,d,u
        L.append((p,u,d))
L.sort();lanes=[]
for p,u,d in L:
    if not lanes or lanes[-1][1:]!=[u,d]:lanes.append([round(p) if lanes else 0,u,d])
print('ยาว',round(ln.length),'สูง',h[0].round(),h.max().round(),'ชันสุด',(g.max()*100).round(1),'เลน',lanes,'ห่างจากจุดจริงสุด',round(max(shapely.Point(p).distance(ln) for p in X),2))
Q=even(R,3);a=np.unwrap(np.arctan2(*np.diff(Q,axis=0).T[::-1]));k=np.abs(a[2:]-a[:-2])/6;t=np.abs(a[10:]-a[:-10])*57.3;print('รัศมีแคบสุด',(1/k.max()).round(1),'จุดหักเกิน 90',(t>90).sum())
i=np.where(t>80)[0]*3;print('โค้งหักศอก (ม. จากจุดเริ่ม, องศาใน 30 ม.)',[(int(v[0]+15),int(t[v//3].max())) for v in np.split(i,np.where(np.diff(i)>40)[0]+1)])
from scipy.ndimage import uniform_filter1d as uf
s=np.arange(len(R))*st;pick=lambda i:np.array([[l for l in lanes if l[0]<=q][-1][i] for q in s],float)
u2,d2=[uf(np.clip(pick(i)-1,0,1),11,mode='nearest') for i in(1,2)]   # เลนที่สองของแต่ละฝั่ง 0..1 ค่อย ๆ แคบลงใน 60 ม.
hh=np.unwrap(np.arctan2(*np.diff(R,axis=0).T[::-1]));kk=np.abs(gf(np.gradient(hh)/st,1));kk=np.r_[kk,kk[-1]];lw=3.1*(1+.13*gf(np.clip((kk-1/40)/(1/18-1/40),0,1),2,mode='nearest'))   # เลนกว้าง 3.1 ม. โค้งแคบกว้างขึ้น
V=[(np.array(m['road'])[v][:2]) for v in m['views']];m['views']=[int(np.hypot(x-v[0],z-v[1]).argmin()) for v in V]
B=pathlib.Path(sys.argv[2]).with_name('bld.parquet')
if B.exists():   # เติมอาคารข้างถนนช่วงที่เพิ่มเข้ามา
    have={(round(b[0]),round(b[1])) for b in m['bld']}
    for r in pq.read_table(B,columns=['geometry','height','num_floors']).to_pylist():
        q=shapely.transform(shapely.from_wkb(r['geometry']),lambda c:np.c_[T.transform(c[:,0],c[:,1])]);c=q.centroid
        if q.area<15 or ln.distance(c)>(450 if q.area>60 else 250) or ln.distance(q)<7 or (round(c.x-cx,0),round(cy-c.y,0)) in have:continue
        b=shapely.get_coordinates(q.minimum_rotated_rectangle);e=b[1]-b[0];f=b[2]-b[1];m['bld'].append([round(c.x-cx,1),round(cy-c.y,1),round(float(np.hypot(*e)),1),round(float(np.hypot(*f)),1),round(float(np.arctan2(e[1],e[0])),2),round(r['height'] or (r['num_floors'] or 0)*3.2 or (4 if q.area<150 else 7),1)])
    print('อาคาร',len(m['bld']))
k=T.transform(98.92200,18.80228);m['spot']={'khunkan':int(np.hypot(x-(k[0]-cx),z-(cy-k[1])).argmin())}   # โค้งขุนกัณฑ์ = โค้งสปิริต
# จุดเด่นข้างทาง: ตำแหน่งจากสถานที่ใน Overture [ชนิด, ละติจูด, ลองจิจูด, ระยะจากขอบถนน (ไม่ใส่ = ตามจริง), รัศมีที่ต้องโล่ง]
MARKS=[('cmu',18.80795,98.95537,9,17),('zoo',18.8105,98.9478,8,15),('kruba',18.81283,98.94587,None,30),('view',18.79147,98.93311,3,15),('view',18.79804,98.92201,3,15)];m['marks']=[]
for n,la,lo,off,rad in MARKS:
    q=T.transform(lo,la);X0,Z0=q[0]-cx,cy-q[1];i=int(np.hypot(x-X0,z-Z0).argmin());a,b=max(i-1,0),min(i+1,len(x)-1);t=np.array([x[b]-x[a],z[b]-z[a]]);t/=np.hypot(*t);sd=1 if t[0]*(Z0-z[i])-t[1]*(X0-x[i])>0 else -1
    if n=='view':sd=0   # ฝั่งเหว เกมเลือกเองจากความสูงพื้น
    m['marks'].append([n,i,sd,off if off is not None else round(float(np.hypot(X0-x[i],Z0-z[i])),1),rad])
m.update(step=st,lanes=lanes,road=[[round(float(v),2) for v in r] for r in zip(x,z,h,lw,u2,d2)]);json.dump(m,open(O/'map.json','w'),separators=(',',':'),ensure_ascii=False)
