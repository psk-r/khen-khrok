import numpy as np,rasterio,json,shapely,pathlib,pyarrow.parquet as pq
from rasterio.warp import reproject,Resampling
from rasterio.transform import from_origin
from rasterio.windows import from_bounds
from concurrent.futures import ThreadPoolExecutor
from scipy.ndimage import gaussian_filter1d,map_coordinates,gaussian_filter,minimum_filter
from PIL import Image
from pyproj import Transformer
O=pathlib.Path(__file__).resolve().parents[2]/'public/sing-doi/suthep';O.mkdir(parents=True,exist_ok=True)
T=Transformer.from_crs(4326,32647,always_xy=True)
X=np.load('route.npy');cx,cy=[round(v) for v in (X.min(0)+X.max(0))/2]
W,H,C=12000,10200,30   # เมตร
x0,y1=cx-W/2+600,cy+H/2;ox,oy=cx,cy
# ความสูง Copernicus GLO-30
nx,ny=W//C+1,H//C+1;dem=np.zeros((ny,nx),'f4')
with rasterio.open('/vsicurl/https://copernicus-dem-30m.s3.amazonaws.com/Copernicus_DSM_COG_10_N18_00_E098_00_DEM/Copernicus_DSM_COG_10_N18_00_E098_00_DEM.tif') as d:
    w=from_bounds(98.84,18.73,98.9999,18.88,d.transform);a=d.read(1,window=w)
    reproject(a,dem,src_transform=d.window_transform(w),src_crs=d.crs,dst_transform=from_origin(x0-C/2,y1+C/2,C,C),dst_crs='EPSG:32647',resampling=Resampling.cubic)
print('dem',dem.min(),dem.max())
# ถนน
def resample(P,st):
    s=np.r_[0,np.cumsum(np.hypot(*np.diff(P,axis=0).T))];k=np.r_[True,np.diff(s)>1e-6];n=int(round(s[-1]/st));q=np.linspace(0,s[-1],n+1);return np.c_[np.interp(q,s[k],P[k,0]),np.interp(q,s[k],P[k,1])]
R=resample(X,2);R=np.c_[gaussian_filter1d(R[:,0],3,mode='nearest'),gaussian_filter1d(R[:,1],3,mode='nearest')];R=resample(R,6)
low=gaussian_filter(dem,.6)
z=map_coordinates(low,[(y1-R[:,1])/C,(R[:,0]-x0)/C],order=1);raw=z.copy();z=gaussian_filter1d(z,20,mode='nearest')
L=6*(len(R)-1);g=np.diff(z)/6;print('len',L,'z',z[0],z[-1],z.max(),'grade mean %.3f max %.3f min %.3f'%((z[-1]-z[0])/L,g.max(),g.min()),'resid',np.abs(raw-z).mean())
h=np.unwrap(np.arctan2(*np.diff(R,axis=0).T[::-1]));k=np.abs(gaussian_filter1d(np.gradient(h)/6,1.5));print('min radius',1/k.max())
# ภาพดาวเทียม
S='S2C_47QMA_20251204 S2B_47QMA_20260108 S2C_47QMA_20260113 S2C_47QMA_20260123 S2C_47QMA_20260202 S2B_47QMA_20260207 S2C_47QMA_20260212 S2B_47QMA_20260217 S2C_47QMA_20260222'.split()
def f(s):
    try:
        with rasterio.open(f'/vsicurl/https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs/47/Q/MA/{s[10:14]}/{int(s[14:16])}/{s}_0_L2A/TCI.tif') as d:
            a=d.read(window=from_bounds(x0,y1-H,x0+W,y1,d.transform),out_shape=(3,H//10,W//10));return a if (a.sum(0)==0).mean()<.02 else None
    except Exception as e:print(s,e)
with ThreadPoolExecutor(6) as ex:A=[a for a in ex.map(f,S) if a is not None]
A=np.stack(A).astype('f4');print('scenes',len(A));sat=np.sort(A,0)[max(0,len(A)//2-1)]
Image.fromarray(sat.transpose(1,2,0).clip(0,255).astype('u1')).resize((2048,1740),3).save(O/'sat.jpg',quality=86)
# อาคารใกล้ถนน: x,z,กว้าง,ยาว,มุม,สูง
ln=shapely.LineString(R);B=[]
for r in pq.read_table('bld.parquet',columns=['geometry','height','num_floors']).to_pylist():
    q=shapely.transform(shapely.from_wkb(r['geometry']),lambda c:np.c_[T.transform(c[:,0],c[:,1])]);c=q.centroid
    if q.area<15 or ln.distance(c)>(900 if q.area>60 else 300) or ln.distance(q)<7:continue
    m=shapely.get_coordinates(q.minimum_rotated_rectangle);e=m[1]-m[0];f2=m[2]-m[1]
    B.append([round(c.x-ox,1),round(oy-c.y,1),round(float(np.hypot(*e)),1),round(float(np.hypot(*f2)),1),round(float(np.arctan2(e[1],e[0])),2),round(r['height'] or (r['num_floors'] or 0)*3.2 or (4 if q.area<150 else 7),1)])
print('buildings',len(B))
(np.round(dem*10).astype('<u2')).tofile(O/'dem.bin')
t=T.transform(98.92168,18.80501)
# จุดชมวิวจริง 2 จุด (ตำแหน่งบนถนนที่ใกล้ที่สุด)
views=[int(np.hypot(*(R-T.transform(lo,la)).T).argmin()) for la,lo in [(18.79806,98.92201),(18.79147,98.93305)]]
json.dump(dict(name='ดอยสุเทพ',views=views,pos=[18.81,98.93],nx=nx,ny=ny,cell=C,x0=x0-ox,z0=oy-y1,step=L/(len(R)-1),road=[[round(a-ox,2),round(oy-b,2),round(float(c),2)] for (a,b),c in zip(R,z)],bld=B,mark=[round(t[0]-ox,1),round(oy-t[1],1)]),open(O/'map.json','w'),separators=(',',':'),ensure_ascii=False)
