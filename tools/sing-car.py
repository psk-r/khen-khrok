"""แปลงโมเดลฐานเป็นรถ "เห็บหมา": ลบตราและป้ายเดิม ดัดทรง แล้วเขียนเป็นไฟล์เล็กให้ public/sing-doi/car/
ใช้: python3 tools/sing-car.py <ไฟล์ .glb>   (ต้องมี trimesh, numpy, fast-simplification)
โมเดลฐาน: "Volkswagen Polo sedan" โดย poormancantaffordto3dmodels บน Sketchfab (CC BY 4.0) ดัดแปลงแล้ว
https://sketchfab.com/3d-models/004bef020bb34445b2b31e97552cd421"""
import sys,json,pathlib,numpy as np,trimesh
O=pathlib.Path(__file__).resolve().parents[1]/'public/sing-doi/car';O.mkdir(parents=True,exist_ok=True)
s=trimesh.load(sys.argv[1]);P={}
DROP={'red1','pov_l','pov_r','far_f','eng1','zapas','priborka','gra1','polik'}
def bad(k,lo,hi,n):
    c=(lo+hi)/2;ax=max(abs(lo[0]),abs(hi[0]))
    if ax<.09 and c[2]>1.9 and c[1]>.55:return 1                       # ตราหน้า
    if ax<.11 and c[2]<-2.1 and c[1]>.79:return 1                      # ตราหลัง
    if k=='chrome1' and c[2]<-2.08 and .3<abs(c[0])<.55 and c[1]<.67:return 1   # ชื่อรุ่น
    if k=='black1' and ax<.27 and (c[2]>2.1 or c[2]<-2.14):return 1    # กรอบป้ายทะเบียน
    if c[2]>2.0 and c[1]<.45 and k in('chrome1','plastik1') and ax<.5 and hi[1]>.22 and not(k=='plastik1' and n==60):return 1  # ซี่กระจังล่าง
    if k in('plastik1','chrome1') and c[2]>1.9 and .57<c[1]<.72 and ax<.5:return 1   # ซี่กระจังบน
    return 0
for n in s.graph.nodes_geometry:
    T,g=s.graph[n];m=s.geometry[g]
    if not hasattr(m,'faces'):continue
    k=m.visual.material.name
    if k in DROP:continue
    V=trimesh.transform_points(m.vertices,T);N=m.vertex_normals@T[:3,:3].T
    w=trimesh.Trimesh(V,m.faces,process=False);q=trimesh.Trimesh(V,m.faces,process=False);_,inv=np.unique(V.round(4),axis=0,return_inverse=True);inv=inv.ravel()
    lab=trimesh.graph.connected_component_labels(np.r_[inv[m.faces][:,[0,1]],inv[m.faces][:,[1,2]]],node_count=inv.max()+1)[inv[m.faces[:,0]]]
    for l in np.unique(lab):
        F=m.faces[lab==l];u=np.unique(F);lo,hi=V[u].min(0),V[u].max(0);c=(lo+hi)/2
        if bad(k,lo,hi,len(F)):continue
        ax=max(abs(lo[0]),abs(hi[0]))
        r={'body1':'paint','black1':'black','plastik1':'plastic','chrome1':'chrome','salon1':'inside','red1':'red','faras_zadas':'lamp','far_f':'bulb','fog1':'fog','dno1':'under','dno12':'under','pov_l':'amber','pov_r':'amber'}.get(k,k)
        if k in('chrome1','plastik1','black1') and c[2]>1.5 and c[1]>.54 and ax>.4:
            if k=='chrome1':continue
            r='house'                                                  # เบ้าไฟหน้า (ถ้วยไฟทำใหม่ในโค้ด)
        if k in('chrome1','black1') and c[2]<-1.85 and ax>.46 and c[1]>.6 and abs(c[0])>.4:continue
        if k=='glass1':r='lens' if c[2]>1.55 else 'tail' if c[2]<-1.8 and hi[1]<.87 else 'glass'
        if r=='tail':continue
        mp=np.full(len(V),-1);mp[u]=np.arange(len(u));A=P.setdefault(r,[[],[],[],0]);A[0].append(V[u]);A[1].append(N[u]);A[2].append(mp[F]+A[3]);A[3]+=len(u)
