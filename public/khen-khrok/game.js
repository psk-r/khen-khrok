{
const $=i=>document.getElementById(i), T=window.THREE;
if(!T) $('lt').textContent='โหลดฉาก 3D ไม่สำเร็จ ลองรีเฟรชอีกครั้ง'; else {
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)), lerp=(a,b,t)=>a+(b-a)*t, V=(x,y,z)=>new T.Vector3(x,y,z);
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
const store={get(k,d){try{return JSON.parse(localStorage.getItem('krok.'+k))??d}catch{return d}},set(k,v){try{localStorage.setItem('krok.'+k,JSON.stringify(v))}catch{}}};
function rng(a){return()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}

/* ---------- ด่าน: ปรับความยากตรงนี้ ----------
   ทุกด่านยาวเท่ากันเพื่อให้เล่นจบในเวลาใกล้กัน ดอยและภูเรียงตามความสูงจริง (alt เมตร, 0 = ไม่แสดง)
   ส่วนกิ่ว เนิน และทางชันแทรกไว้ก่อนดอยที่อยู่ใกล้หรือยากพอกัน
   grade ความชันเฉลี่ยของทางขึ้นจริงเป็น % (ความสูงที่ไต่หารระยะทาง) ที่มาอยู่ใน README
     gk 'max' = มีแต่ค่าชันสูงสุด  'est' = ค่าประมาณ ไม่แสดงให้ผู้เล่นเห็น
   ความชันในเกม = BASE ไล่ตามลำดับด่าน + REAL x ความชันจริง (สเกล log เทียบจากที่ชันน้อยสุดถึงมากสุด)
     ใช้ค่า % ตรง ๆ ไม่ได้ เพราะ 6% แทบไม่ต้องออกแรง และถ้าเกิน .34 จะเริ่มเข็นไม่ขึ้น
   way จังหวะขึ้นลง [สัดส่วนความยาว, แบบทาง] : 1 = ขึ้นตามความชันของด่าน, 1.3 = ชันกว่า, 0 = ราบ, ติดลบ = ทางลง
     วางตามคำบรรยายเส้นทางจริง (ดู README) ไม่ใช่ข้อมูลวัดระดับทุกเมตร
   pos ละติจูด ลองจิจูด (โดยประมาณ ใช้คำนวณดวงอาทิตย์ ดวงจันทร์ อากาศ)  face ทิศที่เดินขึ้น องศาเข็มทิศโดยประมาณ
   gap ระยะห่างศาลา  rock วินาทีต่อหินร่วง (0 = ไม่มี)  step ระยะห่างของบนทาง (น้อย = ถี่)
   pit จำนวนหลุมบ่อ ประมาณจากชนิดทางจริง (ถนนลาดยาง 3-4 ทางดินเดินป่า 6-7) ไม่ใช่ตำแหน่งหลุมจริง
   buf [ทุกกี่ชิ้นเป็นควาย, เศษ]  bufV ความเร็วควาย  rice ทุกกี่ชิ้นเป็นข้าวเหนียว  life ครกหลุดมือได้กี่ครั้ง  par เวลาดาว */
const LEN=200, BASE=[.17,.26], REAL=.07;
const LEVELS=[
 {name:'ภูกระดึง',pit:4,at:'เลย',pos:[16.87,101.78],face:315,alt:1316,gap:60,rock:0,step:11,buf:[3,0],bufV:0.45,rice:5,life:5,par:75,grade:18,seed:11,
  way:[[1,1.1],[.3,0],[.4,.8],[.2,0],[.7,.9],[.25,0],[.4,.8],[.3,.6],[.25,0],[1.3,1.35]]},
 {name:'ภูชี้ฟ้า',pit:4,at:'เชียงราย',pos:[19.85,100.45],face:90,alt:1442,gap:60,rock:0,step:9,buf:[6,5],bufV:0.45,rice:5,life:3,par:75,grade:16,seed:18,
  way:[[4,1],[1,0],[3,1.1],[.8,0],[2,1.2]]},
 {name:'กิ่วลม',pit:3,at:'ห้วยน้ำดัง เชียงใหม่',pos:[19.3,98.6],face:90,alt:0,gap:60,rock:0,step:9,buf:[5,3],bufV:0.45,rice:5,life:3,par:80,grade:8,gk:'est',seed:25,
  way:[[3,1.1],[1,-.6],[3,1.1],[1,0],[2,1]]},
 {name:'ดอยสุเทพ',pit:3,at:'เชียงใหม่',pos:[18.81,98.9],face:270,alt:1676,gap:60,rock:0,step:9,buf:[4,3],bufV:0.45,rice:5,life:3,par:80,grade:6.3,seed:32,
  way:[[3,1.1],[.8,0],[3,1.2],[.8,0],[3,1.1]]},
 {name:'ภูทับเบิก',pit:4,at:'เพชรบูรณ์',pos:[16.9,101.1],face:280,alt:1768,gap:60,rock:10,step:9,buf:[4,3],bufV:0.45,rice:5,life:3,par:85,grade:8.4,seed:39,
  way:[[2,1.3],[.8,0],[2,1.3],[.8,0],[2,1.3],[.8,0],[2,1.3],[.8,0],[2,1.3]]},
 {name:'ภูหลงถัง',pit:4,at:'เชียงราย',pos:[19.78,100.37],face:90,alt:0,gap:60,rock:9,step:9,buf:[6,5],bufV:0.45,rice:5,life:3,par:90,grade:16,gk:'max',seed:46,
  way:[[1,.8],[9,1.2]]},
 {name:'ดอยม่อนจอง',pit:7,at:'เชียงใหม่',pos:[17.48,98.47],face:90,alt:1929,gap:60,rock:8,step:9,buf:[4,3],bufV:0.5,rice:5,life:3,par:90,grade:12,seed:53,
  way:[[2,.8],[1,0],[2.2,1.5],[1,-.6],[1.2,.9],[1,-.6],[1.6,1.1]]},
 {name:'ดอยภูคา',pit:3,at:'น่าน',pos:[19.2,101.08],face:90,alt:1980,gap:60,rock:5,step:9,buf:[5,3],bufV:0.5,rice:5,life:3,par:90,grade:6.4,seed:60,
  way:[[3,1.3],[1.7,-.6],[2.5,1.3],[1.7,-.6],[2.5,1.3]]},
 {name:'เนินส่งญาติ',pit:6,at:'ทางขึ้นภูสอยดาว',pos:[17.73,100.98],face:90,alt:0,gap:60,rock:7,step:8,buf:[4,3],bufV:0.5,rice:5,life:3,par:90,grade:15,gk:'est',seed:67,
  way:[[3,.85],[1,0],[3,1.1],[1,0],[2,1]]},
 {name:'เนินปราบเซียน',pit:6,at:'ทางขึ้นภูสอยดาว',pos:[17.73,100.98],face:90,alt:0,gap:60,rock:6,step:8,buf:[5,3],bufV:0.5,rice:5,life:3,par:95,grade:15,gk:'est',seed:74,
  way:[[1,.8],[6,1.25],[1.8,0],[1.2,.8]]},
 {name:'ภูสอยดาว',pit:7,at:'อุตรดิตถ์',pos:[17.73,101.0],face:90,alt:2120,gap:60,rock:7,step:8,buf:[3,0],bufV:0.6,rice:5,life:3,par:100,grade:26,seed:81,
  way:[[1.2,.75],[.6,0],[1.4,1.05],[.9,-.5],[1.4,.65],[.6,0],[1.2,.9],[.7,0],[2,1.2]]},
 {name:'ดอยหลวงเชียงดาว',pit:6,at:'เชียงใหม่',pos:[19.4,98.89],face:100,alt:2175,gap:60,rock:5.5,step:8,buf:[4,3],bufV:0.6,rice:5,life:3,par:100,grade:11,seed:88,
  way:[[2,1],[1.2,0],[1.8,1.2],[1,-.5],[1.8,1.1],[1.2,0],[1.8,1.4]]},
 {name:'ดอยผ้าห่มปก',pit:6,at:'เชียงใหม่',pos:[20.06,99.15],face:90,alt:2285,gap:60,rock:5,step:8,buf:[4,3],bufV:0.6,rice:5,life:3,par:100,grade:10,seed:95,
  way:[[1.4,1.4],[1,0],[2,1],[.8,0],[2,1.4],[1,0],[1.8,1.1]]},
 {name:'กิ่วแม่ปาน',pit:4,at:'ดอยอินทนนท์',pos:[18.56,98.48],face:270,alt:0,gap:60,rock:4.5,step:8,buf:[3,0],bufV:0.6,rice:5,life:3,par:105,grade:12,seed:102,
  way:[[1,-.5],[2.6,1.2],[1,-.6],[2.4,1.4],[1,-.6],[2,1.2]]},
 {name:'ดอยอินทนนท์',pit:3,at:'เชียงใหม่',pos:[18.59,98.49],face:290,alt:2565,gap:60,rock:4,step:7,buf:[3,0],bufV:0.7,rice:5,life:3,par:110,grade:5.9,seed:109,
  way:[[2.6,.6],[.9,-.5],[1.8,1.2],[.8,-.5],[2.1,1.25],[1.9,1.65],[.5,.4]]}];
// ของขึ้นชื่อประจำดอยที่เป็นอุปสรรค: [ตัดหน้า (คั่นด้วยเว้นวรรค = สลับกัน), ขวางทาง, กลิ้งลงมา] รูปร่างอยู่ใน things.js
const THINGS=[['buffalo deer','luggage',''],['goat','pointRock',''],['mist','geyser',''],['songthaew','kaepmu',''],['cabbageTruck','berryCrate','cabbage'],['horse','bunker','barrel'],['elephant','lionRock','stone'],['frog','palm','salt'],['porter','bags','pack'],['sage','gear','gourd'],['star','flowers','pinecone'],['goral','limestone','limeBall'],['butterfly','fangSpring','orange'],['serow','rhodo','stone'],['trout','summit','berry']];
const LAST=LEVELS.length-1;
const GR=LEVELS.map(l=>Math.log(l.grade)),G0=Math.min(...GR),G1=Math.max(...GR);
LEVELS.forEach((l,i)=>{l.L=LEN;l.slope=lerp(...BASE,i/LAST)+REAL*(GR[i]-G0)/(G1-G0);l.peak=l.name.startsWith('กิ่ว')?l.name:'ยอด'+l.name});
const ING=[['มะละกอ','#7dbb42'],['พริก','#d92b2b'],['มะนาว','#b6d93a'],['มะเขือเทศ','#f0522d'],['กระเทียม','#fff3dc']];
const ICON=[
 '<path d="M12 3c5 3 7 9 5 14s-9 5-11 0S7 5 12 3z" fill="#7dbb42"/><path d="M12 7c3 3 4 7 2 10s-6 1-6-2 1-6 4-8z" fill="#ffb04a"/>',
 '<path d="M7 5c1 8 5 13 13 15-9 2-17-5-16-14z" fill="#d92b2b"/><path d="M5 7L4 2" stroke="#3c7a2a" stroke-width="3" stroke-linecap="round"/>',
 '<circle cx="12" cy="12" r="9" fill="#7fae22"/><circle cx="12" cy="12" r="7" fill="#dff08a"/><path d="M12 5v14M6 8.500l12 7M18 8.500l-12 7" stroke="#a5c93c" stroke-width="1.500"/>',
 '<circle cx="12" cy="13.500" r="8.500" fill="#e8452a"/><path d="M12 8L7 4l5 1 5-1z" fill="#3c7a2a" stroke="#3c7a2a" stroke-width="2" stroke-linejoin="round"/>',
 '<path d="M12 2c0 6 8 6 8 12s-4 7-8 7-8-1-8-7 8-6 8-12z" fill="#fffaf0" stroke="#b79a78" stroke-width="1.500"/><path d="M12 7v13M9 11c-2 4-1 7 0 9M15 11c2 4 1 7 0 9" stroke="#cdb08e" fill="none"/>'];
$('ing').innerHTML=ICON.map((p,i)=>`<svg viewBox="0 0 24 24" role="img" aria-label="${ING[i][0]}">${p}</svg>`).join('');

/* ---------- ฉาก ---------- */
const R=new T.WebGLRenderer({canvas:$('c'),antialias:true,powerPreference:'high-performance'});
R.shadowMap.enabled=true;R.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(), cam=new T.PerspectiveCamera(60,1,.1,900);
scene.fog=new T.Fog(0xffe3b8,45,210);
const hemi=new T.HemisphereLight(0xffffff,0x8a6a45,1.5), sun=new T.DirectionalLight(0xfff0cf,2.6);
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-20,right:20,top:24,bottom:-16,near:1,far:110});sun.shadow.bias=-.0012;sun.shadow.normalBias=.05;
scene.add(hemi,sun,sun.target);
const M=(c,o={})=>new T.MeshStandardMaterial({color:c,flatShading:true,roughness:.95,...o});
const mesh=(g,m,x=0,y=0,z=0,p)=>{const o=new T.Mesh(g,m.isMaterial?m:M(m));o.position.set(x,y,z);o.castShadow=true;p&&p.add(o);return o};
const box=(w,h,d)=>new T.BoxGeometry(w,h,d), cyl=(a,b,h,n=8)=>new T.CylinderGeometry(a,b,h,n), ico=(r,d=0)=>new T.IcosahedronGeometry(r,d);

const skyM=new T.ShaderMaterial({side:T.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:new T.Color()},b:{value:new T.Color()},s:{value:V(-.45,.3,-.84).normalize()},g:{value:new T.Color()},v:{value:1},q:{value:0},z:{value:0},w:{value:new T.Color()}},
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:'varying vec3 p;uniform vec3 a,b,s,g;uniform float v,q,z;uniform vec3 w;float n1(vec2 e){vec2 i=floor(e),f=fract(e);f=f*f*(3.-2.*f);vec4 k=fract(sin(vec4(dot(i,vec2(127.1,311.7)),dot(i+vec2(1.,0.),vec2(127.1,311.7)),dot(i+vec2(0.,1.),vec2(127.1,311.7)),dot(i+1.,vec2(127.1,311.7))))*43758.5);return mix(mix(k.x,k.y,f.x),mix(k.z,k.w,f.x),f.y);}void main(){vec3 d=normalize(p);float h=clamp(d.y*1.7+.06,0.,1.);vec3 c=mix(b,a,pow(h,.75));float k=max(dot(d,s),0.);c=mix(c,g,smoothstep(.9965,.9972,k)*v);c+=g*pow(k,14.)*.28*v;if(q>.01&&d.y>-.05){vec2 e=d.xz/(d.y+.22)*2.2;float m=n1(e)*.6+n1(e*2.3+7.)*.4;c=mix(c,w*mix(.62,1.12,m),q*smoothstep(-.05,.12,d.y)*mix(smoothstep(.5,.7,m),1.,q));}c=mix(c,b,z*(1.-smoothstep(.3,.75,d.y)));gl_FragColor=vec4(c,1.);\n#include <colorspace_fragment>\n}'});
const sky=new T.Group();scene.add(sky);sky.add(new T.Mesh(new T.SphereGeometry(700,32,20),skyM));
const ridges=[[420,120,.72],[330,80,.5],[250,42,.3]].map(([r,h,k],n)=>{const pos=[],q=rng(n+5),N=90,hs=[];
 for(let i=0;i<N;i++)hs.push(h*(.35+.4*Math.abs(Math.sin(i*.37+n*2))+.35*q()));hs.push(hs[0]);
 for(let i=0;i<N;i++){const A=i/N*6.2832,B=(i+1)/N*6.2832,a=[Math.cos(A)*r,Math.sin(A)*r],b=[Math.cos(B)*r,Math.sin(B)*r];pos.push(a[0],-160,a[1],a[0],hs[i],a[1],b[0],-160,b[1],b[0],-160,b[1],a[0],hs[i],a[1],b[0],hs[i+1],b[1])}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));const m=new T.Mesh(g,new T.MeshBasicMaterial({side:T.DoubleSide,fog:false}));m.userData.k=k;sky.add(m);return m});
