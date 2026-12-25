// Studio engine: a small offline film renderer on top of three.js.
// Every frame is several jittered renders averaged together, which gives clean edges,
// soft shadows and real motion blur without a graphics card.
import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
export {THREE, RoundedBoxGeometry, mergeGeometries};

// ---------- cheaper shaders for software rendering (each frame averages several passes, so noise melts away) ----------
{const C=THREE.ShaderChunk;let c=C.shadowmap_pars_fragment;const a=c.indexOf('#if defined( SHADOWMAP_TYPE_PCF )'),b=c.indexOf('#elif defined( SHADOWMAP_TYPE_PCF_SOFT )');
  c=c.slice(0,a)+`#if defined( SHADOWMAP_TYPE_PCF )
    float an=6.2831853*fract(52.9829189*fract(dot(gl_FragCoord.xy+vec2(shadowIntensity*0.),vec2(.06711056,.00583715))));vec2 r0=vec2(cos(an),sin(an))*shadowRadius/shadowMapSize,r1=vec2(-r0.y,r0.x);
    shadow=(texture2DCompare(shadowMap,shadowCoord.xy+r0*.95,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-r0*.55+r1*.55,shadowCoord.z)+texture2DCompare(shadowMap,shadowCoord.xy-r0*.2-r1*.75,shadowCoord.z))/3.;
  `+c.slice(b);C.shadowmap_pars_fragment=c;
  let e=C.envmap_physical_pars_fragment;{const j=e.indexOf('vec3 getIBLRadiance('),k=e.indexOf('{',j)+1;e=e.slice(0,k)+' if(roughness>.78)return vec3(.10,.11,.12)*envMapIntensity; '+e.slice(k)}const i=e.indexOf('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );');if(i<0)throw new Error('three.js changed: check getIBLIrradiance');
  C.envmap_physical_pars_fragment=e.replace('vec4 envMapColor = textureCubeUV( envMap, envMapRotation * worldNormal, 1.0 );','vec4 envMapColor=vec4(mix(vec3(.46,.42,.36),vec3(.52,.74,.98),worldNormal.y*.5+.5),1.);');}

// ---------- maths ----------
export const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)), lerp=(a,b,t)=>a+(b-a)*t;
export const smooth=(a,b,x)=>{const t=clamp((x-a)/(b-a||1e-6));return t*t*(3-2*t)};
export const easeOut=x=>1-Math.pow(1-clamp(x),3), easeIn=x=>Math.pow(clamp(x),3);
export const easeInOut=x=>{x=clamp(x);return x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2};
export const back=x=>{x=clamp(x);const c=1.9;return 1+(c+1)*Math.pow(x-1,3)+c*Math.pow(x-1,2)};
export const pulse=(t,hz=1.4)=>.5+.5*Math.sin(t*hz*Math.PI*2);
export const rng=seed=>{let s=(seed*7919+13)%2147483647||7;return()=>(s=(s*16807)%2147483647)/2147483647};
export const hash=n=>{const x=Math.sin(n*127.1+311.7)*43758.5453;return x-Math.floor(x)};
export const V=(x,y,z)=>new THREE.Vector3(x,y,z);
// smooth handheld wobble / impact shake
export const shake=(t,amp,f=1)=>V((Math.sin(t*31*f)+Math.sin(t*47.3*f+1))*.5*amp,(Math.sin(t*37*f+2)+Math.sin(t*53.1*f))*.5*amp,0);

// ---------- tileable noise ----------
function vnoise(period,seed){const g=new Float32Array(period*period),r=rng(seed);for(let i=0;i<g.length;i++)g[i]=r();
  return(x,y)=>{x*=period;y*=period;const xi=Math.floor(x),yi=Math.floor(y);let fx=x-xi,fy=y-yi;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
    const m=v=>((v%period)+period)%period,a=g[m(yi)*period+m(xi)],b=g[m(yi)*period+m(xi+1)],c=g[m(yi+1)*period+m(xi)],d=g[m(yi+1)*period+m(xi+1)];return a+(b-a)*fx+(c-a)*fy+(a-b-c+d)*fx*fy}}
