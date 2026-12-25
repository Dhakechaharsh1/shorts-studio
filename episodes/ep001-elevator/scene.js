import {THREE,V,clamp,lerp,smooth,easeOut,easeIn,easeInOut,back,pulse,rng,hash,shake,mat,glow,boxG,box,cyl,ball,caps,mesh,group,tubeG,plateG,ringPts,springG,instanced,textTex,boxUV,bake} from 'studio/core.js';
import {HERO,heroMat,bolts,rope,tRail,arrow,Sparks,Puffs,person,furnish,skyline} from 'studio/parts.js';

export default function build(S,T){
  const {scene,look}=S,FL=3.4,NF=15,H=FL*NF,TOP=H+.95,RX=1.2,PIT=-1.75;           // floors, rails at x=±RX, governor at TOP
  const conc=mat('concrete','#d6cdbf',{bump:.55}),conc2=mat('concrete','#c4baab',{bump:.5}),doorM=mat('steel','#9fb0c4',{bump:.2,rough:.5,metal:.6}),cut=mat('plaster','#f6e7cf',{rough:.8}),slabM=mat('concrete','#e2dacb',{bump:.5}),steel=mat('steel','#aab0ba',{rough:.55}),dark=mat('steel','#56606e',{rough:.6,bump:.4,metal:.6}),
    railM=mat('steel','#dfe3ea',{rough:.42,bump:.35}),teal=mat('paint','#1d7f8c',{metal:.1}),tealD=mat('paint','#14606b',{metal:.1}),wood=mat('wood','#c58a55'),white=mat('plaster','#f4f1ea'),yellow=mat('paint','#f2b632',{metal:.1});

  // ================= building, sliced open at the front =================
  const bld=new THREE.Group();scene.add(bld);
  bld.add(box(3.0,H+4,.2,conc,0,H/2-1,-1.18,0,.5));                                       // back of the shaft
  [-1,1].forEach(s=>{bld.add(box(.22,H+2.6,2.2,conc2,s*1.61,H/2-.6,.02,0,.5));bld.add(box(.24,H+2.62,.05,cut,s*1.61,H/2-.6,1.15,.008,.5))});
  const fcol=['#f2c9a1','#a8d5cf','#f0dca0','#c9bfe3','#f3b7a4','#b7d3ea'];
  for(let i=0;i<=NF;i++){[-1,1].forEach(s=>{const y=i*FL;bld.add(box(6.2,.3,4.4,slabM,s*4.83,y-.15,-1.08,0,.5),box(6.2,.31,.05,cut,s*4.83,y-.15,1.15,.008,.5));
      if(i<NF){bld.add(box(6.2,FL,.12,mat('plaster',fcol[(i*2+(s>0?1:0))%6]),s*4.83,y+FL/2,-3.2,0,.5));const f=furnish(i*2+(s>0?1:0)+3,3.2,FL-.3);f.position.set(s*3.3,y,-1.1);bld.add(f);
        bld.add(box(1.5,1.35,.05,white,s*5.4,y+1.75,-3.12,.01),box(1.36,1.21,.02,glow('#a5dcff',1.15),s*5.4,y+1.75,-3.09,0),box(.04,1.21,.05,white,s*5.4,y+1.75,-3.08,0))}
      bld.add(box(.25,FL,4.4,cut,s*7.95,y+FL/2,-1.08,.01,.5))})}
  // landing doors with big floor numbers, rail brackets, conduit
  for(let i=0;i<NF;i++){const y=i*FL;bld.add(box(1.3,2.2,.05,doorM,0,y+1.1,-1.06,.01),box(.012,2.15,.06,dark,0,y+1.1,-1.05,0),box(1.5,.12,.09,yellow,0,y+2.28,-1.04,.01),box(1.5,.06,.16,yellow,0,y-.03,-1.0,.01));
    [-1,1].forEach(s=>bld.add(box(.1,2.3,.08,dark,s*.7,y+1.15,-1.05,.01)));
    const n=mesh(new THREE.PlaneGeometry(.62,.62),new THREE.MeshStandardMaterial({map:textTex(String(i+1),{color:'#ffffff'}),transparent:true,roughness:.9,color:'#37424f',depthWrite:false}),-1.09,y+2.75,-1.07);n.castShadow=false;n.userData.noAO=true;bld.add(n)}
  const br=[],bb=[];for(let y=.5;y<H;y+=FL/2)[-1,1].forEach(s=>{br.push({p:[s*1.36,y,0]});bb.push([s*1.31,y+.05,.075],[s*1.31,y-.05,.075])});
  bld.add(instanced(boxG(.28,.2,.12,.012),dark,br),bolts(bb,.014,'z'));
  bld.add(cyl(.028,.028,H,steel,1.3,H/2,-1.02,14),cyl(.02,.02,H,mat('plain','#d9512c'),1.38,H/2,-1.02,12));
  [-1,1].forEach(s=>{const r=tRail(H+1.6,railM);r.rotation.y=s>0?-Math.PI/2:Math.PI/2;r.position.set(s*RX,-1.65,0);bld.add(r)});
  // pit
  bld.add(box(3.0,.3,2.4,conc2,0,PIT-.15,0,0,.5),box(3.1,.3,.05,cut,0,PIT-.15,1.15,.008));
  for(let i=0;i<6;i++)bld.add(cyl(.014,.014,.34,yellow,-1.28,PIT+.3+i*.28,-.72,10,Math.PI/2));[-.55,-.89].forEach(z=>bld.add(cyl(.016,.016,1.9,yellow,-1.28,PIT+.95,z,10)));
  bake(bld);
  const city=skyline(110,6,45,150,-8);scene.add(city);

  // ================= machine room and governor =================
  const mr=new THREE.Group();scene.add(mr);const my=H+.02;
  mr.add(box(2.05,.12,2.3,slabM,-.47,my,0,0,.5),box(.3,.12,2.3,slabM,1.43,my,-.35,0),box(2.6,.13,.05,cut,-.35,my,1.15,.008),box(6,3,.14,mat('plaster','#e9d8bd'),0,my+1.5,-1.2,0),box(1.5,1.1,.04,white,-.1,my+1.75,-1.12,.01),box(1.38,.98,.02,glow('#a5dcff',1.2),-.1,my+1.75,-1.09,0),box(.04,.98,.05,white,-.1,my+1.75,-1.08,0));
  // traction machine in the background
  mr.add(cyl(.42,.42,.24,teal,-.15,my+.75,-.55,48,Math.PI/2),cyl(.3,.3,.7,tealD,-.15,my+.75,-.75,40,Math.PI/2),cyl(.12,.12,.3,steel,-.15,my+.75,-.45,28,Math.PI/2),box(.95,.3,.9,dark,-.15,my+.2,-.62,.03));
  mr.add(bolts(Array.from({length:8},(_,i)=>[-.15+Math.cos(i*.785)*.34,my+.75+Math.sin(i*.785)*.34,-.42]),.022,'z'));
  bake(mr);
  const GX=1.22,GZ=.86,GR=.2,gov=new THREE.Group();gov.position.set(GX,TOP,GZ);scene.add(gov);
  const wheel=new THREE.Group();gov.add(wheel);
  const rim=mesh(new THREE.LatheGeometry([[.158,-.032],[.207,-.032],[.21,-.028],[.195,-.008],[.195,.008],[.21,.028],[.207,.032],[.158,.032],[.158,-.032]].map(p=>new THREE.Vector2(...p)),80),steel,0,0,0,Math.PI/2);wheel.add(rim);
  const holes=Array.from({length:5},(_,i)=>{const a=i/5*Math.PI*2,q=[];for(let k=0;k<=10;k++){const b=a+lerp(-.42,.42,k/10);q.push([Math.cos(b)*.14,Math.sin(b)*.14])}for(let k=10;k>=0;k--){const b=a+lerp(-.3,.3,k/10);q.push([Math.cos(b)*.068,Math.sin(b)*.068])}return q});
  wheel.add(mesh(plateG(ringPts(.162,72),.026,.003,holes,2),mat('paint','#2b6cb0',{metal:.1})),cyl(.036,.036,.1,steel,0,0,.02,28,Math.PI/2),mesh(new THREE.CylinderGeometry(.018,.018,.03,6),railM,0,0,.08,Math.PI/2));
  // swinging weights: curved arms that pivot on the wheel face
  const armPts=[];for(let k=0;k<=14;k++){const a=lerp(-.15,2.15,k/14);armPts.push([Math.cos(a)*.152,Math.sin(a)*.152])}armPts.push([Math.cos(2.32)*.178,Math.sin(2.32)*.178],[Math.cos(2.4)*.13,Math.sin(2.4)*.13]);for(let k=14;k>=0;k--){const a=lerp(-.15,2.2,k/14),r=lerp(.112,.09,smooth(3,12,k));armPts.push([Math.cos(a)*r,Math.sin(a)*r])}
  const wm=heroMat('paint'),weights=[0,1].map(i=>{const piv=new THREE.Group(),h=new THREE.Group();h.rotation.z=i*Math.PI;h.position.z=.034;const px=.128,py=0;piv.position.set(px,py,0);const a=mesh(plateG(armPts,.024,.004,[{x:Math.cos(1.6)*.12,y:Math.sin(1.6)*.12,r:.01}],2),wm,-px,-py,0);piv.add(a,mesh(new THREE.CylinderGeometry(.014,.014,.05,6),railM,0,0,.008,Math.PI/2));h.add(piv);wheel.add(h);return piv});
  // fixed toothed ring the weights catch on
  const teeth=[];const NT=22;for(let i=0;i<NT;i++){const a=i/NT*Math.PI*2,d=Math.PI*2/NT;teeth.push([Math.cos(a)*.262,Math.sin(a)*.262],[Math.cos(a+d*.12)*.238,Math.sin(a+d*.12)*.238],[Math.cos(a+d*.3)*.238,Math.sin(a+d*.3)*.238],[Math.cos(a+d*.98)*.262,Math.sin(a+d*.98)*.262])}
  const ring=mesh(plateG(ringPts(.305,90),.03,.004,[teeth.slice().reverse()],2),dark,0,0,.034);gov.add(ring);gov.add(bolts(Array.from({length:8},(_,i)=>[Math.cos(i*.785+.39)*.285,Math.sin(i*.785+.39)*.285,.052]),.0095,'z',railM));
  [-1,1].forEach(s=>{gov.add(mesh(plateG([[s*.31,-.62],[s*.2,-.62],[s*.235,-.17],[s*.3,-.1]].sort(()=>0),.05,.004,[],2),tealD,0,0,.02))});gov.add(box(.78,.06,.3,tealD,0,-.66,0,.01),mesh(plateG([[-.045,-.64],[.045,-.64],[.05,.03],[-.05,.03]],.03,.004,[],2),tealD,0,0,-.07));gov.add(bolts([[-.33,-.63,.1],[.33,-.63,.1],[-.33,-.63,-.1],[.33,-.63,-.1]],.016,'y'));
  // thin governor rope: two vertical runs joined over the wheel and round a pulley in the pit
  const gl=TOP-PIT-.45,r1=rope(gl,.011,HERO,{hero:1}),r2=rope(gl,.011,HERO,{hero:1});r1.position.set(GX-GR,PIT+.45+gl/2,GZ);r2.position.set(GX+GR,PIT+.45+gl/2,GZ);scene.add(r1,r2);
  const over=mesh(new THREE.TorusGeometry(GR,.011,12,48,Math.PI),heroMat('rope',{metal:.3}),GX,TOP,GZ);scene.add(over);const lowW=cyl(GR,GR,.05,steel,GX,PIT+.45,GZ,48,Math.PI/2);scene.add(lowW,mesh(new THREE.TorusGeometry(GR,.011,12,48,Math.PI),heroMat('rope',{metal:.3}),GX,PIT+.45,GZ,0,0,Math.PI),box(.26,.3,.07,dark,GX,PIT+.15,GZ,.01));

  // ================= elevator car =================
  const car=new THREE.Group();scene.add(car);
  car.add(box(2.0,.12,1.5,dark,0,-.06,0,.012),box(1.94,.02,1.44,mat('wood','#8a5a3a'),0,.01,0,0,.8),box(2.0,.1,1.5,teal,0,2.4,0,.015),box(1.96,.02,.03,white,0,2.34,.74,.004));
  car.add(box(1.96,2.34,.05,teal,0,1.17,-.73,.006),box(1.84,1.0,.03,wood,0,.56,-.69,.006),box(1.84,1.02,.02,mat('plain','#dfeaf2',{metal:.9,rough:.08}),0,1.68,-.69,.004));
  [-1,1].forEach(s=>{car.add(box(.05,2.34,1.46,teal,s*.975,1.17,0,.006),box(.02,1.0,1.36,wood,s*.94,.56,0,.004),box(.02,1.0,1.36,mat('plaster','#efe3cf'),s*.94,1.68,0,.004),box(.07,2.36,.045,railM,s*.965,1.17,.735,.01));car.add(cyl(.018,.018,1.2,railM,s*.88,.98,-.02,16,Math.PI/2))});
  car.add(cyl(.018,.018,1.7,railM,0,.98,-.62,16,0,0,Math.PI/2),box(1.3,.025,.8,glow('#fff3d6',1.7),0,2.335,0,.004));
  const panel=group(box(.02,.62,.2,railM,.925,1.25,.38,.008));for(let i=0;i<10;i++)panel.add(cyl(.018,.018,.012,i===6?glow(HERO,1.8):white,.91,1.0+(i>>1)*.1,.34+(i%2)*.08,18,0,0,Math.PI/2));car.add(panel);
  // steel frame round the car
  [-1,1].forEach(s=>{car.add(box(.1,3.1,.18,dark,s*1.055,1.25,0,.012));car.add(bolts([.1,.7,1.3,1.9,2.5].map(y=>[s*1.055,y,.09]),.014,'z'))});
  [-.1,.1].forEach(z=>car.add(box(2.3,.2,.06,yellow,0,2.72,z,.012)));car.add(box(2.3,.2,.34,dark,0,-.26,0,.015),box(.5,.035,.34,steel,0,2.84,0,.008));car.add(bolts([-1,-.8,-.3,.3,.8,1].map(x=>[x,2.72,.13]),.02,'z'));
  car.add(box(.42,.2,.3,mat('paint','#7d8794'),-.6,2.55,.45,.02),box(.3,.26,.24,white,.62,2.58,-.45,.02),bolts([[-.76,2.65,.35],[-.44,2.65,.35],[-.76,2.65,.55],[-.44,2.65,.55]],.012,'y'));
  [-.62,.62].forEach(x=>car.add(box(.14,.16,1.42,teal,x,-.2,0,.012)));car.add(box(.62,.04,.5,yellow,0,-.385,0,.01));[-1,0,1].forEach(k=>car.add(box(.09,.012,.5,mat('plain','#22262d'),k*.2,-.409,0,.002)));car.add(bolts([[-.25,-.41,.2],[.25,-.41,.2],[-.25,-.41,-.2],[.25,-.41,-.2]],.016,'-y'));
  // roller guides and safety blocks (these grip the rails)
  [-1,1].forEach(s=>{[2.95,-.52].forEach(y=>car.add(box(.2,.05,.26,dark,s*1.03,y-(y>0?.05:-.12),0,.008)));[-.075,.075].forEach(z=>car.add(cyl(.062,.062,.035,mat('plain','#20242b',{rough:.5}),s*1.13,3.0,z,28,0,0,Math.PI/2)));
    [-1,1].forEach(k=>car.add(box(.17,.24,.075,steel,s*1.135,-.34,k*.075,.01),box(.075,.14,.022,heroMat(),s*1.155,-.36,k*.0245,.004)))});
  // hoist rope sockets with springs
  const NR=8,rx=i=>(i-(NR-1)/2)*.072,sock=[];for(let i=0;i<NR;i++){const g=group(cyl(.011,.011,.34,railM,0,-.02,0,14),mesh(springG(.021,.13,5,.0055),steel,0,-.13,0),cyl(.026,.026,.014,railM,0,.005,0,20),cyl(.013,.027,.13,railM,0,.17,0,20));g.position.set(rx(i),2.98,0);car.add(g);sock.push(g)}
  const rmats=[],hoist=[];for(let i=0;i<NR;i++){const r=rope(56,.0135,'#a4a9b3');const g=group(r);g.position.set(rx(i),3.2,0);car.add(g);hoist.push(g);rmats.push(r.material)}
  const setRope=(i,k)=>{const m=rmats[i];m.color.set('#a4a9b3').lerp(new THREE.Color(HERO),k);m.emissive.set(HERO);m.emissiveIntensity=k*.5;m.metalness=.65-k*.35};
  // broken ropes: drawn as moving curves
  const brk=[];for(let i=0;i<NR;i++)for(const up of[0,1]){const m=mesh(new THREE.BufferGeometry(),mat('rope','#a4a9b3',{rep:[60,3]}));m.visible=false;m.frustumCulled=false;scene.add(m);brk.push({i,up,m})}
  function broken(age_,cy,y0){brk.forEach(b=>{const age=typeof age_==='function'?age_(b.i):age_;if(age<=0){b.m.visible=false;return}b.m.visible=true;const pts=[],x=rx(b.i),s1=hash(b.i*3+b.up),s2=hash(b.i*7+b.up+2),A=Math.min(1,age*3.2);
      if(b.up){const base=y0+.02+Math.min(9,age*2.5+age*age*13),L=6;for(let k=0;k<=16;k++){const q=k/16,am=A*Math.pow(1-q,1.6)*.55;pts.push(V(x+Math.sin(q*7+age*15+s1*6)*am*(.5+s1),base+q*L+Math.sin(q*9+age*9)*am*.35,Math.cos(q*6+age*13+s2*6)*am*(.4+s2)))}}
      else{const L=.75+s1*.45,bs=cy+3.2,fall=easeOut(age*1.5);for(let k=0;k<=12;k++){const q=k/12,o=q*q*fall*(.35+s1*.5),dir=(b.i<NR/2?-1:1);pts.push(V(x+dir*o*.8+Math.sin(age*22+q*5+s1*9)*.05*q*A,bs+L*(q-q*q*fall*(.55+s2*.35)),(s2-.5)*o*1.6+Math.cos(age*19+q*4)*.04*q*A))}}
      b.m.geometry.dispose();b.m.geometry=tubeG(pts,.0135,28,8)})}
  // safety lever: clamped to the thin rope
  const LX=.5,LY=-.28,LZ=.82,lever=new THREE.Group();lever.position.set(LX,LY,LZ);car.add(lever);const hm=heroMat();
  lever.add(mesh(plateG([[-.05,-.035],[.03,-.05],[.5,-.024],[.5,.024],[.03,.05],[-.05,.035]],.03,.005,[{x:0,y:0,r:.012}],2),hm),mesh(new THREE.CylinderGeometry(.02,.02,.06,6),railM,0,0,.02,Math.PI/2));
  const clampG=group(box(.07,.11,.05,steel,0,0,0,.008),bolts([[-.02,.03,.025],[.02,.03,.025],[-.02,-.03,.025],[.02,-.03,.025]],.008,'z',railM));car.add(clampG);
  car.add(cyl(.024,.024,.92,railM,LX,LY,.4,18,Math.PI/2),box(.15,.2,.05,dark,LX,LY+.03,.77,.01),box(.75,.09,.12,dark,.3,LY+.1,.72,.01),bolts([[LX-.05,LY+.1,.795],[LX+.05,LY+.1,.795]],.011,'z'));
  const crank=new THREE.Group();crank.position.set(LX,LY,.3);car.add(crank);crank.add(mesh(plateG([[-.03,-.03],[.56,-.02],[.56,.02],[-.03,.03]],.03,.004,[],2),hm));const lift=cyl(.012,.012,.24,railM,1.1,-.3,.3,12);car.add(lift);
  const setLever=a=>{lever.rotation.z=a;lever.scale.x=1.03/Math.cos(a);crank.rotation.z=a;const c=Math.cos(a),s=Math.sin(a);clampG.position.set(1.02,LY+Math.tan(a)*.53,GZ);lift.position.y=LY-.08+s*.5};
  car.traverse(o=>{if([lever,crank,clampG,lift,...hoist,...sock].includes(o))o.traverse(q=>q.userData.keep=true)});bake(car,99);
  const who=person();who.userData.y0=.02;car.add(who);

  // ================= buffer in the pit =================
  const buf=new THREE.Group();buf.position.set(0,PIT,0);scene.add(buf);buf.add(cyl(.3,.34,.08,dark,0,.04,0,44),cyl(.185,.185,.52,heroMat(),0,.33,0,48),cyl(.205,.205,.05,dark,0,.58,0,44),cyl(.2,.2,.035,yellow,0,.2,0,44),bolts(Array.from({length:8},(_,i)=>[Math.cos(i*.785)*.28,.08,Math.sin(i*.785)*.28]),.018,'y'));
  const pist=group(cyl(.1,.1,.62,railM,0,0,0,40),cyl(.17,.17,.05,dark,0,.33,0,40),cyl(.16,.16,.06,mat('plain','#23262c',{rough:.8}),0,.38,0,40));buf.add(pist);const setBuf=c=>pist.position.y=.76-c;   // top of pad = PIT+1.17-c

  // ================= cutaway model of one safety brake (far to the side) =================
  const rig=new THREE.Group();rig.position.set(60,0,0);scene.add(rig);const ft=y=>1.02-(y+1.5)*.13333;
  const rw=mesh(boxG(14,60,.2,0,.28),conc,0,0,-3.4);rig.add(rw);const bars=[];for(let i=-9;i<10;i++)bars.push(box(14,.16,.3,yellow,0,i*3.1,-3.2,.02),box(14,.5,.24,conc2,0,i*3.1-.5,-3.24,.01));const barG=group(...bars);rig.add(barG);
  const blade=mesh(boxG(.34,60,.62,.01,.5),railM,0,0,0);rig.add(blade);const ticks=[];for(let i=-60;i<60;i++)ticks.push({p:[0,i*.45,.3125],s:[i%4?.12:.2,.018,.004]});const tickI=instanced(new THREE.BoxGeometry(1,1,1),mat('plain','#5a626e'),ticks);rig.add(tickI);
  const houseM=mat('paint','#2b6cb0',{metal:.1}),hs=[-1,1].map(s=>{const p=[[1.95,-1.5],[1.95,1.5],[ft(1.5),1.5],[ft(-1.5),-1.5]].map(q=>[q[0]*s,q[1]]);if(s<0)p.reverse();const g=group(mesh(plateG(p,.9,.03,[],.5),houseM));g.add(bolts([[1.68*s,1.2,.48],[1.68*s,-1.2,.48],[1.72*s,0,.48]],.07,'z',railM));
    const e=mesh(plateG([[0,-1.5],[.035,-1.5],[.035,1.5],[0,1.5]],.02,0,[],1),glow('#ffffff',1.25));e.position.set(s*ft(0),0,.5);e.rotation.z=s*Math.atan(.13333);e.castShadow=false;g.userData.edge=e;g.add(e);rig.add(g);return g});
  rig.add(box(4.2,3.0,.2,dark,0,0,-.62,.03),box(4.4,.22,1.3,dark,0,1.68,-.1,.03));rig.children[rig.children.length-1].scale.x=1;
  // the top beam is split so the rail can pass
  rig.remove(rig.children[rig.children.length-1]);[-1,1].forEach(s=>rig.add(box(1.75,.24,1.1,dark,s*1.2,1.68,0,.03),bolts([[s*.75,1.68,.55],[s*1.65,1.68,.55]],.055,'z',railM)));
  const wedM=heroMat('paint',{emissiveIntensity:.16}),wed=[-1,1].map(s=>{const p=[[.175,-.7],[ft(-.7)-.012,-.7],[ft(1)-.012,1],[.175,1]].map(q=>[q[0]*s,q[1]]);if(s<0)p.reverse();const g=group(mesh(plateG(p,.74,.02,[],.5),wedM));for(let i=0;i<11;i++)g.add(box(.03,.05,.74,wedM,s*.178,-.6+i*.15,0,.008));g.add(cyl(.05,.05,3.4,railM,s*.52,-2.3,0,18),mesh(new THREE.CylinderGeometry(.09,.09,.09,6),railM,s*.52,-.76,0));rig.add(g);return g});
  const setWed=u=>wed.forEach((g,i)=>{const s=i?1:-1;g.position.set(s*(1-u)*.12,-(1-u)*.9,0)});
  const hot=[-1,1].map(s=>{const m=mesh(new THREE.PlaneGeometry(.05,1.72),glow('#ff7a1a',4),s*.172,.15,.40);m.castShadow=false;m.userData.noAO=true;rig.add(m);return m});
  const aD=[-1,1].map(s=>{const a=arrow('#ffffff',.075,1.05);a.position.set(s*1.42,1.0,.75);a.rotation.z=Math.PI;rig.add(a);return a}),aI=[-1,1].map(s=>{const a=arrow('#ffe14d',.06,.5);a.position.set(s*1.12,.12,.8);a.rotation.z=s*Math.PI/2;rig.add(a);return a});

  // glowing scars left on the rails
  const scar=[-1,1].map(s=>{const m=mesh(boxG(.035,1,.05,0),glow('#ff8a2a',3),s*(RX-.055),0,.02);m.castShadow=false;m.userData.noAO=true;scene.add(m);return m});
  const under=new THREE.PointLight('#ffe2bd',0,9,1.4);scene.add(under);
  const sp=new Sparks(520);scene.add(sp.m);const puffs=new Puffs(50);scene.add(puffs.g);
  // close-up strands
  const strandM=mat('rope','#c3c8d1',{rep:[24,1],rough:.45}),strands=[];const SR=3;for(let r=0;r<SR;r++)for(let i=0;i<6;i++)for(const up of[0,1]){const m=mesh(new THREE.BufferGeometry(),strandM);m.frustumCulled=false;m.visible=false;scene.add(m);strands.push({r,i,up,m,id:r*6+i})}

  // ================= state helpers =================
  let Y=30,gy=30;
  const setCar=(y,g=y)=>{Y=y;car.position.y=y;gy=g;r1.userData.scroll(-g);r2.userData.scroll(g);wheel.rotation.z=-g/GR};
  const swing=a=>weights.forEach(w=>w.rotation.z=a);                                          // 0 tucked in … .34 hits the teeth
  const base=()=>{hoist.forEach((h,i)=>{h.visible=true;h.position.y=3.2;setRope(i,0)});sock.forEach(s=>s.visible=true);brk.forEach(b=>b.m.visible=false);strands.forEach(b=>b.m.visible=false);car.visible=true;car.rotation.set(0,0,0);bld.visible=true;mr.visible=true;rig.visible=false;city.visible=true;S.flash=0;S.mOut.uniforms.fcol.value.set('#fff');sp.m.visible=false;puffs.draw([]);scar.forEach(s=>s.visible=false);setLever(0);swing(0);setBuf(0);r1.scale.set(1,1,1);r2.scale.set(1,1,1);over.scale.set(1,1,1);gov.scale.setScalar(1);look.shutter=.5;who.position.set(0,0,.12);who.rotation.set(0,0,0);who.visible=true;
    hm.emissiveIntensity=.12;wm.emissiveIntensity=.12;r1.material.emissiveIntensity=r2.material.emissiveIntensity=over.material.emissiveIntensity=.15;
    Object.assign(look,{shadowSpan:6,aoRadius:.35,exposure:1.0,bloom:.5,aperture:0,focus:0,sunSize:.05,vignette:.22});S.fill.intensity=.8;scene.environmentIntensity=.7;under.intensity=0;under.visible=false};
  const noHoist=()=>hoist.forEach(h=>h.visible=false);
  const railSparks=(on,y,k=1)=>[-1,1].flatMap(s=>[.07,-.07].map(z=>({seed:s*3+z*10+5,rate:230,life:.62,speed:4.6*k,spread:.5,gravity:6,len:1.5,width:3.1*k,at:b=>({p:V(s*1.15,y(b)-.25,z),dir:V(-s*.45,1,.35+z*3).normalize(),on:on(b)})})));
  const mix=(a,b,k)=>a.clone().lerp(b,k);
  const HC0=[V(2.35,33.9,6.3),V(0,31.35,0)],HY=29.0;             // opening frame (the last shot lands here too, so the Short loops)
  const tSnap=T.word('snapped'),order=[5,1,6,2,0,4,7,3],hookT=[];order.forEach((r,k)=>hookT[r]=k>5?tSnap:lerp(.38,tSnap-.16,Math.pow(k/5,.8)));
  const fall=(t,v0=0,g=9.8)=>v0*t+.5*g*t*t;

  const shots={
    hook(t,p,s){base();const a=t-tSnap;let y=HY;if(a>0)y=HY-fall(a);let jolt=0,sk=0;hookT.forEach(h=>{if(t>h){jolt+=Math.exp(-(t-h)*9)*Math.sin((t-h)*38)*.014;sk+=Math.exp(-(t-h)*9)*.010}});y+=a>0?0:-jolt;setCar(y);car.rotation.z=a>0?Math.min(.04,a*.06):jolt*.35;
      const k=easeInOut(t/tSnap),cp=mix(HC0[0],V(1.55,33.7,4.7),k),lk=mix(HC0[1],V(0,31.75,0),k);if(a>0){lk.y-=Math.min(3.0,fall(a)*.62);cp.y-=smooth(0,1.1,a)*.8;cp.z+=smooth(0,.9,a)*.7}
      if(a>0)sk+=.05*Math.exp(-a*3.5);const sh=shake(t,sk);S.aim(cp.add(sh),lk.add(sh),42);
      hoist.forEach((h,i)=>{const o=t-hookT[i];h.visible=o<0;setRope(i,o<0?.0:0)});broken(i=>t-hookT[i],y,HY+4.35);
      if(a>0){S.flash=Math.exp(-a*26)*.5;S.mOut.uniforms.fcol.value.set('#ffd9a0')}
      sp.draw(t,[{seed:4,rate:1500,life:.6,speed:3.0,spread:1.0,width:1.5,at:b=>{for(let i=0;i<8;i++)if(b>=hookT[i]&&b<hookT[i]+(hookT[i]===tSnap?.09:.035))return{p:V(rx(i),HY+4.35,0),dir:V(hash(b*313)-.5,.35,.5).normalize(),on:1};return null}}]);
      const near=smooth(hookT[order[0]],hookT[order[0]]+.25,t);who.userData.pose({arms:smooth(.03,.28,a)*.95+near*.05,fear:near*.55+smooth(0,.12,a)*.45,pitch:a>0?.1:.45*near,float:smooth(.1,.4,a),t});who.position.y=smooth(.1,.8,a)*.3},
    plunge(t,p,s,w){base();noHoist();const D=w.e-w.s,hit=.30,end=D*.74,y0=26,y1=1.75;let y=s<hit?lerp(y0,17,s/hit):0;const q=clamp((s-hit)/(end-hit));if(s>=hit)y=y1+(17-y1)*Math.pow(1-q,1.75);
      const yy=b=>{const u=b-w.s,qq=clamp((u-hit)/(end-hit));return u<hit?lerp(y0,17,u/hit):y1+(17-y1)*Math.pow(1-qq,1.75)};setCar(y,Math.max(y,4));setLever(.55*smooth(.2,.4,s));
      const on=b=>{const u=b-w.s;return u>.25&&u<end+.03?1:0};const sh=shake(t,.028*smooth(.2,end*.7,s)*(1-smooth(end,end+.35,s)));
      S.aim(V(.0,PIT+.22,1.25).add(sh),V(0,6,-1.5).add(sh),72);Object.assign(look,{shadowSpan:7,exposure:1.2});S.fill.intensity=1.5;under.visible=true;under.intensity=9;under.position.set(0,PIT+1.4,1.0);
      sp.draw(t,railSparks(on,yy,1.35));who.userData.pose({arms:.8,fear:1,t})},
    ropes(t,p,s){base();setCar(30);const k=easeInOut(p);const f4=T.word('four'),f8=T.word('eight');
      S.aim(mix(V(1.15,34.1,2.0),V(.55,33.55,1.72),k),mix(V(0,33.15,0),V(0,33.3,0),k),34);Object.assign(look,{shadowSpan:2.2,aoRadius:.14,aperture:.006,focus:2.0});
      for(let i=0;i<NR;i++){const mid=i>1&&i<6,o=mid?f4+(i-2)*.07:f8+(i<2?1-i:i-6)*.08;setRope(i,easeOut((t-o)*7)*(1+.5*Math.exp(-Math.max(0,t-o)*5)))}car.rotation.z=Math.sin(t*2)*.002;who.userData.pose({})},
    single(t,p,s){base();setCar(30+Math.sin(t*2.4)*.012*(1-p));const k=easeInOut(p);const keep=3,t1=T.word('single');
      for(let i=0;i<NR;i++){if(i===keep){setRope(i,smooth(0,.3,s)*(.9+.2*pulse(t,1.2)));continue}const o=.05+(i<keep?i:i-1)*.12,a=s-o;hoist[i].position.y=3.2+Math.max(0,easeIn(a*1.35)*9);hoist[i].visible=a<1.0;setRope(i,0)}
      S.aim(mix(V(-1.2,32.7,8.4),V(-.75,32.4,7.3),k),mix(V(0,32.0,0),V(0,32.1,0),k),40);who.userData.pose({pitch:.35*smooth(.2,.6,s),fear:.35,t});car.rotation.z=Math.sin(t*1.7)*.008*smooth(.4,1,p)},
    snap(t,p,s,w){base();setCar(26);bld.position.y=0;const cy=33.0,tb=T.word('once',1,'snap'),a=t-tb,SX=[-.075,0,.075],r0=.0135;hoist.forEach(h=>h.visible=false);
      strands.forEach(b=>{const back_=0;b.m.visible=true;const ord=hash(b.id*5.1+1),tp=b.r===1?lerp(w.s+.12,tb-.1,((b.i*5)%6)/5):lerp(w.s+.5,tb,ord*.9+.1),tt=Math.min(tp,tb),u=t-tt,ph=b.i/6*Math.PI*2,k=2*Math.PI/.16,yb=cy+(hash(b.id)-.5)*.05,L=1.5,pts=[];
        const dirS=b.up?1:-1,U=u>0?Math.min(.36,.09*easeOut(u*10)+u*.20):0,sep=a>0?(fall(a,.05,.30))*dirS:0,R0=r0*.64,hx=y=>[Math.cos(y*k+ph),Math.sin(y*k+ph)],ab=(yb+dirS*U)*k+ph,ox=Math.cos(ab),oz=Math.sin(ab),am=.55+.6*hash(b.id*3+b.up);
        for(let j=0;j<=46;j++){const d=Math.pow(j/46,1.6)*L,y=yb+dirS*d;let x,yy=y,z;if(d<U){const q=1-d/U,o=U*q*q*am,wv=Math.sin(q*5+t*34+b.id)*.012*q;x=ox*(R0+o)+wv;z=oz*(R0+o*.8)+wv;yy=yb+dirS*(U-U*q*(1-.42*q*am))}else{const h=hx(y);x=h[0]*R0;z=h[1]*R0}pts.push(V(SX[b.r]+x,yy+sep,z+(b.r===1?0:-.05)))}
        b.m.geometry.dispose();b.m.geometry=tubeG(pts,r0*.42,64,7)});
      const pops=[];for(let i=0;i<6;i++)pops.push(lerp(w.s+.12,tb-.1,i/5));const kk=Math.exp(-Math.max(0,a)*22);let sk=0;pops.forEach(q=>{if(t>q)sk+=Math.exp(-(t-q)*16)*.0035});if(a>0)sk+=.02*Math.exp(-a*6);const sh=shake(t,sk);
      S.aim(V(lerp(.16,.1,p),cy+.06,lerp(.78,.62,easeInOut(p))+(a>0?easeOut(a*1.3)*.34:0)).add(sh),V(0,cy+.02,0).add(sh),36);Object.assign(look,{shadowSpan:1.2,aoRadius:.03,aperture:.004,focus:.68});if(a>0){S.flash=kk*.6;S.mOut.uniforms.fcol.value.set('#ffd9a0')}
      sp.draw(t,[{seed:9,rate:1500,life:.5,speed:1.5,spread:1.1,width:.42,len:.45,gravity:5,at:b=>{for(const q of pops)if(b>=q&&b<q+.025)return{p:V(0,cy,.01),dir:V(hash(b*77)-.5,.2,.6).normalize(),on:1};if(b>=tb&&b<tb+.09)return{p:V(SX[Math.floor(hash(b*991)*3)],cy,0),dir:V(hash(b*77)-.5,hash(b*99)-.5,.6).normalize(),on:1};return null}}])},
    drop(t,p,s,w){base();noHoist();const y=46-fall(s,3.5,2.6);setCar(y);broken(s+.45,y,y+22);brk.forEach(b=>{if(b.up)b.m.visible=false});car.rotation.z=Math.sin(t*7)*.012;const tw=T.word('wakes'),k=easeInOut((t-tw+.1)/1.25);
      const sh=shake(t,.018);S.aim(mix(V(-1.7,y+2.2,7.2),V(.75,y+1.0,3.3),k).add(sh),mix(V(0,y+1.55,0),V(1.0,y+.55,.7),k).add(sh),40);r1.material.emissiveIntensity=r2.material.emissiveIntensity=.15+smooth(.3,.9,k)*(.55+.35*pulse(t,2.2));Object.assign(look,{shutter:.7});
      const f=smooth(0,.35,s);who.userData.pose({arms:f,fear:1,float:f,t,yaw:.2*Math.sin(t*3)});who.position.y=f*(.34+.05*Math.sin(t*5));who.rotation.z=Math.sin(t*2.6)*.12},
    loop(t,p,s){base();noHoist();const y=TOP-8.6;setCar(y);broken(1.2,y,y+30);brk.forEach(b=>{if(b.up)b.m.visible=false});
      const tl=T.word('looped'),tw=T.word('wheel'),te=T.word('shaft',1,'loop'),out=easeInOut((t-tl+.35)/1.15),inn=easeInOut((t-tw-.05)/(te-tw+.25)),w=out*(1-inn);
      const c0=V(.75,y+.75,3.6),l0=V(1.05,y+.2,.7),c1=V(-1.9,y+3.0,16.6),l1=V(.45,y+3.95,0),c2=V(GX-.75,TOP+.28,GZ+1.75),l2=V(GX,TOP-.03,GZ);S.aim(mix(mix(c0,c1,out),c2,inn),mix(mix(l0,l1,out),l2,inn),lerp(40,35,inn));
      const f=1+w*2.6;[r1,r2].forEach(r=>{r.scale.set(f,1,f);r.material.emissiveIntensity=.2+.55*w+.25*pulse(t,1.6)*w});over.scale.set(1,1,f);over.material.emissiveIntensity=.2+.7*w;gov.scale.setScalar(1+w*.55);
      who.userData.pose({arms:.9,fear:1,float:1,t});who.position.y=.36;Object.assign(look,{shadowSpan:lerp(2.2,9.5,w),aoRadius:lerp(.12,.5,w),shutter:.35})},
    spin(t,p,s){base();noHoist();car.visible=false;const g=-(1.2*s+.75*s*s*1.25);setCar(20,g);swing(.02+.07*easeIn(p));const k=easeInOut(p);
      S.aim(mix(V(GX-.75,TOP+.28,GZ+1.75),V(GX-.38,TOP+.1,GZ+1.6),k),V(GX,TOP-.03,GZ),35);[r1,r2,over].forEach(r=>r.material.emissiveIntensity=.2);Object.assign(look,{shadowSpan:1.5,aoRadius:.07,aperture:.005,focus:1.75,shutter:.55})},
    jam(t,p,s,w){base();noHoist();car.visible=false;const tj=T.word('jam'),tw=T.word('swing'),u=t-tj,g0=-(1.2*2.8+.94*2.8*2.8),v=7.2,ts=Math.min(t,tj)-w.s;const g=g0-v*ts-(u>0?.012*Math.sin(u*60)*Math.exp(-u*9):0);setCar(20,g);
      const sw=.09+.27*easeInOut((t-tw)/(tj-tw));swing(sw);wm.emissiveIntensity=.12+.25*smooth(tw-.1,tw+.2,t);
      const sh=u>0?shake(t,.016*Math.exp(-u*5)):V(0,0,0),k=easeInOut(p);S.aim(mix(V(GX-.1,TOP+.02,GZ+1.75),V(GX+.05,TOP+.02,GZ+1.28),smooth(tw-.3,tj,t)).add(sh),V(GX,TOP,GZ).add(sh),35);Object.assign(look,{shadowSpan:1.5,aoRadius:.07,shutter:.5});if(u>0)S.flash=Math.exp(-u*20)*.35;
      const wa=wheel.rotation.z;sp.draw(t,[{seed:3,rate:2200,life:.55,speed:2.0,spread:.8,width:.7,len:.7,gravity:6,at:b=>b>=tj&&b<tj+.10?(()=>{const h=hash(b*555)>.5?0:Math.PI,a=wa+h+2.25;return{p:V(GX+Math.cos(a)*.25,TOP+Math.sin(a)*.25,GZ+.06),dir:V(Math.cos(a)*.5,Math.sin(a)*.5+.3,.7).normalize(),on:1}})():null}])},
    lever(t,p,s,w){base();noHoist();const t2=T.word('thin',1,'lever'),t3=T.word('but',1,'lever'),g0=-(1.2*2.8+.94*2.8*2.8)-7.2*2.8;
      if(t<t2-.08){car.visible=false;setCar(20,g0);swing(.36);wm.emissiveIntensity=.35;const k=(t-w.s)/(t2-w.s);S.aim(mix(V(GX+.5,TOP+.22,GZ+1.25),V(GX+.42,TOP+.2,GZ+1.15),k),V(GX,TOP,GZ),34);Object.assign(look,{shadowSpan:1.5,aoRadius:.07});puffs.draw([0,1,2,3,4].map(i=>({p:V(GX+(i%2?1:-1)*(.17+i*.02),TOP+.16*(i%2?1:-1)+s*.16+i*.02,GZ+.1),r:.12+s*.22+i*.02,a:.32*Math.exp(-s*1.5)})))}
      else if(t<t3-.08){car.visible=false;setCar(20,20);const k=(t-t2)/(t3-t2);S.aim(mix(V(.35,24.2,3.2),V(.55,24.1,2.6),easeOut(k)),V(1.16,24.1,.7),36);[r1,r2].forEach(r=>r.material.emissiveIntensity=.35+.5*Math.exp(-Math.max(0,t-t2)*3));Object.assign(look,{shadowSpan:2.4,aoRadius:.2})}
      else{const u=t-t3,y=34-fall(u,5.0,1.4);setCar(y,34);setLever(.07*Math.sin(u*30)*.3+.04);const sh=shake(t,.012);S.aim(mix(V(-1.5,y-.5,4.4),V(-.2,y-.35,3.1),easeInOut(u/1.5)).add(sh),mix(V(.25,y+.55,0),V(.7,y-.05,.5),easeInOut(u/1.5)).add(sh),42);r1.material.emissiveIntensity=.4;hm.emissiveIntensity=.12+.18*pulse(t,2);who.userData.pose({arms:1,fear:1,float:1,t});who.position.y=.36;Object.assign(look,{shadowSpan:4,shutter:.7})}},
    wedgeup(t,p,s,w){base();noHoist();const ty=T.word('yanks'),tp=T.word('pulls'),tu=T.word('up',1,'wedgeup');
      if(t<tp-.12){const y=30-fall(s,5.5,1);setCar(y,30);const a=lerp(.03,.42,back((t-ty)*3.6));setLever(t<ty?.03:a);const sh=shake(t,.006+.012*Math.exp(-Math.max(0,t-ty)*5)*(t>ty?1:0));S.aim(mix(V(.35,y+.12,2.65),V(.5,y+.02,2.2),easeInOut(s/1.4)).add(sh),V(.82,y-.12,.6).add(sh),36);hm.emissiveIntensity=.15+.2*smooth(ty,ty+.2,t);r1.material.emissiveIntensity=.35;who.userData.pose({arms:1,fear:1,float:1,t});who.position.y=.36;Object.assign(look,{shadowSpan:2.5,aoRadius:.15,shutter:.7})}
      else{rigShot(t,-7*(t-w.s));const u=easeInOut((t-tp)/(T.word('against')+.25-tp));setWed(u*.97);S.aim(mix(V(63.4,-2.2,9.6),V(61.6,-.6,9.9),easeInOut((t-tp)/(w.e-tp))),V(60,-.15,0),36);wedM.emissiveIntensity=.12+.14*pulse(t,1.6);aD.forEach(a=>a.userData.set(0));aI.forEach(a=>a.userData.set(0))}},
    taper(t,p,s,w){base();const tn=T.word('narrowing'),th=T.word('harder'),tt=T.word('tighter'),tb=T.word('bite'),b=smooth(tt-.2,tb,t);rigShot(t,rigD(t,w.s));setWed(lerp(.8,1,smooth(th-.2,tt+.1,t)));
      S.aim(mix(V(61.3,.5,11.4),V(60.3,.15,9.4),easeInOut(p)).add(shake(t,.012*b)),V(60,.05,0),36);
      const ed=smooth(tn-.55,tn-.15,t)*(1-smooth(tn+1.0,tn+1.4,t));hs.forEach(h=>{const e=h.userData.edge;e.visible=ed>.02;e.material.color.setRGB(2.4*ed,2.2*ed,1.6*ed);e.scale.y=ed});
      const dn=easeOut((t-th+.05)*3);aD.forEach(a=>{a.userData.set(dn);a.position.y=1.0-.12*pulse(t,1.8)*dn});const iw=easeOut((t-tt+.05)*4);aI.forEach((a,i)=>{a.userData.set(iw);a.position.x=(i?1:-1)*(1.12-.07*pulse(t,3)*iw)});
      heat(t,b*.8,x=>smooth(tt-.2,tb,x)*.55);wedM.emissiveIntensity=.14+.12*b},
    bite(t,p,s,w){base();rigShot(t,rigD(t,w.s,1));setWed(1);const k=easeInOut(p);S.aim(mix(V(58.4,-.9,6.6),V(59.0,-.2,5.6),k).add(shake(t,.028)),V(60,.35,0).add(shake(t,.02)),38);aD.forEach(a=>a.userData.set(0));aI.forEach(a=>a.userData.set(0));heat(t,1,()=>1);wedM.emissiveIntensity=.24},
    stop(t,p,s,w){base();noHoist();const te=T.word('stop'),ta=w.s+.42,y0=30.6,y1=26.2;const yy=x=>{if(x<ta)return y0+(ta-x)*9;const q=clamp((x-ta)/(te-ta));return lerp(y0,y1,1-Math.pow(1-q,2.4))};const y=yy(t);setCar(y,32);setLever(.42);broken(2,y,y+30);brk.forEach(b=>{if(b.up)b.m.visible=false});
      const u=t-te,mv=clamp(1-(t-ta)/(te-ta));const sh=shake(t,.03*(t>ta?mv:.2));S.aim(mix(V(-1.35,28.4,8.8),V(-.8,27.9,7.2),easeInOut(p)).add(sh),V(0,27.75,0).add(sh),42);
      sp.draw(t,railSparks(b=>b>ta-.02&&b<te-.03?.35+.65*clamp(1-(b-ta)/(te-ta)):0,yy,1.25));scar.forEach(m=>{const top=y0+.2,bot=y-.2,h=Math.max(.01,top-bot);m.visible=t>ta;m.scale.y=h;m.position.y=(top+bot)/2;const c=Math.exp(-Math.max(0,t-ta-.5)*.9);m.material.color.setRGB(6*c,2.6*c*c,.4*c*c*c)});
      const land=smooth(te-.35,te-.12,t);who.userData.pose({arms:lerp(1,.15,land),fear:lerp(1,.25,smooth(te+.05,te+.5,t)),float:1-land,squat:land*Math.exp(-Math.max(0,t-te+.12)*5),t});who.position.y=.36*(1-land);
      puffs.draw(Array.from({length:14},(_,i)=>{const sgn=i%2?1:-1,a=t-(ta+.1+i*.09);return a>0?{p:V(sgn*(1.12+hash(i)*.1),yy(t-a)-.1+a*.5,.25),r:.25+a*.55,a:.26*Math.exp(-a*1.5)}:{p:V(0,0,0),r:.1,a:0}}))},
    buffer(t,p,s,w){base();noHoist();const tg=T.word('giant'),tw=T.word('absorber'),q=easeIn((t-w.s)/(tw-w.s)),c=t>tw?.30*(1-Math.exp(-(t-tw)*5)*Math.cos((t-tw)*9)*.9)*1:0,top=PIT+1.17,y=t<tw?lerp(6.5,top+.36,q):top+.36-c;setCar(y,12);setLever(0);setBuf(Math.max(0,c));
      const u=t-tw,sh=u>0?shake(t,.02*Math.exp(-u*5)):V(0,0,0),k=easeInOut(p);S.aim(mix(V(1.5,-.75,4.1),V(-1.0,-.35,4.9),k).add(sh),mix(V(0,PIT+.62,0),V(0,-.35,0),smooth(.3,.8,p)).add(sh),44);buf.children[1].material.emissiveIntensity=.12+.35*pulse(t,1.3)*(1-smooth(tw-.2,tw,t));Object.assign(look,{shadowSpan:3.6,aoRadius:.25,exposure:1.06});
      who.userData.pose({arms:.3+.5*Math.exp(-Math.max(0,u)*3),fear:.8,squat:u>0?Math.exp(-u*4):0,t});puffs.draw(u>0?Array.from({length:16},(_,i)=>{const a=i/16*6.283;return{p:V(Math.cos(a)*(.3+u*1.1),PIT+.1+u*.12,Math.sin(a)*(.3+u*1.1)+.1),r:.3+u*.6,a:.3*Math.exp(-u*2.2)}}):[])},
    outro(t,p,s){base();setCar(HY+Math.sin(t*2)*.004);const k=easeInOut(clamp((p-.18)/.82));S.aim(mix(V(.35,HY+1.32,3.5),HC0[0],k),mix(V(.02,HY+1.02,0),HC0[1],k),lerp(36,42,k));const wp=smooth(.1,.4,s)*(1-smooth(1.15,1.5,s));who.userData.pose({wipe:wp,pitch:.05,t,wave:smooth(1.45,1.7,s)*(1-smooth(2.3,2.7,s))})},
  };
  // ---- cutaway rig helpers ----
  const rigD=(t,t0,fast)=>{return -(6.0*(t-t0))};
  function rigShot(t,d){bld.visible=mr.visible=car.visible=city.visible=false;rig.visible=true;const m=((-d%3.1)+3.1)%3.1;barG.position.y=m;rw.position.y=m%2;tickI.position.y=((-d%1.8)+1.8)%1.8;blade.position.y=((-d%2)+2)%2;hs.forEach(h=>h.userData.edge.visible=false);hot.forEach(h=>h.visible=false);Object.assign(look,{shadowSpan:4.2,aoRadius:.4,shutter:.6,sunSize:.07,exposure:1.02});S.fill.intensity=.7}
  function heat(t,k,on){hot.forEach(h=>{h.visible=k>.02;const f=k*(.8+.2*Math.sin(t*70));h.material.color.setRGB(7*f,3.6*f*f,.7*f*f)});sp.draw(t,[-1,1].map(s=>({seed:s*4+7,rate:260,life:.7,speed:7.5,spread:.32,gravity:9,width:4.2,len:1.5,at:b=>({p:V(60+s*.19,1.05+hash(b*71)*.05,.2+hash(b*37)*.25),dir:V(s*.42,1,.35).normalize(),on:on(b)})})))}

  const q=(k,t,g=1,o={})=>({k,t:+t.toFixed(3),g,...o}),W=T.word,X=id=>T.shot(id);
  const cues=[q('creak',.05,.6),...hookT.filter(h=>h<tSnap).map((h,i)=>q('ping',h,.6,{n:i})),q('snap',tSnap,1.1),q('wind',tSnap+.05,.8,{d:X('plunge').e-tSnap-.6}),q('grind',X('plunge').s+.25,.9,{d:1.15}),q('thud',X('plunge').s+(X('plunge').e-X('plunge').s)*.74,.9),q('whoosh',X('ropes').s-.12,.6),
    ...[0,1,2,3].map(i=>q('tick',W('four')+i*.07,.5,{n:i})),...[0,1,2,3].map(i=>q('tick',W('eight')+i*.08,.5,{n:4+i})),...[0,1,2,3,4,5,6].map(i=>q('swish',X('single').s+.05+i*.12,.32)),q('creak',W('hold')-.1,.6),
    ...[0,1,2,3,4].map(i=>q('ping',lerp(X('snap').s+.12,W('once',1,'snap')-.1,i/5),.55,{n:i})),q('snap',W('once',1,'snap'),1.1),q('wind',X('drop').s,1,{d:X('drop').e-X('drop').s}),q('riser',X('loop').s,.55,{d:X('loop').e-X('loop').s-.35}),q('spin',X('spin').s,.8,{d:W('jam')-X('spin').s}),q('clank',W('jam'),1.15),
    q('hush',X('lever').s,.4),q('ping',W('thin',1,'lever'),.45,{n:2}),q('wind',W('but',1,'lever')-.08,.9,{d:W('pulls')-W('but',1,'lever')-.05}),q('clank',W('yanks')+.03,.8),q('rumble',W('pulls')-.1,.6,{d:X('bite').e-W('pulls')}),q('clunk',W('against')+.2,.8),q('tick',W('narrowing')-.4,.5,{n:3}),q('whoosh',W('harder')-.1,.45),
    q('grind',W('tighter')-.15,.45,{d:W('bite')-W('tighter')+.4}),q('grind',X('bite').s,1.0,{d:X('bite').e-X('bite').s}),q('grind',X('stop').s+.4,1.0,{d:W('stop')-X('stop').s-.4}),q('wind',X('stop').s,.6,{d:.6}),q('thud',W('stop')-.02,.9),q('creak',W('stop')+.3,.4),
    q('whoosh',X('buffer').s-.1,.5),q('rumble',X('buffer').s+1,.5,{d:W('absorber')-X('buffer').s-1}),q('thud',W('absorber'),1.1),q('hiss',W('absorber')+.05,.7),q('ding',X('outro').s+.05,.6)];
  return{shots,cues};
}