sm=lambda a,b,v:(lambda t:t*t*(3-2*t))(np.clip((v-a)/(b-a),0,1))
def base(V):
    x,y,z=V.T.copy();ax=np.abs(x);g=lambda c,r:np.exp(-(((ax-c[0])**2+(y-c[1])**2+(z-c[2])**2)/r**2))
    dz=np.zeros_like(x);dy=np.zeros_like(x)
    a=g((.74,.75,1.64),.2);dz-=.05*a;dy+=.05*a                         # บังโคลนเหนือไฟหน้า
    f=sm(1.45,2.1,z);dz+=f*(.055*np.exp(-(ax/.42)**2)-.07*(ax/.85)**4)  # จมูกโค้งมน
    dy-=.045*sm(1.5,2.1,z)*sm(.5,.72,y);dy+=.03*np.exp(-((z-1.05)/.45)**2)*sm(.75,.95,y) # ฝากระโปรงลาด
    dy+=.035*np.exp(-((z+.1)/.8)**2)*sm(1.0,1.35,y)                    # หลังคาโค้ง
    r=sm(1.3,2.1,-z);dy+=.05*r*sm(.6,.95,y);dz+=.06*r                  # ท้ายสั้นและสูง
    b=g((.74,.86,-1.95),.17);dy+=.045*b;dz+=.05*b                      # ไฟท้าย
    return np.c_[x,y+dy,z+dz]
# ขอบโคมวัดจากรูปโคมวีออส 2007: u = 0 ด้านใน .. 1 ด้านนอก  v = 0 ล่าง .. 1 บน  เรียงจากมุมล่างในขึ้นบน อ้อมนอก กลับล่าง
HEAD=dict(up=[(.02,.06),(.005,.14),(.03,.29),(.105,.49),(.21,.69),(.335,.85),(.48,.957),(.586,.996),(.8,1),(.94,.99),(.985,.94)],out=[(.985,.94),(1,.82),(.953,.49),(.885,.216)],low=[(.885,.216),(.83,.157),(.69,.05),(.48,.01),(.115,0),(.02,.06)])
TAIL=dict(up=[(.024,.058),(0,.125),(.012,.225),(.07,.44),(.144,.64),(.25,.81),(.43,.925),(.67,.98),(.874,.995),(.934,.958)],out=[(.934,.958),(.98,.81),(1,.31),(.958,.175)],low=[(.958,.175),(.85,.09),(.67,.025),(.43,0),(.024,.058)])
def walk(p,n):
    p=np.array(p,float);d=np.r_[0,np.cumsum(np.linalg.norm(np.diff(p,axis=0),axis=1))];t=np.linspace(0,d[-1],n);return np.c_[np.interp(t,d,p[:,0]),np.interp(t,d,p[:,1])]
