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
def shape(V):
    x,y,z=V.T.copy();ax=np.abs(x);g=lambda c,r:np.exp(-(((ax-c[0])**2+(y-c[1])**2+(z-c[2])**2)/r**2))
    dz=np.zeros_like(x);dy=np.zeros_like(x)
    a=g((.74,.75,1.64),.2);dz-=.17*a;dy+=.055*a                        # ไฟหน้าหยดน้ำลากขึ้นบังโคลน
    f=sm(1.45,2.1,z);dz+=f*(.055*np.exp(-(ax/.42)**2)-.07*(ax/.85)**4)  # จมูกโค้งมน
    dy-=.045*sm(1.5,2.1,z)*sm(.5,.72,y);dy+=.03*np.exp(-((z-1.05)/.45)**2)*sm(.75,.95,y) # ฝากระโปรงลาด
    dy+=.035*np.exp(-((z+.1)/.8)**2)*sm(1.0,1.35,y)                    # หลังคาโค้ง
    r=sm(1.3,2.1,-z);dy+=.05*r*sm(.6,.95,y);dz+=.06*r                  # ท้ายสั้นและสูง
    b=g((.74,.86,-1.95),.17);dy+=.045*b;dz+=.05*b                      # ไฟท้าย
    dy-=.05*g((.6,.55,1.95),.13);dy+=.03*g((.5,.69,1.95),.1)           # โคมหน้าสูงขึ้น มุมในมน
    dy+=.03*g((.62,.75,1.82),.12)                                      # ขอบบนโคมโค้งขึ้น
    dy-=.035*g((.66,.62,-1.98),.12);dz+=.07*g((.79,.76,-1.8),.1) # โคมท้ายยาวลง ปลายนอกชี้ไปข้างหน้า
    return np.c_[x,y+dy,z+dz]
H=[];blob=b''
for r,(V,N,F,_) in P.items():
    V,N,F=np.vstack(V),np.vstack(N),np.vstack(F)
    if r=='inside':
        import fast_simplification as fs
        V,F=fs.simplify(V.astype('f4'),F.astype('u4'),.72);m=trimesh.Trimesh(V,F,process=False);N=m.vertex_normals
    V=shape(V);N=N/np.maximum(np.linalg.norm(N,axis=1,keepdims=True),1e-9)
    K,ix=np.unique(np.c_[(V*8000).round(),(N*127).round()].astype('i2'),axis=0,return_inverse=True);F=ix.ravel()[F];F=F[(F[:,0]!=F[:,1])&(F[:,1]!=F[:,2])&(F[:,0]!=F[:,2])]
    p=K[:,:3].astype('<i2').tobytes();n=K[:,3:].astype('i1').tobytes();f=F.astype('<u2' if len(K)<65536 else '<u4').tobytes();pad=lambda b:b+b'\0'*(-len(b)%4);h=dict(name=r,v=len(K),i=F.size,w=2 if len(K)<65536 else 4)
    for k,b in(('p',p),('n',n),('f',f)):h[k]=len(blob);blob+=pad(b)
    H.append(h);print(r,len(K),len(F))
(O/'hepma.bin').write_bytes(blob);(O/'hepma.json').write_text(json.dumps(H));print(len(blob)/1e6,'MB')
