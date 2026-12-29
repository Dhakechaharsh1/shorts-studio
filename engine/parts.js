// Parts library: ready-made, reusable props. New episodes add to this file, so each one gets easier to build.
import {THREE,V,clamp,lerp,smooth,rng,hash,mat,glow,box,boxG,cyl,ball,caps,mesh,group,tubeG,plateG,ringPts,springG,instanced,mergeGeometries,textTex,bake,fbm} from './core.js';

export const HERO='#ff8a1c';                       // the one orange part the viewer should follow
export function heroMat(kind='paint',o={}){const m=mat(kind,HERO,{metal:.05,rough:.5,emissive:new THREE.Color(HERO),emissiveIntensity:.12,...o});return m}

// hex bolts with washers. pts: [[x,y,z]...], axis 'x'|'y'|'z' (which way the head points), sign ±1
export function bolts(pts,size=.02,axis='z',m){const hg=new THREE.CylinderGeometry(size,size,size*.9,6),wg=new THREE.CylinderGeometry(size*1.5,size*1.5,size*.25,20);hg.translate(0,size*.6,0);const g=mergeGeometries([hg,wg]);const r={x:[0,0,-Math.PI/2],'-x':[0,0,Math.PI/2],y:[0,0,0],'-y':[Math.PI,0,0],z:[Math.PI/2,0,0],'-z':[-Math.PI/2,0,0]}[axis];return instanced(g,m||mat('steel','#c9ccd2',{rough:.4}),pts.map(p=>({p,r})))}

// wire rope with twisted strands; move it along its length with rope.userData.scroll(metres)
export function rope(len,r,color='#8b9098',o={}){const m=o.hero?heroMat('rope',{metal:.3,rough:.5}):mat('rope',color,{});const lay=r*9;['map','normalMap','roughnessMap'].forEach(k=>{m[k]=m[k].clone();m[k].repeat.set(3,len/lay);m[k].needsUpdate=true});const c=cyl(r,r,len,m,0,len/2,0,18);c.userData.scroll=d=>['map','normalMap','roughnessMap'].forEach(k=>m[k].offset.y=(d/lay)%1);return c}

// T-section guide rail
export function tRail(len,m){const o=[[-.045,0],[.045,0],[.045,.011],[.0085,.018],[.0085,.062],[-.0085,.062],[-.0085,.018],[-.045,.011]];const g=plateG(o,len,.001,[],2);g.rotateX(-Math.PI/2);g.translate(0,len/2,0);return mesh(g,m)}

// 3D arrow that points along +y, length grows with set(k)
export function arrow(color=HERO,r=.03,len=.3){const m=glow(color,1.15),g=new THREE.Group(),s=cyl(r,r,1,m,0,.5,0,20),h=cyl(0,r*2.6,r*4.4,m,0,0,0,28);[s,h].forEach(x=>{x.castShadow=false;x.receiveShadow=false});g.add(s,h);g.userData.noAO=true;g.userData.set=k=>{g.visible=k>.02;const L=len*k;s.scale.y=Math.max(.001,L);s.position.y=L/2;h.position.y=L+r*1.8;h.scale.setScalar(clamp(k*2))};g.userData.set(1);return g}

// sparks: stateless fountain. emit(list of {t0,p,dir,spread,speed,n}) evaluated at time t
export class Sparks{constructor(max=420){this.g=boxG(.006,1,.006,0);this.m=new THREE.InstancedMesh(this.g,new THREE.MeshBasicMaterial({color:new THREE.Color(1,1,1),toneMapped:false,blending:THREE.AdditiveBlending,transparent:true,depthWrite:false}),max);this.m.frustumCulled=false;this.m.userData.noAO=true;this.m.castShadow=false;this.max=max;this.o=new THREE.Object3D();this.c=new THREE.Color()}
  // continuous(t, src(t)->{p,dir,on}, opts)
  draw(t,sources){let n=0;const o=this.o,up=V(0,1,0),v=V(0,0,0),p=V(0,0,0);
    for(const s of sources){const rate=s.rate||160,life=s.life||.55,i0=Math.floor((t-life)*rate),i1=Math.floor(t*rate);
      for(let i=i0;i<=i1&&n<this.max;i++){const b=i/rate,age=t-b;if(age<0||age>life)continue;const e=s.at(b);if(!e||hash(i*3.1+s.seed)>e.on)continue;const L=life*(.35+.65*hash(i*1.7+s.seed));if(age>L)continue;
        const sp=(s.speed||3)*(.35+.9*hash(i*5.3+s.seed)),sx=s.spread??.5;v.copy(e.dir).multiplyScalar(sp).add(V(hash(i*7.7+s.seed)-.5,hash(i*9.1+s.seed)-.5,hash(i*11.3+s.seed)-.5).multiplyScalar(sp*sx*2));
        const grav=s.gravity??9;p.copy(e.p).addScaledVector(v,age);p.y-=.5*grav*age*age;v.y-=grav*age;const spd=v.length(),k=1-age/L;o.position.copy(p);o.quaternion.setFromUnitVectors(up,v.normalize());const w=(s.width||1)*(.6+.8*hash(i*2.3));o.scale.set(w,Math.max(.012,spd*.02*(s.len||1)),w);o.updateMatrix();this.m.setMatrixAt(n,o.matrix);
        const h=k*k;this.c.setRGB(7*h+1.6*k,4.1*h*k+.5*k,.9*h*h*k);this.m.setColorAt(n,this.c);n++}}
    this.m.count=n;this.m.instanceMatrix.needsUpdate=true;if(this.m.instanceColor)this.m.instanceColor.needsUpdate=true;this.m.visible=n>0}}