export function fbm(base,oct,seed){const n=[];for(let o=0;o<oct;o++)n.push(vnoise(base<<o,seed+o*17));let tot=0;for(let o=0;o<oct;o++)tot+=.5**o;return(x,y)=>{let s=0;for(let o=0;o<oct;o++)s+=n[o](x,y)*.5**o;return s/tot}}
function dataTex(arr,n,srgb,aniso=4){const t=new THREE.DataTexture(arr,n,n,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.minFilter=THREE.LinearMipmapNearestFilter;t.magFilter=THREE.LinearFilter;t.generateMipmaps=true;t.anisotropy=1;if(srgb)t.colorSpace=THREE.SRGBColorSpace;t.needsUpdate=true;return t}
// surface(fn): fn(u,v)->{h:height, c:brightness multiplier (0..1), r:roughness multiplier, m?:metal mask}
function surface(n,fn,bump=2){const H=new Float32Array(n*n),C=new Uint8Array(n*n*4),R=new Uint8Array(n*n*4),N=new Uint8Array(n*n*4);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,o=fn(x/n,y/n);H[i]=o.h;const c=o.rgb||[o.c,o.c,o.c];C[i*4]=clamp(c[0])*255;C[i*4+1]=clamp(c[1])*255;C[i*4+2]=clamp(c[2])*255;C[i*4+3]=255;R[i*4]=255;R[i*4+1]=clamp(o.r)*255;R[i*4+2]=clamp(o.m??1)*255;R[i*4+3]=255}
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,dx=(H[y*n+(x+1)%n]-H[y*n+(x+n-1)%n])*bump*n/128,dy=(H[((y+1)%n)*n+x]-H[((y+n-1)%n)*n+x])*bump*n/128,l=1/Math.hypot(dx,dy,1);N[i*4]=(-dx*l*.5+.5)*255;N[i*4+1]=(-dy*l*.5+.5)*255;N[i*4+2]=(l*.5+.5)*255;N[i*4+3]=255}
  return{map:dataTex(C,n,true),normalMap:dataTex(N,n),roughnessMap:dataTex(R,n),metalnessMap:null,mr:R}}

const cache={};
const surf=(k,mk)=>cache[k]||(cache[k]=mk());
const surfaces={
  concrete:()=>surface(512,(a=>(u,v)=>{const l=a.l(u,v),f=a.f(u,v),p=smooth(.80,.84,a.p(u,v));return{h:f*.35-p*.4,c:.84+l*.14+f*.04-p*.13,r:.82+f*.18}})({l:fbm(3,4,1),f:fbm(32,3,2),p:fbm(48,2,3)}),1.3),
  plaster:()=>surface(256,(a=>(u,v)=>{const f=a(u,v);return{h:f,c:.93+f*.07,r:.9+f*.1}})(fbm(16,4,5)),.5),
  steel:()=>surface(512,(a=>(u,v)=>{const s=a.s(u*.15,v*3),l=a.l(u,v),g=a.g(u,v);return{h:s*.5+g*.2,c:.82+l*.18-(g>.72?.1:0),r:.62+s*.25+l*.25}})({s:fbm(32,3,8),l:fbm(4,4,9),g:fbm(24,3,10)}),.45),
  paint:()=>surface(512,(a=>(u,v)=>{const l=a.l(u,v),c=a.c(u,v),f=a.f(u,v),chip=smooth(.835,.85,c);return{h:-chip*.8+f*.06,c:(.93+l*.07)*(1-chip*.62),r:.72+l*.28+chip*.2}})({l:fbm(4,4,21),c:fbm(20,4,22),f:fbm(40,2,23)}),1.1),
  wood:()=>surface(512,(a=>(u,v)=>{const w=a.w(u*.12,v),g=a.g(u*.04,v*4),k=Math.sin((v*9+w*2.2)*6.283)*.5+.5;return{h:k*.25+g*.3,c:.72+k*.16+g*.14,r:.75+g*.2}})({w:fbm(8,4,31),g:fbm(48,2,32)}),.4),
  rope:()=>surface(256,(u,v)=>{const s=(u*2+v*2)%1,k=Math.sin(s*Math.PI),w=((u*14-v*6)%1+1)%1;return{h:k*1.4+Math.sin(w*6.283)*.12,c:.45+k*.6,r:.8-k*.2}},2.2),
};
export function mat(kind,color,o={}){
  const s=kind==='plain'?{}:surf(kind,surfaces[kind]);
  const P={concrete:[0,1],plaster:[0,1],steel:[.85,.62],paint:[0,.62],wood:[0,.7],rope:[.65,.6],plain:[0,.6]}[kind];
  const {metal=P[0],rough=P[1],bump=1,rep,...rest}=o;
  const m=new THREE.MeshStandardMaterial({color,metalness:metal,roughness:rough,...rest});
  if(s.map){const pick=t=>{if(!rep)return t;const c=t.clone();c.repeat.set(rep[0],rep[1]);c.needsUpdate=true;return c};m.map=pick(s.map);m.normalMap=pick(s.normalMap);m.roughnessMap=pick(s.roughnessMap);m.normalScale.set(bump,bump)}
  return m}
