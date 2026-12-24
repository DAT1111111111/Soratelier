/* Bottom to top paint order. Each folder follows its entire contiguous subtree.
   Depth is the only relationship serialized or captured by undo. Object references
   never cross project boundaries. */
const LayerStack=(()=>{
 const depthLimit=24;
 const depth=l=>l.depth??0;
 const folder=(name='Folder')=>({name,folder:true,closed:false,visible:true,locked:false,alphaLock:false,clip:false,opacity:1,blend:'pass-through'});
 const advanced=p=>p.layers.some(l=>l.folder||l.mask);
 const planes=p=>p.layers.reduce((n,l)=>n+(l.folder?0:1)+(l.mask?1:0),0);
 function tree(p=P){
   const root={kids:[],d:-1,parent:null},parents=[root],nodes=new Array(p.layers.length);
   for(let i=p.layers.length-1;i>=0;i--){
     const l=p.layers[i],d=depth(l),parent=parents[d];
     if(!Number.isInteger(d)||d<0||d>depthLimit||!parent)throw Error('Invalid or excessively nested layer folder.');
     const n=nodes[i]={l,i,d,parent,kids:l.folder?[]:null};
     parent.kids.unshift(n);parents.length=d+1;if(l.folder)parents.push(n)
   }
   return {root,nodes}
 }
 function descendants(n){
   const list=[];function visit(a){list.push(a);if(a.kids)for(const b of a.kids)visit(b)}
   visit(n);return list
 }
 function rebuild(t,selected,mask=false){
   const rows=[];
   function visit(p,d){
     let first=true;
     for(const n of p.kids){
       if(n.kids)visit(n,d+1);
       const l=n.l;if(d)l.depth=d;else delete l.depth;
       if(first)l.clip=false;
       first=false;rows.push(l)
     }
   }
   visit(t.root,0);
   P.layers=rows;P.active=Math.max(0,rows.indexOf(selected));P.editMask=!!(mask&&A().mask)
 }
 const isMask=(p=P)=>!!p?.editMask&&!!p.layers[p.active]?.mask;
 const pixels=(p=P,i=p.active)=>i===p.active&&isMask(p)?p.layers[i].mask:p.layers[i]?.canvas;
 const alphaLocked=()=>!isMask()&&!!A().alphaLock;
 function accessible(l=A(),visibility=true,p=P){
   const i=p.layers.indexOf(l);
   if(l.locked||visibility&&!l.visible)return false;
   if(i<0||!depth(l))return true;
   for(let a=tree(p).nodes[i].parent;a.l;a=a.parent)if(a.l.locked||visibility&&!a.l.visible)return false;
   return true
 }
 function edit(l=A()){
   if(!accessible(l)){
     toast(!accessible(l,false)?'Unlock the layer or its folder to edit it.':'Show the layer and its folders to edit it.');return false
   }
   if(l===A()&&l.drawing&&!isMask()){ArtTools.explain();return false}
   if(l.folder&&!isMask()){toast('Choose a paint layer in this folder, or use + to add one.');return false}
   if(l===A()&&isMask()&&l.maskDisabled){toast('Enable the mask before painting on it.');return false}
   return true
 }
 function room(extra=1,extraPlanes=extra){
   const count=P.layers.length+extra,pixels=planes(P)+extraPlanes;
   if(count<=100&&canFit(P.width,P.height,pixels))return true;
   toast('This canvas has reached its layer or mask limit.');return false
 }
 function showParents(){
   if(!depth(A()))return;
   for(let a=tree().nodes[P.active].parent;a.l;a=a.parent)a.l.closed=false
 }
 function examine(l=A()){
   if(!l.folder)return l.canvas;
   const n=tree().nodes[P.layers.indexOf(l)];
   return isolated(n)
 }
 function isolated(n,includeMask=true){
   const list=descendants(n).sort((a,b)=>a.i-b.i).map(m=>({...m.l,depth:m.d-n.d}));
   const l=list.at(-1);Object.assign(l,{opacity:1,visible:true,clip:false,blend:'source-over'});
   if(!includeMask)delete l.mask;
   return compositeProject({...P,background:null,layers:list})
 }
 function raw(){
   if(isMask())return A().mask;
   return A().folder?examine():A().canvas
 }
 // Extended OpenRaster copies bake masks and folder interiors. Native and
 // Photoshop files preserve the underlying editable items.
 function rasterStack(project){
   const t=tree(project);
   const layers=t.root.kids.map(n=>{
     const list=descendants(n).sort((a,b)=>a.i-b.i).map(m=>({...m.l,depth:m.d-n.d}));
     const l=list.at(-1),out={...l};Object.assign(l,{opacity:1,visible:true,clip:false,blend:'source-over'});
     if(n.l.folder||n.l.mask)out.canvas=compositeProject({...project,background:null,layers:list});
     for(const k of ['mask','maskDisabled','maskDensity','folder','closed','depth'])delete out[k];
     if(out.blend==='pass-through')out.blend='source-over';return out
   });
   let a=t.nodes[project.active];while(a.parent.l)a=a.parent;
   return {...project,active:t.root.kids.indexOf(a),layers,editMask:false}
 }
 return {tree,rebuild,descendants,planes,room,depthLimit,depth,advanced,folder,isMask,pixels,alphaLocked,accessible,edit,showParents,examine,isolated,raw,rasterStack}
})();