// soft puffs of dust/smoke. draw(list of {p, r, a})
export class Puffs{constructor(max=60,color='#e9e2d6'){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d'),g=x.createRadialGradient(64,64,4,64,64,62);g.addColorStop(0,'rgba(255,255,255,.9)');g.addColorStop(.5,'rgba(255,255,255,.35)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,128,128);const t=new THREE.CanvasTexture(c);this.g=new THREE.Group();this.g.userData.noAO=true;this.s=[];for(let i=0;i<max;i++){const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,color,transparent:true,opacity:0,depthWrite:false}));s.visible=false;this.g.add(s);this.s.push(s)}}
  draw(l){this.s.forEach((s,i)=>{const q=l[i];s.visible=!!q&&q.a>.004;if(s.visible){s.position.copy(q.p);s.scale.setScalar(q.r);s.material.opacity=q.a}})}}

// little vinyl-toy person. pose({arms:0..1, fear:0..1, look:[yaw,pitch], squat, wave})
export function person({shirt='#e5484d',pants='#2f3f66',skin='#f1b48a',hair='#3a2418',shoes='#f4f1ea',helmet=null}={}){
  const g=new THREE.Group(),S=mat('plain',skin,{rough:.55}),T=mat('plaster',shirt,{rough:.85}),P=mat('plaster',pants,{rough:.9}),H=mat('plain',hair,{rough:.65}),K=mat('plain','#15171c',{rough:.15}),W=mat('plain',shoes,{rough:.6});
  const body=new THREE.Group();g.add(body);
  const tg=new THREE.LatheGeometry([[0,0],[.15,0],[.178,.03],[.182,.12],[.172,.3],[.15,.42],[.10,.485],[.05,.5],[0,.5]].map(p=>new THREE.Vector2(...p)),32);const torso=mesh(tg,T,0,.52,0);torso.scale.z=.78;body.add(torso);
  const hood=mesh(new THREE.TorusGeometry(.085,.034,12,28),T,0,1.0,-.01,Math.PI/2);body.add(hood);
  const head=new THREE.Group();head.position.set(0,1.05,0);body.add(head);
  const skull=ball(.165,S,0,.16,0,36);skull.scale.set(1,1.03,.96);head.add(skull);
  const cap=mesh(new THREE.SphereGeometry(.178,36,20,0,Math.PI*2,0,Math.PI*.52),H,0,.178,-.014,-.42);head.add(cap);const tuft=ball(.06,H,.05,.335,.03,18);tuft.scale.set(1.5,.7,1);head.add(tuft);if(helmet){cap.visible=tuft.visible=false;const hm=mat('plain',helmet,{rough:.35});head.add(mesh(new THREE.SphereGeometry(.192,36,18,0,Math.PI*2,0,Math.PI*.5),hm,0,.2,-.008,-.1),mesh(new THREE.CylinderGeometry(.215,.222,.018,36),hm,0,.2,.018,.1),box(.05,.03,.36,hm,0,.385,-.01,.012))}
  [-1,1].forEach(s=>{const e=ball(.03,S,s*.163,.15,0,16);e.scale.x=.6;head.add(e)});
  const eyes=[-1,1].map(s=>{const e=ball(.0235,K,s*.062,.165,.148,18);e.scale.z=.5;const hi=ball(.007,glow('#ffffff',1),s*.062+.008,.176,.161,8);head.add(e,hi);return[e,hi]});
  const brows=[-1,1].map(s=>{const b=caps(.0085,.045,H,s*.063,.222,.148);b.rotation.z=Math.PI/2;head.add(b);return b});
  const mouth=ball(.026,mat('plain','#7a2a2a',{rough:.6}),0,.085,.147,18);mouth.scale.set(1,.3,.35);head.add(mouth);
  const smile=mesh(new THREE.TorusGeometry(.038,.007,8,20,Math.PI),mat('plain','#7a2a2a',{rough:.6}),0,.108,.15,.12,0,Math.PI);head.add(smile);
  const arms=[-1,1].map(s=>{const a=new THREE.Group();a.position.set(s*.165,.95,0);const u=caps(.047,.17,T,0,-.11,0);const f=new THREE.Group();f.position.y=-.22;f.add(caps(.042,.13,T,0,-.08,0),ball(.05,S,0,-.2,0,18));a.add(u,f);body.add(a);a.userData.f=f;return a});
  const legs=[-1,1].map(s=>{const l=new THREE.Group();l.position.set(s*.085,.55,0);l.add(caps(.066,.33,P,0,-.24,0));const sh=box(.12,.075,.2,W,0,-.505,.03,.035);l.add(sh);g.add(l);return l});
  g.userData.pose=({arms:A=0,fear=0,yaw=0,pitch=0,squat=0,float=0,t=0,wave=0,wipe=0}={})=>{
    head.rotation.set(-pitch,yaw,Math.sin(t*2)*.02);const w=Math.sin(t*17)*.12*fear;
    arms.forEach((a,i)=>{const s=i?1:-1;a.rotation.set(-A*.25,0,s*(.16+A*2.35+w*(i?1:-1)));a.userData.f.rotation.set(-.25-A*.1,0,s*(A*.35))});
    if(wave){arms[1].rotation.z=lerp(arms[1].rotation.z,2.55+Math.sin(t*11)*.28,wave);arms[1].userData.f.rotation.z=lerp(arms[1].userData.f.rotation.z,.35,wave)}
    if(wipe){arms[1].rotation.set(lerp(0,-1.5,wipe),0,lerp(.16,.95,wipe));arms[1].userData.f.rotation.set(0,0,lerp(0,1.9,wipe))}
    legs.forEach((l,i)=>{const s=i?1:-1;l.rotation.set(float*(.25*s+.2*Math.sin(t*9+i)),0,s*float*.18)});body.position.y=-squat*.12;legs.forEach(l=>l.scale.y=1-squat*.16);g.position.y=g.userData.y0||0;
    mouth.visible=fear>.25;mouth.scale.set(1,.35+fear*.95,.35);smile.visible=!mouth.visible;brows.forEach((b,i)=>{const s=i?1:-1;b.position.y=.222+fear*.022;b.rotation.z=Math.PI/2-s*fear*.38});eyes.forEach(([e])=>e.scale.set(1+fear*.22,1+fear*.3,.5))};
  g.userData.pose({});return g}

