/* Non-destructive path, lettering and frame editing. Gestures work on a
   projection. Committing swaps immutable models and refreshes one cache. */
const ArtTools=(()=>{
 const G=Geometry;
 const state={index:-1,node:-1,all:false,mode:'pencil',panelMode:'select',chain:-1,tracked:null,width:7,fill:false,fillColor:'#dfddff',opacity:1,cap:'round',join:'round',pressure:true,smooth:.55};
 const drawing=()=>!LayerStack.isMask()&&A()?.drawing||null;
 const index=()=>state.index;
 const item=()=>drawing()?.items[state.index]||null;
 const active=()=>drawing()&&([drawing().kind,'move'].includes(tool));
 function writable(l=A()){
   if(!l||!LayerStack.accessible(l)){toast('Show and unlock this layer and its folders to edit it.');return false}
   return true
 }
 function reconcile(){
   const d=drawing(),c=d?A().canvas:null;
   if(state.tracked!==c){
     state.tracked=c;state.index=d?.items.length?d.items.length-1:-1;state.node=-1;state.all=false;state.chain=-1
   }
   if(state.all&&(!d?.items.length||state.all instanceof Set&&[...state.all].some(i=>!d.items[i])))state.all=false;
   if(!d?.items[state.index]){state.index=-1;state.node=-1;state.chain=-1}
   if(!item()?.nodes?.[state.node]&&!item()?.points?.[state.node])state.node=-1
 }
 function display(){
   if(!P)return;
   const before=state.tracked;reconcile();ArtUI.actions();ArtUI.draw();
   if(before!==state.tracked&&['text','vector','panels'].includes(tool))options()
 }
 function select(i=-1,node=-1,all=false){
   state.index=i;state.node=node;state.all=all;
   if(state.chain!==i)state.chain=-1
 }
 function mode(id){
   if(tool==='panels')state.panelMode=id;else state.mode=id;
   if(id!=='pen')state.chain=-1;
   if(!['nodes','corners'].includes(id))state.node=-1;
   else if(state.all)select(selected().at(-1));
   if(['pencil','pen','line','rect','circle','frame'].includes(id))select();
   options();pointerIcon();display()
 }
 function refresh(){
   reconcile();display();
   if(['vector','panels','text','move'].includes(tool))options()
 }
 function create(name,d,t=d.kind,i=-1){
   if(gesture||busy||Workshop.current||!moreLayer())return false;
   ArtData.validate(d);
   const l=layer(name,ArtData.render(d));l.drawing=d;
   insertLayer(l);if(A()!==l)return false;
   selectRect(null);reconcile();select(i);state.chain=-1;
   setTool(t);return true
 }
 function addVector(){
   const names=P.layers.map(l=>l.name);
   let n=1;while(names.includes('Vector '+n))n++;
   state.mode='pencil';
   if(create('Vector '+n,{kind:'vector',items:[]}))toast('Vector layer ready. Draw a stroke or choose the pen to place points.')
 }
 function commit(d,i=state.index,node=state.node,name=A().name,all=false){
   const l=A();if(gesture||busy||!drawing()||!writable(l))return false;
   try{ArtData.validate(d)}catch(e){toast(e.message,4000);return false}
   let old=l.drawing,oldName=l.name;
   const pos=P.active,c=l.canvas;
   if(old===d&&oldName===name)return false;
   const write=(layer,model,title)=>{
     ArtData.update(c,layer.drawing,model);
     layer.drawing=model;layer.name=title
   };
   write(l,d,name);
   // Only the changed objects use additional history space. Unchanged nodes
   // and strokes are shared across records and never mutated.
   const prior=new Set(old.items),next=new Set(d.items);
   const delta=old.items.filter(o=>!next.has(o)).concat(d.items.filter(o=>!prior.has(o)));
   pushEdit({cost:ArtData.cost({items:delta})+64+8*(old.items.length+d.items.length),pixels:c,swap(){
     P.active=pos;P.editMask=false;
     const layer=P.layers[pos],other=layer.drawing,nextName=layer.name;
     write(layer,old,oldName);old=other;oldName=nextName;
     state.chain=-1;state.node=-1;state.all=false;
     state.index=layer.drawing.items.length?clamp(i,0,layer.drawing.items.length-1):-1
   }});
   state.tracked=c;select(i,node,all);Marquee.forget();updateUI();refresh();recordAction('layer');
   return true
 }
 function replace(o,i=state.index,node=state.node){
   const d=drawing();if(!d?.items[i])return false;
   const items=d.items.slice();items[i]=o;return commit({...d,items},i,node)
 }
 function rasterize(){
   if(!drawing()||!writable())return;
   const l=A();
   structure(()=>{delete l.drawing});setTool('brush');toast('Converted to paint. Undo restores the editable objects.')
 }
 function explain(){
   if(dialog.open||gesture||busy)return;
   const kind=ArtData.typeNames[drawing().kind].toLowerCase();
   const copy=btn('plus','Add paint layer',()=>{dialog.close();addLayer();setTool('brush')},'overPaint','Add layer','outline',15);
   modal('Editable '+kind+' layer',node('p','note','This tool works on pixels. Add a paint layer above this one, or convert this layer to pixels. Converting removes its editable objects. You can undo that change.'),'Convert to pixels',rasterize,null,copy)
 }
 function edit(openText=false){
   if(!A()?.drawing)return;
   if(LayerStack.isMask())chooseLayer(P.active,false);
   reconcile();const d=drawing();
   if(!d)return;
   if(d.kind==='vector')state.mode=d.items.length?'select':'pencil';
   if(d.kind==='panels')state.panelMode=d.items.length?'select':'frame';
   if(state.index<0&&d.items.length)select(d.items.length-1);
   setTool(d.kind);
   if(openText&&d.kind==='text')Lettering.open(null,d.items[0])
 }
 function transform(){
   if(!drawing()||!writable())return;
   if(!drawing().items.length){toast('Draw an object first.');return}
   const i=active()&&item()?index():-1,multiple=active()&&state.all;
   edit();select(i,-1,multiple||i<0);if(drawing().kind==='text')select(0);
   refresh();toast('Drag to move. Use the handles to resize and the circle to rotate.')
 }
 function whole(action,factor){
   if(!drawing()||!writable())return;
   const m=G.about({x:P.width/2,y:P.height/2},action==='flip'?G.scale(-1,1):action==='rotate'?G.rotate(Math.PI/2):G.scale(factor));
   commit(ArtData.apply(drawing(),m))
 }
 function erase(indices){
   const d=drawing();if(!d||!indices.size||!writable())return;
   if(d.kind==='text'){
     if(P.layers.filter(l=>!l.folder).length===1){
       const l=A();structure(()=>{l.canvas=canvas();delete l.drawing;l.name='Layer 1'},costLayer());setTool('brush')
     }else removeLayer();
     return
   }
   const items=d.items.filter((o,i)=>!indices.has(i));state.chain=-1;
   commit({...d,items},-1,-1)
 }
 function remove(){
   if(item()&&state.node>=0&&['nodes','corners'].includes(tool==='panels'?state.panelMode:state.mode)){
     const o=item(),k=o.type==='path'?'nodes':'points',ns=o[k].slice();
     if(o.type==='panel'&&ns.length===3){toast('A panel needs three corners. Use Delete frame to remove it.');return}
     if(ns.length>1){ns.splice(state.node,1);replace({...o,[k]:ns,...(o.type==='path'?{closed:o.closed&&ns.length>2}:{})},index(),-1);return}
   }
   if(item()||state.all)erase(new Set(selected()))
 }
 function duplicateItem(){
   if(!item()&&!state.all||!writable())return;
   if(item()?.type==='text'){duplicate();return}
   const d=drawing(),delta=clamp(Math.min(P.width,P.height)*.03,4,28);
   const copies=ArtData.apply({items:selected().map(i=>d.items[i])},G.translate(delta,delta)).items;
   const ids=new Set(copies.map((o,i)=>d.items.length+i));
   commit({...d,items:d.items.concat(copies)},copies.length===1?d.items.length:-1,-1,A().name,copies.length>1&&ids)
 }
 function reorderItem(dir){
   const d=drawing(),i=index(),j=i+dir;if(!d?.items[i]||!d.items[j])return;
   const items=d.items.slice();[items[i],items[j]]=[items[j],items[i]];commit({...d,items},j,-1)
 }
 function nodeAction(id){
   const o=item(),i=state.node;if(!o||i<0)return;
   if(o.type==='panel'){
     const points=o.points.slice();points.splice(i+1,0,G.mid(points[i],points[(i+1)%points.length]));
     replace({...o,points},index(),i+1);return
   }
   let nodes=o.nodes.slice();
   if(id==='insert'){
     if(nodes.length<2)return;
     const j=!o.closed&&i===nodes.length-1?i-1:i;nodes=G.split(nodes,j);replace({...o,nodes},index(),j+1);return
   }
   nodes[i]=id==='smooth'?G.smooth(nodes,i,o.closed):{...nodes[i],ix:0,iy:0,ox:0,oy:0};
   replace({...o,nodes})
 }
 // A selection is transient. Only the new object transforms go into history.
 function selected(){
   if(state.all instanceof Set)return [...state.all].sort((a,b)=>a-b);
   return state.all?drawing().items.map((_,i)=>i):item()?[index()]:[]
 }
 function target(i=index(),group=state.all){return group instanceof Set?group:i}
 function chooseMany(ids){
   if(ids.size<=1)select(ids.size?[...ids][0]:-1);
   else select(-1,-1,ids.size===drawing().items.length?true:ids);
   refresh()
 }
 function key(e,k,ctrl){
   if(ctrl||!active()||!pop.hidden||e.altKey||e.target.matches('input,textarea,select'))return false;
   const s=state,d=drawing();
   if(k==='escape'){
     if(s.chain>=0){s.chain=-1;s.mode='nodes';s.node=-1}
     else if(s.node>=0)s.node=-1;
     else if(s.index>=0||s.all)select();
     else return false;
     refresh();return true
   }
   if(k==='enter'){
     if(d.kind==='text')edit(true);
     else if(s.chain>=0){s.chain=-1;mode('nodes')}
     else return false;
     return true
   }
   if(k==='delete'||k==='backspace'){remove();return true}
   const dir={arrowleft:[-1,0],arrowup:[0,-1],arrowright:[1,0],arrowdown:[0,1]}[k];
   if(dir&&(item()||s.all)){
     const dx=dir[0]*(e.shiftKey?10:1),dy=dir[1]*(e.shiftKey?10:1);
     if(item()&&s.node>=0){
       const o=item(),key=o.type==='path'?'nodes':'points',ns=o[key].slice(),p=ns[s.node],world=G.point(o.matrix,p);
       ns[s.node]={...p,...G.inverse(o.matrix,{x:world.x+dx,y:world.y+dy})};replace({...o,[key]:ns})
     }else commit(ArtData.apply(d,G.translate(dx,dy),target()),s.index,-1,A().name,s.all);
     return true
   }
   return false
 }

function project(p){
   const g=gesture;
   if(g?.type!=='art'||!g.next||p!==P)return p;
   if(g.rendered!==g.next){
     let source=null,d=g.next;
     // While adding a path the committed canvas already contains the lower
     // objects. Compositing just the new path keeps preview cost independent
     // of the number of strokes underneath it.
     if(!g.fresh&&d.kind==='vector'&&g.index===g.base.items.length&&d.items.length===g.index+1){
       source=A().canvas;d={kind:'vector',items:[d.items[g.index]]}
     }
     g.preview=ArtData.render(d,P.width,P.height,g.preview,source);g.rendered=g.next
   }
   const layers=P.layers.slice();
   if(g.fresh){
     const after=A().folder?0:1,depth=LayerStack.depth(A())+(after?0:1);
     layers.splice(P.active+after,0,{...layer('Vector preview',g.preview),depth})
   }
   else layers[P.active]={...A(),canvas:g.preview,drawing:g.next};
   return {...P,layers}
 }
 function preview(g,d){
   g.next=d;paintSoon()
 }
 function path(nodes,closed,brushMode=false){
   const s=state;
   return {type:'path',nodes,closed,stroke:color,width:brushMode?brush().size:s.width,cap:s.cap,join:s.join,fill:closed&&s.fill?s.fillColor:null,
     opacity:brushMode?brush().opacity:s.opacity,matrix:G.identity()}
 }
 function changeItem(g,o){
   const items=g.base.items.slice();items[g.index]=o;preview(g,{...g.base,items})
 }
 function pickLayer(p,kind){
   for(let i=P.layers.length-1;i>=0;i--){
     const l=P.layers[i];if(!l.drawing||kind&&l.drawing.kind!==kind||!LayerStack.accessible(l))continue;
     const j=ArtData.pick(l.drawing,p,5/zoom);if(j<0)continue;
     chooseLayer(i);reconcile();select(j);return j
   }
   return -1
 }
 function begin(g,d,action,i=-1){
   g.type='art';g.base=d;g.action=action;g.index=i;g.item=d?.items[i];g.node=-1;gesture=g
 }
 function down(g,p,e){
   let d=drawing();reconcile();
   const t=g.type,asBrush=d?.kind==='vector'&&t==='brush',asShape=d?.kind==='vector'&&['rect','circle','line'].includes(t);
   const flippedPen=e.button===5&&e.pointerType==='pen';
   const asErase=d?.kind==='vector'&&(t==='eraser'||flippedPen&&['vector','brush'].includes(t));
   if(flippedPen&&!asErase&&t==='vector')return true;
   if(!['text','panels','vector'].includes(t)&&!(d&&t==='move')&&!asBrush&&!asShape&&!asErase)return false;
   const kind=asBrush||asErase||asShape?'vector':t==='move'?d.kind:t;
   let current=d?.kind===kind?d:null;
   const mode=asErase?'erase':asBrush?'pencil':asShape?t:t==='vector'?state.mode:t==='panels'?state.panelMode:'select';
   const pick=['select','nodes','corners'].includes(mode);
   const h=current&&pick?ArtUI.handleAt(p):null;
   if(!inside(p)&&!h)return true;
   if(h){
     if(!writable())return true;
     const i=index(),o=item();
     begin(g,current,h.action,i);g.handle=h;g.rect=ArtData.frame(current,target());g.node=h.j??-1;state.node=g.node;g.all=state.all;
     if(g.node>=0)display();return true
   }
   if(pick){
     let j=current?ArtData.pick(current,p,6/zoom):-1;
     if(j<0&&t!=='move'&&(!current||kind==='text')){
       j=pickLayer(p,kind);d=drawing();current=d?.kind===kind?d:null
     }
     if(j<0&&t==='text'){Lettering.open(p);return true}
     if(j<0&&t==='panels'&&!current){Comics.open();return true}
     if(t==='move'&&current?.items.length)j=current.items.length===1?0:-1;
     let all=t==='move'&&current?.items.length>1;
     if(t!=='move'&&current&&mode==='select'&&kind!=='text'){
       if(e.shiftKey&&j>=0){
         const ids=new Set(selected());if(ids.has(j))ids.delete(j);else ids.add(j);
         chooseMany(ids);return true
       }
       if(state.all&&(j>=0?(state.all===true||state.all.has(j)):G.contained(ArtData.frame(current,target()),p)))all=state.all;
       if(!all&&j<0&&t==='vector'){
         begin(g,current,'box');g.end=p;g.ids=new Set(e.shiftKey?selected():[]);return true
       }
     }
     if(j<0&&!all){select();refresh();return true}
     if(!current||!writable())return true;
     if(all)j=-1;
     if(mode==='nodes'&&j>=0&&j===state.index){
       const o=current.items[j],pt=G.inverse(o.matrix,p),best=G.closest(o,pt);
       if(best&&best.t>.015&&best.t<.985&&best.d*Math.sqrt(Math.abs(G.det(o.matrix)))*zoom<10){
         replace({...o,nodes:G.split(o.nodes,best.index,best.t)},j,best.index+1);return true
       }
     }
     select(j,-1,all);begin(g,current,'move',j);g.all=all;
     display();return true
   }
   if(current&&!writable())return true;
   if(kind==='panels'&&!current){Comics.open();return true}
   if(!current&&!moreLayer())return true;
   if(!current){
     const parent=A().folder?A():LayerStack.tree().nodes[P.active].parent.l;
     if(parent&&(!writable(parent)||LayerStack.depth(parent)>=LayerStack.depthLimit))return true;
     current={kind:'vector',items:[]};g.fresh=true
   }
   if(mode==='erase'){
     begin(g,current,'erase');g.erased=new Set();move(g,p,e);return true
   }
   if(mode==='split'){
     let j=ArtData.pick(current,p,0);if(j<0)j=index();
     begin(g,current,'split',j);g.end=p;return true
   }
   if(mode==='pen'){
     const i=g.fresh?-1:state.chain,o=current.items[i];
     const a=o?.nodes.at(-1);
     if(o&&o.nodes.length>=3&&G.distance(p,G.point(o.matrix,o.nodes[0]))<=11/zoom){
       state.mode='nodes';state.chain=-1;
       replace({...o,closed:true,fill:state.fill?state.fillColor:o.fill},i,0);return true
     }
     if(o&&a&&G.distance(p,G.point(o.matrix,a))<2/zoom){state.chain=-1;state.mode='nodes';refresh();return true}
     if(o&&a&&P.perspective?.snap){
       const ref={start:G.point(o.matrix,a)};Perspective.start(ref,e);p=Perspective.project(ref,p,true,true)
     }
     begin(g,current,'pen',o?i:current.items.length);
     g.penSource=o||path([],false);g.anchor=G.inverse(g.penSource.matrix,p);g.node=g.penSource.nodes.length;
     move(g,g.start,e);return true
   }
   begin(g,current,mode,current.items.length);g.asBrush=asBrush;g.asShape=asShape;
   if(mode==='pencil'||mode==='line')Perspective.start(g,e);
   if(mode==='pencil'){
     g.penPoints=[inkPoint(g,p)];g.smoothing=asBrush?brush().smoothing:state.smooth;
     g.simplify=clamp((.65+g.smoothing*2.6)/Math.max(.1,zoom),.38,14)
   }
   move(g,p,e);return true
 }
 function inkPoint(g,p){
   const variable=g.asBrush?pressure:state.pressure;
   const amount=variable&&p.pen?.1+.9*clamp(p.p,.01,1):1;
   return G.node(p.x,p.y,amount)
 }
 function endPoint(a,b,shift,shape){
   if(!shift)return b;
   const x=b.x-a.x,y=b.y-a.y;
   if(['rect','circle','frame'].includes(shape)){
     const r=Math.max(Math.abs(x),Math.abs(y));return {...b,x:a.x+(x<0?-r:r),y:a.y+(y<0?-r:r)}
   }
   const step=shape==='split'?Math.PI/2:Math.PI/4,theta=Math.round(Math.atan2(y,x)/step)*step,r=Math.hypot(x,y);
   return {...b,x:a.x+r*Math.cos(theta),y:a.y+r*Math.sin(theta)}
 }

function move(g,p,e={},final=false){
   const a=g.start,id=g.action,d=g.base,o=g.item,i=g.index;
   if(!p)return;
   if(id==='box'){g.end=p;if(!final)ArtUI.draw();return}
   p=Perspective.project(g,p,final);
   if(!g.snap)p=endPoint(a,p,e.shiftKey&&['line','rect','circle','frame','split'].includes(id),id);
   g.end=p;
   let dx=p.x-a.x,dy=p.y-a.y;
   if(id==='erase'){
     const r=brushes.erase.size/2,last=g.last||p,n=Math.min(64,Math.max(1,Math.ceil(G.distance(last,p)/Math.max(2,r*.7))));
     for(let j=1;j<=n;j++){
       const q=G.mid(last,p,j/n);
       for(let k=d.items.length-1;k>=0;k--)if(!g.erased.has(k)&&ArtData.hit(d.items[k],q,r))g.erased.add(k)
     }
     g.last=p;
     if(g.erased.size)preview(g,{...d,items:d.items.filter((_,k)=>!g.erased.has(k))});
     return
   }
   if(id==='pencil'){
     const list=g.penPoints,pt=inkPoint(g,p);
     if(list.length<16384&&G.distance(pt,list.at(-1))>=(final?.15:.65)/Math.max(zoom,.1)){
       if(final&&pt.p<.13&&list.length)pt.p=list.at(-1).p;
       list.push(pt)
     }
     let pts=final?G.simplify(list,g.simplify):list;
     if(final&&pts.length>2&&g.smoothing>.01)pts=pts.map((_,k)=>G.smooth(pts,k,false,Math.min(1,g.smoothing*1.85)));
     changeItem(g,path(pts,false,g.asBrush));return
   }
   if(id==='pen'){
     const p0=g.anchor,base=g.penSource,q=G.inverse(base.matrix,{x:g.start.x+dx,y:g.start.y+dy}),orig=G.inverse(base.matrix,g.start);
     const vx=q.x-orig.x,vy=q.y-orig.y,n=G.node(p0.x,p0.y);
     if(Math.hypot(dx,dy)*zoom>2)Object.assign(n,{ix:-vx,iy:-vy,ox:vx,oy:vy});
     changeItem(g,{...base,nodes:[...base.nodes,n]});return
   }
   if(id==='line'||id==='rect'||id==='circle'){
     const obj=path(G.nodesFor(id,a,p),id!=='line');
     if(g.asShape)Object.assign(obj,{width:shape.size,opacity:shape.opacity,fill:shape.filled&&id!=='line'?color:null});
     changeItem(g,obj);return
   }
   if(id==='frame'){
     const b=G.box([a,p]);
     if(b.w<1||b.h<1){g.next=null;paintSoon();return}
     changeItem(g,Comics.panel(G.corners(b)));return
   }
   if(id==='split'){
     const mid=G.mid(a,p),j=ArtData.pick(d,mid,0);
     if(g.index<0&&j>=0)g.index=j;
     preview(g,Comics.cut(d,g.index,a,p));return
   }
   if(!g.moved&&Math.hypot(dx,dy)*zoom<1.7)return;
   g.moved=true;
   if(id==='move'){
     if(e.shiftKey){if(Math.abs(dx)>Math.abs(dy))dy=0;else dx=0}
     preview(g,ArtData.apply(d,G.translate(dx,dy),target(i,g.all)));return
   }
   if(id==='tail'){
     const q=G.inverse(o.matrix,p),r=Lettering.layout(o).frame;
     changeItem(g,{...o,tailX:clamp(q.x/r.w,-100,100),tailY:clamp(q.y/r.h,-100,100)});return
   }
   if(['node','incoming','outgoing'].includes(id)){
     const k=o.type==='panel'?'points':'nodes',points=o[k].slice(),j=g.node,n=points[j];
     const start=G.point(o.matrix,n),q=G.inverse(o.matrix,id==='node'?{x:start.x+dx,y:start.y+dy}:p);
     if(id==='node')points[j]={...n,...q};
     else{
       const own=id==='incoming'?'i':'o',other=own==='i'?'o':'i',u=q.x-n.x,v=q.y-n.y;
       const t={...n,[own+'x']:u,[own+'y']:v};
       if(!e.shiftKey){
         const l=Math.hypot(n[other+'x']||0,n[other+'y']||0)/(Math.hypot(u,v)||1);
         t[other+'x']=-u*l;t[other+'y']=-v*l
       }
       points[j]=t
     }
     if(k==='points'&&!Comics.valid(points)){g.invalid=true;return}
     g.invalid=false;changeItem(g,{...o,[k]:points});return
   }
   if(id==='scale'||id==='rotate'){
     const b=g.rect,c=G.center(b),h=g.handle;
     let matrix;
     if(id==='rotate'){
       let angle=Math.atan2(p.y-c.y,p.x-c.x)-Math.atan2(a.y-c.y,a.x-c.x);
       if(e.shiftKey)angle=Math.round(angle*12/Math.PI)*Math.PI/12;
       matrix=G.about(c,G.rotate(angle))
     }else{
       const pivot={x:c.x-h.hx*b.w/2,y:c.y-h.hy*b.h/2};
       let sx=h.hx?1+dx/(h.hx*b.w):1,sy=h.hy?1+dy/(h.hy*b.h):1;
       if(h.hx&&h.hy&&!e.shiftKey){
         const w=b.w*h.hx,v=b.h*h.hy;
         sx=sy=1+(w*dx+v*dy)/(w*w+v*v||1)
       }
       const bound=v=>clamp(v,.025,160);
       matrix=G.about(pivot,G.scale(bound(sx),bound(sy)))
     }
     const next=ArtData.apply(d,matrix,target(i,g.all));
     if(next.kind==='panels'&&next.items.some(v=>!Comics.valid(v.points)))return;
     preview(g,next)
   }
 }
 function finish(g,p,cancel,e){
   if(!cancel&&p)move(g,p,e||{},true);
   const id=g.action,d=g.next;
   Perspective.clean();
   if(id==='box'){
     if(cancel){refresh();return}
     const box=G.box([g.start,g.end]);
     if(G.distance(g.start,g.end)*zoom>3)g.base.items.forEach((o,i)=>{
       if(G.corners(ArtData.worldBox(o)).every(v=>G.contained(box,v,1/zoom)))g.ids.add(i)
     });
     chooseMany(g.ids);return
   }
   if(cancel||!d){
     render();refresh();
     if(!cancel&&id==='move'&&tool==='text'&&g.item)Lettering.open(null,g.item);
     if(!cancel&&id==='split')toast('Drag across one frame, leaving room on each side for a gutter.');
     return
   }
   if(['line','rect','circle','frame','split'].includes(id)&&G.distance(g.start,g.end)*zoom<2){render();refresh();return}
   let i=g.index;
   if(id==='erase')i=-1;
   if(g.fresh){
     try{ArtData.validate(d)}catch(error){toast(error.message,3800);render();refresh();return}
     if(!create('Vector '+(P.layers.filter(l=>l.drawing?.kind==='vector').length+1),d,'vector',i)){render();refresh();return}
   }else if(!commit(d,i,g.node,A().name,g.all||false)){render();refresh();return}
   if(id==='pen'){state.chain=i;state.node=g.node}
   if(id==='split'||id==='frame')state.panelMode='select';
   if(g.invalid)toast('Stopped before the frame would cross itself.');
   refresh()
 }
 function route(t){
   if(Perspective.editing)Perspective.endEdit();
   if(t!=='vector')state.chain=-1;
   state.node=-1;
   if(['text','panels','vector'].includes(t)&&sel)selectRect(null)
 }
 return {state,drawing,index,item,active,writable,reconcile,display,select,selected,target,mode,refresh,create,addVector,commit,replace,rasterize,
    explain,edit,transform,whole,erase,remove,duplicateItem,reorderItem,nodeAction,key,project,down,move,finish,route,path}
})();
