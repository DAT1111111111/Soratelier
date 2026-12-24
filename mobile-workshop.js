/* Transform and filter previews never become the document until Apply.
   Saving and recovery always see a fully committed stack. */
function selectionHistory(oldRegion,newRegion){
 let before=true;
 return {cost:(oldRegion?.mask?.byteLength||0)+(newRegion?.mask?.byteLength||0),
   swap(){sel=before?oldRegion:newRegion;before=!before}}
}
const Workshop=(()=>{
 let current=null;
 const panel=$('workbench');
 function projected(p){
   const s=current;
   if(!s||s.showOriginal||p!==P)return p;
   return s.projection
 }
 function bounds(c,region){
   const {x,y,w,h}=region||{x:0,y:0,w:c.width,h:c.height},g=context(c);
   let l=w,r=-1,t=h,b=-1;
   for(let row=0;row<h;row+=128){
     const rows=Math.min(128,h-row),data=g.getImageData(x,y+row,w,rows).data;
     for(let j=0,k=3;j<rows;j++)for(let i=0;i<w;i++,k+=4){
       if(!data[k]||region?.mask&&!region.mask[(j+row)*w+i])continue;
       if(region)return region;
       if(i<l)l=i;if(i>r)r=i;if(j+row<t)t=j+row;if(j+row>b)b=j+row
     }
   }
   return r<0?null:{x:x+l,y:y+t,w:r-l+1,h:b-t+1}
 }
 function configure(s,merged,initial){
   let src=merged?compositeProject({...P,background:null}):LayerStack.pixels();
   let box=bounds(src,sel);
   if(!box&&!merged&&initial){
     merged=true;src=compositeProject({...P,background:null});box=bounds(src,sel)
   }
   if(!box){
     toast(sel?'No paint inside this selection. Select a painted area.':'This layer is empty. Choose a painted layer.',3800);
     return false
   }
   if(merged&&!moreLayer())return false;
   if(s.kind==='transform'&&!merged&&LayerStack.alphaLocked()){toast('Turn off Alpha Lock to transform pixels.');return false}
   s.controller?.dispose?.();
   s.merged=merged;s.maskEdit=!merged&&LayerStack.isMask();s.source=src;s.target=box;s.preview=copyCanvas(src);
   s.projection={...P,layers:merged?[layer('Visible copy',s.preview)]:P.layers.map((l,i)=>i===P.active?{...l,[s.maskEdit?'mask':'canvas']:s.preview}:l)};
   s.lock=!merged&&LayerStack.alphaLocked();s.showOriginal=false;
   return true
 }
 function lockUI(on){
   for(const id of ['tools','inspector','nav','headBtns','title','opts'])$(id).inert=on;
   $('focus').disabled=on;
   document.body.classList.toggle('editing',on);panel.hidden=!on;
   if(autoFit)fit();else drawSelection()
 }
 function heading(caption){
   const n=node('h3','benchLabel',caption);return n
 }
 function start(kind){
   if(current||gesture||busy||dialog.open||$('replay').open||!P)return;
   if(kind==='transform'&&ArtTools.drawing()){ArtTools.transform();return}
   if(!editable())return;
   const s={kind,title:kind==='filters'?'Filters':'Free transform',original:sel};
   if(!configure(s,false,true))return;
   closePop();closeSide();stopPlacing();pointerIcon();flushPaint();
   s.focused=document.body.classList.contains('focus');
   if(s.focused)document.body.classList.remove('focus');
   current=s;lockUI(true);
   $('tool-transform').classList.toggle('active',kind==='transform');
   $('navFilters').classList.toggle('active',kind==='filters');
   show(s)
 }
 function show(s){
   panel.replaceChildren();
   const head=node('div','benchTitle'),title=node('h2','',s.title);
   title.insertAdjacentHTML('afterbegin',ic(s.kind,19));head.append(title,btn('x','Cancel preview',cancel,'benchClose'));
   const target=node('div','benchTarget'),list=node('select');
   list.id='editSource';list.setAttribute('aria-label','Edit target');
   list.add(new Option(A().name+(LayerStack.isMask()?' · Mask':''),'layer'));list.add(new Option('Visible copy','visible'));
   list.value=s.merged?'visible':'layer';
   list.onchange=()=>{
     if(configure(s,list.value==='visible',false))show(s);
     else list.value=s.merged?'visible':'layer'
   };
   target.append(list,node('span','targetBadge',sel?'Selection':'Canvas'));
   const body=node('div','benchBody'),box=node('div','benchOptions');
   if(s.merged)body.append(node('p','sourceNote','Apply makes a new layer and hides the originals. Undo restores their visibility.'));
   body.append(box);
   const footer=node('div','benchFoot');
   const aux=node('div','benchAux');
   const compare=btn('compare','Hold to view original',null,'previewBefore','Before','outline',16);
   compare.onpointerdown=e=>{e.preventDefault();compare.setPointerCapture(e.pointerId);before(true)};
   compare.onpointercancel=compare.onlostpointercapture=compare.onpointerup=()=>before(false);
   compare.onkeydown=e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();before(true)}};
   compare.onkeyup=()=>before(false);compare.onblur=()=>before(false);
   const reset=btn('reset','Reset settings',()=>s.controller?.reset(),'previewReset','Reset','',15);
   aux.append(compare,reset);
   const actions=node('div','benchActions');
   s.apply=btn('check','Apply '+s.title,apply,'previewApply','Apply','primary',16);
   actions.append(btn('','Cancel',cancel,'previewCancel','Cancel','outline'),s.apply);
   footer.append(aux,actions);panel.append(head,target,body,footer);
   s.controller=s.kind==='filters'?Filters.create(s,box):FreeTransform.create(s,box);
   render();drawSelection()
 }
 function before(on){
   if(!current||current.showOriginal===on)return;
   current.showOriginal=on;$('previewBefore').classList.toggle('active',on);
   render();place()
 }
 function detach(){
   const s=current;if(!s)return;
   current=null;s.controller?.dispose?.();panel.replaceChildren();
   $('poseGuides').replaceChildren();$('poseGuides').setAttribute('hidden','');
   $('tool-transform').classList.remove('active');$('navFilters').classList.remove('active');
   if(s.focused)document.body.classList.add('focus');
   lockUI(false);options();pointerIcon();render()
 }
 function cancel(){if(!current)return;detach();drawSelection()}
 // Small edits keep only changed tiles. Large edits retain a single previous
 // canvas through the same stack-history mechanism used by resize and merge.
 function commit(s,next,area){
   const history=s.kind==='transform'&&s.original?selectionHistory(s.original,next):null;
   const old=s.source,dst=s.preview;
   if(s.maskEdit)LayerMasks.normalize(dst,area);
   if(s.merged){
     const previous=snapshot();
     for(const l of P.layers)l.visible=false;
     P.layers.push(layer(s.kind==='transform'?'Transformed copy':'Filtered copy',dst));P.active=P.layers.length-1;P.editMask=false;
     remember(previous,costLayer()+(history?.cost||0));
     if(history){const action=undoList.at(-1),swap=action.swap;action.swap=()=>{swap();history.swap()}}
     sel=next;updateUI();scrollActive();recordAction('edit');return true
   }
   const g=context(old),d=context(dst),{x,y,w,h}=area||full(),i=P.active;
   let used=0;const patches=[];
   for(let row=y;row<y+h;row+=160)for(let col=x;col<x+w;col+=160){
     const tw=Math.min(x+w-col,160),th=Math.min(y+h-row,160);
     const img=g.getImageData(col,row,tw,th),a=new Uint32Array(img.data.buffer);
     const out=d.getImageData(col,row,tw,th),b=new Uint32Array(out.data.buffer);
     let k=0;while(k<a.length&&a[k]===b[k])k++;if(k===a.length)continue;
     patches.push({x:col,y:row,img});used+=img.data.byteLength
   }
   if(!used)return false;
   for(const p of patches){
     const {x,y,img}=p;g.clearRect(x,y,img.width,img.height);
     g.drawImage(dst,x,y,img.width,img.height,x,y,img.width,img.height)
   }
   sel=next;
   pushEdit({kind:'edit',cost:used+(history?.cost||0),pixels:old,areas:[{x,y,w,h}],swap(){
     for(const p of patches){
       const q=p.img;p.img=g.getImageData(p.x,p.y,q.width,q.height);g.putImageData(q,p.x,p.y)
     }
     P.active=i;P.editMask=s.maskEdit;history?.swap()
   }});
   updateUI([{x,y,w,h}]);recordAction('edit',[{x,y,w,h}]);return true
 }
 function apply(){
   const s=current;if(!s||s.drag||s.apply.disabled)return;
   before(false);const result=s.controller.finish();if(!result)return;
   if(result.same){cancel();return}
   detach();
   const changed=commit(s,result.selection,result.bounds);
   if(changed){options();drawSelection();toast(s.kind==='filters'?'Filter applied':'Transform applied',1400)}
   else toast('No pixels changed.',1400)
 }
 function place(){current?.controller?.place?.()}
 function down(e){
   const s=current;
   if(!s||s.drag||e.target.closest('.floating')||e.button===2)return;
   const a=coordinates(e);
   e.preventDefault();if(e.pointerType!=='touch')stage.setPointerCapture(e.pointerId);
   const pan=e.button===1||space||s.kind==='filters';
   if(pan){s.drag={id:e.pointerId,a,type:'pan',ox:offsetX,oy:offsetY};stage.style.cursor='grabbing'}
   else{
     const grip=e.target.closest('[data-grip]')?.dataset.grip||'move';
     s.drag={id:e.pointerId,a,type:'transform',origin:s.controller.begin(grip,e,a)}
   }
 }
 function move(e){
   const s=current,g=s?.drag;if(!g||e.pointerId!==g.id)return;
   const p=coordinates(e);
   if(g.type==='pan'){
     autoFit=false;offsetX=g.ox+p.sx-g.a.sx;offsetY=g.oy+p.sy-g.a.sy;globalPlace()
   }else s.controller.drag(g.origin,p,e)
 }
 function release(e,bad){
   const s=current,g=s?.drag;if(!g||g.id!==e.pointerId)return;
   if(!bad)move(e);
   s.drag=null;
   if(g.type==='transform')s.controller.end(g.origin,bad);
   stage.style.cursor=s.kind==='filters'?'grab':'default'
 }
 function interrupt(){
   if(!current)return;
   before(false);
   const g=current.drag;
   if(g){current.drag=null;if(g.type==='transform')current.controller.end(g.origin,false)}
 }
 function key(e,k,ctrl){
   if(k==='escape'){e.preventDefault();if(current.drag)release({pointerId:current.drag.id},true);else cancel();return}
   if(e.target.matches('input[type=number],select')&&k!=='enter')return;
   if(k==='enter'&&!e.target.closest('button')){e.preventDefault();e.target.blur?.();apply();return}
   if(k===' '&&!e.target.closest('button')){e.preventDefault();space=true;return}
   if(ctrl&&['s','t','z','y','n','o'].includes(k)){e.preventDefault();toast('Apply or cancel the preview first.');return}
   if(current.drag||ctrl||e.target.matches('input,select'))return;
   if(k==='0'){fit();return}
   if(k==='1'){zoomAt(1);return}
   if(k==='+'||k==='='||k==='-'){zoomAt(zoom*(k==='-'?.8:1.25));return}
   if(k.startsWith('arrow')&&current.kind==='transform'){e.preventDefault();current.controller.nudge(k,e.shiftKey?10:1)}
 }
 return {get current(){return current},projected,bounds,start,cancel,apply,place,heading,down,move,release,interrupt,key,editing:k=>current?.kind===k,dragging:()=>!!current?.drag}
})();
function globalPlace(){place()}