// room furniture picked by seed, for cutaway buildings
export function furnish(seed,w,h){const r=rng(seed),g=new THREE.Group(),pal=['#2a9d8f','#e76f51','#457b9d','#e9c46a','#8d6cab'],c=()=>pal[r()*pal.length|0],wood=mat('wood','#b07a4a'),k=r()*4|0;
  if(k===0){const m=mat('plaster',c());g.add(box(1.5,.38,.7,m,0,.27,0,.08),box(1.5,.5,.18,m,0,.62,-.28,.08),box(.18,.55,.7,m,-.75,.38,0,.08),box(.18,.55,.7,m,.75,.38,0,.08))}
  else if(k===1){g.add(box(1.4,.05,.65,wood,0,.74,0,.015));[-.62,.62].forEach(x=>g.add(box(.05,.72,.6,wood,x,.36,0,.01)));g.add(box(.55,.34,.03,mat('plain','#1b2430',{rough:.3}),.1,1.0,-.12,.012),box(.51,.3,.01,glow('#7fc4ff',.9),.1,1.0,-.1,0),box(.06,.12,.06,mat('steel','#888'),.1,.81,-.12,.01))}
  else if(k===2){for(let i=0;i<4;i++)g.add(box(1.3,.04,.32,wood,0,.2+i*.48,-.2,.008));[-.65,.65].forEach(x=>g.add(box(.04,1.75,.32,wood,x,.88,-.2,.008)));for(let i=0;i<26;i++){const y=i%3,hh=.24+r()*.14;g.add(box(.05+r()*.03,hh,.2,mat('plain',c()),-.55+(i/3|0)*.13+r()*.02,.22+y*.48+hh/2,-.18,.006))}}
  else{g.add(cyl(.32,.32,.04,wood,0,.72,0,32),cyl(.03,.03,.7,mat('steel','#777'),0,.36,0,16),cyl(.2,.22,.03,mat('steel','#777'),0,.02,0,28));[-.6,.6].forEach(x=>{const m=mat('plaster',c());g.add(cyl(.19,.17,.08,m,x,.46,0,28),cyl(.025,.025,.44,mat('steel','#777'),x,.22,0,12))})}
  const pot=cyl(.13,.1,.24,mat('plaster','#f0ede6'),w*.36,.12,.1,24),leaf=mat('plain','#3c9a4a',{rough:.7,side:THREE.DoubleSide});g.add(pot);for(let i=0;i<9;i++){const a=i/9*6.283,l=ball(.1,leaf,w*.36+Math.cos(a)*.12,.45+r()*.3,.1+Math.sin(a)*.12,12);l.scale.set(.5,1.7,.28);l.rotation.set(Math.sin(a)*.5,a,Math.cos(a)*-.5);g.add(l)}
  const lamp=cyl(.13,.2,.2,glow('#ffd79a',1.25),-w*.1,h-.62,.1,28);lamp.castShadow=false;g.add(lamp,cyl(.008,.008,.52,mat('plain','#222'),-w*.1,h-.27,.1,8));return g}

// hazy skyline for outdoor wide shots
export function skyline(n=90,seed=4,near=38,far=130,base=-6){const r=rng(seed),W=128,c=document.createElement('canvas');c.width=c.height=W;const x=c.getContext('2d');x.fillStyle='#fff';x.fillRect(0,0,W,W);for(let j=0;j<8;j++)for(let i=0;i<8;i++){x.fillStyle=r()>.25?'#8fb4cf':'#b9d4e6';x.fillRect(i*16+3,j*16+3,10,10)}const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.colorSpace=THREE.SRGBColorSpace;
  const g=boxG(1,1,1,0,1),m=new THREE.MeshStandardMaterial({map:t,roughness:.9}),l=[];for(let i=0;i<n;i++){const a=(r()-.5)*2.4,d=lerp(near,far,r()),h=(8+r()*34)*(1+d/140),w=6+r()*8;const f=clamp(d/far)*.45+.08,k=new THREE.Color(['#f6dcb8','#e6ebef','#efc3a0','#d5dde6'][r()*4|0]).lerp(new THREE.Color('#a9d3f2'),f);l.push({p:[Math.sin(a)*d,base+h/2,-Math.cos(a)*d],s:[w,h,w],c:k})}const im=instanced(g,m,l);im.castShadow=im.receiveShadow=false;im.userData.noAO=true;return im}

// ---------- construction kit ----------
const strut=(a,b,r,m)=>{const d=b.clone().sub(a),o=mesh(new THREE.BoxGeometry(r,d.length(),r),m);o.position.copy(a).addScaledVector(d,.5);o.quaternion.setFromUnitVectors(V(0,1,0),d.normalize());return o};
// square lattice tower piece standing on y=0
export function latticeBox(w,h,m,{leg=.11,bar=.055,bays=2,skip=[]}={}){const g=new THREE.Group(),k=w/2,C=[[-k,-k],[k,-k],[k,k],[-k,k]];C.forEach(([x,z])=>g.add(box(leg,h,leg,m,x,h/2,z,.012)));
  for(let s=0;s<4;s++){if(skip.includes(s))continue;const a=C[s],b=C[(s+1)%4];for(let i=0;i<=bays;i++){const y=clamp(i/bays*h,bar/2,h-bar/2);g.add(strut(V(a[0],y,a[1]),V(b[0],y,b[1]),bar,m))}for(let i=0;i<bays;i++){const y0=i/bays*h,y1=(i+1)/bays*h,f=(i+s)%2;g.add(strut(V((f?a:b)[0],y0,(f?a:b)[1]),V((f?b:a)[0],y1,(f?b:a)[1]),bar*.85,m))}}return g}
