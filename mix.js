/* Local color effects. A dab samples a frozen neighborhood of the currently
   painted layer. All symmetry arms read the same pixels for each step.
   Filtering and interpolation both operate in premultiplied color. */
class WetEngine {
 constructor(w,h){
   this.width=w;this.height=h;this.active=false;
   this.buffers=[];
 }
 begin(ctx,s,p){
   if(this.active)this.cancel();
   const w=this.width,h=this.height;
   this.ctx=ctx;this.bounds=null;this.touched=new Set();this.onDirty=s.onDirty;
   this.box=s.selection||{x:0,y:0,w,h};this.arms=s.arms||[Rulers.identity];
   this.size=clamp(s.size,2,350);this.strength=clamp(s.opacity);this.edge=clamp(s.hardness);this.smoothing=clamp(s.smoothing);
   this.lock=!!s.alphaLock;this.pen=!!s.pressure&&!!p.pen;this.blur=s.tool==='blur';
   this.min=clamp(s.pressureMin??.28);this.curve=clamp(s.pressureCurve??.8,.25,3);
   if(!this.frame)this.frame=new ImageData(w,h);
   this.base=new StrokeTiles(ctx,this.frame);this.d=this.frame.data;
   if(this.buffers.length>this.arms.length)this.buffers.length=this.arms.length;
   if(!this.weights&&this.arms.length>1)this.weights=new Uint8Array(w*h);
   this.active=true;this.raw=this.filtered=this.nib={...p,p:this.pen?clamp(p.p,.01,1):1};
   this.pending=0;this.dirty=[];
   if(this.blur){this.dab(this.nib,this.nib,true);this.flush()}
   return true;
 }
 radius(p){return Math.max(1.1,.5*this.size*(this.pen?this.min+(1-this.min)*p.p**this.curve:1))}
 advance(to,last=false){
   const from=this.filtered,dx=to.x-from.x,dy=to.y-from.y,len=Math.hypot(dx,dy);let u=0;
   if(len>.001){
     const stepFor=n=>Math.max(.9,this.radius(n)*(this.blur?.32:.175));
     while(u<len){
       const step=stepFor(this.nib);const next=step-this.pending;
       if(u+next>len){this.pending+=len-u;break}
       u+=next;this.pending=0;
       const f=u/len,n={x:from.x+dx*f,y:from.y+dy*f,p:from.p+(to.p-from.p)*f};
       this.dab(this.nib,n,false);this.nib=n
     }
   }
   if(last&&this.pending>.15){this.dab(this.nib,to,false);this.nib=to;this.pending=0}
   this.filtered=to;
 }
 move(point,defer=false){
   if(!this.active)return false;
   const f=this.filtered,dt=clamp(point.t-this.raw.t,1,80),dx=point.x-f.x,dy=point.y-f.y;
   const a=this.smoothing?Math.max(1-Math.exp(-dt/(1+this.smoothing**2*50)),1-(2+this.smoothing*36)/Math.max(.01,Math.hypot(dx,dy))):1;
   this.raw={...point,p:this.pen?clamp(point.p||this.raw.p,.01,1):1};
   this.advance({x:f.x+dx*a,y:f.y+dy*a,p:f.p+(this.raw.p-f.p)*Math.max(.35,a)});
   return defer?true:this.flush()
 }
 end(p){
   if(!this.active)return false;
   if(p)this.move(p);this.advance(this.raw,true);this.flush();this.release();return !!this.bounds
 }
 cancel(){
   if(!this.active)return false;this.base.cancel();
   this.release();this.bounds=null;return true
 }
 release(){this.ctx=null;this.onDirty=null;this.active=false;this.d=null}
 dab(prev,p,tap){
   const radius=this.radius(p),dx=p.x-prev.x,dy=p.y-prev.y,travel=Math.hypot(dx,dy);
   const r=this.box,W=this.width,H=this.height;
   const minX=r.x,minY=r.y,maxX=r.x+r.w,maxY=r.y+r.h;
   const blurR=Math.max(1,Math.round(radius*(.085+.18*this.strength)));
   const smearScale=1+.63*this.strength;
   const power=this.strength*(this.pen?.38+.62*p.p:1);
   const strength=this.blur?power*(tap?1:Math.min(1,travel/Math.max(1,radius*.32))):
     1-Math.exp(-power*3.5*travel/Math.max(.7,radius*.175));
   if(strength<=0)return;
   const items=[];
   for(let index=0;index<this.arms.length;index++){
     const t=this.arms[index],cx=t.a*p.x+t.c*p.y+t.e,cy=t.b*p.x+t.d*p.y+t.f;
     const x0=Math.max(minX,Math.floor(cx-radius-1)),y0=Math.max(minY,Math.floor(cy-radius-1));
     const x1=Math.min(maxX,Math.ceil(cx+radius+1)),y1=Math.min(maxY,Math.ceil(cy+radius+1));
     if(x0>=x1||y0>=y1)continue;
     const sx=(t.a*dx+t.c*dy)*smearScale,sy=(t.b*dx+t.d*dy)*smearScale;
     const pad=this.blur?blurR:Math.ceil(Math.max(Math.abs(sx),Math.abs(sy)))+2;
     const bx=Math.max(minX,x0-pad),by=Math.max(minY,y0-pad),ex=Math.min(maxX,x1+pad),ey=Math.min(maxY,y1+pad);
     const stride=(ex-bx)*4,bytes=stride*(ey-by);
     let src=this.buffers[index];
     if(!src||src.length<bytes)src=this.buffers[index]=new Uint8ClampedArray(Math.ceil(bytes/8192)*8192);
     this.base.ensure(bx,by,ex-bx,ey-by);
     for(let yy=by,offset=0;yy<ey;yy++,offset+=stride){
       const k=4*(yy*W+bx);src.set(this.d.subarray(k,k+stride),offset)
     }
     if(this.arms.length>1)for(let yy=y0;yy<y1;yy++)this.weights.fill(0,yy*W+x0,yy*W+x1);
     items.push({src,index,cx,cy,x0,y0,x1,y1,bx,by,ex,ey,sx,sy})
   }
   const d=this.d;
   for(const box of items){
     const {src,index,cx,cy,x0,y0,x1,y1,bx,by,ex,ey,sx,sy}=box;
     const bw=ex-bx,bh=ey-by,diam=radius+.5,fall=Math.max(1,diam*(1-.92*this.edge));
     const sums=this.blur?this.integral(src,bw,bh):null;
     for(let y=y0;y<y1;y++){
       const yr=(y+.5-cy)**2;
       for(let x=x0,i=y*W+x0;x<x1;x++,i++){
         if(r.mask&&!r.mask[(y-r.y)*r.w+x-r.x])continue;
          const rr=(x+.5-cx)**2+yr;if(rr>=diam*diam)continue;
         const f=Math.min(1,(diam-Math.sqrt(rr))/fall),a=strength*f*f*(3-2*f);
         if(a<.001)continue;
         if(this.arms.length>1){
           const w=Math.round(a*255);if(!w||this.weights[i]>=w)continue;
           this.weights[i]=w
         }
         const dest=i*4,sample=((y-by)*bw+x-bx)*4,oldAlpha=src[sample+3];if(this.lock&&!oldAlpha)continue;
         let R,G,B,A;
         if(this.blur){
           const left=Math.max(bx,x-blurR)-bx,right=Math.min(ex,x+blurR+1)-bx;
           const top=Math.max(by,y-blurR)-by,bottom=Math.min(ey,y+blurR+1)-by;
           const row=(bw+1)*4,ul=top*row+4*left,ur=top*row+4*right,ll=bottom*row+4*left,lr=bottom*row+4*right;
           const factor=1/((right-left)*(bottom-top));
           R=(sums[lr]-sums[ll]-sums[ur]+sums[ul])*factor;
           G=(sums[lr+1]-sums[ll+1]-sums[ur+1]+sums[ul+1])*factor;
           B=(sums[lr+2]-sums[ll+2]-sums[ur+2]+sums[ul+2])*factor;
           A=(sums[lr+3]-sums[ll+3]-sums[ur+3]+sums[ul+3])*factor
         }else{
           const u=clamp(x-sx,minX,maxX-1),v=clamp(y-sy,minY,maxY-1);
           const ix=Math.floor(u),iy=Math.floor(v),fx=u-ix,fy=v-iy;
           const p0=((iy-by)*bw+ix-bx)*4,p1=p0+(ix+1<maxX?4:0),row=iy+1<maxY?4*bw:0,p2=p0+row,p3=p1+row;
           const a0=src[p0+3]*(1-fx)*(1-fy),a1=src[p1+3]*fx*(1-fy),a2=src[p2+3]*(1-fx)*fy,a3=src[p3+3]*fx*fy;
           A=a0+a1+a2+a3;
           R=src[p0]*a0+src[p1]*a1+src[p2]*a2+src[p3]*a3;
           G=src[p0+1]*a0+src[p1+1]*a1+src[p2+1]*a2+src[p3+1]*a3;
           B=src[p0+2]*a0+src[p1+2]*a1+src[p2+2]*a2+src[p3+2]*a3
         }
         const prior=(1-a)*oldAlpha,alpha=prior+a*A;
         if(this.lock&&A===0)continue;
         if(alpha<=.001){d[dest]=d[dest+1]=d[dest+2]=d[dest+3]=0;continue}
         d[dest]=(src[sample]*prior+a*R)/alpha;
         d[dest+1]=(src[sample+1]*prior+a*G)/alpha;
         d[dest+2]=(src[sample+2]*prior+a*B)/alpha;
         d[dest+3]=this.lock?oldAlpha:alpha
       }
     }
     function add(q){
       if(!q)return{x:x0,y:y0,w:x1-x0,h:y1-y0};
       const x=Math.min(q.x,x0),y=Math.min(q.y,y0);
       return {x,y,w:Math.max(q.x+q.w,x1)-x,h:Math.max(q.y+q.h,y1)-y}
     }
     this.bounds=add(this.bounds);this.dirty[index]=add(this.dirty[index]);
     for(let row=y0>>7;row<=((y1-1)>>7);row++)for(let col=x0>>7;col<=((x1-1)>>7);col++)this.touched.add(row*128+col)
   }
 }
 integral(d,w,h){
   const stride=4*(w+1),n=(h+1)*stride;
   if(!this.sums||this.sums.length<n)this.sums=new Float64Array(Math.max(n,65536));
   const s=this.sums;s.fill(0,0,stride);
   for(let y=0;y<h;y++){
     const first=(y+1)*stride;s.fill(0,first,first+4);
     let r=0,g=0,b=0,a=0;
     for(let x=0,pos=first+4,idx=y*w*4;x<w;x++,pos+=4,idx+=4){
       const alpha=d[idx+3];r+=d[idx]*alpha;g+=d[idx+1]*alpha;b+=d[idx+2]*alpha;a+=alpha;
       s[pos]=s[pos-stride]+r;s[pos+1]=s[pos-stride+1]+g;s[pos+2]=s[pos-stride+2]+b;s[pos+3]=s[pos-stride+3]+a
     }
   }
   return s
 }
 flush(){
   if(!this.dirty.length)return false;
   for(const b of this.dirty)if(b){this.base.ensure(b.x,b.y,b.w,b.h);this.ctx.putImageData(this.frame,0,0,b.x,b.y,b.w,b.h);this.onDirty?.(b)}
   this.dirty.length=0;return true
 }
}