export const glow=(color,k=2)=>new THREE.MeshBasicMaterial({color:new THREE.Color(color).multiplyScalar(k),toneMapped:false});

// ---------- geometry ----------
export function boxUV(g,s=1){const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));let u,v;if(ax>=ay&&ax>=az){u=p.getZ(i);v=p.getY(i)}else if(ay>=az){u=p.getX(i);v=p.getZ(i)}else{u=p.getX(i);v=p.getY(i)}uv[i*2]=u*s;uv[i*2+1]=v*s}
  g.setAttribute('uv',new THREE.BufferAttribute(uv,2));return g}
export const boxG=(w,h,d,r=.02,s=.5,seg=2)=>boxUV(r?new RoundedBoxGeometry(w,h,d,seg,Math.min(r,w/2.01,h/2.01,d/2.01)):new THREE.BoxGeometry(w,h,d),s);
export function mesh(g,m,x=0,y=0,z=0,rx=0,ry=0,rz=0){const o=new THREE.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.castShadow=o.receiveShadow=true;return o}
export const box=(w,h,d,m,x,y,z,r,s)=>mesh(boxG(w,h,d,r,s),m,x,y,z);
export const cyl=(r1,r2,h,m,x,y,z,seg=40,rx=0,ry=0,rz=0)=>mesh(new THREE.CylinderGeometry(r1,r2,h,seg),m,x,y,z,rx,ry,rz);
export const ball=(r,m,x,y,z,seg=28)=>mesh(new THREE.SphereGeometry(r,seg,seg*.7|0),m,x,y,z);
export const caps=(r,l,m,x,y,z)=>mesh(new THREE.CapsuleGeometry(r,l,8,20),m,x,y,z);
export const group=(...c)=>{const g=new THREE.Group();c.forEach(o=>g.add(o));return g};
export const tubeG=(pts,r,seg=40,rs=12)=>new THREE.TubeGeometry(pts.isCurve?pts:new THREE.CatmullRomCurve3(pts),seg,r,rs,false);
// extrude a 2D outline (array of [x,y]) with bevelled edges
export function plateG(outline,depth,bevel=.006,holes=[],s=.5){const sh=new THREE.Shape(outline.map(p=>new THREE.Vector2(p[0],p[1])));
  holes.forEach(h=>{const q=new THREE.Path();if(h.r)q.absarc(h.x,h.y,h.r,0,Math.PI*2,true);else h.forEach((p,i)=>i?q.lineTo(p[0],p[1]):q.moveTo(p[0],p[1]));sh.holes.push(q)});
  const g=new THREE.ExtrudeGeometry(sh,{depth,bevelEnabled:bevel>0,bevelSize:bevel,bevelThickness:bevel,bevelSegments:2,curveSegments:40});g.translate(0,0,-depth/2);g.computeVertexNormals();return boxUV(g,s)}
export const ringPts=(r,n=64,a0=0,a1=Math.PI*2)=>Array.from({length:n},(_,i)=>{const a=lerp(a0,a1,i/(a1-a0>=6.28?n:n-1));return[Math.cos(a)*r,Math.sin(a)*r]});
export function springG(r,h,turns,wire,seg=160){const p=[];for(let i=0;i<=seg;i++){const k=i/seg,a=k*turns*Math.PI*2;p.push(V(Math.cos(a)*r,k*h,Math.sin(a)*r))}return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p),seg,wire,8,false)}
export function instanced(g,m,list){const im=new THREE.InstancedMesh(g,m,list.length),o=new THREE.Object3D();list.forEach((l,i)=>{o.position.set(...l.p);o.rotation.set(...(l.r||[0,0,0]));const s=l.s||1;Array.isArray(s)?o.scale.set(...s):o.scale.setScalar(s);o.updateMatrix();im.setMatrixAt(i,o.matrix);if(l.c)im.setColorAt(i,new THREE.Color(l.c))});im.castShadow=im.receiveShadow=true;im.frustumCulled=false;return im}