// triangular truss along +x from 0 to len
export function truss(len,w,h,m,{chord=.09,bar=.045,bay=1}={}){const g=new THREE.Group(),n=Math.round(len/bay);const A=x=>V(x,0,-w/2),B=x=>V(x,0,w/2),T=x=>V(x,h,0);g.add(strut(A(0),A(len),chord,m),strut(B(0),B(len),chord,m),strut(T(0),T(len),chord*1.15,m));for(let i=0;i<n;i++){const x0=i*len/n,x1=(i+1)*len/n,xm=(x0+x1)/2;[A,B].forEach(P=>g.add(strut(P(x0),T(xm),bar,m),strut(T(xm),P(x1),bar,m)));g.add(strut(A(x0),B(x0),bar,m),strut(i%2?A(x0):B(x0),i%2?B(x1):A(x1),bar*.8,m))}return g}
export {strut};

// ---------- water kit ----------
// rippled water surface material; call userData.flow(t) every frame so the ripples drift
export function waterMat(color='#1f93b5',o={}){const n=128,f=fbm(6,3,41),d=new Uint8Array(n*n*4),h=(x,y)=>f(((x+n)%n)/n,((y+n)%n)/n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=(y*n+x)*4,a=(h(x+1,y)-h(x-1,y))*9,b=(h(x,y+1)-h(x,y-1))*9,l=1/Math.hypot(a,b,1);d[i]=(-a*l*.5+.5)*255;d[i+1]=(-b*l*.5+.5)*255;d[i+2]=(l*.5+.5)*255;d[i+3]=255}
  const t=new THREE.DataTexture(d,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.needsUpdate=true;
  const m=new THREE.MeshStandardMaterial({color,roughness:.16,metalness:.1,transparent:true,opacity:.86,normalMap:t,side:THREE.DoubleSide,...o});m.normalScale.set(.55,.55);m.userData.flow=s=>t.offset.set(s*.035,s*.022);return m}
// pool of water with a cut front face. poly: footprint [[x,z]...]; cut: [[x,z],[x,z]] edges that show the inside. set(floorY, levelY)
export function pool(poly,cut,top,face){const g=new THREE.Group();g.userData.noAO=true;const sh=new THREE.ShapeGeometry(new THREE.Shape(poly.map(p=>new THREE.Vector2(p[0],-p[1]))));sh.rotateX(-Math.PI/2);const uv=sh.attributes.uv,ps=sh.attributes.position;for(let i=0;i<uv.count;i++)uv.setXY(i,ps.getX(i)*.11,ps.getZ(i)*.11);const s=mesh(sh,top);s.castShadow=false;s.renderOrder=2;g.add(s);
  const F=cut.map(([a,b])=>{const L=Math.hypot(b[0]-a[0],b[1]-a[1]),q=mesh(new THREE.PlaneGeometry(L,1),face,(a[0]+b[0])/2,0,(a[1]+b[1])/2,0,-Math.atan2(b[1]-a[1],b[0]-a[0]));q.castShadow=q.receiveShadow=false;q.renderOrder=1;g.add(q);return q});
  g.userData.set=(y0,y1)=>{s.position.y=y1;F.forEach(q=>{q.scale.y=Math.max(.001,y1-y0);q.position.y=(y0+y1)/2})};g.userData.face=on=>F.forEach(q=>q.visible=on);return g}
// flying water drops: same source format as Sparks
export class Drops{constructor(max=300,color='#e9f8ff',r=.06){this.m=new THREE.InstancedMesh(new THREE.SphereGeometry(r,8,6),new THREE.MeshBasicMaterial({color}),max);this.m.frustumCulled=false;this.m.userData.noAO=true;this.m.castShadow=false;this.max=max;this.o=new THREE.Object3D()}
  draw(t,src){let n=0;const o=this.o,v=V(0,0,0);for(const s of src){const rate=s.rate||120,life=s.life||.8;for(let i=Math.floor((t-life)*rate);i<=Math.floor(t*rate)&&n<this.max;i++){const b=i/rate,a=t-b;if(a<0||a>life)continue;const e=s.at(b);if(!e||hash(i*3.1+s.seed)>(e.on??1))continue;const sp=(s.speed||3)*(.5+.7*hash(i*5.3+s.seed)),k=(s.spread??.4)*2;v.copy(e.dir).multiplyScalar(sp).add(V(hash(i*7.7+s.seed)-.5,hash(i*9.1+s.seed)-.5,hash(i*11.3+s.seed)-.5).multiplyScalar(sp*k));o.position.copy(e.p).addScaledVector(v,a);o.position.y-=.5*(s.gravity??9)*a*a;o.scale.setScalar((s.size||1)*(.4+hash(i*2.3))*(1-.6*a/life));o.updateMatrix();this.m.setMatrixAt(n++,o.matrix)}}this.m.count=n;this.m.instanceMatrix.needsUpdate=true;this.m.visible=n>0}}
// ship hull, bow at +x, waterline at y=0. L length, B half beam, F freeboard, D draft
export function hullG(L=16,B=3,F=2,D=3.2,cols=['#1d7f8c','#f4f1ea','#8c2f3b']){const N=48,lv=[[F+.5,1],[F*.5,1],[.32,1],[.31,1],[.02,1],[0,1],[-D*.55,.985],[-D*.85,.9],[-D*.97,.7],[-D,0]],P=[],C=[],I=[],c=cols.map(k=>new THREE.Color(k));
  const hb=u=>u<.05?.86+u*2.8:u<.66?1:Math.pow(Math.max(0,1-Math.pow((u-.66)/.34,2.1)),.72);
  const M=lv.length*2-1;for(let i=0;i<=N;i++){const u=i/N;for(let j=0;j<M;j++){const k=j<lv.length?j:2*lv.length-2-j,s=j<lv.length?1:-1,[y,w]=lv[k],d=clamp((F-y)/(F+D)),uu=clamp(u+(u>.6?(u-.6)*.55*d:0)),x=-L/2+L*u-(u>.8?(u-.8)*5*d*1.3:0),yy=k===0?F+(u>.78?.55*smooth(.78,.86,u):0):y;P.push(x,yy,s*B*w*Math.max(.012,hb(uu)*(1-.18*d*smooth(.62,.95,u))));const q=k<3?c[0]:k<5?c[1]:c[2];C.push(q.r,q.g,q.b)}}
  for(let i=0;i<N;i++)for(let j=0;j<M-1;j++){const a=i*M+j,b=a+M;I.push(a,a+1,b,b,a+1,b+1)}
  const cap=[];for(let j=0;j<M;j++)cap.push(j);const base=P.length/3;for(let j=0;j<M;j++){P.push(P[j*3],P[j*3+1],P[j*3+2]);C.push(C[j*3],C[j*3+1],C[j*3+2])}for(let j=0;j<lv.length-1;j++){const a=base+j,b=base+M-1-j;I.push(a,b,a+1,b,b-1,a+1)}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(P,3));g.setAttribute('color',new THREE.Float32BufferAttribute(C,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2));g.setIndex(I);g.computeVertexNormals();g.userData.hb=u=>B*hb(u);return g}