/* Mask buffers store luminance on opaque paper. Display, editing and PSD
   export use the same coverage function, including partially erased pixels. */
const LayerMasks=(()=>{
 let shade=0,solo=false,shown=null;
 // Display the actual grayscale canvas above the painting. The composite stays
 // available to the recorder, exports, merged sampling and project previews.
 function display(view=P){
   if(!LayerStack.isMask())solo=false;
   const next=solo?view.layers[view.active]?.mask||null:null;
   if(next!==shown){
     if(shown){shown.remove();shown.classList.remove('soloMask')}
     shown=next;
     if(shown){
       shown.classList.add('soloMask');paper.insertBefore(shown,$('guides'));
       if(!$('maskBack'))stage.append(btn('x','Return to the painting',()=>showOnly(false),'maskBack','Mask only','floating',15))
     }
     if($('maskBack'))$('maskBack').hidden=!shown
   }
   if(shown)shown.style.imageRendering=surface.style.imageRendering;
   $('maskSolo')?.setAttribute('aria-pressed',!!shown)
 }
 function showOnly(value=!solo){
   if(value&&!A().mask)return;
   if(value&&!LayerStack.isMask())chooseLayer(P.active,true);
   solo=!!value;display(Workshop.projected(P))
 }
 const luminance=(a,k)=>Math.round((a[k]*.299+a[k+1]*.587+a[k+2]*.114)*a[k+3]/255);
 const ink=()=>LayerStack.isMask()?'#'+Math.round(shade).toString(16).padStart(2,'0').repeat(3):color;
 const other=()=>LayerStack.isMask()?'#'+Math.round(255-shade).toString(16).padStart(2,'0').repeat(3):secondary;
 function normalize(c,r=null,invert=false){
   const {x,y,w,h}=r||{x:0,y:0,w:c.width,h:c.height},g=context(c);
   const left=Math.max(0,Math.floor(x)),right=Math.min(c.width,Math.ceil(x+w)),end=Math.min(c.height,Math.ceil(y+h));
   if(right<=left)return;
   for(let yy=Math.max(0,Math.floor(y));yy<end;yy+=128){
     const im=g.getImageData(left,yy,right-left,Math.min(128,end-yy)),d=im.data;
     for(let k=0;k<d.length;k+=4){
       const v=luminance(d,k);d[k]=d[k+1]=d[k+2]=invert?255-v:v;d[k+3]=255
     }
     g.putImageData(im,left,yy)
   }
   return c
 }
 function cover(c,m,density=1,x=0,y=0){
   if(density===0)return;
   const g=context(c),w=c.width,h=c.height,mask=context(m);
   for(let j=0;j<h;j+=192){
     const n=Math.min(192,h-j),im=g.getImageData(0,j,w,n),a=im.data,b=mask.getImageData(x,y+j,w,n).data;
     for(let k=0;k<a.length;k+=4)if(a[k+3])a[k+3]*=1-density+density*luminance(b,k)/255;
     g.putImageData(im,0,j)
   }
 }
 function fromSelection(region,hide=false){
   const c=canvas(),g=context(c);
   g.fillStyle=hide?'white':'black';g.fillRect(0,0,P.width,P.height);
   const s=region||full(),{x,y,w,h,mask}=s;
   g.fillStyle=hide?'black':'white';g.fillRect(x,y,w,h);
   if(mask){
     for(let j=0;j<h;j+=128){
       const n=Math.min(128,h-j),im=g.createImageData(w,n),d=new Uint32Array(im.data.buffer);
       for(let i=0;i<d.length;i++)d[i]=(!!mask[j*w+i]!==hide)?0xffffffff:0xff000000;
       g.putImageData(im,x,y+j)
     }
   }
   return c
 }
 function add(mode='auto'){
   const l=A();
   if(l.mask||!editableLock()||!LayerStack.room(0,1))return;
   const s=mode==='all'||mode==='none'?null:sel;
   const mask=fromSelection(s,mode==='none'||mode==='hide');
   structure(()=>{l.mask=mask;l.maskDisabled=false;l.maskDensity=1;P.editMask=true},costLayer());
   shade=mode==='none'?255:0;syncInk();
   if(['vector','panels','text'].includes(tool))setTool('brush');
   if(s)selectRect(null);
   toast('Mask selected. Paint black to hide or white to reveal.',3000);scrollActive()
 }
 function invert(){
   if(!A().mask||!editableLock())return;
   const c=normalize(copyCanvas(A().mask),null,true);structure(()=>{A().mask=c},costLayer())
 }
 function remove(apply=false){
   const l=A();if(!l.mask||!editableLock())return;
   if(apply&&l.drawing){toast('Convert the editable layer to pixels before applying its mask.');return}
   if(apply&&l.folder){toast('Use Merge folder to bake the folder mask.');return}
   let baked;
   if(apply){baked=copyCanvas(l.canvas);cover(baked,l.mask,l.maskDensity??1)}
   structure(()=>{
     if(baked)l.canvas=baked;
     delete l.mask;delete l.maskDensity;delete l.maskDisabled;P.editMask=false
   },costLayer()*(apply?2:1))
 }
 function toggle(){
   if(!A().mask||!editableLock())return;
   structure(()=>{A().maskDisabled=!A().maskDisabled;if(A().maskDisabled)P.editMask=false})
 }
 function loadSelection(){
   if(!A().mask)return;
   const g=context(A().mask),a=new Uint8Array(P.width*P.height);
   for(let y=0;y<P.height;y+=128){
     const d=g.getImageData(0,y,P.width,Math.min(128,P.height-y)).data;
     for(let k=0,i=y*P.width;k<d.length;k+=4,i++)a[i]=luminance(d,k)>=128?1:0
   }
   const r=Marquee.packed(0,0,P.width,P.height,a);
   if(!r){toast('No mask pixels are at least half visible.');return}
   selectRect(r);setTool('lasso')
 }
 function syncInk(){
   const sl=$('maskInk');if(sl){sl.value=shade;sl.setAttribute('aria-valuetext',Math.round(shade/2.55)+'% white')}
   for(const [id,val] of [['maskBlack',0],['maskWhite',255]])$(id)?.setAttribute('aria-pressed',String(shade===val))
 }
 function setShade(v){shade=clamp(Math.round(v),0,255);syncInk()}
 function commands(){
   const l=A(),locked=!LayerStack.accessible(l,false);
   if(!l.mask)return [
     [sel?'Reveal selection':'Reveal all',()=>add(),'','mask',locked],
     [sel?'Hide selection':'Hide all',()=>add(sel?'hide':'none'),'','hidden',locked],
     ...(sel?[[ 'Reveal all',()=>add('all'),'','eye',locked],['Hide all',()=>add('none'),'','hidden',locked]]:[])
   ];
   return [
     [LayerStack.isMask()?'Edit layer':'Edit mask',()=>chooseLayer(P.active,!LayerStack.isMask()),'','mask'],
     [solo?'Show painting':'Show only mask',()=>showOnly(),'','mask'],
     [l.maskDisabled?'Enable mask':'Disable mask',toggle,'','eye',locked],
     ['Invert mask',invert,'','invertSel',locked],['Select from mask',loadSelection,'','select'],
     ...(l.folder?[]:[['Apply mask',()=>remove(true),'','check',locked||!!l.drawing||l.maskDisabled]]),
     ['Delete mask',()=>remove(false),'','trash',locked,'danger']
   ]
 }
 function menuAt(b){
   menu(b,commands());
   if(!A().mask||pop.hidden)return;
   const l=A(),bar=slider('Density','maskDensity',Math.round((l.maskDensity??1)*100),0,100,'%',v=>{
     if(!densityStart)densityStart=snapshot();
     l.maskDensity=v/100;paintSoon()
   },()=>{
     if(densityStart){remember(densityStart);densityStart=null;render();recordAction('layer');refreshThumb(P.active)}
   });
   const input=bar.querySelector('input');input.disabled=!LayerStack.accessible(l,false);
   let densityStart=null;bar.classList.add('maskDensity');pop.prepend(bar);pop.style.top=Math.max(6,Math.min(pop.offsetTop,innerHeight-pop.offsetHeight-10))+'px'
 }
 function controls(){
   const box=$('maskBar');if(!box)return;
   box.hidden=!LayerStack.isMask();box.replaceChildren();display();
   if(box.hidden)return;
   const shadeBar=node('input');shadeBar.type='range';shadeBar.id='maskInk';shadeBar.min=0;shadeBar.max=255;
   shadeBar.setAttribute('aria-label','Mask shade, black hides and white reveals');shadeBar.oninput=()=>setShade(+shadeBar.value);
   box.append(node('strong','','Mask'),btn('','Hide with black',()=>setShade(0),'maskBlack','','maskSwatch'),shadeBar,
     btn('','Reveal with white',()=>setShade(255),'maskWhite','','maskSwatch'),btn('eye','Show only the mask · Alt-click mask thumbnail',()=>showOnly(),'maskSolo','','',15),btn('more','Mask options',menuAt,'maskOptions'),btn('x','Edit layer instead',()=>chooseLayer(P.active,false),'maskDone'));
   syncInk();display()
 }
 return {add,cover,remove,toggle,invert,loadSelection,commands,menuAt,controls,normalize,luminance,fromSelection,ink,other,setShade,display,showOnly,get shown(){return shown},swap(){setShade(255-shade)}}
})();

