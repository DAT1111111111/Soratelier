/* Android document exchange. No selected file becomes executable markup.
   The web fallback lets the same build run in a browser for touch QA. */
const Device=(()=>{
 let job=null;
 const key=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),x=>x.toString(16).padStart(2,'0')).join('');
 const encoded=b=>new Promise((resolve,reject)=>{
  const reader=new FileReader();
  reader.onload=()=>resolve(reader.result.split(',')[1]);
  reader.onerror=()=>reject(Error('Could not read the export.'));
  reader.readAsDataURL(b)
 });
 const start=action=>new Promise((resolve,reject)=>{
  if(job){reject(Error('Finish choosing the current file first.'));return}
  const id=key();
  job={id,resolve,reject};
  try{if(!action(id))throw Error('Could not start the Android document picker. Check that storage is available.')}
  catch(e){job=null;reject(e)}
 });
 function result(id,value,error,canceled){
  if(!job||job.id!==id)return;
  const j=job;job=null;
  if(error)j.reject(Error(error));else j.resolve(canceled?null:value)
 }
 async function save(blob,name,share=false){
  if(!blob?.size)throw Error('The export is empty.');
  if(!window.SoraFiles){
   const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(blob);a.click();
   setTimeout(()=>URL.revokeObjectURL(a.href),60000);return name
  }
  if(blob.size>512*1024*1024)throw Error('The mobile export limit is 512 MB. Try reducing the image size or exporting a single layer.');
  if(job)throw Error('Another file operation is active.');
  const id=key();
  if(!SoraFiles.begin(id,name,blob.size))throw Error('Could not prepare this file. Check available space.');
  try {
   const chunk=384*1024;
   for(let pos=0;pos<blob.size;pos+=chunk){
    const bytes=await encoded(blob.slice(pos,pos+chunk));
    if(!SoraFiles.append(id,bytes))throw Error('The file did not finish writing. Check available storage.');
    if(pos && (pos/chunk)%12===0 && !dialog.open && !$('replay').open)toast('Preparing file · '+Math.floor(100*pos/blob.size)+'%')
   }
   const reply=await new Promise((resolve,reject)=>{
    job={id,resolve,reject};
    try{if(!SoraFiles.commit(id,!!share))throw Error('Could not finalize this file.')}
    catch(e){job=null;reject(e)}
   });
   return reply
  }catch(e){SoraFiles.abort(id);throw e}
 }
 async function pick(type='open',input=null){
  if(job||busy||gesture)return;
  if(!window.SoraFiles){
   if(type==='reference')input=$('referenceFile');
   HTMLInputElement.prototype.click.call(input||$(type==='layer'?'importFile':type==='psd'?'openPSD':'openFile'));
   return
  }
  const brush=type==='brush'||type==='kit';let file;
  busy=true;
  try{
   const data=await start(id=>SoraFiles.open(id,type));
   if(!data)return;
   const {name,type:mime,size,handle}=JSON.parse(data);
   if(!/^[a-f0-9]{32}$/.test(handle)||!Number.isSafeInteger(size))throw Error('Invalid file selection.');
   const response=await fetch('/read/'+handle,{cache:'no-store',credentials:'omit'});
   if(!response.ok)throw Error('Could not read the selected file.');
   const b=await response.blob();if(b.size!==size)throw Error('The selected file is incomplete.');
   file=new File([b],name,{type:mime});
  }catch(e){
   if(brush&&$('error'))$('error').textContent=e.message;else message('Open file',e.message);
  }finally{busy=false}
  if(!file)return;
  if(brush){if(input?.isConnected)await input.onchange({picked:file});return}
  if(type==='psd'&&!/\.psd$/i.test(file.name))file=new File([file],file.name+'.psd');
  if(type==='reference'){await Reference.load(file);return}
  await readFile(file,type==='layer')
 }
 function attach(){
  for(const [id,kind] of Object.entries({openFile:'open',openPSD:'psd',importFile:'layer'})){
   const input=$(id);
   input.click=()=>pick(kind,input)
  }
 }
 return {save,pick,result,key,attach,get active(){return !!job}};
})();
window.SoraMobile={
 result:Device.result,
 pause(){
  if(!P||Gallery.visible())return;
  Touch.interrupt();Workshop.interrupt();
  if(savedLabel==='Saving…'){clearTimeout(saveTimer);autosave()}
 },
 back(){
  if(Device.active)return true;
  if($('replay').open){$('closeReplay')?.click();return true}
  if(dialog.open){if(dialog.dispatchEvent(new Event('cancel',{cancelable:true})))dialog.close();return true}
  if(!pop.hidden){closePop();return true}
  if(busy)return true;
  if(Gallery.visible())return false;
  if($('inspector').classList.contains('open'))closeSide();
  else if(Workshop.current)Workshop.cancel();
  else if(Perspective.editing)Perspective.endEdit(false);
  else if(placing)stopPlacing();
  else if(document.body.classList.contains('focus'))focusMode();
  else if(tool==='drop')setTool(previousTool);
  else Gallery.home();
  return true
 }
};