const cloudM=new T.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:1,emissive:0xffffff,emissiveIntensity:.25,fog:false});
const clouds=new T.InstancedMesh(ico(1,1),cloudM,110);clouds.frustumCulled=false;sky.add(clouds);
{const q=rng(8),m=new T.Matrix4();for(let i=0;i<110;i++){const a=q()*6.283,r=150+q()*130,s=12+q()*22;m.compose(V(Math.cos(a)*r,-46+q()*14,Math.sin(a)*r),new T.Quaternion(),V(s*1.7,s*.42,s));clouds.setMatrixAt(i,m)}}
/* ---------- ฟ้าตามเวลาจริงและอากาศ (คำนวณใน sky.js) ---------- */
const K=window.KrokSky, hue=c=>new T.Color(c), WHITE=hue('#fff'), smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
// ความสูงดวงอาทิตย์ (องศา) -> ฟ้าบน ขอบฟ้า แสงรอบดวงอาทิตย์ สีแดด
const SKY=[[-16,'#0a1233','#22305c','#000','#fff'],[-8,'#1b2558','#57487c','#c0607a','#ff9a70'],[-1,'#35346f','#ff8a5c','#ffd070','#ffb07a'],[7,'#4b74b8','#ffc98a','#ffe08a','#ffd59a'],[18,'#3f9fc4','#ffe6bd','#fff3c9','#fff0cf'],[45,'#2f8fd0','#d3efec','#fffbe0','#fff8e8']].map(r=>r.map((c,i)=>i?hue(c):c));
const starM=new T.PointsMaterial({color:'#fff',size:2.2,sizeAttenuation:false,transparent:true,opacity:0,fog:false,depthWrite:false});
{const q=rng(21),p=[];for(let i=0;i<420;i++){const a=q()*6.283,y=.06+q()*.94,w=Math.sqrt(1-y*y)*640;p.push(Math.cos(a)*w,y*640,Math.sin(a)*w)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));sky.add(new T.Points(g,starM))}
const moonC=document.createElement('canvas');moonC.width=moonC.height=128;const moonT=new T.CanvasTexture(moonC);moonT.colorSpace=T.SRGBColorSpace;
const moon=new T.Sprite(new T.SpriteMaterial({map:moonT,transparent:true,fog:false,depthWrite:false}));moon.scale.setScalar(62);sky.add(moon);
function drawMoon(lit){const x=moonC.getContext('2d'),R=52;x.clearRect(0,0,128,128);x.save();x.translate(64,64);x.fillStyle='#ffffff1c';x.beginPath();x.arc(0,0,R,0,7);x.fill();
 x.fillStyle='#fff8dc';x.beginPath();x.arc(0,0,R,-Math.PI/2,Math.PI/2);x.ellipse(0,0,Math.abs(1-2*lit)*R,R,0,Math.PI/2,-Math.PI/2,lit<.5);x.fill();x.globalCompositeOperation='source-atop';x.fillStyle='#c9bf9c66';for(const[a,b,c]of[[-14,-16,13],[14,6,16],[-10,20,9],[24,-20,8]]){x.beginPath();x.arc(a,b,c,0,7);x.fill()}x.restore();moonT.needsUpdate=true}
const lamp=new T.PointLight('#ffd9a0',0,34,1.1);scene.add(lamp); // ตะเกียงตอนมืด ให้ยังเห็นหินกับควาย
// เม็ดฝน: แผ่นบาง ๆ ที่ขยับใน shader วนรอบกล้อง k = ความหนัก 0-1 ฝนหนักเส้นยาวและหนาขึ้น
const DROPS=calm?500:1500,rainG=new T.BufferGeometry(),rainU={t:{value:0},k:{value:0},up:{value:new T.Color()},dn:{value:new T.Color()}};
{const p=[],c=[],ix=[];for(let i=0;i<DROPS;i++){const a=[Math.random()*26,Math.random()*16,Math.random()*26];for(const q of[[-1,0],[1,0],[1,1],[-1,1]]){p.push(...a);c.push(...q)}ix.push(i*4,i*4+1,i*4+2,i*4,i*4+2,i*4+3)}
 rainG.setAttribute('position',new T.Float32BufferAttribute(p,3));rainG.setAttribute('q',new T.Float32BufferAttribute(c,2));rainG.setIndex(ix)}
const rainL=new T.Mesh(rainG,new T.ShaderMaterial({uniforms:rainU,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:'attribute vec2 q;uniform float t,k;varying float a,h;void main(){vec3 c=cameraPosition,o=vec3(mod(position.x+t*.09-c.x,26.)-13.,mod(position.y-t-c.y,16.)-7.,mod(position.z-c.z,26.)-13.);o.y+=q.y*mix(.45,1.25,k);o.x-=q.y*mix(.04,.11,k);vec4 m=viewMatrix*vec4(c+o,1.);m.x+=q.x*mix(.006,.011,k);a=smoothstep(2.2,6.,-m.z)*mix(.45,.8,k)*(1.-q.y*.75);h=smoothstep(-.12,.1,normalize(o).y);gl_Position=projectionMatrix*m;}',
 fragmentShader:'uniform vec3 up,dn;varying float a,h;void main(){gl_FragColor=vec4(mix(dn,up,h),a);\n#include <colorspace_fragment>\n}'}));
rainL.frustumCulled=false;rainL.visible=false;scene.add(rainL);
// น้ำกระเซ็นบนทาง
const SPL=calm?0:70,splG=new T.RingGeometry(.62,1,10);splG.rotateX(-Math.PI/2);const splM=new T.MeshBasicMaterial({color:'#fff',transparent:true,opacity:.5,depthWrite:false}),spl=new T.InstancedMesh(splG,splM,Math.max(1,SPL)),splA=Array.from({length:SPL},()=>({e:Math.random()*.35,p:V()}));spl.frustumCulled=false;spl.visible=false;scene.add(spl);
let sunH=0;const splT=new T.Matrix4(),splV=V();const lightDir=V(0,1,0);let W=K.CLEAR,hasW=false,fakeT=null,fakeW=null,flash=0,skyAt=0;
const nowMs=()=>fakeT??Date.now();
const dirOf=(o,face,min=-90)=>{const a=(o.az-face)*Math.PI/180,h=Math.max(o.alt,min)*Math.PI/180;return V(Math.sin(a)*Math.cos(h),Math.sin(h),-Math.cos(a)*Math.cos(h))};
function paintSky(){const ms=nowMs(),[la,lo]=lv.pos,S0=K.sunAt(ms,la,lo),M0=K.moonAt(ms,la,lo),h=sunH=S0.alt;
 let i=0;while(i<SKY.length-2&&h>SKY[i+1][0])i++;const f=clamp((h-SKY[i][0])/(SKY[i+1][0]-SKY[i][0]),0,1),mix=k=>SKY[i][k].clone().lerp(SKY[i+1][k],f);
 const day=smooth(-8,10,h),wet=clamp(W.rain/2,0,1),gloom=clamp(Math.max(smooth(.35,.88,W.cloud)*.92,wet*.95,W.thunder?.95:0),0,1),fog=clamp(Math.max(W.fog,wet*.35),0,1),
 haze=1-(1-clamp(W.fog,0,1)*.88)*(1-(W.rain<.2?0:lerp(.25,.65,smooth(.2,5,W.rain)))); // ระยะมองเห็น หมอกกับฝนเสริมกัน
 const grey=hue('#2a3450').lerp(hue('#a3a9ad'),day),low=mix(2).lerp(grey,gloom*.95).lerp(hue('#2c3654').lerp(hue('#dfe5e4'),day),fog*.8),high=mix(1).lerp(grey.clone().multiplyScalar(.62),gloom*.95).lerp(low,fog*.9),clear=(1-gloom)*(1-fog*.9);
 const low2=o=>({az:o.az,alt:o.alt>0?14*(1-Math.exp(-o.alt/6))+o.alt*.04:o.alt}),sd=dirOf(low2(S0),lv.face),md=dirOf(low2(M0),lv.face), // ทิศตรงจริง แต่ปรับความสูงให้พ้นสันเขาแต่ยังอยู่ในจอ
 u=skyM.uniforms,rs=dirOf(S0,lv.face),rm=dirOf(M0,lv.face);u.a.value.copy(high);u.b.value.copy(low);u.g.value.copy(mix(3));u.s.value.copy(sd);u.v.value=smooth(-5,-.5,h)*clear;u.z.value=Math.min(1,haze*1.6);u.q.value=smooth(.2,.9,Math.max(W.cloud,wet))*(1-fog*.8);u.w.value.copy(low).lerp(WHITE,.35*day*(1-gloom)).multiplyScalar(lerp(1,.9,gloom));
 scene.fog.color.copy(low);scene.fog.near=lerp(45,5,haze);scene.fog.far=210*Math.pow(40/210,haze);
 const far=high.clone().lerp(hue('#1d4a5a').multiplyScalar(lerp(.35,1,day)),.45);ridges.forEach(m=>m.material.color.copy(far).lerp(low,lerp(m.userData.k,1,Math.max(fog,haze)*.95)));
 cloudM.color.copy(low).lerp(WHITE.clone().multiplyScalar(lerp(.35,1,day)),.6*(1-gloom*.8));cloudM.emissiveIntensity=lerp(.03,.25,day)*(1-gloom*.8);
 starM.opacity=smooth(-5,-13,h)*clear;const mv=smooth(-2,3,M0.alt)*clear*lerp(1,.45,day);moon.visible=mv>.02;moon.material.opacity=mv;moon.position.copy(md).multiplyScalar(600);
 drawMoon(M0.lit);{const r=rm.clone().cross(V(0,1,0)).normalize(),p=r.clone().cross(rm);moon.material.rotation=Math.atan2(rs.dot(p),rs.dot(r))}
 const ml=smooth(0,12,M0.alt)*M0.lit*(1-gloom*.7),bySun=h>-3;lightDir.copy(bySun?dirOf(S0,lv.face,16):M0.alt>0?dirOf(M0,lv.face,25):V(-.4,.85,.25).normalize());
 sun.color.copy(bySun?mix(4):hue('#a9c0ff'));sun.intensity=bySun?lerp(.5,2.6,smooth(-3,12,h))*(1-gloom*.93)*(1-fog*.4):.45+1.1*ml;
 hemi.color.copy(hue('#8fa6e8').lerp(WHITE.clone().lerp(hue('#c3ced8'),gloom),day));hemi.userData.i=lerp(.8,1.5,day)*(1-gloom*.08);lamp.userData.i=(1-smooth(-6,4,h))*17;document.body.classList.toggle('night',h<0);
 {const at2=o=>`translate(${(clamp((o.ha+95)/190,0,1)*276+12).toFixed(1)} ${(38-Math.sin(Math.max(0,o.alt)*Math.PI/180)*27).toFixed(1)})`,rx=Math.abs(1-2*M0.lit)*7; // ฟ้าในแผนที่เล็ก ซ้าย = ตะวันออก ขวา = ตะวันตก
  $('map').style.background=`linear-gradient(#${high.getHexString()},#${low.getHexString()})`;
  $('orb').innerHTML=(h>-1?`<circle r="6.500" transform="${at2(S0)}" fill="#ffd75e" stroke="#fff6e2" stroke-width="1.500" opacity="${lerp(.35,1,clear)}"/>`:'')+(M0.alt>0?`<g transform="${at2(M0)} scale(${M0.waxing?1:-1} 1)" opacity="${lerp(.35,1,clear)*lerp(1,.6,day)}"><circle r="7" fill="#7f8bb3" opacity=".45"/><path d="M0-7A7 7 0 0 1 0 7A${rx.toFixed(2)} 7 0 0 ${M0.lit>.5?1:0} 0-7" fill="#fff8dc"/></g>`:'')}
 GD.U.sky.value.copy(low);GD.aim(GD.calc(hasW||fakeW?W:null,h));
 rainL.visible=W.rain>=.2;const rk=rainU.k.value=smooth(.2,4.5,W.rain);rainG.setDrawRange(0,6*Math.round(DROPS*lerp(.16,1,rk)));
 rainU.up.value.copy(hue('#c4d4f4')).lerp(low.clone().multiplyScalar(.5),day);rainU.dn.value.copy(hue('#c4d4f4')).lerp(hue('#eaf2f8'),day); // กลางวันเส้นฝนบนฟ้าสว่างต้องเข้มกว่าฟ้า
 spl.visible=rainL.visible&&SPL>0;spl.count=Math.round(SPL*lerp(.2,1,rk));splM.color.copy(hue('#9fb2dd')).lerp(WHITE,day);splM.opacity=lerp(.3,.6,rk)}
function tickSky(dt){const pm=G.mode;if((skyAt-=dt)<=0){skyAt=15;const w=fakeW??K.now(wxOf[sel],nowMs());hasW=!!w;W=w||K.CLEAR;paintSky();cold=W.temp!==undefined?W.temp<14:W.fog>=.6}
 GD.tick(dt,{snap:pm==='menu'||pm==='who',s:G.s,x:G.x,on:pm==='play'||pm==='pause'?1:0});
 if(W.thunder&&flash<=0&&Math.random()<dt*.12){const d=Math.random();if(!calm)flash=.5;if(amb&&G.mode!=='pause')amb.thunder(d)}flash=Math.max(0,flash-dt);
 hemi.intensity=hemi.userData.i+(flash>.38||flash>.12&&flash<.22?1.6:0);lamp.intensity=lamp.userData.i;lamp.position.copy(hero.localToWorld(V(.9,2.9,lerp(-1.2,5,G.turn||0))));
 if(rainL.visible){rainU.t.value=(rainU.t.value+dt*(calm?9:lerp(17,27,rainU.k.value)))%41600;
  if(spl.visible){for(let i=0;i<spl.count;i++){const o=splA[i];o.e+=dt;if(o.e>.35||!o.r){o.e=o.r?0:o.e;o.r=.12+Math.random()*.14;o.s=clamp(G.s-3+Math.pow(Math.random(),1.6)*24,0,lv.L);o.p.copy(P(o.s,(Math.random()-.5)*7.6,.06))}splT.makeRotationX(Math.atan2(P(o.s+.5,0).y-P(o.s-.5,0).y,1)).scale(splV.setScalar(o.r*(.2+Math.min(1,o.e/.35)))).setPosition(o.p);spl.setMatrixAt(i,splT)}spl.instanceMatrix.needsUpdate=true}}
 if(amb){let buf=null;if(G.mode==='play')for(const o of objs)if(o.type==='buf'&&!o.done&&o.s>G.s-1&&o.s<G.s+32&&(!buf||o.s-G.s<buf.d))buf={d:Math.max(0,o.s-G.s),x:o.x-G.x,cue:TH.N[o.k][2]};
  amb.tick(dt,{on:G.mode!=='pause',rain:W.rain,fog:W.fog,thunder:W.thunder,sun:sunH,up:G.s/lv.L,buf})}}

