/* Frames are convex polygons. A cut clips one frame against two offset
   half-planes, leaving the chosen gutter between the two ink edges. */
const Comics=(()=>{
 const G=Geometry;
 const panel=points=>({type:'panel',matrix:G.identity(),opacity:1,points});
 const polygon=o=>o.points.map(p=>G.point(o.matrix,p));
 const cross=(a,b,p)=>(b.x-a.x)*(p.y-a.y)-(b.y-a.y)*(p.x-a.x);
 function valid(pts){
   if(pts.length<3||pts.length>128)return false;
   let sign=0,area=0;
   for(let j=0;j<pts.length;j++){
     const a=pts[j],b=pts[(j+1)%pts.length],c=pts[(j+2)%pts.length];
     if(G.distance(a,b)<.025)return false;
     const d=cross(a,b,c);
     if(Math.abs(d)>.0001){if(sign&&sign*d<0)return false;sign=Math.sign(d)}
     area+=a.x*b.y-b.x*a.y
   }
   if(Math.abs(area)<.5||!sign)return false;
   return pts.every((a,i)=>pts.every(p=>cross(a,pts[(i+1)%pts.length],p)*sign>=-.001))
 }
 function inside(pts,p){
   let sign=0;
   for(let i=0;i<pts.length;i++){
     const v=cross(pts[i],pts[(i+1)%pts.length],p);
     if(Math.abs(v)<.0001)continue;
     if(sign&&v*sign<0)return false;sign=Math.sign(v)
   }
   return true
 }
 function trace(pts){
   const path=new Path2D();path.moveTo(pts[0].x,pts[0].y);
   for(const p of pts.slice(1))path.lineTo(p.x,p.y);path.closePath();return path
 }
 function draw(g,d,w,h){
   const paths=d.items.map(o=>trace(polygon(o)));
   if(d.paper&&paths.length){
     g.fillStyle=d.paper;g.fillRect(0,0,w,h);
     g.globalCompositeOperation='destination-out';g.fillStyle='#000';
     for(const p of paths)g.fill(p);
     g.globalCompositeOperation='source-over'
   }
   if(d.width){
     g.strokeStyle=d.stroke;g.lineJoin='miter';g.miterLimit=4;g.lineWidth=d.width;
     for(const p of paths)g.stroke(p)
   }
 }
 function clip(points,a,normal,offset){
   const value=p=>(p.x-a.x)*normal.x+(p.y-a.y)*normal.y-offset,out=[];
   const add=p=>{if(!out.length||G.distance(p,out.at(-1))>.025)out.push(p)};
   for(let i=0;i<points.length;i++){
     const p=points[i],q=points[(i+1)%points.length],u=value(p),v=value(q);
     if(u>=0)add(p);
     if((u<0)!==(v<0))add(G.mid(p,q,u/(u-v)))
   }
   if(out.length>1&&G.distance(out[0],out.at(-1))<.025)out.pop();
   return out
 }
 function bisect(o,a,b,gap){
   const len=G.distance(a,b);if(len<.01)return null;
   const x=(a.y-b.y)/len,y=(b.x-a.x)/len,pts=polygon(o);
   const parts=[clip(pts,a,{x,y},gap/2),clip(pts,a,{x:-x,y:-y},gap/2)];
   if(!parts.every(p=>valid(p)&&Math.min(G.box(p).w,G.box(p).h)>=1))return null;
   const c=p=>G.center(G.box(p));
   parts.sort((u,v)=>Math.abs(x)>Math.abs(y)?c(u).x-c(v).x:c(u).y-c(v).y);
   return parts.map(panel)
 }
 function cut(d,i,a,b){
   if(i<0||!d.items[i]||d.items.length>=256)return null;
   const pair=bisect(d.items[i],a,b,d.gutter+d.width);if(!pair)return null;
   const items=d.items.slice();items.splice(i,1,...pair);return {...d,items}
 }
 function layout(s,W=P.width,H=P.height){
   const {style,margin,gutter,width,stroke,paper}=s;
   const edge=margin+width/2,space=gutter+width,w=W-2*edge,h=H-2*edge;
   const d={kind:'panels',items:[],width,gutter,stroke,paper};
   const error='Reduce the margin, gutter, border or number of panels for this page.';
   function add(x,y,w,h){
     if(w<1||h<1)throw Error(error);
     d.items.push(panel(G.corners({x,y,w,h})))
   }
   function band(y,h,columns){
     const cell=(w-(columns-1)*space)/columns;
     for(let i=0;i<columns;i++)add(edge+(cell+space)*i,y,cell,h)
   }
   if(style==='blank')return d;
   if(style==='hero'){
     const first=(h-space)*.55;band(edge,first,1);band(edge+first+space,h-space-first,2)
   }else if(style==='manga'){
     const first=(h-space*2)*.31,second=(h-space*2)*.39;
     band(edge,first,2);band(edge+first+space,second,1);
     const y=edge+first+second+space*2,third=h-first-second-space*2;
     add(edge,y,w,third);
     const out=cut(d,3,{x:edge+w*.58,y},{x:edge+w*.4,y:y+third});
     if(!out)throw Error(error);return out
   }else if(style==='slash'){
     add(edge,edge,w,h);
     const result=cut(d,0,{x:edge,y:edge+h*.63},{x:edge+w,y:edge+h*.37});
     if(!result)throw Error(error);return result
   }else{
     const rows=style==='single'?1:s.rows,cols=style==='single'?1:s.columns,cell=(h-(rows-1)*space)/rows;
     for(let r=0;r<rows;r++)band(edge+r*(cell+space),cell,cols)
   }
   return d
 }
 function region(o){
   const s=Marquee.polygon(polygon(o));if(!s)toast('This frame is outside the canvas.');return s
 }
 function select(){
   const o=ArtTools.item();if(o?.type!=='panel')return;
   const s=region(o);if(!s)return;
   selectRect(s);setTool('select');toast('Panel selected. Choose a paint layer to draw inside.')
 }
 function paint(){
   const o=ArtTools.item();if(o?.type!=='panel'||!LayerStack.room(1,2))return;
   const t=LayerStack.tree(),a=t.nodes[P.active],parent=a.parent;
   if(parent.l&&!editableLock(parent.l))return;
   const s=region(o);if(!s)return;
   const l=layer('Panel '+(ArtTools.index()+1)+' · Paint');
   l.mask=LayerMasks.fromSelection(s);l.maskDensity=1;l.maskDisabled=false;
   stackEdit(t,()=>parent.kids.splice(parent.kids.indexOf(a),0,{l}),l,2*costLayer());
   selectRect(null);setTool('brush');toast('Paint inside this frame. The new mask copies its current outline.',3200)
 }
 const presets=[['single','One frame'],['grid','Grid'],['hero','Feature'],['manga','Manga'],['slash','Diagonal'],['blank','Free layout']];
 function defaults(){
   const s=Math.min(P.width,P.height);
   return {style:'grid',margin:Math.round(s*.045),width:Math.max(1,Math.round(s*.006)),gutter:Math.round(s*.026),rows:2,columns:2,paper:'#ffffff',stroke:'#171d33'}
 }
 function open(){
   if(gesture||busy||Workshop.current||dialog.open||!moreLayer())return;
   const self=node('div','pageDesigner');self.id='pageDesigner';
   const preview=canvas(640,630);preview.id='pageSample';
   const board=node('section','pageBoard');board.append(preview);
   const panel=node('section','pageChoices'),choices=node('div','pagePresets'),control=node('div','pageControls');
   const summary=node('small','pageSummary');
   panel.append(node('h3','artLabel','Page layout'),choices,control,summary);self.append(board,panel);
   const params=defaults(),fields={};
   function read(){
     const d={...params};
     for(const [key,c] of Object.entries(fields)){
       if(key==='solid'){d.paper=c.checked?'#ffffff':null;continue}
       if(c.type==='color'){d[key]=c.value;continue}
       const n=c.valueAsNumber;
       if(!Number.isFinite(n)||n<+c.min||n>+c.max||(c.step==='1'&&!Number.isInteger(n)))throw Error('Check '+c.getAttribute('aria-label')+' and its allowed range.');
       d[key]=n
     }
     return layout(d)
   }
   function update(){
     for(const b of choices.children)b.setAttribute('aria-pressed',b.dataset.id===params.style);
     for(const k of ['rows','columns'])fields[k].disabled=params.style!=='grid';
     const g=context(preview);g.clearRect(0,0,preview.width,preview.height);
     try{
       const d=read(),s=Math.min(578/P.width,570/P.height);
       g.save();g.translate((640-P.width*s)/2,(630-P.height*s)/2);g.scale(s,s);
       g.fillStyle='#fdfdff';g.fillRect(0,0,P.width,P.height);
       const fills=['#dadbff','#eee6ff','#c6e7ec','#ffdccd','#d3dff9'];
       d.items.forEach((o,i)=>{g.fillStyle=fills[i%fills.length];g.fill(trace(polygon(o)))});
       if(d.width){g.lineWidth=d.width;g.strokeStyle=d.stroke;for(const o of d.items)g.stroke(trace(polygon(o)))}
       g.restore();summary.textContent=d.items.length+' frames · '+P.width+' × '+P.height+' px · Colors show the drawing areas.';summary.classList.remove('invalid')
     }catch(e){summary.textContent=e.message;summary.classList.add('invalid')}
   }
   for(const [id,label] of presets){
     const b=btn('',label,()=>{params.style=id;update()},'layout-'+id,label);
     const icon=canvas(92,66),g=context(icon);g.strokeStyle='#454573';g.lineWidth=3;
     if(id==='blank'){g.setLineDash([5,5]);g.strokeRect(8,6,76,54)}
     else for(const o of layout({...params,style:id,gutter:4,margin:5,width:3},92,66).items)g.stroke(trace(polygon(o)));
     b.dataset.id=id;b.prepend(icon);choices.append(b)
   }
   function add(key,title,min,max,step=1,type='number'){
     const label=node('label','field',title),input=node('input');input.id='page-'+key;input.type=type;
     input.setAttribute('aria-label',title);fields[key]=input;
     if(type==='number')Object.assign(input,{min,max,step});
     if(type==='checkbox'){label.className='typeCheck';input.checked=true;label.prepend(input)}
     else{input.value=params[key];label.append(input)}
     control.append(label);input.oninput=update;input.onchange=update
   }
   add('rows','Rows',1,12);add('columns','Columns',1,12);add('margin','Margin · px',0,4096);add('gutter','Gutter · px',0,8192);
   add('width','Border · px',0,1000,.5);add('stroke','Line color',0,0,1,'color');add('solid','White gutters',0,0,1,'checkbox');
   modal('New comic panels',self,'Add panels',()=>{
     const d=read();ArtTools.create('Comic panels',d,'panels',d.items.length?0:-1);
     ArtTools.mode(d.items.length?'select':'frame')
   });update()
 }
 return {panel,polygon,layout,trace,draw,valid,inside,cut,bisect,defaults,open,paint,select}
})();
