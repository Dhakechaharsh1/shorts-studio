// Animation desk. usage:
//   node engine/render.mjs episodes/<id>                       full render -> out/<id>/shots/*.mp4
//   node engine/render.mjs episodes/<id> --stills 1.2,5,9      quick look  -> out/<id>/stills.jpg (contact sheet)
//   options: --only shotA,shotB   --n 5 (passes per frame)   --fps 30   --workers 1   --size 1080x1920
import {chromium} from 'playwright-core';import esbuild from 'esbuild';import http from 'http';import fs from 'fs';import path from 'path';import {spawn,execFileSync} from 'child_process';
const A=process.argv.slice(2),ep=A[0].replace(/\/$/,''),opt=(k,d)=>{const i=A.indexOf('--'+k);return i<0?d:A[i+1]};
const E=JSON.parse(fs.readFileSync(ep+'/episode.json')),out='out/'+E.id,fps=+opt('fps',30),n=+opt('n',5),sc=+opt('scale',.75),[W,H]=opt('size','1080x1920').split('x').map(Number),stills=opt('stills'),only=opt('only')?.split(','),workers=+opt('workers',1);
fs.mkdirSync(out+'/shots',{recursive:true});
const js=(await esbuild.build({entryPoints:['engine/main.js'],bundle:true,format:'esm',write:false,logLevel:'error',alias:{EPISODE_SCENE:path.resolve(ep,'scene.js'),studio:path.resolve('engine')}})).outputFiles[0].text;
const files={'/':['text/html','<body style="margin:0;background:#000"><canvas id=c></canvas><script type=module src=/app.js></script>'],'/app.js':['text/javascript',js],'/timeline.json':['application/json',fs.readFileSync(out+'/timeline.json')],'/font.ttf':['font/ttf',fs.readFileSync('assets/fonts/Nunito-Black.ttf')]};
const srv=http.createServer((q,s)=>{const f=files[q.url.split('?')[0]];if(!f){s.statusCode=404;return s.end()}s.setHeader('content-type',f[0]);s.end(f[1])});await new Promise(r=>srv.listen(0,r));const port=srv.address().port;
const exe=process.env.CHROME||['/usr/bin/google-chrome','/usr/bin/chromium','/usr/bin/chromium-browser'].find(f=>fs.existsSync(f));
// 3D drivers that work without a graphics card. The fastest one that draws the same picture is used (DRIVER=name forces one).
const DRIVERS={swiftshader:['--use-angle=swiftshader','--enable-unsafe-swiftshader'],mesa:['--use-angle=vulkan'],egl:['--use-gl=angle','--use-angle=gl-egl']};
let driver=process.env.DRIVER||'swiftshader';
async function open(){const b=await chromium.launch({executablePath:exe,args:['--no-sandbox','--ignore-gpu-blocklist',...DRIVERS[driver]]});const p=await b.newPage();p.on('pageerror',e=>console.error('PAGE',e.message));p.on('console',m=>{if(['error','warning'].includes(m.type())&&!/GPU stall|favicon|404/.test(m.text()))console.error('PAGE',m.text().slice(0,400))});p.setDefaultTimeout(0);
  await p.goto(`http://localhost:${port}/?n=${n}&s=${sc}&w=${W}&h=${H}`);await p.waitForFunction('window.ready||window.fail');const f=await p.evaluate('window.fail');if(f){console.error(f);process.exit(1)}return[b,p]}