from scipy.spatial import ConvexHull
class Lamp:
    """โคมใหม่ในพิกัด (s แนวนอนตามผิว, y, t ยื่นออกนอกรถ): ตัดช่องบนตัวถังด้วยเส้นขอบเดียวกับโคม แล้วปูผิวโคมเรียบตามผิวรถเดิม"""
    def __init__(o,skin,f,tgt,old,yaw,tilt,Ht,pad):   # yaw, tilt = ทิศที่มองตั้งฉากหน้าโคม
        o.f=f;a,b=np.radians([yaw,tilt]);o.M=np.array([[np.cos(a),0,-f*np.sin(a)],[-np.sin(a)*np.sin(b),np.cos(b),-f*np.cos(a)*np.sin(b)],[np.sin(a)*np.cos(b),np.sin(b),f*np.cos(a)*np.cos(b)]])
        q=o.to(old);s0=q[:,0].min()-pad;L=np.ptp(q[:,0])+2*pad;y0=q[:,1].min()-pad*.6;print('  ยาว สูง เดิม',L.round(3),np.ptp(q[:,1]).round(3));o.tr=lambda p:np.c_[s0+np.array(p,float)[:,0]*L,y0+np.array(p,float)[:,1]*Ht]
        w=walk(o.tr(tgt['up']+tgt['out'][1:]+tgt['low'][1:]),97)[:-1]
        for _ in range(2):w=(np.roll(w,1,0)+2*w+np.roll(w,-1,0))/4
        o.w=w;h=ConvexHull(w);o.pl=h.equations;o.c=w.mean(0)
        V,F=skin;Q=o.to(V);T=Q[F];T=T[(V[F][:,:,0]>0).all(1)];g=np.array([(a,b) for a in np.linspace(w[:,0].min()-.02,w[:,0].max()+.02,26) for b in np.linspace(y0-.02,y0+Ht+.02,18)]);g=g[(g@o.pl[:,:2].T+o.pl[:,2]).max(1)<.02];S=[]
        for p in g:
            a,b,c=T[:,0,:2]-p,T[:,1,:2]-p,T[:,2,:2]-p;X=lambda m,n:m[:,0]*n[:,1]-m[:,1]*n[:,0];u,v,k=X(b,c),X(c,a),X(a,b);A=u+v+k;ok=(abs(A)>1e-12)&(((u>=0)&(v>=0)&(k>=0))|((u<=0)&(v<=0)&(k<=0)))
            if ok.any():S.append((*p,((u*T[:,0,2]+v*T[:,1,2]+k*T[:,2,2])[ok]/A[ok]).max()))
        S=np.array(S);W=np.ones(len(S))
        for _ in range(12):o.C=np.linalg.lstsq(o.pol(S[:,:2])*W[:,None],S[:,2]*W,rcond=None)[0];e=S[:,2]-o.pol(S[:,:2])@o.C;W=1/(1+(e/.012)**2)
        print('  ผิวโคมห่างผิวรถ (มม.) กลาง/95%',*(np.percentile(abs(e),[50,95])*1000).round(1))
    def to(o,V):return np.c_[np.abs(V[:,0]),V[:,1],V[:,2]]@o.M.T
    def back(o,Q,m=1):return (Q@o.M)*[m,1,1]
    def pol(o,q):
        a,b=((q-o.c)/.35).T;return np.stack([a**i*b**j for i in range(5) for j in range(5-i)],1)
    def t(o,q):return o.pol(q)@o.C
    def cut(o,V,N,F):   # ตัดผิวรถที่อยู่ในเส้นขอบออก ด้วยระนาบทีละด้าน
        Q=o.to(V);X=V[F].mean(1);cand=(V[F][:,:,2].mean(1)*o.f>1.2)&((Q[F][:,:,:2]@o.pl[:,:2].T+o.pl[:,2]).min(1).max(1)<0)&(Q[F][:,:,2].max(1)>o.t(o.c[None])[0]-.45)
        keep=[F[~cand]];A=[np.c_[V,N]];n=len(V);todo=[np.c_[V,N][f] for f in F[cand]];out=[]
        for a,b,d in o.pl:
            nx=[]
            for P in todo:
                q=o.to(P[:,:3]);h=q[:,0]*a+q[:,1]*b+d
                if (h<=0).all():nx.append(P);continue
                if (h>=0).all():out.append(P);continue
                I,U=[],[]
                for i in range(len(P)):
                    j=(i+1)%len(P);(I if h[i]<=0 else U).append(P[i])
                    if h[i]*h[j]<0:x=P[i]+(P[j]-P[i])*h[i]/(h[i]-h[j]);I.append(x);U.append(x)
                if len(U)>2:out.append(np.array(U))
                if len(I)>2:nx.append(np.array(I))
            todo=nx
        for P in out:A.append(P);keep.append(np.array([(n,n+i,n+i+1) for i in range(1,len(P)-1)]));n+=len(P)
        A=np.vstack(A);return A[:,:3],A[:,3:],np.vstack(keep)
    def dome(o,dt=0,sc=1,bulge=.01,R=12):
        r=np.sqrt(np.linspace(0,1,R+1))[1:];q=np.vstack([o.c[None]]+[o.c+(o.w-o.c)*k*sc for k in r]);tt=o.t(q)+dt+bulge*np.r_[1,np.repeat(1-r**4,len(o.w))];n=len(o.w);F=[(0,1+i,1+(i+1)%n) for i in range(n)]
        for k in range(R-1):
            for i in range(n):a,b=1+k*n+i,1+k*n+(i+1)%n;F+=[(a,a+n,b),(b,a+n,b+n)]
        return np.c_[q,tt],np.array(F)
    def strip(o,a,b):
        n=len(o.w);return np.vstack([a,b]),np.array([t for i in range(n) for t in((i,i+n,(i+1)%n),((i+1)%n,i+n,(i+1)%n+n))])
    def edge(o,dt,sc):q=o.c+(o.w-o.c)*sc;return np.c_[q,o.t(q)+dt]
    def add(o,role,Q,F):   # ใส่ทั้งสองข้าง หันหน้าออก
        for m in(1,-1):
            V=o.back(Q,m);M=trimesh.Trimesh(V,F,process=False);N=M.vertex_normals.copy();d=o.M[2]*[m,1,1];G=F
            if (N@d).sum()<0:N=-N;G=F[:,::-1]
            A=P.setdefault(role,[[],[],[],0]);k=sum(len(v) for v in A[0]);A[0].append(V);A[1].append(N);A[2].append(G+k)
    def at(o,u,v):q=o.tr([(u,v)]);return [round(float(x),4) for x in o.back(np.c_[q,o.t(q)])[0]]
