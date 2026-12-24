/* A drawing is immutable between commits. Its ordinary canvas is the cache
   used by layer blending, masks, the replay recorder, and raster exports. */
const ArtData=(()=>{
 const G=Geometry,MAX=32*1024*1024;
 const typeNames={vector:'Vector',text:'Text',panels:'Panels'};
 const typeIcons={vector:'vector',text:'text',panels:'panels'};
 const colour=v=>typeof v==='string'&&/^#[a-f0-9]{6}$/i.test(v);
 const num=(n,a=-1e7,b=1e7)=>Number.isFinite(n)&&n>=a&&n<=b;
 const coords=p=>p&&num(p.x)&&num(p.y);
 const assert=(ok,s='Unreadable editable layer data.')=>{if(!ok)throw Error(s)};
 function validate(d){
   assert(d&&Object.hasOwn(typeNames,d.kind)&&Array.isArray(d.items));
   assert(d.items.length<=4096,'Use a new layer for more than 4,096 objects.');
   if(d.kind==='text')assert(d.items.length===1);
   if(d.kind==='panels')assert(d.items.length<=256&&num(d.gutter,0,8192)&&num(d.width,0,1000)&&colour(d.stroke)&&(d.paper===null||colour(d.paper)));
   let count=0;
   for(const o of d.items){
     assert(o&&Array.isArray(o.matrix)&&o.matrix.length===6&&o.matrix.every(n=>num(n))&&Math.abs(G.det(o.matrix))>1e-9&&num(o.opacity,0,1));
     if(d.kind==='text'){
       assert(o.type==='text'&&typeof o.text==='string'&&o.text.trim()&&o.text.length<=4096);
       assert(typeof o.face==='string'&&/^[\p{L}\p{N}\p{M} ._()-]{1,80}$/u.test(o.face));
       assert(['bold','italic','underline'].every(k=>typeof o[k]==='boolean')&&['left','center','right'].includes(o.align));
       assert(num(o.size,4,1600)&&num(o.leading,.5,5)&&num(o.tracking,-50,500)&&num(o.wrap,0,32768)&&num(o.outline,0,180));
       assert(['none','speech','caption','oval'].includes(o.balloon)&&num(o.edge,0,180)&&num(o.pad,0,1000)&&num(o.tailX,-100,100)&&num(o.tailY,-100,100));
       assert([o.stroke,o.fill,o.edgeColor,o.paper].every(colour))
     }else if(d.kind==='panels'){
       assert(o.type==='panel'&&Array.isArray(o.points)&&o.points.length>=3&&o.points.length<=128&&o.points.every(coords)&&Comics.valid(o.points),'Frame corners must form a convex polygon.')
     }else{
       assert(o.type==='path'&&Array.isArray(o.nodes)&&o.nodes.length&&o.nodes.length<=16384,'This stroke has too many points. Start another path.');
       assert(typeof o.closed==='boolean'&&colour(o.stroke)&&(o.fill===null||colour(o.fill))&&num(o.width,0,1500));
       assert(['round','square','butt'].includes(o.cap)&&['round','miter','bevel'].includes(o.join));
       for(const p of o.nodes)assert(coords(p)&&num(p.p,.01,4)&&['ix','iy','ox','oy'].every(k=>p[k]===undefined||num(p[k])));
       count+=o.nodes.length
     }
   }
   assert(count<=120000,'Start a new vector layer to add more points.');
   return d
 }
 function paintObject(g,o){
   g.save();g.transform(...o.matrix);g.globalAlpha=o.opacity;
   if(o.type==='text')Lettering.draw(g,o);else G.drawPath(g,o);
   g.restore()
 }
 function update(c,before,after){
   const n=before?.items?.length;
   if(before?.kind==='vector'&&after.kind==='vector'&&after.items.length===n+1&&before.items.every((o,i)=>o===after.items[i])){
     const g=context(c);g.save();g.resetTransform();g.globalCompositeOperation='source-over';
     paintObject(g,after.items[n]);g.restore();
     return
   }
   render(after,c.width,c.height,c)
 }
 function render(d,w=P.width,h=P.height,c=null,base=null){
   const target=c||canvas(w,h),g=context(target);
   g.save();g.resetTransform();g.globalAlpha=1;g.globalCompositeOperation='source-over';g.clearRect(0,0,w,h);if(base)g.drawImage(base,0,0);
   if(d.kind==='panels')Comics.draw(g,d,w,h);
   else for(const o of d.items)paintObject(g,o);
   g.restore();return target
 }
 function apply(d,m,index=-1){
   const items=d.items.map((o,i)=>{
     if(index instanceof Set?!index.has(i):index!==-1&&i!==index)return o;
     const matrix=G.mul(m,o.matrix);
     if(o.type==='panel')return {...o,matrix:G.identity(),points:o.points.map(p=>G.point(matrix,p))};
     return {...o,matrix}
   });
   return {...d,items}
 }
 function resize(d,sx,sy){
   const n=apply(d,G.scale(sx,sy)),f=Math.sqrt(sx*sy);
   if(n.kind==='panels'){n.width=Math.min(1000,n.width*f);n.gutter=Math.min(8192,n.gutter*f)}
   return validate(n)
 }
 function localBox(o,withTail=false){
   if(o.type==='text')return Lettering.bounds(o,withTail);
   if(o.type==='panel')return G.box(o.points);
   const b=G.box(G.flatten(o),Math.max(.5,o.width/2));return b
 }
 function worldBox(o,withTail=false){
   if(o.type==='panel')return G.box(o.points.map(p=>G.point(o.matrix,p)));
   if(o.type==='path'){
     const m=o.matrix;
     const b=G.box(G.flatten(o).map(p=>G.point(m,p)),Math.max(.5,o.width*Math.max(Math.hypot(m[0],m[1]),Math.hypot(m[2],m[3]))/2));
     return b
   }
   return G.box(G.corners(localBox(o,withTail)).map(p=>G.point(o.matrix,p)))
 }
 function frame(d,index){
   const item=d.items[index];
   if(item)return worldBox(item);
   const pts=[];d.items.forEach((o,i)=>{
     if(!(index instanceof Set)||index.has(i))pts.push(...G.corners(worldBox(o,true)))
   });
   return G.box(pts)
 }
 const g=document.createElement('canvas').getContext('2d');
 function hit(o,pt,pad){
   const p=G.inverse(o.matrix,pt);
   if(o.type==='text')return G.contained(localBox(o),p,pad/Math.sqrt(Math.abs(G.det(o.matrix))));
   if(o.type==='panel')return Comics.inside(o.points,p);
   const m=o.matrix,margin=pad/Math.max(.0001,Math.sqrt(Math.abs(G.det(m))));
   if(!G.contained(G.controlBox(o),p,margin))return false;
   if(o.nodes.length===1)return G.distance(p,o.nodes[0])<=margin+o.nodes[0].p*o.width/2;
   const d=G.path(o);
   if(o.fill&&g.isPointInPath(d,p.x,p.y,'evenodd'))return true;
   if(o.width&&o.nodes.some(n=>n.p!==1)){
     const ink=G.pressurePath(o);
     if(g.isPointInPath(ink,p.x,p.y))return true;
     if(!margin)return false;
     g.lineWidth=margin*2;g.lineJoin='round';g.lineCap='round';
     return g.isPointInStroke(ink,p.x,p.y)
   }
   g.lineWidth=Math.max(.2,o.width+margin*2);g.lineJoin=o.join;g.lineCap=o.cap;
   return g.isPointInStroke(d,p.x,p.y)
 }
 function pick(d,p,pad){
   for(let i=d.items.length-1;i>=0;i--)if(hit(d.items[i],p,pad))return i;
   return -1
 }
 function pack(d){const data=IPV.bytes(JSON.stringify(validate(d)));assert(data.byteLength<=MAX,'This editable layer exceeds 32 MiB.');return data}
 function unpack(data){return validate(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(data)))}
 function cost(d){let c=0;for(const o of d.items)c+=o.type==='path'?480+o.nodes.length*132:o.type==='panel'?224+o.points.length*48:900+o.text.length*2;return c}
 return {typeNames,typeIcons,validate,render,update,apply,resize,frame,worldBox,localBox,hit,pick,pack,unpack,cost,MAX}
})();
