# วาดภาพพรีวิวมุมเฉียง 3 มิติของทุกเส้นทางจากความสูงจริง (Copernicus DEM) และถนนรอบข้าง   python3 9-preview.py <โฟลเดอร์ maps> [แผนที่ ...]
# ได้ public/sing-doi/view/<แผนที่>.webp และแนวถนนบนภาพใน views.js
import sys,os,json,re,math,numpy as np,rasterio,shapely,pyarrow.parquet as pq
from pyproj import Transformer
from scipy.ndimage import gaussian_filter as G,map_coordinates,uniform_filter,binary_opening,zoom
from PIL import Image,ImageDraw
from concurrent.futures import ProcessPoolExecutor
HERE=os.path.dirname(os.path.abspath(__file__));PUB=os.path.join(HERE,'../../../public/sing-doi/');OW,OH=640,384;Q=2;W,H=OW*Q,OH*Q
def one(a):
    D,m=a;k=m['k'];z=32648 if m['ll'][1]>=102 and k not in('tubberk','phukha') else 32647;F=Transformer.from_crs(4326,z,always_xy=True);I=Transformer.from_crs(z,4326,always_xy=True)
    if k=='suthep':j=json.load(open(PUB+'suthep/map.json'));r=np.array([q[:3] for q in j['road']],float);o=j['origin'];P=np.c_[r[:,0]+o[0],o[1]-r[:,1]]
    else:
        r=np.array([q[:3] for q in json.load(open(D+k+'.road.json'))['road']],float);e=json.load(open(D+'regions.json')).get(k,{}).get('ends') or json.load(open(D+'res.json'))[k]['ends'];c=[np.array(F.transform(e[i][1],e[i][0]))-[r[j,0],-r[j,1]] for i,j in((0,0),(1,-1))];assert np.hypot(*(c[0]-c[1]))<60,(k,c);P=np.c_[r[:,0],-r[:,1]]+(c[0]+c[1])/2
    lo,hi=P.min(0),P.max(0);C=(lo+hi)/2;span=max(1500,float(np.hypot(*(hi-lo))));g=max(10,span/700);R=span*2.6;n=int(2*R/g);xs=C[0]-R+np.arange(n)*g;ys=C[1]+R-np.arange(n)*g
    X,Y=np.meshgrid(xs,ys);LO,LA=I.transform(X,Y);Z=np.full((n,n),np.nan)
    for la in range(int(LA.min()),int(LA.max())+1):
        for lg in range(int(LO.min()),int(LO.max())+1):
            f=D+f'raw/N{la:02d}_00_E{lg:03d}.tif'
            if not os.path.exists(f):continue
            q=(LA>=la)&(LA<la+1)&(LO>=lg)&(LO<lg+1)
            if q.any():t=rasterio.open(f);c,w=(~t.transform)*(LO[q],LA[q]);Z[q]=map_coordinates(t.read(1).astype(float),[w-.5,c-.5],order=1,mode='nearest')
    gone=np.isnan(Z);Z=np.where(gone,0,Z);sd=uniform_filter(Z*Z,7)-uniform_filter(Z,7)**2;water=binary_opening((sd<1e-4),iterations=2)&~gone
    rise=float(np.ptp(r[:,2]));ex=min(2.2,max(1.25,span*.16/max(rise,1)));hz=G(Z,1.1)*ex
    gy,gx=np.gradient(hz,g);N=1/np.sqrt(gx*gx+gy*gy+1);
    # มุมกล้อง: มองขวางแนวถนน จากฝั่งที่ต่ำกว่า แสงมาเฉียงจากซ้าย
    u=np.linalg.svd(P-P.mean(0),full_matrices=False)[2][0];nrm=np.array([-u[1],u[0]])
    far=lambda s:Z[min(n-1,max(0,int((C[1]+R-(C+nrm*s*span*.6)[1])/g))),min(n-1,max(0,int(((C+nrm*s*span*.6)[0]-C[0]+R)/g)))]
    d=nrm if far(1)>=far(-1) else -nrm;base=d;best=None;pit=math.radians(36);z0=hz[np.clip(((C[1]+R-P[:,1])/g).astype(int),0,n-1),np.clip(((P[:,0]-C[0]+R)/g).astype(int),0,n-1)]+g*1.5;B=np.c_[P,z0][::max(1,len(P)//250)]
    for an in range(-90,91,15):   # เลือกมุมที่เขาไม่บังถนน ใกล้มุมตั้งต้นที่สุด
        ca,sa=math.cos(math.radians(an)),math.sin(math.radians(an));q=np.array([base[0]*ca-base[1]*sa,base[0]*sa+base[1]*ca]);E=np.array([*(C-q*span*1.5*math.cos(pit)),z0.mean()+span*1.5*math.sin(pit)]);f=np.linspace(0,.985,260)[:,None,None];V=E+(B-E)*f;hh=map_coordinates(hz,[(C[1]+R-V[...,1])/g,(V[...,0]-C[0]+R)/g],order=1,mode='nearest');bad=float((hh>V[...,2]).any(0).mean());sc=bad*3+abs(an)/180
        if best is None or sc<best[0]:best=(sc,q,an,bad)
    d=best[1];rt=np.array([d[1],-d[0]]);L=np.array([*( -rt*.75+d*.25),.5]);L/=np.linalg.norm(L);sh=np.clip((-gx*L[0]+gy*L[1]+L[2])*N,0,None);flat=L[2];lit=np.clip(1+(sh-flat)*1.5,.25,2.1);ao=np.clip(1-(G(hz,8)-hz)/(span*.05),.6,1.25)
    top=np.clip((Z-np.percentile(Z[~gone],15))/max(300,np.ptp(Z)),0,1);rng=np.random.default_rng(4);gr=1+G(rng.normal(size=(n,n)),.8)*.16
    col=(np.array([.115,.15,.118])+(np.array([.27,.30,.235])-np.array([.115,.15,.118]))*top[...,None])*(lit*ao*gr)[...,None]
    sea=np.array([.035,.13,.175])*(1+G(rng.normal(size=(n,n)),(1,4))*.35)[...,None];wm=G(water.astype(float),1)[...,None];col=col*(1-wm)+sea*wm
    im=Image.new('L',(n*2,n*2));dr=ImageDraw.Draw(im);f=D+f'raw/{k}.parquet';WD={'motorway':1,'trunk':1,'primary':.9,'secondary':.65,'tertiary':.45,'unclassified':.25,'residential':.2,'living_street':.2};px=lambda A:[((x-C[0]+R)/g*2,(C[1]+R-y)/g*2) for x,y in A]
    if os.path.exists(f):
        t=pq.read_table(f,columns=['class','geometry']).to_pylist();t.sort(key=lambda q:WD.get(q['class'],0))
        for q in t:
            v=WD.get(q['class'])
            if v:A=shapely.get_coordinates(shapely.from_wkb(q['geometry']));dr.line(px(np.c_[F.transform(A[:,0],A[:,1])]),fill=int(v*255),width=max(2,round((22 if v>.6 else 14)/g*2)))
    rd=np.asarray(im.resize((n,n),Image.BOX)).astype(float)[...,None]/255;col=col*(1-rd*.8)+np.array([.52,.56,.54])*rd*.8
    # กล้อง
    pit=math.radians(36);zr=np.array([hz[min(n-1,int((C[1]+R-y)/g)),min(n-1,int((x-C[0]+R)/g))] for x,y in P]);fl=W*1.15;tgt=np.array([*C,(zr.min()+zr.max())/2])
    def cam(dist,off):eye=np.array([*(C-d*dist*math.cos(pit)),tgt[2]+dist*math.sin(pit)]);return eye,off
    def proj(A,eye,off):
        v=A-eye;fw=v[...,:2]@d;s=v[...,:2]@rt;dep=fw*math.cos(pit)-v[...,2]*math.sin(pit);up=fw*math.sin(pit)+v[...,2]*math.cos(pit);return W/2+off[0]+fl*s/dep,H/2+off[1]-fl*up/dep,dep
    A=np.c_[P,zr+g*.6];dist=span
    for _ in range(40):
        eye,_o=cam(dist,(0,0));x,y,de=proj(A,eye,(0,0));
        if de.min()>0 and np.ptp(x)<W*.74 and np.ptp(y)<H*.52:break
        dist*=1.06
    off=(-(x.min()+x.max())/2+W/2,-(y.min()+y.max())/2+H*.56);x,y,de=proj(A,eye,off)
    # เดินหน้าออกจากกล้องทีละช่วง เก็บเส้นขอบฟ้าของแต่ละคอลัมน์
    sx=(np.arange(W)-W/2-off[0])/fl;gmin=dist*.25;S=np.geomspace(gmin,dist+span*2.3,1700)   # ระยะราบ
    eh=eye[2];hmid=tgt[2];fwd=S[:,None];
    # แก้ให้ x ตรงกับความลึกจริงซึ่งขึ้นกับความสูง: วน 3 รอบ
    h=np.full((len(S),W),hmid)
    for _ in range(4):
        dep=fwd*math.cos(pit)-(h-eh)*math.sin(pit);lat=sx[None]*dep;wx=eye[0]+d[0]*fwd+rt[0]*lat;wy=eye[1]+d[1]*fwd+rt[1]*lat;ci=(wx-C[0]+R)/g;ri=(C[1]+R-wy)/g;h=map_coordinates(hz,[ri,ci],order=1,mode='nearest')
    dep=fwd*math.cos(pit)-(h-eh)*math.sin(pit);up=fwd*math.sin(pit)+(h-eh)*math.cos(pit);Yp=H/2+off[1]-fl*up/dep;cm=np.minimum.accumulate(Yp,0);img=np.zeros((H,W,3));dz=np.full((H,W),1e12);rows=np.arange(H)+.5;cc=np.stack([map_coordinates(col[...,q],[ri,ci],order=1,mode='nearest') for q in range(3)],-1);fog=np.clip((fwd-dist)/(span*1.6),0,1)[...,None]**1.3;sky=np.array([.035,.055,.07]);edge=np.clip(np.minimum.reduce([ri,ci,n-1-ri,n-1-ci])/(n*.06),0,1)[...,None];cc=(cc*edge+sky*(1-edge))*(1-fog)+sky*fog
    for c in range(W):
        i=np.searchsorted(-cm[:,c],-rows);ok=i<len(S);q=np.minimum(i,len(S)-1);img[:,c]=np.where(ok[:,None],cc[q,c],sky);dz[:,c]=np.where(ok,dep[q,c],1e12)
    xi=np.clip(x.astype(int),0,W-1);yi=np.clip(y.astype(int),0,H-1);hid=de>dz[yi,xi]*1.012+g*2
    # แสงเรืองใต้ถนนที่แข่ง
    gl=Image.new('L',(W,H));dr=ImageDraw.Draw(gl);dr.line(list(zip(x,y)),fill=255,width=10,joint='curve');ga=np.asarray(gl).astype(float)/255;img=img*(1-.45*np.clip(G(ga,5)*1.4,0,1))[...,None]+np.array([1,.68,.12])*(G(ga,16)*.55)[...,None]
    yy,xx=np.mgrid[0:H,0:W];img*=(1-.45*np.clip(np.hypot((xx-W/2)/(W/2),(yy-H/2)/(H/2))-.65,0,1))[...,None]
    o=Image.fromarray((np.clip(img,0,1)**.74*255).astype('u1')).resize((OW,OH),Image.LANCZOS);o.save(PUB+f'view/{k}.webp',quality=78,method=6)
    i=np.unique(np.linspace(0,len(x)-1,260).astype(int));return k,{'p':'M'+'L'.join(f'{x[q]/Q:.0f} {y[q]/Q:.0f}' for q in i),'s':[round(x[0]/Q),round(y[0]/Q)],'f':[round(x[-1]/Q),round(y[-1]/Q)]},round(hid.mean()*100),round(gone.mean()*100)
if __name__=='__main__':
    D=sys.argv[1].rstrip('/')+'/';M=json.loads(re.search(r'window\.SingMaps=(.*?);?\s*$',open(PUB+'maps.js').read(),re.S)[1]);os.makedirs(PUB+'view',exist_ok=True);V={};vf=PUB+'views.js'
    if os.path.exists(vf):V=json.loads(re.search(r'window\.SingViews=(.*?);?\s*$',open(vf).read(),re.S)[1])
    with ProcessPoolExecutor(3) as ex:
        for k,v,h,g in ex.map(one,[(D,m) for m in M if not sys.argv[2:] or m['k'] in sys.argv[2:]]):V[k]=v;print(k,'บัง',h,'% ไม่มีความสูง',g,'%',flush=True)
    open(vf,'w').write('/* สร้างจาก tools/sing-road/maps/9-preview.py อย่าแก้มือ  แนวถนนบนภาพ view/<แผนที่>.webp ขนาด 640x384 */\nwindow.SingViews='+json.dumps(V,separators=(',',':'))+';\n')
