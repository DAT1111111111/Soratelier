const ArtUI=(()=>{
 const G=Geometry,T=ArtTools,S=T.state,svg=$('artGuides'),bar=$('artActions');
 const screen=p=>({x:offsetX+p.x*zoom,y:offsetY+p.y*zoom});
 const point=(o,p)=>screen(G.point(o.matrix,p));
 const ns='http://www.w3.org/2000/svg';
 let handles=[];
 const visibility=()=>!Workshop.current&&!Perspective.editing&&!LayerStack.isMask()&&T.active()&&LayerStack.accessible(A());
 function handleAt(p){
   if(!visibility())return null;
   let best=null,dist=p.pen?13:10;
   for(const h of handles){
     const d=Math.hypot(p.sx-h.x,p.sy-h.y);
     if(d<=dist){dist=d;best=h}
   }
   return best
 }
 function draw(){
   handles=[];
   if(!P)return;
   const g=gesture?.type==='art'?gesture:null;
   const d=g?.next||T.drawing(),s=S;
   const mode=tool==='panels'?s.panelMode:tool==='vector'?s.mode:'select';
   const hide=!d||!visibility()||!['select','nodes','corners','pen','split'].includes(mode)||
     (mode==='pen'&&s.chain<0&&g?.action!=='pen')||g?.action==='erase';
   if(hide){svg.toggleAttribute('hidden',true);if(svg.firstChild)svg.replaceChildren();return}
   svg.toggleAttribute('hidden',false);
   const f=document.createDocumentFragment();
   function add(tag,props){
     const el=document.createElementNS(ns,tag);
     for(const [k,v] of Object.entries(props))el.setAttribute(k,v);
     f.append(el);return el
   }
   const line=(a,b,extra={})=>add('line',{x1:a.x,y1:a.y,x2:b.x,y2:b.y,...extra});
   function grip(p,h,style='square',selected=false){
     const color=style==='gold'?'#d38300':'#5748dd',fill=selected||style==='gold'?color:'#fff',stroke=selected||style==='gold'?'white':color;
     if(h)handles.push({...p,...h});
     if(style==='square')add('rect',{x:p.x-4.3,y:p.y-4.3,width:8.6,height:8.6,rx:1.6,fill,stroke});
     else add('circle',{cx:p.x,cy:p.y,r:style==='gold'?6:selected?5.4:4.7,stroke,fill})
   }
   if(mode==='split'){
     if(g?.end){
       const a=screen(g.start),b=screen(g.end);
       line(a,b,{stroke:'white','stroke-width':3.4});
       line(a,b,{stroke:g.next?'#5147db':'#d83c73','stroke-width':2,'stroke-dasharray':'6 4'});
       grip(a,null,'round');grip(b,null,'round')
     }
     svg.replaceChildren(f);return
   }
   if(g?.action==='box'){
     const box=G.box([screen(g.start),screen(g.end)]);
     add('rect',{x:box.x,y:box.y,width:box.w,height:box.h,fill:'#695ff41e','stroke-dasharray':'5 3'});
     svg.replaceChildren(f);return
   }
   const i=g?.action==='pen'?g.index:s.index,o=d.items[i];
   if(!o&&!s.all){svg.replaceChildren(f);return}
   const editing=mode==='nodes'||mode==='pen'||mode==='corners';
   function outline(item){
     const to=p=>{const v=point(item,p);return v.x.toFixed(2)+' '+v.y.toFixed(2)};
     if(item.type==='panel')return 'M'+item.points.map(to).join('L')+'Z';
     let path='M'+to(item.nodes[0]);
     G.segments(item,(a,b)=>{path+=(G.curve(a,b)?'C'+to(G.ctrl(a))+' '+to(G.ctrl(b,true))+' ':'L')+to(b)});
     return path+(item.closed?'Z':'')
   }
   if(o?.type==='panel'||o?.type==='path'&&editing){
     const path=outline(o);
     add('path',{d:path,stroke:'white','stroke-width':2.7,opacity:.85});
     add('path',{d:path,'stroke-width':1.3,'stroke-dasharray':editing?'none':'5 3'})
   }else if(s.all instanceof Set){
     const group=[...s.all].map(k=>d.items[k]).filter(o=>o&&o.type!=='text');
     const path=group.map(outline).join('');
     add('path',{d:path,stroke:'white','stroke-width':2.8,opacity:.58});
     add('path',{d:path,'stroke-width':1.1,opacity:.94})
   }
   if(editing&&o){
     const pts=o.nodes||o.points,j=g?.action==='pen'?g.node:s.node;
     if(pts?.[j]&&o.type==='path'){
       const anchor=point(o,pts[j]);
       for(const prev of [true,false]){
         const end=point(o,G.ctrl(pts[j],prev));
         if(G.distance(anchor,end)<3)continue;
         line(anchor,end,{stroke:'#fff','stroke-width':2.5});
         line(anchor,end,{'stroke-width':1.25,stroke:'#d38300'});
         grip(end,{action:prev?'incoming':'outgoing',j},'gold')
       }
     }
     if(pts){
       const skip=Math.max(1,Math.ceil(pts.length/1500));
       for(let k=0;k<pts.length;k++){
         const p=point(o,pts[k]);if(p.x<0||p.y<0||p.x>stage.clientWidth||p.y>stage.clientHeight)continue;
         if(k!==j&&k%skip){handles.push({...p,action:'node',j:k});continue}
         grip(p,{action:'node',j:k},k?'square':'round',k===j)
       }
     }
   }else{
     const b=ArtData.frame(d,T.target(i));
     if(b){
       const c=screen(G.center(b)),rw=Math.max(14,b.w*zoom),rh=Math.max(14,b.h*zoom),x=c.x-rw/2,y=c.y-rh/2;
       const r={x,y,width:rw,height:rh};
       add('rect',{...r,stroke:'#fff','stroke-width':2.8,opacity:.88});add('rect',{...r,'stroke-width':1.4,'stroke-dasharray':'5 3'});
       const top={x:c.x,y},rot={x:c.x,y:y-28};
       if(rot.y<70){rot.x=c.x+rw/2+27;rot.y=c.y;top.x=c.x+rw/2;top.y=c.y}
       line(top,rot,{stroke:'#fff','stroke-width':3});line(top,rot);
       grip(rot,{action:'rotate'},'round');
       for(const hx of [-1,0,1])for(const hy of [-1,0,1]){
         if(!hx&&!hy||!hx&&rw<42||!hy&&rh<42)continue;
         grip({x:c.x+hx*rw/2,y:c.y+hy*rh/2},{action:'scale',hx,hy})
       }
     }
     if(o?.type==='text'&&Lettering.hasTail(o))grip(point(o,Lettering.tail(o)),{action:'tail'},'gold')
   }
   svg.replaceChildren(f)
 }
 function action(icon,title,f,id,label='',cls=''){
   return btn(icon,title,f,id,label,cls,16)
 }
 function clickMode(id,name,icon,group,label=''){
   const e=action(icon,name,()=>T.mode(id),'art-'+id,label);
   e.setAttribute('aria-pressed',id===(tool==='panels'?S.panelMode:S.mode));group.append(e)
 }
 function setting(label,value,callback,id){
   const c=node('label','artColor',label),input=node('input');
   input.type='color';input.value=value;input.id=id;input.setAttribute('aria-label',label);
   input.onchange=()=>callback(input.value);c.append(input);return c
 }
 function header(p,title){
   const h=node('div','artHeader');h.append(node('strong','',title),action('x','Close settings',closePop,'closeArtStyle'));p.append(h)
 }
 function propRange(label,id,value,min,max,suffix,done,step=1){
   return slider(label,id,value,min,max,suffix,()=>{},()=>done(+$(id).value),step)
 }
 function toggle(label,value,f,id){
   const b=toggleLabel(label,value,f);b.querySelector('input').id=id;return b
 }
 function vectorStyle(anchor){
   floating(anchor,p=>{
     p.classList.add('artStyle');
     const selected=T.item()?.type==='path'&&['select','nodes','pen'].includes(S.mode);
     const path=()=>selected?T.item():null;
     function patch(v){
       if(path())T.replace({...path(),...v});else options()
     }
     header(p,selected?'Path style':'Vector pen');
     const row=node('div','typeRow');
     row.append(setting('Stroke',path()?.stroke||color,v=>{setColor(v);patch({stroke:v})},'vInk'),
       setting('Fill',path()?.fill||S.fillColor,v=>{S.fill=true;S.fillColor=v;patch({fill:v});$('vHasFill').checked=true},'vFill'));
     p.append(row);
     if(selected)p.append(action('drop','Use the foreground color',()=>patch({stroke:color}),'vUseColor','Use foreground color','outline'));
     p.append(toggle('Fill interior',selected?!!path().fill:S.fill,v=>{S.fill=v;patch({fill:v?$('vFill').value:null})},'vHasFill'));
     if(selected&&path().nodes.length>2)p.append(toggle('Close path',path().closed,v=>patch({closed:v}),'vClosed'));
     p.append(propRange('Opacity','vOpacity',Math.round((path()?.opacity??S.opacity)*100),1,100,'%',v=>{S.opacity=v/100;patch({opacity:S.opacity})}));
     if(selected&&S.node>=0){
       p.append(propRange('Point width','vWeight',Math.round(path().nodes[S.node].p*100),1,400,'%',v=>{
         const nodes=path().nodes.slice();nodes[S.node]={...nodes[S.node],p:v/100};patch({nodes})
       }))
     }
     const styles=node('div','typeRow');
     for(const [key,title,labels] of [['cap','Line ends',['round','butt','square']],['join','Corners',['round','miter','bevel']]]){
       const l=node('label','field',title),s=node('select');s.id='v-'+key;
       for(const k of labels)s.add(new Option(k[0].toUpperCase()+k.slice(1),k));
       s.value=path()?.[key]||S[key];s.onchange=()=>{S[key]=s.value;patch({[key]:s.value})};l.append(s);styles.append(l)
     }
     p.append(styles,node('hr'),toggle('Pen pressure for new strokes',S.pressure,v=>S.pressure=v,'vPressure'),
       propRange('Smoothing','vSmooth',Math.round(S.smooth*100),0,100,'%',n=>S.smooth=n/100));
   },300)
 }

function panelStyle(anchor){
   if(T.drawing()?.kind!=='panels')return Comics.open();
   floating(anchor,p=>{
     p.classList.add('artStyle');
     header(p,'Frame settings');
     const d=T.drawing();
     const change=delta=>T.commit({...T.drawing(),...delta});
     p.append(setting('Border',d.stroke,v=>change({stroke:v}),'panelColor'),
       propRange('Border','panelWidth',d.width,0,Math.max(80,d.width),' px',n=>change({width:n}),.5),
       propRange('Cut gap','panelGutter',d.gutter,0,Math.max(200,d.gutter),' px',n=>change({gutter:n})),
       toggle('White gutters and margin',!!d.paper,v=>change({paper:v?'#ffffff':null}),'panelSolid'),
       node('p','note','The cut gap applies to the next split. Use Corners to adjust an existing panel.'))
   },290)
 }
 function controls(p){
   const d=T.drawing(),center=()=>({x:P.width/2,y:P.height/2});
   p.classList.toggle('artOpts',['vector','text','panels'].includes(tool));
   if(tool==='vector'){
     const buttons=node('div','segments');
     for(const [id,name,icon] of [['select','Select and transform','pointer'],['nodes','Edit points and handles','vector'],['pencil','Freehand vector','pencil'],['pen','Bézier pen','nib'],['line','Straight line','line'],['rect','Rectangle','rect'],['circle','Ellipse','circle']])clickMode(id,name,icon,buttons);
     const target=T.item()?.type==='path'&&['select','nodes','pen'].includes(S.mode)?T.item():null;
     const width=target?.width??S.width;
     const range=propRange('Width','vWidth',width,.5,Math.max(160,width),' px',n=>{
       S.width=n;if(target)T.replace({...T.item(),width:n})
     },.5);
     p.append(buttons,range,action('sliders','Path style',vectorStyle,'vStyle','Style','outline'),action('plus','New vector layer',T.addVector,'addVector'));
     return true
   }
   if(tool==='text'){
     const current=d?.kind==='text';
     if(current)p.append(action('pencil','Edit text',()=>T.edit(true),'editText','Edit text','primary'),divider());
     else p.append(node('span','optHint','Click to place text'));
     p.append(action('text','Add text at center',()=>Lettering.open(center()),'addText','Add text','outline'),
       action('balloon','Add speech balloon',()=>Lettering.open(center(),null,'speech'),'addBalloon','Speech'),
       action('rect','Add caption',()=>Lettering.open(center(),null,'caption'),'addCaption','Caption'));
     return true
   }
   if(tool==='panels'){
     p.append(action('panels','New comic panels',Comics.open,'addPanels','New page','outline'));
     if(d?.kind==='panels'){
       const e=node('div','segments');
       clickMode('select','Select and transform panel','pointer',e);
       clickMode('corners','Edit frame corners','vector',e,'Corners');
       clickMode('frame','Draw a new frame','rect',e,'Frame');
       clickMode('split','Cut a panel','split',e,'Split');
       p.append(e,action('sliders','Frame settings',panelStyle,'panelStyle','Style'),action('balloon','Add speech balloon',()=>Lettering.open(center(),null,'speech'),'panelSpeech'))
     }else p.append(node('span','optHint','Select a panel layer or create a layout.'));
     return true
   }
   return false
 }
 function actions(){
   const d=T.drawing(),o=T.item(),id=tool==='panels'?S.panelMode:S.mode;
   bar.replaceChildren();bar.hidden=true;
   const group=$('artBar');group.replaceChildren();group.hidden=!d;
   if(d){
     const label=d.kind==='vector'?d.items.length+(d.items.length===1?' path':' paths'):d.kind==='panels'?d.items.length+(d.items.length===1?' frame':' frames'):'Editable text';
     const edit=action(ArtData.typeIcons[d.kind],'Edit '+ArtData.typeNames[d.kind].toLowerCase(),()=>T.edit(true),'editDrawing',d.kind==='text'?'Edit text':'Edit · '+label);
     group.append(edit,action('pixelate','Convert to pixels',()=>{if(T.writable())T.explain()},'convertDrawing'));
   }
   if(!visibility())return;
   const hint=txt=>bar.append(node('span','artHint',txt));
   const add=(icon,name,fn,key,label='',cls='')=>bar.append(action(icon,name,fn,key,label,cls));
   if(tool==='vector'&&id==='pen'&&S.chain>=0){
     hint('Drag to curve · Click the first point to close');
     add('check','Finish path',()=>{S.chain=-1;T.mode('nodes')},'finishPath','Finish','primary')
   }else if(tool==='panels'&&['split','frame'].includes(id)){
     hint(id==='split'?'Drag across a panel · Shift for a straight cut':'Drag a rectangle to draw a panel');
     add('check','Return to selection',()=>T.mode('select'),'framesDone','Done')
   }else if(tool==='vector'&&!['select','nodes'].includes(id)){
     if(id==='pen')hint('Click to place points · Drag for curves');
     else if(!d?.items.length)hint('Draw on this vector layer. Choose the arrow to move a path.')
   }else if(o||S.all){
     if(o?.type==='path'&&id==='nodes'){
       if(S.node>=0){
         hint('Point '+(S.node+1)+' / '+o.nodes.length);
         add('smooth','Smooth point',()=>T.nodeAction('smooth'),'smoothNode','Smooth');
         add('corner','Corner point',()=>T.nodeAction('corner'),'cornerNode','Corner');
         add('pointAdd','Insert point after selection',()=>T.nodeAction('insert'),'insertNode');
         add('minus','Remove selected point',T.remove,'removeNode')
       }else hint('Click a point or tap the line to insert one')
     }else if(o?.type==='panel'){
       if(id==='corners'&&S.node>=0){
         add('pointAdd','Add corner after selection',()=>T.nodeAction('insert'),'insertCorner','Add point');
         add('minus','Remove corner',T.remove,'removeCorner')
       }
       add('brush','Paint inside this panel',Comics.paint,'panelPaint','Paint inside','primary');
       add('select','Select panel area',Comics.select,'panelSelect','Select')
     }else if(o?.type==='text'){
       if(tool!=='text')add('pencil','Edit lettering',()=>T.edit(true),'editWords','Edit');
       else hint(Lettering.hasTail(o)?'Drag the gold tail point':'Drag to move · Click to edit')
     }else if(o?.type==='path'){
       add('vector','Edit curve points',()=>{if(tool!=='vector')setTool('vector');T.mode('nodes')},'toNodes','Points');
       const prev=action('down','Send backward',()=>T.reorderItem(-1),'pathDown');prev.disabled=S.index===0;
       const next=action('up','Bring forward',()=>T.reorderItem(1),'pathUp');next.disabled=S.index===d.items.length-1;
       bar.append(prev,next)
      }else if(S.all)hint((S.all===true?'All objects':S.all.size+' selected')+' · Shift for free scaling');
     if(d.items.length>1)add('select','Transform all objects',()=>{T.select(-1,-1,true);if(tool==='vector')S.mode='select';if(tool==='panels')S.panelMode='select';T.refresh()},'allArt','All');
     if(o||S.all)add('duplicate','Duplicate object',T.duplicateItem,'cloneArt');
     add('trash',d.kind==='panels'?'Delete frame':'Delete object',()=>T.erase(new Set(T.selected())),'deleteArt','','danger')
   }else if(tool==='vector'||tool==='panels')hint(tool==='vector'?'Click a path · Shift-click to add · Drag around paths to select':'Click a frame to paint inside it');
   bar.hidden=!bar.childElementCount
 }
 return {draw,controls,actions,handleAt,vectorStyle,panelStyle}
})();
