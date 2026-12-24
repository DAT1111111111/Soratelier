'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replaceAll('\r\n','\n');
let page=read('Soratelier.html');
function change(from,to,count=1){
 const list=page.split(from);
 if(list.length-1!==count)throw Error('The source changed. Check the desktop integration at '+from.slice(0,52));
 page=list.join(to)
}
change('function useProject(p,fresh=false){','function useProject(p,fresh=false,documentId=null){\n soraDesktop.setProject(documentId);');
change('async function saveFile(type){','async function saveFile(type,saveAs=false){');
change("download(blob,name+suffix);if(type==='sora'", "const written=await nativeSave(blob,name+suffix,type,saveAs);if(!written)return false;if(type==='sora'");
change("toast('Download started · '+name+suffix+filmNote);","toast((type==='sora'?'Saved · ':'Exported · ')+written+filmNote);");
change('}finally{busy=false}\n}\nfunction save(type=', 'return true;\n }finally{busy=false}\n}\nfunction save(type=');
change("await saveFile('sora');dialog.close();next()","if(await saveFile('sora')){dialog.close();next()}");
change("function save(type='sora'){saveFile(type).catch(e=>message('Could not save',e.message))}","function save(type='sora',saveAs=false){saveFile(type,saveAs).catch(e=>message('Could not save',nativeError(e)))}");
change('async function readFile(file,asLayer=false){','async function readFile(file,asLayer=false,documentId=null){');
change("busy=false;useProject(p,true);dirty=ext==='ipv'", "busy=false;useProject(p,true,p.recovered?null:documentId);dirty=ext==='ipv'");
change("async function writeReplay(blob,name,type){download(blob,name);return true}", "async function writeReplay(blob,name,type){return !!(await nativeSave(blob,name,type,true))}");
change("if(asLayer)load();else guard(load)","if(asLayer||!dirty)await load();else guard(load)");
change("$('openFile').click()",'nativeOpen()',2);
change("$('importFile').click()",'nativeOpen(true)');
change("$('openPSD').click()",'nativeOpen()');
change('async function saveBrushPackage(blob,name){download(blob,name);return true}',"async function saveBrushPackage(blob,name){return !!(await nativeSave(blob,name,'brush',true))}");
change("['Save project (.sora)',()=>save(),'Ctrl S','save'],","['Save project (.sora)',()=>save(),'Ctrl S','save'],['Save project as…',()=>save('sora',true),'Ctrl Alt S','save'],");
change("s:()=>save(e.shiftKey?'png':'sora')","s:()=>save(e.shiftKey?'png':'sora',e.altKey)");
change("['Save project / Open','Ctrl S / Ctrl O']","['Save project / Open','Ctrl S / Ctrl O'],['Save project as…','Ctrl Alt S']");
change('Save downloads a layered .sora file. Browser autosave keeps only the latest project. Use File → Open to return to a downloaded project.','Save writes a layered .sora file. File → Save project as… writes a separate copy. The Windows app keeps one local autosave.');
change('are saved in this browser.','are saved on this computer.');
change('Browser storage is unavailable.','Local storage is unavailable.');
change('Browser autosave unavailable.','Local autosave unavailable.');
change("window.addEventListener('beforeunload',e=>{if(gesture||dirty&&savedLabel!=='Autosaved'){e.preventDefault();e.returnValue=''}});",'// The Windows close request waits for the local autosave.');
change('async function boot(){',read('track.js')+'\n'+read('windows.js')+'\nasync function boot(){');
change("$('loading').hidden=true;requestAnimationFrame(fit)","$('loading').hidden=true;requestAnimationFrame(fit);connectDesktop()");
change('}else dirty=true;','}else dirty=false;');
fs.mkdirSync(path.join(__dirname,'app'),{recursive:true});
fs.copyFileSync(path.join(__dirname,'build/icon.png'),path.join(__dirname,'app/icon.png'));
fs.writeFileSync(path.join(__dirname,'app/index.html'),page);
console.log('Built Windows view, '+Buffer.byteLength(page)+' bytes.');
