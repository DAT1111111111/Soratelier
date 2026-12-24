/* Self-contained renderer shared by thumbnails, the background worker and
   the offline fallback. All color operations read the unmodified snapshot. */
function filterPixels(src,w,h,kind,v,mask,locked){
 const out=new Uint8ClampedArray(src),mix=v.mix/100;
 const clip=(a,low=0,high=255)=>a<low?low:a>high?high:a;
 const lum=i=>src[i]*.2126+src[i+1]*.7152+src[i+2]*.0722;
 if(!mix)return out;
 // Repeated separable box passes approximate a Gaussian in linear time.
 // Color is premultiplied before smoothing to avoid dark transparent rims.
 function soften(radius){
   if(!radius)return src;
   // Keep 16-bit premultiplied values through every pass. A one-line
   // scratch buffer avoids doubling memory for a full-size second plane.
   const p=new Uint16Array(src.length),row=new Uint16Array(4*Math.max(w,h));
   for(let i=0;i<p.length;i+=4){
     const a=src[i+3];p[i]=src[i]*a;p[i+1]=src[i+1]*a;p[i+2]=src[i+2]*a;p[i+3]=a*255
   }
   function pass(r,cols,rows,step,advance){
     const span=1/(2*r+1);
     for(let j=0,start=0;j<rows;j++,start+=advance){
       let R=0,G=0,B=0,A=0;
       for(let i=-r;i<=r;i++){
         const k=start+clip(i,0,cols-1)*step;R+=p[k];G+=p[k+1];B+=p[k+2];A+=p[k+3]
       }
       for(let i=0,k=0;i<cols;i++,k+=4){
         row[k]=R*span+.5;row[k+1]=G*span+.5;row[k+2]=B*span+.5;row[k+3]=A*span+.5;
         const lo=start+Math.max(0,i-r)*step,hi=start+Math.min(i+r+1,cols-1)*step;
         R+=p[hi]-p[lo];G+=p[hi+1]-p[lo+1];B+=p[hi+2]-p[lo+2];A+=p[hi+3]-p[lo+3]
       }
       if(step===4)p.set(row.subarray(0,cols*4),start);
       else for(let i=0,k=0,idx=start;i<cols;i++,k+=4,idx+=step){
         p[idx]=row[k];p[idx+1]=row[k+1];p[idx+2]=row[k+2];p[idx+3]=row[k+3]
       }
     }
   }
   const sigma=radius*.65,ideal=Math.sqrt(4*sigma*sigma+1),low=Math.max(1,Math.floor((ideal-1)*.5)*2+1);
   const m=Math.round((12*sigma*sigma-3*low*low-12*low-9)/(-4*low-4));
   for(let k=0;k<3;k++){
     const r=k<m?(low-1)/2:(low+1)/2;if(!r)continue;
     pass(r,w,h,4,w*4);pass(r,h,w,w*4,4)
   }
   for(let i=0;i<p.length;i+=4){
     const f=p[i+3]?255/p[i+3]:0;
     out[i]=p[i]*f;out[i+1]=p[i+1]*f;out[i+2]=p[i+2]*f;out[i+3]=p[i+3]/255
   }
   return out
 }
 if(kind==='gaussian'||kind==='sharpen'||kind==='glow'){
   const soft=soften(v.radius);
   if(kind==='gaussian')out.set(soft);
   else if(kind==='sharpen'){
     const strength=v.amount/100;
     for(let i=0;i<out.length;i+=4){
       for(let k=i;k<i+3;k++)out[k]=src[k]+(src[k]-soft[k])*strength;
       out[i+3]=src[i+3]
     }
   }else{
     const strength=v.amount/100;
     for(let i=0;i<out.length;i+=4){
       const a=src[i+3]/255,b=soft[i+3]/255*strength;
       const alpha=a+b-a*b;if(!alpha)continue;
       for(let k=i;k<i+3;k++)out[k]=(src[k]*a+soft[k]*b-src[k]*soft[k]*a*b/255)/alpha;
       out[i+3]=alpha*255
     }
   }
 }else if(kind==='motion'){
   const rad=v.angle*Math.PI/180,dx=Math.cos(rad),dy=Math.sin(rad),N=Math.min(40,v.distance);
   const offsets=[];
   for(let j=0;j<=N;j++){
     const delta=v.distance*(j/N-.5);offsets.push([Math.round(dx*delta),Math.round(dy*delta)])
   }
   for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){
     let a=0,r=0,g=0,b=0;
     for(let j=0;j<offsets.length;j++){
       const o=offsets[j],p=4*(clip(y+o[1],0,h-1)*w+clip(x+o[0],0,w-1)),alpha=src[p+3];
       r+=src[p]*alpha;g+=src[p+1]*alpha;b+=src[p+2]*alpha;a+=alpha
     }
     if(a){out[i]=r/a;out[i+1]=g/a;out[i+2]=b/a}out[i+3]=a/offsets.length
   }
 }else if(kind==='mosaic'){
   const n=v.size;
   for(let y=0;y<h;y+=n)for(let x=0;x<w;x+=n){
     const x1=Math.min(x+n,w),y1=Math.min(y+n,h);let R=0,G=0,B=0,T=0;
     for(let j=y;j<y1;j++)for(let i=4*(j*w+x);i<4*(j*w+x1);i+=4){
       const a=src[i+3];T+=a;R+=src[i]*a;G+=src[i+1]*a;B+=src[i+2]*a
     }
     if(!T)continue;
     const alpha=T/((x1-x)*(y1-y));R/=T;G/=T;B/=T;
     for(let j=y;j<y1;j++)for(let i=4*(j*w+x);i<4*(j*w+x1);i+=4){
       out[i]=R;out[i+1]=G;out[i+2]=B;out[i+3]=alpha
     }
   }
 }else{
   let seed=234051;
   const noise=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296-.5};
   const contrast=(259*(v.contrast+255))/(255*(259-v.contrast)),steps=255/(v.levels-1);
   const lut=new Uint8ClampedArray(256);
   if(kind==='levels')for(let i=0;i<256;i++)lut[i]=255*Math.pow(clip((i-v.black)/(v.white-v.black),0,1),100/v.gamma);
   const start=v.low||[0,0,0],end=v.high||[255,255,255];
   for(let y=0,k=0;y<h;y++)for(let x=0;x<w;x++,k+=4){
     if(!src[k+3])continue;
     let r=src[k],g=src[k+1],b=src[k+2];const L=lum(k);
     switch(kind){
       case 'tone':{
         const n=128+v.brightness*2.55;
         r=(r-128)*contrast+n;g=(g-128)*contrast+n;b=(b-128)*contrast+n;break
       }
       case 'hsl':{
         const mx=Math.max(r,g,b),mn=Math.min(r,g,b),delta=mx-mn;
         let light=(mx+mn)/510;
         let sat=delta?delta/(255-Math.abs(mx+mn-255)):0;
         let hue=delta===0?0:mx===r?(g-b)/delta:mx===g?(b-r)/delta+2:(r-g)/delta+4;
         hue=(hue+v.hue/60+12)%6;
         sat=clip(sat*(1+v.saturation/100),0,1);light=clip(light+v.lightness/100,0,1);
         const c=(1-Math.abs(2*light-1))*sat*255,t=c*(1-Math.abs(hue%2-1)),m=255*light-c/2;
         r=m+(hue<1||hue>=5?c:hue<2||hue>=4?t:0);
         g=m+(hue>=1&&hue<3?c:hue<1||hue<4?t:0);
         b=m+(hue>=3&&hue<5?c:hue>=2&&hue<3||hue>=5?t:0);break
       }
       case 'levels':r=lut[r];g=lut[g];b=lut[b];break;
       case 'balance':r+=v.warm*.85+v.tint*.33;g-=v.tint*.76;b+=-v.warm*.85+v.tint*.33;break;
       case 'mono':r=g=b=L;break;
       case 'invert':r=255-r;g=255-g;b=255-b;break;
       case 'sepia':{
         const R=r,G=g,B=b;r=.393*R+.769*G+.189*B;g=.349*R+.686*G+.168*B;b=.272*R+.534*G+.131*B;break
       }
       case 'duotone':{
         const q=L/255;r=start[0]+(end[0]-start[0])*q;g=start[1]+(end[1]-start[1])*q;b=start[2]+(end[2]-start[2])*q;break
       }
       case 'posterize':r=Math.round(r/steps)*steps;g=Math.round(g/steps)*steps;b=Math.round(b/steps)*steps;break;
       case 'threshold':r=g=b=L>=v.threshold?255:0;break;
       case 'grain':{
         const d=(noise()+noise())*v.amount*1.6;r+=d;g+=d;b+=d;break
       }
       case 'edges':{
         const step=v.width;
         const l=k-Math.min(x,step)*4,rr=k+Math.min(w-1-x,step)*4;
         const u=k-w*Math.min(y,step)*4,dd=k+w*Math.min(h-1-y,step)*4;
         const a=lum(l)-lum(rr),b0=lum(u)-lum(dd),alpha=Math.abs(src[l+3]-src[rr+3])+Math.abs(src[u+3]-src[dd+3]);
         r=g=b=255-(Math.sqrt(a*a+b0*b0)+alpha)*v.amount/30;break
       }
       case 'fringe':{
         const lo=k-Math.min(x,v.distance)*4,hi=k+Math.min(w-1-x,v.distance)*4;
         if(src[lo+3])r=src[lo];if(src[hi+3])b=src[hi+2];break
       }
       case 'vignette':{
         const a=(x+.5)/w*2-1,b0=(y+.5)/h*2-1,dist=Math.sqrt(a*a+b0*b0);
         const t=clip((dist-v.start/100)/Math.max(.02,1.42-v.start/100),0,1),z=1-v.amount/100*t*t*(3-2*t);
         r*=z;g*=z;b*=z;break
       }
     }
     out[k]=r;out[k+1]=g;out[k+2]=b
   }
 }
 if(mix<1||mask||locked){
   for(let i=0,m=0;i<out.length;i+=4,m++){
     const a=src[i+3],b=out[i+3];
     if(mask&&!mask[m]||locked&&!b){
       out[i]=src[i];out[i+1]=src[i+1];out[i+2]=src[i+2];out[i+3]=a;continue
     }
     const total=a*(1-mix)+b*mix,alpha=locked?a:total;
     if(mix<1&&total>0){
       const w=locked?mix:mix*b/total;
       for(let k=i;k<i+3;k++)out[k]=src[k]+(out[k]-src[k])*w
     }
     out[i+3]=alpha
   }
 }
 return out
}

