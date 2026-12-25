const kit=require('./kit.cjs');
async function blank(p,w=800,h=600){
 await p.evaluate(([width,height])=>{useProject({width,height,name:'Page 01',background:'#ffffff',active:0,layers:[layer('Paint',canvas(width,height))]},true);dirty=false},[w,h]);
 await p.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
}
const bar=async(p,name)=>p.locator('#navCreate').click().then(()=>p.locator('#popover .item').filter({hasText:name}).click());
const model=p=>p.evaluate(()=>A().drawing||null);
const obj=p=>p.evaluate(()=>ArtTools.item());
const scene=p=>p.evaluate(()=>[tool,P.active,A().name,ArtTools.index(),ArtTools.state.node,ArtTools.state.mode,ArtTools.state.panelMode,ArtTools.state.chain]);
const point=async(p,x,y)=>kit.stroke(p,[[x,y]]);
const pixel=(p,x,y,rendered=true)=>p.evaluate(([x,y,r])=>[...context(r?surface:A().canvas).getImageData(x,y,1,1).data],[x,y,rendered]);
const near=(a,b,epsilon=.5)=>kit.assert.ok(Math.abs(a-b)<=epsilon,JSON.stringify({a,b,epsilon}));
async function grip(p,selector,x,y,modifier=null){
 const r=await p.locator(selector).boundingBox();kit.assert.ok(r);
 const a=r.x+r.width/2,b=r.y+r.height/2;
 if(modifier)await p.keyboard.down(modifier);
 await p.mouse.move(a,b);await p.mouse.down();await p.mouse.move(a+x,b+y,{steps:8});await p.mouse.up();
 if(modifier)await p.keyboard.up(modifier);
}
module.exports={...kit,blank,bar,model,obj,scene,point,pixel,near,grip};
