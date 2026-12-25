const {run,snap,slide,assert}=require('./kit.cjs');
run(async p=>{
 const click=s=>p.click('#'+s),esc=()=>p.keyboard.press('Escape');
 await snap(p,'main');await click('presetName');await snap(p,'library');
 assert.equal(await p.locator('.brushItem').count(),22);
 await click('shelf-Nature');await click('preset-leaf');await click('tune');await snap(p,'settings');await esc();
 await click('symmetry');await click('ruler-kaleido');await slide(p,'rulerCount',7);await snap(p,'symmetry');await esc();
 await click('tool-smudge');await snap(p,'wet');await click('replayBtn');await snap(p,'player');
 await click('filmPlay');await p.waitForTimeout(1250);await snap(p,'playing');await esc();
 for(const [width,height] of [[1920,1080],[1536,864],[1366,768],[1280,720],[1152,720],[1024,768],[960,640],[860,640],[820,640],[768,1024],[540,800],[390,844]]){
  await p.setViewportSize({width,height});
  await p.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));
  console.log(width,height,await p.evaluate(()=>Object.fromEntries(['tools','opts','title','headBtns','inspector'].map(key=>[key,[$(key).scrollWidth-$(key).clientWidth,$(key).scrollHeight-$(key).clientHeight]]).filter(([k,v])=>v[0]>1||v[1]>1))),await p.evaluate(()=>[$('headBtns').getBoundingClientRect().right-innerWidth,$('title').clientWidth,$('docName').clientWidth]));
  if([1366,960,390].includes(width))await snap(p,'view'+width);
 }
});
