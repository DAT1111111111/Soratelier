// Renderer-side Windows adapter. File names are chosen in native dialogs.
// Disk access lives in the main process. The page only receives opaque IDs.
const native=soraDesktop;
function nativeError(e){
 return String(e?.message||e).replace(/^Error invoking remote method '[^']+': (?:Error: )?/,'')
}
async function nativeSave(blob,filename,kind,saveAs){
 const id=await native.begin(kind,filename,!!saveAs,blob.size);
 if(!id)return null;
 try{
   const chunk=2*1024*1024;
   for(let p=0;p<blob.size;p+=chunk){
     const bytes=await blob.slice(p,p+chunk).arrayBuffer();
     await native.write(id,bytes)
   }
   return await native.commit(id);
 }catch(e){
   await native.abortSave(id).catch(()=>{});throw Error(nativeError(e))
 }
}
async function nativeOpen(asLayer=false,request=null){
 if(dialog.open||busy||gesture||Workshop.current||$('replay').open){
   if(request){const wait=()=>{if(!busy&&!gesture&&!Workshop.current&&!dialog.open&&!$('replay').open)nativeOpen(false,request);else setTimeout(wait,300)};setTimeout(wait,300)}
   return
 }
 busy=true;let item=null;
 try{
   item=await native.pick(!!asLayer,request);
   if(!item)return;
   if(item.size>8*1024*1024)toast('Reading '+item.name+'…',12000);
   let size=0;const parts=[];
   while(size<item.size){
     const part=await native.read(item.id);size+=part.byteLength;parts.push(part);
   }
   const file=new File(parts,item.name,{type:'application/octet-stream'});
   busy=false;await readFile(file,asLayer,item.id)
 }catch(e){
   if(item)await native.abortRead(item.id).catch(()=>{});
   toast('');message('Could not open this file',nativeError(e))
 }finally{busy=false}
}
let nativeClosing=false;
async function settleClose(){
 if(nativeClosing)return;
 nativeClosing=true;
 let canClose=false;
 try{
   if($('replay').open){$('replay').dispatchEvent(new Event('cancel',{cancelable:true}));return}
   if(Workshop.current){toast('Apply or cancel the preview before closing.');return}
   if(busy){toast('Please finish the current file operation before closing.');return}
   if(dialog.open){dialog.close();return}
   closePop();if(gesture)stopGesture(false);
   if(pending){$('layerAlpha').dispatchEvent(new Event('change'))}
   if(dirty){
     const result=await native.askClose(P.name);
     if(result===2)return;
     if(result===0&&!await saveFile('sora'))return;
   }
   if(savedLabel==='Saving…'||saveInFlight||dirty&&savedLabel!=='Autosaved'){
     clearTimeout(saveTimer);
     while(saveInFlight)await new Promise(r=>setTimeout(r,25));
     if(savedLabel!=='Autosaved')await autosave();
   }
   if(dirty&&savedLabel!=='Autosaved'){
     message('Autosave did not finish','Save a .sora file or free disk space before closing. Your painting is still open.');return
   }
   canClose=true;
 }catch(e){message('Could not save',nativeError(e))}
 finally{nativeClosing=false;native.closeResult(canClose)}
}
function connectDesktop(){
 native.onClose(settleClose);native.onOpen(id=>nativeOpen(false,id));native.ready();
}
