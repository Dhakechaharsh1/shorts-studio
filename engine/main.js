import {Studio,clamp} from './core.js';
import build from 'EPISODE_SCENE';
const q=new URLSearchParams(location.search);
(async()=>{
  const f=new FontFace('Nunito','url(/font.ttf)',{weight:'900'});await f.load();document.fonts.add(f);
  const tl=await (await fetch('/timeline.json')).json(),dur=tl.duration,LEAD=.07;
  const shots=tl.lines.map((l,i)=>({id:l.shot,text:l.text,s:i?Math.max(0,l.start-LEAD):0,e:i<tl.lines.length-1?tl.lines[i+1].start-LEAD:dur,line:i}));
  const norm=w=>w.toLowerCase().replace(/[^a-z0-9']/g,'');
  // T.word('jam') -> start time of that word; T.word('stops',2) -> second time it is said
  const T={dur,shots,words:tl.words,shot:id=>shots.find(s=>s.id===id),word:(w,n=1,shot)=>{const line=shot?shots.find(s=>s.id===shot).line:-1;let k=0;for(const x of tl.words)if(norm(x.w)===norm(w)&&(line<0||x.line===line)&&++k===n)return x.s;throw new Error('word not in script: '+w)}};
  const S=new Studio(document.getElementById('c'),{W:+q.get('w')||1080,H:+q.get('h')||1920,samples:+q.get('n')||5,scale:+q.get('s')||.75});
  const film=build(S,T);
  for(const s of shots)if(!film.shots[s.id])throw new Error('scene.js has no shot called '+s.id);
  window.meta={dur,shots,cues:film.cues||[]};
  window.renderAt=(t,fps)=>{const s=shots.find(s=>t<s.e)||shots[shots.length-1];const cl=x=>Math.min(Math.max(x,s.s),s.e-1e-4);
    S.frame(x=>film.shots[s.id](x,(x-s.s)/(s.e-s.s),x-s.s,s),t,1/fps,cl);return s.id};
  window.info=()=>S.r.info.render;window.grab=(ql=.95)=>document.getElementById('c').toDataURL('image/jpeg',ql).slice(23);
  window.ready=true;
})().catch(e=>{window.fail=String(e.stack||e)});
