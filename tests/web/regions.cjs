'use strict';
const {run,assert}=require('./kit.cjs');
run(async p=>{
 const report=await p.evaluate(async()=>{
   let seed=313931;
   Math.random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const stats={composites:0,frames:0,layers:0,undos:0,cancels:0,strokes:0,snapshots:0};
   const check=(ok,n)=>{if(!ok)throw Error(n)};
   const rgba=c=>context(c).getImageData(0,0,c.width,c.height).data;
   const pixels=c=>new Uint32Array(rgba(c).buffer);
   function equal(a,b,name,w){
    check(a.length===b.length,name+' length mismatch');
    for(let i=0;i<a.length;i++)if(a[i]!==b[i]){
     let count=0;for(let j=i;j<a.length;j++)count+=a[j]!==b[j];
     throw Error(name+' at '+i%w+','+Math.floor(i/w)+' different '+count+' actual '+a[i].toString(16)+' expected '+b[i].toString(16))
    }
   }
   let comparison,reference;
   function setup(w,h,clipping){
     const layers=[];
     for(let i=0;i<4;i++){
       const c=canvas(w,h),g=context(c),l=layer('Testing '+(i+1),c);
       g.save();const gradient=g.createLinearGradient(0,h,w,0);
       gradient.addColorStop(0,['#657ba133','#ff99fd96','#04ac8c47','#ae23c213'][i]);
       gradient.addColorStop(1,['#884601ae','#74dbac24','#02b7f7ef','#fe8a8743'][i]);
       g.fillStyle=gradient;g.fillRect(i*8,i*4,w*.95,h*.96);g.restore();
       l.opacity=[.75,.92,.8,1][i];
       if(i===2&&clipping){l.blend='multiply';l.clip=true}
       if(i===3&&clipping)l.clip=true;
       layers.push(l)
     }
     useProject({width:w,height:h,layers,active:1,background:clipping?null:'#ffffff',name:'Tests'},false);
     comparison=canvas(w,h);reference=new Reel.Track(w,h);clearTimeout(saveTimer)
   }
   const native=stage.setPointerCapture;stage.setPointerCapture=()=>{};
   function verify(label,hasReplay=true){
     flushPaint();const f=P.film;
     equal(pixels(surface),pixels(compositeProject(P,comparison)),label+' changed area',P.width);stats.composites++;
     if(hasReplay&&f.recording){
       equal(f.prev,reference.drawImage(comparison),label+' recording',f.w);stats.frames++;
       if(!f.pending)equal(new Uint32Array(f.reader().seek(f.frames.length-1).data.buffer),f.prev,label+' replay',f.w)
     }
     clearTimeout(saveTimer)
   }
   function stroke(i,key,kind='brush',mode='off',cancel=false,options={}){
     const w=P.width,h=P.height;
     preset=key;setTool(kind);brush().size=options.size??(8+i*7%62);setColor(['#b5258a','#2969ee','#80f164'][i%3]);
     P.ruler=Rulers.normal({mode,count:5});drawRuler();
     const x0=options.x??(i%7===1?w*.025:w*(.27+(i%4)*.083)),y0=options.y??(h*(.21+(i%5)*.13));
     const event=(j,dx=0,dy=0)=>{
       const target=surface,box=stage.getBoundingClientRect();
       const x=x0+6.1*j+Math.sin(j*.41)*19+dx,y=y0+Math.sin(j*.35)*30+dy;
       return {target,button:0,preventDefault(){},pointerType:'pen',pointerId:100+i,pressure:.55+.4*Math.sin(j*.25+i*.1),
          clientX:box.left+offsetX+x*zoom,clientY:box.top+offsetY+y*zoom,timeStamp:1000+i*1024+j*8}
     };
     const label=[w,h,i,key,kind,mode,cancel?'cancel':'commit'].join(' ');
     const before=pixels(A().canvas),N=P.film.frames.length,prev=P.film.prev.slice(),count=undoList.length;
     startPointer(event(0));
     check(!!gesture,label+' did not start');
     for(let j=1;j<=14;j++){
       const capture=j===3||j===9,ev=event(j);
       if(j%4===2)ev.getCoalescedEvents=()=>[event(j-.6),event(j-.3),event(j)];
       if(P.film.pending){P.film.pending.t=capture?-1000:performance.now()+500;P.film.pending.moved=0}
       updatePointer(ev);
       if(capture&&options.mid)verify(label+' midway '+j)
     }
     stopGesture(cancel,event(15));stats.strokes++;verify(label);
     if(cancel){
       equal(pixels(A().canvas),before,label+' layer restore',w);check(undoList.length===count&&P.film.frames.length===N,label+' cancelled length');
       equal(P.film.prev,prev,label+' recording restore',P.film.w);stats.cancels++;return
     }
     if(options.undo&&undoList.length>count){
       const after=pixels(A().canvas);
       travel(true);verify(label+' undo');equal(pixels(A().canvas),before,label+' undo layer',w);
       travel(false);verify(label+' redo');equal(pixels(A().canvas),after,label+' redo layer',w);stats.undos++
     }
   }
   function freeze(){
     return {layers:P.layers.map(l=>pixels(l.canvas)),n:P.film.frames.length,prev:P.film.prev.slice(),active:P.active}
   }
   async function confirm(blob,expected,name){
     const reopened=await StudioFiles.decode(await blob);
     check(!reopened.warnings&&reopened.layers.length===expected.layers.length&&reopened.active===expected.active,name+' manifest');
     for(let i=0;i<expected.layers.length;i++){
       equal(pixels(reopened.layers[i].canvas),expected.layers[i],name+' saved layer '+i,reopened.width);stats.layers++
     }
     check(reopened.film?.frames.length===expected.n,name+' frame count');equal(reopened.film.prev,expected.prev,name+' saved replay',reopened.film.w);
     stats.snapshots++;clearTimeout(saveTimer);return reopened
   }

   setup(711,503,true);verify('base');
   const keys=Object.keys(presets),modes=['off','vertical','horizontal','mirror','cross','radial','kaleido'];
   for(let i=0;i<keys.length;i++){
     P.active=i%3+1;A().alphaLock=i%4===1;
     selectRect(i%3===0?{x:112,y:91,w:332,h:257}:null);
     stroke(i,keys[i],'brush',modes[i%modes.length],false,{mid:true,undo:i%4===1});
     if(i%6===3)stroke(i+78,keys[i],'brush',modes[(i+3)%7],true,{mid:true});
     A().alphaLock=false
   }
   selectRect(null);P.active=1;
   stroke(30,'pen','eraser','cross',false,{mid:true,undo:true});
   for(let i=0;i<6;i++){
     selectRect(i%3===0?{x:220,y:105,w:251,h:250}:null);
     A().alphaLock=i%3===1;
     stroke(i+34,'pen',i%2?'smudge':'blur',modes[(i+2)%7],i>=4,{mid:true,undo:true,size:64});
     A().alphaLock=false
   }
   selectRect(null);
   const snap1=freeze(),a=StudioFiles.encode(P,true);
   stroke(49,'ink','brush','vertical');
   const snap2=freeze(),b=StudioFiles.encode(P,true);
   stroke(50,'gouache','brush','radial');
   const snap3=freeze(),c=StudioFiles.encode(P,true);
   await confirm(a,snap1,'before concurrent edit');await confirm(b,snap2,'concurrent edit');await confirm(c,snap3,'latest');
   travel(true);verify('undo after saving');await confirm(StudioFiles.encode(P,true),freeze(),'cached undo');
   travel(false);verify('redo after saving');await confirm(StudioFiles.encode(P,true),freeze(),'cached redo');
   const ref=await StudioFiles.encode(P,false),cached=await StudioFiles.encode(P,true);
   await confirm(ref,freeze(),'uncached');
   stats.byteIdentical=IPV.crc(new Uint8Array(await ref.arrayBuffer()))===IPV.crc(new Uint8Array(await cached.arrayBuffer()));
   const project=await confirm(cached,freeze(),'cached');
   useProject(project,false);
   stroke(54,'liner','brush','kaleido',true,{mid:true});
   stroke(55,'pen','brush','vertical',false,{mid:true,undo:true});
   const sizes=[[67,41],[829,597],[1655,907],[2831,1707],[2111,129]];
   for(const [w,h] of sizes){
     setup(w,h,false);verify('new '+w);
     stroke(3,'pen','brush','vertical',false,{mid:true,undo:true,x:w*.3,y:h*.3,size:11});
     stroke(5,'gouache','brush','off',true,{mid:true,x:1,y:h*.83,size:43});
     stroke(7,'pencil','brush','off',false,{mid:true,x:w-18,y:h-21,size:30});
     stroke(8,'pen','smudge','radial',false,{mid:true,x:w*.48,y:h*.4,size:29});
     stroke(12,'pen','blur','off',false,{mid:true,x:w*.37,y:h*.35,size:31})
   }
   stage.setPointerCapture=native;return {...stats,brushes:keys.length}
 });
 console.log(report);assert(report.brushes>=22&&report.snapshots>=7&&report.undos>=10&&report.cancels>=10)
});