/* ---------- ตัวละคร ---------- */
function speckle(a,b,n){const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d'),q=rng(3);x.fillStyle=a;x.fillRect(0,0,256,256);for(let i=0;i<n;i++){x.fillStyle=b[q()*b.length|0];x.fillRect(q()*256,q()*256,2+q()*5,2+q()*5)}const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;return t}
const RAD=1.08, hero=new T.Group();hero.rotation.order='YXZ';scene.add(hero);
const krokSpin=new T.Group(), krok=new T.Group();hero.add(krokSpin);krokSpin.add(krok);krokSpin.position.y=RAD;
{const p=[[0,-1.0],[.78,-1.0],[.84,-.9],[.8,-.72],[.62,-.58],[.72,-.42],[.96,-.1],[1.07,.35],[1.08,.8],[1.06,.98],[.9,1.0],[.82,.9],[.76,.3],[.5,-.15],[0,-.28]].map(a=>new T.Vector2(...a));
 const m=new T.MeshStandardMaterial({map:speckle('#8f949c',['#6d727c','#b9bec4','#5a5f6a','#a3a7ad'],900),roughness:.85,flatShading:true,side:T.DoubleSide});
 const k=mesh(new T.LatheGeometry(p,18),m,0,0,0,krok);k.rotation.z=Math.PI/2;
 for(const a of[0,Math.PI]){const e=mesh(box(.42,.3,.36),m,-.35,Math.cos(a)*1.02,Math.sin(a)*1.02,krok)}
}
const man=new T.Group();hero.add(man);
const skin=M('#b5713f'),fore=M('#b5713f'),shin=M('#b5713f'),shoe=M('#3a2a20'),shirt=M('#27457f'),pants=M('#22283f'),straw=M('#e3bd6a'),checkT=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d');x.fillStyle='#d92b2b';x.fillRect(0,0,64,64);x.fillStyle='#fff3dc';for(let i=0;i<4;i++)for(let j=0;j<4;j++)if((i+j)%2)x.fillRect(i*16,j*16,16,16);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(4,1);return t})();
const limb=(m,r1,r2,l,x,y,z,p)=>{const g=cyl(r1,r2,l,7);g.translate(0,-l/2,0);return mesh(g,m,x,y,z,p)};
const torso=new T.Group();torso.position.y=.88;man.add(torso);
mesh(cyl(.33,.25,.72,8),shirt,0,.42,0,torso);const sash=[mesh(cyl(.29,.3,.2,8),new T.MeshStandardMaterial({map:checkT,roughness:1}),0,.06,0,torso),mesh(box(.12,.42,.05),new T.MeshStandardMaterial({map:checkT}),.2,-.12,.26,torso)];
const head=new T.Group();head.position.set(0,.95,0);torso.add(head);
mesh(ico(.24,1),skin,0,.05,0,head);const ngob=[mesh(cyl(.05,.6,.3,12),straw,0,.27,0,head),mesh(cyl(.6,.57,.04,12),M('#b98f42'),0,.115,0,head)];
const eyes=[mesh(box(.05,.07,.03),M('#1a1a1a'),-.09,.06,-.225,head),mesh(box(.05,.07,.03),M('#1a1a1a'),.09,.06,-.225,head),mesh(box(.24,.05,.04),M('#2a1b12'),0,-.05,-.23,head)];
const sak=new T.Group();sak.position.set(0,.45,.34);sak.rotation.z=.7;torso.add(sak);mesh(cyl(.07,.13,1.15,8),M('#9a6636'),0,0,0,sak);
const arms=[-1,1].map(s=>{const a=limb(shirt,.11,.1,.36,s*.38,.72,0,torso);const f=limb(fore,.085,.07,.42,0,-.34,0,a);mesh(ico(.1),skin,0,-.44,0,f);return{a,f}});
const legs=[-1,1].map(s=>{const a=limb(pants,.15,.13,.42,s*.16,.9,0,man);const f=limb(shin,.09,.07,.42,0,-.4,0,a);mesh(box(.16,.1,.32),shoe,0,-.43,-.06,f);return{a,f}});
const body={torso,head,sak,arms,legs,shirt,fore,pants,shin,boot:shoe,check:sash,hat:ngob,man,eyes,skin,hero};
const WH=window.KrokWho(T,{M,mesh,box,cyl:(...a)=>new T.CylinderGeometry(...a),ico},body);let who=store.get('who',null);if(!WH.LIST[who])who=null;const dress=n=>{CO.wear(n);WH.be(who??2,CO.W[n])};body.who=WH.LIST[who??2];
const CO=window.KrokWear(T,{M,mesh,box,cyl:(...a)=>new T.CylinderGeometry(...a),ico},body),MUG=window.KrokMug(T,{M,mesh,box,cyl:(...a)=>new T.CylinderGeometry(...a),ico},body);

/* ---------- เส้นทาง ---------- */
const OFF=80; let lv,world,H,S,C,objs,rests,rocks=[];
const at=(A,s)=>{const f=clamp(s+OFF,0,A.length-1.001),i=f|0;return lerp(A[i],A[i+1],f-i)};
const P=(s,x,y=0)=>V(at(C,s)+x,at(H,s)+y,-s);
const yaw=s=>-Math.atan(at(C,s+1)-at(C,s-1)>9?0:(at(C,s+1)-at(C,s-1))/2);
const place=(o,s,x,y=0)=>{o.position.copy(P(s,x,y));o.rotation.order='YXZ';o.rotation.y=yaw(s);o.rotation.x=Math.atan(at(S,s))};
const signs=[];
function sign(txt,w=2.6,h=.8,bg='#d92b2b',fg='#fff6e2'){const c=document.createElement('canvas');c.width=512;c.height=512*h/w|0;const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;
 const d=()=>{const x=c.getContext('2d');x.fillStyle=bg;x.fillRect(0,0,512,c.height);x.strokeStyle=fg;x.lineWidth=8;x.strokeRect(12,12,488,c.height-24);x.fillStyle=fg;x.font=`600 ${c.height*.46}px Mitr,sans-serif`;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,256,c.height*.53,460);t.needsUpdate=true};d();signs.push(d);
 return new T.Mesh(new T.BoxGeometry(w,h,.08),[0,0,0,0,1,1].map(i=>i?new T.MeshStandardMaterial({map:t,roughness:.9}):M('#7b4a26')))}
function sala(n){const g=new T.Group(),w=M('#8a5228');mesh(box(3,.3,3),M('#b98a56'),0,.15,0,g);for(const x of[-1.25,1.25])for(const z of[-1.25,1.25])mesh(cyl(.09,.09,2.2,6),w,x,1.3,z,g);
 for(const[r,y,h]of[[2.7,2.75,.9],[1.7,3.5,.9]]){const c=mesh(cyl(.35,r,h,4),M('#c33b22'),0,y,0,g);c.rotation.y=Math.PI/4}mesh(new T.ConeGeometry(.16,.9,5),M('#ffc53d'),0,4.35,0,g);
 mesh(box(.6,.5,.6),M('#3f7f9a'),.7,.55,.4,g);const s=sign('ศาลาพัก '+n,2.2,.6);s.position.set(0,2.15,1.6);g.add(s);return g}
function buffalo(){const g=new T.Group(),b=M('#4b4650'),d=M('#37323c');mesh(box(1.7,.85,.8),b,0,1.05,0,g);mesh(box(.5,.3,.7),b,-.4,1.5,0,g);const h=new T.Group();h.position.set(1.05,1.2,0);g.add(h);mesh(box(.65,.42,.42),b,.15,0,0,h);mesh(box(.2,.3,.36),M('#8b7f86'),.52,-.05,0,h);
 for(const s of[-1,1]){const a=mesh(cyl(.05,.1,.55,6),M('#d9cdb8'),-.05,.3,s*.38,h);a.rotation.x=s*1;const e=mesh(cyl(.02,.05,.4,6),M('#d9cdb8'),-.12,.6,s*.55,h);e.rotation.x=-s*.35;mesh(box(.06,.08,.04),M('#fff'),.25,.08,s*.21,h)}
 g.userData.legs=[[-.65,-.28],[-.65,.28],[.65,-.28],[.65,.28]].map(([x,z])=>limb(d,.13,.11,.7,x,.7,z,g));mesh(cyl(.03,.03,.7,5),d,-.9,1.0,0,g).rotation.z=-.3;g.userData.h=h;return g}
const itemM=ING.map(a=>M(a[1],{emissive:a[1],emissiveIntensity:.18}));
function ingObj(i){const g=new T.Group();const G=[()=>{const m=mesh(ico(.38,1),itemM[0],0,0,0,g);m.scale.set(.85,1.5,.85)},()=>{const m=mesh(new T.ConeGeometry(.2,1.1,7),itemM[1],0,0,0,g);m.rotation.z=2.6;mesh(cyl(.05,.05,.3),M('#3c7a2a'),.32,.5,0,g).rotation.z=-.5},()=>mesh(ico(.42,1),itemM[2],0,0,0,g),()=>{mesh(ico(.45,1),itemM[3],0,0,0,g);mesh(new T.ConeGeometry(.3,.16,5),M('#3c7a2a'),0,.44,0,g)},()=>{mesh(ico(.42,1),itemM[4],0,-.08,0,g);mesh(new T.ConeGeometry(.17,.5,7),itemM[4],0,.42,0,g)}];G[i]();halo(g,'#ffc53d');return g}
function halo(g,c){const r=new T.Mesh(new T.TorusGeometry(.78,.045,5,24),new T.MeshBasicMaterial({color:c}));g.add(r)}
function rice(){const g=new T.Group();mesh(cyl(.38,.32,.55,9),M('#d9a552'),0,0,0,g);mesh(cyl(.42,.42,.12,9),M('#a8712c'),0,.08,0,g);mesh(cyl(.34,.4,.22,9),M('#c98f3e'),0,.36,0,g);halo(g,'#fff');return g}
function yadom(){const g=new T.Group();mesh(cyl(.2,.2,.6,10),M('#2fbf8a',{emissive:'#1d8a62',emissiveIntensity:.4}),0,-.12,0,g);mesh(cyl(.13,.19,.35,10),M('#fff'),0,.35,0,g);halo(g,'#52d6a4');return g}
const stoneG=(()=>{const g=ico(1,1),p=g.attributes.position,q=(x,y,z)=>1+.16*Math.sin(x*5+y*7+z*3);for(let i=0;i<p.count;i++){const k=q(p.getX(i),p.getY(i),p.getZ(i));p.setXYZ(i,p.getX(i)*k,p.getY(i)*k,p.getZ(i)*k)}g.computeVertexNormals();return g})();
const TH=window.KrokThings(T,{M,mesh,box,cyl,ico,sign});
// ผิวทางของแต่ละด่าน 0 ดิน 1 ลาดยาง 2 หิน (จากความรู้ทั่วไป ยังไม่ยืนยัน)
const KIND=[0,1,1,1,1,1,0,1,0,0,0,2,0,0,1];
const GD=window.KrokGround(T,calm),PITC=[['#a9532b','#5b2a17','#34180e'],['#55565f','#3a2a22','#231a16'],['#8a7c6a','#5b3a24','#34180e']];
const stoneM=M('#8a7468'),fallM=M('#a4452a');

