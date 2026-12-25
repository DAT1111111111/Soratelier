const {run,click,label,assert,shot}=require('./kit.cjs');
run(async p=>{
 const tap=id=>click(p,id);
 const resize=async(width,height)=>{await p.setViewportSize({width,height});await p.waitForTimeout(220)};
 const field=async id=>{
  await p.focus('#'+id);await p.waitForTimeout(170);
  const [top,bottom,a,b]=await p.evaluate(id=>{const q=$(id).getBoundingClientRect(),r=dialog.getBoundingClientRect(),end=dialog.querySelector('.actions').getBoundingClientRect().top;return [q.top,q.bottom,r.top,end]},id);
  console.log(id,Math.floor(top),Math.floor(bottom),Math.floor(a),Math.floor(b));
  assert(top>=a-1&&bottom<=b+1,id+' not visible');
 };
 await tap('newPainting');await resize(378,411);await field('newW');await field('newH');await tap('accept');
 await resize(378,728);await tap('dockCreate');await label(p,'Speech balloon');
 await p.fill('#words','Một món quà');await resize(378,430);await field('words');await field('fontSize');await shot(p,'fields-keyboard');
 await field('tracking');await field('edge');await resize(752,245);await field('words');await field('fontSize');await field('edge');await shot(p,'fields-keyboard-small');
 await resize(752,354);await p.selectOption('#font','serif');await tap('accept');await p.waitForFunction(()=>!dialog.open);
 assert.equal(await p.evaluate(()=>A().drawing.items[0].face),'serif')
});