// bake(group, cell): glue all still parts into a few big meshes (split into cells along y so off-screen floors are skipped)
export function bake(g,cell=7){g.updateMatrixWorld(true);const inv=g.matrixWorld.clone().invert(),b=new Map(),gone=[],box=new THREE.Box3(),c=V(0,0,0);
  g.traverse(o=>{if(!o.isMesh||o.isInstancedMesh||o.userData.keep||o.material.map&&!o.material.normalMap)return;const m=o.material,key=[m.type,m.color.getHexString(),m.color.r.toFixed(2),m.metalness,m.roughness,m.normalMap?.uuid,m.normalScale?.x,m.side,m.emissive?.getHexString(),m.emissiveIntensity,o.castShadow].join('|');
    const q=(o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone()).applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv,o.matrixWorld));for(const a of Object.keys(q.attributes))if(!['position','normal','uv'].includes(a))q.deleteAttribute(a);
    q.computeBoundingBox();q.boundingBox.getCenter(c);const tall=q.boundingBox.max.y-q.boundingBox.min.y>cell*1.5,k=key+'@'+(tall?'tall':Math.floor(c.y/cell)+(c.x>0?'r':'l'));if(!b.has(k))b.set(k,{m,gs:[],cast:o.castShadow});b.get(k).gs.push(q);gone.push(o)});
  gone.forEach(o=>o.removeFromParent());for(const{m,gs,cast}of b.values()){const o=new THREE.Mesh(gs.length>1?mergeGeometries(gs):gs[0],m);o.castShadow=cast;o.receiveShadow=true;g.add(o)}return g}

// ---------- lettering painted on surfaces ----------
export function textTex(txt,{w=512,h=512,font='900 360px Nunito',color='#fff',bg=null}={}){const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.fillStyle=color;x.font=font;x.textAlign='center';x.textBaseline='middle';x.fillText(txt,w/2,h/2);const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=4;return t}

// ---------- sky ----------
function skyTexture(o){const W=1024,H=512,a=new Float32Array(W*H*4),n=fbm(5,6,77),top=new THREE.Color(o.top),hor=new THREE.Color(o.horizon),gr=new THREE.Color(o.ground),c=new THREE.Color(),cl=new THREE.Color(1.05,1.05,1.07);
  for(let y=0;y<H;y++){const v=y/H,el=(v-.5)*Math.PI;for(let x=0;x<W;x++){const u=x/W;if(el<0)c.copy(hor).lerp(gr,smooth(0,.12,-el));else{c.copy(hor).lerp(top,Math.pow(clamp(el/1.1),.55));
      const k=clamp(el/.9),d=n(u,.35+v*.9),cov=smooth(o.cloud,o.cloud+.14,d)*smooth(.02,.16,el)*smooth(1.35,.5,el);c.lerp(cl,cov*.9)}
      const i=(y*W+x)*4;a[i]=c.r;a[i+1]=c.g;a[i+2]=c.b;a[i+3]=1}}
  const t=new THREE.DataTexture(a,W,H,THREE.RGBAFormat,THREE.FloatType);t.mapping=THREE.EquirectangularReflectionMapping;t.magFilter=t.minFilter=THREE.LinearFilter;t.wrapS=THREE.RepeatWrapping;t.needsUpdate=true;return t}

// ---------- post shaders ----------
const FS=`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`;
const quad=(frag,uniforms,extra={})=>new THREE.ShaderMaterial({vertexShader:FS,fragmentShader:frag,uniforms,depthTest:false,depthWrite:false,toneMapped:false,...extra});

