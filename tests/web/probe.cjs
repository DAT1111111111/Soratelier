const {chromium}=require('playwright-core');
const path=require('node:path'),fs=require('node:fs');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
 const pg=await browser.newPage({viewport:{width:880,height:610}});
 pg.on('pageerror',e=>console.error('pageerror',e.message));
 await pg.setContent('<!doctype html><body style="margin:0"><canvas width=880 height=610></canvas></body>');
 await pg.addScriptTag({path:path.resolve(__dirname,'../studio/engine.js')});
 const measurements=await pg.evaluate(()=>{
  const can=document.createElement('canvas');can.width=768;can.height=96;
  const ctx=can.getContext('2d',{willReadFrequently:true}),plate=document.querySelector('canvas').getContext('2d');
  const engine=new InkEngine(can.width,can.height);
  const p=(x,y,t=10,pressure=1,pen=false)=>({x,y,t,p:pressure,pen});
  const settings={tool:'brush',size:32,opacity:1,color:'#273968',pressure:true,preset:'pen',hardness:1,smoothing:0};
  const clear=()=>ctx.clearRect(0,0,768,96),read=(x,y)=>Array.from(ctx.getImageData(x,y,1,1).data);
  const alpha=(x,y)=>read(x,y)[3];
  const draw=(points,s)=>{engine.begin(ctx,{...settings,...s},points[0]);for(const q of points.slice(1))engine.move(q);return engine.end()};
  const assert=(c,msg)=>{if(!c)throw Error(msg)};
  const rgba=()=>ctx.getImageData(0,0,768,96).data;
  const dim=(x)=>Array.from({length:96},(_,y)=>alpha(x,y)).filter(v=>v>100).length;
  const probes={};
  plate.fillStyle='#faf9f5';plate.fillRect(0,0,880,610);
  let idx=0;
  for(const [preset,opacity,hardness] of [['pen',1,1],['ink',1,1],['pencil',1,.72],['marker',.5,.88],['airbrush',1,.15]]){
    clear();const stroke={preset,opacity,hardness,size:35,smoothing:.1};
    draw(Array.from({length:250},(_,i)=>p(22+i*1.55,48+26*Math.cos(i/23),10+i*4)),stroke);
    draw(Array.from({length:160},(_,i)=>p(455+i*1.44,48+16*Math.sin(i/18),10+i*6,.1+.9*(i/160),true)),stroke);
    draw([p(731,48)],stroke);
    plate.fillStyle='#424759';plate.font='16px Segoe UI';plate.fillText(preset,15,70+117*idx);
    plate.drawImage(can,88,18+117*idx);
    const data=rgba();
    let sum=0,values=new Set();
    for(let i=3;i<data.length;i+=4){sum+=data[i];values.add(data[i])}
    probes[preset]={sum,levels:values.size,dot:alpha(731,48)};
    assert(probes[preset].dot>40,'weak tap '+preset);idx++;
  }
  for(const preset of ['pen','marker','ink','pencil']){
    clear();draw([p(10,48),p(741,48,40),p(10,48,60),p(741,48,80)],{preset,opacity:.5});
    let max=0,data=rgba();
    for(let i=3;i<data.length;i+=4)max=Math.max(max,data[i]);
    assert(max>=127&&max<=128,'saturation '+preset+' '+max);
    probes[preset].max=max;
  }
  clear();draw([p(40,48),p(740,48,30)],{smoothing:1,size:8});
  assert(alpha(740,48)===255,'lag on end');
  for(let x=40;x<741;x++)assert(alpha(x,48)===255,'interpolation gap');
  clear();draw([p(30,48,0,.08,true),p(700,48,20,1,true)],{size:52});
  probes.pen.pressureWidths=[dim(50),dim(670)];assert(dim(50)<dim(670)*.3,'pressure');
  clear();draw([p(30,48,0,.08,true),p(700,48,20,1,true)],{size:52,pressure:false});
  assert(dim(50)===dim(670),'pressure off');
  clear();draw([p(120,48,0,.02,true),p(121,48,10,1,true)],{size:46});
  assert(alpha(101,48)===255&&alpha(142,48)===255,'round pressure jump');
  clear();draw([p(30,48,0,.08,true),p(700,48,20,1,true)],{size:52,pressure:false});
  const original=rgba();
  engine.begin(ctx,{...settings,tool:'eraser'},p(430,48));engine.move(p(500,48));
  assert(alpha(470,48)===0,'erase');assert(engine.cancel(),'cancel');
  assert(rgba().every((v,i)=>original[i]===v),'cancel mismatch');
  assert(!engine.begin(ctx,{...settings,tool:'eraser',alphaLock:true},p(80,48)),'locked eraser');
  ctx.fillStyle='#ff000077';ctx.fillRect(30,7,90,22);
  const prev=rgba();draw([p(76,1),p(79,92)],{alphaLock:true,color:'#33bbcc',size:26});
  const after=rgba();assert(prev.every((v,i)=>i%4!==3||after[i]===v),'alpha lock');
  assert(read(76,48)[0]===51,'color on lock');
  clear();draw([p(50,48),p(705,48)],{preset:'airbrush',hardness:.15});
  const smoothAir=rgba();clear();
  draw(Array.from({length:656},(_,i)=>p(50+i,48)),{preset:'airbrush',hardness:.15});
  assert(rgba().every((v,i)=>smoothAir[i]===v),'airbrush sample-rate dependency');
  return probes;
 });
 console.log(JSON.stringify(measurements));await pg.screenshot({path:path.resolve(__dirname,'plate.png')});
 const times=await pg.evaluate(()=>{
  const can=document.createElement('canvas');can.width=can.height=2000;
  const ctx=can.getContext('2d');
  const engine=new InkEngine(2000,2000);
  let out={};
  for(const [preset,size] of [['pen',25],['pen',200],['pencil',90],['marker',128],['airbrush',128],['pen',450]]){
   const start=performance.now(),n=320;
   const p=(i)=>({x:230+i*4.25,y:830+290*Math.sin(i/28),p:1,pen:false,t:10+8*i});
   engine.begin(ctx,{preset,size,opacity:.73,color:'#ee9955',smoothing:.32},p(0));const t0=performance.now();
   for(let i=1;i<n;i++)engine.move(p(i));engine.end();
   ctx.getImageData(770,1020,1,1);
   out[preset+size]=[Math.round((t0-start)*100)/100,Math.round((performance.now()-t0)/n*1000)/1000];
  }
  return out;
 });
 console.log('begin, move ms',JSON.stringify(times));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