// container ship toy. userData.deck = deck height
export function containerShip({L=16,B=3,F=2,D=3.2,seed=5}={}){const g=new THREE.Group(),r=rng(seed),hg=hullG(L,B,F,D),hull=mesh(hg,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.5,side:THREE.DoubleSide}));hull.userData.keep=true;g.add(hull);
  const pts=[];for(let i=0;i<=40;i++){const u=i/40;pts.push([-L/2+L*u,hg.userData.hb(u)*.97])}const deck=mesh(plateG([...pts,...pts.slice().reverse().map(p=>[p[0],-p[1]])],.06,0),mat('paint','#6d7f8c',{metal:.1}),0,F-.05,0,Math.PI/2);g.add(deck);
  const wh=mat('plain','#f7f5ef',{rough:.6}),gl=mat('plain','#2c5a78',{metal:.4,rough:.12}),st=mat('steel','#b4bac4'),blue=mat('paint','#2b6cb0',{metal:.1}),hx=-L*.36,cl=mat('paint','#ffffff',{metal:.1,rough:.55}),pal=['#2b6cb0','#2a9d8f','#f2c230','#f4f1ea','#d9485a','#5aa9d6','#3f8f5b'],list=[];
  g.add(box(1.7,3.4,B*1.55,wh,hx,F+1.7,0,.06),box(1.9,.9,B*1.95,wh,hx+.05,F+3.8,0,.08),box(.08,.42,B*1.8,gl,hx+1.0,F+3.9,0,.02),box(1.6,.42,.06,gl,hx,F+3.9,B*.98,.02),box(1.6,.42,.06,gl,hx,F+3.9,-B*.98,.02),box(1.0,1.4,1.1,blue,hx-1.1,F+3.2,0,.1),box(1.02,.25,1.12,wh,hx-1.1,F+3.5,0,.05),cyl(.05,.05,1.5,st,hx,F+5,0,12),box(.1,.12,1.5,st,hx,F+5.2,0,.02));
  for(let k=0;k<3;k++)for(let i=0;i<4;i++){[1,-1].forEach(s=>g.add(box(.3,.3,.04,gl,hx-.55+i*.38,F+.7+k*.85,s*B*.78,.01)));g.add(box(.04,.34,.5,gl,hx+.86,F+.7+k*.85,-1.5+i,.01))}
  const n=Math.floor((L*.56)/1.62);for(let i=0;i<n;i++)for(let j=0;j<5;j++){const hh=2+(r()*2.2|0);for(let k=0;k<hh;k++)list.push({p:[hx+1.95+i*1.62,F+.42+k*.74,(j-2)*(B*.375)],c:pal[r()*pal.length|0]})}g.add(instanced(boxG(1.52,.7,B*.355,.025),cl,list));
  const bx=L/2-1.0;g.add(cyl(.05,.07,1.9,st,bx-.35,F+1,0,12),ball(.09,glow('#fff3c4',1.3),bx-.35,F+2,0,12));bake(g,99);g.userData.deck=F;return g}
// one leaf of a V-shaped lock door. hinge at the origin, reaches along +x, ribs on the side `s` (±1) of z
export function gateLeaf(len,h,s=1,m=heroMat('paint')){const g=new THREE.Group(),n=Math.max(3,Math.round(h/1.25)),st=mat('steel','#e3e7ee',{rough:.35});g.add(box(len,h,.24,m,len/2,h/2,0,.03),cyl(.26,.26,h+.1,m,0,h/2,0,28),box(.3,h,.46,m,len-.15,h/2,s*.06,.04));for(let i=0;i<=n;i++)g.add(box(len-.1,.13,.42,m,len/2,clamp(i/n*h,.07,h-.07),s*.2,.02));for(let i=1;i<4;i++)g.add(box(.13,h,.34,m,len*i/4,h/2,s*.17,.02));
  g.add(box(len,.07,.62,st,len/2,h+.04,0,.01));for(let i=0;i<=5;i++)g.add(box(.04,.6,.04,st,.1+(len-.2)*i/5,h+.36,-s*.27,0));[.36,.64].forEach(y=>g.add(box(len,.04,.04,st,len/2,h+y,-s*.27,0)));return bake(g,99)}

