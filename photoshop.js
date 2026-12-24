/* Only pixel buffers and the properties Soratelier understands cross the
   worker boundary. Keep file parsing and compression off the brush thread. */
function psdTask(codec,job){
 codec.initializeCanvas((w,h)=>new OffscreenCanvas(w,h),(width,height)=>({width,height,data:new Uint8ClampedArray(width*height*4)}));
 if(job.action==='write'){
   const data=codec.writePsd(job.psd,{noBackground:true,compress:false,trimImageData:false});
   return {data}
 }
 const notes=new Set(),MB=1024*1024;
 const options={useImageData:true,skipThumbnail:true,skipLinkedFilesData:true,totalMemoryLimit:512*MB,
   imageResourcesWhitelist:['layerState','layerSelectionIds','resolutionInfo','xmpMetadata','versionInfo']};
 const read=flags=>codec.readPsd(job.input,{...options,...flags});
 const format=/^8BPS$/;
 const h=new DataView(job.input);
 if(h.byteLength<26||!format.test(String.fromCharCode(...new Uint8Array(job.input,0,4))))throw Error('This file does not have a Photoshop PSD header.');
 if(h.getUint16(4)!==1)throw Error('Choose a standard PSD document. Large Document Format (PSB) is unavailable.');
 const W=h.getUint32(18),H=h.getUint32(14),area=W*H;
 if(!area||W>8192||H>8192||area>16777216)throw Error('PSD canvases can be up to 8192 px per side and 16.7 megapixels.');
 const mode=h.getUint16(24),bits=h.getUint16(22);
 if(![0,1,2,3,4].includes(mode)||![1,8,16,32].includes(bits))throw Error('Convert this PSD to 8-bit RGB in the original editor first.');
 if(mode!==3||bits!==8)notes.add('Colors were converted to 8-bit RGB. Color profiles and high dynamic range may look different.');
 let psd,flat=false;
 function fallback(){
   const preview=read({skipLayerImageData:true});
   if(!preview.imageData)throw Error('A usable merged image was not found.');
   flat=true;return preview
 }
 try{
   const meta=read({skipLayerImageData:true,skipCompositeImageData:true});
   let count=0,planes=0,deep=false,decode=0;
   const visit=(list,d)=>{
     if(!list)return;if(d>24){deep=true;return}
     for(const l of list){
       count++;if(l.children)visit(l.children,d+1);else planes++;
       if(l.mask||l.realMask)planes++;
       for(const item of [l,l.mask,l.realMask])if(item){
         const w=Math.max(0,(item.right||0)-(item.left||0)),height=Math.max(0,(item.bottom||0)-(item.top||0));
         if(w>32768||height>32768||w*height>48000000)deep=true;
         decode+=w*height
       }
     }
   };
   visit(meta.children,0);
   const sheet=meta.imageResources?.xmpMetadata?.includes('sora:WhitePaper="1"')?1:0;
   if(deep||count-sheet>100||planes-sheet>100||(planes-sheet)*area>100000000||decode*Math.max(1,bits/8)>112000000+sheet*area){
     psd=fallback();notes.add('This layer stack exceeds the editing limit. Opened the saved merged image as a single layer.')
   }else{
     try{psd=read({})}
     catch(e){
       try{psd=read({skipCompositeImageData:true});if(!psd.children?.length)throw e}
       catch{psd=fallback();notes.add('The PSD layers could not be decoded. Opened the saved merged image as a single layer.')}
     }
   }
 }catch(e){
   throw Error('Could not read this PSD. '+String(e?.message||'The document may be incomplete.').slice(0,185))
 }
 const supported=['normal','pass through','multiply','screen','overlay','darken','lighten','color dodge','color burn','hard light','soft light','difference','exclusion','linear dodge','hue','saturation','color','luminosity'];
 const number=(v,d=1)=>Number.isFinite(v)?Math.min(1,Math.max(0,v)):d;
 const pixels=image=>{
   if(!image?.data||!image.width||!image.height)return null;
   const {width,height}=image,a=image.data;
   if(a.length!==width*height*4)throw Error('PSD pixel data has an unexpected channel count.');
   let data=a;
   if(!(a instanceof Uint8ClampedArray)){
     data=new Uint8ClampedArray(a.length);
     const scale=a instanceof Uint16Array?1/257:a instanceof Float32Array?255:1;
     for(let i=0;i<a.length;i++)data[i]=a[i]*scale
   }
   return {width,height,data}
 };
 let reference=false;
 const warn=s=>{reference=true;notes.add(s)};
 function item(l){
   let blend=l.blendMode||'normal';
   if(!supported.includes(blend)||blend==='pass through'&&!l.children){
     warn('Unsupported blend modes were mapped to Normal.');blend='normal'
   }
   const out={id:l.id,name:String(l.name||(l.children?'Folder':'Layer')).replace(/\0/g,'').slice(0,512),blend,visible:!l.hidden,
     opacity:number(l.opacity)*number(l.fillOpacity),clip:!!l.clipping,locked:!!(l.protected?.all||l.protected?.composite),
     alphaLock:!!(l.transparencyProtected||l.protected?.transparency),left:l.left||0,top:l.top||0};
   if(l.children){out.children=l.children.map(item);out.closed=l.opened===false;out.alphaLock=false}
   else out.pixels=pixels(l.imageData);
   if(l.text||l.placedLayer||l.smartObject||l.vectorOrigination||l.vectorFill)notes.add('Text, shapes and smart objects use their saved raster pixels. Their original controls are unavailable.');
   if(l.adjustment||l.effects||l.vectorMask||l.filterEffects?.length||l.artboard)warn('Adjustments, layer styles, vector masks or artboards can change appearance. Only saved raster data is editable.');
   if(l.mask||l.realMask){
     const m=l.mask?.imageData?l.mask:l.realMask||l.mask;
     out.mask={left:m.left||0,top:m.top||0,background:m.defaultColor??255,disabled:!!m.disabled,density:number(m.userMaskDensity),pixels:pixels(m.imageData)};
     if(m.userMaskFeather||m.vectorMaskFeather||l.realMask&&l.mask)warn('Mask feather and combined vector masks may render differently.')
   }
   return out
 }
 const resources=psd.imageResources||{},children=flat?[]:(psd.children||[]).map(item);
 const result={width:W,height:H,children,selection:resources.layerSelectionIds?.[0],active:resources.layerState,
   resolution:resources.resolutionInfo?.horizontalResolution,white:typeof resources.xmpMetadata==='string'&&resources.xmpMetadata.includes('sora:WhitePaper="1"')};
 if(!children.length||reference||!children.some(x=>x.pixels||x.children?.length))result.preview=pixels(psd.imageData);
 result.warnings=[...notes];return result
}

