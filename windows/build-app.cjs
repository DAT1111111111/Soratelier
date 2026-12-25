'use strict';
const fs=require('node:fs'),path=require('node:path');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8').replaceAll('\r\n','\n');
let page=read('Soratelier.html');
function change(from,to,count=1){
 const list=page.split(from);
 if(list.length-1!==count)throw Error('The source changed. Check the desktop integration at '+from.slice(0,52));
 page=list.join(to)
}
change('async function boot(){',read('track.js')+'\n'+read('windows.js')+'\nasync function boot(){');
fs.mkdirSync(path.join(__dirname,'app'),{recursive:true});
fs.copyFileSync(path.join(__dirname,'build/icon.png'),path.join(__dirname,'app/icon.png'));
fs.writeFileSync(path.join(__dirname,'app/index.html'),page);
console.log('Built Windows view, '+Buffer.byteLength(page)+' bytes.');