// Pictures are read back exactly the way the real render does it (grab), then shrunk with ffmpeg and compared.
const thumb=b64=>execFileSync('ffmpeg',['-loglevel','error','-f','mjpeg','-i','-','-vf','scale=54:96:flags=area','-f','rawvideo','-pix_fmt','rgb24','-'],{input:Buffer.from(b64,'base64')});
async function pickDriver(){const limit=(p,ms)=>Promise.race([p,new Promise((_,r)=>setTimeout(()=>r(new Error('too slow')),ms))]);let ref=null,best=null;
  for(const d of Object.keys(DRIVERS)){let b;try{b=await limit(chromium.launch({executablePath:exe,args:['--no-sandbox','--ignore-gpu-blocklist',...DRIVERS[d]]}),60000);const p=await b.newPage();await p.goto(`http://localhost:${port}/?n=${n}&s=${sc}&w=${W}&h=${H}`);await limit(p.waitForFunction('window.ready||window.fail',null,{timeout:170000}),180000);if(await p.evaluate('window.fail'))throw new Error('scene did not load');
      const t=await p.evaluate('meta.shots[0].e*.5'),draw=async x=>{await p.evaluate(`renderAt(${x},${fps})`);return p.evaluate('grab(.95)')};await limit(draw(t+.1),120000);const t0=Date.now();const px=thumb(await limit(draw(t),120000)),ms=Date.now()-t0;
      const name=await p.evaluate(()=>{const g=document.createElement('canvas').getContext('webgl2');return g.getParameter(g.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)});
      let mean=0,dev=0,diff=0;for(const v of px)mean+=v/px.length;for(const v of px)dev+=Math.abs(v-mean)/px.length;if(ref)for(let i=0;i<px.length;i++)diff+=Math.abs(px[i]-ref[i])/px.length;ref??=px;const ok=dev>8&&diff<4;
      console.log(`driver ${d}: ${(ms/1000).toFixed(2)}s a frame, picture ${ok?'ok':'WRONG'} (difference ${diff.toFixed(1)}, detail ${dev.toFixed(0)}) | ${name.slice(0,60)}`);if(ok&&(!best||ms<best.ms*.92))best={d,ms}}catch(e){console.log(`driver ${d}: not usable (${String(e.message).split('\n')[0].slice(0,80)})`)}finally{await b?.close().catch(()=>{})}}
  if(!best)throw new Error('no working 3D driver');console.log('using '+best.d);return best.d}
if(!stills&&!process.env.DRIVER)driver=await pickDriver();
const [b0,p0]=await open(),meta=await p0.evaluate('meta');fs.writeFileSync(out+'/cues.json',JSON.stringify(meta,null,1));
if(stills){const ts=stills==='shots'?meta.shots.flatMap(s=>[.12,.5,.88].map(k=>s.s+(s.e-s.s)*k)):stills.split(',').map(Number);const dir=out+'/stills';fs.rmSync(dir,{recursive:true,force:true});fs.mkdirSync(dir);let i=0;for(const t of ts){const a=Date.now(),id=await p0.evaluate(`renderAt(${t},${fps})`);fs.writeFileSync(`${dir}/${String(i++).padStart(3,'0')}.jpg`,Buffer.from(await p0.evaluate('grab(.92)'),'base64'));console.log(t.toFixed(2),id,((Date.now()-a)/1000).toFixed(2)+'s')}
  const cols=Math.min(+opt('cols',4),ts.length),tw=+opt('tw',480);execFileSync('ffmpeg',['-y','-loglevel','error','-framerate','1','-i',dir+'/%03d.jpg','-vf',`scale=${tw}:-1,tile=${cols}x${Math.ceil(ts.length/cols)}:padding=6`,'-frames:v','1','-q:v','3',out+'/stills.jpg']);await b0.close();srv.close();process.exit()}
// Frame ranges are computed on the global clock so shots join exactly.
const jobs=meta.shots.map((s,i)=>({...s,i,a:Math.ceil(s.s*fps-1e-6),b:Math.ceil(s.e*fps-1e-6)})).filter(s=>!only||only.includes(s.id));
const total=jobs.reduce((x,j)=>x+j.b-j.a,0),t0=Date.now();let done=0;
async function work(b,p){for(let j;j=jobs.shift();){const fn=`${out}/shots/${String(j.i).padStart(2,'0')}-${j.id}`,ff=spawn('ffmpeg',['-y','-loglevel','error','-f','image2pipe','-framerate',String(fps),'-c:v','mjpeg','-i','-','-vf','scale=out_range=tv:out_color_matrix=bt709,format=yuv420p','-c:v','libx264','-preset','veryfast','-crf','13','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-video_track_timescale','30000',fn+'.tmp.mp4'],{stdio:['pipe','inherit','inherit']});
    for(let f=j.a;f<j.b;f++){await p.evaluate(`renderAt(${(f+.5)/fps},${fps})`);const buf=Buffer.from(await p.evaluate('grab(.95)'),'base64');if(!ff.stdin.write(buf))await new Promise(r=>ff.stdin.once('drain',r));done++}
    ff.stdin.end();const code=await new Promise(r=>ff.on('close',r));if(code)throw new Error('ffmpeg '+code);fs.renameSync(fn+'.tmp.mp4',fn+'.mp4');const el=(Date.now()-t0)/1000;console.log(`${j.id}: ${j.b-j.a} frames | ${done}/${total} | ${(el/done).toFixed(2)}s/frame | ${((total-done)*el/done/60).toFixed(1)} min left`)}
  await b.close()}
const ws=[work(b0,p0)];for(let i=1;i<workers;i++)ws.push(open().then(x=>work(...x)));await Promise.all(ws);srv.close();