const Photoshop=(()=>{
 const toPsd={'source-over':'normal','pass-through':'pass through',multiply:'multiply',screen:'screen',overlay:'overlay',
   darken:'darken',lighten:'lighten','color-dodge':'color dodge','color-burn':'color burn','hard-light':'hard light','soft-light':'soft light',
   difference:'difference',exclusion:'exclusion',lighter:'linear dodge',hue:'hue',saturation:'saturation',color:'color',luminosity:'luminosity'};
 const fromPsd=Object.fromEntries(Object.entries(toPsd).map(([k,v])=>[v,k]));
 function buffers(obj,found=new Set()){
   if(!obj||typeof obj!=='object')return found;
   if(ArrayBuffer.isView(obj))found.add(obj.buffer);
   else if(obj instanceof ArrayBuffer)found.add(obj);
   else for(const v of Object.values(obj))buffers(v,found);
   return found
 }
 function workerMain(){
   self.onmessage=e=>{
     try{
       const result=psdTask(installPsdCodec(),e.data);
       self.postMessage({result},Array.from(buffers(result)))
     }catch(e){self.postMessage({error:String(e?.message||e)})}
   };
   self.postMessage({ready:true})
 }
 let workerFile=null;
 async function dispatch(job){
   const local=()=>psdTask(globalThis.agPsd||installPsdCodec(),job);
   if(typeof Worker==='function'){
     if(!workerFile)workerFile=new Blob([installPsdCodec.toString(),'\n',psdTask.toString(),'\n',buffers.toString(),'\n;(',workerMain.toString(),')()'],{type:'text/javascript'});
     let worker;const url=URL.createObjectURL(workerFile);
     try{worker=new Worker(url)}catch{}finally{URL.revokeObjectURL(url)}
     if(worker)return await new Promise((resolve,reject)=>{
       let started=false,done=false;
       function stop(){done=true;clearTimeout(timer);worker.terminate()}
       function failed(reason){
         if(done)return;
         stop();
         // If a browser blocked the new worker, no pixel buffer has moved yet.
         if(!started){try{resolve(local())}catch(e){reject(e)}}
         else reject(Error(reason))
       }
       let timer=setTimeout(()=>failed('Could not start the PSD processor.'),12000);
       worker.onmessage=e=>{
         if(done)return;
         if(e.data.ready&&!started){
           clearTimeout(timer);
           timer=setTimeout(()=>failed('PSD processing took too long. Try a smaller document.'),150000);
           try{worker.postMessage(job,Array.from(buffers(job)));started=true}catch(err){failed(err.message)}
           return
         }
         stop();if(e.data.error)reject(Error(e.data.error));else resolve(e.data.result)
       };
       worker.onerror=e=>{e.preventDefault();failed('The PSD processor could not complete this file. '+(e.message||''))};
       worker.onmessageerror=()=>failed('The PSD processor returned unreadable data.')
     })
   }
   return local()
 }
 function plane(c,x=0,y=0,width=c.width,height=c.height){
   return {width,height,data:context(c).getImageData(x,y,width,height).data}
 }
 function exportModel(p){
   const {width,height}=p,tree=LayerStack.tree(p);
   const id=i=>i+2,selected=id(p.active);
   function build(n){
     const l=n.l;
     const out={name:l.name,id:id(n.i),opacity:clamp(l.opacity),hidden:!l.visible,blendMode:toPsd[l.blend]||'normal',
       clipping:!!l.clip,transparencyProtected:!!l.alphaLock,protected:{all:!!l.locked,transparency:!!l.alphaLock}};
     if(n.kids){out.children=n.kids.map(build);out.opened=!l.closed}
     else{
       const b=Workshop.bounds(l.canvas,null);
       out.left=b?.x||0;out.top=b?.y||0;
       out.imageData=b?plane(l.canvas,b.x,b.y,b.w,b.h):{width:1,height:1,data:new Uint8ClampedArray(4)}
     }
     if(l.mask){
       out.mask={top:0,left:0,defaultColor:255,disabled:!!l.maskDisabled,positionRelativeToLayer:false,imageData:plane(l.mask)};
       if((l.maskDensity??1)!==1)out.mask.userMaskDensity=l.maskDensity
     }
     return out
   }
   const children=tree.root.kids.map(build),res=p.dpi||72;
   const imageResources={layerSelectionIds:[selected],resolutionInfo:{horizontalResolution:res,horizontalResolutionUnit:'PPI',verticalResolution:res,verticalResolutionUnit:'PPI',widthUnit:'Inches',heightUnit:'Inches'}};
   if(p.background){
     const data=new Uint8ClampedArray(width*height*4);data.fill(255);
     children.unshift({name:'Paper · White',id:1,blendMode:'normal',opacity:1,protected:{all:true},imageData:{width,height,data}});
     imageResources.xmpMetadata='<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"><rdf:Description rdf:about="" xmlns:sora="urn:soratelier:2" sora:WhitePaper="1"/></rdf:RDF></x:xmpmeta>'
   }
   return {width,height,bitsPerChannel:8,colorMode:3,imageData:plane(compositeProject(p)),imageResources,children}
 }
 async function write(p){
   const result=await dispatch({action:'write',psd:exportModel(p)});
   return new Blob([result.data],{type:'image/vnd.adobe.photoshop'})
 }
 function fromModel(model,name){
   const {width,height}=model,layers=[],notes=new Set(model.warnings||[]);
   let active=-1,background=null,paintCount=0,hasArt=false;
   const canAdd=(n=1)=>layers.length<100&&canFit(width,height,paintCount+n);
   function paste(source,x,y,maskShade=null){
      const c=canvas(width,height),g=context(c);
      if(maskShade!==null){g.fillStyle='rgb('+maskShade+','+maskShade+','+maskShade+')';g.fillRect(0,0,width,height)}
      if(source){
        const {data,width:w,height:h}=source;
        if(maskShade!==null)for(let i=0;i<data.length;i+=4){data[i+2]=data[i+1]=data[i];data[i+3]=255}
        g.putImageData(new ImageData(data,w,h),x,y);
        if(!hasArt&&maskShade===null)for(let i=3;i<data.length;i+=4)if(data[i]){hasArt=true;break}
      }
      paintCount++;return c
    }
function walk(items,depth=0){
     if(depth>LayerStack.depthLimit&&items.length)throw Error('This PSD has too many nested folders.');
     let first=true;
     for(const item of items){
       const folder=!!item.children;
       if(folder)walk(item.children,depth+1);
       const count=(folder?0:1)+(item.mask?1:0);
       if(layers.length>=100||count&&!canAdd(count))throw Error('The PSD exceeds the editable layer and mask limits.');
       const l=folder?LayerStack.folder(item.name):layer(item.name,paste(item.pixels,item.left,item.top));
       l.blend=fromPsd[item.blend]||'source-over';l.opacity=item.opacity;l.clip=!first&&item.clip;
       l.visible=item.visible;l.locked=item.locked;l.alphaLock=item.alphaLock;
       if(depth)l.depth=depth;
       if(folder)l.closed=item.closed;
       if(item.mask){
         const m=item.mask;l.mask=paste(m.pixels,m.left,m.top,m.background);l.maskDensity=m.density;l.maskDisabled=m.disabled
       }
       if(item.id!==undefined&&item.id===model.selection)active=layers.length;
       layers.push(l);first=false
     }
   }
   const first=model.children[0];
   if(model.white&&first?.id===1&&first.name==='Paper · White'&&first.visible&&first.locked&&!first.mask&&first.opacity===1&&first.blend==='normal'&&
      first.left===0&&first.top===0&&first.pixels?.width===width&&first.pixels.height===height&&first.pixels.data.every(v=>v===255)){
     model.children.shift();background='#ffffff'
   }
   if(model.children.length)walk(model.children);
   if(!layers.length){
     if(!model.preview)throw Error('This PSD has neither paint layers nor a saved preview.');
     layers.push(layer('Merged image',paste(model.preview,0,0)));background=null
   }else if(!layers.some(l=>!l.folder)){
     if(!canAdd())throw Error('No paint layer fits in this stack.');
     layers.push(layer('Layer 1',canvas(width,height)));paintCount++
   }
   if(active<0||active>=layers.length){
     active=Number.isInteger(model.active)&&model.active>=0&&model.active<layers.length?model.active:layers.length-1;
     while(active>0&&(layers[active].folder||layers[active].locked||!layers[active].visible))active--
   }
   if(model.preview&&model.children.length&&canAdd()){
     const paintVisible=hasArt;
     const preview=layer('PSD reference',paste(model.preview,0,0));
     preview.visible=!paintVisible;preview.locked=true;layers.push(preview);
     notes.add('A locked PSD reference layer contains the saved composite. Toggle its eye to compare with the imported layers.')
   }
   const project={width,height,active,layers,name,background,warnings:[...notes]};
   if(Number.isFinite(model.resolution)&&model.resolution>0&&model.resolution<10000)project.dpi=model.resolution;
   LayerStack.tree(project);return project
 }
 async function read(file){
   if(!file.size||file.size>512*1024*1024)throw Error('Choose a nonempty PSD file up to 512 MiB.');
   const model=await dispatch({action:'read',input:await file.arrayBuffer()});
   return fromModel(model,(file.name||'Untitled').replace(/\.psd$/i,'')||'Untitled')
 }
 return {read,write,exportModel,fromModel}
})();
