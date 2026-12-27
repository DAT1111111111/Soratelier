'use strict';
const {app, BrowserWindow, Menu, dialog, ipcMain, nativeTheme, session}=require('electron');
const fs = require('node:fs/promises');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const {randomUUID} = require('node:crypto');
const {constants} = require('node:fs');
const entry = path.join(__dirname,'index.html');
const entryURL = pathToFileURL(entry).href;
const ICON = path.join(__dirname,'icon.png');
const MAX_BYTES = 640 * 1024 * 1024;
const CHUNK = 2 * 1024 * 1024;
const kinds = {
  sora:['Soratelier project','sora'],psd:['Photoshop document','psd'],brush:['Soratelier brush','sorabrush'],kit:['Soratelier studio kit','sorakit'],ora:['OpenRaster document','ora'],
  svg:['SVG layer','svg'],png:['PNG image','png'],alpha:['PNG with transparency','png'],layer:['PNG layer','png'],jpg:['JPEG image','jpg'],webm:['WebM video','webm'],
  gif:['Animated GIF','gif'],share:['PNG for Windows Share','png'],soraCopy:['Soratelier project','sora']
};
const images=['png','jpg','jpeg','webp','bmp','gif'];
const projects=['sora','ora','psd','ipv'];
const types = [...projects,...images];
let win=null,ready=false,closeRequest=false,allowClose=false,queued=[],current=null;
let pendingRead=null, lastRead=null, pendingSave=null, choosing=false, lastFolder=null;
app.setName('Soratelier');
app.setAppUserModelId('Soratelier.Paint.Studio');
app.commandLine.appendSwitch('disable-background-networking');
app.commandLine.appendSwitch('disable-component-update');
function candidate(argv,wd=process.cwd()){
  const file=argv.slice(1).find(x=>typeof x==='string'&&!x.startsWith('-')&&types.includes(path.extname(x).slice(1).toLowerCase()));
  return file ? path.resolve(wd,file) : null;
}
function focus(){
  if(!win||win.isDestroyed())return;
  if(win.isMinimized())win.restore();
  win.show();win.focus();
}
function queueOpen(file){
  if(!file)return;
  queued=[{id:randomUUID(),file}];dispatchOpen();
}
function dispatchOpen(){
  if(ready && queued.length && !win.isDestroyed())win.webContents.send('studio:open-request',queued[0].id);
}
function verify(event){
  if(!win||win.isDestroyed()||event.sender!==win.webContents||event.senderFrame!==win.webContents.mainFrame||event.senderFrame.url!==entryURL)
    throw Error('Invalid application frame.');
}
function handle(topic,fn){
  ipcMain.handle('studio:'+topic,async(e,...args)=>{verify(e);return fn(...args)});
}
function listen(topic,fn){
  ipcMain.on('studio:'+topic,(e,...args)=>{verify(e);fn(...args)});
}
function fingerprint(stat){return [stat.size,stat.mtimeMs,stat.ino,stat.dev].join('/')}
async function stamp(file){
  try{return fingerprint(await fs.stat(file))}catch(e){if(e.code==='ENOENT')return null;throw e}
}
async function stopRead(){
 const r=pendingRead;pendingRead=null;
 if(r)await r.handle.close().catch(()=>{});
}
async function discardWrite(){
 const s=pendingSave;pendingSave=null;
 if(s){
   await s.handle.close().catch(()=>{});
   await fs.unlink(s.temp).catch(()=>{});
 }
}
async function askOpen(asLayer,requestId){
  if(choosing||pendingSave||pendingRead)throw Error('Finish the current file operation first.');
  let file;
  if(requestId){
    const item=queued.find(q=>q.id===requestId);
    if(!item)return null;file=item.file;queued=[];
  }else{
    choosing=true;
    try{
      const result=await dialog.showOpenDialog(win,{
        title:asLayer==='reference'?'Choose a reference image':asLayer?'Import image as layer':'Open in Soratelier',defaultPath:lastFolder||app.getPath('pictures'),
        properties:['openFile','dontAddToRecent'],
        filters:asLayer?[{name:'Images',extensions:images}]:[
          {name:'Paintings and images',extensions:types},{name:'Soratelier projects',extensions:['sora']},
          {name:'Photoshop PSD',extensions:['psd']},{name:'OpenRaster',extensions:['ora']},{name:'ibisPaint projects',extensions:['ipv']},{name:'Images',extensions:images}]
      });
      if(result.canceled||!result.filePaths.length)return null;file=result.filePaths[0]
    } finally{choosing=false}
  }
  if(!(asLayer?images:types).includes(path.extname(file).slice(1).toLowerCase()))throw Error('Unsupported file extension.');
  const handle=await fs.open(file,constants.O_RDONLY);
  try{
    const stat=await handle.stat();
    if(!stat.isFile()||stat.size===0||stat.size>MAX_BYTES)throw Error('Choose a nonempty file no larger than 640 MiB.');
    const id=randomUUID();
    pendingRead={handle,file,stat,id,read:0};lastFolder=path.dirname(file);
    return {id,size:stat.size,name:path.basename(file)};
  }catch(e){await handle.close();throw e}
}
async function nextPart(id){
  const r=pendingRead;if(!r||r.id!==id)throw Error('The selected file is no longer open.');
  const chunk=Buffer.alloc(Math.min(CHUNK,r.stat.size-r.read));
  const {bytesRead}=await r.handle.read(chunk,0,chunk.length,r.read);
  if(!bytesRead)throw Error('Source file changed during reading.');
  r.read+=bytesRead;
  if(r.read===r.stat.size){
    if(fingerprint(await r.handle.stat())!==fingerprint(r.stat))throw Error('File changed during opening. Open it again.');
    lastRead={file:r.file,stamp:fingerprint(r.stat),id:r.id};
    await stopRead();
  }
  return bytesRead===chunk.buffer.byteLength?chunk.buffer:chunk.buffer.slice(chunk.byteOffset,chunk.byteOffset+bytesRead);
}
function safeName(name){
  const v=String(name).replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,150);
  return /^(con|prn|aux|nul|lpt[0-9]|com[0-9])\./i.test(v)?'Painting-'+v:v
}
async function chooseTarget(kind,name,saveAs,size){
 if(choosing||pendingSave||pendingRead)throw Error('Finish the current file operation first.');
 if(!Object.hasOwn(kinds,kind)||!Number.isSafeInteger(size)||size<1||size>MAX_BYTES)throw Error('Unsupported output type or size.');
 const [label,ext]=kinds[kind];
 let file=null,old=null;
 choosing=true;
 try{
  if(kind==='sora'&&current&&!saveAs){
    old=await stamp(current.file);
    if(old===current.stamp)file=current.file;
    else{
      const {response}=await dialog.showMessageBox(win,{type:'warning',title:'File changed',message:'This project has changed on disk.',detail:'Save a new copy to keep the other version.',buttons:['Save As…','Cancel'],defaultId:0,cancelId:1,noLink:true});
      if(response!==0)return null;
    }
  }
  if(!file){
   const folder=lastFolder||(current&&path.dirname(current.file))||app.getPath('pictures');
   const chosen=await dialog.showSaveDialog(win,{
     title:kind==='sora'?'Save Soratelier project':kind==='share'?'Save PNG for sharing':'Export '+label,
     defaultPath:path.join(folder,safeName(name)),buttonLabel:kind==='sora'?'Save':kind==='share'?'Save & share':'Export',
     filters:[{name:label,extensions:ext==='jpg'?['jpg','jpeg']:[ext]}],
     properties:['showOverwriteConfirmation','createDirectory','dontAddToRecent']
   });
   if(chosen.canceled||!chosen.filePath)return null;
   file=chosen.filePath;
   const picked=path.extname(file).slice(1).toLowerCase();
   if(picked!==ext&&!(ext==='jpg'&&picked==='jpeg'))throw Error('Choose a file ending in .'+ext+'.');
   old=await stamp(file);
  }
  const id=randomUUID(),temp=path.join(path.dirname(file),'.soratelier-'+id+'.tmp');
  const handle=await fs.open(temp,'wx');
  pendingSave={handle,file,temp,old,id,kind,size,written:0};
  return id;
 }finally{choosing=false}
}
async function writePart(id,part){
 const s=pendingSave;
 if(!s||id!==s.id||!(part instanceof ArrayBuffer)||!part.byteLength||part.byteLength>CHUNK||s.written+part.byteLength>s.size)throw Error('Unexpected save chunk.');
 const data=new Uint8Array(part);
 let index=0;
 while(index<data.length){
   const {bytesWritten}=await s.handle.write(data,index,data.length-index,s.written);
   if(bytesWritten<1)throw Error('Unable to finish writing.');
   s.written+=bytesWritten;index+=bytesWritten
 }
}
// Only a freshly completed PNG from the native save dialog can reach
// the Windows picker. No arbitrary renderer paths or command strings.
function sharePNG(file){
 const packed=path.basename(path.dirname(__dirname))==='app.asar';
 const helper=path.resolve(__dirname,packed?'../../SoratelierShare.exe':'../build/SoratelierShare.exe');
 const fail=()=>{if(win&&!win.isDestroyed())dialog.showMessageBox(win,{
  title:'Share PNG',type:'info',message:'Your PNG was saved.',
  detail:'Windows Share could not start. You can share the saved image from File Explorer.'})};
 try{
  require('node:child_process').execFile(helper,[file],{windowsHide:true},e=>{if(e)fail()})
 }catch{fail()}
}
async function commit(id){
 const s=pendingSave;
 if(!s||s.id!==id||s.size!==s.written)throw Error('Incomplete save. Try saving again.');
 try{
   await s.handle.sync();await s.handle.close();
   if(await stamp(s.file)!==s.old)throw Error('The destination changed during saving. Choose a new file.');
   await fs.rename(s.temp,s.file);
   pendingSave=null;lastFolder=path.dirname(s.file);
   if(s.kind==='sora')current={file:s.file,stamp:await stamp(s.file)};
   if(s.kind==='share')sharePNG(s.file);
   return path.basename(s.file);
 }catch(e){await discardWrite();throw e}
}
// Each job is an independent, byte-aligned non-final DEFLATE segment.
const zlib=require('node:zlib');
const deflateRaw=require('node:util').promisify(zlib.deflateRaw);
async function deflateSegment(raw){
 if(!(raw instanceof ArrayBuffer)||raw.byteLength===0||raw.byteLength>8*1024*1024)throw Error('Invalid replay segment size.');
 const compressed=await deflateRaw(raw,{level:6,chunkSize:128*1024,finishFlush:zlib.constants.Z_SYNC_FLUSH});
 return compressed.buffer.slice(compressed.byteOffset,compressed.byteOffset+compressed.byteLength)
}
// Apply the renderer's choice before ready-to-show. Native theme changes also
// update the Windows title bar, file dialogs and prefers-color-scheme.
function windowColor(){return nativeTheme.shouldUseDarkColors ? '#1c1e29' : '#ffffff'}
function routes(){
 const refresh=()=>{if(win&&!win.isDestroyed())win.setBackgroundColor(windowColor())};
 nativeTheme.on('updated',refresh);
 listen('appearance',mode=>{
  if(!['system','dark','light'].includes(mode))return;
  if(nativeTheme.themeSource!==mode)nativeTheme.themeSource=mode;
  refresh()
 });
 handle('deflate-segment',deflateSegment);
 handle('pick',askOpen);handle('read',nextPart);
 handle('abort-read',async id=>{if(id===pendingRead?.id)await stopRead()});
 handle('begin',chooseTarget);handle('write',writePart);handle('commit',commit);
 handle('abort-save',async id=>{if(id===pendingSave?.id)await discardWrite()});
 listen('use-project',id=>{
   current=lastRead&&id===lastRead.id&&path.extname(lastRead.file).toLowerCase()==='.sora'?lastRead:null;lastRead=null
 });
 listen('ready',()=>{ready=true;dispatchOpen()});
 listen('close-result',answer=>{
   if(!closeRequest)return;
   closeRequest=false;
   if(answer===true&&!pendingSave&&!choosing){allowClose=true;win.close()}
 });
 handle('ask-close',async name=>{
   const r=await dialog.showMessageBox(win,{title:'Soratelier',type:'question',
     message:'Save changes to “'+String(name).slice(0,110)+'”?',
     detail:'Save keeps a layered .sora file. You can also keep this painting in My paintings on this computer.',
     buttons:['Save project','Keep autosave only','Cancel'],cancelId:2,defaultId:0,noLink:true});
   return r.response;
 });
}
function create(){
 Menu.setApplicationMenu(null);
 const ses=session.defaultSession;
 ses.setPermissionRequestHandler((_wc,_p,cb)=>cb(false));
 ses.setPermissionCheckHandler(()=>false);
 ses.webRequest.onBeforeRequest({urls:['http://*/*','https://*/*','ws://*/*','wss://*/*']},(_d,cb)=>cb({cancel:true}));
 const screen=require('electron').screen.getPrimaryDisplay().workAreaSize;
 const width=Math.min(1470,Math.round(screen.width*.94)),height=Math.min(970,Math.round(screen.height*.92));
 win=new BrowserWindow({show:false,width,height,minWidth:Math.min(740,screen.width),minHeight:Math.min(540,screen.height),
   center:true,title:'Soratelier',backgroundColor:windowColor(),icon:ICON,autoHideMenuBar:true,
   webPreferences:{preload:path.join(__dirname,'preload.cjs'),nodeIntegration:false,sandbox:true,contextIsolation:true,webSecurity:true,webviewTag:false,devTools:!app.isPackaged,spellcheck:false,navigateOnDragDrop:false}
 });
 win.setMenu(null);
 win.webContents.setWindowOpenHandler(()=>({action:'deny'}));
 win.webContents.on('will-navigate',e=>e.preventDefault());
 win.on('close',e=>{
   if(!ready||allowClose||win.webContents.isCrashed())return;
   e.preventDefault();if(closeRequest||choosing)return;
   closeRequest=true;win.webContents.send('studio:close-request')
 });
 win.on('closed',()=>{ready=false;win=null});
 win.once('ready-to-show',()=>{if(!win)return;if(screen.width<1536||screen.height<910)win.maximize();focus()});
 win.loadFile(entry).catch(err=>{dialog.showErrorBox('Soratelier',String(err));allowClose=true;app.quit()});
}
const requested=candidate(process.argv);
if(!app.requestSingleInstanceLock({launchFile:requested}))app.quit();
else{
  queueOpen(requested);
  app.on('second-instance',(_e,argv,cwd,data)=>{focus();queueOpen(data?.launchFile||candidate(argv,cwd))});
  app.on('window-all-closed',async()=>{await Promise.all([stopRead(),discardWrite()]);app.quit()});
  app.whenReady().then(()=>{routes();create()}).catch(e=>{dialog.showErrorBox('Soratelier',e.message);app.quit()})
}