function build(n){
 if(world){scene.remove(world);world.traverse(o=>{if(o.geometry&&o.geometry!==stoneG)o.geometry.dispose()})}
 lv=LEVELS[n];dress(n);GD.kind(KIND[n]);[pitRim,pitIn,pitDeep].forEach((m,i)=>m.color.set(PITC[KIND[n]][i]));world=new T.Group();scene.add(world);objs=[];rocks=[];rests=[];signs.length=0;
 const q=rng(lv.seed),L=lv.L,N=L+OFF*2+1;
 const cnt=Math.round(L/lv.gap);for(let i=1;i<cnt;i++)rests.push(Math.round(L*i/cnt));
 const raw=[],ws=lv.way.reduce((a,w)=>a+w[0],0),way=s=>{let d=clamp((s-6)/(L-15),0,.9999)*ws;for(const w of lv.way)if((d-=w[0])<0)return w[1]};S=[];H=[];C=[];q();
 for(let i=0;i<N;i++){const s=i-OFF;const m=way(s);let k=m>0?lv.slope*m*(1+.12*Math.sin(s*.27)):m*.25;if(s<6||s>L-9)k=0;for(const r of rests)if(Math.abs(s-r)<6)k=0;if(s<-14)k=.12;if(s>L+12)k=-.9;raw.push(k)}
 let h=0;for(let i=0;i<N;i++){let a=0,c=0;for(let j=-3;j<=3;j++)if(raw[i+j]!==undefined){a+=raw[i+j];c++}S[i]=a/c;H[i]=h;h+=S[i];const s=i-OFF;C[i]=(Math.sin(s*.045)*5+Math.sin(s*.019+1)*9-9*Math.sin(1))*clamp((s-4)/40,0,1)}
 const h0=H[OFF];for(let i=0;i<N;i++)H[i]-=h0;
 // พื้นภูเขา
 const X=[-46,-28,-16,-9,-5.6,-4,-2.1,0,2.1,4,5.4,8,14,26,46],Y=[17,12,6.5,2.6,.5,0,.05,.09,.05,0,-.3,-2.4,-9,-24,-48],W=X.length,pos=[],pt=(i,j)=>{const s=i-OFF,e=Math.abs(X[j])>5?1:0,w=Math.sin(i*1.7+j*4.1)+Math.sin(i*.6+j*2.3);const top=clamp((s-L+4)/8,0,1);return[C[i]+X[j]+e*w*.5,H[i]+(j<6?Y[j]*(1-top)-top*Math.max(0,-X[j]-7)*.9:Y[j])+e*w*Math.min(1.1,Math.abs(X[j])*.05),-s]};
 const col=[],c=new T.Color(),grass=['#6fa03c','#7fae3f','#5d9140','#8bb04a'],cliff=['#a5573a','#8f6a4a','#b0673f'],road=['#cf6a38','#c65f31','#d67642'];
 const rd=[],tri=(a,b,d,j,i)=>{pos.push(...a,...b,...d);const s=i-OFF;let k;if(j>=5&&j<=8)k=road[q()*3|0];else if(j>10)k=q()<.45?cliff[q()*3|0]:grass[q()*4|0];else k=grass[q()*4|0];c.set(k);if(!(j>=5&&j<=8))c.lerp(new T.Color('#b59a5a'),clamp(H[i]/170,0,.55));c.offsetHSL(0,0,(q()-.5)*.03);for(let u=0;u<3;u++)col.push(c.r,c.g,c.b)};
 for(let i=0;i<N-1;i+=2)for(let j=0;j<W-1;j++){const k=Math.min(i+2,N-1),a=pt(i,j),b=pt(i,j+1),d=pt(k,j),e=pt(k,j+1),o=j>=5&&j<=8?1:0,u=i-OFF,v=k-OFF,l=X[j],r=X[j+1];rd.push(l,u,o,r,u,o,l,v,o,r,u,o,r,v,o,l,v,o);tri(a,b,d,j,i);tri(b,e,d,j,i)}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('rd',new T.Float32BufferAttribute(rd,3));g.computeVertexNormals();
 const ter=new T.Mesh(g,GD.m);ter.receiveShadow=true;world.add(ter);
 // ต้นไม้ พุ่มไม้ หลักข้างทาง
 const inst=(geo,mat,list)=>{const m=new T.InstancedMesh(geo,mat,list.length),mt=new T.Matrix4(),e=new T.Euler(),qt=new T.Quaternion();list.forEach((o,i)=>{e.set(0,o.r,0);mt.compose(o.p,qt.setFromEuler(e),o.k);m.setMatrixAt(i,mt);if(o.c)m.setColorAt(i,new T.Color(o.c))});m.castShadow=true;m.frustumCulled=false;world.add(m)};
 const trunk=[],leaf=[],cone=[],bush=[],post=[],stone=[];
 const ground=(s,j,f)=>{const i=clamp(Math.round((s+OFF)/2)*2,0,N-1),a=pt(i,j),b=pt(i,j+1);return V(lerp(a[0],b[0],f),lerp(a[1],b[1],f),-(i-OFF))};
 for(let s=-30;s<L+8;s+=2){for(const j of[1,2,3,10,11,12]){if(q()>(j===3||j===10?.24:.42)||(j===3&&rests.some(r=>Math.abs(r-s)<9))||(s<16&&s>-16&&j<4)||s>L-14&&j<11)continue;const p=ground(s,j,q()),k=.8+q()*.7,r=q()*6;
   if(q()<.35+.4*s/L){trunk.push({p:p.clone().add(V(0,.9*k,0)),r,k:V(k,1.1*k,k)});for(let t=0;t<3;t++)cone.push({p:p.clone().add(V(0,(2.1+t*1.1)*k,0)),r:r+t,k:V((1.5-t*.35)*k,1.7*k,(1.5-t*.35)*k),c:['#2f6b45','#397a4a','#2a5f4a'][t]})}
   else{trunk.push({p:p.clone().add(V(0,1.3*k,0)),r,k:V(k,1.6*k,k)});for(let t=0;t<3;t++)leaf.push({p:p.clone().add(V((q()-.5)*1.7*k,(3+q()*.9)*k,(q()-.5)*1.7*k)),r,k:V(1.25*k,1*k,1.25*k),c:['#4f9440','#66a83e','#3d8445','#88b83f','#e9812f'][q()<.05?4:q()*4|0]})}}
  if(q()<.6)bush.push({p:ground(s,4,.2+q()*.4).add(V(0,.15,0)),r:q()*6,k:V(.5+q()*.4,.35+q()*.3,.5),c:['#5f9a3a','#84ad42','#f2c14b','#e76f8a'][q()<.75?q()*2|0:2+q()*2|0]});
  if(s%6===0&&s>-20&&!rests.some(r=>Math.abs(r-s)<5))post.push({p:ground(s,9,.75).add(V(0,.4,0)),r:0,k:V(1,1,1),c:s%12?'#fff6e2':'#d92b2b'});
  if(q()<.2)stone.push({p:ground(s,11,q()),r:q()*6,k:V(.6+q(),.5+q()*.6,.6+q())})}
 inst(cyl(.11,.17,1.8,6),M('#7a4e2e'),trunk);inst(ico(1,1),GD.leaf,leaf);inst(new T.ConeGeometry(1,1,7),GD.leaf,cone);inst(ico(1,0),GD.leaf,bush);inst(box(.16,1,.16),M('#fff'),post);inst(ico(1,0),stoneM,stone);
 // ศาลา + ป้าย + ยอดเขา
 rests.forEach((r,i)=>{const o=sala(i+1);place(o,r,-6.3);o.rotation.x=0;world.add(o);const pad=mesh(box(4,1.6,5),M('#b0673f'),0,0,0,world);place(pad,r,-6.2,-.75);pad.rotation.x=0});
 const st=new T.Group();for(const x of[-1.4,1.4])mesh(cyl(.08,.08,2.4),M('#7b4a26'),x,1.2,-.1,st);const s1=sign(lv.name,3.4,.9);s1.position.y=2.2;st.add(s1);place(st,9,-5.2);st.rotation.x=0;st.rotation.y+=.35;world.add(st);
 const fin=new T.Group();for(const x of[-4.2,4.2])mesh(cyl(.13,.16,5),M('#7b4a26'),x,2.5,0,fin);const s2=sign(lv.peak,8.4,1.3,'#1c2550','#ffc53d');s2.position.y=4.8;fin.add(s2);for(let i=0;i<13;i++){const f=mesh(new T.ConeGeometry(.24,.6,3),['#d92b2b','#ffc53d','#2f9f8f','#fff6e2'][i%4],-3.9+i*.65,3.85,0,fin);f.rotation.x=Math.PI}place(fin,L,0);fin.rotation.x=0;world.add(fin);
 // ของบนทาง
 const free=s=>!rests.some(r=>Math.abs(r-s)<9)&&s>22&&s<L-16,put=(type,o,s,x,y,e={})=>{place(o,s,x,y);world.add(o);objs.push({type,o,s,x,y,...e})};
 const used=[];ING.forEach((_,i)=>{let s=Math.round(L*(i+.75)/5.6);while(!free(s))s++;used.push(s);put('ing',ingObj(i),s,(q()<.5?-1:1)*(1+q()*1.6),1.1,{i})});
 const th=[THINGS[sel][0].split(' '),THINGS[sel][1]];let ci=0,owe=0; // owe = ตัวตัดหน้าที่ยังไม่ได้วางเพราะจุดนั้นชันไป เลื่อนไปจุดถัดไป
 let k=0;for(let s=26;s<L-16;s+=lv.step+q()*7){if(!free(s)||used.some(u=>Math.abs(u-s)<5))continue;k++;const x=(q()-.5)*5;
  if(k%lv.rice===2)put('rice',rice(),s,x,1);else if(k%9===4)put('yadom',yadom(),s,x,1);
  else if((owe+=k%lv.buf[0]===lv.buf[1])&&lv.slope*way(s)<.35&&(owe=0,1)){const c=th[0][ci++%th[0].length];put('buf',c==='buffalo'?buffalo():TH.make(c),s,0,0,{ph:q()*6,k:c})}
  else{const o=TH.make(th[1]);put('stone',o,s,x,0,{k:th[1]});o.rotation.y+=(q()-.5)*.5}}
 // หลุมบ่อ: วางหลังสุด ห่างของชิ้นอื่นอย่างน้อย 3.5 ม. และไม่อยู่บนช่วงชันมาก
 {const n=lv.pit,hold=Array.from({length:Math.floor((L-44)/2)},(_,i)=>26+i*2).filter(s=>free(s)&&lv.slope*way(s)<.35&&!objs.some(o=>Math.abs(o.s-s)<3.5));
  for(let i=0;i<n&&hold.length;i++){const w=26+(L-44)*(i+.2+q()*.6)/n,s=hold.reduce((a,b)=>Math.abs(b-w)<Math.abs(a-w)?b:a);if(objs.some(o=>o.type==='pit'&&Math.abs(o.s-s)<7))continue;put('pit',pitObj(q),s,(q()-.5)*4.6,.1)}}
 // ตะไคร่บนทางหิน (โผล่ตอนหมอก) สุ่มแยกเพื่อไม่ให้ของอื่นขยับ
 if(KIND[n]===2){const q2=rng(lv.seed+500);for(let s=24;s<L-16;s+=15+q2()*8){const c=[0,1.5,3,-1.5].map(d=>Math.round(s+d)).find(v=>free(v)&&!objs.some(o=>Math.abs(o.s-v)<2.8));if(c)put('moss',GD.moss(q2),c,(q2()<.5?-1:1)*(.3+q2()*1.7),.1)}}
 sun.shadow.needsUpdate=true;
 // แผนที่เล็ก
 const top=H[OFF+L],mp=[];for(let s=0;s<=L;s+=5)mp.push(`${(s/L*292+4).toFixed(1)},${(46-at(H,s)/top*38).toFixed(1)}`);
 $('map').setAttribute('viewBox','0 0 300 52');$('map').setAttribute('preserveAspectRatio','none');
 $('map').innerHTML=`<polygon points="4,52 ${mp.join(' ')} 296,52" fill="#7fae3f"/><polyline points="${mp.join(' ')}" fill="none" stroke="#c4552a" stroke-width="3"/>${rests.map(r=>`<path d="M${r/L*292-2} ${46-at(H,r)/top*38}l6-9 6 9z" fill="#d92b2b"/>`).join('')}<g id="orb"></g><circle id="dot" r="5.500" fill="#1c2550" stroke="#fff" stroke-width="2"/>`;
}

/* ---------- ฝุ่น ---------- */
const mkP=(n,g)=>[...Array(calm?0:n)].map(()=>{const m=new T.Mesh(g,new T.MeshBasicMaterial({color:'#e8a878',transparent:true}));m.visible=false;scene.add(m);return{m,t:0,v:V(0,0,0)}});
const dust=mkP(26,ico(.16)),mist=mkP(26,ico(.2,1)),spray=mkP(56,ico(.07));let di=0,mi=0,wi=0,breath=0,sweat=0;
// ควัน ฝุ่นฟุ้ง ไอหายใจ: ลอย ขยาย จาง
const smoke=(p,v,c,o=.35,d=.9,s=1)=>{if(!mist.length)return;const m=mist[mi++%mist.length];m.m.position.copy(p);m.m.material.color.set(c);m.v.copy(v);m.t=m.d=d;m.o=o;m.s=s;m.m.visible=true};
// หยดน้ำ โคลน เหงื่อ: พุ่งแล้วตก
const splash=(p,n,c,k=1,s=1)=>{for(;n--&&spray.length;){const d=spray[wi++%spray.length];d.m.position.copy(p);d.m.material.color.set(c);d.t=.55;d.s=s;d.v.set((Math.random()-.5)*3.4*k,(1.4+Math.random()*2)*k,(Math.random()-.2)*2.4*k);d.m.visible=true}};
const wetNow=()=>GD.E.wet>.2?Math.max(rainL.visible?rainU.k.value:0,GD.E.mud*.6):-1; // -1 = ทางแห้ง
const MUDC=['#7a4426','#8d99a2','#6d5f50'],DUSTC=[['#e8b48c','#dfa47c'],['#b9b6b4','#a9a6a4'],['#cdbfab','#bfb09a']];
// เอฟเฟกต์คนเข็น: แห้ง = ฝุ่นฟุ้งตามความเร็ว เปียก = น้ำกับโคลน หนาวหรือหมอก = ไอหายใจ แรงใกล้หมด = เหงื่อ
const dimC=c=>hue(c).multiplyScalar(lerp(.45,1,smooth(-8,6,sunH)));
function runFx(dt,mv,push,sw,was){const g=G,w=wetNow(),sp=Math.abs(mv),dark=lerp(.45,1,smooth(-8,6,sunH)),tint=c=>hue(c).multiplyScalar(dark),loc=(x,y,z)=>hero.localToWorld(tmp.set(x,y,z)).clone();
 if((sw>0)!==(was>0)&&(push||sp>.3)){const p=loc(man.position.x+(sw>0?.22:-.22),.08,man.position.z+.45); // เท้าแตะพื้น
  if(w>=0){splash(p,3+Math.round(w*5),tint('#cfe2ee'),.7+w*.5);splash(p,2+Math.round(w*2),tint(MUDC[KIND[sel]]),.8,1.25);if(Math.random()<.16)GD.spat(1)}else smoke(p,V((Math.random()-.5)*.5,.45,.9+sp*.2),tint(DUSTC[KIND[sel]][0]),.4+GD.E.heat*.2,.8,.8+sp*.12)}
 if(sp>.5&&Math.random()<dt*(5+sp*3)){const x=(Math.random()<.5?-1:1)*(.7+Math.random()*.3),p=loc(x,.1,.5);if(w>=0)splash(p,2+Math.round(w*3),tint(Math.random()<.6?'#cfe2ee':MUDC[KIND[sel]]),.8+sp*.06);else smoke(p,V(x*.5,.4+sp*.05,.6+sp*.2),tint(DUSTC[KIND[sel]][1]),.3+GD.E.heat*.2,1,.9+sp*.14)}
 if(cold&&(breath-=dt)<=0){breath=push?1.1:2;for(let i=0;i<3;i++)smoke(head.localToWorld(tmp.set((Math.random()-.5)*.1,.02,-.5-i*.12)).clone(),V((Math.random()-.5)*.2+.35,.35,-.5),tint('#fff'),.42,1.1,.55+i*.2)}
 if(g.mode==='play'&&(g.tired||push&&g.pow<35)&&(sweat-=dt)<=0){sweat=g.tired?.16:.34;splash(head.localToWorld(tmp.set((Math.random()<.5?-1:1)*.42,.2,0)).clone(),2,tint('#bfe6ff'),.75,.9)}}
let cold=false;
const puff=(p,n=1,c='#e8a878')=>{for(;n--&&dust.length;){const d=dust[di++%dust.length];d.m.position.copy(p);d.m.material.color.set(c);d.t=.6;d.v.set((Math.random()-.5)*3,1+Math.random()*2,(Math.random()-.5)*2);d.m.visible=true}};

/* ---------- เสียง (สังเคราะห์ทั้งหมด) ---------- */
let AC,master,grind,amb,muted=store.get('mute',false),beat=0,nextN=0;
function audio(){if(AC){AC.state==='suspended'&&AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();master=AC.createGain();master.gain.value=muted?0:.5;master.connect(AC.destination);
 const b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate),d=b.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=(Math.random()*2-1);const n=AC.createBufferSource();n.buffer=b;n.loop=true;const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=170;grind=AC.createGain();grind.gain.value=0;n.connect(f).connect(grind).connect(master);n.start();amb=window.KrokSound(AC,master,n)}catch{AC=null}}
