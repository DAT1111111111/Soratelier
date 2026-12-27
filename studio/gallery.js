/* Private project gallery. Artwork, thumbnail and metadata are written
   together, so an interrupted write never replaces a complete painting. */
const Gallery=(()=>{
 const homeEl=$('gallery');
 let pinned=false,sort='recent';
 const visible=()=>document.body.classList.contains('atHome');
 let database,slot=null,latest=-1,saving=null,opening=false,epoch=0;
 const stores=['cards','art','session'];
 const databaseOpen=()=>new Promise((ok,fail)=>{
  const r=indexedDB.open('Soratelier Desktop Gallery',1);
  r.onupgradeneeded=()=>{for(const name of stores)if(!r.result.objectStoreNames.contains(name))r.result.createObjectStore(name)};
  r.onerror=()=>fail(r.error);r.onblocked=()=>fail(Error('Another window has the gallery open.'));
  r.onsuccess=()=>{database=r.result;database.onversionchange=()=>{database.close();database=null};ok()}
 });
 async function tx(write,action){
  if(!database)await databaseOpen();
  return new Promise((ok,fail)=>{
   const transaction=database.transaction(stores,write?'readwrite':'readonly');
   transaction.onabort=()=>fail(transaction.error||Error('Storage is unavailable.'));
   let request;
   try{request=action(transaction.objectStore('cards'),transaction.objectStore('art'),transaction.objectStore('session'))}
   catch(e){transaction.abort();fail(e);return}
   transaction.oncomplete=()=>ok(request?.result)
  })
 }
 const byId=id=>tx(false,(_,art)=>art.get(id));
 const cards=()=>tx(false,m=>m.getAll()).then(rows=>rows.sort((a,b)=>b.time-a.time));
 const put=(card,blob,active=false)=>tx(true,(m,art,s)=>{m.put(card,card.id);art.put(blob,card.id);if(active)s.put(card.id,'latest')});
 const remove=id=>tx(true,(m,art,s)=>{
  m.delete(id);art.delete(id);
  const req=s.get('latest');req.onsuccess=()=>{if(req.result===id)s.put(null,'latest')}
 });
 const waitPaint=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 function enter(key){
  clearTimeout(saveTimer);
  slot=key||Device.key();latest=-1;pinned=false;
  epoch++;
  document.body.classList.remove('atHome','focus');
  $('studioApp').inert=false;
  homeEl.hidden=true;homeEl.replaceChildren();
  scrollTo(0,0)
 }
 async function loaded(){
  latest=revision;savedLabel='Autosaved';updateSaveState();
  const id=slot;
  try{await tx(true,(_,a,s)=>s.put(id,'latest'))}
  catch{toast('Could not save the startup selection. Your painting is still in the gallery.')}
 }
 function thumb(){
  flushPaint();
  const scale=Math.min(1,512/Math.max(P.width,P.height));
  const c=canvas(Math.max(1,Math.round(scale*P.width)),Math.max(1,Math.round(scale*P.height)));
  const g=context(c);
  g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  g.imageSmoothingQuality='high';g.drawImage(surface,0,0,c.width,c.height);
  return c.toDataURL('image/webp',.86)
 }
 async function persist(){
  if(!P||!slot||latest===revision)return true;
  const project=P,id=slot,rev=revision;
  try{
   const item={id,name:P.name,width:P.width,height:P.height,layers:P.layers.length,frames:Frames.entries().length,pinned,
    time:Date.now(),image:thumb()};
   const data=await StudioFiles.encode(project,true);
   item.size=data.size;
   await put(item,data,true);
   if(slot===id&&P===project){
    latest=rev;
    if(rev===revision){savedLabel='Autosaved';updateSaveState()}
   }
   return true
  }catch(e){
   if(slot===id&&P===project){
    savedLabel='Save to file';updateSaveState();
    toast('Gallery save failed. Use Save to keep a .sora copy.',5200)
   }
   return false
  }
 }
 async function autosave(force=false){
  clearTimeout(saveTimer);
  if(!P||!slot||latest===revision)return true;
  if(gesture||pending){saveTimer=setTimeout(autosave,450);return false}
  if(saving){const ok=await saving;if(!ok||latest===revision)return ok;return autosave(force)}
  saving=persist();
  try{return await saving}
  finally{saving=null}
 }
 async function leave(next){
  if(visible()||!slot||!P||latest===revision)return next();
  if(gesture||busy||pending)return;
  busy=true;
  const rev=revision;
  try{
   const success=await autosave(true);
   if(!success||latest!==revision||rev!==revision){
    if(!success)failed(next);
    return
   }
  }finally{busy=false}
  return next()
 }
 function failed(next){
  const saveCopy=btn('save','Save a copy',async b=>{
   b.disabled=true;
   try{const ok=await saveFile('sora',true);if(ok){dialog.close();next()}}
   catch(e){$('error').textContent=e.message}
   finally{b.disabled=false}
  },'copyBeforeLeave','Save copy','primary');
  modal('Keep this drawing?','<p>Gallery storage is unavailable. Save a project file before leaving, or discard changes since the last autosave.</p>',
   'Discard',()=>{dialog.close();setTimeout(next,0);return false},null,saveCopy);
  $('accept').className='danger'
 }
 function note(text){const p=$('homeNote');if(p){p.textContent=text;p.hidden=!text}}
 function tile(image,title,detail,click,id){
  const el=btn('',title,click,id,'','coverCard');
  const img=node('img');img.loading='lazy';img.src=image;img.alt='';img.draggable=false;
  const caption=node('span','caption');
  caption.append(node('strong','',title),node('small','',detail));
  el.append(img,caption);return el
 }
 function template(kind){
  if(opening||busy)return;
  opening=true;closePop();homeEl.classList.add('opening');
  const text=$('homeProgress');if(text)text.textContent='Opening study…';
  waitPaint().then(async()=>{
   try{
    if(kind==='lantern')useProject(Lantern.make(),true);
    else if(kind==='pond')useProject(Pond.make(),true);
    else if(kind==='plane')openComicStudy();
    else if(kind==='harbour')useProject(demoProject(),true);
    else await openStudy()
   }catch(e){message('Could not open the study',e.message)}
   finally{opening=false;homeEl.classList.remove('opening')}
  })
 }
 async function openProject(card){
  if(opening||busy)return;
  if(P&&slot===card.id){resume();return}
  opening=true;closePop();homeEl.classList.add('opening');
  $('homeProgress').textContent='Opening painting…';
  try{
   const data=await byId(card.id);
   if(!data)throw Error('No stored data for this painting.');
   const p=await StudioFiles.decode(data);
   if(!canFit(p.width,p.height,LayerStack.planes(p))||p.layers.length>100)throw Error('This project is too large for the canvas.');
   if(p.recovered){p.name=(p.name+' · Recovered').slice(0,100);useProject(p,true)}
   else{useProject(p,false,card.id);pinned=!!card.pinned;await loaded()}
   requestAnimationFrame(fit)
  }catch(e){message('Could not open',e.message+' Your original is still in the gallery.')}
  finally{opening=false;homeEl.classList.remove('opening')}
 }
 function actions(b,item){
  const act=fn=>async()=>{try{await fn()}catch(e){message('Gallery',e.message)}};
  const name=item.name+'.sora';
  const original=async()=>{const blob=await byId(item.id);if(!blob)throw Error('Painting unavailable.');return blob};
  menu(b,[
   ['Open painting',()=>openProject(item),'','brush'],
   [item.pinned?'Unpin painting':'Pin to top',act(async()=>{
    await tx(true,m=>{
     const read=m.get(item.id);
     read.onsuccess=()=>{if(read.result)m.put({...read.result,pinned:!item.pinned},item.id)}
    });
    if(slot===item.id)pinned=!item.pinned;
    await render()
   }),'','star'],
   ['Duplicate',act(async()=>{
    const p=await StudioFiles.decode(await original());
    if(p.recovered)throw Error('Open the painting to recover its readable layers first.');
    p.name=(item.name.slice(0,92)+' copy').trim();
    const copy=await StudioFiles.encode(p);
    await put({...item,pinned:false,id:Device.key(),name:p.name,size:copy.size,time:Date.now()},copy);
    await render()
   }),'','duplicate'],
   ['Save a .sora copy',act(async()=>{const dest=await Device.save(await original(),name,'soraCopy');if(dest)note('Saved '+dest)}),'','save'],
   null,['Delete from gallery',()=>{
    modal('Delete painting?',node('p','','“'+item.name+'” will be removed from this gallery. Separate project files are kept.'),'Delete',async()=>{
     await remove(item.id);
     if(slot===item.id){
      clearTimeout(saveTimer);slot=null;latest=-1;dirty=false;Device.project(null);releaseDrawing()
     }
     await render()
    });$('accept').className='danger'
   },'','trash',false,'danger']
  ])
 }
 async function render(){
  const ver=++epoch;
  let rows=[],err='';
  try{rows=await cards()}catch(e){err='Gallery storage unavailable. Use Save to keep a project file.'}
  if(!visible()||ver!==epoch)return;
  homeEl.replaceChildren();
  const brand=node('div','homeBrand');
  brand.innerHTML=document.querySelector('header .brand').innerHTML.replaceAll('wing','homeWing');
  const heading=node('div','homeHead');
  heading.append(brand);
  if(P)heading.append(btn('back','Return to '+P.name+' (Esc)',resume,'returnPainting','Back to painting','outline'));
  heading.append(Appearance.switcher('homeTheme','homeIcon'),btn('help','Keyboard shortcuts',help,'homeHelp','','homeIcon',22),
   btn('sliders','Drawing preferences',Desk.settings,'homeSettings','','homeIcon',22));
  const content=node('div','homeBody');
  const row=node('div','homeTitle');
  row.append(node('h1','','My paintings'),btn('folder','Open a project or image',()=>Device.pick('open'),'pickFile','Open','outline',18),
   btn('plus','New canvas',()=>showNew(),'newPainting','New','primary',19));
  const feedback=node('p','localNote');feedback.id='homeNote';feedback.hidden=true;
  content.append(row,feedback);
  if(rows.length){
   const grid=node('div','projectGrid'),items=new Map(),controls=node('div','galleryTools');
   const filter=node('input'),order=node('select'),empty=node('p','localNote','No matching paintings.');
   filter.type='search';filter.id='searchArt';filter.placeholder='Find a painting';filter.setAttribute('aria-label',filter.placeholder);
   order.id='sortArt';order.setAttribute('aria-label','Gallery order');
   for(const [value,title] of [['recent','Recent'],['name','Name'],['size','File size'],['motion','Animations']])order.add(new Option(title,value));
   order.value=sort;
   const search=node('label');search.innerHTML=ic('search',18);search.append(filter);controls.append(search,order);
   function arrange(){
    const q=filter.value.trim().toLocaleLowerCase();sort=order.value;
    const list=rows.filter(r=>r.name.toLocaleLowerCase().includes(q)&&(sort!=='motion'||r.frames));
    list.sort((a,b)=>Number(!!b.pinned)-Number(!!a.pinned)||(sort==='name'?a.name.localeCompare(b.name):sort==='size'?b.size-a.size:b.time-a.time));
    grid.replaceChildren(...list.map(r=>items.get(r.id)));empty.hidden=list.length>0
   }
   filter.oninput=order.onchange=arrange;
   for(const r of rows){
    const wrap=node('div','projectItem');
    const info=r.frames?r.frames+(r.frames===1?' frame':' frames'):r.layers+(r.layers===1?' layer':' layers');
    const card=tile(r.image,r.name,r.width+' × '+r.height+' · '+info,()=>openProject(r),'project-'+r.id);
    if(r.pinned){const badge=node('i','galleryPin');badge.innerHTML=ic('star',15);badge.title='Pinned';card.append(badge)}
    const extra=btn('more','Options for '+r.name,b=>actions(b,r),'','','projectMore',20);
    wrap.append(card,extra);items.set(r.id,wrap)
   }
   content.append(controls);
   arrange();content.append(grid,empty)
  }else{
   const sizes=node('div','quickSizes');
   for(const [label,w,h] of [['Portrait',1200,1600],['Square',1440,1440],['Landscape',1600,1200]]){
    const b=btn('',label+' canvas',()=>{
     const day=new Date().toLocaleDateString(undefined,{day:'numeric',month:'short'});
     useProject({name:'Sketch · '+day,width:w,height:h,background:'#ffffff',active:0,
       layers:[layer('Layer 1',canvas(w,h))]},true)
    },'new-'+label,'','quickCanvas');
    const paper=node('i');paper.style.width=Math.round(30*w/Math.max(w,h))+'px';paper.style.height=Math.round(30*h/Math.max(w,h))+'px';
    const icon=node('span','paperIcon');icon.append(paper);b.append(icon,node('strong','',label),node('small','',w+' × '+h));sizes.append(b)
   }
   content.append(sizes)
  }
  const studies=node('div','studies');
  const pond=tile('@pond@','Lily Pond','Frame animation',()=>template('pond'),'samplePond');
  const movie=node('span','pondBadge');movie.innerHTML=ic('play',13)+' 2.5 s';pond.append(movie);
  studies.append(pond,tile('@plane@','Air Mail','Comic & lettering',()=>template('plane'),'samplePlane'),
    tile('@harbour@','Cape Solace','Layered painting',()=>template('harbour'),'sampleCape'),
    tile('@bloom@','Midnight Bloom','Symmetry & replay',()=>template('bloom'),'sampleBloom'));
  const title=node('div','studyHeading');
  title.append(node('h2','','Studio studies'),node('small','','Open any study to edit a copy'));
  const feature=btn('','Lantern Ferry',()=>template('lantern'),'sampleLantern','','lanternFeature');
  const art=node('img');art.src='@lantern@';art.alt='';art.draggable=false;
  const text=node('span','lanternInfo'),mark=node('small','', 'LAYER EFFECTS'),start=node('span','startStudy','Open study');
  start.insertAdjacentHTML('beforeend',ic('right',16));
  text.append(mark,node('b','','Lantern Ferry'),node('span','lanternDetail','Paint fireflies and change the glow of the lanterns across 10 editable layers.'),start);
  feature.append(art,text);
  content.append(title,feature,studies,node('p','homeFoot','Paintings are stored locally. Save a .sora file to back up your work or open it on another device.'));
  const progress=node('div','homeProgress');progress.id='homeProgress';progress.setAttribute('role','status');
  homeEl.append(heading,content,progress);if(err)note(err)
 }
 // Only run after the gallery transaction (or explicit save/discard).
 // Release the canvas only when deleting the active painting.
 function releaseDrawing(){
  Frames.stop();Reference.clear();
  if(!P)return;
  Touch.interrupt();Marquee.forget();LayerMasks.showOnly(false);
  if(renderFrame)cancelAnimationFrame(renderFrame);
  renderFrame=0;repaint=[];repaintAll=false;
  StudioFiles.releaseCache();StackRenderer.release();
  undoList=[];redoList=[];historyCost=0;sel=null;bitmap=null;
  ArtTools.state.tracked=null;ArtTools.state.chain=-1;
  engine=null;wetEngine=null;
  for(const c of [surface,$('selectionArt')]){c.width=1;c.height=1}
  for(const id of ['stack','opts','artActions','maskBar'])$(id)?.replaceChildren();
  if(!dialog.open){dialog.onkeydown=null;dialog.replaceChildren()}
  document.title='Soratelier';P=null
 }
 async function home(){
  if(busy||opening||gesture||Workshop.current||dialog.open||$('replay').open)return;
  closeSide();closePop();
  if(Perspective.editing)Perspective.endEdit();
  if(placing)stopPlacing();
  await leave(async()=>{
   document.body.classList.add('atHome');
   $('studioApp').inert=true;homeEl.hidden=false;homeEl.scrollTop=0;
   clearTimeout(saveTimer);clearTimeout(toastTimer);$('notify').hidden=true;
   document.body.classList.remove('focus');document.title='My paintings • Soratelier';
   await render()
  })
 }
 function resume(){
  if(!P||busy||opening||dialog.open)return;
  closePop();epoch++;homeEl.hidden=true;homeEl.replaceChildren();
  document.body.classList.remove('atHome');$('studioApp').inert=false;
  document.title=P.name+' • Soratelier';
  if(autoFit)fit();else{drawSelection();drawRuler()}
 }
 async function init(){
  // The old single-slot database remains untouched. A successful migration
  // commits a new gallery item and the startup key in the same transaction.
  let notice='';
  try{
   const last=await tx(false,(_,a,s)=>s.get('latest'));
   if(last===undefined){
    const old=await StudioFiles.loadLocal();
    if(old){
     useProject(old,false);savedLabel='Saving…';updateSaveState();
     if(await autosave(true))toast('Previous autosave added to My paintings.',3800);
     return
    }
   }else{
    const all=await cards(),card=all.find(c=>c.id===last)||all[0];
    if(card){
     const data=await byId(card.id),p=await StudioFiles.decode(data);
     if(p.recovered){p.name=(p.name+' · Recovered').slice(0,100);useProject(p,true);dirty=true}
     else{useProject(p,false,card.id);pinned=!!card.pinned;await loaded()}
     return
    }
   }
  }catch(e){notice='Previous session unavailable. Open My paintings or a saved .sora file.'}
  useProject(demoProject(),false);latest=revision;savedLabel='Ready';updateSaveState();
  if(notice)toast(notice,6500)
 }
 return {enter,home,resume,visible,init,leave,autosave,loaded,openProject,render,cards,get key(){return slot},get opening(){return opening}}
})();
