/* Private project gallery. Artwork, thumbnail and metadata are written
   together, so an interrupted write never replaces a complete painting. */
const Gallery=(()=>{
 const homeEl=$('gallery');
 const visible=()=>document.body.classList.contains('atHome');
 let database,slot=null,latest=-1,saving=null,opening=false,epoch=0;
 const stores=['cards','art'];
 const databaseOpen=()=>new Promise((ok,fail)=>{
  const r=indexedDB.open('Soratelier Gallery',1);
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
   try{request=action(transaction.objectStore('cards'),transaction.objectStore('art'))}
   catch(e){transaction.abort();fail(e);return}
   transaction.oncomplete=()=>ok(request?.result)
  })
 }
 const byId=id=>tx(false,(_,art)=>art.get(id));
 const cards=()=>tx(false,m=>m.getAll()).then(rows=>rows.sort((a,b)=>b.time-a.time));
 const put=(card,blob)=>tx(true,(m,art)=>{m.put(card,card.id);art.put(blob,card.id)});
 const remove=id=>tx(true,(m,art)=>{m.delete(id);art.delete(id)});
 const waitPaint=()=>new Promise(r=>requestAnimationFrame(()=>setTimeout(r,0)));
 function enter(key){
  clearTimeout(saveTimer);
  slot=key||Device.key();latest=-1;
  epoch++;
  document.body.classList.remove('atHome','focus');
  $('studioApp').inert=false;
  homeEl.hidden=true;homeEl.replaceChildren();
  scrollTo(0,0)
 }
 function loaded(){latest=revision;savedLabel='Autosaved';updateSaveState()}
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
   const item={id,name:P.name,width:P.width,height:P.height,layers:P.layers.length,
    time:Date.now(),image:thumb()};
   const data=await StudioFiles.encode(project,true);
   item.size=data.size;
   await put(item,data);
   if(slot===id&&P===project){
    latest=rev;
    if(rev===revision){savedLabel='Autosaved';updateSaveState()}
   }
   return true
  }catch(e){
   if(slot===id&&P===project){
    savedLabel='Save to file';updateSaveState();
    toast('Gallery save failed. Export a .sora copy to Files.',5200)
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
  if(visible()||!slot||!P||latest===revision){return next()}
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
   try{const ok=await saveFile('sora');if(ok){dialog.close();next()}}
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
    if(kind==='plane')openComicStudy();
    else if(kind==='harbour')useProject(demoProject(),true);
    else await openStudy()
   }catch(e){message('Could not open the study',e.message)}
   finally{opening=false;homeEl.classList.remove('opening')}
  })
 }
 async function openProject(card){
  if(opening||busy)return;
  opening=true;closePop();homeEl.classList.add('opening');
  $('homeProgress').textContent='Opening painting…';
  try{
   const data=await byId(card.id);
   if(!data)throw Error('No stored data for this painting.');
   const p=await StudioFiles.decode(data);
   if(!canFit(p.width,p.height,LayerStack.planes(p))||p.layers.length>100)throw Error('This project is too large for the mobile canvas.');
   if(p.recovered){p.name=(p.name+' · Recovered').slice(0,100);useProject(p,true)}
   else{useProject(p,false,card.id);loaded()}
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
   ['Duplicate',act(async()=>{
    const p=await StudioFiles.decode(await original());
    if(p.recovered)throw Error('Open the painting to recover its readable layers first.');
    p.name=(item.name.slice(0,92)+' copy').trim();
    const copy=await StudioFiles.encode(p);
    await put({...item,id:Device.key(),name:p.name,size:copy.size,time:Date.now()},copy);
    await render()
   }),'','duplicate'],
   ['Save .sora to Files',act(async()=>{const dest=await Device.save(await original(),name);if(dest)note('Saved '+dest)}),'','save'],
   null,['Delete from gallery',()=>{
    modal('Delete painting?',node('p','','“'+item.name+'” will be removed from this gallery. Copies in Files are kept.'),'Delete',async()=>{
     await remove(item.id);await render()
    });$('accept').className='danger'
   },'','trash',false,'danger']
  ])
 }
 async function render(){
  const ver=++epoch;
  let rows=[],err='';
  try{rows=await cards()}catch(e){err='Gallery storage unavailable. Use Export to keep a copy in Files.'}
  if(!visible()||ver!==epoch)return;
  homeEl.replaceChildren();
  const brand=node('div','homeBrand');
  brand.innerHTML=document.querySelector('header .brand').innerHTML;
  const heading=node('div','homeHead');
  heading.append(brand,btn('help','Touch guide',Phone.guide,'homeHelp','','homeIcon',22),
   btn('sliders','Drawing preferences',Phone.settings,'homeSettings','','homeIcon',22));
  const content=node('div','homeBody');
  const row=node('div','homeTitle');
  row.append(node('h1','','My paintings'),btn('folder','Open from Files',()=>Device.pick('open'),'pickFile','Open','outline',18),
   btn('plus','New canvas',()=>showNew(),'newPainting','New','primary',19));
  const feedback=node('p','localNote');feedback.id='homeNote';feedback.hidden=true;
  content.append(row,feedback);
  if(rows.length){
   const grid=node('div','projectGrid');
   for(const r of rows){
    const wrap=node('div','projectItem');
    const card=tile(r.image,r.name,r.width+' × '+r.height+' · '+r.layers+(r.layers===1?' layer':' layers'),()=>openProject(r),'project-'+r.id);
    const extra=btn('more','Options for '+r.name,b=>actions(b,r),'','','projectMore',20);
    wrap.append(card,extra);grid.append(wrap)
   }
   content.append(grid)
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
  studies.append(tile('@plane@','Air Mail','Comic panels, vector paths & text',()=>template('plane'),'samplePlane'),
    tile('@harbour@','Cape Solace','Layered painting',()=>template('harbour'),'sampleCape'),
    tile('@bloom@','Midnight Bloom','Symmetry & replay',()=>template('bloom'),'sampleBloom'));
  const title=node('div','studyHeading');
  title.append(node('h2','','Studio studies'),node('small','','Tap to edit a copy'));
  content.append(title,studies,node('p','homeFoot','Saved on this device. Export a .sora file to keep a separate copy.'));
  const progress=node('div','homeProgress');progress.id='homeProgress';progress.setAttribute('role','status');
  homeEl.append(heading,content,progress);if(err)note(err)
 }
 // Only run after the gallery transaction (or explicit save/discard).
 // Free full-size backing stores before decoding another multi-layer painting.
 function releaseDrawing(){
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
   slot=null;latest=-1;clearTimeout(saveTimer);clearTimeout(toastTimer);$('notify').hidden=true;
   releaseDrawing();
   await render()
  })
 }
 async function init(){
  await render();
  if(!window.CompressionStream||!window.DecompressionStream||!window.WeakRef)
    note('Update Android System WebView before drawing to enable project and timelapse saving.')
 }
 return {enter,home,visible,init,leave,autosave,loaded,openProject,render,cards,get key(){return slot},get opening(){return opening}}
})();
