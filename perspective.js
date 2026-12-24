/* Perspective guides live in normalized document space, outside the paint
   composite. Snapping chooses a family once per stroke to prevent jumps. */
const Perspective=(()=>{
 const colors=['#d83c73','#0867d1','#0a8b72'];
 const G=Geometry,svg=$('vpLines'),bar=$('vpBar');
 let editing=null,line=null;
 const defaults=(n=2)=>({count:n,snap:true,visible:true,axis:'auto',opacity:.55,rays:14,points:[
   {x:n===1?.5:.085,y:.41},{x:.915,y:.41},{x:.52,y:1.14}
 ]});
 function normalize(s){
   if(!s||![1,2,3].includes(s.count)||!Array.isArray(s.points)||s.points.length!==3||
      !s.points.every(p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=12&&Math.abs(p.y)<=12))throw Error('Invalid perspective guide.');
   const d=defaults(s.count);
   d.points=s.points.map(({x,y})=>({x,y}));d.axis=['auto','0','1','2'].includes(s.axis)?s.axis:'auto';
   d.snap=s.snap!==false;d.visible=s.visible!==false;
   if(Number.isFinite(s.opacity))d.opacity=clamp(s.opacity,.08,1);
   if(Number.isFinite(s.rays))d.rays=clamp(Math.round(s.rays),4,64);
   return d
 }
 const vp=(s,i)=>({x:s.points[i].x*P.width,y:s.points[i].y*P.height});
 const screen=p=>({x:offsetX+p.x*zoom,y:offsetY+p.y*zoom});
 const family=(s,i)=>i<s.count?'Point '+String.fromCharCode(i+65):i===1?'Horizontal':'Vertical';
 function axes(s,p){
   const out=[];
   for(let i=0;i<3;i++){
     if(s.axis!=='auto'&&i!==Number(s.axis))continue;
     let x,y;
     if(i<s.count){const t=vp(s,i);x=t.x-p.x;y=t.y-p.y}
     else if(i===1){x=1;y=0}
     else{x=0;y=1}
     const d=Math.hypot(x,y);if(d>.00001)out.push({i,x:x/d,y:y/d})
   }
   return out
 }
 function start(g,e){
   const s=P.perspective;
   if(!s?.snap||e.ctrlKey||e.metaKey||editing)return;
   const dirs=axes(s,g.start);
   if(dirs.length)g.snap={dirs}
 }
 function project(g,p,final=false,quiet=false){
   const s=g?.snap;if(!s||!p)return p;
   const a=g.start,x=p.x-a.x,y=p.y-a.y,d=Math.hypot(x,y);
   if(!s.dir){
     if(!final&&d*zoom<4&&s.dirs.length>1)return {...p,x:a.x,y:a.y};
     if(d<.00001)return p;
     let best=Infinity;
     for(const dir of s.dirs){
       const n=Math.abs(dir.x*y-dir.y*x);if(n<best){s.dir=dir;best=n}
     }
     if(!quiet&&P.perspective?.visible){line={a,dir:s.dir};draw()}
   }
   const dir=s.dir,t=dir.x*x+dir.y*y;
   return {...p,x:a.x+t*dir.x,y:a.y+t*dir.y}
 }
 function clean(){if(line){line=null;draw()}}
 function change(next){
   if(gesture||busy||Workshop.current)return;
   const value=next?normalize(next):null;
   let prev=P.perspective||null;
   P.perspective=value;
   pushEdit({cost:512,swap(){const old=P.perspective||null;P.perspective=prev;prev=old;draw()}});
   draw()
 }
 function add(parent,tag,props){
   const el=document.createElementNS('http://www.w3.org/2000/svg',tag);
   for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
   parent.append(el);return el
 }
 function handles(s){
   const w=stage.clientWidth,h=stage.clientHeight;
   return s.points.slice(0,s.count).map((_,i)=>{
     const q=screen(vp(s,i));
     return {x:clamp(q.x,22,w-22),y:clamp(q.y,74,h-79),q,i}
   })
 }
 function draw(preview=null){
   const s=preview||editing||P?.perspective,b=$('perspective');
   if(b){b.classList.toggle('active',!!s);b.setAttribute('aria-pressed',!!s);b.title=s?s.count+'-point perspective · '+(s.snap?(s.axis==='auto'?'Auto':family(s,+s.axis))+' snap':'Freehand')+' (O)':'Perspective ruler (O)'}
   svg.replaceChildren();const hide=!s||(!s.visible&&!editing);
   svg.toggleAttribute('hidden',hide);if(hide||!P)return;
   const w=P.width*zoom,h=P.height*zoom,x=offsetX,y=offsetY;
   const r={x,y,w,h},corners=G.corners(r),center=G.center(r);
   const defs=add(svg,'defs',{}),clip=add(defs,'clipPath',{id:'vpClip'});
   add(clip,'rect',{x,y,width:w,height:h});
   const grid=add(svg,'g',{'clip-path':'url(#vpClip)',fill:'none','stroke-linecap':'round'});
   function through(v,dx,dy){
     const reach=Math.hypot(w,h)+G.distance(v,center)+2;
     return 'M'+(v.x-reach*dx)+' '+(v.y-reach*dy)+'L'+(v.x+reach*dx)+' '+(v.y+reach*dy)
   }
   for(let i=0;i<3;i++){
     let d='';
     if(i<s.count){
       const v=screen(vp(s,i));
       let start=0,span=Math.PI;
       if(!G.contained(r,v)){
         const mid=Math.atan2(center.y-v.y,center.x-v.x),angles=corners.map(c=>{
           const a=Math.atan2(c.y-v.y,c.x-v.x)-mid;return mid+Math.atan2(Math.sin(a),Math.cos(a))
         });
         start=Math.min(...angles);span=Math.max(...angles)-start
       }
       for(let k=0;k<s.rays;k++){
         const a=start+span*(k+.5)/s.rays;d+=through(v,Math.cos(a),Math.sin(a))
       }
     }else{
       const n=Math.max(3,Math.round(s.rays*.55));
       for(let k=1;k<n;k++)d+=i===1?'M'+x+' '+(y+k*h/n)+'h'+w:'M'+(x+k*w/n)+' '+y+'v'+h
     }
     add(grid,'path',{d,stroke:'#fff','stroke-width':1.9,opacity:s.opacity*.34});
     add(grid,'path',{d,stroke:colors[i],'stroke-width':.9,opacity:s.opacity*(i<s.count?.87:.55)})
   }
   const v=screen(vp(s,0)),u=screen(vp(s,1)),a=s.count>1?Math.atan2(u.y-v.y,u.x-v.x):0;
   add(grid,'path',{d:through(v,Math.cos(a),Math.sin(a)),stroke:'#5935b4','stroke-width':1.5,'stroke-dasharray':'7 5',opacity:Math.min(1,s.opacity+.21)});
   if(line){
     const q=screen(line.a),d=through(q,line.dir.x,line.dir.y);
     add(grid,'path',{d,stroke:'white','stroke-width':3,opacity:.74});
     add(grid,'path',{d,stroke:colors[line.dir.i],'stroke-width':1.7,'stroke-dasharray':'8 4'})
   }
   for(const {x:cx,y:cy,q,i} of handles(s)){
     if(!editing&&!G.contained(r,q))continue;
     const color=colors[i],p=editing?{x:cx,y:cy}:q;
     if(editing&&G.distance(p,q)>2)add(svg,'line',{x1:p.x,y1:p.y,x2:q.x,y2:q.y,stroke:color,'stroke-width':2,'stroke-dasharray':'4 3'});
     add(svg,'circle',{cx:p.x,cy:p.y,r:editing?13:5,fill:color,stroke:'white','stroke-width':editing?2:1.6});
     if(editing)add(svg,'text',{x:p.x,y:p.y+4,fill:'white','font-size':12,'text-anchor':'middle','font-weight':700}).textContent=String.fromCharCode(65+i)
   }
 }
 function endEdit(apply=true){
   if(!editing)return;
   const next=editing;editing=null;bar.hidden=true;$('opts').hidden=false;
   if(apply)change(next);else draw();ArtTools.display();
   pointerIcon()
 }
 function edit(){
   if(!P.perspective)return;
   closePop();closeSide();editing=normalize(P.perspective);$('opts').hidden=true;
   bar.replaceChildren(node('strong','','Drag points'),btn('reset','Reset vanishing points',()=>{editing.points=defaults(editing.count).points;draw()},'vpReset','','',16),
     btn('x','Cancel guide editing',()=>endEdit(false),'vpCancel','','',16),btn('check','Apply guide positions',()=>endEdit(true),'vpDone','Done','primary',15));
   bar.hidden=false;draw();ArtTools.display()
 }
 function down(g,a){
   if(!editing)return false;
   const pt={x:a.sx,y:a.sy},v=handles(editing).find(h=>G.distance(pt,h)<=21);
   if(v){g.type='vanish';g.i=v.i;g.vp=editing.points[v.i];gesture=g}
   else toast('Drag a colored point. Zoom out to position it beyond the canvas.',2300);
   return true
 }
 function drag(g,p,cancel=false){
   if(!editing)return;
   const q=g.vp;
   editing.points[g.i]=cancel?q:{x:clamp(q.x+(p.x-g.start.x)/P.width,-12,12),y:clamp(q.y+(p.y-g.start.y)/P.height,-12,12)};draw()
 }
 function menuAt(b=$('perspective')){
   if(busy||gesture||Workshop.current)return;
   if(editing){endEdit();return}
   floating(b,p=>{
     p.classList.add('vpMenu');
     function fill(){
       const s=P.perspective,head=node('div','artHeader');head.append(node('strong','','Perspective ruler'),btn('x','Close ruler settings',closePop,'vpClose','','',16));
       const modes=node('div','segments');
       for(const n of [0,1,2,3]){
         const e=btn('',n?n+'-point perspective':'Turn off perspective',()=>{
           if(n!==(s?.count||0)){change(n?{...defaults(n),snap:s?s.snap:true,rays:s?.rays||14,opacity:s?.opacity||.55}:null);fill()}
         },'vpMode'+n,n?n+' point':'Off');
         e.setAttribute('aria-pressed',(s?.count||0)===n);modes.append(e)
       }
       p.replaceChildren(head,modes);
       if(!s){p.append(node('p','note','Choose a ruler to align brush strokes, lines and vector paths with the scene.'));return}
       const choices=node('div','segments');
       for(const id of ['auto','0','1','2']){
         const label=id==='auto'?'Auto':family(s,+id);
         const e=btn('',label,()=>{change({...s,axis:id});fill()},'vpAxis'+id,id==='auto'?label:+id<s.count?'● '+String.fromCharCode(65+(+id)):label);
         if(id!=='auto')e.style.color=colors[+id];e.setAttribute('aria-pressed',s.axis===id);choices.append(e)
       }
       const toggle=node('div','typeRow'),check=(key,label)=>{const e=toggleLabel(label,s[key],on=>{change({...s,[key]:on});fill()});e.querySelector('input').id='vp-'+key;return e};
       toggle.append(check('snap','Snap strokes'),check('visible','Show grid'));
       p.append(toggle,choices);
       const tune=(label,id,v,lo,hi,suffix,convert)=>slider(label,'vp-'+id,v,lo,hi,suffix,n=>{
         draw({...s,[id]:convert(n)})
       },()=>{const n=+($('vp-'+id).value);change({...s,[id]:convert(n)});fill()});
       p.append(tune('Lines','rays',s.rays,4,64,'',n=>n),tune('Opacity','opacity',Math.round(s.opacity*100),8,100,'%',n=>n/100));
       p.append(btn('perspective','Move vanishing points',edit,'vpPlace','Move vanishing points','outline'));
       p.append(node('p','note','Auto locks to the closest direction as you start a stroke. Hold Ctrl when starting to draw freely.'));
     }
     fill()
   },324)
 }
 return {normalize,defaults,change,start,project,clean,draw,menuAt,down,drag,endEdit,edit,axes,get editing(){return !!editing}}
})();
