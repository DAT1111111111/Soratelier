const {run,blank,assert,go,file}=require('./art-kit.cjs');
run(async p=>{
 if(process.argv[2]==='before')await go(p,file('vector-baseline.html'));
 await blank(p,1152,864);
 const result=await p.evaluate(()=>{
   const G=Geometry,T=ArtTools;
   const items=Array.from({length:520},(_,i)=>{
     const w=14+i%17,x=25+(i%20)*55,y=28+Math.floor(i/20)*32;
     const ns=Array.from({length:8},(_,j)=>G.node(x+w*j/5,y+10*Math.sin(j*.87+i),.4+.5*Math.cos(j*.65)**2));
     return {...T.path(ns.map((n,j)=>G.smooth(ns,j,false)),false),width:2+i%5,stroke:'#004684'}
   });
   T.create('Pressure',{kind:'vector',items},'vector',0);T.mode('pencil');const g={id:45,type:'vector',pen:true,start:{x:70,y:31,p:.7,pen:true}};
   T.down(g,g.start,{});const ctx=context(surface),redraw=[],pick=[];
   for(let n=0;n<16;n++){
     T.move(g,{x:80+30*n,y:145+29*n,p:.67,pen:true},{});const start=performance.now();
     flushPaint();ctx.getImageData(n,0,1,1);redraw.push(performance.now()-start)
   }
   const next=g.next,actual=IPV.crc(ctx.getImageData(0,0,P.width,P.height).data),expected=ArtData.render(next);
   const preview=ArtTools.project(P).layers[P.active].canvas;
   const bytes=c=>context(c).getImageData(0,0,c.width,c.height).data;
   const exact=IPV.crc(bytes(preview))===IPV.crc(bytes(expected));
   stopGesture(true);clearTimeout(saveTimer);
   for(let n=0;n<100;n++){const start=performance.now();ArtData.pick(A().drawing,{x:84+(n*29)%932,y:83+(n*71)%670},2);pick.push(performance.now()-start)}
   const mid=a=>+a.slice(2).sort((a,b)=>a-b)[Math.floor((a.length-2)/2)].toFixed(3);
   return {size:[P.width,P.height],paths:items.length,previewMs:mid(redraw),pickMs:mid(pick),totalPickMs:+pick.reduce((a,b)=>a+b,0).toFixed(2),exact,actual}
 });console.log(JSON.stringify(result));assert.ok(result.exact)
});