// เสียงหอบ: ลมหายใจเข้าออก ยิ่งระดับสูงยิ่งดัง
let airB;function haa(n){if(!AC)return;if(!airB){airB=AC.createBuffer(1,AC.sampleRate*.5,AC.sampleRate);const d=airB.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1}
 const d=[0,.3,.24,.2,.17,.5][n];for(const[k,f]of[[0,1500],[1,820]]){const w=AC.currentTime+k*d,s=AC.createBufferSource(),b=AC.createBiquadFilter(),a=AC.createGain();s.buffer=airB;b.type='bandpass';b.frequency.value=f*body.who.p**.6;b.Q.value=2.2;a.gain.setValueAtTime(.0001,w);a.gain.linearRampToValueAtTime((k?.3:.16)+n*.05,w+d*.3);a.gain.linearRampToValueAtTime(.0001,w+d*.95);s.connect(b).connect(a).connect(master);s.start(w);s.stop(w+d)}
 if(n>3)tone(n===5?700:340,n===5?.2:d,n===5?.9:d,.07,'triangle',n===5?1300:210)}
function tone(f,t=0,d=.3,g=.2,type='sine',to){if(!AC)return;const w=AC.currentTime+t,o=AC.createOscillator(),a=AC.createGain();o.type=type;o.frequency.setValueAtTime(f,w);to&&o.frequency.exponentialRampToValueAtTime(to,w+d);a.gain.setValueAtTime(g,w);a.gain.exponentialRampToValueAtTime(.0008,w+d);o.connect(a).connect(master);o.start(w);o.stop(w+d)}
const ranat=(f,t,g=.13)=>{tone(f,t,.32,g);tone(f*3.9,t,.07,g*.4)};
const sfx={hup:()=>tone(150,0,.16,.16,'sawtooth',95),hit:()=>{tone(110,0,.3,.5,'square',38);tone(70,0,.4,.5,'sine',30)},get:()=>[0,1,2].forEach(i=>ranat([784,988,1175][i],i*.07,.22)),fail:()=>tone(420,0,.8,.25,'triangle',70),rest:()=>[523,659,784].forEach((f,i)=>ranat(f,i*.1,.18)),win:()=>[523,587,659,784,880,1047,880,1047,1175,1568].forEach((f,i)=>ranat(f,i*.13,.26)),moo:()=>tone(130,0,.8,.18,'sawtooth',85)};
const TUNE=[0,2,4,2,5,4,2,0,1,2,4,5,7,5,4,2,4,5,7,9,7,5,4,5,4,2,1,2,0,-1,0,0],SC=[523,587,659,784,880];
function music(){if(!AC||AC.state!=='running')return;if(nextN<AC.currentTime)nextN=AC.currentTime+.05;while(nextN<AC.currentTime+.12){const n=TUNE[beat%TUNE.length],f=SC[(n+10)%5]*2**(Math.floor((n+10)/5)-2)*(beat%64<32?1:1);ranat(f,nextN-AC.currentTime,.055);if(beat%2===0)ranat(f/2,nextN-AC.currentTime,.05);if(beat%8===0)tone(98,nextN-AC.currentTime,.3,.13);beat++;nextN+=G.tired?.13:G.turbo>0?.15:.21}}

/* ---------- เกม ---------- */
// open = ด่านสูงสุดที่ปลดล็อก  rec[ด่าน] = {t:เวลาดีที่สุด, s:ดาวมากที่สุด}
const rec=store.get('rec',null)??(b=>b[0]?{0:{t:b[0],s:1}}:{})(store.get('best',{})); // เก็บสถิติเนินแรกจากเวอร์ชัน 3 ด่าน
let open=clamp(store.get('open',rec[0]?1:0),0,LAST),sel=clamp(store.get('sel',0),0,open);
const G={mode:'menu',s:0,x:0,tx:0,v:0,pow:100,hold:false,tired:false,turbo:0,time:0,falls:0,got:[],roll:0,step:0,side:0,face:0,shake:0,rockT:6,inRest:-1,winT:0,flash:0,top:0,down:false};
let sayT=0,sayCd=0;const say=(t,d=1.5)=>{$('say').textContent=t;$('say').classList.add('on');sayT=d;sayCd=5};
const pick=a=>a[Math.random()*a.length|0];
// หลุม: ขอบดินนูน ก้นมืด ฝนตกมีน้ำขัง
const pitRim=M('#a9532b'),pitIn=M('#5b2a17'),pitDeep=M('#34180e'),pitWater=new T.MeshStandardMaterial({color:'#8fa9b8',roughness:.15,metalness:.2,flatShading:true});
function pitObj(q){const g=new T.Group(),n=11,k=Array.from({length:n},()=>.85+q()*.35),disc=(r,y,m)=>{const p=[];for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,u=r*k[i],v=r*k[(i+1)%n];p.push(0,y,0,Math.cos(b)*v*1.25,y,-Math.sin(b)*v,Math.cos(a)*u*1.25,y,-Math.sin(a)*u)}const e=new T.BufferGeometry(),l=[];for(let i=0;i<p.length;i+=9)l.push(...p.slice(i,i+3),...p.slice(i+6,i+9),...p.slice(i+3,i+6));e.setAttribute('position',new T.Float32BufferAttribute(l,3));e.computeVertexNormals();const o=new T.Mesh(e,m);o.receiveShadow=true;g.add(o);return o};
 disc(1.12,.0,pitRim);disc(.92,.02,pitIn);disc(.58,.04,pitDeep);const w=disc(.86,.06,pitWater);w.visible=false;g.userData.w=w;
 for(let i=0;i<n;i+=2){const a=i/n*6.283,c=mesh(ico(.16+q()*.1),pitRim,Math.cos(a)*1.3*k[i],.03,-Math.sin(a)*1.05*k[i],g);c.scale.y=.6}return g}
const COOL=[['หล่อไหมล่ะ','ขอเก๊กแป๊บ','กล้องอยู่ไหน','หล่อจนครกอาย'],['สวยไหมคะ','ขอมุมซ้ายค่ะ','จุ๊บ ๆ','สวยสู้ดอย'],['เท่ไหม','หนูแข็งแรงที่สุด','ฮีโร่มาแล้ว','ดูแว่นหนูสิ']];
const KID=['แม่จ๋า อุ้มหน่อย','ถึงยังอะ','หิวหนมแล้ว','ขาหนูหมดแรง'],OLD=['เข่าลั่นแล้วลูก','ยาดมอยู่ไหน','สมัยก่อนสบาย ๆ','โอย หลังฉัน'];
const PANT=[['ยิ้มสู้!','สบายมาก','ชิล ๆ เลย','ถ่ายรูปหน่อย','แค่นี้เอง'],['ฟู่ว…','ขอหายใจแป๊บ','แฮ่ก'],['แฮ่ก ๆ ๆ','ปอดอยู่ไหน','ใครขโมยอากาศ'],['แฮ่กกก แฮ่กกก','ลิ้นห้อยแล้ว','เห็นดาวกลางวัน'],['ฮืออ หมุนไปหมด','โทรบอกแม่ที','ขาหายไปไหน'],['…วิญญาณออกแล้ว','เห็นคุณยายกวักมือ','ฝากครกด้วยนะ']];
const LINE={moss:['ตะไคร่ลื่น!','วื้ด…','เกือบหงาย'],pit:['ตกหลุม!','ใครขุดไว้วะ','ถนนพังอีกแล้ว','โครงเครง ๆ'],push:['ฮึบ!','เอ้า ฮุยเลฮุย!','ใครใช้ให้เข็นวะ','หลังจะหัก','อีกนิดเดียว…มั้ง','ไม่น่ารับปากเลย','หนักกว่าหนี้อีก'],tired:['ไม่ไหวแล้วโว้ย!','ครกกูววว!','กลับมาก่อนนน!'],hit:['โอ๊ย!','เจ็บนะเว้ย!','มองทางหน่อย!'],rest:['ค่อยยังชั่ว','ขอพักแป๊บ','ลมเย็นดีแท้'],slip:['ไหลแล้ว ๆ','เข็นต่อเร็ว!'],down:['ทางลง สบายละ','ไปเองเลยลูก','ได้พักแขนแล้ว']};
function reset(){Object.assign(G,{idle:0,turn:0,pant:0,puffed:0,huff:0,stops:0,cool:0,seen:{},s:0,x:0,tx:0,vx:0,slick:0,v:0,pow:100,hold:false,tired:false,turbo:0,time:0,falls:0,got:[],side:0,face:0,shake:0,rockT:6,inRest:-1,winT:0,top:0,down:false});rocks.forEach(r=>world.remove(r.o));rocks=[];objs.forEach(o=>{o.done=o.in=false;o.o.visible=o.type!=='moss'});krok.rotation.set(0,0,0);krokSpin.position.set(0,RAD,0);man.position.set(0,0,0);hudIng();hudLife()}
const hudIng=()=>[...$('ing').children].forEach((e,i)=>e.classList.toggle('on',G.got.includes(i)));
const krokSvg='<svg viewBox="0 0 24 24"><path d="M3 4h18l-2 8c-1 3-3 4-3 6l2 3H6l2-3c0-2-2-3-3-6z" fill="#6d727c" stroke="#1c2550" stroke-width="1.500" stroke-linejoin="round"/></svg>';
const hudLife=()=>{const n=lv.life-G.falls;$('life').setAttribute('aria-label',`ครกหลุดมือได้อีก ${n} ครั้ง`);$('life').innerHTML=Array.from({length:lv.life},(_,i)=>krokSvg.replace('<svg',i<n?'<svg':'<svg class="x"')).join('')};
const show=id=>{['menu','who','paused','end','share','hud'].forEach(k=>$(k).hidden=!(k===id||k==='hud'&&(id==='paused')));padUI()};
const fmt=t=>`${t/60|0}:${String(t%60|0).padStart(2,'0')}`;
const wxOf={};
// บรรทัดอากาศและช่วงเวลาน่าขึ้นในหน้าเลือกด่าน
function wxText(){const ms=nowMs(),l=LEVELS[sel],h=wxOf[sel],M0=K.moonAt(ms,...l.pos),{rise,set}=K.sunTimes(ms,...l.pos),dark=ms<rise||ms>set,w=fakeW??K.now(h,ms),b=K.best(h,ms,...l.pos);
 const rw=w?GD.word(GD.calc(w,K.sunAt(ms,...l.pos).alt),KIND[sel]):'';$('wn').textContent=`${w?.y?'':'ตอนนี้ '}${K.clock(ms)} ${w?K.word(w)+(w.y?` (ปี ${w.y})`:''):h===undefined?'กำลังดูอากาศ':'ไม่รู้อากาศ'} ${rw?rw:dark?K.moonWord(M0):`ตะวันตก ${K.clock(set)}`}`;
 $('wb').textContent=b?`${b.bad?'ฝนน้อยสุด':'น่าขึ้นสุด'}${b.day} ${b.span} ${b.why}`:`ตะวันขึ้น ${K.clock(rise)} ตก ${K.clock(set)}`;$('wc').hidden=!h;$('wc').textContent=w?.y?`ดึงพยากรณ์ไม่ได้ ใช้อากาศปี ${w.y} จาก NASA`:'พยากรณ์ MET Norway ขึ้นจริงเช็กอุทยานก่อน'}
async function wx(){const i=sel;wxText();const h=await K.load(...LEVELS[i].pos);wxOf[i]=h;if(i===sel){skyAt=0;if(G.mode==='menu')wxText()}}
setInterval(()=>{if(G.mode==='menu')wxText()},3e4);
const lockSvg='<svg viewBox="0 0 24 24" width="20" height="20"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.500"/></svg>';
function menu(){G.mode='menu';build(sel);reset();show('menu');$('say').classList.remove('on');const l=LEVELS[sel],b=rec[sel];$('chg').hidden=who===null;if(who!==null)$('chg').textContent='คนเข็น: '+WH.LIST[who].n+' (เปลี่ยน)';
 skyAt=0;wx();$('how').hidden=!!rec[0]&&innerHeight<760;$('ln').textContent=l.name;$('hl').textContent=l.life;$('li').textContent=l.at+(l.alt?` สูง ${l.alt.toLocaleString('en')} ม.`:'')+(l.gk==='est'?'':` ${l.gk==='max'?'ชันสุด':'ชัน'} ${Math.round(l.grade)}%`);$('lb').textContent=b?`สถิติ ${fmt(b.t)}${b.w?' '+b.w:''}`:'ยังไม่ผ่าน';
 $('lv').innerHTML=LEVELS.map((l,i)=>i>open?`<button disabled aria-label="ด่าน ${i+1} ${l.name} ยังล็อกอยู่">${lockSvg}</button>`:`<button aria-pressed="${i===sel}" data-i="${i}" id="lv${i}" aria-label="ด่าน ${i+1} ${l.name} ${rec[i]?.s||0} ดาว">${i+1}<small>${[0,1,2].map(k=>`<i class="${k<(rec[i]?.s||0)?'on':''}">★</i>`).join('')}</small></button>`).join('')}
const roadNow=()=>GD.word(GD.E,KIND[sel]);
function start(){audio();store.set('sel',sel);if(LEVELS[sel]!==lv)build(sel);reset();skyAt=0;wx();G.mode='play';shot=null;show('hud');snapCam=true;{const r=roadNow();say(r?(K.word(W)==='ฟ้าโปร่ง'?'':K.word(W)+' ')+r:'ชุด'+CO.W[sel].n+' พร้อม!',2.4)}}
$('lv').onclick=e=>{const b=e.target.closest('button');if(b){sel=+b.dataset.i;menu();$('lv'+sel).focus({preventScroll:true})}};
$('go').onclick=()=>who===null?choose(true):start();
// หน้าเลือกคนเข็น: แต่งชุดของด่านที่เลือกอยู่ให้ดูเลย
let thenGo=false;function choose(go){thenGo=go;if(who===null){who=2;dress(sel)}G.mode='who';reset();G.mode='who';show('who');whoUI();$('wok').textContent=go?'เอาคนนี้ เข็นเลย':'เอาคนนี้'}
function whoUI(){const c=WH.LIST[who];$('wt').textContent=c.n;$('ws').textContent=`ชุด${CO.W[sel].n} ของ${LEVELS[sel].name}`;WH.LIST.forEach((_,i)=>$('w'+i).setAttribute('aria-pressed',i===who))}
$('wg').innerHTML=WH.LIST.map((c,i)=>`<button id="w${i}" data-i="${i}"><canvas width="200" height="200"></canvas><span>${c.n}</span></button>`).join('');WH.LIST.forEach((c,i)=>MUG.icon(c,$('w'+i).firstChild));
$('wg').onclick=e=>{const b=e.target.closest('button');if(!b)return;who=+b.dataset.i;dress(sel);G.cool=0;G.pow=100;G.idle=.2;whoUI();audio();tone(520*WH.LIST[who].p**.5,0,.09,.12,'square')};
$('wok').onclick=()=>{store.set('who',who);thenGo?start():menu()};$('chg').onclick=()=>choose(false);$('again').onclick=start;$('home').onclick=menu;$('quit').onclick=menu;
$('next').onclick=()=>{if(G.mode==='win'){if(sel===LAST)return menu();sel++}start()};
const pause=()=>{if(G.mode==='play'){G.mode='pause';G.hold=false;show('paused');grind&&(grind.gain.value=0)}};
$('pause').onclick=pause;$('resume').onclick=()=>{audio();G.mode='play';show('hud')};
const muteL=()=>$('mute').textContent=muted?'เปิดเสียง':'ปิดเสียง';muteL();$('mute').onclick=()=>{muted=!muted;store.set('mute',muted);if(master)master.gain.value=muted?0:.5;muteL()};
document.addEventListener('visibilitychange',()=>{if(document.hidden){pause();AC&&AC.suspend()}else AC&&AC.resume()});