const Filters=(()=>{
 const defs={
   tone:['Brightness & contrast','Color',['brightness','Brightness',10,-100,100,'%'],['contrast','Contrast',12,-100,100,'%']],
   hsl:['Hue & saturation','Color',['hue','Hue',35,-180,180,'°'],['saturation','Saturation',12,-100,100,'%'],['lightness','Lightness',0,-100,100,'%']],
   gaussian:['Gaussian blur','Detail',['radius','Radius',8,1,72,' px']],
   sharpen:['Sharpen','Detail',['radius','Radius',3,1,22,' px'],['amount','Amount',110,0,300,'%']],
   glow:['Soft glow','Detail',['radius','Radius',18,1,80,' px'],['amount','Light',48,1,100,'%']],
   motion:['Motion blur','Detail',['distance','Distance',24,2,96,' px'],['angle','Angle',30,-90,90,'°']],
   mono:['Grayscale','Color'],
   invert:['Invert','Color'],
   sepia:['Sepia','Color'],
   duotone:['Duotone','Color'],
   balance:['Color balance','Color',['warm','Warmth',33,-100,100,''],['tint','Tint',5,-100,100,'']],
   levels:['Levels','Color',['black','Black',20,0,155,''],['white','White',236,160,255,''],['gamma','Gamma',106,15,300,'%']],
   mosaic:['Pixelate','Style',['size','Block size',16,2,144,' px']],
   posterize:['Posterize','Style',['levels','Levels',4,2,24,'']],
   grain:['Film grain','Style',['amount','Grain',27,1,100,'%']],
   fringe:['RGB shift','Style',['distance','Offset',6,1,80,' px']],
   vignette:['Vignette','Style',['start','Inner radius',40,0,100,'%'],['amount','Darken',85,1,100,'%']],
   edges:['Ink edges','Style',['width','Width',2,1,9,' px'],['amount','Ink',60,1,135,'%']],
   threshold:['Threshold','Style',['threshold','Threshold',128,0,255,'']]
 };
 const nick={tone:'Brightness',hsl:'Hue',gaussian:'Blur',motion:'Motion',balance:'Balance',glow:'Glow'};
 function rgb(s){const c=parseInt(s.slice(1),16);return [c>>16,(c>>8)&255,c&255]}
 function defaults(k){
   const v={mix:100};for(const opt of defs[k].slice(2))v[opt[0]]=opt[2];
   if(k==='duotone'){v.low=rgb(color);v.high=rgb(secondary)}
   return v
 }
 function workerBody(){
   let src,w,h,mask,locked;
   self.onmessage=e=>{
     const item=e.data;
     if(item.src){({src,w,h,mask,locked}=item);return}
     try{
       const pixels=filterPixels(src,w,h,item.key,item.vals,mask,locked);
       self.postMessage({id:item.id,pixels},[pixels.buffer])
     }catch(err){self.postMessage({id:item.id,error:err.message})}
   }
 }
 function create(s,ui){
   const region=s.original||full(),{x,y,w,h,mask}=region;
   const input=context(s.source).getImageData(x,y,w,h),src=input.data;
   const nav=node('div','segments filterNav'),grid=node('div','effectGrid'),knobs=node('div','knobs');
   const state=node('div','previewState','Ready');state.setAttribute('role','status');
   let key=s.lastFilter||'tone',category='All',vals=defaults(key),id=0,ready=0,worker=null,working=false,disposed=false,timer=0;
   const cards=[],params=new Map();
   let queue=null;
   function present(job){
     if(disposed)return;
     working=false;
     if(job.id===id){
       if(job.error){state.textContent='Preview unavailable. Adjust settings or cancel.';return}
       const im=new ImageData(job.pixels,w,h);
       context(s.preview).putImageData(im,x,y);
       if(!s.showOriginal)render([{x,y,w,h}]);
       ready=id;s.apply.disabled=false;state.textContent='Preview ready'
     }
     send()
   }
   function send(){
     if(disposed||working||!queue)return;
     working=true;
     const job=queue;queue=null;
     if(worker){
       try{worker.postMessage(job);return}catch{worker.terminate();worker=null}
     }
     timer=setTimeout(()=>{
       if(disposed)return;
       try{present({id:job.id,pixels:filterPixels(src,w,h,job.key,job.vals,mask,s.lock)})}
       catch(e){present({id:job.id,error:e.message})}
     },0)
   }
   function update(){
     s.apply.disabled=true;state.textContent='Rendering…';
     queue={id:++id,key,vals:{...vals}};send()
   }
   if(typeof Worker==='function'){
     const url=URL.createObjectURL(new Blob([filterPixels.toString(),'\n;(',workerBody.toString(),')()'],{type:'text/javascript'}));
     try{
       worker=new Worker(url);
       worker.onmessage=e=>present(e.data);
       worker.onerror=e=>{
         e.preventDefault();worker?.terminate();worker=null;working=false;if(!disposed)update()
       };
       worker.postMessage({src,w,h,mask,locked:s.lock})
     }catch{worker?.terminate();worker=null}
     finally{URL.revokeObjectURL(url)}
   }
   function drawKnobs(){
     knobs.replaceChildren();
     knobs.append(Workshop.heading(defs[key][0]));
     if(key==='duotone'){
       const edits=node('div','toneColors');
       for(const [id,name] of [['low','Shadows'],['high','Lights']]){
         const item=node('label','',name),pick=node('input');pick.type='color';pick.setAttribute('aria-label',name);
         pick.value='#'+vals[id].map(n=>n.toString(16).padStart(2,'0')).join('');
         pick.oninput=()=>{vals[id]=rgb(pick.value);update()};item.append(pick);edits.append(item)
       }
       knobs.append(edits)
     }
     for(const [code,label,,lo,hi,unit] of [...defs[key].slice(2),['mix','Strength',100,0,100,'%']]){
       const sl=slider(label,'fx-'+code,vals[code],lo,hi,unit,n=>{vals[code]=n;update()});
       sl.classList.add('fxSlider');knobs.append(sl)
     }
     for(const c of cards)c.el.setAttribute('aria-pressed',c.k===key);
     update()
   }
   function choose(k){
     params.set(key,vals);key=k;s.lastFilter=k;vals=params.get(k)||defaults(k);drawKnobs()
   }
   function group(name){
     category=name;
     for(const c of cards)c.el.hidden=category!=='All'&&defs[c.k][1]!==category;
     for(const b of nav.children)b.setAttribute('aria-pressed',b.textContent===name);
     grid.scrollTop=0;grid.scrollLeft=0
   }
   for(const k of ['All','Color','Detail','Style'])nav.append(btn('',k,()=>group(k),'filter'+k,k));
   const mini=canvas(104,72),g=context(mini);
   const b=s.original||s.target,z=Math.max(104/b.w,72/b.h);
   g.imageSmoothingQuality='high';g.drawImage(s.source,52-(b.x+b.w/2)*z,36-(b.y+b.h/2)*z,P.width*z,P.height*z);
   const sample=g.getImageData(0,0,104,72).data;
   for(const [k,[name]] of Object.entries(defs)){
     const tile=btn('',name,()=>choose(k),'filter-'+k,nick[k]||name,'fxTile');
     const img=canvas(104,72);img.setAttribute('aria-hidden','true');
     const opts=defaults(k);
     for(const code of ['radius','distance','size'])if(opts[code])opts[code]=Math.max(2,Math.round(opts[code]*.45));
     const a=filterPixels(sample,104,72,k,opts,null,false);
     context(img).putImageData(new ImageData(a,104,72),0,0);tile.prepend(img);grid.append(tile);
     cards.push({k,el:tile})
   }
   grid.addEventListener('wheel',e=>{
     if(e.deltaX||grid.scrollWidth<=grid.clientWidth)return;
     const prev=grid.scrollLeft;
     grid.scrollLeft+=e.deltaY*(e.deltaMode===1?24:1);
     if(grid.scrollLeft!==prev)e.preventDefault()
   },{passive:false});
   ui.append(nav,grid,knobs,state);
   group('All');drawKnobs();stage.style.cursor='grab';
   return {reset(){vals=defaults(key);drawKnobs()},
     finish(){if(ready!==id)return null;return {selection:s.original,bounds:region,same:vals.mix===0}},
     dispose(){disposed=true;worker?.terminate();clearTimeout(timer);queue=null}
   }
 }
 return {defs,defaults,create}
})();
