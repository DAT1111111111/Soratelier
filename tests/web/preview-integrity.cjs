'use strict';
const {run,assert}=require('./kit.cjs');
run(async p=>{
 const stats=await p.evaluate(()=>{
   const W=593,H=448;
   const check=(condition,message)=>{if(!condition)throw Error(message)};
   const same=(a,b,label)=>{
     const read=c=>new Uint32Array(context(c).getImageData(0,0,c.width,c.height).data.buffer);
     const src=read(a),dst=read(b);check(src.length===dst.length,label+' dimensions');
     for(let i=0;i<src.length;i++)if(src[i]!==dst[i])throw Error(label+' differs at '+i%a.width+', '+(i/a.width|0)+' actual '+src[i].toString(16)+' reference '+dst[i].toString(16))
   };
   let comparisons=0;
   const M=Marquee,F=FreeTransform;
   for(const kind of ['hole','rect','all','sparse','visible','clipped']){
     const c=canvas(W,H),g=context(c),sheet=layer('Paper',canvas(W,H));
     context(sheet.canvas).fillStyle='#e9dbbb';context(sheet.canvas).fillRect(0,0,W,H);
     const im=g.createImageData(W,H);
     for(let y=0,k=0;y<H;y++)for(let x=0;x<W;x++,k+=4){
       im.data[k]=(x*7+2*y)%256;im.data[k+1]=(x*11+y*13)%256;im.data[k+2]=(x*23+y*3)%256;im.data[k+3]=(x*3+y*3)%240+16
     }
     g.putImageData(im,0,0);
     if(kind==='sparse'){
       g.clearRect(0,0,W,94);g.clearRect(0,182,W,H-182);
       g.clearRect(0,0,103,H);g.clearRect(231,0,W-231,H)
     }
     const stack=[sheet,layer('Art',c)],active=kind==='visible'?2:1;
     if(kind==='visible')stack.push(layer('Empty',canvas(W,H)));
     if(kind==='clipped'){
       const top=layer('Glaze',canvas(W,H));top.clip=true;top.opacity=.55;
       context(top.canvas).fillStyle='#8897dd';context(top.canvas).fillRect(100,67,400,320);stack.push(top)
     }
     useProject({width:W,height:H,layers:stack,active,background:null,name:'Alignment'},false);
     const rect={x:46,y:51,w:125,h:84},hole=M.combine(rect,{x:79,y:75,w:51,h:30},'subtract');
     selectRect(kind==='rect'?rect:kind==='sparse'||kind==='all'?null:hole);
     const pristine=copyCanvas(surface);
     Workshop.start('transform');const s=Workshop.current;check(s,kind+' init');
     const ref=copyCanvas(s.source),src=M.extract(s.source,s.target),clean=copyCanvas(s.source);
     M.erase(clean,s.target);
     const base=F.corners(s.target),target=copyCanvas(s.source);
     function compare(q,label){
       const t=context(target);t.clearRect(0,0,W,H);
       if(!q)t.drawImage(ref,0,0);
       else{t.drawImage(clean,0,0);F.project(t,src,q,false,false)}
       const proj=s.merged?{...P,layers:[layer('Visible',target)]}:{...P,layers:P.layers.map((l,i)=>i===active?{...l,canvas:target}:l)};
       same(s.preview,target,kind+' preview '+label);
       same(surface,compositeProject(proj),kind+' composite '+label);
       same(s.source,ref,kind+' source '+label);comparisons+=3
     }
     compare(null,'initial');
     for(const [dx,dy] of [[9,13],[17,37],[283,185],[-122,204],[589,132],[820,35],[12,-785],[-13,-21],[5,3],[0,0]]){
       s.controller.reset();
       const g=s.controller.begin('move',{}, {x:0,y:0});
       s.controller.drag(g,{x:dx,y:dy},{});s.controller.end(g,false);
       compare(dx||dy?base.map(v=>({x:v.x+dx,y:v.y+dy})):null,'translate '+[dx,dy])
     }
     let q=base.map(v=>({...v}));
     for(const [i,x,y] of [[1,-9,11],[3,8,-9],[2,50,22],[0,-10,-3]]){
       const g=s.controller.begin('corner'+i,{ctrlKey:true},{x:0,y:0});
       s.controller.drag(g,{x,y},{});s.controller.end(g,false);
       q[i].x+=x;q[i].y+=y;compare(q,'distort '+i)
     }
     s.controller.reset();compare(null,'reset');
     Workshop.cancel();same(surface,pristine,kind+' canceled');comparisons++;
     clearTimeout(saveTimer)
   }
   return comparisons
 });
 assert.equal(stats,294);
 console.log(stats,'pixel comparisons including holes, clipped layers, off-canvas motion and consecutive distortions')
});
