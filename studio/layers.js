let layerDrag=null,opacityBefore=null;
function chooseLayer(index,mask=false){
 if(gesture||busy||Workshop.current||!P.layers[index])return;
 const m=!!mask&&!!P.layers[index].mask;
 const revealed=Frames.select(index);
 if(!revealed&&index===P.active&&m===LayerStack.isMask())return;
 Marquee.forget();P.active=index;P.editMask=m;LayerStack.showParents();layersUI();scrollActive();
 if(m&&['vector','panels','text'].includes(tool))setTool('brush');
 if(m&&A().maskDisabled)toast('Mask disabled. Tap Mask options to enable it.');
 if(['move','vector','text','panels'].includes(tool))options()
}
function scrollActive(){document.querySelector('#stack .selected')?.scrollIntoView({block:'nearest'})}
const thumbs=new WeakMap();
function invalidateLayer(c,areas){if(!c)return;LayerFX.invalidate(c,areas);StudioFiles.invalidate(c);thumbs.delete(c);Frames.invalidate(c)}
function renderThumb(c,src){
 if(!c||!src)return;
 let img=thumbs.get(src);
 if(!img||img.width!==c.width||img.height!==c.height){
   img=canvas(c.width,c.height);
   const g=context(img);g.imageSmoothingQuality='high';g.drawImage(src,0,0,img.width,img.height);thumbs.set(src,img)
 }
 const g=context(c);g.globalCompositeOperation='copy';g.drawImage(img,0,0)
}
function refreshThumb(i){
 const l=P.layers[i];if(!l)return;
 Frames.refresh(i);renderThumb($('thumb'+i),LayerFX.view(l));renderThumb($('maskThumb'+i),l.mask)
}
function folderOpen(index){
 if(gesture||busy)return;
 const l=P.layers[index];if(!l.folder)return;
 const n=LayerStack.tree().nodes[index];
 if(!l.closed&&LayerStack.descendants(n).some(a=>a.i===P.active)&&P.active!==index){P.active=index;P.editMask=false}
 l.closed=!l.closed;layersUI();if(P.active===index)scrollActive()
}
function layerThumb(l,index,mask=false){
 const holder=node('div','thumb'+(mask?' maskThumb':' paintThumb'));
 if(mask&&l.maskDisabled)holder.classList.add('disabledMask');
 if(l.mask&&P.active===index&&mask===LayerStack.isMask())holder.classList.add('target');
 const text=mask?'Edit mask of '+l.name:'Edit '+l.name;
 holder.title=mask?'Edit mask · Alt-click to view alone · Shift-click to toggle · Right-click for options':text;
 holder.tabIndex=0;holder.setAttribute('role','button');holder.setAttribute('aria-label',text);
 holder.onclick=e=>{
   e.stopPropagation();chooseLayer(index,mask);
   if(mask&&e.shiftKey&&P.active===index)LayerMasks.toggle()
   else if(mask&&e.altKey&&P.active===index)LayerMasks.showOnly()
 };
 holder.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();holder.click()}};
 if(mask)holder.oncontextmenu=e=>{
   e.preventDefault();e.stopPropagation();chooseLayer(index,true);LayerMasks.menuAt($('maskThumb'+index).parentElement)
 };
 if(l.folder&&!mask)holder.innerHTML=ic(l.closed?'folder':'folderOpen',21);
 else{
   const z=96/Math.max(P.width,P.height),c=canvas(Math.max(1,Math.round(P.width*z)),Math.max(1,Math.round(P.height*z)));
   c.id=(mask?'maskThumb':'thumb')+index;holder.append(c);
   if(!mask&&l.fx){const flag=node('i','styleBadge'+(l.fx.enabled?'':' muted'),'fx');holder.append(flag)}
   if(!mask&&l.drawing){
     const badge=node('i','artBadge');badge.innerHTML=ic(ArtData.typeIcons[l.drawing.kind],12);holder.append(badge);
     holder.ondblclick=e=>{e.stopPropagation();chooseLayer(index);if(P.active===index)ArtTools.edit(true)}
   }
 }
 return holder
}
const modeTitle=l=>l.blend==='pass-through'?'Pass through':modes[l.blend]||'Normal';
function layersUI(){
 const tree=LayerStack.tree(),active=tree.nodes[P.active],siblings=active.parent.kids,at=siblings.indexOf(active);
 const stack=$('stack'),old=stack.scrollTop;stack.replaceChildren();
 $('layerCount').textContent=P.layers.length;
 const select=$('blend'),pass=select.querySelector('option[value="pass-through"]');
 if(A().folder&&!pass)select.add(new Option('Pass through','pass-through'),0);
 if(!A().folder&&pass)pass.remove();
 select.value=A().blend;
 for(const id of ['clip','locked','alphaLock']){
   $(id).classList.toggle('active',!!A()[id]);$(id).setAttribute('aria-pressed',!!A()[id])
 }
 $('clip').disabled=at===0||!!A().hold||!!siblings[at-1]?.l.hold;$('locked').innerHTML=ic(A().locked?'lock':'unlock',17);
 $('alphaLock').disabled=!!(A().folder||A().drawing)||LayerStack.isMask();
 $('merge').disabled=A().folder?!canBake(active):!canMerge();
 $('merge').title=A().folder?'Merge folder':'Merge down (Ctrl+E)';
 $('delete').disabled=!canRemove(active);$('higher').disabled=at===siblings.length-1;$('lower').disabled=at===0;
 $('layerAlpha').sync(Math.round(A().opacity*100));
 const addMask=$('newMask');
 addMask.classList.toggle('active',!!A().mask);
 addMask.title=A().mask?'Mask options':sel?'Add mask from selection':'Add layer mask';
 addMask.setAttribute('aria-label',addMask.title);
 LayerMasks.controls();ArtTools.display();
 function rows(nodes,muted=false){
   for(let j=nodes.length-1;j>=0;j--){
     const n=nodes[j],i=n.i,l=n.l;
     const row=node('div','layer'+(P.active===i?' selected':'')+(l.visible&&!muted?'':' off')+(l.clip?' clip':'')+(n.kids?' folderRow':'')+(l.mask?' maskedRow':''));
     row.dataset.index=i;row.dataset.depth=n.d;row.style.setProperty('--indent',Math.min(5,n.d)*10+'px');
     row.draggable=true;row.tabIndex=0;row.setAttribute('role','group');row.setAttribute('aria-label',l.name);
     row.onclick=()=>chooseLayer(i);
     row.onkeydown=e=>{if(e.target!==row)return;if(e.key==='Enter')chooseLayer(i);if(l.folder&&((l.closed&&e.key==='ArrowRight')||(!l.closed&&e.key==='ArrowLeft'))){e.preventDefault();folderOpen(i)}};
     function showOptions(){
       if(P.active!==i)chooseLayer(i);
       const target=stack.querySelector('.selected .rowMore')||$('layerMenu');layerMenu(target)
     }
     row.oncontextmenu=e=>{e.preventDefault();showOptions()};
     const zone=e=>{const r=row.getBoundingClientRect(),y=(e.clientY-r.top)/r.height;return n.kids&&y>.22&&y<.78?'in':y<.5?'top':'bot'};
     const reset=()=>row.classList.remove('targettop','targetbot','targetin');
     row.ondragstart=e=>{if(busy||gesture){e.preventDefault();return}layerDrag=i;e.dataTransfer.effectAllowed='move';e.dataTransfer.setData('text/plain','layer-'+i)};
     row.ondragover=e=>{if(layerDrag==null)return;e.preventDefault();reset();if(layerDrag!==i)row.classList.add('target'+zone(e))};
     row.ondragleave=reset;row.ondragend=()=>{reset();layerDrag=null};
     row.ondrop=e=>{if(layerDrag==null)return;e.stopPropagation();e.preventDefault();reset();const from=layerDrag;layerDrag=null;dropLayer(from,i,zone(e))};
     row.append(btn(l.visible?'eye':'hidden',(l.hold?'View frame ':l.visible?'Hide ':'Show ')+l.name,(_,e)=>{e.stopPropagation();if(l.hold){Frames.go(l);return}structure(()=>l.visible=!l.visible)},'','','visibility',17));
     if(n.d)row.append(node('span','branch'));
     if(l.clip){const m=node('span','clipIcon');m.innerHTML=ic('clip',11);row.append(m)}
     if(n.kids){
       const toggle=btn('chevron',(l.closed?'Expand ':'Collapse ')+l.name,(_,e)=>{e.stopPropagation();folderOpen(i)},'','','fold',14);
       toggle.setAttribute('aria-expanded',!l.closed);row.append(toggle)
     }
     row.append(layerThumb(l,i));
     if(l.mask)row.append(layerThumb(l,i,true));
     const name=node('div','lname');
     const detail=l.hold?'Frame '+(Frames.entries().indexOf(l)+1)+' · '+l.hold+'×':n.kids?(n.kids.length+' item'+(n.kids.length===1?'':'s')):l.drawing?ArtData.typeNames[l.drawing.kind]+' · '+modeTitle(l):modeTitle(l);
     name.append(node('strong','',l.name),node('small','',detail+'  ·  '+Math.round(l.opacity*100)+'%'));name.title=l.name+' · '+modeTitle(l)+' · Double-click to rename';
     name.ondblclick=e=>{e.stopPropagation();renameLayer(i)};row.append(name);
     if(l.locked)row.append(btn('lock','Unlock '+l.name,(_,e)=>{e.stopPropagation();structure(()=>l.locked=false)},'','','',14));
     else row.append(btn('more','Layer options for '+l.name,(_,e)=>{e.stopPropagation();showOptions()},'','','rowMore',16));
     stack.append(row);refreshThumb(i);
     if(n.kids&&!l.closed)rows(n.kids,muted||!l.visible)
   }
 }
 rows(tree.root.kids);
 const bg=node('div','layer'),thumb=node('div','thumb');if(P.background)thumb.style.background=P.background;
 const toggleBg=()=>structure(()=>{P.background=P.background?null:'#ffffff'});
 bg.append(btn(P.background?'eye':'hidden','Toggle white paper',toggleBg,'','','visibility',17),thumb,node('span','lname',P.background?'Paper · White':'Paper · Transparent'));bg.title='Click to toggle the background';
 bg.onclick=e=>{if(!e.target.closest('button'))toggleBg()};stack.append(bg);stack.scrollTop=old;Frames.update()
}
const costLayer=()=>P.width*P.height*4;
const planeCost=n=>costLayer()*LayerStack.descendants(n).reduce((acc,c)=>acc+(!c.kids?1:0)+(c.l.mask?1:0),0);
function editableLock(l=A()){if(!LayerStack.accessible(l,false)){toast('Unlock this layer and its folders first.');return false}return true}
function stackEdit(t,fn,selected,cost=0,mask=false){
 if(busy||gesture||Workshop.current)return;
 structure(()=>{fn();LayerStack.rebuild(t,selected,mask);LayerStack.showParents()},cost);Marquee.forget();scrollActive()
}
function insertLayer(l){
 if(!moreLayer())return;
 const t=LayerStack.tree(),a=t.nodes[P.active],parent=a.kids?a:a.parent;
 if(parent.l&&(!editableLock(parent.l)||parent.d>=LayerStack.depthLimit)){toast('Choose an unlocked folder at a lower depth.');return}
 stackEdit(t,()=>{parent.kids.splice(a.kids?parent.kids.length:parent.kids.indexOf(a)+1,0,{l})},l,costLayer())
}
function addLayer(){
 if(!moreLayer())return;
 let n=P.layers.length+1;while(P.layers.some(l=>l.name==='Layer '+n))n++;insertLayer(layer('Layer '+n))
}
function makeFolderName(){
 let i=1;while(P.layers.some(l=>l.name==='Folder '+i))i++;return 'Folder '+i
}
function addFolder(){
 if(!LayerStack.room(1,0))return;
 const t=LayerStack.tree(),a=t.nodes[P.active],parent=a.parent;
 if(parent.l&&!editableLock(parent.l))return;
 const l=LayerStack.folder(makeFolderName());
 stackEdit(t,()=>{parent.kids.splice(parent.kids.indexOf(a)+1,0,{l,kids:[]})},l);
 toast('Folder added. Use + for a layer inside, or drag layers into it.',3200)
}
function groupActive(){
 if(!LayerStack.room(1,0)||!editableLock())return;
 const t=LayerStack.tree(),a=t.nodes[P.active],siblings=a.parent.kids;
 if(LayerStack.descendants(a).some(n=>n.d>=LayerStack.depthLimit)){toast('Maximum folder depth reached.');return}
 const l=LayerStack.folder(makeFolderName());l.clip=a.l.clip;
 stackEdit(t,()=>{if(a.l.hold){l.hold=a.l.hold;if(a.l.delayMs)l.delayMs=a.l.delayMs;delete a.l.delayMs;l.visible=a.l.visible;a.l.visible=true;delete a.l.hold}siblings.splice(siblings.indexOf(a),1,{l,kids:[a]})},l)
}
function ungroup(){
 if(A().hold){toast('Make this frame a fixed layer before ungrouping.');return}
 if(!A().folder||!editableLock())return;
 const t=LayerStack.tree(),a=t.nodes[P.active],siblings=a.parent.kids;
 const next=a.kids.at(-1)?.l||siblings[siblings.indexOf(a)-1]?.l||a.parent.l||siblings.at(-1)?.l;
 const split=()=>stackEdit(t,()=>{
   if(!a.l.visible)for(const child of a.kids)child.l.visible=false;
   siblings.splice(siblings.indexOf(a),1,...a.kids)
 },next,a.l.mask?costLayer():0);
 if(a.l.mask||a.l.opacity!==1||a.l.clip||!['pass-through','source-over'].includes(a.l.blend)){
   modal('Ungroup folder?',node('p','note','The layers will be kept. The folder mask, opacity and blend settings will be removed. You can undo this.'),'Ungroup',split)
 }else split()
}
function duplicate(){
 const t=LayerStack.tree(),a=t.nodes[P.active],items=LayerStack.descendants(a),cost=planeCost(a);
 if(!LayerStack.room(items.length,cost/costLayer())||a.parent.l&&!editableLock(a.parent.l))return;
 function clone(n){
   const l={...n.l};if(l.canvas)l.canvas=copyCanvas(l.canvas);if(l.mask)l.mask=copyCanvas(l.mask);
   return {l,kids:n.kids?.map(clone)}
 }
 const b=clone(a);b.l.name=(b.l.name+' copy').slice(0,255);b.l.locked=false;
 stackEdit(t,()=>a.parent.kids.splice(a.parent.kids.indexOf(a)+1,0,b),b.l,cost,LayerStack.isMask())
}
function canRemove(n){
 if(!LayerStack.accessible(n.l,false))return false;
 const items=LayerStack.descendants(n);
 return !items.some(c=>c.l.locked)&&P.layers.filter(l=>!l.folder).length>items.filter(c=>!c.kids).length
}
function removeLayer(){
 const t=LayerStack.tree(),a=t.nodes[P.active],siblings=a.parent.kids,index=siblings.indexOf(a);
 if(!canRemove(a)){toast('Keep one paint layer and unlock the items you want to remove.');return}
 if(siblings[index-1]?.l.hold&&siblings[index+1]?.l.clip){toast('Release the clipping layer above this one first.');return}
 const adjacent=a.l.hold&&([...siblings.slice(0,index)].reverse().find(n=>n.l.hold)||siblings.slice(index+1).find(n=>n.l.hold));
 const remove=()=>stackEdit(t,()=>siblings.splice(index,1),adjacent?.l||siblings[index-1]?.l||siblings[index+1]?.l||a.parent.l,planeCost(a));
 if(a.kids?.length)modal('Delete folder?',node('p','note','This also removes all '+(LayerStack.descendants(a).length-1)+' items inside it. You can undo this.'),'Delete folder',remove);else remove()
}
function relocate(t,a,parent,at){
 if(!a||!parent||!parent.kids)return;
 const old=a.parent.kids,idx=old.indexOf(a);
 if(a.parent===parent&&at>idx)at--;
 if(a.parent===parent&&idx===at)return;
 if(a.l.hold&&parent.l){toast('Make this frame a fixed layer before moving it into a folder.');return}
 if(Frames.has()){
   const root=t.root.kids.filter(n=>n!==a);
   if(parent===t.root)root.splice(at,0,a);
   if(root.some((n,i)=>n.l.clip&&root[i-1]?.l.hold)){toast('A clipping group cannot use a frame as its base.');return}
 }
 if(!editableLock(a.l)||parent.l&&!editableLock(parent.l))return;
 const family=LayerStack.descendants(a);
 if(family.includes(parent)){toast('A folder cannot contain itself.');return}
 if(family.some(n=>parent.d+1+n.d-a.d>LayerStack.depthLimit)){toast('Maximum folder depth reached.');return}
 stackEdit(t,()=>{old.splice(idx,1);parent.kids.splice(at,0,a)},a.l,0,P.active===a.i&&LayerStack.isMask())
}
function dropLayer(from,to,zone){
 const t=LayerStack.tree(),a=t.nodes[from],b=t.nodes[to];if(!a||!b||a===b)return;
 if(zone==='in'&&b.kids)return relocate(t,a,b,b.kids.length);
 relocate(t,a,b.parent,b.parent.kids.indexOf(b)+(zone==='top'?1:0))
}
function reorder(from,to){
 to=clamp(to,0,P.layers.length-1);if(from!==to)dropLayer(from,to,from<to?'top':'bot')
}
function nudgeLayer(delta){
 const t=LayerStack.tree(),a=t.nodes[P.active],siblings=a.parent.kids,b=siblings[siblings.indexOf(a)+delta];
 if(b)dropLayer(a.i,b.i,delta===1?'top':'bot')
}
function moveToFolder(index){
 const t=LayerStack.tree(),a=t.nodes[P.active],parent=index<0?t.root:t.nodes[index];
 if(parent?.kids)relocate(t,a,parent,parent.kids.length)
}
function folderChoices(){
 const t=LayerStack.tree(),a=t.nodes[P.active],items=LayerStack.descendants(a);
 const choices=[['Top level',()=>moveToFolder(-1),'','layers',!a.parent.l]];
 for(const n of [...t.nodes].reverse())if(n.kids&&!items.includes(n)){
   choices.push(['  '.repeat(n.d)+n.l.name,()=>moveToFolder(n.i),n===a.parent?'Current':'','folder',n===a.parent])
 }
 menu($('layerMenu'),choices)
}
function canMerge(){
 const n=LayerStack.tree().nodes[P.active],s=n.parent.kids,i=s.indexOf(n),b=s[i-1];
 return !!(i>0&&!n.l.hold&&!b.l.hold&&!n.kids&&!b.kids&&LayerStack.accessible(n.l)&&LayerStack.accessible(b.l)&&!b.l.clip&&!s[i+1]?.l.clip)
}
function canBake(n){
 if(!n.kids?.length||!LayerStack.accessible(n.l))return false;
 const items=LayerStack.descendants(n);
 return items.some(a=>!a.kids)&&!items.some(a=>a.l.locked)
}
function bakeFolder(){
 const t=LayerStack.tree(),n=t.nodes[P.active];
 if(!canBake(n)){toast('Choose a visible folder with unlocked layers.');return}
 const l=layer(n.l.name,LayerStack.isolated(n));
 if(n.l.hold)l.hold=n.l.hold;if(n.l.delayMs)l.delayMs=n.l.delayMs;
 l.opacity=n.l.opacity;l.clip=n.l.clip;l.blend=n.l.blend==='pass-through'?'source-over':n.l.blend;
 const siblings=n.parent.kids;stackEdit(t,()=>siblings.splice(siblings.indexOf(n),1,{l}),l,planeCost(n)+costLayer())
}
function merge(){
 if(A().folder){bakeFolder();return}
 if(!canMerge()){toast('Merge two visible unlocked sibling layers outside a clipping stack.');return}
 const t=LayerStack.tree(),a=t.nodes[P.active],siblings=a.parent.kids,at=siblings.indexOf(a),below=siblings[at-1];
 const c=compositeProject({...P,background:null,layers:[{...below.l,depth:0},{...a.l,depth:0}]});
 const l=layer(below.l.name,c);
 stackEdit(t,()=>siblings.splice(at-1,2,{l}),l,planeCost(a)+planeCost(below)+costLayer())
}
function clearPixels(){
 if(!editable())return;if(LayerStack.alphaLocked()){toast('Turn off Alpha Lock to clear pixels.');return}
 const c=LayerStack.pixels(),b=copyCanvas(c),r=sel||full();Marquee.erase(c,r);rememberPixels(b,r,P.active,true)
}
function copyPixels(cut=false){
 if(cut&&(!editable()||LayerStack.alphaLocked())){if(LayerStack.alphaLocked())toast('Turn off Alpha Lock to cut pixels.');return}
 const r=sel||full(),c=Marquee.extract(LayerStack.raw(),r);clipboard={c,x:r.x,y:r.y};
 if(cut)clearPixels();toast(cut?'Cut to the studio clipboard':'Copied to the studio clipboard')
}
function pastePixels(){
 if(!clipboard){toast('Copy pixels from a layer first.');return}
 if(!moreLayer())return;
 const l=layer('Pasted pixels');context(l.canvas).drawImage(clipboard.c,clipboard.x>=P.width?0:clipboard.x,clipboard.y>=P.height?0:clipboard.y);
 insertLayer(l);selectRect(null);setTool('move')
}
function transformLayer(action,factor=1){
 if(ArtTools.drawing())return ArtTools.whole(action,factor);
 if(!editable())return;if(LayerStack.alphaLocked()){toast('Turn off Alpha Lock to transform pixels.');return}
 const c=LayerStack.pixels(),g=context(c),before=copyCanvas(c),w=c.width,h=c.height;
 g.clearRect(0,0,w,h);g.save();g.translate(w/2,h/2);
 if(action==='flip')g.scale(-1,1);else if(action==='rotate')g.rotate(Math.PI/2);else g.scale(factor,factor);
 g.imageSmoothingQuality='high';g.drawImage(before,-w/2,-h/2);g.restore();selectRect(null);rememberPixels(before)
}
function renameLayer(i=P.active){const l=P.layers[i];nameDialog(l.folder?'Rename folder':'Rename layer',l.name,s=>structure(()=>l.name=s))}
function layerMenu(b){
 const t=LayerStack.tree(),a=t.nodes[P.active],folder=!!a.kids;
 const maskItems=A().mask?LayerMasks.commands():[
   [sel?'Add mask from selection':'Add layer mask',()=>LayerMasks.add(),'','mask',A().locked],
   [sel?'Hide selection with mask':'Hide all with mask',()=>LayerMasks.add(sel?'hide':'none'),'','hidden',A().locked]
 ];
 menu(b,[
   ...(!folder?[[A().fx?'Edit layer effects':'Layer effects',ColorStudio.effects,'','fx'],...(A().fx?[[A().fx.enabled?'Disable effects':'Enable effects',ColorStudio.toggle,'','eye',A().locked],['Copy effects',ColorStudio.copy,'','duplicate'],...(!A().drawing&&LayerFX.active(A())?[['Bake effects into pixels',ColorStudio.bake,'','pixelate',A().locked]]:[])]:[]),...(ColorStudio.hasCopy()?[['Paste effects',ColorStudio.paste,'','clipboard',A().locked]]:[])]:[]),
   ...(A().drawing?[[A().drawing.kind==='text'?'Edit lettering':'Edit objects',()=>ArtTools.edit(true),'',ArtData.typeIcons[A().drawing.kind]],['Convert to pixels',ArtTools.rasterize,'','pixelate',!ArtTools.drawing()||A().locked],null]:[]),
   ...(!folder||LayerStack.isMask()?[['Free transform',()=>Workshop.start('transform'),'Ctrl T','transform'],['Filters',()=>Workshop.start('filters'),'F','filters'],null]:[]),
   ...(A().hold?[['Make frame a fixed layer',()=>Frames.untag(A()),'','film']]:Frames.allowed(A())?[['Use as animation frame',()=>Frames.toCel(A()),'','film']]:[]),
   [folder?'Rename folder':'Rename layer',()=>renameLayer(),'','pencil'],['New layer',addLayer,'⇧ Ctrl N','plus'],['New vector layer',ArtTools.addVector,'','vector'],['New folder',addFolder,'','folderPlus'],
   ['Group in new folder',groupActive,'Ctrl G','folder',A().locked],
   ...(folder?[['Ungroup folder',ungroup,'Ctrl ⇧ G','ungroup',A().locked]]:[]),
   ['Move to folder…',folderChoices,'','move',A().locked||!P.layers.some(l=>l.folder&&l!==A())],
   ...(a.parent.l?[['Move out of folder',()=>dropLayer(a.i,a.parent.i,'top'),'','ungroup',A().locked]]:[]),
   ['Duplicate',duplicate,'Ctrl J','duplicate'],[folder?'Merge folder':'Merge down',merge,'Ctrl E','merge',folder?!canBake(a):!canMerge()],null,
   ...maskItems,null,
   [A().clip?'Release clipping':'Clip to layer below',()=>toggleLock('clip'),'','clip',$('clip').disabled],
   ...(!folder?[[A().alphaLock?'Release alpha':'Lock alpha',()=>toggleLock('alphaLock'),'','alpha',!!A().drawing||LayerStack.isMask()]]:[]),
   [A().locked?'Unlock layer':'Lock layer',()=>toggleLock('locked'),'','lock'],null,
   ...(!folder||LayerStack.isMask()?[[sel?'Clear selection':LayerStack.isMask()?'Clear mask':'Clear layer',clearPixels,'Del','eraser',A().locked]]:[]),
   [folder?'Delete folder':'Delete layer',removeLayer,'','trash',!canRemove(a),'danger']
 ])
}
function toggleLock(key){
 if(key==='clip'){
   const a=LayerStack.tree().nodes[P.active],s=a.parent.kids;if(s[0]===a||a.l.hold||s[s.indexOf(a)-1].l.hold)return
 }
 if(key==='alphaLock'&&(A().folder||A().drawing||LayerStack.isMask()))return;
 structure(()=>A()[key]=!A()[key])
}
function setupLayers(){
 for(const [value,name] of Object.entries(modes))$('blend').add(new Option(name,value));
 $('blend').onchange=()=>structure(()=>A().blend=$('blend').value);
 for(const [id,name,icon] of [['clip','Clip to layer below','clip'],['alphaLock','Lock alpha','alpha'],['locked','Lock layer','lock']])
  $('locks').append(btn(icon,name,()=>toggleLock(id),id,'','',17));
 $('layerOpacity').append(slider('Opacity','layerAlpha',100,0,100,'%',x=>{
   if(!opacityBefore)opacityBefore=snapshot();pending=true;A().opacity=x/100;paintSoon();const n=document.querySelector('.layer.selected small');if(n)n.textContent=modeTitle(A())+'  ·  '+x+'%'
 },()=>{pending=false;if(opacityBefore){remember(opacityBefore);opacityBefore=null;recordAction('layer')}}));
 $('layerHead').append(btn('more','Layer menu',layerMenu,'layerMenu'),btn('folderPlus','New folder',addFolder,'newFolder','','',18),
 btn('mask','Add layer mask',b=>A().mask?LayerMasks.menuAt(b):LayerMasks.add(),'newMask','','',18),btn('plus','Add layer (Ctrl+Shift+N)',addLayer,'newLayer','','add',19),btn('x','Close panel',closeSide,'','','mobileClose'));
 $('layerFoot').append(btn('up','Move up',()=>nudgeLayer(1),'higher'),btn('down','Move down',()=>nudgeLayer(-1),'lower'),divider(),
 btn('duplicate','Duplicate layer (Ctrl+J)',duplicate,'duplicate'),btn('merge','Merge down (Ctrl+E)',merge,'merge'),btn('trash','Delete layer',removeLayer,'delete'));
}
