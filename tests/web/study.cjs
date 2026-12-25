const {run,assert,snap,file,fs,save}=require('./kit.cjs');
run(async p=>{
 await p.click('#navFile');const t=Date.now();
 await p.getByRole('button',{name:'Open symmetry study'}).click();await p.waitForFunction(()=>!busy&&P.name==='Midnight Bloom',null,{timeout:35000});
 console.log('Generated in',Date.now()-t,'ms');
 const meta=await p.evaluate(()=>({w:P.film.w,h:P.film.h,n:P.film.frames.length,times:ReelVideo.timing(P.film.frames,1),size:P.film.bytes,trimmed:P.film.trimmed,crc:IPV.crc(P.film.reader().seek(P.film.frames.length-1).data),final:IPV.crc(context(surface).getImageData(0,0,P.width,P.height).data)}));
 console.log('Frames',meta.n,'size',meta.size,'timed',meta.times.at(-1),'checksum',meta.crc,'visible',meta.final,'trimmed',meta.trimmed);
 assert.equal(meta.crc,meta.final);assert.ok(!meta.trimmed&&meta.n>40);
 fs.writeFileSync(file('Midnight Bloom.json'),JSON.stringify(meta));
 await save(p,()=>p.evaluate(()=>save('png')),'Midnight Bloom.png');
 await p.waitForFunction(()=>document.querySelector('#notify').hidden&&savedLabel==='Autosaved',null,{timeout:20000});await p.mouse.move(2,2);await snap(p,'study-ui');
 await save(p,()=>p.click('#save'),'Midnight Bloom.sora');
 if(process.env.STUDY_VIDEO==='1'){
  await p.click('#replayBtn');await snap(p,'study-film');await save(p,()=>p.click('#filmExport'),'Midnight Bloom.webm');
  await p.waitForFunction(()=>!busy);await p.click('#closeReplay');
  await p.locator('#openFile').setInputFiles(file('Midnight Bloom.sora'));
  await p.waitForFunction(()=>!busy&&document.querySelector('#notify').innerText.includes('Opened Midnight'));
  assert.deepEqual(await p.evaluate(()=>[P.layers.length,P.ruler.mode,P.ruler.count,P.film.frames.length,IPV.crc(P.film.reader().seek(P.film.frames.length-1).data)]),[9,'kaleido',8,meta.n,meta.crc])
 }
});
