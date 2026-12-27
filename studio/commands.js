function modal(title,body,label,submit,focus,extra){
 closePop();dialog.replaceChildren();
 const heading=node('div','heading');heading.append(node('h2','',title),btn('x','Close',()=>dialog.close()));
 const content=node('div','body');if(typeof body==='string')content.innerHTML=body;else content.append(body);
 const error=node('div','','');error.id='error';const actions=node('div','actions');
 const run=async()=>{
   if(go.disabled)return;go.disabled=true;
   try{if(!submit||await submit()!==false)dialog.close()}catch(e){error.textContent=e.message}finally{go.disabled=false}
 };
 const go=btn('',label,run,'accept',label,'primary');
 if(extra)actions.append(extra);if(submit)actions.append(btn('','Cancel',()=>dialog.close(),'cancel','Cancel','outline'));actions.append(go);
 dialog.append(heading,content,error,actions);dialog.onkeydown=e=>{if(e.key==='Enter'&&!e.repeat&&e.target.tagName==='INPUT'){e.preventDefault();run()}};
 if(!dialog.open)dialog.showModal();if(focus){const f=$(focus);f.focus();f.select?.()}
}
function message(title,s){const p=node('p','',s);p.style.whiteSpace='pre-line';modal(title,p,'OK')}
function guard(next){
 if(!dirty||Gallery.visible())return Gallery.leave(next);
 const b=btn('','Save first',async()=>{
  try{if(await saveFile('sora')){dialog.close();await Gallery.leave(next)}}catch(e){$('error').textContent=e.message}
 },'saveFirst','Save first','outline');
 modal('Replace this canvas?','<p>Your painting stays in My paintings on this computer. Choose Save first to write a separate .sora project file too.</p>','Replace',()=>{dialog.close();setTimeout(()=>Gallery.leave(next),0);return false},null,b)
}
function field(title,id,type,value,min=1,max=8192){
 return '<label class="field">'+title+'<input id="'+id+'" type="'+type+'" '+(type==='number'?'min="'+min+'" max="'+max+'"':'maxlength="100"')+' value="'+value+'"></label>'
}
function nameDialog(title,initial,done){
 modal(title,field('Name','nameEdit','text',''),'Rename',()=>{const v=$('nameEdit').value.trim();if(!v)throw Error('Enter a name.');done(v)},'nameEdit');$('nameEdit').value=initial;$('nameEdit').select()
}
function showNew(resize=false){
 const n=resize?LayerStack.planes(P):1;
 const w=resize?P.width:1600,h=resize?P.height:1200;
 modal(resize?'Resize painting':'New canvas',(resize?'':field('Project name','newName','text','Untitled'))+
 '<div class="fileRow">'+field('Width · px','newW','number',w)+field('Height · px','newH','number',h)+'</div><div class="presets" id="presets"></div>'+
 (resize?'<p class="note">Resamples all layers to the dimensions above.</p>':'<label><input id="transparent" type="checkbox">Transparent background</label><label><input id="asAnimation" type="checkbox">Frame animation</label>'),resize?'Resize':'Create canvas',()=>{
  const w=+$('newW').value,h=+$('newH').value;if(!canFit(w,h,n))throw Error('Use whole pixels from 1 to 8192, up to 16.7 MP per layer and 100 MP total.');
  if(!resize){useProject({width:w,height:h,name:$('newName').value.trim()||'Untitled',background:$('transparent').checked?null:'#ffffff',active:0,layers:[$('asAnimation').checked?{...layer('Frame 1',canvas(w,h)),hold:1}:layer('Layer 1',canvas(w,h))]},true);dirty=false}
  else{
   const area=costLayer()*n;
   const scale=c=>{const out=canvas(w,h),g=context(out);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);return out};
   structure(()=>{P.layers=P.layers.map(l=>{
     const v={...l};
     if(l.fx)v.fx=LayerFX.scaled(l.fx,Math.sqrt(w*h/(P.width*P.height)));
     if(l.drawing){v.drawing=ArtData.resize(l.drawing,w/P.width,h/P.height);v.canvas=ArtData.render(v.drawing,w,h)}
     else if(l.canvas)v.canvas=scale(l.canvas);if(l.mask)v.mask=scale(l.mask);return v
   });P.width=w;P.height=h},area+w*h*4*n)
  }
 },resize?'newW':'newName');
 for(const [name,a,b] of [['Square',1600,1600],['Portrait',1200,1600],['Landscape',1600,1200],['HD',1920,1080]])
 $('presets').append(btn('',name+' '+a+' × '+b,()=>{$('newW').value=a;$('newH').value=b},'',name,'outline'));
 $('presets').append(btn('swap','Swap width and height',()=>{const a=$('newW').value;$('newW').value=$('newH').value;$('newH').value=a}))
}
function scaleLayer(){modal('Scale layer',field('Scale around canvas center · %','pct','number',100,1,500)+'<p class="note">'+(ArtTools.drawing()?'Object coordinates stay editable beyond the page.':'Pixels outside the canvas will be cropped.')+' You can undo this change.</p>','Scale',()=>{
 const v=+$('pct').value;if(v<1||v>500)throw Error('Use a value from 1 to 500.');transformLayer('scale',v/100)
},'pct')}
function help(){
 modal('Soratelier 2.7 · Shortcuts','<div style="display:grid;grid-template-columns:1fr auto;gap:8px 12px">'+[
  ['Layer effects','Ctrl Shift F'],['Crop & extend','Ctrl Alt C'],['Studio kit','Ctrl Shift K'],['Vector / Text / Comic panels','N / T / C'],['Perspective ruler','O'],['Nudge / large nudge','Arrows / Shift + arrows'],['Brush / Eraser','B / E'],['Smudge / Blur','S / K'],['Lasso / Magic Wand','A / W'],['Free transform','Ctrl T or D'],['Liquify / Filters','Q / F'],['Invert selection','Ctrl Shift I'],['Symmetry / Timelapse','Y / P'],['Smaller / larger brush','[ / ]'],['Pick color / swap','I or Alt / X'],['Fill / Gradient','G / J'],['Line / Rectangle / Ellipse','L / R / U'],['Select / Move / Text','M / V / T'],['Pan / Fit / Actual size','Space / 0 / 1'],['Canvas focus','Tab'],['Undo / Redo','Ctrl Z / Ctrl Shift Z'],['New layer / Duplicate','Ctrl Shift N / Ctrl J'],['Group / Ungroup','Ctrl G / Ctrl Shift G'],['Select all / Deselect','Ctrl A / Ctrl D'],['Copy / Cut / Paste pixels','Ctrl C / X / V'],['My paintings','Ctrl Shift O'],['Preview animation','F9'],['Previous / next frame',', / .'],['Blank / duplicate frame','Alt N / Alt D'],['Reference image','Ctrl R'],['Save project / Open','Ctrl S / Ctrl O'],...(Device.desktop?[['Save project as…','Ctrl Alt S']]:[]),['Export PNG','Ctrl Shift S'],['Toggle dark mode','Ctrl Shift L']
 ].map(([a,b])=>'<span>'+a+'</span><kbd>'+b+'</kbd>').join('')+'</div><hr><p class="note">Use Create to start a vector layer, edit lettering, lay out a comic or set a perspective ruler. In Vector, use the pen for Bézier curves and the points tool to reshape a path. Click lettering with T to edit it. Select a panel to split it or paint inside it. Hold Ctrl as you start a stroke to ignore perspective. Save as .sora to keep objects editable. PSD and OpenRaster carry rendered layers.</p><p class="note">Use the folder and mask buttons above Layers. Drag into a folder or choose Move to folder. Paint black to hide and white to reveal on a mask. X swaps mask tones. Alt-click a mask to view it alone. Shift-click to switch it on or off. Brush library → Create opens the brush designer. File → Open Photoshop PSD imports a document. Export → Photoshop saves a layered copy.</p><p class="note">For a selection, hold Shift to add, Alt to subtract or both to intersect. In Free transform, drag corners to scale or hold Ctrl to distort. Enter applies a preview and Esc cancels it.</p><p class="note">Use the wheel or pinch to zoom. Shift constrains shapes. Drag layers to reorder or use the arrows. Double-click a layer name to rename it.</p><p class="note">Smudge and Blur use the selected layer. Copy visible makes a new layer for blending. Press Y for symmetry or P for Timelapse. Use File → Open symmetry study to try both.</p><p class="note">Recording starts automatically. A saved project can include earlier, hidden or undone work. In Timelapse, pause and clear the recording before sharing a project without its history.</p><p class="note">Use My paintings to browse locally saved projects. Save a layered .sora file to keep a backup or transfer a painting to another device. Choose Create → Frame animation to turn layers or folders into frames. F9 opens playback and export.</p>','Close')
}
function download(blob,name){
 const a=node('a');a.href=URL.createObjectURL(blob);a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),60000)
}
function toBlob(c,mime){return new Promise((resolve,reject)=>c.toBlob(blob=>blob?resolve(blob):reject(Error('Image encoding failed.')),mime,.96))}
async function saveFile(type,saveAs=false){
 if(gesture||busy)return;if(Perspective.editing)Perspective.endEdit();
 const rev=revision,p=snapshot();busy=true;let blob;
 const name=p.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,100)||'Painting';
 try{
  if(type==='sora')blob=await StudioFiles.encode(p,true);
  else if(type==='svg')blob=ArtSVG.layer(p);
  else if(type==='psd'){toast('Preparing layered Photoshop file…',30000);blob=await Photoshop.write(p)}
   else if(type==='ora')blob=await StudioFiles.exportORA(p,true);
  else{
    let target=type==='layer'?(LayerFX.active(A())&&!LayerStack.isMask()?LayerFX.view(A()):LayerStack.raw()):compositeProject({...p,background:type==='jpg'?'#ffffff':type==='alpha'?null:p.background});
    blob=await toBlob(target,type==='jpg'?'image/jpeg':'image/png')
  }
  const suffix={share:'.png',svg:'-layer-'+(p.active+1)+'.svg',layer:'-layer-'+(p.active+1)+'.png',alpha:'-transparent.png'}[type]||'.'+type;
  const written=await Device.save(blob,name+suffix,type,saveAs);if(!written)return false;if(type==='sora'&&rev===revision){dirty=false;explicit=rev}
  const filmNote=type==='sora'&&p.film?.frames.length>1?' · Timelapse included':type==='psd'&&p.layers.some(l=>l.drawing)?' · Objects exported as pixels':'';
   toast((Device.desktop?(type==='sora'?'Saved · ':'Exported · '):'Download started · ')+written+filmNote);
  if(type==='ora'){const w=StudioFiles.oraWarnings(p);if(w.length)message('OpenRaster export',w.join('\n'))}
  return true;
 }finally{busy=false}
}
function save(type='sora',saveAs=false){return saveFile(type,saveAs).catch(e=>message('Could not save',e.message))}
async function fromImage(file,asLayer){
 const img=await createImageBitmap(file);
 try{
   const w=img.width,h=img.height;
   if(!asLayer&&!canFit(w,h,1))throw Error('This image exceeds the 8192 px side or 16.7 MP canvas limit.');
   const l=layer(file.name.replace(/\.[^.]+$/,'')||'Image',canvas(asLayer?P.width:w,asLayer?P.height:h));
   const k=asLayer?Math.min(1,P.width/w,P.height/h):1;
   context(l.canvas).drawImage(img,Math.floor((l.canvas.width-w*k)/2),Math.floor((l.canvas.height-h*k)/2),w*k,h*k);
   if(asLayer)return l;
   return {name:l.name,width:w,height:h,layers:[l],background:null,active:0}
 }finally{img.close()}
}
async function readFile(file,asLayer=false,documentId=null){
 if(!file||busy||gesture)return;
 const load=async()=>{
  busy=true;toast('Opening '+file.name+'…',20000);
  try{
   if(asLayer){const l=await fromImage(file,true);busy=false;insertLayer(l);toast('Image added as a layer');return}
   let ext=file.name.split('.').pop().toLowerCase(),p;
   if(ext==='sora')p=await StudioFiles.decode(file);else if(ext==='ora')p=await StudioFiles.importORA(file);
   else if(ext==='psd')p=await Photoshop.read(file);
   else if(ext==='gif'||file.type==='image/gif')p=await GifReader.decode(file);
   else if(ext==='ipv')p=await StudioFiles.importIPV(file);else p=await fromImage(file,false);
   if(!canFit(p.width,p.height,LayerStack.planes(p))||p.layers.length>100)throw Error('Project exceeds the working canvas limits.');
   busy=false;useProject(p,true,null,p.recovered?null:documentId);dirty=ext==='ipv'||ext==='psd'||!!p.recovered;toast(p.recovered?'Painting recovered. Save a new copy to keep the original.':'Opened '+file.name,p.recovered?6500:2350)
  }catch(e){toast('');message('Could not open this file',e.message||'Unsupported file.')}finally{busy=false}
 };
 if(asLayer)return load();return guard(load)
}
function fileItems(){return [
 ['My paintings',Gallery.home,'Ctrl Shift O','gallery'],
 ['New canvas',()=>guard(()=>showNew()),'Ctrl N','file'],['Open project or image',()=>Device.pick('open'),'Ctrl O','folder'],
 ['Open Photoshop PSD',()=>Device.pick('psd'),'','layers'],
 ['Import image as layer',()=>Device.pick('layer'),'','image'],null,['Save project (.sora)',()=>save(),'Ctrl S','save'],...(Device.desktop?[['Save project as…',()=>save('sora',true),'Ctrl Alt S','save']]:[]),
 ['Studio kit',StudioKit.open,'⇧ Ctrl K','kit'],['Export PNG',()=>save('png'),'⇧ Ctrl S','export'],null,['Open animation study',()=>guard(()=>useProject(Pond.make(),true)),'','film'],['Open sample painting',()=>guard(()=>useProject(demoProject(),true)),'','palette'],
 ['Open symmetry study',()=>guard(openStudy),'','kaleido'],['Open comic study',()=>guard(openComicStudy),'','panels']
]}
function editItems(){return [
 ['Undo',()=>travel(true),'Ctrl Z','undo',!undoList.length],['Redo',()=>travel(false),'⇧ Ctrl Z','redo',!redoList.length],null,
 ['Lasso',()=>setTool('lasso'),'A','lasso'],['Magic Wand',()=>setTool('wand'),'W','wand'],
 ['Select all',()=>selectRect(full()),'Ctrl A','select'],['Invert selection',Marquee.invert,'Ctrl ⇧ I','invertSel',!sel],['Deselect',()=>selectRect(null),'Ctrl D','x',!sel],null,
 ['Free transform',()=>Workshop.start('transform'),'Ctrl T','transform'],['Liquify',()=>setTool('liquify'),'Q','liquify'],['Filters',()=>Workshop.start('filters'),'F','filters'],null,
 ['Cut pixels',()=>copyPixels(true),'Ctrl X'],['Copy pixels',()=>copyPixels(),'Ctrl C'],['Paste as layer',pastePixels,'Ctrl V','',!clipboard],
 [sel?'Clear selected pixels':'Clear layer',clearPixels,'Del','eraser']
]}
function createItems(){
 const type=(balloon='none')=>Lettering.open({x:P.width/2,y:P.height/2},null,balloon);
 return [
  ['Layer effects',ColorStudio.effects,'⇧ Ctrl F','fx'],['Frame animation',Frames.make,'','film'],['Reference image',Reference.menu,'Ctrl R','image'],
  ['New vector layer',ArtTools.addVector,'N','vector'],['Editable text',()=>type(),'T','text'],['Speech balloon',()=>type('speech'),'','balloon'],
  ['Comic panels',Comics.open,'C','panels'],null,['Perspective ruler',()=>Perspective.menuAt(),'O','perspective']
 ]
}
function canvasItems(){return [
 ['Crop & extend',Reframe.open,'Ctrl Alt C','crop'],
 ['Resize painting',()=>showNew(true),'','size'],[P.background?'Transparent paper':'White paper',()=>structure(()=>P.background=P.background?null:'#ffffff'),'','alpha'],
 ['Symmetry',()=>symmetryMenu($('symmetry')),'Y','symmetry'],['Timelapse',openReplay,'P','play'],null,['Fit canvas',fit,'0','fit'],['Actual size',()=>zoomAt(1),'1','size'],['Canvas focus',focusMode,'Tab','focus'],null,['Appearance',Appearance.open,'','appearance'],['Drawing preferences',Desk.settings,'','sliders'],['Keyboard shortcuts',help,'?','keyboard']
]}
function exportItems(){return [
 ...(Frames.has()?[['Animation · GIF, video & sheet',Frames.preview,'F9','film'],null]:[]),
 ['PNG image',()=>save('png'),'','image'],...(Device.desktop?[['Share PNG…',()=>save('share',true),'','share']]:[]),['Transparent PNG',()=>save('alpha'),'','alpha'],['JPEG image',()=>save('jpg'),'','image'],['Current layer PNG',()=>save('layer'),'','layers'],...(A().drawing?[['Current layer SVG',()=>save('svg'),'','vector']]:[]),['Timelapse video',openReplay,'P','play'],null,['Photoshop (.psd)',()=>save('psd'),'','layers'],['OpenRaster (.ora)',()=>save('ora'),'','layers'],['Soratelier (.sora)',()=>save(),'','save']
]}
function headerUI(){
 $('nav').append(btn('menu','Menu',b=>menu(b,[...fileItems(),null,...createItems(),null,...editItems(),null,...canvasItems()]),'mobileMenu'));
 for(const [title,list] of [['File',fileItems],['Edit',editItems],['Canvas',canvasItems],['Create',createItems]])$('nav').append(btn('',title,b=>menu(b,list()),'nav'+title,title));
 $('nav').append(btn('','Filters (F)',()=>Workshop.start('filters'),'navFilters','Filters'));
 $('nameIcon').innerHTML=ic('pencil',13);$('title').onclick=()=>nameDialog('Rename project',P.name,v=>structure(()=>P.name=v));
 const ex=btn('export','Export',b=>menu(b,exportItems()),'export','Export','primary',17);
 ex.insertAdjacentHTML('beforeend',ic('chevron',14));
 const replay=btn('play','Timelapse (P)',openReplay,'replayBtn','Timelapse','',17),count=node('span','counter');count.id='replayCount';replay.append(count);
 $('headBtns').append(btn('perspective','Perspective ruler (O)',Perspective.menuAt,'perspective'),btn('symmetry','Symmetry (Y)',symmetryMenu,'symmetry','Symmetry','',17),replay,divider(),btn('undo','Undo (Ctrl+Z)',()=>travel(true),'undo'),btn('redo','Redo (Ctrl+Shift+Z)',()=>travel(false),'redo'),divider(),
  btn('layers','Color and layers',()=>openSide('layers'),'mobileLayers'),btn('save','Save project (Ctrl+S)',()=>save(),'save','Save','outline',17),ex);
 for(const id of ['openFile','openPSD','importFile'])$(id).onchange=e=>{const f=e.target.files[0];e.target.value='';readFile(f,id==='importFile')};
 document.addEventListener('pointerdown',e=>{if(!pop.hidden&&!pop.contains(e.target)&&!pop.anchor?.contains(e.target))closePop()},true);
 $('shade').onclick=closeSide;document.querySelector('#colorPanel .mobileClose').onclick=closeSide;
 document.querySelector('#colorPanel .mobileClose').innerHTML=ic('x');
 window.addEventListener('dragover',e=>{e.preventDefault();if(layerDrag==null&&e.dataTransfer.types.includes('Files'))document.body.classList.add('drag')});
 window.addEventListener('dragleave',e=>{if(!e.relatedTarget)document.body.classList.remove('drag')});
 window.addEventListener('drop',e=>{e.preventDefault();document.body.classList.remove('drag');if(!dialog.open&&!$('replay').open&&!Workshop.current)readFile(e.dataTransfer.files[0])})
}