const keys={};let pid=null,px=0;
// ปุ่มลอยบนมือถือ (ค่าเริ่มต้นของจอสัมผัส) สลับกลับเป็นนิ้วเดียวได้ในหน้าพัก
const touchy=matchMedia('(pointer:coarse)').matches;let pad=touchy&&store.get('pad',true),steer=0;const own={push:null,steer:null};
const turn=d=>{steer=d;$('steer').dataset.d=d},letGo=()=>{own.push=own.steer=null;G.hold=false;$('push').classList.remove('on');turn(0)};
function padUI(){const on=pad&&G.mode==='play';if(!on&&!$('pad').hidden)letGo();$('pad').hidden=!on;$('ctl').hidden=!touchy;$('ctl').textContent=pad?'เปลี่ยนเป็นเล่นนิ้วเดียว':'เปลี่ยนเป็นปุ่มลอย';
 $('h1').innerHTML=pad?'<b>ซ้าย</b> กดค้างเพื่อเข็น <b>ขวา</b> กดหลบซ้ายขวา':'<b>กดค้าง</b> เพื่อเข็น <b>เลื่อนนิ้ว</b> เพื่อหลบ'}
$('ctl').onclick=()=>{pad=!pad;store.set('pad',pad);padUI()};
{const side=e=>{const r=$('steer').getBoundingClientRect();turn(e.clientX<r.left+r.width/2?-1:1)},
 bind=(id,down,off,move)=>{const o=$(id);o.addEventListener('pointerdown',e=>{if(G.mode!=='play')return;e.preventDefault();audio();if(own[id]!==null)return;own[id]=e.pointerId;try{o.setPointerCapture(e.pointerId)}catch{}down(e)});
  if(move)o.addEventListener('pointermove',e=>{if(e.pointerId===own[id])move(e)});
  for(const t of['pointerup','pointercancel','lostpointercapture'])o.addEventListener(t,e=>{if(e.pointerId===own[id]){own[id]=null;off()}});o.addEventListener('contextmenu',e=>e.preventDefault())};
 bind('push',()=>{press();G.hold=true;$('push').classList.add('on')},()=>{G.hold=false;$('push').classList.remove('on')});bind('steer',side,()=>turn(0),side)}
const press=()=>{if(G.tired){G.pow+=4.5;G.flash=.12;tone(260+G.pow*5,0,.07,.12,'square')}else if(!G.hold)sfx.hup()};
$('c').addEventListener('pointerdown',e=>{if(G.mode!=='play'||pad&&e.pointerType==='touch')return;audio();press();if(pid!==null)return;pid=e.pointerId;px=e.clientX;G.hold=true;try{$('c').setPointerCapture(pid)}catch{}});
$('c').addEventListener('pointermove',e=>{if(e.pointerId!==pid)return;G.tx=clamp(G.tx+(e.clientX-px)/Math.min(innerWidth,560)*9,-2.8,2.8);px=e.clientX});
const up=e=>{if(e.pointerId===pid){pid=null;G.hold=false}};for(const t of['pointerup','pointercancel','lostpointercapture'])$('c').addEventListener(t,up);
$('c').addEventListener('contextmenu',e=>e.preventDefault());
// กันมือถือซูมหน้าเว็บตอนรัวนิ้ว iOS ไม่สนใจ user-scalable=no จึงต้องหยุดที่ event ทั้งฉากและปุ่มลอย
// ถ้าซูมค้างมาแล้ว คลาส zoomed เปิดให้ถ่างสองนิ้วซูมออกได้
{const vv=window.visualViewport,zoomed=()=>(vv?.scale||1)>1.01,noZoom=e=>{if(e.cancelable&&!(zoomed()&&(e.touches?.length>1||e.type.startsWith('gesture'))))e.preventDefault()};
 for(const id of['c','push','steer'])for(const t of['touchstart','touchmove','touchend'])$(id).addEventListener(t,noZoom,{passive:false});
 for(const t of['gesturestart','gesturechange','dblclick'])document.addEventListener(t,noZoom,{passive:false});
 document.addEventListener('touchmove',e=>{if(e.touches.length>1)noZoom(e)},{passive:false}); // บีบสองนิ้วบนหน้าเมนูและหน้าพัก
 let last=0;document.addEventListener('touchend',e=>{const q=e.timeStamp-last<350;last=e.timeStamp;if(q&&!e.target.closest('button,a,img'))noZoom(e)},{passive:false});
 vv?.addEventListener('resize',()=>document.documentElement.classList.toggle('zoomed',zoomed()))}
addEventListener('keydown',e=>{if(!$('share').hidden){if(e.key==='Escape')closeShare();return}if(e.key==='Escape'||e.key==='p')return G.mode==='pause'?$('resume').click():pause();if(G.mode!=='play'||e.repeat)return;keys[e.code]=1;if(['Space','ArrowUp','KeyW'].includes(e.code)){e.preventDefault();audio();press();G.hold=true}});
addEventListener('keyup',e=>{keys[e.code]=0;if(['Space','ArrowUp','KeyW'].includes(e.code))G.hold=false});
addEventListener('blur',()=>{letGo();for(const k in keys)keys[k]=0});

// ตกหลุม: ครกสะดุด เสียจังหวะกับแรงนิดหน่อย ไม่เสียครก น้ำขังลึกกว่า
function pitFall(o){const wet=wetNow()>=0;G.v*=wet?.15:.3;if(!G.tired)G.pow-=G.turbo>0?0:wet?11:8;G.dip=1;GD.spat(4);G.shake=calm?0:.22;tone(85,0,.2,.4,'sine',40);say(pick(LINE.pit),1.1);if(wet)splash(P(o.s,o.x,.2),18,'#b98f73',1.5,1.5);else for(let i=0;i<5;i++)smoke(P(o.s,o.x+(Math.random()-.5),.2),V((Math.random()-.5)*2,.8,.4),'#dfa47c',.4,.8,1)}
function hurt(kb,cost){G.v=-kb;G.pow-=G.turbo>0?0:cost;G.shake=calm?0:.45;sfx.hit();say(pick(LINE.hit),1.1);if(wetNow()>=0)splash(P(G.s+1,G.x,.4),16,'#cfe2ee',1.5,1.3);else puff(P(G.s+1,G.x,.6),9,'#ffe2b8')}
function step(dt){
 const sl=at(S,G.s),st=clamp((keys.ArrowRight||keys.KeyD?1:0)-(keys.ArrowLeft||keys.KeyA?1:0)+steer,-1,1);
 G.tx=clamp(G.tx+st*6*dt,-2.8,2.8);G.time+=dt;G.turbo=Math.max(0,G.turbo-dt);
 const E=GD.fx(G.x);if((G.slick-=dt)>0)E.grip=Math.min(E.grip,5);const rest=rests.findIndex(r=>Math.abs(r-G.s)<5);
 if(rest>=0&&rest!==G.inRest&&!G.tired){sfx.rest();say(pick(LINE.rest))}G.inRest=rest;
 const down=sl<-.04;if(down&&!G.down&&!G.tired)say(pick(LINE.down));G.down=down;
 if(G.tired){G.vx=0;
  G.v+=((sl>.06?-9.5:sl<-.04?0:-3.5)-G.v)*1.6*dt;G.pow+=9*dt;
  if(rest>=0||G.s<=.5)G.v*=1-6*dt;
  if(G.pow>=45){G.tired=false;G.v=Math.max(G.v,-1);say('จับได้แล้ว!')}
 }else{
  const pushing=G.hold;let vt,r;
  if(pushing){vt=(5.6-6.2*Math.max(0,sl))*(G.turbo>0?1.55:1)*E.push;r=2.8;if(G.turbo<=0)G.pow-=(5.5+22*Math.max(0,sl))*E.cost*dt*(rest>=0?.2:1)}
  else{vt=sl>.07?-sl*3.4*E.back:sl<-.04?1.2-sl*18:0;r=sl<-.04?2:4;G.pow+=(rest>=0?42*E.rest:sl>.07?17:26)*dt;if(sl>.2&&sayCd<=0&&G.v<-.4)say(pick(LINE.slip))}
  G.v+=(vt-G.v)*Math.min(1,r*dt);
  {const w=(G.tx-G.x)*5;G.vx=E.grip===Infinity?w:G.vx+(w-G.vx)*Math.min(1,E.grip*dt);G.x=clamp(G.x+G.vx*Math.min(dt,.2),-3.1,3.1);if(Math.abs(G.x)>3.09)G.vx=0} // ทางลื่น: ครกตามมือช้าแล้วไถลเลย
  if(pushing&&sayCd<=0&&Math.random()<dt*.35)say(pick(LINE.push));
  if(G.pow<=0){G.pow=0;G.tired=true;G.falls++;hudLife();say(pick(LINE.tired),2);sfx.fail();navigator.vibrate&&navigator.vibrate(120);if(G.falls>=lv.life)return lose()}
 }
 G.pow=clamp(G.pow,0,100);G.s=Math.max(0,G.s+G.v*dt);G.top=Math.max(G.top,G.s);if(G.s===0&&G.v<0)G.v=0;
 // ชนของ
 for(const o of objs){if(o.done)continue;if(o.type==='buf'){o.ox=o.x;o.x=Math.sin(G.time*lv.bufV+o.ph)*2.4}
  const ds=o.s-G.s,dx=Math.abs(o.x-G.x);if(o.k&&ds>0&&ds<16&&!G.seen[o.k]&&sayT<=0){G.seen[o.k]=1;say((o.type==='buf'?'ระวัง':'หลบ')+TH.N[o.k][0]+'!',1.6)}if(Math.abs(ds)>3)continue;
  if(o.type==='stone'||o.type==='buf'){if(ds>-.6&&ds<1.75&&dx<(o.type==='buf'?1.95:1.7)&&G.v>.05){G.s=Math.min(G.s,o.s-1.75>0&&ds>.8?o.s-1.75:G.s);hurt(3.2,9);if(o.type==='buf'){const[a,b,d]=TH.N[o.k][3];tone(a,.05,d,.18,'sawtooth',b)}if(Math.random()<.6)say(o.k==='porter'?'ขอโทษครับพี่!':'ชน'+TH.N[o.k][0]+'!',1.2)}}
  else if(o.type==='moss'){if(GD.E.damp>.3&&!o.in&&Math.abs(ds)<1&&dx<1.35&&Math.abs(G.v)>.2){o.in=true;G.v*=.35;{const d=G.x>=o.x?1:-1;G.vx=d*4;G.tx=clamp(G.tx+d*.8,-2.8,2.8);G.slick=.7}G.pow-=G.turbo>0||G.tired?0:5;G.shake=calm?0:.15;tone(520,0,.28,.16,'sine',170);say(pick(LINE.moss),1.2)}else if(o.in&&Math.abs(ds)>2)o.in=false}
  else if(o.type==='pit'){if(!o.in&&Math.abs(ds)<.9&&dx<1.25&&Math.abs(G.v)>.2){o.in=true;pitFall(o)}else if(o.in&&Math.abs(ds)>1.9)o.in=false}
  else if(Math.abs(ds)<1.5&&dx<1.55&&!G.tired){o.done=true;o.o.visible=false;sfx.get();puff(P(o.s,o.x,1.2),10,'#ffd75e');
   if(o.type==='ing'){G.got.push(o.i);hudIng();say('ได้'+ING[o.i][0]+'!')}else if(o.type==='rice'){G.pow=Math.min(100,G.pow+40);say('ข้าวเหนียว แรงมา!')}else{G.turbo=5;say('ยาดม…ซู้ดดด!')}}}
 // หินร่วง
 if(lv.rock){G.rockT-=dt;if(G.rockT<=0&&G.s<lv.L-60&&G.s>12){G.rockT=lv.rock*(.7+Math.random()*.6);const rk=THINGS[sel][2],o=rk==='stone'?mesh(stoneG,fallM):TH.make(rk);if(rk==='stone')o.scale.setScalar(.85);world.add(o);rocks.push({o,s:G.s+58,x:clamp(G.x+(Math.random()-.5)*3,-2.7,2.7),v:6+lv.slope*9})}}
 for(const r of rocks){r.s-=r.v*dt;const ds=r.s-G.s;if(!r.hit&&Math.abs(ds)<1.5&&Math.abs(r.x-G.x)<1.6){r.hit=true;r.vx=r.x>G.x?5:-5;if(!G.tired)hurt(5,16)}if(r.hit)r.x+=r.vx*dt;if(ds<-14){r.dead=true;world.remove(r.o)}}
 rocks=rocks.filter(r=>!r.dead);
 if(G.s>=lv.L){win()}
}
const starSvg=on=>`<svg width="46" height="46" viewBox="0 0 24 24"><path d="M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700 5.700 21.300l1.500-7.100L1.800 9.400 9 8.600z" fill="${on?'#ffc53d':'#e6d3ab'}" stroke="${on?'#c4552a':'#d3bd90'}" stroke-linejoin="round"/></svg>`;
// ข้อมูลฉากตอนจบรอบ สำหรับรูปแชร์
const stamp=()=>{const ms=nowMs(),h=K.sunAt(ms,...lv.pos).alt,M0=K.moonAt(ms,...lv.pos),d=new Date(ms+252e5);
 return{night:h<-1,at:G.mode==='win'?1:clamp(G.top/lv.L,.02,.98),prof:Array.from({length:101},(_,i)=>at(H,i/100*lv.L)/at(H,lv.L)),
  info:`${lv.at}${lv.alt?` สูง ${lv.alt.toLocaleString('en')} ม.`:''}${lv.gk==='est'?'':` ทางจริงชัน${lv.gk==='max'?'สุด':''} ${Math.round(lv.grade)}%`}`,
  when:`${d.getUTCDate()} ${'ม.ค. ก.พ. มี.ค. เม.ย. พ.ค. มิ.ย. ก.ค. ส.ค. ก.ย. ต.ค. พ.ย. ธ.ค.'.split(' ')[d.getUTCMonth()]} ${K.clock(ms)}${(hasW||fakeW)&&!W.y?' '+K.word(W):''}${roadNow()&&!W.y?' '+roadNow():''}${h<-1&&M0.alt>0?' '+K.moonWord(M0):''}`}};
let result=null,shot=null; // ผลรอบล่าสุด กับภาพฉากสำหรับหน้าแชร์
function finish(mode,r,label){G.mode=mode;G.hold=false;G.winT=0;result={name:lv.name,place:lv.name,n:sel+1,time:fmt(G.time),ing:[...G.got],...r,...stamp()};
 $('stars').hidden=mode!=='win';$('stars').innerHTML=[0,1,2].map(i=>starSvg(i<r.stars)).join('');$('et').textContent=r.head;$('es').textContent=r.sub;
 $('e1').textContent=result.time;$('e2').textContent=r.stat[1];$('e2t').textContent=r.stat[0];$('e3').textContent=G.got.length+'/5';
 $('next').textContent=label;$('again').hidden=mode!=='win';
 setTimeout(()=>{if(G.mode===mode&&result&&$('share').hidden&&$('menu').hidden){if(!shot)snap();show('end');$('next').focus({preventScroll:true})}},2200);show('none')}
