const Phone=(()=>{
 const wide=()=>matchMedia('(min-width:960px) and (min-height:600px)').matches;
 const sideDock=()=>innerWidth>=520&&innerHeight<595;
 const undoBudget=(navigator.deviceMemory>=6?108:68)*1024*1024;
 const defaults={finger:true,gestures:true,picker:true};
 let prefs=defaults,sw=0,sh=0;
 try{prefs={...defaults,...JSON.parse(localStorage.getItem('Soratelier.mobile')||'{}')}}catch{}
 function store(){try{localStorage.setItem('Soratelier.mobile',JSON.stringify(prefs))}catch{}}
 function setFinger(value){fingers=prefs.finger=!!value;store();selected()}
 function margins(W,H,focus){
  const small=H<390;
  const art=!$('artActions').hidden&&['panels','vector','text'].includes(tool);
  if(focus)return {top:10,bottom:10,side:10};
  return {top:small&&sideDock()?11:55,bottom:small?10:art?60:25,side:small?19:Math.min(32,Math.max(12,Math.floor(W*.04)))}
 }
 function closedSide(){
  $('inspector').removeAttribute('data-panel');
  document.body.classList.remove('hasPanel')
 }
 function panel(name){
  document.body.classList.add('hasPanel');
  $('inspector').dataset.panel=name==='layers'?'layers':'color';
  if(name==='layers')requestAnimationFrame(scrollActive)
 }
 function saved(){
  const c=$('saveBadge');if(!c)return;
  c.textContent=savedLabel==='Autosaved'?'In gallery':savedLabel;
  c.classList.toggle('problem',savedLabel==='Save to file')
 }
 function guide(){
  modal('Drawing on Android',
    '<div class="touchGuide"><h3>Move around</h3><p>Pinch with two fingers to zoom. Move both fingers to pan. Tap the percentage to fit the canvas. The four corners button hides the controls.</p>'+
    '<h3>Appearance</h3><p>Tap the moon or sun next to the zoom controls or in My paintings. Choose Menu → File → Appearance to follow the device theme, change the accent or choose a canvas surround. These settings leave the painting unchanged.</p>'+
    '<h3>Paint</h3><p>Draw with a finger or a pressure-sensitive pen. Hold a finger still on the painting to pick a color. Tap the active Brush button to open the library. The sliders change size and opacity.</p>'+
    '<h3>Undo and redo</h3><p>Tap with two fingers to undo or three to redo. Use the buttons at the top for precise steps.</p>'+
    '<h3>Tools and layers</h3><p>Tools shows all drawing tools. Create opens text, balloons, vector layers, comic layouts and perspective. In Layers, select a row and use the arrows to reorder it. Tap its menu for more actions.</p>'+
    '<h3>Keep your paintings</h3><p>The gallery autosaves on this device. Use Export → Save editable project to keep a .sora file with layers and recorded changes. Uninstalling clears the gallery and saved brushes. The Android Back button closes the current panel or returns to the gallery.</p>'+
    '<h3>Animation</h3><p>Choose Frame animation in Create, or start with the Lily Pond study. You can also open a GIF as editable frames. Use + for a new frame, the overlapping circles for onion skin and the play button for preview and export. Tap the selected frame for timing and more options. Only the marked layers and folders change during playback.</p>'+
    '<h3>Reference and colors</h3><p>Choose Reference image in Create. Pinch to zoom and tap the image to pick a color. Open Colors to save swatches or extract a new palette. Tap a star in the brush library to keep a brush in Favorites.</p>'+
    '<h3>Move to Windows</h3><p>Open the .sora file in Soratelier 2.7 on Windows to keep the layers, animation timing and effects. Keep a copy before saving in an older app. Text uses available device fonts. PSD preserves layers and renders editable objects as pixels.</p>'+
    '<h3>Privacy</h3><p>Recording can include hidden or undone work. Pause and clear the timelapse before sharing a project without its history. Share PNG for just the visible painting.</p><small>Soratelier 2.7.0 for Android</small></div>','Done')
 }
 function settings(){
  const box=node('div','touchPrefs');box.append(Appearance.panel(true));
  for(const [key,title,description] of [
   ['finger','Draw with a finger','Turn off to draw with a pen and pan with your finger.'],
   ['gestures','Undo and redo taps','Two fingers undo, three redo. Pinch to zoom either way.'],
   ['picker','Hold to pick color','Hold still with a finger while using a paint tool.']
  ]){
   const row=node('label'),copy=node('div'),c=node('input');c.type='checkbox';c.id='pref-'+key;c.checked=prefs[key];
   c.onchange=()=>{if(key==='finger')setFinger(c.checked);else{prefs[key]=c.checked;store()}};
   copy.append(node('strong','',title),node('small','',description));row.append(copy,c);box.append(row)
  }
  modal('Drawing preferences',box,'Done')
 }
 function positionPopup(anchor){
  pop.scrollTop=0;
  if(!wide()||anchor.closest('#gallery,#dock')||pop.classList.contains('mobileSheet')){
   document.body.classList.add('hasShelf');pop.classList.add('fromPhone')
  }
 }
 function addHeading(p,title){
  const row=node('div','sheetHeading');
  row.append(node('strong','',title),btn('x','Close',closePop,'','','',20));p.append(row)
 }
 function tools(b){
  floating(b,p=>{
   p.className='mobileSheet toolbox';addHeading(p,'Tools');
   const items=node('div','toolGrid');
   const rows=['brush','eraser','smudge','blur','bucket','gradient','drop','liquify','select','lasso','wand','move','line','rect','circle','hand','vector','text','panels','transform'];
   const names={transform:'Transform',drop:'Picker',panels:'Panels',move:'Move',wand:'Wand'};
   for(const t of rows){
    const active=tool===t;
    const pick=btn(t,toolNames[t][0],()=>{closePop();setTool(t)},'pick-'+t,names[t]||toolNames[t][0],active?'active':'',23);
    pick.setAttribute('aria-pressed',active);items.append(pick)
   }
   p.append(items);
   const extras=node('div','toolExtras');
   for(const [icon,label,fn] of [['filters','Filters',()=>Workshop.start('filters')],['symmetry','Symmetry',()=>symmetryMenu($('dockTools'))],['perspective','Ruler',()=>Perspective.menuAt($('perspective'))]]){
    extras.append(btn(icon,label,()=>{closePop();fn()},'pick-'+icon,label,'outline',17))
   }
   p.append(extras)
  },430)
 }
 function section(b,tab='File'){
  floating(b,p=>{
   p.className='mobileSheet quickMenu';
   const tabs=node('div','menuTabs'),items=node('div','menuList');
   const menus={
    File:()=>[['My paintings',Gallery.home,'','gallery'],...fileItems().slice(0,7),null,['Export and share',()=>section($('export'),'Export'),'','export'],['Appearance',Appearance.open,'','appearance'],['Drawing preferences',settings,'','sliders'],['Touch guide',guide,'','help']],
    Create:()=>[...createItems(),['Symmetry',()=>symmetryMenu($('symmetry')),'','symmetry'],['Timelapse',openReplay,'','film']],
    Edit:editItems,
    Canvas:()=>[['Reference image',Reference.menu,'','image'],['Frame animation',Frames.make,'','film'],...canvasItems().slice(0,-1),['Touch guide',guide,'','help']],
    Export:()=>[['Save editable project (.sora)',()=>save('sora'),'','save'],['Share PNG',()=>save('png',true),'','share'],...(Frames.has()?[['Animation · GIF, video & sheet',Frames.preview,'','film']]:[]),null,...exportItems()]
   };
   p.append(tabs,items);
   const show=key=>{
    for(const child of tabs.children)child.classList.toggle('active',child.dataset.section===key);
    items.replaceChildren();items.scrollTop=0;
    for(const entry of menus[key]()){
     if(!entry){items.append(node('hr'));continue}
     const [label,fn,,symbol,disabled,cls]=entry;
     const item=btn(symbol||'right',label,()=>{closePop();fn()},'',label,'item '+(cls||''),19);
     item.disabled=!!disabled;items.append(item)
    }
    if(key==='Export')items.append(node('small','exportHint','Save .sora to keep vectors, text, panels, animation and the timelapse. PSD and OpenRaster contain rendered layers.'));
    if(key==='File'&&P)items.append(node('small','exportHint',P.width+' × '+P.height+' pixels · '+P.layers.length+(P.layers.length===1?' layer':' layers')));
    p.scrollTop=0
   };
   for(const k of Object.keys(menus)){
    const el=btn('',k,()=>show(k),'tab-'+k,k);el.dataset.section=k;tabs.append(el)
   }
   show(tab)
  },450)
 }
 function selected(){
  if(!$('dockTools'))return;
  const main=$('dockTools'),other=!['brush','eraser'].includes(tool);
  main.classList.toggle('active',other);
  main.innerHTML=ic(other?tool:'tools',23);
  const current=({panels:'Panels',move:'Move',drop:'Picker',wand:'Wand',transform:'Transform'})[tool]||toolNames[tool]?.[0]||'Tools';
  main.append(node('span','',other?current:'Tools'));
  for(const [id,t] of [['dockBrush','brush'],['dockErase','eraser']]){
   $(id).classList.toggle('active',t===tool);$(id).setAttribute('aria-pressed',t===tool)
  }
  main.setAttribute('aria-label','Tools · '+current);
  $('opts').scrollLeft=0;
  document.body.classList.toggle('penOnly',!fingers);
  if(P&&autoFit&&!Workshop.current)requestAnimationFrame(()=>{if(autoFit&&!gesture&&!Gallery.visible())fit()})
 }
 // Resizing for a software keyboard can leave a field behind the sticky footer.
 let focusFrame;
 function revealField(){
  cancelAnimationFrame(focusFrame);
  focusFrame=requestAnimationFrame(()=>{
   const el=document.activeElement;
   if(!dialog.open||!dialog.contains(el)||!el.matches('input:not([type=checkbox],[type=range]),textarea,select'))return;
   const q=el.getBoundingClientRect(),box=dialog.getBoundingClientRect();
   const top=box.top+14,end=Math.min(box.bottom,dialog.querySelector('.actions')?.getBoundingClientRect().top??innerHeight)-12;
   if(q.bottom>end||q.top<top){
    const center=top+Math.max(0,(end-top-q.height)*.45);
    dialog.scrollTop+=q.top-center
   }
  })
 }
 function setup(){
  Object.assign(glyphs,{
   share:'M12 15V3m-5 5 5-5 5 5M5 11H3v10h18V11h-2',
   gallery:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
   tools:'M3 20l5-1L21 6l-4-4L4 15zM14 5l4 4M3 6l3-3 4 4-3 3zM14 17l4-4 4 4-4 4z',
   help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2c-1 .8-2 1.1-2 2.8m0 3h.01'
  });
  Device.attach();fingers=prefs.finger;
  dialog.addEventListener('focusin',revealField);
  window.addEventListener('resize',revealField);
  const header=document.querySelector('header');
  const home=btn('gallery','My paintings',Gallery.home,'galleryBack','','',21);
  header.prepend(home);
  const badge=node('small');badge.id='saveBadge';$('title').append(badge);
  $('mobileMenu').onclick=()=>section($('mobileMenu'));
  $('export').onclick=()=>section($('export'),'Export');
  $('save').setAttribute('aria-label','Save .sora to Files');
  $('zoomNum').onclick=fit;$('zoomNum').setAttribute('aria-label','Fit canvas');
  $('zoomNum').title='Fit canvas';
  $('dock').before($('opts'));
  const swatch=btn('','Color',()=>{if(wide()){$('hex').focus();$('hex').select()}else openSide('color')},'dockColor','Color');
  const ring=node('span','inkRing');swatch.prepend(ring);
  const layers=btn('layers','Layers',()=>openSide('layers'),'dockLayers','Layers','',22);
  const count=node('i');layers.append(count);
  const layerCount=()=>{count.textContent=$('layerCount').textContent};
  new MutationObserver(layerCount).observe($('layerCount'),{childList:true,subtree:true,characterData:true});
  $('dock').append(btn('tools','Tools',tools,'dockTools','Tools','',22),
   btn('brush','Brush',b=>tool==='brush'?brushMenu(b):setTool('brush'),'dockBrush','Brush','',22),
   btn('eraser','Eraser',()=>setTool('eraser'),'dockErase','Eraser','',22),swatch,layers,
   btn('plus','Create',b=>section(b,'Create'),'dockCreate','Create','',22));
  const dim=node('div');dim.id='phoneDim';dim.onclick=closePop;pop.before(dim);
  $('colorPanel').append(btn('swap','Swap foreground and background',swap,'swapInk','Swap colors','outline'));
  document.body.style.setProperty('--inkColor',color);document.body.style.setProperty('--backInk',secondary);
  sw=innerWidth;sh=innerHeight;selected();
  window.addEventListener('keydown',e=>{
   if(e.key==='Escape'&&!dialog.open&&!$('replay').open&&!pop.hidden){
    e.stopImmediatePropagation();e.preventDefault();closePop()
   }
  },true);
  let frame;
  new ResizeObserver(()=>{
   cancelAnimationFrame(frame);
   frame=requestAnimationFrame(()=>{if(P&&!Gallery.visible()&&!gesture){if(autoFit)fit();if(wide())scrollActive()}})
  }).observe(stage);
  $('homeHelp')?.focus()
 }
 function resize(){
  const w=innerWidth,h=innerHeight,changed=Math.abs(w-sw)>16;
  const oldW=sw,oldH=sh;sw=w;sh=h;
  if(changed){closeSide();closePop();Touch.interrupt()}
  if(!P||Gallery.visible())return;
  if(autoFit)fit();
  else{
   if(changed){offsetX+=(w-oldW)*.5;offsetY+=(h-oldH)*.5}
   place()
  }
 }
 return {setup,resize,wide,sideDock,panel,closedSide,saved,margins,positionPopup,guide,settings,selected,tools,section,undoBudget,setFinger,prefs}
})();
