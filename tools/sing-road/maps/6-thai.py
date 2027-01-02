# วาดแผนที่ประเทศไทยโทนเกมแข่งรถกลางคืนจาก dem.npy (5-thai.py) ถนนหลัก (5-roads.py) และรูปจังหวัด   python3 6-thai.py <โฟลเดอร์> <th.parquet> <throads.parquet> <ไฟล์ .webp>
import sys,numpy as np,shapely,pyarrow.parquet as pq,rasterio.features as rf
from rasterio.transform import from_bounds
from scipy.ndimage import gaussian_filter as G,zoom
from PIL import Image,ImageDraw
o,p,rd,out=sys.argv[1:5];D=np.load(o+'/dem.npy');P=240;H,W=D.shape
rows=pq.read_table(p).to_pylist();L=[shapely.from_wkb(r['geometry']) for r in rows if r['class']=='land'];TF=from_bounds(97,5,106,21,W,H)
th=rf.rasterize(L,(H,W),transform=TF).astype('f4');land=G((D>0.3).astype('f4'),.7);t=G(th,.8)
def shade(h,z):
    gy,gx=np.gradient(h*z/(111000/P));n=np.sqrt(gx*gx+gy*gy+1);l=np.array([-.55,-.55,.63]);l/=np.linalg.norm(l);return(-gx*l[0]-gy*l[1]+l[2])/n
flat=.63/np.linalg.norm([.55,.55,.63]);sh=np.clip(1+(.5*shade(G(D,1.5),3)+.5*shade(G(D,5),8)-flat)*.9,.45,1.5)
rng=np.random.default_rng(5);grit=sum(zoom(rng.normal(size=(H//s+2,W//s+2)),s,order=1)[:H,:W]*a for s,a in((60,.05),(20,.035),(1,.02)))
hi=np.clip(G(D,6)/1500,0,1);a=np.array([.085,.095,.088])[:,None,None];b=np.array([.15,.18,.155])[:,None,None]
c=1.5*(a+(b-a)*hi)*sh*(1+grit);c=c*(t*1.0+(1-t)*.42)
d=G(land,14);sea=np.array([.03,.088,.118])[:,None,None]*(1+grit*1.5)+np.array([.01,.05,.06])[:,None,None]*np.clip(d*2,0,1);c=c*land+sea*(1-land)
e=np.clip(G(th,1.2)*(1-G(th,1.2))*4,0,1);c=c+np.array([.16,.2,.19])[:,None,None]*e*1.1
# ถนน: เส้นใหญ่สว่าง เส้นรองจาง วาดละเอียด 2 เท่า
K=2;WD={'motorway':(10,1),'trunk':(8,1),'primary':(4,.68),'secondary':(2,.3)};prep=shapely.union_all(L).buffer(.01);shapely.prepare(prep);R={k:[] for k in WD};tb=pq.read_table(rd)
g=shapely.from_wkb(tb['geometry'].to_numpy(zero_copy_only=False));cl=tb['class'].to_numpy(zero_copy_only=False);ok=shapely.intersects(prep,g);print(ok.sum())
acc=np.zeros((H,W),'f4')
for k,(w,v) in list(WD.items())[::-1]:
    im=Image.new('L',(W*K,H*K));dr=ImageDraw.Draw(im)
    for q in g[ok&(cl==k)]:
        xy=shapely.get_coordinates(q);dr.line([((x-97)*P*K,(21-y)*P*K) for x,y in xy],fill=255,width=w,joint='curve')
    acc=np.maximum(acc,np.asarray(im.resize((W,H),Image.LANCZOS)).astype('f4')/255*v)
c=c*(1-.55*np.clip(G(acc,3)*2,0,1));c=c+np.array([.5,.55,.53])[:,None,None]*G(acc,5)*.25;c=c+(np.array([.66,.69,.67])[:,None,None]-c)*np.clip(acc*1.1,0,1)
c=np.clip(c,0,1)[:,int(.35*P):int(15.65*P),int(.05*P):int(8.95*P)];h,w=c.shape[1:];yy,xx=np.mgrid[0:h,0:w];f=np.clip(np.minimum.reduce([yy,xx,h-1-yy,w-1-xx])/56,0,1);f=f*f*(3-2*f);bg=np.array([5,13,18])[:,None,None]/255   # ขอบภาพจางเข้าพื้นหลังของหน้า
im=Image.fromarray(((c*f+bg*(1-f)).transpose(1,2,0)*255).astype('u1'));print(im.size);im.save(out,quality=84,method=5)
