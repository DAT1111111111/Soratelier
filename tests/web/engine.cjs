const {chromium}=require('playwright-core'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const here=file=>path.join(__dirname,file),src=n=>path.join(__dirname,'../studio/'+n+'.js');
(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
 const p=await b.newPage({viewport:{width:1070,height:990}});p.on('pageerror',e=>console.error('error',e.message));
 await p.setContent('<style>body{margin:0}</style><canvas width=1070 height=990></canvas>');
 await p.addScriptTag({content:'function clamp(x,a=0,b=1){return Math.max(a,Math.min(x,b))}'});
 for(const f of ['symmetry','tips','engine','mix'])await p.addScriptTag({path:src(f)});
 const stats=await p.evaluate(()=>{
   const create=(w=432,h=260)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c.getContext('2d',{willReadFrequently:true})};
   const plate=document.querySelector('canvas').getContext('2d');plate.fillStyle='#f8f9fc';plate.fillRect(0,0,1070,990);
   const check=(ok,msg)=>{if(!ok)throw Error(msg)};
   function run(key,ctx,stroke,cfg={}){
     const wet=['smudge','blur'].includes(key),mode=wet?WetEngine:InkEngine;
     const n=new mode(ctx.canvas.width,ctx.canvas.height);
     const settings={tool:wet?key:'brush',color:'#343269',preset:key,pressure:true,seed:1897,...(wet?{size:69,opacity:.8,smoothing:.1,hardness:.5}:TipLab.defaults(key)),...cfg};
     stroke.forEach(([x,y,p],i)=>{const pt={x,y,t:i*9,pen:!!p,p:p??1};if(!i)n.begin(ctx,settings,pt);else n.move(pt)});
     n.end();return n
   }
   const sizes=[],keys=Object.keys(TipLab.defs);
   for(const [j,key] of keys.entries()){
     const g=create(350,86),x=15+535*(j%2),y=90*Math.floor(j/2);
     const stroke=Array.from({length:90},(_,i)=>[27+i*3.25,44+Math.sin(i/23)*15,.7+.3*Math.sin(i/21)]);
     const size=Math.max(key==='liner'?4:12,Math.min(53,TipLab.defs[key][1]*.85));
     const e=run(key,g,stroke,{size});
     const count=new Uint32Array(g.getImageData(0,0,350,86).data.buffer).filter(v=>v).length;
     check(count>45&&e.bounds&&e.touched.size,key+' empty');sizes.push([key,count]);
     plate.font='600 15px Segoe UI';plate.fillStyle='#342e43';plate.fillText(TipLab.defs[key][0],x,y+45);plate.drawImage(g.canvas,x+144,y);
     const mg=create();const a=Rulers.transforms({mode:'vertical'},432,260);
     run(key,mg,[[50,77],[101,75],[141,128],[101,174]],{arms:a,size:31});
     const alpha=mg.getImageData(0,0,432,260).data;
     let mismatch=0,diff=0;for(let y=0;y<260;y++)for(let x=0;x<216;x++){
      const d=Math.abs(alpha[(y*432+x)*4+3]-alpha[(y*432+431-x)*4+3]);if(d>1)mismatch++;diff+=d
     }
     if(mismatch)console.log('mirror',key,mismatch,diff);
     check(mismatch<=15,key+' reflection differences '+mismatch+' total '+diff)
   }
   const wet={};
   for(const key of ['smudge','blur']){
      const g=create();g.fillStyle='red';g.fillRect(0,0,216,260);g.fillStyle='blue';g.fillRect(216,0,216,260);
      const start=performance.now();const e=run(key,g,key==='blur'?[[216,130]]:[[174,130],[213,130],[256,130],[284,130]]);
      const ms=performance.now()-start;
      const at=(x,y)=>[...g.getImageData(x,y,1,1).data];
      const v=at(key==='blur'?216:245,130);
      check(v[0]>30&&v[3]===255,key+' failed '+v);
      if(key==='blur')check(v[2]>30,'blur failed to mix');
      wet[key]={ms:ms.toFixed(1),edge:at(216,130),carried:at(245,130)};
      const h=create();h.fillStyle='#44aa88';h.globalAlpha=.5;h.fillRect(0,0,120,260);h.globalAlpha=1;h.fillStyle='blue';h.fillRect(120,0,60,260);
      const data=()=>h.getImageData(0,0,432,260).data;
      const before=data();run(key,h,[[70,130],[148,130],[190,130]],{alphaLock:true,selection:{x:112,y:101,w:70,h:30}});const after=data();
      let changed=false;
      for(let i=0;i<before.length;i+=4){const x=i/4%432,y=Math.floor(i/4/432);
        check(before[i+3]===after[i+3],'alpha lock failed');
        if(x<112||x>=182||y<101||y>=131)check(before[i]===after[i]&&before[i+1]===after[i+1]&&before[i+2]===after[i+2],'mask leak');
        if(before[i]!==after[i])changed=true
      }check(changed,'wet no edit inside mask');
      const active=new WetEngine(432,260);active.begin(h,{tool:key,size:50,opacity:.84,hardness:.6,smoothing:.3}, {x:99,y:89,t:0,p:1});active.move({x:171,y:94,t:7,p:1});active.cancel();
      const dataCache=data();check(after.every((x,i)=>x===dataCache[i]),'cancel failed');
      
   }
   return {tips:sizes.length,smallest:Math.min(...sizes.map(x=>x[1])),wet}
 });
 console.log(stats);await p.screenshot({path:here('brush-plate.png')})
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