/* Work in bounded, document-aligned pieces. Scratch canvases are recycled
   across frames, including interactive brush and filter previews. */
const StackRenderer=(()=>{
 const pool=[];
 function take(w,h){
   let n=pool.findIndex(c=>c.width===w&&c.height===h),c;
   if(n>=0)c=pool.splice(n,1)[0];
   else if(pool.length>5){c=pool.shift();c.width=w;c.height=h}
   else c=canvas(w,h);
   const g=context(c);g.globalCompositeOperation='source-over';g.globalAlpha=1;g.clearRect(0,0,w,h);
   return c
 }
 function give(c){if(!c)return;if(pool.length>=8)pool.shift();pool.push(c)}
 function release(){pool.length=0}
 function composite(p,output=null,area=null){
   const target=output||canvas(p.width,p.height),g=context(target);
   const r=area||{x:0,y:0,w:p.width,h:p.height};
   const x=Math.max(0,Math.floor(r.x)),w=Math.min(p.width,Math.ceil(r.x+r.w))-x;
   const end=Math.min(p.height,Math.ceil(r.y+r.h));
   if(w<=0)return target;
   const root=LayerStack.tree(p).root;
   // Limit temporary surfaces even for large documents with many folders.
   const step=Math.max(1,Math.floor(576000/w));
   for(let y=Math.max(0,Math.floor(r.y));y<end;y+=step){
     const h=Math.min(step,end-y);
     const base=take(w,h),dst=context(base);
     if(p.background){dst.fillStyle=p.background;dst.fillRect(0,0,w,h)}
     run(dst,root.kids,x,y,w,h);
     g.save();g.resetTransform();g.globalAlpha=1;g.globalCompositeOperation='source-over';
     g.clearRect(x,y,w,h);g.drawImage(base,x,y);g.restore();give(base)
   }
   return target
 }
 function run(dst,items,x,y,w,h){
   const enabled=l=>l.mask&&!l.maskDisabled&&(l.maskDensity??1)>0;
   const normal=l=>l.blend==='pass-through'?'source-over':l.blend;
   const draw=(g,c,l)=>c?g.drawImage(c,0,0):g.drawImage(l.canvas,-x,-y);
   function raster(n){
     const l=n.l;if(!n.kids&&!enabled(l))return null;
     const c=take(w,h),t=context(c);
     if(n.kids)run(t,n.kids,x,y,w,h);
     else t.drawImage(l.canvas,-x,-y);
     if(enabled(l))LayerMasks.cover(c,l.mask,l.maskDensity??1,x,y);
     return c
   }
   function pass(n){
     const l=n.l,masked=enabled(l);
     if(!masked&&l.opacity===1){run(dst,n.kids,x,y,w,h);return}
     const c=take(w,h),g=context(c);g.drawImage(dst.canvas,0,0);
     run(g,n.kids,x,y,w,h);
     const before=dst.getImageData(0,0,w,h),a=before.data,b=g.getImageData(0,0,w,h).data;
     const m=masked?context(l.mask).getImageData(x,y,w,h).data:null,density=l.maskDensity??1;
     for(let k=0;k<a.length;k+=4){
       const t=l.opacity*(m?1-density+density*LayerMasks.luminance(m,k)/255:1);
       const u=(1-t)*a[k+3],v=t*b[k+3],sum=u+v;
       if(sum)for(let j=k;j<k+3;j++)a[j]=(a[j]*u+b[j]*v)/sum;
       a[k+3]=sum
     }
     dst.putImageData(before,0,0);give(c)
   }
   for(let i=0;i<items.length;){
     const n=items[i++],l=n.l;
     let end=i;while(end<items.length&&items[end].l.clip)end++;
     if(!l.visible||l.opacity<=0){i=end;continue}
     if(n.kids&&l.blend==='pass-through'&&end===i){pass(n);continue}
     let src=raster(n);
     if(end!==i){
       const b=take(w,h),g=context(b);draw(g,src,l);
       for(let j=i;j<end;j++){
         const clip=items[j],cl=clip.l;if(!cl.visible||!cl.opacity)continue;
         const image=raster(clip);
         g.save();g.globalAlpha=cl.opacity;
         if(normal(cl)==='source-over'){g.globalCompositeOperation='source-atop';draw(g,image,cl)}
         else{
           const px=g.getImageData(0,0,w,h);for(let k=3;k<px.data.length;k+=4)px.data[k]=255;
           g.putImageData(px,0,0);g.globalCompositeOperation=normal(cl);draw(g,image,cl);
           g.globalAlpha=1;g.globalCompositeOperation='destination-in';draw(g,src,l)
         }
         g.restore();give(image)
       }
       give(src);src=b
     }
     dst.save();dst.globalAlpha=l.opacity;dst.globalCompositeOperation=normal(l);draw(dst,src,l);dst.restore();give(src);i=end
   }
 }
 return {composite,release}
})();