function win(){G.s=lv.L+5;G.x=0;G.v=0;$('say').classList.remove('on');sfx.win();
 const n=G.got.length,stars=1+(n===5)+(G.time<=lv.par),b=rec[sel],best=!b||G.time<b.t,all=sel===LAST;
 rec[sel]={t:best?G.time:b.t,w:best?roadNow():b.w,s:Math.max(stars,b?.s||0)};store.set('rec',rec);if(!all&&open<=sel){open=sel+1;store.set('open',open)}
 finish('win',{win:true,stars,head:all?'พิชิตอินทนนท์ ยอดสูงสุดในไทย!':`ถึง${lv.peak}แล้ว!`,
  sub:n<5?`ส้มตำยังขาดเครื่องอีก ${5-n} อย่าง`:G.time>lv.par?`อยากได้ดาวเวลา ต้องไม่เกิน ${fmt(lv.par)} นาที`:best&&b?'สถิติใหม่ของคุณ':'เข็นเก่งจนครกยังงง',stat:['ครกหลุดมือ',G.falls+' ครั้ง']},
  all?'กลับไปเลือกด่าน':`ด่านต่อไป ${LEVELS[sel+1].name}`)}
function lose(){const left=Math.max(1,Math.ceil(lv.L-G.top)),far=lv.L-left;
 finish('lose',{win:false,stars:0,head:left<=40?'อีกนิดเดียวแท้ ๆ':pick(['ครกหนีกลับบ้านแล้ว','ครกไม่รอใคร','เข็นครกขึ้นภูเขา มันยากอย่างนี้นี่เอง']),sub:`อีก ${left} เมตรจะถึง${lv.peak}`,stat:['ไปได้ไกล',far+' ม.']},'เข็นใหม่')}

/* ---------- หน้าแชร์: วาดรูป 1080x1350 ในเครื่องผู้เล่น ไม่ส่งข้อมูลไปไหน ---------- */
const URL_='https://games.pskpro.com/khen-khrok/', PW=1080, PH=1350, SH=980;
function snap(w=PW,h=SH){const g=G,won=g.mode==='win',s=g.s;while(won&&g.winT<1.3)pose(.05); // รอให้ครกตั้งตรงก่อนถ่าย
 const p=won?P(s,0).add(V(6.6,2.5,.4)):P(s+5.2,g.x*.3+3.4,2.9),l=P(s,g.x).add(V(0,won?1.25:1.15,won?.7:.5));
 R.setPixelRatio(1);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=48;cam.updateProjectionMatrix();cam.position.copy(p);cam.lookAt(l);sky.position.copy(p);
 R.render(scene,cam);shot=document.createElement('canvas');shot.width=w;shot.height=h;shot.getContext('2d').drawImage(R.domElement,0,0,w,h);
 size();pose(0);R.render(scene,cam);return shot}