// ---------- belt, ratchet and car kit ----------
// woven strap texture; `turn` puts the ribs the other way (for a strap wound on a drum)
export function strapMat(color='#1d7f8c',edge='#8fe0dc',{turn=false,rep=[1,1]}={}){const c=document.createElement('canvas');c.width=c.height=128;const x=c.getContext('2d');if(turn){x.translate(128,0);x.rotate(Math.PI/2)}x.fillStyle=color;x.fillRect(0,0,128,128);for(let i=0;i<8;i++){x.fillStyle=i%4===0?'rgba(255,255,255,.26)':'rgba(255,255,255,.08)';x.fillRect(0,i*16,128,7);x.fillStyle='rgba(0,0,0,.16)';x.fillRect(0,i*16+11,128,4)}x.fillStyle=edge;x.fillRect(12,0,10,128);x.fillRect(106,0,10,128);
  const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=4;t.repeat.set(...rep);return new THREE.MeshStandardMaterial({map:t,roughness:.75,side:THREE.DoubleSide})}
// flat strap that follows moving points. set(points, normals, slide, metres per texture tile)
export class Ribbon{constructor(m,width=.09,thick=.012,n=64){this.w=width;this.h=thick;this.n=n;const g=this.g=new THREE.BufferGeometry(),N=(n+1)*8;this.p=new Float32Array(N*3);this.q=new Float32Array(N*3);this.uv=new Float32Array(N*2);['position','normal'].forEach((k,i)=>g.setAttribute(k,new THREE.BufferAttribute(i?this.q:this.p,3)));g.setAttribute('uv',new THREE.BufferAttribute(this.uv,2));const I=[];for(let i=0;i<n;i++)for(let f=0;f<4;f++){const a=i*8+f*2,b=a+8;I.push(a,a+1,b,b,a+1,b+1)}g.setIndex(I);this.m=mesh(g,m);this.m.frustumCulled=false;this.m.userData.keep=true}
  set(pts,nrm,slide=0,tile=.25){const C=new THREE.CatmullRomCurve3(pts,false,'centripetal'),K=pts.length-1,P=V(0,0,0),T=V(0,0,0),U=V(0,0,0),W=V(0,0,0),E=V(0,0,0),{p,q,uv,w,h,n}=this;let L=0;const last=V(0,0,0);for(let i=0;i<=n;i++){const u=i/n,k=Math.min(K-1,Math.floor(u*K)),f=u*K-k;C.getPoint(u,P);C.getTangent(u,T);U.copy(nrm[k]).lerp(nrm[k+1],f*f*(3-2*f));U.addScaledVector(T,-U.dot(T)).normalize();W.crossVectors(T,U);if(i)L+=P.distanceTo(last);last.copy(P);
      const at=(j,a,b,nx,s,uu)=>{const o=(i*8+j)*3;E.copy(P).addScaledVector(W,a*w/2).addScaledVector(U,b*h/2);p[o]=E.x;p[o+1]=E.y;p[o+2]=E.z;q[o]=nx.x*s;q[o+1]=nx.y*s;q[o+2]=nx.z*s;const v=(i*8+j)*2;uv[v]=uu;uv[v+1]=(L-slide)/tile};
      at(0,-1,1,U,1,0);at(1,1,1,U,1,1);at(2,1,-1,U,-1,1);at(3,-1,-1,U,-1,0);at(4,-1,-1,W,-1,.02);at(5,-1,1,W,-1,.05);at(6,1,1,W,1,.95);at(7,1,-1,W,1,.98)}
    ['position','normal','uv'].forEach(k=>this.g.attributes[k].needsUpdate=true);this.len=L;return L}}
