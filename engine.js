/* Original raster brush engine. Coordinates and diameters are canvas pixels.
   A gesture keeps original pixels for touched tiles and one coverage mask.
   The destination receives only changed rectangles, never a chain of repeatedly
   composited translucent pen stamps. Airbrush flow accumulates in the mask. */
(() => {
  'use strict';
  const clamp = (n, low=0, high=1) => Math.min(high, Math.max(low,n));
  const lerp = (x,y,a) => x+(y-x)*a;
  const number = (x,fallback) => Number.isFinite(x) ? x : fallback;
  const tileSize = 256;
  function context(w,h) {
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d',{willReadFrequently:true});
  }
  function merge(box,x,y,right,bottom) {
    if(!box)return {x,y,w:right-x,h:bottom-y};
    const x0=Math.min(x,box.x),y0=Math.min(y,box.y);
    return {x:x0,y:y0,w:Math.max(right,box.x+box.w)-x0,h:Math.max(bottom,box.y+box.h)-y0};
  }

  // Grain fixed in paper coordinates. Sparse pinholes and larger cloudy
  // regions remain continuous across dab and update boundaries.
  let paper;
  function grain() {
    if(paper)return paper;
    let seed=314159;
    const rand=()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296};
    const coarse=Float32Array.from({length:4096},rand);
    paper=new Float32Array(65536);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const i=x>>2,j=y>>2,fx=(x&3)*.25,fy=(y&3)*.25;
      const a=j*64,b=((j+1)&63)*64,k=(i+1)&63;
      const cloud=lerp(lerp(coarse[a+i],coarse[a+k],fx),lerp(coarse[b+i],coarse[b+k],fx),fy);
      paper[y*256+x]=clamp((rand()-.12)*1.32+(cloud-.5)*.54);
    }
    return paper;
  }
  // A stroke only needs pre-edit pixels where it actually paints or samples.
  // Each tile is fetched once. The same image data backs cancellation and undo.
  class StrokeTiles{
    constructor(ctx,frame=null){
      this.ctx=ctx;this.width=ctx.canvas.width;this.height=ctx.canvas.height;
      this.tiles=new Map();this.frame=frame
    }
    ensure(x,y,w,h,restore=false){
      const {width:W,height:H,ctx,tiles,frame}=this;
      for(let row=y>>7;row<=((y+h-1)>>7);row++){
        for(let col=x>>7;col<=((x+w-1)>>7);col++){
          const id=row*128+col,left=col*128,top=row*128;
          const o=tiles.get(id);
          if(!o){
            const tw=Math.min(128,W-left),th=Math.min(128,H-top);
            const img=ctx.getImageData(left,top,tw,th);
            tiles.set(id,{x:left,y:top,img});
            if(frame)for(let j=0,p=0;j<th;j++,p+=tw*4)frame.data.set(img.data.subarray(p,p+tw*4),((top+j)*W+left)*4)
          }else if(restore){
            const l=Math.max(0,x-left),t=Math.max(0,y-top);
            const r=Math.min(x+w-left,o.img.width),b=Math.min(y+h-top,o.img.height);
            ctx.putImageData(o.img,left,top,l,t,r-l,b-t)
          }
        }
      }
    }
    cancel(){
      for(const {img,x,y} of this.tiles.values())this.ctx.putImageData(img,x,y);
      this.clear()
    }
    clear(){this.tiles.clear();this.ctx=this.frame=null}
  }
  globalThis.StrokeTiles=StrokeTiles;
  class InkEngine {
    constructor(width,height) {
      this.width=width;this.height=height;
      this.active=false;this.bounds=null;
    }
    begin(ctx,settings,point) {
      if(this.active)this.cancel();
      this.bounds=null;
      if(!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
      const eraser=settings.tool==='eraser';
      this.opacity=clamp(number(settings.opacity,1));
      if(!this.opacity||(eraser&&settings.alphaLock))return false;
      this.composite=eraser?'destination-out':settings.alphaLock?'source-atop':'source-over';
      this.kind=eraser?'eraser':settings.preset||'pen';
      this.hardness=clamp(number(settings.hardness,this.kind==='airbrush'?.15:1));
      this.smooth=clamp(number(settings.smoothing,0));
      this.size=clamp(number(settings.size,8),.35,2048);
      this.usePressure=!!settings.pressure;
      this.pressureMin=clamp(number(settings.pressureMin,.08));
      this.pressureCurve=clamp(number(settings.pressureCurve,.8),.25,3);
      this.grain=['pencil','chalk','charcoal','wash','gouache'].includes(this.kind)?grain():null;
      this.arms=settings.arms?.length?settings.arms:[{a:1,b:0,c:0,d:1,e:0,f:0}];
      this.dirtyList=[];const previous=this.touched;this.touched=new Set();this.onDirty=settings.onDirty;
      this.tip=typeof TipLab!=='undefined'?TipLab.make(this,settings):null;
      const color=/^#[0-9a-f]{6}$/i.test(settings.color)?parseInt(settings.color.slice(1),16):0;
      const w=ctx.canvas.width,h=ctx.canvas.height;
      if(!w||!h)return false;
      if(!this.coverage||w!==this.width||h!==this.height){
        this.width=w;this.height=h;this.coverage=new Uint8Array(w*h);
      }else if(previous.size*16384>w*h*.16)this.coverage.fill(0);
      else for(const id of previous){
        const x=(id&127)*128,y=(id>>7)*128,bottom=Math.min(y+128,h),len=Math.min(128,w-x);
        for(let j=y;j<bottom;j++)this.coverage.fill(0,j*w+x,j*w+x+len)
      }
      if(!this.tile){
        this.tile=context(tileSize,tileSize);
        this.pixels=this.tile.createImageData(tileSize,tileSize);
      }
      if(color!==this.color){
        const d=this.pixels.data;
        for(let i=0;i<d.length;i+=4){d[i]=color>>>16;d[i+1]=(color>>>8)&255;d[i+2]=color&255}
        this.color=color;
      }
      this.selection=settings.selection?.mask?settings.selection:null;
      this.base=new StrokeTiles(ctx);
      this.ctx=ctx;this.active=true;this.dirty=null;
      this.distance=0;this.speed=0;
      this.raw=this.filtered=this._point(point);
      this.nib=this._nib(this.raw);
      if(this.tip){if(!this.tip.follow)this.tip.dab(this.nib)}
      else this._sweep(this.nib,this.nib);
      this.airStep=this._spacing(this.nib);
      this.airLeft=this.airStep;
      return this._paint();
    }
    _point(point,up=false) {
      const last=this.raw;
      const pen=!!point.pen&&this.usePressure;
      const p=pen?clamp(up&&!point.p?last.p:number(point.p,1),.015,1):1;
      return {x:point.x,y:point.y,p,pen,t:number(point.t,performance.now())};
    }
    _nib(point,release=false) {
      let weight=point.pen?this.pressureMin+(1-this.pressureMin)*Math.pow(point.p,this.pressureCurve):1;
      if(this.kind==='liner'||this.kind==='pixel')weight=1;
      if(!point.pen&&this.kind==='ink'){
        const start=clamp(this.distance/Math.max(6,1.45*this.size));
        weight=(.105+.895*Math.sqrt(start))*(.39+.61/(1+.49*this.speed));
        if(release)weight=.09;
      }
      return {x:point.x,y:point.y,p:point.p,r:Math.max(.135,weight*this.size*.5)};
    }
    move(point,defer=false) {
      if(!this.active||!point||!Number.isFinite(point.x)||!Number.isFinite(point.y))return false;
      const target=this._point(point);
      return this._follow(target,defer);
    }
    _follow(target,defer=false) {
      const raw=this.raw,f=this.filtered;
      const dt=clamp(target.t-raw.t,1,80),travel=Math.hypot(target.x-raw.x,target.y-raw.y);
      if(travel===0&&target.p===raw.p)return defer?false:this._paint();
      this.speed=lerp(this.speed,Math.min(7,travel/dt),1-Math.exp(-dt/30));
      this.raw=target;
      // Low-pass correction based on elapsed time, with a finite leash for
      // fast events. Zero smoothing follows the incoming samples exactly.
      let a=1;
      if(this.smooth){
        const d=Math.hypot(target.x-f.x,target.y-f.y);
        a=Math.max(1-Math.exp(-dt/(1+55*this.smooth*this.smooth)),1-(2+48*this.smooth)/Math.max(.01,d));
      }
      this._advance({...target,x:lerp(f.x,target.x,a),y:lerp(f.y,target.y,a),p:lerp(f.p,target.p,Math.max(.34,a))});
      return defer?true:this._paint();
    }
    _spacing(nib){return this.tip?this.tip.spacing(nib):Math.max(.5,nib.r*.17)}
    _advance(to,release=false) {
      const from=this.filtered,len=Math.hypot(to.x-from.x,to.y-from.y);
      const start=this.distance;
      if(this.kind==='airbrush'||this.tip){
        const direction=len>0?Math.atan2(to.y-from.y,to.x-from.x):undefined;
        if(this.tip?.first&&len>0)this.tip.dab(this.nib,direction);
        // Carry leftover arc length between pointer events so sample frequency
        // by itself cannot change the density of a line.
        let pos=this.airLeft;
        while(pos<=len&&len>0){
          const t=pos/len;
          const nib=this._nib({...to,x:lerp(from.x,to.x,t),y:lerp(from.y,to.y,t),p:lerp(from.p,to.p,t)});
          if(this.tip)this.tip.dab(nib,direction);else this._sweep(nib,nib);
          this.airStep=this._spacing(nib);
          pos+=this.airStep;
        }
        this.airLeft=pos-len;
        this.nib=this._nib(to);
      }else{
        // A continuous sweep interpolates all intermediate stamps, including
        // under sparse input. Limit work on long diagonal segments.
        const taper=this.kind==='ink'&&!to.pen&&start<1.5*this.size;
        const step=taper?Math.max(3,this.size*.23):Math.max(24,this.size*1.5);
        const n=Math.max(1,Math.ceil(len/step));
        for(let i=1;i<=n;i++){
          const t=i/n;
          this.distance=start+len*t;
          const nib=this._nib({...to,x:lerp(from.x,to.x,t),y:lerp(from.y,to.y,t),p:lerp(from.p,to.p,t)},release&&i===n);
          this._sweep(this.nib,nib);this.nib=nib;
        }
      }
      this.distance=start+len;
      this.filtered=to;
    }
    _touch(i,x,y,right,bottom){
      this.dirtyList[i]=merge(this.dirtyList[i],x,y,right,bottom);
      for(let row=y>>7;row<=((bottom-1)>>7);row++)
        for(let col=x>>7;col<=((right-1)>>7);col++)this.touched.add(row*128+col)
    }
    _sweep(p,q) {
      const symmetricAir=this.kind==='airbrush'&&this.arms.length>1;
      if(symmetricAir){
        if(!this.airCoverage||this.airCoverage.length!==this.coverage.length)this.airCoverage=new Uint8Array(this.coverage.length);
        this.airChanges=[]
      }
      for(let i=0;i<this.arms.length;i++){
        const m=this.arms[i];
        const transform=p=>({...p,x:m.a*p.x+m.c*p.y+m.e,y:m.b*p.x+m.d*p.y+m.f});
        this._segment(i?transform(p):p,i?transform(q):q,m,i)
      }
      if(symmetricAir){
        for(const idx of this.airChanges){this.coverage[idx]=this.airCoverage[idx];this.airCoverage[idx]=0}
        this.airChanges=null
      }
    }
    _segment(a,b,m,i) {
      const w=this.width,h=this.height;
      const marker=this.kind==='marker',air=this.kind==='airbrush',tex=this.grain;
      const extent=Math.max(a.r,b.r)*(marker?1.2:tex?1.065:1)+2;
      const x0=Math.max(0,Math.floor(Math.min(a.x,b.x)-extent)),x1=Math.min(w,Math.ceil(Math.max(a.x,b.x)+extent));
      const y0=Math.max(0,Math.floor(Math.min(a.y,b.y)-extent)),y1=Math.min(h,Math.ceil(Math.max(a.y,b.y)+extent));
      if(x0>=x1||y0>=y1)return;
      // Marker nib is a rotated, flattened superellipse. For its fourth-
      // power distance, the closest point uses cube roots of the direction.
      const ux=marker?.86602540378*m.a-.5*m.c:1,uy=marker?.86602540378*m.b-.5*m.d:0;
      const vx=marker?1.388888889*m.a+2.40562612*m.c:0,vy=marker?1.388888889*m.b+2.40562612*m.d:1;
      const dx=b.x-a.x,dy=b.y-a.y,du=ux*dx+uy*dy,dv=vx*dx+vy*dy;
      const ku=marker?Math.cbrt(du):du,kv=marker?Math.cbrt(dv):dv;
      const den=ku*du+kv*dv,tu=den?ku/den:0,tv=den?kv/den:0;
      const dr=b.r-a.r,dp=b.p-a.p,mask=this.coverage;
      // Solve min(distance from centerline(t) - radius(t)) for a tapered
      // round sweep. With a fast pressure jump the larger disc can contain
      // the smaller one entirely, even when the input centers differ.
      const nested=!marker&&dr!==0&&den<=dr*dr;
      const slope=!marker&&dr!==0&&!nested?dr/(den*Math.sqrt(den-dr*dr)):0;
      const soft=1-this.hardness,airCore=this.hardness*.68,flow=this.opacity*.33*b.p;
      const tooth=tex?clamp(this.size/5,.46,1):0;
      let changed=false;
      for(let y=y0;y<y1;y++){
        const ox=x0+.5-a.x,oy=y+.5-a.y;
        let u=ox*ux+oy*uy,v=ox*vx+oy*vy;
        for(let x=x0,idx=w*y+x0;x<x1;x++,idx++,u+=ux,v+=vx){
          const t=nested?(dr>0?1:0):den?clamp(tu*u+tv*v+(slope?Math.abs(u*dv-v*du)*slope:0)):1;
          const ru=u-t*du,rv=v-t*dv,r=a.r+t*dr;
          const u2=ru*ru,v2=rv*rv;
          const dist=marker?Math.sqrt(Math.sqrt(u2*u2+v2*v2)):Math.sqrt(u2+v2);
          let value;
          if(air){
            const f=clamp((r+.5-dist)/(1+r*(1-airCore)));
            if(f===0)continue;
            value=Math.round(mask[idx]+(255-mask[idx])*flow*f*f*(3-2*f));
          }else{
            let grain=1;
            if(tex||this.kind==='halftone'){
              const xx=i?Math.floor(m.a*(x+.5-m.e)+m.b*(y+.5-m.f)):x;
              const yy=i?Math.floor(m.c*(x+.5-m.e)+m.d*(y+.5-m.f)):y;
              if(tex)grain=tex[((yy&255)<<8)+(xx&255)];
              else{
                const pitch=Math.max(4,Math.round(this.size/9)),gy=(yy+.5)/pitch,ry=Math.floor(gy);
                const gx=(xx+.5)/pitch+(ry%2)*.5;
                const dot=Math.hypot(gx-Math.floor(gx)-.5,gy-ry-.5);
                grain=clamp((.305-dot)*pitch+.5);if(!grain)continue
              }
            }
            const edge=tex?r*(.94+.12*grain):r;
            if(dist>=edge+.5)continue;
            let f=clamp((edge+.5-dist)/(1+soft*edge));
            if(soft)f=f*f*(3-2*f);
            if(tex)f*=lerp(1,grain,tooth)*(.47+.53*(a.p+t*dp));
            else f*=grain;
            value=Math.round(f*255);
          }
          if(value>mask[idx]){
            if(this.airChanges){
              if(!this.airCoverage[idx])this.airChanges.push(idx);
              this.airCoverage[idx]=Math.max(value,this.airCoverage[idx])
            }else mask[idx]=value;
            changed=true
          }
        }
      }
      if(changed)this._touch(i,x0,y0,x1,y1);
    }
    _restore(box) {
      const {x,y,w,h}=box,ctx=this.ctx;
      ctx.resetTransform();ctx.imageSmoothingEnabled=false;
      ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
      ctx.filter='none';ctx.shadowColor='transparent';
      this.base.ensure(x,y,w,h,true);
    }
    _paint() {
      if(!this.dirtyList.length)return false;
      for(const dirty of this.dirtyList)if(dirty){this.dirty=dirty;this._renderArea()}
      this.dirtyList.length=0;return true
    }
    _renderArea(){
      const {x,y,w,h}=this.dirty;
      this.bounds=merge(this.bounds,x,y,x+w,y+h);
      const ctx=this.ctx,data=this.pixels.data,mask=this.coverage;
      ctx.save();
      this._restore(this.dirty);
      ctx.globalCompositeOperation=this.composite;
      ctx.globalAlpha=this.kind==='airbrush'?1:this.opacity;
      for(let top=y;top<y+h;top+=tileSize)for(let left=x;left<x+w;left+=tileSize){
        const tw=Math.min(tileSize,x+w-left),th=Math.min(tileSize,y+h-top);
        for(let j=0;j<th;j++){
          let i=(top+j)*this.width+left,p=4*j*tileSize+3;
          const s=this.selection;
          if(s){
            const ry=top+j-s.y;
            let sx=left-s.x;
            for(let k=0;k<tw;k++,p+=4,i++,sx++)data[p]=ry>=0&&ry<s.h&&sx>=0&&sx<s.w&&s.mask[ry*s.w+sx]?mask[i]:0
          }else for(let k=0;k<tw;k++,p+=4)data[p]=mask[i++];
        }
        this.tile.putImageData(this.pixels,0,0,0,0,tw,th);
        ctx.drawImage(this.tile.canvas,0,0,tw,th,left,top,tw,th);
      }
      ctx.restore();
      this.onDirty?.(this.dirty);
      this.dirty=null;
      return true;
    }
    end(point) {
      if(!this.active)return false;
      if(point&&Number.isFinite(point.x)&&Number.isFinite(point.y))this._follow(this._point(point,true));
      const gap=Math.hypot(this.raw.x-this.filtered.x,this.raw.y-this.filtered.y);
      if(gap>.001)this._advance(this.raw,gap>Math.max(4,.7*this.size));
      if(this.kind==='airbrush'&&this.airLeft<.6*this.airStep)this._sweep(this.nib,this.nib);
      if(this.tip&&(this.tip.first||this.tip.pixel))this.tip.dab(this.nib);
      if(this.kind==='ink'&&!this.raw.pen&&this.distance<.5){
        const dot={...this.nib,r:.5*this.size};this._sweep(dot,dot);
      }
      this._paint();
      this.active=false;this.ctx=null;this.onDirty=null;this.selection=null;
      return !!this.bounds;
    }
    cancel() {
      if(!this.active)return false;
      const changed=!!this.bounds;
      this.base.cancel()
      this.active=false;this.ctx=null;this.onDirty=null;this.bounds=null;this.dirty=null;
      return changed;
    }
  }
  globalThis.InkEngine=InkEngine;
})();
