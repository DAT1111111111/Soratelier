const {chromium}=require(process.env.PLAYWRIGHT||'playwright-core');
const assert=require('node:assert/strict'),path=require('node:path'),fs=require('node:fs'),{pathToFileURL}=require('node:url');
const file=n=>path.resolve(__dirname,n);
const build=file(process.env.SORA_HTML||'../Soratelier.html');

const url=(f=build)=>pathToFileURL(f).href;
const launch=async()=>await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true,args:['--disable-background-networking','--disable-component-update']});
const go=async(p,f=build)=>{await p.goto(url(f));await p.waitForFunction(()=>document.querySelector('#loading')?.hidden,{},{timeout:10000})};
const run=async(fn,size={width:1440,height:900})=>{
 const b=await launch(),p=await b.newPage({viewport:size,acceptDownloads:true});
 p.setDefaultTimeout(6000);const errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error('page',e.stack)});
 p.on('console',m=>{if(m.type()==='error'){errors.push(m.text());console.error('console',m.text().slice(0,220))}});
 try{await go(p);await fn(p,b);assert.deepEqual(errors,[]);console.log('PASS '+path.basename(process.argv[1]))}
 catch(e){console.error(e.stack,await p.evaluate(()=>[...document.querySelectorAll('#dialog[open],#loading:not([hidden]),#notify:not([hidden]),.filmResult:not([hidden])')].map(e=>e.innerText)).catch(()=>null));await p.screenshot({path:file(path.basename(process.argv[1])+'.fail.png')}).catch(()=>{});process.exitCode=1}finally{await b.close()}
};
const snap=(p,n)=>p.screenshot({path:file(n+'.png')});
const stroke=async(p,coords,steps=6)=>{const box=await p.locator('#surface').boundingBox();for(let i=0;i<coords.length;i++){
 const [x,y]=coords[i];await p.mouse.move(box.x+x*box.width,box.y+y*box.height,{steps:i?steps:1});if(!i)await p.mouse.down()
}await p.mouse.up()};
const slide=async(p,id,v)=>await p.locator('#'+id).evaluate((el,n)=>{el.value=n;for(const k of ['input','change'])el.dispatchEvent(new Event(k,{bubbles:true}))},v);
const save=async(p,click,n)=>{const [d]=await Promise.all([p.waitForEvent('download',{timeout:60000}),click()]);await d.saveAs(file(n));return d.suggestedFilename()};
module.exports={file,build,url,launch,go,run,snap,stroke,save,slide,assert,fs,path};
