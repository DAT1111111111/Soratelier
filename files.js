/* Soratelier file I/O. Native documents are versioned manifests plus lossless layer PNGs.
   No references to user files persist. IndexedDB contains one complete, atomic snapshot.
   OpenRaster references: https://www.openraster.org/baseline/file-layout-spec.html
   and https://www.openraster.org/baseline/layer-stack-spec.html */
(() => {
  'use strict';
  const MP=16777216, TOTAL=100000000, SIDE=8192, MAX_LAYERS=100, MB=1048576;
  const NATIVE='application/x-soratelier', ORA='image/openraster', NS='urn:soratelier:1';
  const modes=new Set(['source-over','multiply','screen','overlay','darken','lighten','color-dodge','color-burn',
    'hard-light','soft-light','difference','exclusion','lighter','hue','saturation','color','luminosity']);
  const decoder=new TextDecoder('utf-8',{fatal:true});
  const nameOf=file=>(file.name||'Imported').replace(/\.(ora|sora|ipv)$/i,'')||'Imported';
  const check=(ok,note)=>{if(!ok)throw new Error(note)};
  const fit=(n,low,high)=>Number.isInteger(n)&&n>=low&&n<=high;
  const opacity=n=>typeof n==='number'&&n>=0&&n<=1;
  function dimensions(w,h,n=1){
    check(fit(w,1,SIDE)&&fit(h,1,SIDE)&&w*h<=MP,'Canvas exceeds the supported size of 8192 px per side or 16 megapixels.');
    check(fit(n,1,MAX_LAYERS)&&n*w*h<=TOTAL,'This stack exceeds 100 layers or 100 million layer pixels.');
  }
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    check(c.getContext('2d',{willReadFrequently:true}),'Canvas memory is unavailable. Try a smaller project.');return c;
  }
  function validate(p){
    check(p&&Array.isArray(p.layers),'The project has no layer stack.');
    check(p.layers.length>0&&p.layers.length<=MAX_LAYERS,'This stack exceeds 100 layer and folder entries.');
    const count=p.layers.reduce((a,l)=>a+(l?.folder?0:1)+(l?.maskPath?1:0),0);
    dimensions(p.width,p.height,count);
    check(typeof p.name==='string'&&fit(p.active,0,p.layers.length-1),'Invalid document name or active layer.');
    check(p.background===null||p.background==='#ffffff','Expected a transparent or white background.');
    for(const l of p.layers){
      check(l&&typeof l.name==='string'&&(modes.has(l.blend)||l.folder===true&&l.blend==='pass-through')&&opacity(l.opacity)&&
        ['visible','locked','alphaLock','clip'].every(k=>typeof l[k]==='boolean'),'Invalid layer properties.');
      check(l.depth==null||fit(l.depth,0,24),'Invalid folder depth.');
      check(l.folder==null||l.folder===true&&typeof l.closed==='boolean'&&!l.alphaLock,'Invalid folder attributes.');
      if(l.maskPath!==undefined)check(typeof l.maskPath==='string'&&typeof l.maskDisabled==='boolean'&&opacity(l.maskDensity),'Invalid mask attributes.')
    }
    check(p.layers.some(l=>!l.folder),'A project needs at least one paint layer.');
    if(p.layers.some(l=>l.folder||l.depth))LayerStack.tree(p);
  }
  function png(c){
    return new Promise((resolve,reject)=>c.toBlob(b=>b?resolve(b):reject(Error('The browser could not encode a layer.')),'image/png'));
  }
  // Reuse immutable PNG blobs between saves. This cache is bounded across
  // edits and keeps no strong reference to a canvas. Callers using the raw
  // file API get a fresh snapshot unless they explicitly opt in.
  const packedLayers=new WeakMap(),held=new Set(),packedMovies=new WeakMap();
  const byteLimit=64*MB;
  let cachedBytes=0;
  function invalidate(c){
    const e=packedLayers.get(c);if(!e)return;
    if(held.delete(e))cachedBytes-=e.size;
    packedLayers.delete(c)
  }
  function releaseCache(){
    for(const e of held){const c=e.ref.deref();if(c)packedLayers.delete(c)}
    held.clear();cachedBytes=0
  }
  async function withChecksum(blob){
    const bytes=new Uint8Array(await blob.arrayBuffer());
    return {blob,crc:IPV.crc(bytes)}
  }
  // Canvas.toBlob is an idle task in Chromium. While painting, a long
  // batch can be postponed behind input and rendering. Move immutable
  // snapshots to at most two workers, retaining the exact snapshot time.
  function pngWorker(){
    const table=new Uint32Array(256);
    for(let n=0;n<256;n++){
      let x=n;for(let i=0;i<8;i++)x=(x>>>1)^((x&1)?0xedb88320:0);
      table[n]=x
    }
    self.postMessage({ready:true});
    self.onmessage=async({data:bitmap})=>{
      let target;
      try{
        target=new OffscreenCanvas(bitmap.width,bitmap.height);
        const ctx=target.getContext('bitmaprenderer');
        if(ctx)ctx.transferFromImageBitmap(bitmap);
        else target.getContext('2d').drawImage(bitmap,0,0);
        const blob=await target.convertToBlob({type:'image/png'});
        const bytes=new Uint8Array(await blob.arrayBuffer());
        let x=-1;
        for(let i=0;i<bytes.length;i++)x=(x>>>8)^table[(x^bytes[i])&255];
        self.postMessage({blob,crc:(~x)>>>0})
      }catch(e){self.postMessage({error:String(e?.message||e)})}
      finally{bitmap.close();if(target)target.width=target.height=1}
    }
  }
  const slots=[],queue=[],parallel=Math.min(2,Math.max(1,(navigator.hardwareConcurrency||2)-1));
  let canEncode=typeof Worker==='function'&&typeof OffscreenCanvas==='function'&&
    !!OffscreenCanvas.prototype.convertToBlob&&typeof createImageBitmap==='function';
  function retire(slot){
    clearTimeout(slot.timer);slot.worker.terminate();
    const i=slots.indexOf(slot);if(i>=0)slots.splice(i,1)
  }
  function submit(slot){
    clearTimeout(slot.timer);
    const bitmap=slot.job.bitmap;
    try{
      slot.worker.postMessage(bitmap,[bitmap]);
      slot.timer=setTimeout(()=>slot.fail('Timed out.'),60000)
    }catch{queue.unshift(slot.job);slot.job=null;slot.fail('')}
  }
  function pump(){
    while(queue.length){
      if(!canEncode){
        const {bitmap,resolve,reject}=queue.shift(),c=document.createElement('canvas');
        c.width=bitmap.width;c.height=bitmap.height;c.getContext('2d').drawImage(bitmap,0,0);bitmap.close();
        png(c).then(withChecksum).then(resolve,reject);continue
      }
      let slot=slots.find(s=>!s.job);
      if(!slot){
        if(slots.length>=parallel)return;
        const url=URL.createObjectURL(new Blob(['('+pngWorker.toString()+')()'],{type:'text/javascript'}));
        try{
          slot={worker:new Worker(url)};
          slots.push(slot);
          slot.worker.onmessage=e=>{
            if(e.data.ready){slot.ready=true;submit(slot);return}
            if(e.data.error){fail(e.data.error);return}
            slot.job.resolve(e.data);slot.job=null;clearTimeout(slot.timer);
            slot.timer=setTimeout(()=>retire(slot),30000);pump()
          };
          const fail=reason=>{
            canEncode=false;retire(slot);
            // A worker blocked at startup never received the snapshot.
            // Send the untouched bitmap to the regular canvas encoder.
            if(slot.job&&!slot.ready)queue.unshift(slot.job);
            else slot.job?.reject(Error('Layer encoding failed. Please save again. '+reason));
            slot.job=null;pump()
          };
          slot.worker.onerror=e=>{e.preventDefault();fail(e.message||'')};
          slot.worker.onmessageerror=()=>fail('Invalid worker response.');
          slot.fail=fail
        }catch{canEncode=false;continue}
        finally{URL.revokeObjectURL(url)}
      }
      clearTimeout(slot.timer);slot.job=queue.shift();
      if(slot.ready)submit(slot);
      else slot.timer=setTimeout(()=>slot.fail('Could not start the background encoder.'),10000)
    }
  }
  function snapshotImage(c){
    if(!canEncode)return png(c).then(withChecksum);
    return createImageBitmap(c).then(bitmap=>new Promise((resolve,reject)=>{
      queue.push({bitmap,resolve,reject});pump()
    }))
  }
  function imagePart(c,reuse){
    if(!reuse||typeof WeakRef==='undefined')return png(c).then(withChecksum);
    let e=packedLayers.get(c);
    if(e&&e.w===c.width&&e.h===c.height){
      if(held.delete(e))held.add(e);return e.result
    }
    invalidate(c);e={w:c.width,h:c.height,ref:new WeakRef(c),size:0};
    packedLayers.set(c,e);
    e.result=snapshotImage(c).then(value=>{
      if(packedLayers.get(c)!==e)return value;
      e.size=value.blob.size;held.add(e);cachedBytes+=e.size;
      while(cachedBytes>byteLimit||held.size>100){
        const oldest=held.values().next().value;
        held.delete(oldest);cachedBytes-=oldest.size;
        const obj=oldest.ref.deref();if(obj&&packedLayers.get(obj)===oldest)packedLayers.delete(obj)
      }
      return value
    }).catch(err=>{if(packedLayers.get(c)===e)invalidate(c);throw err});
    return e.result
  }
  function snapshot(project,reuse,native=false){
    // Capture every layer before the first await so later edits cannot tear a save.
    const {width,height,active,background}=project;
    const p={name:String(project.name??'Untitled'),width,height,active,background,layers:[]};
    const sources=[],objects=[];let artBytes=0;
    for(const [i,l] of project.layers.entries()){
      const item={name:String(l.name??'Layer '+(i+1)),opacity:l.opacity??1,visible:l.visible!==false,locked:!!l.locked,
        alphaLock:!!l.alphaLock,clip:!!l.clip,blend:l.blend??'source-over'};
      if(l.depth)item.depth=l.depth;
      if(l.folder){item.folder=true;item.closed=!!l.closed}
      else{item.path='data/layer-'+i+'.png';sources.push(l.canvas)}
      if(l.mask){
        item.maskPath='data/mask-'+i+'.png';item.maskDisabled=!!l.maskDisabled;item.maskDensity=l.maskDensity??1;sources.push(l.mask)
      }
      if(native&&l.drawing){
        check(!l.folder,'Folders cannot hold editable objects.');
        const data=ArtData.pack(l.drawing);artBytes+=data.length;check(artBytes<=128*MB,'This project exceeds 128 MiB of editable geometry.');
        item.artPath='data/art-'+i+'.json';objects.push([item.artPath,data])
      }
      p.layers.push(item)
    }
    if(project.editMask&&p.layers[active]?.maskPath)p.editMask=true;
    validate(p);
    for(const c of sources)check(c?.width===width&&c.height===height,'Layer and mask dimensions must match the canvas.');
    return {p,objects,images:Promise.all(sources.map(c=>imagePart(c,reuse)))}
  }
  function packed(parts,type){return new Blob([zipFiles(parts)],{type})}
  async function attach(parts,p,images){
    const list=await images;let i=0;
    for(const l of p.layers)for(const path of [l.path,l.maskPath])if(path){
      const part=list[i++];parts.push([path,part.blob,part.crc])
    }
  }
  async function encode(project,reuse=false){
    const {p,images,objects}=snapshot(project,reuse,true);
    if(project.perspective)p.perspective=Perspective.normalize(project.perspective);
    if(project.ruler)p.ruler=Rulers.normal(project.ruler);
    if(Number.isFinite(project.dpi)&&project.dpi>0&&project.dpi<10000)p.dpi=project.dpi;
    // Freeze the frame list and image stack in the same turn, including autosaves.
    const [,track]=await Promise.all([images,project.film?.serialize()]);
    if(track)p.timelapse=track.info;
    const version=p.perspective||objects.length?3:p.layers.some(l=>l.folder||l.maskPath||['hue','saturation','color','luminosity'].includes(l.blend))?2:1;
    const manifest=IPV.bytes(JSON.stringify({format:'soratelier',version,...p}));
    check(manifest.length<=4*MB,'Layer names take up too much space.');
    const parts=[['mimetype',IPV.bytes(NATIVE)],['manifest.json',manifest]];
    await attach(parts,p,images);parts.push(...objects);
    if(track){
      let part=packedMovies.get(track.data);
      if(!part){part={blob:new Blob([track.data]),crc:IPV.crc(track.data)};packedMovies.set(track.data,part)}
      parts.push([track.info.path,part.blob,part.crc])
    }
    return packed(parts,NATIVE);
  }

  // Random-access ZIP32 reader. Consume only requested members and cap inflated size.
  // Offsets are interpreted inside the input Blob. No member is written to the filesystem.
  async function unzip(file){
    check(file&&file.size>=22&&file.size<=640*MB,'Expected a ZIP document up to 640 MiB.');
    async function read(from,n){
      check(from>=0&&n>=0&&from+n<=file.size,'Truncated ZIP member.');
      return new Uint8Array(await file.slice(from,from+n).arrayBuffer());
    }
    const length=Math.min(file.size,65557),tail=await read(file.size-length,length),end=new DataView(tail.buffer);
    let e=length-22;
    for(;e>=0;e--)if(end.getUint32(e,true)===0x06054b50&&end.getUint16(e+20,true)===length-22-e)break;
    check(e>=0,'This file has no ZIP directory.');
    const count=end.getUint16(e+10,true),size=end.getUint32(e+12,true),offset=end.getUint32(e+16,true);
    check(!end.getUint32(e+4,true)&&count===end.getUint16(e+8,true)&&count<=2048&&size<=4*MB&&
      offset+size<=file.size-length+e,'Unsupported or incomplete ZIP directory.');
    const dir=await read(offset,size),dv=new DataView(dir.buffer),entries=new Map();
    let p=0;
    for(let i=0;i<count;i++){
      check(p+46<=size&&dv.getUint32(p,true)===0x02014b50,'Invalid ZIP entry.');
      const u=n=>dv.getUint16(p+n,true),v=n=>dv.getUint32(p+n,true);
      const m={flags:u(8),method:u(10),crc:v(16),compressed:v(20),length:v(24),at:v(42)};
      const next=p+46+u(28)+u(30)+u(32);
      check(!u(34)&&next<=size&&m.at+30+m.compressed<=offset,'Invalid ZIP entry location.');
      const path=decoder.decode(dir.subarray(p+46,p+46+u(28)));
      check(path&&!entries.has(path),'Duplicate or missing ZIP path.');
      entries.set(path,m);p=next;
    }
    return async function get(path,limit=96*MB){
      const m=entries.get(path);
      check(m,'The archive is missing a required file.');
      check(!(m.flags&1)&&(m.method===0||m.method===8)&&m.length<=limit&&m.compressed<=limit+MB,'Unsupported or oversized ZIP member.');
      // Read the usual local header and name in a single round trip.
      const prefix=await read(m.at,30+IPV.bytes(path).length),head=new DataView(prefix.buffer);
      check(head.getUint32(0,true)===0x04034b50&&head.getUint16(8,true)===m.method,'Invalid ZIP local header.');
      const nameBytes=head.getUint16(26,true);
      const encoded=nameBytes===prefix.length-30?prefix.subarray(30):await read(m.at+30,nameBytes);
      check(decoder.decode(encoded)===path,'ZIP directory and local names disagree.');
      const start=m.at+30+nameBytes+head.getUint16(28,true);
      check(start+m.compressed<=offset,'Truncated ZIP entry.');
      let bytes;
      if(m.method===0){
        check(m.length===m.compressed,'Invalid ZIP member size.');bytes=await read(start,m.length);
      }else{
        const stream=file.slice(start,start+m.compressed).stream().pipeThrough(new DecompressionStream('deflate-raw')).getReader();
        bytes=new Uint8Array(m.length);let n=0;
        try{
          for(;;){
            const {done,value}=await stream.read();if(done)break;
            check(n+value.length<=bytes.length,'Excess ZIP member data.');bytes.set(value,n);n+=value.length;
          }
          check(n===bytes.length,'Incomplete ZIP member.');
        }catch(err){await stream.cancel().catch(()=>{});throw err}
      }
      check(IPV.crc(bytes)===m.crc,'Corrupt ZIP member. Its checksum did not match.');
      return bytes;
    };
  }
  async function raster(bytes,w,h,x=0,y=0,strict=false){
    const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.length);
    check(bytes.length>=33&&view.getUint32(0)===0x89504e47&&view.getUint32(4)===0x0d0a1a0a&&
      view.getUint32(8)===13&&view.getUint32(12)===0x49484452,'Expected a PNG layer.');
    const pw=view.getUint32(16),ph=view.getUint32(20);dimensions(pw,ph);
    if(strict)check(w===pw&&h===ph,'A saved layer has incorrect dimensions.');
    const bitmap=await createImageBitmap(new Blob([bytes],{type:'image/png'}));
    try{
      check(bitmap.width===pw&&bitmap.height===ph,'The decoded PNG dimensions are inconsistent.');
      const c=canvas(w,h);c.getContext('2d').drawImage(bitmap,x,y);return c;
    }finally{bitmap.close()}
  }
  async function decode(blob){
    const get=await unzip(blob);
    check(decoder.decode(await get('mimetype',128))===NATIVE,'Expected a Soratelier .sora project.');
    const meta=JSON.parse(decoder.decode(await get('manifest.json',4*MB)));
    check(meta?.format==='soratelier'&&[1,2,3].includes(meta.version),'Unknown Soratelier file version.');validate(meta);
    const {width,height,name,background,active}=meta,layers=new Array(meta.layers.length);
    const project={width,height,name,background,active,layers};
    let artBytes=0,lostArt=false,lostPreview=false;
    function recover(s){(project.warnings??=[]).push(s+' Use Save As to keep the original.');project.recovered=true}
    if(meta.version===3&&meta.perspective){
      try{project.perspective=Perspective.normalize(meta.perspective)}
      catch{recover('The perspective guide was damaged and has been turned off.')}
    }
    for(const [i,l] of meta.layers.entries()){
      if(!l.folder)check(l.path==='data/layer-'+i+'.png','Missing layer path.');
      if(l.maskPath!==undefined)check(l.maskPath==='data/mask-'+i+'.png','Invalid layer mask path.');
      if(l.artPath!==undefined)check(meta.version===3&&!l.folder&&l.artPath==='data/art-'+i+'.json','Invalid editable layer path.');
      if(meta.version===1)check(!l.folder&&!l.depth&&!l.maskPath,'This stack requires the new project format.')
    }
    if(meta.editMask&&meta.layers[active].maskPath)project.editMask=true;
    // Keep the layer order deterministic while image decoding overlaps disk reads.
    // Avoid concurrent full-resolution bitmaps on the largest documents.
    let next=0,aborted=false;
    async function loadImages(){
      try{
        while(!aborted&&next<layers.length){
          const i=next++,l=meta.layers[i];
          const out=layers[i]={name:l.name,visible:l.visible,opacity:l.opacity,locked:l.locked,alphaLock:l.alphaLock,clip:l.clip,blend:l.blend};
          if(l.depth)out.depth=l.depth;
          if(l.folder){out.folder=true;out.closed=l.closed}
          if(l.artPath){
            try{
              const data=await get(l.artPath,Math.min(ArtData.MAX,128*MB-artBytes));artBytes+=data.length;
              check(artBytes<=128*MB,'Too much editable geometry.');
              out.drawing=ArtData.unpack(data);out.alphaLock=false
            }catch{lostArt=true}
          }
          if(!l.folder){
            try{out.canvas=await raster(await get(l.path),width,height,0,0,true)}
            catch(e){
              if(!out.drawing)throw e;
              out.canvas=ArtData.render(out.drawing,width,height);lostPreview=true
            }
          }
          if(l.maskPath){
            out.mask=await raster(await get(l.maskPath),width,height,0,0,true);
            out.maskDisabled=l.maskDisabled;out.maskDensity=l.maskDensity
          }
        }
      }catch(e){aborted=true;throw e}
    }
    async function loadTrack(){
      if(!meta.timelapse||typeof Reel==='undefined')return;
      try{project.film=await Reel.restore(meta.timelapse,get)}
      catch{recover('The painting was restored, but its timelapse could not be read.')}
    }
    if(Number.isFinite(meta.dpi)&&meta.dpi>0&&meta.dpi<10000)project.dpi=meta.dpi;
    if(meta.ruler&&typeof Rulers!=='undefined')project.ruler=Rulers.normal(meta.ruler);
    const jobs=[loadImages()];
    if(parallel>1&&layers.length>1&&width*height<=6*1024*1024&&blob.size<128*MB)jobs.push(loadImages());
    if(blob.size<64*MB)await Promise.all([...jobs,loadTrack()]);
    else{await Promise.all(jobs);await loadTrack()}
    if(lostPreview)recover('A saved layer image was damaged. Its editable objects were used to redraw it.');
    if(lostArt)recover('Some editable objects could not be read. Their saved images were restored as paint layers.')
    return project;
  }

  // A failed transaction leaves the previous complete autosave in place.
  async function local(blob){
    const db=await new Promise((resolve,reject)=>{
      const r=indexedDB.open('Soratelier',1);
      r.onupgradeneeded=()=>r.result.createObjectStore('workspace');
      r.onsuccess=()=>resolve(r.result);
      r.onerror=()=>reject(r.error);
      r.onblocked=()=>reject(Error('Another tab is blocking local storage.'));
    });
    try{
      return await new Promise((resolve,reject)=>{
        const tx=db.transaction('workspace',blob?'readwrite':'readonly'),s=tx.objectStore('workspace');
        const r=blob?s.put(blob,'latest'):s.get('latest');
        tx.oncomplete=()=>resolve(blob?undefined:r.result);
        tx.onabort=()=>reject(tx.error||Error('Local storage transaction failed.'));
      });
    }finally{db.close()}
  }
  let writes=Promise.resolve();
  function saveLocal(project,reuse=false){
    const job=Promise.all([writes,encode(project,reuse)]).then(([,blob])=>local(blob));
    // Keep the queue usable if a save fails. Callers still receive the rejection.
    writes=Promise.allSettled([writes,job]).then(()=>undefined);return job;
  }
  async function loadLocal(){
    await writes;const saved=await local();return saved?decode(saved):null;
  }

  const svg=blend=>blend==='source-over'||blend==='exclusion'?'svg:src-over':blend==='lighter'?'svg:plus':'svg:'+blend;
  const xml=s=>String(s).replace(/[^\u0009\u000A\u000D\u0020-\uD7FF\uE000-\uFFFD\u{10000}-\u{10FFFF}]/gu,'\uFFFD')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
    .replaceAll('\n','&#10;').replaceAll('\r','&#13;').replaceAll('\t','&#9;');
  function oraWarnings(p){
    const notes=[];
    if(p.layers.some(l=>l.drawing))notes.push('This copy renders editable objects as pixels. Save a .sora project to edit them later.');
    if(p.layers.some(l=>l.folder||l.mask))notes.push('This OpenRaster copy combines each folder and bakes masks. Use PSD or .sora for editable folders and masks.');
    if(p.layers.some(l=>l.clip))notes.push('Clipping needs an OpenRaster viewer with isolated groups and Source Atop support.');
    if(p.layers.some(l=>l.clip&&l.blend!=='source-over'))notes.push('Other editors may display clipped layers in Normal mode.');
    if(p.layers.some(l=>l.blend==='exclusion'))notes.push('Other editors may display Exclusion layers as Normal.');
    if(p.layers.some(l=>l.alphaLock||l.locked))notes.push('Other editors may ignore layer locks.');
    return notes;
  }
  function oraStack(p){
    const groups=[];
    for(const [i,l] of p.layers.entries()){
      if(!groups.length||!l.clip)groups.push([]);
      groups.at(-1).push({i,l});
    }
    const tag=({i,l},clipped,base)=>{
      const op=clipped?'svg:src-atop':base?'svg:src-over':svg(l.blend);
      return '<layer name="'+xml(l.name)+'" src="'+l.path+'" x="0" y="0" opacity="'+(base?1:l.opacity)+
        '" visibility="'+(l.visible?'visible':'hidden')+'" composite-op="'+op+'" sora:blend="'+l.blend+
        '" sora:locked="'+l.locked+'" sora:alpha-lock="'+l.alphaLock+'" sora:clip="'+l.clip+'" sora:selected="'+(i===p.active)+'"/>';
    };
    const parts=['<?xml version="1.0" encoding="UTF-8"?>','<image version="0.0.6" xmlns:sora="'+NS+'" name="'+
      xml(p.name)+'" w="'+p.width+'" h="'+p.height+'">','<stack>'];
    for(const g of groups.reverse()){
      const b=g[0].l;
      if(g.length>1){
        parts.push('<stack name="'+xml(b.name)+'" isolation="isolate" opacity="'+b.opacity+'" composite-op="'+svg(b.blend)+'" sora:clip-group="true">');
        for(let j=g.length-1;j>=0;j--)parts.push(tag(g[j],j>0,j===0));
        parts.push('</stack>');
      }else parts.push(tag(g[0],false,false));
    }
    if(p.background)parts.push('<layer name="Paper" src="data/paper.png" x="0" y="0" sora:paper="white"/>');
    parts.push('</stack>','</image>');return IPV.bytes(parts.join('\n'));
  }
  async function exportORA(project,reuse=false){
    const stack=project.layers.some(l=>l.folder||l.mask)?LayerStack.rasterStack(project):project;
    const {p,images}=snapshot(stack,reuse),preview=globalThis.compositeProject(project);
    const scale=Math.min(1,256/p.width,256/p.height);
    const thumb=canvas(Math.max(1,Math.round(p.width*scale)),Math.max(1,Math.round(p.height*scale)));
    const ctx=thumb.getContext('2d');ctx.imageSmoothingQuality='high';
    ctx.drawImage(preview,0,0,thumb.width,thumb.height);
    const tasks=[images,png(preview),png(thumb)];
    if(p.background){
      const paper=canvas(p.width,p.height),g=paper.getContext('2d');
      g.fillStyle=p.background;g.fillRect(0,0,p.width,p.height);tasks.push(png(paper));
    }
    const [layers,merged,thumbnail,bg]=await Promise.all(tasks);
    const parts=[['mimetype',IPV.bytes(ORA)],['stack.xml',oraStack(p)],['mergedimage.png',new Uint8Array(await merged.arrayBuffer())],
      ['Thumbnails/thumbnail.png',new Uint8Array(await thumbnail.arrayBuffer())]];
    await attach(parts,p,layers);
    if(bg)parts.push(['data/paper.png',new Uint8Array(await bg.arrayBuffer())]);
    return packed(parts,ORA);
  }
  const ext=(e,key)=>e.getAttributeNS(NS,key);
  function attr(e,k,fallback){return e.getAttribute(k)??fallback}
  function real(e,k,def=1){
    const n=Number(attr(e,k,def));check(Number.isFinite(n),'Invalid OpenRaster number.');return n;
  }
  async function importORA(file){
    const get=await unzip(file);
    check(decoder.decode(await get('mimetype',128)).trim()===ORA,'Expected an OpenRaster .ora file.');
    const src=decoder.decode(await get('stack.xml',4*MB));
    check(!/<!DOCTYPE|<!ENTITY/i.test(src),'Unexpected declaration in OpenRaster metadata.');
    const dom=new DOMParser().parseFromString(src,'application/xml'),root=dom.documentElement;
    check(root.localName==='image'&&!dom.getElementsByTagName('parsererror').length,'Malformed OpenRaster layer stack.');
    const stack=[...root.children].find(el=>el.localName==='stack');
    check(stack,'Missing OpenRaster stack.');
    const width=real(root,'w',0),height=real(root,'h',0);dimensions(width,height);
    const warnings=new Set(),layers=[],entries=[];
    let background=null,active=-1;
    function walk(group,depth=0,shown=true,mult=1,locked=false){
      check(depth<32,'OpenRaster groups are nested too deeply.');
      const nodes=[...group.children].reverse(),chain=ext(group,'clip-group')==='true';
      for(const [idx,n] of nodes.entries()){
        const amount=real(n,'opacity');
        check(opacity(amount),'Invalid OpenRaster opacity.');
        const visible=shown&&attr(n,'visibility','visible')!=='hidden';
        const lock=locked||ext(n,'locked')==='true'||attr(n,'edit-locked','false')==='true';
        if(n.localName==='stack'){
          if(ext(n,'clip-group')!=='true')warnings.add('Groups expanded into individual layers. Isolated effects may look different.');
          walk(n,depth+1,visible,mult*(ext(n,'clip-group')==='true'?1:amount),lock);continue;
        }
        if(n.localName!=='layer'){warnings.add('Non-raster OpenRaster entries were skipped.');continue}
        if(!entries.length&&ext(n,'paper')==='white'&&visible&&amount===1&&depth===0){
          background='#ffffff';continue;
        }
        const x=real(n,'x',0),y=real(n,'y',0);
        check(Number.isSafeInteger(x)&&Number.isSafeInteger(y),'Invalid OpenRaster layer placement.');
        let blend=attr(n,'composite-op','svg:src-over').replace(/^svg:/,'');
        const atop=blend==='src-atop';
        if(atop&&!chain)warnings.add('Source Atop layers use the closest non-clipped base layer.');
        if(blend==='src-over'||atop)blend='source-over';
        if(blend==='plus')blend='lighter';
        if(modes.has(ext(n,'blend')))blend=ext(n,'blend');
        if(!modes.has(blend)){blend='source-over';warnings.add('Unsupported blend modes were opened as Normal.')}
        if(ext(n,'selected')==='true'||attr(n,'selected','false')==='true')active=entries.length;
        const info={name:attr(n,'name','Layer '+(entries.length+1)),opacity:amount*mult*(chain&&idx===0?real(group,'opacity'):1),
          visible,locked:lock,alphaLock:ext(n,'alpha-lock')==='true',clip:ext(n,'clip')==='true'||atop,blend};
        check(opacity(info.opacity),'Invalid OpenRaster group opacity.');
        entries.push({info,path:attr(n,'src',''),x,y});
      }
    }
    walk(stack);check(entries.length,'No editable OpenRaster layers were found.');
    dimensions(width,height,entries.length);
    for(const e of entries){
      const c=await raster(await get(e.path),width,height,e.x,e.y);
      layers.push({...e.info,canvas:c});
    }
    return {width,height,name:attr(root,'name',nameOf(file)),background,active:active<0?layers.length-1:active,layers,warnings:[...warnings]};
  }

  async function importIPV(file){
    check(file.size<=IPV.MAX_FILE,'IPV import accepts raw files up to 256 MiB.');
    const doc=IPV.parse(await file.arrayBuffer()),m=doc.meta,warnings=new Set(m.warnings);
    const usable=m.layers.filter(l=>['RPNG','PNG','Empty'].includes(l.format));
    const preview=!usable.length||usable.length>MAX_LAYERS;
    if(preview){
      check(doc.preview,'No importable layer stack or saved PNG preview.');
      warnings.add('The layer stack was unavailable or exceeded 100 layers. Opened the saved preview.');
    }
    const sources=preview?[{id:null,name:'Saved preview'}]:usable;
    if(!preview){
      if(usable.length!==m.layers.length)warnings.add('Unavailable rasters were skipped.');
      if(usable.some(l=>l.text))warnings.add('Text was imported as painted pixels.');
      if(usable.some(l=>(l.parent!=null&&l.parent!==-5)||l.blend||l.flags&~33))
        warnings.add('IPV groups and effects may differ. Imported layers use Normal blending.');
    }
    const factor=Math.min(1,SIDE/m.width,SIDE/m.height,Math.sqrt(MP/(m.width*m.height)),
      Math.sqrt(TOTAL/(sources.length*m.width*m.height)));
    const width=Math.max(1,Math.floor(m.width*factor)),height=Math.max(1,Math.floor(m.height*factor));
    dimensions(width,height,sources.length);
    if(factor<1)warnings.add('Reduced '+m.width+' × '+m.height+' to '+width+' × '+height+' to fit the canvas limits.');
    const layers=[];
    for(const l of sources){
      const im=await IPV.decode(doc,l.id),c=canvas(width,height),g=c.getContext('2d');
      if(!im.empty){
        const source=new ImageData(new Uint8ClampedArray(im.pixels.buffer,im.pixels.byteOffset,im.pixels.byteLength),im.w,im.h);
        if(factor===1)g.putImageData(source,im.x,im.y);
        else{
          const bitmap=await createImageBitmap(source);
          try{
            g.imageSmoothingQuality='high';g.scale(width/m.width,height/m.height);
            g.drawImage(bitmap,im.x,im.y);
          }finally{bitmap.close()}
        }
      }
      layers.push({name:l.name||(l.text?'Text ':'Layer ')+l.id,canvas:c,visible:l.visible!==false,
        opacity:l.opacity??1,blend:'source-over',locked:false,alphaLock:false,clip:false});
    }
    let active=layers.length-1;while(active>0&&!layers[active].visible)active--;
    return {width,height,name:nameOf(file),layers,background:'#ffffff',active,warnings:[...warnings]};
  }
  globalThis.StudioFiles=Object.freeze({encode,decode,saveLocal,loadLocal,importIPV,exportORA,importORA,oraWarnings,invalidate,releaseCache});
})();
