function slider(title,id,value,min,max,suffix,change,done,step=1){
 const wrap=node('div','slider'),range=node('input'),out=node('output');range.type='range';range.id=id;range.min=min;range.max=max;range.step=step;range.value=value;range.setAttribute('aria-label',title);range.title=title;
 const show=()=>{out.value=range.value+suffix;range.style.setProperty('--pos',((+range.value-min)*100/(max-min))+'%')};
 range.oninput=()=>{show();change(+range.value)};range.onchange=()=>done?.(+range.value);
 range.sync=x=>{range.value=x;show()};show();wrap.append(node('span','',title),range,out);return wrap
}
function closePop(){pop.hidden=true;pop.replaceChildren();document.body.classList.remove('hasShelf');pop.anchor=null;pop.className=""}
function floating(b,fill,w){
 if(pop.anchor===b){closePop();return}
 closePop();pop.anchor=b;pop.style.width=w?w+'px':'max-content';pop.hidden=false;fill(pop);Phone.positionPopup(b);
 const r=b.getBoundingClientRect();let x=r.left,y=r.bottom+6;
 if(b.closest('#tools')){x=r.right+10;y=r.top}
 if(x+pop.offsetWidth>innerWidth-8)x=r.right-pop.offsetWidth;
 if(y+pop.offsetHeight>innerHeight-10&&r.top>pop.offsetHeight+8)y=r.top-6-pop.offsetHeight;
 pop.style.left=clamp(x,8,Math.max(8,innerWidth-pop.offsetWidth-8))+'px';pop.style.top=clamp(y,8,Math.max(8,innerHeight-pop.offsetHeight-8))+'px'
}
function menu(b,items){floating(b,p=>{
 for(const it of items){
   if(!it){p.append(node('hr'));continue}
   const [label,fn,key,icon,off,cls]=it;
   const item=btn(icon,label,()=>{closePop();fn()},'',label,'item '+(cls||''),16);
   if(key)item.append(node('span','key',key));item.disabled=!!off;p.append(item)
 }
})}
function openSide(which='both'){
 if(Phone.wide())return;Phone.panel(which);
 $('inspector').classList.add('open');$('shade').hidden=false;
 $(which==='layers'?'layerPanel':'colorPanel').scrollIntoView({block:'nearest'});
}
function closeSide(){$('inspector').classList.remove('open');$('shade').hidden=true;Phone.closedSide()}
function hexToRGB(s){return [1,3,5].map(i=>parseInt(s.slice(i,i+2),16))}
function RGBhex(r,g,b){return '#'+[r,g,b].map(n=>clamp(Math.round(n),0,255).toString(16).padStart(2,'0')).join('')}
function fromHSV([h,s,v]){
 const f=n=>{const k=(n+h/60)%6;return v*(1-s*Math.max(0,Math.min(k,4-k,1)))*255};
 return RGBhex(f(5),f(3),f(1))
}
function updateColor(){
 const [h,s,v]=hsv;
 $('sv').style.backgroundColor='hsl('+h+' 100% 50%)';$('svHandle').style.left=s*100+'%';$('svHandle').style.top=(1-v)*100+'%';$('svHandle').style.background=color;
 $('spectrum').setAttribute('aria-valuenow',Math.round(h));$('hHandle').style.left=h/3.6+'%';$('hHandle').style.background='hsl('+h+' 100% 50%)';
 $('hex').value=color.toUpperCase();for(const id of ['frontColor','colorDot'])$(id).style.background=color;
 $('backColor').style.background=secondary;
 document.body.style.setProperty('--inkColor',color);document.body.style.setProperty('--backInk',secondary);
 for(const b of $('palette').children)b.classList.toggle('selected',b.dataset.color===color)
}
function setColor(value){
 if(!/^#[a-f\d]{6}$/i.test(value)){updateColor();return}
 color=value.toLowerCase();
 const [r,g,b]=hexToRGB(value).map(v=>v/255),v=Math.max(r,g,b),d=v-Math.min(r,g,b);
 const h=!d?hsv[0]:(((v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360);
 hsv=[h,v?d/v:0,v];updateColor()
}
function swap(){if(LayerStack.isMask()){LayerMasks.swap();return}const v=color;setColor(secondary);secondary=v;updateColor()}
function setupColor(){
 const palette=['#181c29','#ffffff','#f46366','#ffac55','#ffda54','#47bc86','#28acc2','#5076ed','#985de2'];
 for(const c of palette){let b=btn('',c,()=>setColor(c));b.style.background=c;b.dataset.color=c;if(c==='#ffffff')b.className='light';$('palette').append(b)}
 $('hex').onchange=()=>{let c=$('hex').value.trim().replace('#','');if(c.length===3)c=[...c].map(x=>x+x).join('');setColor('#'+c)};
 $('hex').onkeydown=e=>{if(e.key==='Enter')e.target.blur()};
 $('picker').innerHTML=ic('drop',17);$('picker').onclick=()=>setTool('drop');
 for(const id of ['sv','spectrum']){
  const el=$(id);
  function input(e){
    const r=el.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width),y=clamp((e.clientY-r.top)/r.height);
    if(id==='sv'){hsv[1]=x;hsv[2]=1-y}else hsv[0]=x*360;color=fromHSV(hsv);updateColor()
  }
  el.onpointerdown=e=>{el.setPointerCapture(e.pointerId);input(e)};el.onpointermove=e=>{if(el.hasPointerCapture(e.pointerId))input(e)};
  el.onkeydown=e=>{if(!e.key.startsWith('Arrow'))return;e.preventDefault();const n=['ArrowLeft','ArrowDown'].includes(e.key)?-1:1;
   if(id==='spectrum')hsv[0]=clamp(hsv[0]+n*3,0,360);else {const i=['ArrowLeft','ArrowRight'].includes(e.key)?1:2;hsv[i]=clamp(hsv[i]+.02*n)}
   color=fromHSV(hsv);updateColor()}
 }
 setColor(color)
}
const previewCache=new Map();
function previewKey(key,mini,b){
 return [key,mini,b.opacity,b.hardness,b.pressureMin,b.pressureCurve,b.spacing,b.angle,b.scatter,b.follow,b.stamp,b.sizeJitter,b.inkJitter,b.rotationJitter].join('|')
}
function previewStroke(key,mini=false,config=null){
 const sig=previewKey(key,mini,config||brushes[key]),hit=previewCache.get(sig);
 if(hit)return copyCanvas(hit);

 const c=canvas(mini?112:270,mini?54:84),g=context(c),en=new InkEngine(c.width,c.height);
 const t=mini?.54:1,b=config||brushes[key];
 const size=b.stamp?43*t:({pen:29,liner:9,ink:38,calligraphy:42,pixel:13,marker:43,pencil:22,chalk:39,charcoal:38,rake:42,gouache:47,wash:48,airbrush:65,spray:48,splatter:54,halftone:48,stitch:18,beads:14,spark:39,leaf:40,grass:46,flower:43})[key]*t;
 const cfg={...b,tool:'brush',preset:key,color:'#222949',seed:314,pressure:true,smoothing:.06,opacity:Math.max(.52,b.opacity),size};
 for(let i=0;i<=80;i++){
  const u=i/80,p={x:14*t+u*(c.width-28*t),y:c.height*(.52+.208*Math.cos(u*5.28+.35)),p:.17+.83*Math.sin(u*Math.PI)**.75,pen:true,t:i*4};
  if(!i)en.begin(g,cfg,p);else en.move(p)
 }en.end();
 if(previewCache.size>=64)previewCache.delete(previewCache.keys().next().value);
 previewCache.set(sig,c);return copyCanvas(c)
}
// Render available brush cards in small idle batches. A library opened
// immediately on startup prioritizes on-screen cards and stays interactive.
const idleJob=window.requestIdleCallback?.bind(window)||((fn)=>setTimeout(()=>fn({timeRemaining:()=>8}),33));
function warmPreviews(){
 const keys=Object.keys(presets);
 function next(deadline){
  if(!gesture&&!busy&&!document.hidden){
   const t=performance.now();
   while(keys.length&&deadline.timeRemaining()>2&&performance.now()-t<8){
    const k=keys.shift();
    if(!previewCache.has(previewKey(k,false,brushes[k])))previewStroke(k)
   }
  }
  if(keys.length){
   if(gesture||busy||document.hidden)setTimeout(()=>idleJob(next),250);
   else idleJob(next)
  }
 }
 idleJob(next)
}
const savedBrushKey='soratelier.myBrushes.1';
let customBrushes=[];
try{
 const entries=JSON.parse(localStorage.getItem(savedBrushKey)||'[]');
 customBrushes=entries.filter(e=>e&&Object.hasOwn(presets,e.kind)&&typeof e.name==='string'&&typeof e.id==='string'&&e.settings&&
 ['size','smoothing','opacity','hardness'].every(k=>Number.isFinite(e.settings[k]))&&e.settings.size>0&&e.settings.size<=350&&(!e.settings.stamp||TipLab.decodeStamp(e.settings.stamp))).slice(0,32)
}catch{}
function persistBrushes(){
 try{localStorage.setItem(savedBrushKey,JSON.stringify(customBrushes));return true}
 catch{toast('Brush retained for this session only. Browser storage is unavailable.');return false}
}
function choosePreset(key,custom=null){
 if(brushes[preset]?.custom&&preset!==key)brushes[preset]=TipLab.defaults(preset);
 preset=key;customId=custom?.id||null;
 if(custom){brushes[key]={...TipLab.defaults(key),...custom.settings,custom:true};pressure=custom.pressure!==false}
 else if(brushes[key].custom)brushes[key]=TipLab.defaults(key);
 setTool('brush')
}
function saveBrush(){
 const key=preset,s={...brushes[key],custom:true};
 modal('Save brush preset',field('Brush name','brushName','text','')+'<p class="note">Tip, spacing, size, opacity, stabilizer and pen settings are saved on this device.</p>','Save brush',()=>{
   const name=$('brushName').value.trim();
   if(!name)throw Error('Give your brush a name.');
   if(customBrushes.length>=32)throw Error('Remove a saved brush before adding another.');
   if(customBrushes.some(e=>e.name.toLowerCase()===name.toLowerCase()))throw Error('Choose a different brush name.');
   const c={name,id:Date.now().toString(),kind:key,settings:s,pressure};
   customBrushes.unshift(c);if(persistBrushes())toast('Saved '+name+' in the brush library');choosePreset(key,c)
 },'brushName');
 $('brushName').maxLength=26;$('brushName').value=presets[key][0]+' '+(customBrushes.length+1);$('brushName').select()
}
let lastShelf='All';
function brushMenu(b){floating(b,p=>{
 p.className='library';
 const header=node('div','popTitle'),tabs=node('div','shelves'),grid=node('div','tipGrid'),search=node('input'),bar=node('div','librarySearch'),total=node('small','');
 search.type='search';search.id='brushSearch';search.placeholder='Find a brush';search.setAttribute('aria-label','Find a brush');search.autocomplete='off';
 bar.innerHTML=ic('search',16);bar.append(search);
 header.append(node('strong','','Brush library'),total,bar,btn('plus','Create brush',()=>BrushLab.open(),'createBrush','Create','primary',15),btn('x','Close library',closePop,'','','',16));
 p.append(header,tabs,grid);
 let group=lastShelf==='Saved'&&!customBrushes.length?'All':lastShelf;
 const cards=[];
 function card(key,c=null){
  const name=c?c.name:presets[key][0],active=tool==='brush'&&(c?customId===c.id:!customId&&preset===key);
  const group=c?'Saved':TipLab.groups.find(([g,a])=>a.includes(key))[0];
  const box=node('div','tipBox'),pick=btn('',name,()=>choosePreset(key,c),c?'custom-'+c.id:'preset-'+key,name,'brushItem '+(active?'active':''));
  pick.setAttribute('aria-pressed',active);
  const preview=canvas(270,84);pick.append(preview);box.append(pick);
  if(c?.settings.stamp)box.append(btn('pencil','Edit '+name,()=>BrushLab.open(c),'editBrush-'+c.id,'','editBrush',13));
  if(c)box.append(btn('x','Remove '+name,()=>modal('Remove saved brush?',node('p','',name),'Remove',()=>{
    customBrushes=customBrushes.filter(e=>e!==c);persistBrushes();
    if(customId===c.id){customId=null;brushes[c.kind]=TipLab.defaults(c.kind);options()}
  }),'','','removeBrush',13));
  cards.push({group,box,preview,key,config:c?.settings||(brushes[key].custom?TipLab.defaults(key):null),name:(name+' '+group+' '+presets[key][0]+' '+key).toLowerCase(),active});grid.append(box)
 }
 for(const c of customBrushes)card(c.kind,c);
 for(const [,keys] of TipLab.groups)for(const key of keys)card(key);
 const empty=node('p','note','No brushes match. Try another name.');grid.append(empty);
 const groups=['All',...TipLab.groups.map(x=>x[0])];if(customBrushes.length)groups.push('Saved');
 for(const g of groups)tabs.append(btn('',g,()=>{lastShelf=group=g;search.value='';filter()},'shelf-'+g,g));
 let drawing=false;
 function previews(){
  if(pop.hidden||!grid.isConnected)return;
  const scrollTop=grid.scrollTop,low=scrollTop-80,high=scrollTop+grid.clientHeight+80;
  const visible=cards.filter(c=>!c.ready&&!c.box.hidden&&c.box.offsetTop-grid.offsetTop>=low&&c.box.offsetTop-grid.offsetTop<high);
  const t=performance.now();
  for(const c of visible){
    const src=previewStroke(c.key,false,c.config);context(c.preview).drawImage(src,0,0);c.ready=true;
    if(performance.now()-t>9){schedule();break}
  }
 }
 function schedule(){
  if(drawing)return;drawing=true;
  requestAnimationFrame(()=>{drawing=false;previews()})
 }
 grid.onscroll=schedule;
 function filter(initial=false){
  const q=search.value.trim().toLowerCase();let n=0;
  for(const b of tabs.children){const on=b.id==='shelf-'+(q?'All':group);b.classList.toggle('active',on);b.setAttribute('aria-pressed',on)}
  for(const c of cards){
    c.box.hidden=q?!c.name.includes(q):group!=='All'&&group!==c.group;
    if(!c.box.hidden)n++
  }
  empty.hidden=!!n;total.textContent=n;grid.scrollTop=0;
  if(initial){
   const active=cards.find(c=>c.active&&!c.box.hidden);
   if(active)grid.scrollTop=Math.max(0,active.box.offsetTop-grid.offsetTop-grid.clientHeight/2+38)
  }
  previews()
 }
 search.oninput=()=>filter();
 search.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();grid.querySelector('.tipBox:not([hidden]) .brushItem')?.click()}};
 filter(true)
},512)}
function toggleLabel(title,val,fn){
 const l=node('label'),i=node('input');i.type='checkbox';i.checked=val;i.onchange=()=>fn(i.checked);l.append(i,title);return l
}
function tuneMenu(b){floating(b,p=>{
 const s=brush(),wrap=node('div','tune'),wet=isWet(),tip=tool==='brush'&&(!!s.stamp||!!presets[preset][5]&&preset!=='pixel');
 const title=node('div','popTitle');
 title.append(node('strong','',wet?toolNames[tool][0]+' settings':'Brush settings'),btn('x','Close settings',closePop,'','','',16));p.append(title,wrap);
 wrap.append(slider('Stabilizer','smooth',Math.round(s.smoothing*100),0,100,'%',n=>s.smoothing=n/100));
 if(tool!=='brush'||preset!=='pixel')wrap.append(slider('Hardness','hard',Math.round(s.hardness*100),0,100,'%',n=>s.hardness=n/100));
 if(tip)wrap.append(slider('Spacing','spacing',+(s.spacing*100).toFixed(1),2,200,'%',n=>s.spacing=n/100,null,.1),
  slider('Angle','tipAngle',s.angle,-180,180,'°',n=>s.angle=n),
  slider('Scatter','scatter',Math.round(s.scatter*100),0,100,'%',n=>s.scatter=n/100),
  toggleLabel('Turn with stroke',s.follow,v=>s.follow=v));
 wrap.append(toggleLabel('Pen pressure',pressure,v=>pressure=v),
  slider('Min. size','pressMin',Math.round((s.pressureMin??.08)*100),0,100,'%',n=>s.pressureMin=n/100),
  slider('Curve','curve',Math.round((s.pressureCurve??.8)*100),25,250,'%',n=>s.pressureCurve=n/100),
  toggleLabel('Draw with finger',fingers,v=>Phone.setFinger(v)),
  node('small','',wet?'Drag over paint on the selected layer. Use Copy visible to blend the whole image on a new layer.':'Use two fingers to zoom or pan. Hold Space to pan with a mouse.'));
 if(tool==='brush'){
     const existing=customBrushes.find(c=>c.id===customId&&c.settings.stamp);
   wrap.append(btn('pencil',existing?'Edit brush tip':'Create brush',()=>BrushLab.open(existing),'openBrushLab',existing?'Edit brush tip':'Create brush','outline'));
   wrap.append(btn('plus','Save as custom brush',saveBrush,'saveBrush','Save as custom brush','outline'));
  wrap.append(btn('reset','Reset tip to defaults',()=>{brushes[preset]=TipLab.defaults(preset);customId=null;setTool('brush')},'resetTip','Reset to defaults','',15))
 }
},300)}
function copyVisible(){
 if(busy||gesture||!moreLayer())return;
 const l=layer('Visible copy',compositeProject(P));
 structure(()=>{
   // A second translucent copy over a visible source would double the alpha.
   if(!P.background)for(const prior of P.layers)prior.visible=false;
   P.layers.push(l);P.active=P.layers.length-1;P.editMask=false
 },costLayer());scrollActive();
 toast(P.background?'Visible copy added. Blend here to keep the original layers intact.':'Visible copy added. Original layers are hidden to preserve transparency. Undo to restore.',4200)
}
function setTool(t){
 if(gesture||busy||Workshop.current)return;
 ArtTools.route(t);
 if(t!=='wand')Marquee.forget();
 if(t==='transform'){Workshop.start('transform');return}
 if(t==='drop'&&tool!=='drop')previousTool=tool;
 stopPlacing();tool=t;closePop();closeSide();for(const b of $('tools').querySelectorAll('[data-tool]')){b.classList.toggle('active',b.dataset.tool===t);b.setAttribute('aria-pressed',b.dataset.tool===t)}
 options();pointerIcon();ArtTools.display();Phone.selected()
}
function options(){
 const p=$('opts');p.replaceChildren();p.dataset.tool=tool;const hint=s=>p.append(node('span','optHint',s));
 if(ArtUI.controls(p))return;
 if(tool==='liquify')warpControls(p);
 else if(isStroke()){
   const s=brush(),wet=isWet(),name=tool==='brush'?(customBrushes.find(c=>c.id===customId)?.name||presets[preset][0]):toolNames[tool][0];
   const b=btn(tool==='brush'?'':tool,'Brush library',brushMenu,'presetName',name);
   if(tool==='brush')b.prepend(previewStroke(preset,true));b.insertAdjacentHTML('beforeend',ic('chevron',14));
   p.append(b,divider(),slider('Size','brushSize',s.size,wet?2:1,350,' px',n=>s.size=n),divider(),
    slider(wet?'Strength':'Opacity','brushAlpha',Math.round(s.opacity*100),1,100,'%',n=>s.opacity=n/100),divider(),btn('sliders',wet?name+' settings':'Brush settings',tuneMenu,'tune'));
   if(wet)p.append(btn('duplicate',P.background?'Copy the visible painting to a new layer for blending':'Copy the visible painting and hide originals to preserve transparency',copyVisible,'copyVisible','Copy visible','outline',15))
 }else if(tool==='bucket'){
   p.append(slider('Tolerance','tolerance',tolerance,0,255,'',n=>tolerance=n),slider('Opacity','fillOpacity',Math.round(fillOpacity*100),1,100,'%',n=>fillOpacity=n/100),toggleLabel('All layers',allLayers,n=>allLayers=n))
 }else if(Marquee.active(tool)){
   Marquee.controls(p)
 }else if(tool==='move'){
   hint(sel?'Drag selected pixels':'Drag the current layer');
   p.append(btn('transform','Free transform (Ctrl+T)',()=>Workshop.start('transform'),'freeTransform','Free transform','outline'),btn('flip','Flip current layer',()=>transformLayer('flip'),'','Flip'),btn('rotate','Rotate clockwise',()=>transformLayer('rotate'),'','Rotate'),btn('size','Scale layer',scaleLayer,'','Scale'))
 }else if(tool==='drop'){hint('Sample the visible painting');p.append(btn('drop','Return to drawing',()=>setTool(previousTool),'','Pick color · Esc to cancel'))}
 
 else if(tool==='hand'){p.append(btn('fit','Fit canvas',fit,'','Fit canvas'),btn('size','Actual size',()=>zoomAt(1),'','Actual size'))}
 else{
  if(tool!=='gradient')p.append(slider('Size','shapeSize',shape.size,1,250,' px',n=>shape.size=n));
  if(['rect','circle'].includes(tool))p.append(toggleLabel('Fill',shape.filled,v=>shape.filled=v));
  if(tool==='gradient')p.append(btn('swap','Swap gradient colors',swap,'','Swap colors'));
  p.append(slider('Opacity','shapeAlpha',Math.round(shape.opacity*100),1,100,'%',n=>shape.opacity=n/100))
 }
}
function initTools(){
 const box=$('tools');
 for(const [id,[name,key]] of Object.entries(toolNames)){
   if(['select','line','hand'].includes(id))box.append(node('hr'));
   const b=btn(id,id==='transform'?'Free transform (Ctrl+T or D)':name+' ('+key+')',()=>setTool(id),'tool-'+id);b.dataset.tool=id;b.setAttribute('aria-keyshortcuts',key);box.append(b)
 }
 const colors=node('div','colors');colors.append(btn('','Background color · swap (X)',swap,'backColor'),btn('','Foreground color',()=>{if(innerWidth<=850)openSide();else{$('hex').focus();$('hex').select()}},'frontColor'));
 box.append(node('hr'),colors,btn('swap','Swap colors (X)',swap,'switchColor'),node('div','spacer'),btn('keyboard','Keyboard shortcuts (?)',help,'keys'));
 $('viewbar').append(btn('minus','Zoom out',()=>zoomAt(zoom/1.25),'zoomOut'),btn('','Actual size (1)',()=>zoomAt(1),'zoomNum','100%'),btn('plus','Zoom in',()=>zoomAt(zoom*1.25),'zoomIn'),divider(),btn('fit','Fit canvas (0)',fit,'fit'),btn('focus','Toggle canvas focus (Tab)',focusMode,'focus'))
}
function focusMode(){document.body.classList.toggle('focus');closeSide();closePop();requestAnimationFrame(fit)}
