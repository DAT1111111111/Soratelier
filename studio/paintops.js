/* Selection-aware flood fill and vector-like previews on raster layers. */
(() => {
  'use strict';
  const unit=n=>Number.isFinite(n)?Math.max(0,Math.min(1,n)):1;
  const color=s=>/^#[a-f0-9]{6}$/i.test(s)?s:'#000000';

  function flood(ctx,x,y,settings) {
    const canvas=ctx.canvas,opacity=unit(settings.opacity);
    if(!opacity||!Number.isFinite(x)||!Number.isFinite(y))return null;
    const sel=settings.selection||{x:0,y:0,w:canvas.width,h:canvas.height};
    const ox=Math.max(0,Math.ceil(sel.x)),oy=Math.max(0,Math.ceil(sel.y));
    const w=Math.min(canvas.width,Math.floor(sel.x+sel.w))-ox;
    const h=Math.min(canvas.height,Math.floor(sel.y+sel.h))-oy;
    x=Math.floor(x)-ox;y=Math.floor(y)-oy;
    if(!(x>=0&&x<w&&y>=0&&y<h))return null;

    const lock=!!settings.alphaLock;
    const tol=Math.max(0,Math.min(255,Math.round(settings.tolerance||0)));
    const rgb=parseInt(color(settings.color).slice(1),16);
    const red=rgb>>>16,green=(rgb>>>8)&255,blue=rgb&255;
    const image=ctx.getImageData(ox,oy,w,h),dst=image.data;
    const ref=settings.reference;
    const source=ref&&ref!==canvas?ref.getContext('2d').getImageData(ox,oy,w,h).data:dst;
    const seed=y*w+x,base=seed*4;
    if(sel.mask&&!sel.mask[seed])return null;
    const r=source[base],g=source[base+1],b=source[base+2],a=source[base+3];
    if(!settings.smart&&!settings.erase&&source===dst&&tol===0&&((lock&&!a)||((lock||a===255)&&red===r&&green===g&&blue===b)))return null;
    const words=new Uint32Array(dst.buffer,dst.byteOffset,w*h);
    const srcWords=source===dst?words:new Uint32Array(source.buffer,source.byteOffset,w*h);
    const seedColor=srcWords[seed],solid=!lock&&opacity===1;
    const solidColor=new Uint32Array(Uint8Array.of(red,green,blue,255).buffer)[0];

    // Source-over in straight RGBA. Alpha lock changes the color of existing
    // coverage only. Computing all 256 weights once avoids division per pixel.
    const mix=new Float64Array(256),outAlpha=new Uint8Array(256);
    for(let i=0;i<256;i++){
      const alpha=255*opacity+i*(1-opacity);
      outAlpha[i]=lock?i:Math.round(alpha);
      mix[i]=lock?(i?opacity:0):255*opacity/alpha;
    }
    // One bit per pixel. Mark before writing so a destination used as its own
    // reference never needs a second copy, even for semi-transparent fills.
    const seen=new Uint8Array(Math.ceil(w*h/8));
    function matches(i){
      if(sel.mask&&!sel.mask[i])return false;
      if(seen[i>>3]&(1<<(i&7)))return false;
      if(tol===255||srcWords[i]===seedColor)return true;
      if(!tol&&a)return false;
      const k=i*4,alpha=source[k+3];
      if(Math.abs(alpha-a)>tol)return false;
      // RGB is meaningless when there is no coverage.
      return !alpha||!a||(Math.abs(source[k]-r)<=tol&&Math.abs(source[k+1]-g)<=tol&&Math.abs(source[k+2]-b)<=tol);
    }
    let minX=w,minY=h,maxX=-1,maxY=-1;
    // A row has at most ceil(width/2) disjoint runs. Store their inclusive
    // endpoints in a growing typed stack, keeping flat regions inexpensive.
    let stack=new Uint32Array(512),n=0;
    function run(index,row){
      const start=row*w,end=start+w;
      let left=index,right=index;
      while(left>start&&matches(left-1))left--;
      while(right+1<end&&matches(right+1))right++;
      paint(left,right,row,start);
      if(n===stack.length){
        const bigger=new Uint32Array(Math.min(n*2,2*h*Math.ceil(w/2)));
        bigger.set(stack);stack=bigger;
      }
      stack[n++]=left;stack[n++]=right;
      return right;
    }
    function paint(left,right,row,start){
      let first=-1,last=-1;
      for(let i=left,k=4*left;i<=right;i++,k+=4){
        seen[i>>3]|=1<<(i&7);
        if(settings.erase){
          const alpha=Math.round(dst[k+3]*(1-opacity));
          if(lock||alpha===dst[k+3])continue;
          if(!alpha)words[i]=0;else dst[k+3]=alpha;
          if(first===-1)first=i;last=i;continue
        }
        if(solid){
          if(words[i]===solidColor)continue;
          words[i]=solidColor;
          if(first===-1)first=i;
          last=i;
          continue;
        }
        const old=dst[k+3],weight=mix[old],na=outAlpha[old];
        if(!weight)continue;
        const nr=Math.round(dst[k]+(red-dst[k])*weight);
        const ng=Math.round(dst[k+1]+(green-dst[k+1])*weight);
        const nb=Math.round(dst[k+2]+(blue-dst[k+2])*weight);
        if(old===na&&nr===dst[k]&&ng===dst[k+1]&&nb===dst[k+2])continue;
        dst[k]=nr;dst[k+1]=ng;dst[k+2]=nb;dst[k+3]=na;
        if(first===-1)first=i;
        last=i;
      }
      if(first!==-1){
        minX=Math.min(minX,first-start);maxX=Math.max(maxX,last-start);
        minY=Math.min(minY,row);maxY=Math.max(maxY,row);
      }
    }
    if(settings.smart){
      const mask=SmartFill.region(w,h,seed,matches,sel.mask,settings.smart);
      if(!mask)return null;
      for(let row=0;row<h;row++){
        const start=row*w,end=start+w;
        for(let i=start;i<end;){
          if(!mask[i]){i++;continue}
          const left=i++;while(i<end&&mask[i])i++;
          paint(left,i-1,row,start)
        }
      }
    }else run(seed,y);
    while(n){
      const right=stack[--n],left=stack[--n],row=Math.floor(left/w);
      // Test only columns directly adjacent to the span. Diagonal contact
      // alone cannot join two regions.
      if(row>0)for(let i=left-w;i<=right-w;i++)if(matches(i))i=run(i,row-1);
      if(row+1<h)for(let i=left+w;i<=right+w;i++)if(matches(i))i=run(i,row+1);
    }
    if(maxX<0)return null;
    const bw=maxX-minX+1,bh=maxY-minY+1;
    ctx.putImageData(image,ox,oy,minX,minY,bw,bh);
    return {x:ox+minX,y:oy+minY,w:bw,h:bh};
  }

  function draw(ctx,a,b,settings) {
    const {tool,shift,filled,alphaLock}=settings;
    const opacity=unit(settings.opacity),canvas=ctx.canvas;
    if(!opacity||![a.x,a.y,b.x,b.y].every(Number.isFinite))return null;
    const isLine=tool==='line',gradient=tool==='gradient';
    if(!isLine&&!gradient&&tool!=='circle'&&tool!=='rect')return null;
    let dx=b.x-a.x,dy=b.y-a.y;
    const size=Math.max(.1,Number.isFinite(settings.size)?settings.size:1);
    if(shift){
      if(isLine||gradient){
        const length=Math.hypot(dx,dy),step=Math.PI/4;
        const angle=Math.round(Math.atan2(dy,dx)/step)*step;
        dx=length*Math.cos(angle);dy=length*Math.sin(angle);
      }else{
        const side=Math.max(Math.abs(dx),Math.abs(dy));
        dx=dx<0?-side:side;dy=dy<0?-side:side;
      }
    }
    if(gradient&&dx===0&&dy===0)return null;
    if(!gradient&&!isLine&&(!dx||!dy))return null;
    const x=Math.min(a.x,a.x+dx),y=Math.min(a.y,a.y+dy),w=Math.abs(dx),h=Math.abs(dy);
    const margin=(isLine||!filled?size*.5:0)+1;
    const x0=gradient?0:Math.max(0,Math.floor(x-margin));
    const y0=gradient?0:Math.max(0,Math.floor(y-margin));
    const x1=gradient?canvas.width:Math.min(canvas.width,Math.ceil(x+w+margin));
    const y1=gradient?canvas.height:Math.min(canvas.height,Math.ceil(y+h+margin));
    if(x1<=x0||y1<=y0)return null;
    ctx.save();
    try{
      ctx.globalAlpha=opacity;
      ctx.globalCompositeOperation=alphaLock?'source-atop':'source-over';
      ctx.lineWidth=size;ctx.lineCap='round';ctx.lineJoin='round';ctx.setLineDash([]);
      ctx.fillStyle=ctx.strokeStyle=color(settings.color);
      if(gradient){
        const ramp=settings.ramp?Gradients.make(ctx,a,dx,dy,settings.ramp):ctx.createLinearGradient(a.x,a.y,a.x+dx,a.y+dy);
        if(!settings.ramp){ramp.addColorStop(0,color(settings.color));ramp.addColorStop(1,color(settings.secondary))}
        ctx.fillStyle=ramp;ctx.fillRect(0,0,canvas.width,canvas.height);
      }else{
        const path=new Path2D(),dot=isLine&&!dx&&!dy;
        if(dot)path.arc(a.x,a.y,size*.5,0,2*Math.PI);
        else if(isLine){path.moveTo(a.x,a.y);path.lineTo(a.x+dx,a.y+dy)}
        else if(tool==='rect')path.rect(x,y,w,h);
        else path.ellipse(x+w*.5,y+h*.5,w*.5,h*.5,0,0,2*Math.PI);
        if(dot||(!isLine&&filled))ctx.fill(path);
        else ctx.stroke(path);
      }
    }finally{ctx.restore()}
    return {x:x0,y:y0,w:x1-x0,h:y1-y0};
  }
  globalThis.PaintOps=Object.freeze({flood,draw});
})();
