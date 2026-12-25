const {run,shot,assert,out,fs,path}=require('./kit.cjs');
run(async p=>{
 const img=await p.evaluate(()=>{
  const t=performance.now(),s=Pond.make(),c=compositeProject(s),sc=canvas(540,405),g=context(sc);
  g.imageSmoothingQuality='high';g.drawImage(c,0,0,540,405);
  const frames=Frames.track(s,800);
  return {thumb:sc.toDataURL('image/webp',.93).split(',')[1],sample:[0,5,11,18,27].map(i=>frames.draw(i).toDataURL('image/png').split(',')[1]),generation:performance.now()-t}
 });
 assert(img.thumb.length>10000);
 const name=process.argv.includes('--refresh')?path.join(__dirname,'../src/studio/pond.webp'):out('pond.webp');
 fs.writeFileSync(name,Buffer.from(img.thumb,'base64'));
 img.sample.forEach((s,i)=>fs.writeFileSync(out('pond'+i+'.png'),Buffer.from(s,'base64')));
 console.log('water study generated',Math.round(img.generation),'ms',name);
});