export class Studio{
  constructor(canvas,{W=1080,H=1920,samples=5,scale=.75,sky={}}={}){
    // each pass is drawn at `scale` size with a shifted grid, then the passes are merged back at full size (keeps detail, costs about half)
    const w1=this.w1=Math.round(W*scale),h1=this.h1=Math.round(H*scale);
    this.W=W;this.H=H;this.samples=samples;
    const r=this.r=new THREE.WebGLRenderer({canvas,antialias:false,preserveDrawingBuffer:true,powerPreference:'high-performance'});r.setPixelRatio(1);r.setSize(W,H,false);
    r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFShadowMap;r.shadowMap.autoUpdate=true;r.toneMapping=THREE.NoToneMapping;r.outputColorSpace=THREE.LinearSRGBColorSpace;r.autoClear=true;
    const s=this.scene=new THREE.Scene();this.cam=new THREE.PerspectiveCamera(40,W/H,.03,400);
    this.setSky({top:'#5b9fdc',horizon:'#cfe9f8',ground:'#8d8a80',cloud:.52,...sky});
    const L=this.sun=new THREE.DirectionalLight('#fff0d6',4.3);L.castShadow=true;L.shadow.mapSize.set(2048,2048);L.shadow.bias=-.0004;L.shadow.normalBias=.02;L.shadow.radius=2.2;s.add(L,L.target);
    this.fill=new THREE.HemisphereLight('#dcecff','#c9b08f',.8);s.add(this.fill);
    this.look={exposure:1,ao:1,aoRadius:.35,bloom:.55,vignette:.22,sat:1.12,contrast:1.06,focus:0,aperture:0,sunDir:V(-.55,.9,.75),sunSize:.05,shadowSpan:7,shutter:.5};
    const hf={type:THREE.HalfFloatType,magFilter:THREE.LinearFilter,minFilter:THREE.LinearFilter};
    this.rt=new THREE.WebGLRenderTarget(w1,h1,hf);this.acc=new THREE.WebGLRenderTarget(W,H,{...hf,depthBuffer:false});
    const w2=W>>1,h2=H>>1;this.nrt=new THREE.WebGLRenderTarget(w2,h2,{type:THREE.HalfFloatType,minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter});this.nrt.depthTexture=new THREE.DepthTexture(w2,h2,THREE.UnsignedIntType);
    this.ao1=new THREE.WebGLRenderTarget(w2,h2,{depthBuffer:false,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});this.ao2=this.ao1.clone();
    const w4=W>>2,h4=H>>2;this.b1=new THREE.WebGLRenderTarget(w4,h4,{...hf,depthBuffer:false});this.b2=this.b1.clone();
    this.fsScene=new THREE.Scene();this.fsCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);this.fsQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),null);this.fsQuad.frustumCulled=false;this.fsScene.add(this.fsQuad);
    this.mAdd=quad(`varying vec2 v;uniform sampler2D a;uniform float k;uniform vec2 j;void main(){gl_FragColor=vec4(min(texture2D(a,v+j).rgb,vec3(24.))*k,1.);}`,{a:{value:null},k:{value:1},j:{value:new THREE.Vector2()}},{blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor,transparent:true});
    this.mAO=quad(`varying vec2 v;uniform sampler2D nT,dT;uniform mat4 P,Pi;uniform float R;uniform vec2 px;
      vec3 vp(vec2 u){vec4 c=Pi*vec4(vec3(u,texture2D(dT,u).x)*2.-1.,1.);return c.xyz/c.w;}
      void main(){float d=texture2D(dT,v).x;if(d>.9999){gl_FragColor=vec4(1.);return;}vec3 p=vp(v),n=normalize(texture2D(nT,v).xyz*2.-1.);
        float a0=6.2832*fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))),o=0.;
        for(int i=0;i<14;i++){float f=(float(i)+.5)/14.,a=a0+float(i)*2.39996,z=1.-f*.92,s=sqrt(1.-z*z);vec3 h=vec3(cos(a)*s,sin(a)*s,z);vec3 t=normalize(abs(n.y)<.9?cross(n,vec3(0.,1.,0.)):cross(n,vec3(1.,0.,0.))),b=cross(n,t);
          float l=R*mix(.12,1.,f*f);vec3 q=p+(t*h.x+b*h.y+n*h.z)*l+n*.002;vec4 c=P*vec4(q,1.);vec2 u=c.xy/c.w*.5+.5;float zs=vp(u).z;o+=step(q.z+R*.03,zs)*smoothstep(0.,1.,R/max(abs(p.z-zs),1e-4));}
        gl_FragColor=vec4(vec3(1.-o/14.),1.);}`,{nT:{value:null},dT:{value:null},P:{value:new THREE.Matrix4()},Pi:{value:new THREE.Matrix4()},R:{value:.3},px:{value:new THREE.Vector2(1/w2,1/h2)}});
    this.mAOb=quad(`varying vec2 v;uniform sampler2D a,dT;uniform vec2 px;uniform float nr,fr;float lz(vec2 u){float d=texture2D(dT,u).x*2.-1.;return 2.*nr*fr/(fr+nr-d*(fr-nr));}
      void main(){float z=lz(v),s=0.,w=0.;for(int y=-2;y<=2;y++)for(int x=-2;x<=2;x++){vec2 u=v+vec2(x,y)*px;float k=exp(-abs(lz(u)-z)/(z*.012));s+=texture2D(a,u).r*k;w+=k;}gl_FragColor=vec4(vec3(s/w),1.);}`,{a:{value:null},dT:{value:null},px:{value:new THREE.Vector2(1/w2,1/h2)},nr:{value:.1},fr:{value:400}});
    this.mBright=quad(`varying vec2 v;uniform sampler2D a;uniform vec2 px;void main(){vec3 c=vec3(0.);for(int y=0;y<2;y++)for(int x=0;x<2;x++)c+=min(texture2D(a,v+(vec2(x,y)-.5)*px*2.).rgb,vec3(12.));c*=.25;float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c*smoothstep(1.15,2.2,l),1.);}`,{a:{value:null},px:{value:new THREE.Vector2(1/W,1/H)}});
    this.mBlur=quad(`varying vec2 v;uniform sampler2D a;uniform vec2 d;void main(){vec3 c=vec3(0.);float w=0.;for(int i=-9;i<=9;i++){float f=float(i),k=exp(-f*f/34.);c+=texture2D(a,v+d*f).rgb*k;w+=k;}gl_FragColor=vec4(c/w,1.);}`,{a:{value:null},d:{value:new THREE.Vector2()}});
    this.mOut=quad(`varying vec2 v;uniform sampler2D a,b,o;uniform float ex,ao,bl,vg,sat,con,sd,flash;uniform vec3 fcol;uniform vec2 px;
      vec3 neutral(vec3 c){float s=.8-.04,ds=.15;float x=min(c.r,min(c.g,c.b));float of=x<.08?x-6.25*x*x:.04;c-=of;float p=max(c.r,max(c.g,c.b));if(p<s)return c;float d=1.-s;float np=1.-d*d/(p+d-s);c*=np/p;float g=1.-1./(ds*(p-np)+1.);return mix(c,vec3(np),g);}
      float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233))+sd)*43758.5453);}
      void main(){float A=mix(1.,texture2D(o,v).r,ao);vec3 c=texture2D(a,v).rgb,bz=(texture2D(a,v+vec2(px.x,0.)).rgb+texture2D(a,v-vec2(px.x,0.)).rgb+texture2D(a,v+vec2(0.,px.y)).rgb+texture2D(a,v-vec2(0.,px.y)).rgb)*.25;c=clamp(c+(c-bz)*.9,min(c,bz)*.8,max(c,bz)*1.2);float l0=dot(c,vec3(.2126,.7152,.0722));c*=mix(A,1.,smoothstep(1.2,2.5,l0));c+=texture2D(b,v).rgb*bl;c=c*ex+fcol*flash;
        c=neutral(c);float l=dot(c,vec3(.2126,.7152,.0722));c=mix(vec3(l),c,sat);c=pow(max(c,0.),vec3(1./2.2));c=(c-.5)*con+.5;vec2 q=(v-.5)*vec2(.85,1.);c*=1.-vg*smoothstep(.18,.62,dot(q,q)*1.9);c+=(h(gl_FragCoord.xy)-.5)*.012;gl_FragColor=vec4(clamp(c,0.,1.),1.);}`,
      {a:{value:null},b:{value:null},o:{value:null},ex:{value:1},ao:{value:1},bl:{value:.5},vg:{value:.2},sat:{value:1.1},con:{value:1.05},sd:{value:0},flash:{value:0},px:{value:new THREE.Vector2(1/W,1/H)},fcol:{value:new THREE.Color(1,1,1)}});
    this.normalMat=new THREE.MeshNormalMaterial({side:THREE.DoubleSide});this.flash=0;
  }
  setSky(o){const t=skyTexture(o);this.scene.background=t;const p=new THREE.PMREMGenerator(this.r);this.scene.environment=p.fromEquirectangular(t).texture;this.scene.environmentIntensity=.7}
  pass(m,target){this.fsQuad.material=m;this.r.setRenderTarget(target);this.r.render(this.fsScene,this.fsCam)}
  aim(pos,look,fov=40,roll=0){const c=this.cam;c.position.copy(pos);c.fov=fov;c.up.set(Math.sin(roll),Math.cos(roll),0);c.lookAt(look);this.target=look.clone()}
  // update(t) places everything for time t. Renders time t for a frame lasting dt.
  frame(update,t,dt,clampT=x=>x){const{r,scene,cam,look:K}=this,N=this.samples,W=this.W,H=this.H;r.autoClear=true;
    r.setRenderTarget(this.acc);r.setClearColor(0,1);r.clear();
    const mid=N>>1;
    for(let i=0;i<N;i++){const k=(i+.5)/N;update(clampT(t+(k-.5)*dt*K.shutter));
      const jx=((i*.7548776662)%1)-.5,jy=((i*.5698402910)%1)-.5,a=i*2.39996,rr=Math.sqrt(k);
      cam.aspect=W/H;cam.setViewOffset(this.w1,this.h1,jx,jy,this.w1,this.h1);cam.updateProjectionMatrix();cam.updateMatrixWorld();
      const tg=this.target||V(0,0,0),sd=K.sunDir.clone().normalize(),sx=V(1,0,0).cross(sd).normalize(),sy=sd.clone().cross(sx),S=K.shadowSpan;
      sd.addScaledVector(sx,Math.cos(a)*rr*K.sunSize).addScaledVector(sy,Math.sin(a)*rr*K.sunSize);
      this.sun.position.copy(tg).addScaledVector(sd,S*3);this.sun.target.position.copy(tg);const sc=this.sun.shadow.camera;sc.left=sc.bottom=-S;sc.right=sc.top=S;sc.near=.1;sc.far=S*6;sc.updateProjectionMatrix();this.sun.target.updateMatrixWorld();
      if(K.aperture){const f=K.focus||cam.position.distanceTo(tg),dx=Math.cos(a)*rr*K.aperture,dy=Math.sin(a)*rr*K.aperture,e=cam.matrixWorld.elements;cam.position.x+=e[0]*dx+e[4]*dy;cam.position.y+=e[1]*dx+e[5]*dy;cam.position.z+=e[2]*dx+e[6]*dy;const P=cam.projectionMatrix.elements;P[8]-=P[0]*dx/f;P[9]-=P[5]*dy/f;cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();cam.updateMatrixWorld()}
      r.setRenderTarget(this.rt);r.render(scene,cam);
      if(i===mid&&K.ao>0){const bg=scene.background;scene.background=null;scene.overrideMaterial=this.normalMat;const hid=[];scene.traverseVisible(o=>{if(o.userData.noAO)hid.push(o)});hid.forEach(o=>o.visible=false);const su=r.shadowMap.enabled;r.shadowMap.autoUpdate=false;r.setRenderTarget(this.nrt);r.setClearColor(0x8080ff,1);r.render(scene,cam);r.shadowMap.autoUpdate=true;hid.forEach(o=>o.visible=true);scene.overrideMaterial=null;scene.background=bg;
        const u=this.mAO.uniforms;u.nT.value=this.nrt.texture;u.dT.value=this.nrt.depthTexture;u.P.value.copy(cam.projectionMatrix);u.Pi.value.copy(cam.projectionMatrixInverse);u.R.value=K.aoRadius;this.pass(this.mAO,this.ao1);const b=this.mAOb.uniforms;b.a.value=this.ao1.texture;b.dT.value=this.nrt.depthTexture;b.nr.value=cam.near;b.fr.value=cam.far;this.pass(this.mAOb,this.ao2)}
      r.autoClear=false;this.mAdd.uniforms.a.value=this.rt.texture;this.mAdd.uniforms.k.value=1/N;this.mAdd.uniforms.j.value.set(-jx/this.w1,jy/this.h1);this.pass(this.mAdd,this.acc);r.autoClear=true}
    this.mBright.uniforms.a.value=this.acc.texture;this.pass(this.mBright,this.b1);const d=this.mBlur.uniforms;
    for(const s of[1,2.4]){d.a.value=this.b1.texture;d.d.value.set(s/(W>>2),0);this.pass(this.mBlur,this.b2);d.a.value=this.b2.texture;d.d.value.set(0,s/(H>>2));this.pass(this.mBlur,this.b1)}
    const o=this.mOut.uniforms;o.a.value=this.acc.texture;o.b.value=this.b1.texture;o.o.value=this.ao2.texture;o.ex.value=K.exposure;o.ao.value=K.ao;o.bl.value=K.bloom;o.vg.value=K.vignette;o.sat.value=K.sat;o.con.value=K.contrast;o.sd.value=t%10;o.flash.value=this.flash;this.pass(this.mOut,null);
    cam.clearViewOffset()}
}