for A in P.values():A[0]=[base(np.vstack(A[0]))];A[1]=[np.vstack(A[1])];A[2]=[np.vstack(A[2])]
skin=[np.vstack([P[k][0][0] for k in('paint','lens','lamp')]),np.vstack([P[k][2][0]+n for k,n in zip(('paint','lens','lamp'),np.cumsum([0,len(P['paint'][0][0]),len(P['lens'][0][0])]))])]
LV=P['lens'][0][0];LV=LV[(LV[:,0]>0)&(LV[:,1]>.5)];TV=P['lamp'][0][0];TV=TV[TV[:,0]>0]
hl=Lamp(skin,1,HEAD,LV,34,16,.30,.01);tl=Lamp(skin,-1,TAIL,TV,45,0,.33,.014)
for k in('lens','lamp'):   # เศษโคมเดิมที่โคมใหม่ไม่ทับ กลายเป็นผิวรถ
    V,N,F=(P[k][i][0] for i in range(3));A=P['paint'];n=len(A[0][0]);A[0]=[np.vstack([A[0][0],V])];A[1]=[np.vstack([A[1][0],N])];A[2]=[np.vstack([A[2][0],F+n])];del P[k]
P.pop('house',0)
for k in('paint','black','plastic','chrome','under'):
    V,N,F=(P[k][i][0] for i in range(3))
    for L in(hl,tl):V,N,F=L.cut(V,N,F)
    P[k][:3]=[[V],[N],[F]]
hl.add('lens',*hl.dome(.006));q,F=hl.dome(-.13,.93,0);hl.add('house',q,F);hl.add('house',*hl.strip(hl.edge(.001,.995),hl.edge(-.13,.93)))
tl.add('lamp',*tl.dome(.006,1,.016))
for L in(hl,tl):L.add('black',*L.strip(L.edge(.008,.985),L.edge(.007,1.025)));L.add('black',*L.strip(L.edge(.007,1.025),L.edge(-.04,1.03)))   # ยางขอบโคม
H=[];blob=b''
for r,(V,N,F,_) in P.items():
    V,N,F=np.vstack(V),np.vstack(N),np.vstack(F)
    if r=='inside':
        import fast_simplification as fs
        V,F=fs.simplify(V.astype('f4'),F.astype('u4'),.72);m=trimesh.Trimesh(V,F,process=False);N=m.vertex_normals
    N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    K,ix=np.unique(np.c_[(V*8000).round(),(N*127).round()].astype('i2'),axis=0,return_inverse=True);F=ix.ravel()[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    p=K[:,:3].astype('<i2').tobytes();n=K[:,3:].astype('i1').tobytes();f=F.astype('<u2' if len(K)<65536 else '<u4').tobytes();pad=lambda b:b+b'\0'*(-len(b)%4);h=dict(name=r,v=len(K),i=F.size,w=2 if len(K)<65536 else 4)
    for k,b in(('p',p),('n',n),('f',f)):h[k]=len(blob);blob+=pad(b)
    H.append(h);print(r,len(K),len(F))
(O/'hepma.bin').write_bytes(blob);(O/'hepma.json').write_text(json.dumps(dict(parts=H,cup=dict(hi=hl.at(.59,.62),lo=hl.at(.314,.43),turn=hl.at(.78,.33)),led=[hl.at(u,v) for u,v in walk([(.07,.13),(.5,.13),(.9,.5)],13)])));print(len(blob)/1e6,'MB')