// saw-tooth wheel in the xy plane. Steep faces lead when it turns clockwise (dir=1). holes: see plateG
export function ratchetG(n=24,r0=1.1,r1=1.35,depth=.22,dir=1,holes=[]){const o=[];for(let i=0;i<n;i++){const a=i/n*Math.PI*2,s=Math.PI*2/n;[[a,r0],[a+s*.10,r0],[a+s*.94*1,r1],[a+s*.99,r1]].forEach(([b,r])=>o.push([Math.cos(b)*r*1,Math.sin(b)*r]))}const pts=dir>0?o.map(([x,y])=>[x,-y]).reverse():o;return plateG(pts,depth,.012,holes)}
// toy car sliced open on the +z side, nose at +x, wheels on y=0, driver side at -z. userData: crumple(k 0..1), roll(metres)
export function cutCar({color='#2f7fd0',cutColor='#f6e7cf'}={}){const g=new THREE.Group(),st=new THREE.Group(),nose=new THREE.Group(),P=mat('plain',color,{rough:.32,metal:.15}),C=mat('plaster',cutColor,{rough:.8}),I=mat('plaster','#d9e4ea'),D=mat('plain','#2a323c',{rough:.7}),S=mat('steel','#c3cad4',{rough:.4}),G=mat('plain','#8fd0ee',{metal:.35,rough:.12}),L=glow('#fff3c4',1.3),R=mat('plain','#d9384a',{rough:.35}),seat=mat('plaster','#efe3cb');
  const arch=(x,r,y0)=>{const o=[],h=Math.asin((y0-.4)/r);for(let i=0;i<=22;i++){const a=Math.PI-h-(Math.PI-2*h)*i/22;o.push([x+Math.cos(a)*r,.4+Math.sin(a)*r])}return o};
  const fr=[[0,.3],...arch(.7,.5,.3),[1.62,.3],[1.74,.42],[1.74,.72],[1.62,.96],[1.2,1.08],[0,1.17]];nose.add(mesh(plateG(fr,1.92,.05),P),box(.1,.16,1.8,S,1.79,.44,0,.04),box(.05,.2,.34,L,1.76,.74,.7,.04),box(.05,.2,.34,L,1.76,.74,-.7,.04),box(.04,.16,.8,D,1.78,.7,0,.02));nose.position.x=.95;
  const rr=[[-2.62,.42],[-2.5,.3],...arch(-1.95,.5,.3),[-1.4,.3],[-1.4,1.17],[-2.45,1.14],[-2.62,1.0]];st.add(mesh(plateG(rr,1.92,.05),P),box(.1,.16,1.8,S,-2.66,.46,0,.04),box(.05,.18,.4,R,-2.65,.85,.68,.04),box(.05,.18,.4,R,-2.65,.85,-.68,.04));
  st.add(box(.03,.82,1.88,C,-1.345,.75,0,.008),box(.03,.82,1.88,C,.90,.75,0,.008));                                          // cut faces front and back of the cabin
  st.add(box(2.4,.12,1.9,D,-.22,.36,0,.02),box(2.36,.04,1.86,I,-.22,.44,0,.01),box(2.4,.2,.1,P,-.22,.36,.98,.03));
  st.add(box(2.3,.7,.08,P,-.22,.8,-.97,.03),box(2.2,.6,.03,I,-.22,.8,-.91,.02),box(.5,.06,.08,S,.2,.98,-.87,.02));             // far door
  const roof=[[.40,1.86],[-.95,1.9],[-1.0,1.99],[.45,1.95]],z1=.18,rm=mesh(plateG(roof.map(p=>[p[0],p[1]]),.96+z1,.012),P,0,0,(z1-.96)/2);st.add(rm);st.add(mesh(plateG(roof,.02,.002),C,0,0,z1+.02));[-.92,z1-.03].forEach(z=>st.add(strut(V(.97,1.12,z),V(.43,1.92,z),.07,P),strut(V(-1.47,1.12,z),V(-.98,1.95,z),.08,P)));
  st.add(box(.12,.78,.07,I,-1.0,1.5,-.94,.02),box(.09,.75,.05,P,-.02,1.5,-.96,.01));                                          // door post
  const cu=mesh(boxG(.86,.18,.62,.07),seat,-.36,.54,-.3),bk=mesh(boxG(.17,.82,.6,.07),seat,-.8,.98,-.3,0,0,.1),hd=mesh(boxG(.13,.2,.34,.05),seat,-.88,1.5,-.3,0,0,.1);st.add(cu,bk,hd);
  st.add(box(.3,.26,1.8,D,.78,1.02,0,.08),box(.02,.12,.4,glow('#7fc4ff',.8),.625,1.05,-.3,0));const wheel=mesh(new THREE.TorusGeometry(.17,.024,12,36),D,.14,1.04,-.3,0,Math.PI/2,0);wheel.rotateX(-.35);st.add(wheel,cyl(.022,.022,.56,D,.4,.98,-.3,12,0,0,-1.35));
  g.add(st,nose);bake(st,99);bake(nose,99);
  const tyre=mat('plain','#23272e',{rough:.85}),W=[[1.65,.86],[1.65,-.86],[-1.95,.86],[-1.95,-.86]].map(([x,z])=>{const w=group(cyl(.4,.4,.24,tyre,0,0,0,36,Math.PI/2),cyl(.24,.24,.26,S,0,0,0,28,Math.PI/2),...[0,1,2,3,4].map(i=>{const b=box(.07,.36,.27,D,0,0,0,.01);b.rotation.z=i*Math.PI/5;return b}),cyl(.07,.07,.28,S,0,0,0,18,Math.PI/2));bake(w,99);w.position.set(x,.4,z);w.userData.x=x;g.add(w);return w});
  g.userData.crumple=k=>{nose.scale.x=1-.24*k;nose.rotation.z=.05*k;W.slice(0,2).forEach(w=>w.position.x=.95+(w.userData.x-.95)*(1-.24*k))};g.userData.roll=d=>W.forEach(w=>w.rotation.z=-d/.4);return g}