const icons=Promise.all(ICON.map(p=>new Promise(ok=>{const m=new Image();m.onload=()=>ok(m);m.onerror=()=>ok(null);m.src='data:image/svg+xml,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="144" height="144" viewBox="0 0 24 24">${p}</svg>`)})));
// ขอบบนของแผ่นล่างคือรูปทางขึ้นของด่านนั้น เส้นทึบ = ทางที่เข็นผ่านแล้ว
async function poster(r){const[ic]=await Promise.all([icons,...['600 40px Mitr','500 40px Mitr','400 40px Chonburi'].map(f=>document.fonts.load(f,'ครก Ab1').catch(()=>{}))]);
 const c=document.createElement('canvas');c.width=PW;c.height=PH;const x=c.getContext('2d'),L=64,Rt=PW-64,TH='400 $px Chonburi,serif',B='600 $px Mitr,sans-serif',Md='500 $px Mitr,sans-serif';
 const paper=r.night?'#1c2550':'#fff6e2',ink=r.night?'#fff6e2':'#1c2550',soft=r.night?'#b9c1e6':'#6b5a48',clay=r.night?'#ff8a5c':'#c4552a',red=r.night?'#ff8f7a':'#d92b2b';
 const txt=(s,X,y,px,font,col,max=Rt-L,al='left')=>{x.textAlign=al;do x.font=font.replace('$',px);while(x.measureText(s).width>max&&(px-=2)>20);x.fillStyle=col;x.fillText(s,X,y);return x.measureText(s).width};
 const pill=(X,y,w,h,col)=>{x.fillStyle=col;x.beginPath();x.moveTo(X+h/2,y);x.arcTo(X+w,y,X+w,y+h,h/2);x.arcTo(X+w,y+h,X,y+h,h/2);x.arcTo(X,y+h,X,y,h/2);x.arcTo(X,y,X+w,y,h/2);x.fill()};
 x.lineJoin=x.lineCap='round';x.drawImage(shot,0,0);
 // หัวรูป
 const g=x.createLinearGradient(0,0,0,300);g.addColorStop(0,'#1c2550b8');g.addColorStop(1,'#1c255000');x.fillStyle=g;x.fillRect(0,0,PW,300);
 txt('เข็นครกขึ้นภูเขา',L,122,78,TH,'#fff6e2',720);txt(r.when,L,178,34,Md,'#fff6e2');
 x.font=B.replace('$',36);const lt=`ด่าน ${r.n}/${LEVELS.length}`,lw=x.measureText(lt).width+48;pill(Rt-lw,68,lw,64,'#fff6e2');txt(lt,Rt-lw/2,113,36,B,'#1c2550',400,'center');
 // รูปทางขึ้น
 const X=f=>f*PW,Y=f=>{const k=clamp(f,0,1)*100,i=Math.min(99,k|0);return 968-lerp(r.prof[i],r.prof[i+1],k-i)*176};
 const line=(a,b)=>{x.beginPath();for(let f=a;f<=b+1e-6;f+=.01)x.lineTo(X(f),Y(f));x.lineTo(X(b),Y(b))};
 x.fillStyle=paper;line(0,1);x.lineTo(PW,PH);x.lineTo(0,PH);x.fill();
 x.lineWidth=12;if(r.at<1){x.strokeStyle=soft;x.setLineDash([2,24]);line(r.at,1);x.stroke();x.setLineDash([])}x.strokeStyle=clay;line(0,r.at);x.stroke();
 if(r.win){const fx=PW-92,fy=Y(fx/PW);x.strokeStyle='#7b4a26';x.lineWidth=10;x.beginPath();x.moveTo(fx,fy);x.lineTo(fx,fy-132);x.stroke();x.fillStyle='#d92b2b';x.beginPath();x.moveTo(fx,fy-134);x.lineTo(fx-92,fy-102);x.lineTo(fx,fy-68);x.fill()}
 else{const mx=X(r.at),my=Y(r.at),s='หลุดมือตรงนี้';x.font=B.replace('$',32);const w=x.measureText(s).width+44,px=clamp(mx-w/2,L/2,PW-w-L/2);x.fillStyle='#d92b2b';x.beginPath();x.moveTo(mx-16,my-44);x.lineTo(mx+16,my-44);x.lineTo(mx,my-20);x.fill();pill(px,my-100,w,58,'#d92b2b');txt(s,px+w/2,my-60,32,B,'#fff',400,'center');x.fillStyle='#fff6e2';x.strokeStyle='#d92b2b';x.lineWidth=10;x.beginPath();x.arc(mx,my,15,0,7);x.fill();x.stroke()}
 // เนื้อความ
 let hw=Rt-L;if(r.win){const p=new Path2D('M12 2l3 6.600 7.200.8-5.400 4.800 1.500 7.100L12 17.700 5.700 21.300l1.500-7.100L1.800 9.400 9 8.600z');for(let i=0;i<3;i++){x.save();x.translate(Rt-276+i*94,1000);x.scale(3.7,3.7);x.fillStyle=i<r.stars?'#ffc53d':r.night?'#36427a':'#ecdcb8';x.fill(p);x.restore()}hw-=300}
 txt(r.win?r.place:r.head,L,1074,r.win?84:76,TH,r.win?ink:red,hw);txt(r.win?r.info:r.sub,L,1132,36,Md,soft,r.win?Rt-L:Rt-L);
 const cols=[[L,'เวลา',r.time],[L+232,...r.stat]];for(const[cx,a,b]of cols){txt(a,cx,1186,28,Md,soft,210);txt(b,cx,1240,50,B,ink,210)}
 txt('เครื่องส้มตำ '+r.ing.length+'/5',L+500,1186,28,Md,soft,440);ic.forEach((m,i)=>{if(m){x.globalAlpha=r.ing.includes(i)?1:.2;x.drawImage(m,L+494+i*90,1194,62,62)}});x.globalAlpha=1;
 x.fillStyle='#d92b2b';x.fillRect(0,1272,PW,78);txt(r.win?'เข็นไวกว่านี้ได้ไหม':'ใครเข็นถึงมาช่วยที',L,1325,38,B,'#fff',430);txt('games.pskpro.com/khen-khrok',Rt,1325,36,Md,'#fff',560,'right');
 return new Promise(ok=>c.toBlob(ok,'image/jpeg',.9))}
let file=null,pic='';
const shareText=r=>r.win?`เข็นครกขึ้น${r.name}สำเร็จ! ได้ ${r.stars} ดาว ใช้เวลา ${r.time} นาที ใครเข็นไวกว่านี้มาแข่งกัน`:`เข็นครกขึ้น${r.name}ไม่ไหว ${r.sub} ใครเข็นถึงมาช่วยที`;
async function openShare(){if(!result)return;if(!shot)snap();const r=result;file=null;$('pic').removeAttribute('src');$('pic').alt=`${r.head} ${r.sub}`;$('smsg').textContent='กำลังวาดรูป…';for(const i of['sgo','save'])$(i).disabled=true;show('share');
 const b=await poster(r);if(r!==result||!b)return;URL.revokeObjectURL(pic);pic=URL.createObjectURL(b);$('pic').src=pic;$('smsg').textContent='';
 file=new File([b],`khen-khrok-${r.n}.jpg`,{type:'image/jpeg'});for(const i of['sgo','save'])$(i).disabled=false;$('sgo').focus({preventScroll:true})}
const closeShare=()=>{show('end');$('shr').focus({preventScroll:true})};
const copy=async()=>{const s=shareText(result)+'\n'+URL_;try{await navigator.clipboard.writeText(s);return true}catch{const a=document.createElement('textarea');a.value=s;a.style.cssText='position:fixed;opacity:0;user-select:text;-webkit-user-select:text';document.body.append(a);a.select();let ok=false;try{ok=document.execCommand('copy')}catch{}a.remove();return ok}};
const save=()=>{const a=document.createElement('a');a.href=pic;a.download=file.name;document.body.append(a);a.click();a.remove()};
$('shr').onclick=openShare;$('sx').onclick=closeShare;
$('save').onclick=()=>{save();$('smsg').textContent='ถ้ารูปไม่ลงเครื่อง ให้กดค้างที่รูปแล้วเลือกบันทึก'};
$('copy').onclick=async()=>{$('smsg').textContent=await copy()?'คัดลอกข้อความและลิงก์แล้ว':'คัดลอกไม่ได้ ลิงก์คือ '+URL_};
$('sgo').onclick=async()=>{const d={files:[file],text:shareText(result)+'\n'+URL_};
 try{if(navigator.canShare?.(d))await navigator.share(d);else if(navigator.share)await navigator.share({text:shareText(result),url:URL_});
  else{save();$('smsg').textContent=await copy()?'บันทึกรูปและคัดลอกลิงก์แล้ว นำไปวางโพสต์ได้เลย':'บันทึกรูปแล้ว นำไปโพสต์ได้เลย'}}
 catch(e){if(e.name!=='AbortError')$('smsg').textContent='เปิดเมนูแชร์ไม่ได้ ลองบันทึกรูปหรือคัดลอกลิงก์แทน'}};

/* ---------- วาดทุกเฟรม ---------- */
let snapCam=true;const cp=V(0,0,0),cl=V(0,0,0),tmp=V(0,0,0);let clock=0;
function pose(dt){
 clock+=dt;const g=G,play=g.mode==='play',won=g.mode==='win',lost=g.mode==='lose';if(lost){g.winT+=dt;g.v+=((g.winT<1.7&&g.s>1?-9:0)-g.v)*Math.min(1,2.5*dt);g.s=Math.max(0,g.s+g.v*dt);if(g.winT>.55&&!shot&&dt)snap()}const mv=play||lost?g.v:0;
 place(hero,g.s,g.x);g.dip=Math.max(0,(g.dip||0)-dt*2.2);hero.position.y-=Math.sin(g.dip*Math.PI)*.34;g.roll-=mv*dt/RAD;krokSpin.rotation.x=g.roll;
 g.side+=((g.tired?1:0)-g.side)*Math.min(1,6*dt);g.step+=(Math.abs(mv)*2.1+(play&&g.hold?2:0))*dt;
 const sw=Math.sin(g.step*1.6),push=play&&g.hold&&!g.tired;
 const bw=body.who,hump=bw.hump||0;man.position.set((g.x>0?-1.9:1.9)*g.side,0,1.95-g.side*.2-bw.dz*(1-g.turn));WH.stool.visible=false;man.rotation.y=g.side*Math.PI*.92;
 let lean=push?-.66:-.42,arm=push?1.95:1.75,bend=.15;
 if(g.mode==='menu'){lean=-.38+Math.sin(clock*2)*.03}
 if(g.tired){lean=-.35;arm=2.7+Math.sin(clock*16)*.4}
 // ปล่อยมือ: หันมายิ้ม (แรงเกิน 60) หรือหอบตามระดับ ยิ่งหยุดหอบบ่อยหรือครกหลุดมือยิ่งหอบหนักขึ้น
 const lazy=(play||g.mode==='who')&&!g.hold&&!g.tired;g.idle=lazy?g.idle+dt:0;const look=lazy&&g.idle>.3;g.turn+=((look?1:0)-g.turn)*Math.min(1,(look?9:16)*dt);if(g.turn<.01)g.turn=0;const U=g.turn;
 if(look){let n=0;if(g.pow<60){if(!g.puffed){g.puffed=1;g.stops++}n=Math.min(5,Math.ceil((60-g.pow)/15+.01)+Math.min(4,g.falls+Math.floor((g.stops-1)/2)))}else g.puffed=0;
  // แรงเกิน 80: เก๊กหล่อหรือเก๊กสวยตามคนเข็น
  if(g.pow>80){if(!g.cool){g.cool=body.who.f&&!body.who.kid?2:1;g.pant=-1}}else if(g.cool){g.cool=0;g.pant=-1}
  if(n!==g.pant||g.idle-dt<=.3){if(sayT<=0||n>g.pant||g.idle-dt<=.3)if(g.time>2)say(g.cool?pick(COOL[body.who.kid?2:g.cool-1]):n?`${pick(Math.random()<.4&&(body.who.kid?KID:body.who.old?OLD:0)||PANT[n])} (หอบ Lv.${n})`:pick(PANT[0]),1.6);g.pant=n;g.huff=0}
  if(n&&dt&&(g.huff-=dt)<=0){g.huff=[0,1.1,.75,.55,.42,1.3][n];haa(n);const h=s=>head.localToWorld(tmp.set(s,-.1,-.4)).clone();smoke(h(0),V((Math.random()-.5)*.4,.35,1.2),dimC('#fff'),.16+n*.04,.6,.35+n*.1);
   if(n>1)splash(head.localToWorld(tmp.set((Math.random()<.5?-1:1)*.3,.25,0)).clone(),n,dimC('#bfe6ff'),.8,1.1);
   if(n===3||n===4)for(const s of[-1,1])smoke(head.localToWorld(tmp.set(s*.34,.08,0)).clone(),head.localToWorld(tmp.set(s*2.4,.3,0)).clone().sub(head.getWorldPosition(new T.Vector3())).multiplyScalar(.5),dimC('#fff'),.6,.6,.5)}}
 else if(!lazy&&!U)g.cool=0;if(!lazy)g.puffed=0;
 const pn=Math.max(0,g.pant),cl0=g.cool,br=pn?Math.sin(clock*[0,6,9,12,16,3][pn]):Math.sin(clock*3)*.4,sit=U*(pn===5?1:0);
 if(U){lean=lerp(lean,[cl0===1?.24:cl0===2?.12:.1+br*.04,.08+br*.05,-.12+br*.1,-.4+br*.1,-.46+br*.13,.3+br*.04][pn],U);lean-=hump*(1-.35*sit);man.rotation.y+=U*Math.PI*(1-g.side);man.position.z+=U*(pn>2?.3:.42);man.position.y=-.62*sit}
 torso.scale.set(bw.w*(1+U*br*.05*pn),1,bw.w*(1+U*br*.07*pn));{const d=sak.userData;sak.position.set(U*.62,lerp(.45,-.02,U),lerp(d.z,-.1,U));sak.rotation.set(d.r*(1-U)-U*lean,0,.7*(1-U));}
 if(U&&cl0===2)man.rotation.z=Math.sin(clock*2.5)*.07*U;else man.rotation.z=0;
 WH.thumb.visible=U>.4&&cl0===1&&!!bw.thumb;
 MUG.pose(U,cl0?5+cl0:pn,clock,dt,body.fz);
 torso.rotation.x=lean;head.rotation.x=lerp(-lean*.7+hump*.4,-lean*1.1+.42+(pn>2?br*.12:0),U);head.rotation.z=U*(pn?pn>3?Math.sin(clock*5)*.16:0:cl0===1?-.16+Math.sin(clock*2)*.05:cl0===2?.24+Math.sin(clock*2.5)*.08:Math.sin(clock*4)*.14);torso.position.y=.88+Math.abs(sw)*.05*(mv?1:0);
 arms.forEach((a,i)=>{a.a.rotation.x=arm+(g.tired?(i?.5:-.5)*Math.sin(clock*13):0);a.f.rotation.x=bend;
  // ท่ามือตอนหันมา [ยกหน้า, กางออก, งอศอก]: ยิ้มโบกมือ เท้าเอว เท้าเข่า ห้อยแขน
  const q=U&&(cl0===1&&bw.thumb&&!i?[1.6+Math.sin(clock*3)*.08,.5,.3]:cl0===1?(i?[1.15,.05,1.75]:[-.25,.75,1.5]):cl0===2?(i?[2.7,.75,1.5]:[-.25,.75,1.5]):pn===0?(i?[.25,.55,.5]:[2.75,.25+Math.sin(clock*9)*.35,.25]):pn<3?[-.25,.75,1.5]:pn<5?[.95,.12,.1+br*.1]:[-.15,.6,.1]);a.a.rotation.x=U?lerp(a.a.rotation.x,q[0],U):a.a.rotation.x;a.a.rotation.z=U?(i?1:-1)*q[1]*U:0;if(U)a.f.rotation.x=lerp(bend,q[2],U)});
 const amp=clamp(Math.abs(mv)*.28,0,.9);legs.forEach((l,i)=>{const p=i?sw:-sw;l.a.rotation.x=.12+p*amp+(amp<.1?(i?.4:-.35):0);l.f.rotation.x=-.25-Math.max(0,-p)*amp*.9;WH.skirt.rotation.x=1.35*sit;WH.skirt.scale.z=1+amp*.5*(1-sit);if(sit){l.a.rotation.x=lerp(l.a.rotation.x,1.45+Math.sin(clock*9+i*2)*.05,sit);l.a.rotation.z=(i?1:-1)*.28*sit;l.f.rotation.x=lerp(l.f.rotation.x,-.1,sit)}else{l.a.rotation.z=0;if(U&&pn>2){l.a.rotation.x+=.28*U;l.f.rotation.x-=.35*U}}});sak.visible=true;
 if(won){g.winT+=dt;const u=clamp(g.winT/1,0,1),e=u*u*(3-2*u);krokSpin.rotation.x=lerp(g.roll%(Math.PI*2),0,e);krok.rotation.z=-Math.PI/2*e;krokSpin.position.y=lerp(RAD,1,e);man.position.z=lerp(1.95,1.5,e);man.position.y=bw.kid?.78*e:0;if(bw.kid){WH.stool.visible=e>.05;WH.stool.position.set(man.position.x,-.7*(1-e),man.position.z)}
  const pd=Math.abs(Math.sin(g.winT*5));torso.rotation.x=lerp(lean,-.2,e);if(u===1){sak.visible=false;poundS.visible=true;poundS.position.set(0,2.05+pd*.7,0);arms.forEach(a=>{a.a.rotation.x=1.75+pd*.55});if(pd<.1&&!g.pd){g.pd=1;tone(95,0,.16,.35,'sine',55);puff(hero.localToWorld(V(0,2.1,0)),3,pick(ING)[1])}if(pd>.5)g.pd=0}}
 else{krok.rotation.z=0;krokSpin.position.y=RAD;poundS.visible=false}
 if(dt&&!won)runFx(dt,mv,push,sw,g.sw||0);g.sw=sw;
 for(const d of mist)if(d.t>0){d.t-=dt;const u=Math.max(0,d.t/d.d);d.m.position.addScaledVector(d.v,dt);d.v.multiplyScalar(1-1.2*dt);d.m.scale.setScalar(d.s*(.6+(1-u)*2));d.m.material.opacity=d.o*u;if(d.t<=0)d.m.visible=false}
 for(const d of spray)if(d.t>0){d.t-=dt;d.v.y-=9*dt;d.m.position.addScaledVector(d.v,dt);d.m.scale.setScalar(d.s*Math.max(.01,Math.min(1,d.t*4)));if(d.t<=0)d.m.visible=false}
 for(const d of dust)if(d.t>0){d.t-=dt;d.v.y-=5*dt;d.m.position.addScaledVector(d.v,dt);d.m.scale.setScalar(Math.max(.01,d.t*1.8));if(d.t<=0)d.m.visible=false}
 for(const o of objs){if(o.type==='moss'){o.o.visible=GD.E.damp>.05;continue}if(o.done||Math.abs(o.s-g.s)>120)continue;if(o.type==='buf'){place(o.o,o.s,o.x);o.o.rotation.x=0;const dir=Math.cos(g.time*lv.bufV+o.ph)>0;o.o.rotation.y+=dir?0:Math.PI;if(o.k!=='buffalo')TH.move(o.k,o.o,clock,o.ph);else{o.o.userData.legs.forEach((l,i)=>l.rotation.z=Math.sin(clock*4+(i%3?0:3))*.3);o.o.userData.h.rotation.z=Math.sin(clock*1.6)*.1}}else if(o.type==='pit')o.o.userData.w.visible=rainL.visible;else if(o.type==='stone')TH.steam(o.o,clock);else{o.o.position.y=at(H,o.s)+o.y+Math.sin(clock*3+o.s)*.14;o.o.rotation.set(0,clock*1.6,0)}}
 for(const r of rocks){r.o.position.copy(P(r.s,r.x,.8+Math.abs(Math.sin(r.s*.55))*.7));r.o.rotation.x=r.s*1.1;if(Math.random()<dt*7)wetNow()>=0?splash(P(r.s,r.x,.2),4,'#b9cbd6',1.2,1.2):puff(P(r.s,r.x,.2))}
 // กล้อง
 const sl=at(S,g.s+2),tall=innerWidth<innerHeight;let p,l,k=calm?20:5;
 if(g.mode==='menu'){const a=-.75+Math.sin(clock*.25)*.12;p=P(0,0).add(V(Math.sin(a)*(tall?9.2:8),2.7,Math.cos(a)*(tall?9:7.8)+.9));l=P(0,0).add(V(0,tall?.3:.6,.9));}
 else if(g.mode==='who'){p=P(0,0).add(V(.5,2.3,tall?8:7));l=P(0,0).add(V(tall?0:2.7,tall?-.55:.9,1.9))}
 else if(won){const a=.9+g.winT*.22;p=P(g.s,0).add(V(Math.sin(a)*(tall?8.5:7),3.3,-Math.cos(a)*(tall?8.5:7)));l=P(g.s,0).add(V(0,tall?-.9:-.4,0));k=2.5}
 else{const back=(tall?7.6:7)+g.side*3.5+g.turn*1.5;if(g.tired)k=9;p=P(g.s-back,g.x*.55,0);p.y=Math.max(p.y+3.1,at(H,g.s)+4.1-sl*back*.55);l=P(g.s+5.5-g.turn*3.4,g.x*.35,1.1-g.turn*.5)}
 if(snapCam){cp.copy(p);cl.copy(l);snapCam=false}else{const f=1-Math.exp(-k*dt);cp.lerp(p,f);cl.lerp(l,f)}
 cam.position.copy(cp);g.shake=Math.max(0,g.shake-dt);if(g.shake)cam.position.add(V((Math.random()-.5)*g.shake,(Math.random()-.5)*g.shake,0));cam.lookAt(cl);
 sky.position.copy(cam.position);tickSky(dt);
 sun.target.position.copy(hero.position);sun.position.copy(hero.position).addScaledVector(lightDir,52);
 // HUD
 if(play||won||lost){$('dist').textContent=`${Math.min(lv.L,g.s|0)}/${lv.L} ม.`;$('time').textContent=fmt(g.time);const top=at(H,lv.L),d=$('dot');d.setAttribute('cx',g.s/lv.L*292+4);d.setAttribute('cy',46-at(H,g.s)/top*38-3);
  const f=$('fill');f.style.width=Math.max(6,g.pow)+'%';f.className=g.turbo>0?'turbo':g.pow<28||g.tired?'low':'';
  const near=rocks.some(r=>!r.hit&&r.s-g.s<40&&r.s>g.s);
  $('tip').textContent=g.tired?'รัวนิ้วเร็ว! ครกกลิ้งแล้ว':near?TH.N[THINGS[sel][2]][0]+'กลิ้งมา หลบ!':g.inRest>=0&&g.pow<95?'ปล่อยมือ พักเติมแรงในศาลา':g.down&&g.pow<95?'ทางลง ปล่อยมือได้ ครกกลิ้งเอง แรงขึ้นไว':g.turbo>0?'พลังยาดม เข็นฟรีไม่เปลืองแรง':g.pow<70&&Math.abs(at(S,g.s))<.05&&g.s>8?'ทางราบ ปล่อยมือพักได้ ครกไม่ไหล':g.pow<28&&g.hold?'แรงจะหมด ปล่อยพักก่อน':g.time<5?(pad?'กดซ้ายค้างเพื่อเข็น กดขวาเพื่อหลบ':'กดค้างเพื่อเข็น เลื่อนนิ้วเพื่อหลบ'):'';if(pad){$('push').classList.toggle('sos',g.tired);$('pt').textContent=g.tired?'รัว!':'เข็น'}}
 sayCd-=dt;if(sayT>0){sayT-=dt;tmp.set(man.position.x,2.75*(.35+.65*body.who.s),1.6);hero.localToWorld(tmp);tmp.project(cam);const e=$('say'),w=e.offsetWidth/2;e.style.transform=`translate(${clamp((tmp.x+1)/2*innerWidth-w,8,innerWidth-w*2-8)}px,${(1-tmp.y)/2*innerHeight-46}px)`;if(sayT<=0)e.classList.remove('on')}
 if(grind)grind.gain.setTargetAtTime(play?Math.min(.9,Math.abs(g.v)*.16):0,AC.currentTime,.08)
}
const poundS=new T.Group();mesh(cyl(.09,.16,1.5,8),M('#9a6636'),0,.2,0,poundS);poundS.visible=false;hero.add(poundS);
let dpr=Math.min(devicePixelRatio||1,1.8);
function size(){const w=innerWidth,h=innerHeight;R.setPixelRatio(dpr);R.setSize(w,h,false);cam.aspect=w/h;cam.fov=w<h?66:52;cam.updateProjectionMatrix()}addEventListener('resize',size);size();
let last=0,slow=0;function frame(t){if(!window.krokStop)requestAnimationFrame(frame);const raw=(t-last)/1000;last=t;const dt=clamp(raw,0,.05);
 if(raw>.03&&raw<.2){if(++slow>70&&dpr>1){dpr=Math.max(1,dpr-.4);slow=0;size()}else if(slow>70){GD.low();slow=0}}else slow=Math.max(0,slow-1);
 if(G.mode==='pause'){R.render(scene,cam);return}if(G.mode==='play')step(dt);pose(dt);if(G.mode!=='menu'&&G.mode!=='who')music();R.render(scene,cam)}
window.krok={GD,KIND,WH,wear:i=>{who=i;dress(sel)},choose,CO,TH,THINGS,sky:(t,w)=>{fakeT=t;fakeW=w;skyAt=0;wxText()},G,LEVELS,snap,win,lose,step,pose,start,menu,draw:()=>R.render(scene,cam),pick:n=>{sel=n},get objs(){return objs},get rocks(){return rocks},get rests(){return rests},get slope(){return at(S,G.s)}};
const boot=d=>{if(d&&d.sel!=null)sel=clamp(d.sel|0,0,open);menu();if(d&&d.s>0){reset();Object.assign(G,{s:d.s,time:d.time,falls:d.falls,got:d.got||[],pow:100,mode:'pause'});objs.forEach(o=>{if(o.type==='ing'&&G.got.includes(o.i)){o.done=true;o.o.visible=false}});hudIng();show('paused');G.mode='play';pose(.01);G.mode='pause'}
 $('load').remove();requestAnimationFrame(t=>{last=t;frame(t)})};
const hot=window.claude?.hot;hot?.snapshot?.(()=>({sel,...(G.mode==='play'||G.mode==='pause'?{s:G.s,time:G.time,falls:G.falls,got:G.got}:{})}));
hot?.ready?hot.ready(boot):boot(hot?.data??{});
document.fonts?.load('600 40px Mitr','ศาลา').then(()=>signs.forEach(f=>f())).catch(()=>{});
}
}
