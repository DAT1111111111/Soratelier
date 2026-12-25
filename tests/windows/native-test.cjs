const { _electron:electron }=require('playwright-core');
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict');
const run=fs.mkdtempSync(path.join(__dirname,'run-'));
const out=name=>path.join(run,name),assertSaved=name=>assert.ok(fs.statSync(out(name)).size>1000,name);
const exe=require('../windows/node_modules/electron');
const source=path.join(__dirname,'host.cjs');
let app,p,issues=[];
async function launch(argv=[]){
 app=await electron.launch({executablePath:exe,args:[source,...argv],env:{...process.env,SORATELIER_TEST:run},timeout:60000});
 p=await app.firstWindow({timeout:60000});p.setDefaultTimeout(25000);
 p.on('pageerror',e=>issues.push(e.message));p.on('console',m=>{if(m.type()==='error')issues.push(m.text())});
 await p.waitForFunction(()=>document.querySelector('#loading')?.hidden&&typeof IPV!=='undefined'&&typeof P!=='undefined'&&P?.film?.frames?.length>0,null,{timeout:60000,polling:85});
 assert.equal(path.resolve(await app.evaluate(({app})=>app.getPath('userData'))),out('profile'));
}
async function inject(v){await app.evaluate((_e,x)=>Object.assign(global.__soraTest,x),v)}
const state=async()=>app.evaluate(()=>global.__soraTest);
const evalp=q=>p.evaluate(q);
const click=id=>p.locator('#'+id).click();
const menu=label=>p.getByRole('button',{name:label,exact:true}).first().click();
const wait=async q=>{const until=Date.now()+40000;while(Date.now()<until){if(await evalp(q))return;await p.waitForTimeout(80)}throw Error('Timed out waiting for '+q)};
const hash=()=>evalp('IPV.crc(context(compositeProject(P)).getImageData(0,0,P.width,P.height).data)');
async function draw(x=.45,y=.25){
 const r=await p.locator('#surface').boundingBox();const px=r.x+r.width*x,py=r.y+r.height*y;
 await p.mouse.move(px,py);await p.mouse.down();await p.mouse.move(px+104,py+42,{steps:8});await p.mouse.up();
}
async function open(name,guard=false){
 await inject({open:name});await click('navFile');await menu('Open project or image');
 if(guard){await p.locator('#accept').waitFor();await click('accept')}
 await wait("!busy && !dialog.open && document.getElementById('notify').textContent.startsWith('Opened ')")
}
async function write(name,type){
 await inject({save:name});const saved=await p.evaluate(t=>saveFile(t),type);assert.equal(saved,true);assertSaved(name)
}
async function stop(){if(app)await app.evaluate(({app})=>app.exit(0)).catch(()=>{});app=null}
async function closeClean(){
 const done=app.waitForEvent('close',{timeout:30000});await app.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()}).catch(()=>{});await done;app=null;
}
(async()=>{
 console.log('Run dir',run);
 try{
 await launch();
 console.log('Startup',await p.title(),await evalp('[P.width,P.height,P.layers.length,typeof process,typeof require]'));
 const pristine=await hash();await draw();const edit=await hash();assert.notEqual(edit,pristine);assert.equal(await evalp('dirty'),true);
 assert.equal(await evalp("saveFile('sora')"),false);assert.equal(await evalp('dirty'),true);
 await click('navFile');await menu('New canvas');await click('saveFirst');await wait('!busy');assert.equal(await evalp("dialog.open&&!!document.getElementById('saveFirst')"),true);
 await click('cancel');assert.equal(await hash(),edit);console.log('Save cancellation protects open project');
 const name='Vịnh Nắng 01.sora';await inject({save:name});await click('save');await wait('!busy && !dirty');assertSaved(name);assert.ok(fs.statSync(out(name)).size>4194304);
 const savedFirst=fs.readFileSync(out(name));const asked=(await state()).events.length;
 await draw(.25,.62);const second=await hash();assert.notEqual(second,edit);await p.keyboard.press('Control+s');await wait('!busy && !dirty');
 assert.equal((await state()).events.length,asked);assert.ok(!savedFirst.equals(fs.readFileSync(out(name))));
 console.log('Unicode multi-chunk save and immediate Ctrl+S overwrite successful');
 await inject({save:'another.sora'});await p.keyboard.press('Control+Alt+s');await wait('!busy');assertSaved('another.sora');
 fs.writeFileSync(out('another.sora'),'outside edit');await draw(.34,.33);await inject({answer:1});assert.equal(await evalp("saveFile('sora')"),false);assert.equal(fs.readFileSync(out('another.sora'),'utf8'),'outside edit');
 await inject({answer:0,save:'recovered.sora'});assert.equal(await evalp("saveFile('sora')"),true);assertSaved('recovered.sora');assert.equal(fs.readFileSync(out('another.sora'),'utf8'),'outside edit');
 await open(name);assert.equal(await hash(),second);assert.equal(await evalp('P.layers.length'),10);
 console.log('Save As, external change detection, first project reopens with matching pixels');
 assert.ok(await evalp('P.film.frames.length>=12'));
 const track=await evalp('P.film.frames.map(f=>f.kind)');assert.ok(track.includes(1));
 await click('replayBtn');await inject({save:'native-video.webm'});await click('filmExport');await wait('!busy');assertSaved('native-video.webm');
 await inject({save:'native-still.png'});await click('filmStill');await wait('!busy');assertSaved('native-still.png');
 await app.evaluate(({BrowserWindow})=>BrowserWindow.getAllWindows()[0].close());await wait("!document.getElementById('replay').open");
 assert.equal(await hash(),second);assert.deepEqual(await evalp('P.film.frames.map(f=>f.kind)'),track);console.log('Native replay, WebM and still, close player, unchanged painting');
 await write('out.ora','ora');await write('out.png','png');await write('out.jpg','jpg');await write('out-trans.png','alpha');await write('out-layer.png','layer');
 await open('out.ora');assert.equal(await hash(),second);
 await inject({open:'out-layer.png'});await click('navFile');await menu('Import image as layer');await wait('!busy && P.layers.length===11');
 console.log('OpenRaster round trip, PNG, JPEG, raw layer, native image import passed');
 await wait("savedLabel==='Autosaved'");
 const restored=await hash();await inject({answer:2});await app.evaluate(({BrowserWindow})=>{BrowserWindow.getAllWindows()[0].close()});
 await p.waitForTimeout(320);assert.equal(await hash(),restored);
 await inject({answer:1});await closeClean();await launch();assert.equal(await hash(),restored);
 console.log('Cancel closing, keep local session, fresh process autosave restoration passed');
 await draw(.56,.52);const third=await hash();await inject({answer:0,save:'close-save.sora'});await closeClean();assertSaved('close-save.sora');
 await launch([out(name)]);await wait("!busy && P.layers.length===10 && document.getElementById('notify').textContent.startsWith('Opened ')");assert.equal(await hash(),second);
 console.log('Close with save and command-line project opening passed');
 await open('close-save.sora');assert.equal(await hash(),third);
 await click('navFile');await menu('Open symmetry study');await wait("!busy && P.name==='Midnight Bloom'");
 assert.deepEqual(await evalp("[P.layers.length,P.ruler.mode,P.ruler.count,P.film.frames.length]"),[9,'kaleido',8,61]);
 await wait("savedLabel==='Autosaved'");await p.mouse.move(2,2);
 assert.deepEqual(await p.locator('#tools [data-tool]').evaluateAll(items=>items.map(el=>el.dataset.tool).sort()),
    'brush eraser smudge blur liquify bucket gradient drop select lasso wand move transform line rect circle vector text panels hand'.split(' ').sort());
 await p.keyboard.press('p');await wait("document.getElementById('replay').open");
 assert.equal(await evalp("document.getElementById('filmCanvas').width"),960);
 await inject({save:'Midnight Bloom.webm'});await click('filmExport');await wait('!busy');assertSaved('Midnight Bloom.webm');
 await click('closeReplay');await write('Midnight Bloom.sora','sora');await write('Midnight Bloom.png','png');
 await p.keyboard.press('s');assert.equal(await evalp('tool'),'smudge');await click('copyVisible');
 const original=await hash();await draw(.49,.25);const smeared=await hash();assert.notEqual(smeared,original);
 await p.keyboard.press('k');assert.equal(await evalp('tool'),'blur');await draw(.42,.21);assert.notEqual(await hash(),smeared);
 await p.keyboard.press('Control+z');assert.equal(await hash(),smeared);await p.keyboard.press('Control+z');assert.equal(await hash(),original);
 await open('Midnight Bloom.sora',true);assert.equal(await hash(),original);
 assert.deepEqual(await evalp("[P.layers.length,P.ruler.mode,P.ruler.count,P.film.frames.length]"),[9,'kaleido',8,61]);
 console.log('Native study, video and layered export, mirrored smudge/blur, undo and reopen passed');
 assert.deepEqual(fs.readdirSync(run).filter(x=>x.endsWith('.tmp')),[]);
 await closeClean();assert.deepEqual(issues,[]);console.log('All native integration checks passed')
 }catch(e){console.error('failure',String(e),issues);if(app){console.error((await state().catch(()=>({}))).events?.slice(-5));console.error(await evalp("[busy,dirty,dialog.innerText,document.getElementById('notify').textContent,P.name,savedLabel]").catch(()=>''))}throw e}
 finally{await stop()}
})().catch(e=>{console.error(e);process.exitCode=1})
