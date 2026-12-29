/* พื้นถนนตามอากาศ: เปียก โคลน ชื้น ร้อน น้ำค้างแข็ง และเอฟเฟกต์บนหน้าจอ
   kind 0 ทางดิน 1 ลาดยาง 2 ทางหิน  ค่าทุกตัว 0-1  ปรับเกณฑ์ใน calc ปรับผลตอนเข็นใน fx
   ลวดลายวาดใน shader ของพื้น ไม่มีไฟล์ภาพ  เครื่องช้าเรียก low() ตัดร่องน้ำกับรอยแตก */
window.KrokGround=(T,calm)=>{
 const cl=v=>Math.max(0,Math.min(1,v)),sm=(a,b,v)=>{v=cl((v-a)/(b-a));return v*v*(3-2*v)},mixN=(a,b,t)=>a+(b-a)*t;
 const U={wet:{value:0},mud:{value:0},damp:{value:0},heat:{value:0},frost:{value:0},kind:{value:0},t:{value:0},sky:{value:new T.Color()},tr:{value:new Array(12).fill(0)},trS:{value:0}};
 const KEY=['wet','mud','damp','heat','frost'],E={wet:0,mud:0,damp:0,heat:0,frost:0};let aim={...E};
 // อากาศ -> สภาพพื้น  h ความสูงดวงอาทิตย์ (องศา)
 function calc(w,h){const o={wet:0,mud:0,damp:0,heat:0,frost:0};if(!w)return o;const dry=w.rain<.2;
  if(!dry){o.wet=mixN(.4,1,sm(.2,4,w.rain));o.mud=mixN(.12,1,sm(.6,3.8,w.rain))}
  else o.damp=sm(.2,.65,w.fog);
  if(dry&&w.temp!==undefined){o.heat=sm(28.5,33.5,w.temp)*sm(12,30,h)*(1-sm(.45,.8,w.cloud));o.frost=sm(6.5,3,w.temp)*(1-sm(18,30,h))*(1-sm(.5,.85,w.cloud))}
  return o}
 const word=(o,kind)=>o.mud>.45?(kind===1?'ถนนลื่น':kind===2?'หินลื่น':'ทางเป็นโคลน'):o.wet>.2?'ทางเปียก':o.frost>.25?'ริมทางเป็นน้ำแข็ง':o.heat>.25?'ทางร้อนระอุ':o.damp>.35?(kind===2?'ตะไคร่ลื่น':'ริมทางลื่น'):'';
 // ผลตอนเข็น: grip Infinity = เกาะเหมือนทางแห้ง ยิ่งน้อยยิ่งไถล  back ไหลลง  push ความเร็วเข็น  cost แรงที่ใช้  rest แรงที่คืนในศาลา
 function fx(x){const e=Math.abs(x),side=sm(1.7,2.3,e);let slip=E.wet<.05?0:mixN(.25,1,cl((E.wet-.4)/.6))*(U.kind.value===1?.85:1);
  slip=Math.max(slip,E.damp*mixN(.22,.8,side),E.frost*.95*side);
  return{grip:slip<.04?Infinity:1/mixN(.02,.18,slip),back:1+.3*cl(E.wet)*mixN(.6,1,E.mud),push:1-.1*E.mud*(U.kind.value?.5:1),cost:1+.12*E.heat,rest:1+.24*E.heat}}
 const m=new T.MeshStandardMaterial({vertexColors:true,flatShading:true,roughness:1});
 m.defines={...m.defines};m.onBeforeCompile=s=>{Object.assign(s.uniforms,{uWet:U.wet,uMud:U.mud,uDamp:U.damp,uHeat:U.heat,uFrost:U.frost,uKind:U.kind,uT:U.t,uSky:U.sky,uTr:U.tr,uTrS:U.trS});
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nattribute vec3 rd;varying vec3 vR;').replace('#include <begin_vertex>','#include <begin_vertex>\nvR=rd;');
 s.fragmentShader=s.fragmentShader.replace('#include <common>',`#include <common>
varying vec3 vR;uniform float uWet,uMud,uDamp,uHeat,uFrost,uKind,uT;uniform vec3 uSky;uniform float uTr[12],uTrS;float gShine,gFlat;
float h1(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.13+p.y*3.7);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}
float vt(vec2 p){p.x+=p.y*.5;vec2 i=floor(p),f=fract(p);float a=h1(i),d=h1(i+1.);return f.x>f.y?a+(h1(i+vec2(1,0))-a)*(f.x-f.y)+(d-a)*f.y:a+(h1(i+vec2(0,1))-a)*(f.y-f.x)+(d-a)*f.x;}
vec3 vo(vec2 p){vec2 i=floor(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=i+vec2(x,y);vec2 o=c+.15+.7*vec2(h1(c),h1(c+17.3));float d=distance(p,o);if(d<a){b=a;a=d;id=h1(c+5.1);}else if(d<b)b=d;}return vec3(a,b-a,id);}`)
 .replace('#include <color_fragment>',`#include <color_fragment>
 {vec3 c=diffuseColor.rgb;vec2 p=vR.xy;float road=vR.z,far=length(vViewPosition),lod=1.-smoothstep(26.,60.,far);gShine=0.;gFlat=0.;
 float n=vt(p*.9),n2=vt(p*vec2(.62,.4)+7.),edge=smoothstep(2.1,3.7,abs(p.x)+(n-.5)*1.6);
 if(road>.5){
  float stone=step(1.5,uKind),asph=step(.5,uKind)*(1.-stone);float gap=0.;
  if(asph>.5){float g=dot(c,vec3(.33));c=mix(vec3(.105,.108,.125),vec3(.155,.155,.17),clamp((g-.18)*5.,0.,1.));
   float ln=step(abs(p.x),.09)*step(fract(p.y/6.),.55)+step(abs(abs(p.x)-3.45),.07);c=mix(c,vec3(.78,.62,.2)*(abs(p.x)<1.?1.:1.15),ln*(.55+.45*step(.35,n)));
   c=mix(c,vec3(.42,.2,.1),step(3.62,abs(p.x)));}
  if(stone>.5){vec3 v=vo(p*vec2(.95,.8));gap=(1.-smoothstep(.06,.1,v.y))*lod;c=mix(mix(vec3(.36,.31,.26),vec3(.52,.47,.40),v.z),vec3(.33,.17,.09),gap);}
  float dirt=1.-max(asph,stone);
  // ฝน: เข้มขึ้น เป็นโคลน มีแอ่งกับร่องน้ำ
  if(uWet>.01){float w=clamp(uWet,0.,1.);
  c*=mix(1.,mix(.52,.62,asph),w);c=mix(c,vec3(.17,.075,.036)*(1.+.35*step(.5,n)),uMud*dirt*.72);
  float pv=n2*.8+vt(p*1.6)*.2-mix(1.,.64,smoothstep(0.,.6,w))+uMud*.035;float pud=smoothstep(.0,.012,pv);float rim=smoothstep(-.05,-.04,pv)-pud;
  c=mix(c,c*.62,rim*w);
  float riv=0.;
#ifndef LOW
  float mx=p.x+sin(p.y*.33)*.55+(vn(vec2(p.y*.5,3.))-.5)*1.1;
  riv+=1.-smoothstep(.05,.13,abs(mx-1.55));riv+=1.-smoothstep(.04,.10,abs(mx+1.9));riv+=1.-smoothstep(.03,.08,abs(mx+.2+sin(p.y*.21)*.6));riv=clamp(riv,0.,1.)*uMud*(1.-asph*.75);
#endif

  float flow=smoothstep(.62,.8,vn(vec2(p.x*7.,p.y*1.6+uT*5.)));
  float water=max(pud*step(.01,w),riv);c=mix(c,mix(vec3(.12,.11,.11),vec3(.33,.16,.075),uMud*dirt),water*.85);c+=flow*riv*vec3(.32,.33,.34);
  gShine=max(water*mix(1.,.55,uMud*dirt),w*mix(.05,.3,asph));gFlat=water;}
  // หมอก: ชื้นเป็นหย่อม ตะไคร่ริมทาง
  if(uDamp>.01){float dp=smoothstep(.46,.475,vt(p*.6+3.)*.8+n*.2);c*=1.-uDamp*(.16+.26*dp);gShine=max(gShine,uDamp*dp*.16);
  float moss=uDamp*(1.-asph*.6)*smoothstep(.56,.575,edge*.62+vt(p*1.5)*.42);
  c=mix(c,mix(vec3(.10,.17,.045),vec3(.19,.29,.07),step(.5,vt(p*2.6))),moss*.88);}
  // แดดร้อน: ซีด แตกระแหง ไอร้อนไกล ๆ เหมือนมีน้ำ
  if(uHeat>.01){
#ifndef LOW
  vec3 k=vo(p*mix(1.15,.3,asph)+asph*(vt(p*2.)-.5)*.35);float cr=(1.-smoothstep(mix(.035,.008,asph),mix(.075,.02,asph),k.y))*lod*(1.-stone);
#else
  vec3 k=vec3(.5);float cr=0.;
#endif

  c=mix(c,mix(vec3(.72,.44,.25),vec3(.86,.58,.35),k.z),uHeat*dirt*.82);c=mix(c,c*1.5+.04,uHeat*asph*.5);c=mix(c,c*1.2+vec3(.08,.05,.02),uHeat*stone);
  c=mix(c,vec3(.27,.12,.055)*mix(1.,.35,asph),cr*uHeat*mix(.9,.6,asph));
  float mir=smoothstep(15.,26.,far)*(1.-smoothstep(70.,110.,far))*smoothstep(.38,.62,vn(vec2(p.x*.5,p.y*.22+uT*.25))+.12*sin(uT*3.+p.y));gShine=max(gShine,uHeat*mir*mix(.7,1.,asph));}
  // น้ำค้างแข็งริมทาง
  if(uFrost>.01){float fr=uFrost*smoothstep(.52,.535,edge*.75+vt(p*1.8)*.34);c=mix(c,vec3(.78,.88,.97),fr*.9);c=mix(c,vec3(.70,.80,.90),uFrost*.12);
  gShine=max(gShine,fr*.12+uFrost*step(.985,h1(floor(p*9.)))*fr);}
  // รอยครกกับรอยเท้า
  if(uMud*(1.-asph)>.02&&p.y>max(0.,uTrS-19.)&&p.y<uTrS){float q=p.y*.5;int k0=int(floor(q));float tx=mix(uTr[k0%12],uTr[(k0+1)%12],fract(q));
   float td=abs(p.x-tx),be=uMud*(1.-stone*.6)*smoothstep(uTrS-19.,uTrS-13.,p.y);float tr=be*step(td,.95);c=mix(c,c*(.62+.3*step(.5,fract(p.y*1.4))),tr*.75);c=mix(c,c*1.7,be*step(.95,td)*step(td,1.16));gShine*=1.-tr*.6;}
 }else{
  c*=mix(1.,.66,uWet);c=mix(c,c*vec3(.72,.95,.8),uDamp*.55);c=mix(c,vec3(dot(c,vec3(.6,.5,.1)))*vec3(1.35,1.02,.42),uHeat*.72);
  if(uFrost>.01){float fr=uFrost*smoothstep(.42,.45,vt(p*.6)*.7+vt(p*1.9)*.4);c=mix(c,vec3(.74,.85,.94),fr*.82);}
 }
 diffuseColor.rgb=c;}`)
 .replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>\n{vec3 up=normalize((viewMatrix*vec4(0.,1.,.12,0.)).xyz);normal=normalize(mix(normal,up,gFlat*.95));}`)
 .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=mix(1.,.16,clamp(gShine,0.,1.));`)
 .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>\n{float f=pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),2.2);totalEmissiveRadiance+=uSky*gShine*mix(.22,1.,f);diffuseColor.rgb*=1.-gShine*.45;}`)};

 // ใบไม้พุ่มไม้
 const leaf=new T.MeshStandardMaterial({color:0xffffff,flatShading:true,roughness:.95}),TINT={wet:new T.Color('#9fb5a8'),damp:new T.Color('#b4cbbd'),heat:new T.Color('#f0d79a'),frost:new T.Color('#e3f0ff')};
 // ตะไคร่บนทางหิน เห็นเฉพาะตอนชื้น
 const mossM=new T.MeshStandardMaterial({color:'#4d7a24',flatShading:true,roughness:.6,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 function moss(q){const g=new T.Group();for(const[r,y,s]of[[1.15,.02,1],[.7,.035,.8]]){const n=9,p=[],k=Array.from({length:n},()=>r*(.75+q()*.45));for(let i=0;i<n;i++){const a=i/n*6.283,b=(i+1)/n*6.283,v=k[(i+1)%n];p.push(0,y,0,Math.cos(a)*k[i]*1.2,y,-Math.sin(a)*k[i],Math.cos(b)*v*1.2,y,-Math.sin(b)*v)}const e=new T.BufferGeometry();e.setAttribute('position',new T.Float32BufferAttribute(p,3));e.computeVertexNormals();const o=new T.Mesh(e,mossM);o.receiveShadow=true;g.add(o)}g.visible=false;return g}

 /* ---------- บนหน้าจอ: อยู่ขอบจอเป็นหลัก กลางจอโล่งให้เห็นทาง ---------- */
 const D=document,box=D.getElementById('fx'),lay={};for(const k of['heat','damp','dark','ice'])box.append(lay[k]=Object.assign(D.createElement('div'),{className:'fx-'+k}));
 const cv=D.createElement('canvas');box.append(cv);const x=cv.getContext('2d');let W=0,H=0,drops=[],spats=[],at=0,iced=false,dirty=false;
 const R=Math.random,edge=()=>{const v=R()*.2;return R()<.5?v:1-v};
 function size(){const k=Math.min(1.25,devicePixelRatio||1);W=cv.width=Math.round(innerWidth*k);H=cv.height=Math.round(innerHeight*k);dirty=true;iced=false}addEventListener('resize',size);size();
 const born=()=>{const top=R()<.3;return{x:top?R():edge(),y:top?R()*.22:R()*.95,r:(.006+R()*R()*.017),v:R()<.35?.02+R()*.07:0,t:0,d:2.5+R()*4}};
 function ice(){iced=true;const c=D.createElement('canvas');c.width=c.height=300;const y=c.getContext('2d');y.strokeStyle='#fff';const br=(a,b,an,l,d)=>{const e=a+Math.cos(an)*l,f=b+Math.sin(an)*l;y.lineWidth=d*1.2;y.beginPath();y.moveTo(a,b);y.lineTo(e,f);y.stroke();if(d>1)for(const s of[-1,1])for(const k of[.45,.75])br(a+(e-a)*k,b+(f-b)*k,an+s*1.05,l*.42,d-1)};for(let i=-2;i<3;i++)br(0,0,.785+i*.33,[190,150,240,140,200][i+2],3);
  lay.ice.textContent='';for(let i=0;i<4;i++){const m=i?D.createElement('canvas'):c;if(i){m.width=m.height=300;m.getContext('2d').drawImage(c,0,0)}m.className='c'+i;lay.ice.append(m)}}
 function screen(dt,on){const S={heat:on*E.heat,damp:on*E.damp,dark:on*E.mud,ice:on*E.frost};if(S.ice>.02&&!iced)ice();
  for(const k in S){const v=S[k]<.02?0:Math.round(S[k]*25)/25;if(lay[k].v!==v){lay[k].v=v;lay[k].style.opacity=v;lay[k].hidden=!v}}
  if((at-=dt)>0)return;const st=calm?1:.07,q=st-at;at=st;const n=on&&E.wet>.1?Math.round(mixN(5,24,cl((E.wet-.4)/.6))):0;
  drops=drops.filter(d=>calm||(d.t+=q)<d.d&&d.y<1.05);if(drops.length>n)drops.length=n;while(drops.length<n&&(calm||R()<.5||drops.length<n*.6))drops.push(born());
  spats=spats.filter(s=>(s.t+=q)<4&&on);if(!drops.length&&!spats.length){if(dirty){x.clearRect(0,0,W,H);dirty=false}return}
  dirty=true;x.clearRect(0,0,W,H);
  for(const d of drops){if(!calm&&d.v&&d.t>.8)d.y+=d.v*q;const r=d.r*Math.min(W,H)*1.3,a=calm?1:Math.min(1,d.t*5,(d.d-d.t)*2),X=d.x*W,Y=d.y*H;x.globalAlpha=Math.max(0,a);if(d.v){x.fillStyle='rgba(225,238,245,.2)';x.fillRect(X-r*.3,Y-r*5,r*.6,r*5)}
   const g=x.createLinearGradient(0,Y-r,0,Y+r);g.addColorStop(0,'rgba(40,55,66,.42)');g.addColorStop(1,'rgba(240,248,252,.62)');x.fillStyle=g;x.beginPath();x.ellipse(X,Y,r*.85,r,0,0,7);x.fill();x.fillStyle='#ffffffe6';x.beginPath();x.arc(X-r*.3,Y-r*.35,r*.17,0,7);x.fill()}
  for(const s of spats){x.globalAlpha=Math.min(.85,(4-s.t)*.6);x.fillStyle=s.c;x.beginPath();s.p.forEach(([a,b])=>x.lineTo(s.x*W+a*W,s.y*H+b*W+s.t*3));x.fill()}x.globalAlpha=1}
 // โคลนหรือน้ำกระเด็นใส่จอ
 function spat(n){if(calm||E.mud<.4||U.kind.value===1)return;for(;n--&&spats.length<16;){const r=.008+R()*.02;spats.push({x:edge(),y:.55+R()*.42,t:0,c:U.kind.value?'#5b5046':'#5c3018',p:Array.from({length:7},(_,k)=>{const v=r*(.7+R()*.6);return[Math.cos(k*.9)*v,Math.sin(k*.9)*v]})})}}

 // เปียกใน 8 วินาที แห้งช้ากว่ามาก  snap = เข้าค่าเป้าหมายทันที (นอกการเล่น)
 function tick(dt,{snap,s,x:hx,on}){U.t.value=(U.t.value+dt)%3600;for(const k of KEY){const d=aim[k]-E[k];E[k]=snap?aim[k]:E[k]+Math.sign(d)*Math.min(Math.abs(d),dt*(d>0?.12:k==='wet'||k==='mud'?.012:.05));U[k].value=E[k]}
  leaf.color.setRGB(1,1,1);for(const k in TINT)if(E[k]>0)leaf.color.lerp(TINT[k],E[k]);mossM.opacity=cl(E.damp*1.1,0,1)*.92;
  if(s<.3&&snap||s<U.trS.value-24)U.tr.value.fill(hx);const i=Math.max(0,Math.floor(s/2));U.tr.value[i%12]=U.tr.value[(i+1)%12]=hx;U.trS.value=s;screen(dt,on)}
 return{m,leaf,moss,U,E,calc,word,fx,tick,spat,aim:o=>{aim=o},kind:k=>{U.kind.value=k},low:()=>{if(m.defines.LOW)return;m.defines.LOW=1;m.needsUpdate=true}};
};