// ---------- sea works kit ----------
// red "no" ring, faces +z
export function nopeSign(color='#ff3b30'){const red=glow(color,1.1),g=group(mesh(new THREE.TorusGeometry(1.75,.16,16,60),red),box(3.5,.3,.3,red,0,0,0,.1));g.children[1].rotation.z=-.78;g.children.forEach(c=>c.castShadow=c.receiveShadow=false);g.userData.noAO=true;return g}
// electric water pump, about 3 wide and 2.5 tall, standing on y=0
export function pumpProp({body='#2b6cb0',head='#1d7f8c'}={}){const b=mat('paint',body,{metal:.1}),h=mat('paint',head,{metal:.1}),s=mat('steel','#b4bac4',{rough:.5}),d=mat('steel','#4a5361',{rough:.6,bump:.4,metal:.5});return bake(group(cyl(.62,.62,1.5,b,.95,1.0,0,36,0,0,Math.PI/2),mesh(new THREE.TorusGeometry(.55,.36,18,40),h,-.35,1.0,0,0,Math.PI/2,0),cyl(.5,.5,.5,h,-.35,1.0,0,36,0,0,Math.PI/2),cyl(.3,.3,1.0,h,-.35,1.95,0,28),cyl(.45,.45,.14,s,-.35,2.45,0,32),cyl(.32,.32,.6,h,-.95,1.0,0,28,0,0,Math.PI/2),cyl(.47,.47,.14,s,-1.28,1.0,0,32,0,0,Math.PI/2),box(3.0,.2,1.3,d,.2,.12,0,.03),box(.9,.3,.9,d,.95,.32,0,.03),...[0,1,2,3,4].map(i=>mesh(new THREE.TorusGeometry(.63,.035,8,40),b,.45+i*.25,1.0,0,0,Math.PI/2,0))),99)}
// toy fish, nose at +x, about 1 long. userData.swim(t)
export function fish(color='#f2c230',fin='#ffffff'){const m=mat('plain',color,{rough:.45}),f=mat('plain',fin,{rough:.5}),k=mat('plain','#15171c',{rough:.15}),g=new THREE.Group(),b=ball(.36,m,0,0,0,24);b.scale.set(1.25,.78,.42);const st=ball(.3,f,.05,0,0,20);st.scale.set(.28,1.0,.56);const tail=new THREE.Group();tail.position.x=-.4;const t1=mesh(plateG([[0,.04],[-.34,.26],[-.27,0],[-.34,-.26],[0,-.04]],.05,.012),f);tail.add(t1);g.add(b,st,tail,mesh(plateG([[-.16,.22],[.14,.24],[-.12,.44]],.04,.01),f),mesh(plateG([[-.1,-.22],[.1,-.22],[-.08,-.38]],.04,.01),f));[-1,1].forEach(s=>g.add(ball(.05,k,.27,.07,s*.115,12)));g.userData.swim=t=>{tail.rotation.y=Math.sin(t*11)*.5};return g}
// crane on a flat barge, deck at y=1. userData.point(x,z,hookY) swings the boom over a spot (world units, barge not rotated) and hangs the hook
export function bargeCrane(L=22){const g=new THREE.Group(),Y=mat('paint','#f6b91f',{metal:.1}),T=mat('paint','#1d7f8c',{metal:.1}),D=mat('steel','#4a5361',{rough:.6,bump:.4,metal:.5}),W=mat('plaster','#f6f3ec'),G=mat('plain','#8fd0ee',{metal:.35,rough:.12}),B=mat('plain','#23272e',{rough:.8});
  g.add(bake(group(box(15,1.9,7.5,T,0,.05,0,.12),box(15.2,.16,7.7,W,0,.96,0,.04),...[-7,-3.5,3.5,7].flatMap(x=>[-3.9,3.9].map(z=>cyl(.32,.32,.22,B,x,.5,z,18,Math.PI/2))),box(4.6,.7,1.0,D,0,1.4,-1.6,.2),box(4.6,.7,1.0,D,0,1.4,1.6,.2)),99));
  const up=new THREE.Group();up.position.y=1.75;up.add(bake(group(cyl(1.1,1.1,.3,D,0,.1,0,36),box(4.4,1.5,2.6,Y,-.9,1.0,0,.1),box(1.0,1.6,2.7,W,-2.9,1.0,0,.08),box(1.3,1.6,1.0,W,1.3,1.2,1.4,.08),box(.06,.9,.8,G,1.96,1.4,1.4,.02),box(1.0,.9,.05,G,1.35,1.4,1.92,.02)),99));const boom=new THREE.Group();boom.position.set(1,.9,0);boom.add(bake(truss(L,1.0,.95,Y,{chord:.15,bar:.075,bay:1.4}),99),cyl(.35,.35,.6,D,L,.3,0,24,Math.PI/2));up.add(boom);g.add(up);
  const line=cyl(.05,.05,1,B,0,0,0,8);g.add(line);g.userData.point=(x,z,y)=>{const dx=x-g.position.x,dz=z-g.position.z,d=Math.hypot(dx,dz),f=Math.acos(clamp((d-1)/L,-1,1));up.rotation.y=Math.atan2(-dz,dx);boom.rotation.z=f;const ty=2.65+Math.sin(f)*L,yy=y-g.position.y;line.position.set(dx,(ty+yy)/2,dz);line.scale.y=Math.max(.01,ty-yy)};return g}

// ---------- sliced pipe kit ----------
// points of a flat curve (xy plane) pushed sideways by d, from u0 to u1
export function sidePts(c,d,n=40,u0=0,u1=1){return Array.from({length:n+1},(_,i)=>{const u=lerp(u0,u1,i/n),p=c.getPointAt(u),t=c.getTangentAt(u);return[p.x-t.y*d,p.y+t.x*d]})}
// pipe cut in half lengthways along a flat curve (xy plane), open side faces +z. r0 inside, r1 outside
export function sliceTube(c,r0,r1,{outer,inner,rim,n=60,u0=0,u1=1,z=0}={}){const g=new THREE.Group(),m=12,skin=(ra,rb,flat)=>{const P=[],U=[],I=[];for(let i=0;i<=n;i++){const u=lerp(u0,u1,i/n),p=c.getPointAt(u),t=c.getTangentAt(u),nx=-t.y,ny=t.x;for(let j=0;j<=(flat?1:m);j++){const a=j/m*Math.PI,r=flat?(j?rb:ra):ra,k=flat?1:Math.cos(a);P.push(p.x+nx*r*k,p.y+ny*r*k,flat?z+.004:z-Math.sin(a)*r);U.push(u*12,j/m*2)}}const w=(flat?1:m)+1;for(let i=0;i<n;i++)for(let j=0;j<w-1;j++){const a=i*w+j,b=a+w;I.push(a,b,a+1,b,b+1,a+1)}
    const q=new THREE.BufferGeometry();q.setAttribute('position',new THREE.Float32BufferAttribute(P,3));q.setAttribute('uv',new THREE.Float32BufferAttribute(U,2));q.setIndex(I);q.computeVertexNormals();return q};
  [outer,inner,rim].forEach(x=>x.side=THREE.DoubleSide);g.add(mesh(skin(r1),outer),mesh(skin(r0),inner),mesh(skin(r0,r1,1),rim),mesh(skin(-r1,-r0,1),rim));return g}
// beads that travel along a curve. draw(list of {u, s, k}) u: 0..1 place, s: size, k: stretch along the path
export class Beads{constructor(c,max,m,r=.1){this.c=c;this.m=new THREE.InstancedMesh(new THREE.SphereGeometry(r,14,10),m,max);this.m.frustumCulled=false;this.m.castShadow=false;this.m.userData.noAO=true;this.max=max;this.o=new THREE.Object3D()}
  draw(l){let n=0;const x=V(1,0,0);for(const q of l){if(n>=this.max)break;if(q.u<0||q.u>1||q.s<=.01)continue;this.o.position.copy(this.c.getPointAt(q.u));this.o.quaternion.setFromUnitVectors(x,this.c.getTangentAt(q.u));this.o.scale.set(q.s*(q.k||1),q.s,q.s);this.o.updateMatrix();this.m.setMatrixAt(n++,this.o.matrix)}this.m.count=n;this.m.instanceMatrix.needsUpdate=true;this.m.visible=n>0}}
