# วาดภาพแผนที่ประเทศไทยจาก sat.npy + dem.npy (5-thai.py) และรูปจังหวัด   python3 -I 6-thai.py <โฟลเดอร์> <th.parquet> <ไฟล์ .webp>
import sys,numpy as np,shapely,pyarrow.parquet as pq,rasterio.features as rf
from rasterio.transform import from_bounds
from scipy.ndimage import gaussian_filter as G,distance_transform_edt as edt,zoom
from PIL import Image
o,p,out=sys.argv[1:4];S=np.load(o+'/sat.npy');D=np.load(o+'/dem.npy');P=240;X0,Y1=97,21;_,H,W=S.shape
L=[shapely.from_wkb(r['geometry']) for r in pq.read_table(p).to_pylist() if r['class']=='land'];TF=from_bounds(97,5,106,21,W,H)
th=rf.rasterize(L,(H,W),transform=TF).astype('f4');no=(S.sum(0)==0);land=D>0.3
rgb=np.clip(S/10000,0,1);miss=no&land
# สีธรรมชาติ: ยืดช่วง แล้วเติมที่ภาพดาวเทียมขาดด้วยสีตามความสูง
lo,hi=.012,.155;c=np.clip((rgb-np.array([.018,.022,.030])[:,None,None])/(hi-lo),0,1)**.62;g=c.mean(0);c=g+(c-g)*1.18
ramp=np.stack([np.interp(D,[0,300,1200,2500],v) for v in([.42,.34,.24,.30],[.45,.38,.30,.32],[.27,.24,.19,.24])]);c=np.where(miss,ramp,c)
# แสงแดดเฉียงจากตะวันตกเฉียงเหนือ 2 ขนาด + เงาร่องเขา
def shade(h,z):
    gy,gx=np.gradient(h*z/(111000/P));n=np.sqrt(gx*gx+gy*gy+1);l=np.array([-.55,-.55,.63]);l/=np.linalg.norm(l);return(-gx*l[0]-gy*l[1]+l[2])/n
D2=G(D,1);sh=.62*shade(D,3.2)+.38*shade(G(D,4),7);flat=.63/np.linalg.norm([.55,.55,.63]);sh=np.clip(1+(sh-flat)*1.25,.28,1.75);ao=np.clip(1-(G(D,9)-D)/900,.72,1.12);c=c*sh*ao
# ทะเล: ตื้นเขียวอมฟ้า ลึกน้ำเงิน พร้อมคลื่นบาง ๆ
sea=~land;sea=G(sea.astype('f4'),.7);big=G((~land).astype('f4'),6)>.5;d=edt(~land)/P;rng=np.random.default_rng(3);w=G(rng.normal(size=(H,W)),(1,3));w/=w.std();deep=np.clip(d/1.1,0,1)**.5
col=np.stack([.13*(1-deep)+.018*deep,.42*(1-deep)+.10*deep,.47*(1-deep)+.21*deep])*(1+.05*w);c=c*(1-sea)+col*sea
# นอกประเทศ: จางและมืดลง  ขอบประเทศมีเงาและเส้นสว่าง
t=G(th,.8);out_=1-t;grey=c.mean(0);c=np.where(sea>.5,c,(grey+(c-grey)*.35)*.42*out_+c*t*1.08);glow=np.exp(-(edt(th<.5)/7.)**1.2)*(th<.5);c=c*(1-.35*glow*(1-sea));e=np.clip(G(th,1.1)*(1-G(th,1.1))*4,0,1)**2;c=c+(np.array([1,.86,.55])[:,None,None]-c)*e*.55
im=Image.fromarray((np.clip(c,0,1).transpose(1,2,0)*255).astype('u1'));im=im.crop((int(.05*P),int(.35*P),int(8.95*P),int(15.65*P)));print(im.size);im.save(out,quality=82,method=6);im.resize((im.width//3,im.height//3)).save(o+'/prev.png')
