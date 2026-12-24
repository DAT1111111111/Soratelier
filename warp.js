/* Local reverse displacement field. The field is integrated for each dab
   but the original colors are sampled only when the preview is presented.
   One sparse tile grid serves all arms, including mirrored rotations. */
class WarpBrush{
 constructor(w,h){this.width=w;this.height=h}
 begin(ctx,s,p){
   this.active=true;this.base=new StrokeTiles(ctx);this.touched=new Set();this.ctx=ctx;
   this.opts=s;this.arms=s.arms;this.box=s.selection||{x:0,y:0,w:this.width,h:this.height};
   this.tiles=new Map();this.dirty=new Set();this.free=[];this.changes=[];
   this.onDirty=s.onDirty;this.bounds=null;this.pen=p.pen&&s.pressure;
   this.mode=s.mode;this.strength=clamp(s.opacity);this.pending=0;
   this.last=this.tip={...p,p:this.pen?clamp(p.p,.05,1):1};
   if(this.mode!=='push'){this.dab(this.last,this.last);this.flush()}
   return true
 }
 radius(p){return Math.max(3,this.opts.size*.5*(this.pen?.4+.6*p.p:1))}
 move(point,defer=false){
   if(!this.active)return false;
   const from=this.last,p={...point,p:this.pen?clamp(point.p||from.p,.05,1):1};
   const dx=p.x-from.x,dy=p.y-from.y,d=Math.hypot(dx,dy);
   let u=0;
   if(d>1e-5){
     while(u<d){
       const step=Math.max(1,this.radius(this.tip)*.15),left=step-this.pending;
       if(u+left>d){this.pending+=d-u;break}
       this.pending=0;u+=left;const t=u/d;
       const to={x:from.x+dx*t,y:from.y+dy*t,p:from.p+(p.p-from.p)*t};
       this.dab(this.tip,to);this.tip=to
     }
   }
   this.last=p;if(!defer)this.flush();return true
 }
 tile(cx,cy){
   const key=cy*128+cx;
   let a=this.tiles.get(key);
   if(!a){
     const x=cx*128,y=cy*128;this.base.ensure(x,y,1,1);
     const original=this.base.tiles.get(key).img;
     a={key,x,y,original,d:new Float32Array(32768),l:128,t:128,r:0,b:0};
     this.tiles.set(key,a)
   }
   return a
 }
 vector(x,y){
   const t=this.tiles.get((y>>7)*128+(x>>7)),k=((y&127)*128+(x&127))*2;
   this.vx=t?t.d[k]:0;this.vy=t?t.d[k+1]:0
 }
 sample(a,x,y,u,v,out,k){
   u=clamp(u,0,this.width-1);v=clamp(v,0,this.height-1);
   const ix=u|0,iy=v|0,dx=u-ix,dy=v-iy;
   let sx=0,sy=0;
   if(ix>=a.x&&iy>=a.y&&ix+1<a.x+128&&iy+1<a.y+128){
     const d=a.d,j=((iy-a.y)*128+ix-a.x)*2;
     const t0=(1-dx)*(1-dy),t1=dx*(1-dy),t2=(1-dx)*dy,t3=dx*dy;
     sx=d[j]*t0+d[j+2]*t1+d[j+256]*t2+d[j+258]*t3;
     sy=d[j+1]*t0+d[j+3]*t1+d[j+257]*t2+d[j+259]*t3
   }else{
     for(let z=0;z<4;z++){
       const t=(z&1?dx:1-dx)*(z&2?dy:1-dy);if(!t)continue;
       this.vector(ix+(z&1),iy+(z>>1));sx+=t*this.vx;sy+=t*this.vy
     }
   }
   out[k+1]=u+sx-x;out[k+2]=v+sy-y
 }
 dab(from,p){
   const r=this.radius(p),s=this.strength*(this.pen?.35+.65*p.p:1),box=this.box;
   const dx=p.x-from.x,dy=p.y-from.y,step=Math.hypot(dx,dy);
   if(!s||this.mode==='push'&&!step)return;
   const gain=step?Math.min(1,step/Math.max(1,r*.15)):1;
   for(const arm of this.arms){
     const cx=arm.a*p.x+arm.c*p.y+arm.e-.5,cy=arm.b*p.x+arm.d*p.y+arm.f-.5;
     const mx=arm.a*dx+arm.c*dy,my=arm.b*dx+arm.d*dy;
     const x0=Math.max(box.x,Math.floor(cx-r)),x1=Math.min(box.x+box.w,Math.ceil(cx+r+1));
     const y0=Math.max(box.y,Math.floor(cy-r)),y1=Math.min(box.y+box.h,Math.ceil(cy+r+1));
     if(x0>=x1||y0>=y1)continue;
     const spin=(this.mode==='left'?-1:1)*(arm.a*arm.d-arm.b*arm.c);
     for(let ty=y0>>7;ty<=((y1-1)>>7);ty++)for(let tx=x0>>7;tx<=((x1-1)>>7);tx++){
       const lo=Math.max(x0,tx*128),hi=Math.min(x1,tx*128+128);
       const top=Math.max(y0,ty*128),end=Math.min(y1,ty*128+128);
       let a;
       for(let y=top;y<end;y++){
         const v=y-cy;
         for(let x=lo;x<hi;x++){
           const u=x-cx,t=1-(u*u+v*v)/(r*r);
           if(t<=0||box.mask&&!box.mask[(y-box.y)*box.w+x-box.x])continue;
           const weight=t*t*s;
           if(!a){
             a=this.tile(tx,ty);
             if(!a.next){
               a.next=this.free.pop()||new Float32Array(49152);this.changes.push(a);
               a.x0=128;a.y0=128;a.x1=a.y1=0
             }
           }
           const px=x-a.x,py=y-a.y,k=(py*128+px)*3,d=a.next;
           if(d[k]>=weight)continue;
           let fx=x,fy=y;
           if(this.mode==='push'){fx-=mx*1.7*weight;fy-=my*1.7*weight}
           else if(this.mode==='expand'||this.mode==='pinch'){
             const z=(this.mode==='expand'?-.34:.34)*gain*weight;
             fx+=u*z;fy+=v*z
           }else{
             const angle=-spin*.56*weight*gain,C=Math.cos(angle),S=Math.sin(angle);
             fx=cx+C*u-S*v;fy=cy+S*u+C*v
           }
           d[k]=weight;this.sample(a,x,y,fx,fy,d,k);
           if(px<a.x0)a.x0=px;if(px>=a.x1)a.x1=px+1;if(py<a.y0)a.y0=py;if(py>=a.y1)a.y1=py+1
         }
       }
     }
   }
   for(const a of this.changes){
     const next=a.next;
     for(let y=a.y0;y<a.y1;y++)for(let j=y*128+a.x0,k=j*3;j<y*128+a.x1;j++,k+=3){
       if(!next[k])continue;
       a.d[j*2]=next[k+1];a.d[j*2+1]=next[k+2];next[k]=0
     }
     a.l=Math.min(a.l,a.x0);a.t=Math.min(a.t,a.y0);a.r=Math.max(a.r,a.x1);a.b=Math.max(a.b,a.y1);
     this.dirty.add(a);this.free.push(next);a.next=null
   }
   this.changes.length=0
 }
 original(x,y){
   const id=(y>>7)*128+(x>>7);
   let tile=this.base.tiles.get(id);
   if(!tile){this.base.ensure(x,y,1,1);tile=this.base.tiles.get(id)}
   return tile.img
 }
 color(a,x,y,u,v,dst,k){
   u=clamp(u,0,this.width-1);v=clamp(v,0,this.height-1);
   const ix=u|0,iy=v|0,tx=u-ix,ty=v-iy;
   const orig=a.original,offset=((y-a.y)*orig.width+x-a.x)*4;
   let R=0,G=0,B=0,alpha=0;
   for(let z=0;z<4;z++){
     const w=(z&1?tx:1-tx)*(z&2?ty:1-ty);
     if(!w)continue;
     const X=ix+(z&1),Y=iy+(z>>1);
     const img=X>=a.x&&X<a.x+128&&Y>=a.y&&Y<a.y+128?orig:this.original(X,Y);
     const src=img.data,pos=((Y&127)*img.width+(X&127))*4,f=src[pos+3]*w;
     R+=src[pos]*f;G+=src[pos+1]*f;B+=src[pos+2]*f;alpha+=f
   }
   if(alpha>0){
     dst[k]=R/alpha;dst[k+1]=G/alpha;dst[k+2]=B/alpha
   }else if(this.opts.alphaLock){
     dst[k]=orig.data[offset];dst[k+1]=orig.data[offset+1];dst[k+2]=orig.data[offset+2]
   }
   dst[k+3]=this.opts.alphaLock?orig.data[offset+3]:alpha
 }
 flush(){
   for(const a of this.dirty){
     const box={x:a.x+a.l,y:a.y+a.t,w:a.r-a.l,h:a.b-a.t};
     const img=new ImageData(box.w,box.h),data=img.data;
     for(let j=a.t,k=0;j<a.b;j++)for(let i=a.l,p=2*(j*128+i);i<a.r;i++,k+=4,p+=2){
       const x=a.x+i,y=a.y+j;
       this.color(a,x,y,x+a.d[p],y+a.d[p+1],data,k)
     }
     this.ctx.putImageData(img,box.x,box.y);
     this.touched.add(a.key);this.bounds=box;this.onDirty?.(box);
     a.l=a.t=128;a.r=a.b=0
   }
   this.dirty.clear()
 }
 end(p){
   if(!this.active)return false;
   if(p)this.move(p,true);
   if(this.pending>.05)this.dab(this.tip,this.last);
   this.flush();this.active=false;this.tiles.clear();this.free.length=0;
   return !!this.bounds
 }
 cancel(){this.base.cancel();this.active=false;this.bounds=null;this.tiles.clear();this.free.length=0;return true}
}
function warpControls(p){
 const s=brushes.liquify,m=node('select','warpMode');m.id='warpMode';m.setAttribute('aria-label','Liquify mode');
 for(const [k,v] of Object.entries({push:'Push',expand:'Expand',pinch:'Pinch',left:'Twirl left',right:'Twirl right'}))m.add(new Option(v,k));
 m.value=s.mode;m.onchange=()=>{s.mode=m.value;m.blur()};
 const help=btn('duplicate','Copy visible painting to a new layer',copyVisible,'copyVisible','Copy visible','outline',15);
 p.append(m,divider(),slider('Size','brushSize',s.size,6,600,' px',n=>s.size=n),divider(),slider('Strength','brushAlpha',Math.round(s.opacity*100),1,100,'%',n=>s.opacity=n/100),divider(),help)
}
