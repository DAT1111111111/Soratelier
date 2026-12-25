'use strict';
// Start the unmodified Windows entry point under an isolated test profile.
// All picker results in this harness point at generated files in its temporary run folder.
const {app,dialog}=require('electron');
const path=require('node:path'),fs=require('node:fs');
const base=path.resolve(process.env.SORATELIER_TEST);
if (!base || !path.basename(base).startsWith('run-'))throw Error('Unexpected test root');
fs.mkdirSync(path.join(base,'profile'),{recursive:true});
app.setPath('userData',path.join(base,'profile'));
app.setPath('sessionData',path.join(base,'profile'));
const state=global.__soraTest={open:null,save:null,answer:2,events:[]};
const dest=name=>{if(name!==path.basename(name))throw Error('Use test file names only');return path.join(base,name)};
// Check the share handoff with the real system API, without showing a
// target chooser or sending anything during a test.
const proc=require('node:child_process'),execute=proc.execFile;
proc.execFile=function(program,args,opts,done){
 if(path.basename(program)==='SoratelierShare.exe'){
  if(args.length!==1||path.dirname(args[0])!==base)throw Error('Unexpected share destination');
  return execute(program,args.concat('--verify'),opts,(error,...data)=>{
   state.events.push(['share-verified',path.basename(args[0]),error?.code||0]);
   done(error,...data)
  })
 }
 return execute(...arguments)
};
dialog.showSaveDialog=async(_win,opts)=>{
  const v=state.save;state.events.push(['save',opts.title,path.basename(opts.defaultPath),v]);state.save=null;
  return v?{filePath:dest(v),canceled:false}:{canceled:true}
};
dialog.showOpenDialog=async(_win,opts)=>{
  const v=state.open;state.events.push(['open',opts.title,v]);state.open=null;
  return v?{filePaths:[dest(v)],canceled:false}:{filePaths:[],canceled:true}
};
dialog.showMessageBox=async(_win,opts)=>{
  state.events.push(['question',opts.title,opts.message,state.answer]);return {response:state.answer};
};
dialog.showErrorBox=(title,msg)=>{console.error('Host reported',title,msg);app.exit(40)};
app.on('browser-window-created',(_event,win)=>{
  win.show=()=>{};win.focus=()=>{};win.maximize=()=>{};
  win.webContents.setBackgroundThrottling(false);
  win.webContents.on('preload-error',(_e,_p,err)=>console.error('Preload error',err));
  win.webContents.on('did-fail-load',(_e,code,msg)=>console.error('Load failed',code,msg))
});
if(process.env.SORATELIER_PACKED_TEST==='1'){
 require('../windows/dist/win-unpacked/resources/app.asar/app/main.cjs')
}else require('../windows/app/main.cjs');
