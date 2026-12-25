const {chromium}=require('playwright-core');
const path=require('node:path');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME||'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',headless:true});
 try{
 const pg=await browser.newPage();
 await pg.addScriptTag({path:path.resolve(__dirname,'../studio/paintops.js')});
 const report=await pg.evaluate(()=>{
  const assert=(v,m)=>{if(!v)throw Error(m)},c=(w,h)=>{const can=document.createElement('canvas');can.width=w;can.height=h;return can.getContext('2d',{willReadFrequently:true})};
  const rgb=(ctx,x,y)=>[...ctx.getImageData(x,y,1,1).data],alpha=(ctx,x,y)=>rgb(ctx,x,y)[3];
  const red={color:'#ff0000',opacity:1,tolerance:0},s={x:6,y:9,w:43,h:53},ctx=c(80,70),ref=c(80,70);
  const clear=()=>ctx.clearRect(0,0,80,70);
  let r=PaintOps.flood(ctx,10.9,12.7,{...red,selection:s});
  assert(JSON.stringify(s)===JSON.stringify(r),'selection bounds');
  assert(alpha(ctx,5,9)===0&&alpha(ctx,6,9)===255&&alpha(ctx,48,61)===255&&alpha(ctx,49,61)===0,'selection coverage');
  assert(PaintOps.flood(ctx,10,12,{...red,selection:s})===null,'same color');
  assert(PaintOps.flood(ctx,72,18,{...red,selection:s})===null,'outside selection');
  clear();ctx.fillStyle='#000';ctx.fillRect(0,1,1,1);ctx.fillRect(1,0,1,1);
  assert(PaintOps.flood(ctx,.1,.2,red).w===1&&alpha(ctx,1,1)===0,'diagonal leak');
  clear();ref.fillStyle='#333';ref.fillRect(41,0,1,70);
  r=PaintOps.flood(ctx,15,65,{...red,reference:ref.canvas,opacity:.5});
  assert(r.w===41&&r.h===70&&alpha(ctx,0,0)===128&&alpha(ctx,42,55)===0,'composite boundary');
  r=PaintOps.flood(ctx,15,45,{...red,color:'#0000ff',opacity:.5});
  assert(JSON.stringify(rgb(ctx,24,32))===JSON.stringify([85,0,170,192]),'source over '+rgb(ctx,24,32));
  r=PaintOps.flood(ctx,78,45,{...red,alphaLock:true,tolerance:255});
  assert(alpha(ctx,78,45)===0&&alpha(ctx,2,56)===192&&r.w===41,'alpha lock');
  clear();ctx.fillStyle='#303132';ctx.fillRect(1,0,79,70);ctx.fillStyle='#333333';ctx.fillRect(0,0,1,70);
  assert(PaintOps.flood(ctx,0,0,{...red,tolerance:2}).w===1,'tolerance excludes');
  ctx.fillStyle='#333333';ctx.fillRect(0,0,1,70);
  assert(PaintOps.flood(ctx,0,0,{...red,tolerance:3}).w===80,'tolerance includes');
  // Independent breadth-first oracle on opaque and transparent random fields.
  let seed=12;
  const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32};
  for(let q=0;q<100;q++){
    const w=(rand()*68|0)+1,h=(rand()*69|0)+1;
    const cx=c(w,h),rr=q%2?c(w,h):cx,b=rr.createImageData(w,h);
    for(let i=0;i<w*h;i++){b.data[i*4]=30+Math.floor(rand()*4)*10;b.data[i*4+3]=rand()<.2?0:255}
    rr.putImageData(b,0,0);const a=rr.getImageData(0,0,w,h).data;
    const x=rand()*w|0,y=rand()*h|0,visited=new Uint8Array(w*h),tol=(q%4)*10;
    const stack=[y*w+x],j=stack[0]*4;
    while(stack.length){
      const i=stack.pop();
      if(i<0||i>=w*h||visited[i]||Math.abs(a[4*i+3]-a[j+3])>tol||Math.abs(a[4*i]-a[j])>tol)continue;
      visited[i]=1;stack.push(i-w,i+w);
      if(i%w)stack.push(i-1);if(i%w<w-1)stack.push(i+1);
    }
    PaintOps.flood(cx,x,y,{...red,reference:rr===cx?null:rr.canvas,tolerance:tol});
    const out=cx.getImageData(0,0,w,h).data;
    assert(visited.every((v,i)=>v===(out[4*i]===255?1:0)),'BFS '+q);
  }
  // A single connected comb forces expansion of the initial span stack.
  const comb=c(2048,16);comb.fillStyle='#333';
  for(let x=0;x<2048;x+=2)comb.fillRect(x,1,1,15);
  PaintOps.flood(comb,0,0,red);
  assert(rgb(comb,1,15)[0]===255&&rgb(comb,2047,15)[0]===255&&rgb(comb,2046,15)[0]===51,'span expansion');
  clear();
  const xy=(x,y)=>({x,y}),draw=(tool,a,b,opt={})=>PaintOps.draw(ctx,a,b,{...red,tool,size:4,secondary:'#0000ff',...opt});
  ctx.globalAlpha=.35;ctx.globalCompositeOperation='multiply';ctx.lineWidth=12;
  ctx.save();ctx.beginPath();ctx.rect(2,5,50,22);ctx.clip();
  draw('gradient',xy(3,5),xy(52,5));
  assert(rgb(ctx,3,8)[0]>245&&rgb(ctx,51,8)[2]>245&&alpha(ctx,63,8)===0&&alpha(ctx,4,28)===0,'gradient clip');
  assert(ctx.globalAlpha===.35&&ctx.globalCompositeOperation==='multiply'&&ctx.lineWidth===12,'restore');
  ctx.restore();clear();
  draw('line',xy(10,10),xy(57,14),{shift:true});assert(alpha(ctx,50,10)>250&&alpha(ctx,50,14)===0,'snap line');
  clear();draw('rect',xy(49,55),xy(24,43),{filled:true,shift:true});assert(alpha(ctx,25,31)===255&&alpha(ctx,50,31)===0,'reverse square');
  clear();draw('circle',xy(20,20),xy(52,28),{shift:true});assert(alpha(ctx,36,36)===0&&alpha(ctx,36,52)>230,'circle outline');
  clear();draw('circle',xy(10,10),xy(71,59),{filled:true,opacity:.5});draw('rect',xy(1,1),xy(79,69),{filled:true,alphaLock:true,color:'#0000ff'});
  assert(alpha(ctx,14,14)===0&&alpha(ctx,39,38)===128&&rgb(ctx,39,38)[2]===255,'shape alpha lock');
  const large=c(2000,2000),t=performance.now();r=PaintOps.flood(large,1200,1200,red);
  const ms=Math.round(performance.now()-t);
  assert(r.w===2000&&r.h===2000&&alpha(large,1999,1999)===255,'large fill');
  return {randomBFS:100,composite:true,locked:true,alpha:true,shapes:true,ms};
 });
 console.log(report)
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
