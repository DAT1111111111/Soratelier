/* Non-destructive layer styles. Projection only. The editable bitmap and
   its grayscale mask are kept independent of this cache and of each other. */
const LayerFX=(()=>{
 const names={curve:'Curves',map:'Gradient map',screen:'Halftone',stroke:'Outline',glow:'Glow',shadow:'Shadow'};
 const keys=Object.keys(names);
 const line=()=>[[0,0],[255,255]];
 function defaults(){return {
   enabled:true,
   curve:{on:false,points:[line(),line(),line(),line()]},
   map:{on:false,amount:90,stops:Gradients.copy(Gradients.presets[0].stops)},
   screen:{on:false,amount:90,size:10,angle:30,color:'#21213c',clear:false},
   stroke:{on:false,amount:100,width:6,color:'#ffffff'},
   glow:{on:false,amount:85,radius:20,color:'#ffb75f'},
   shadow:{on:false,amount:48,radius:14,x:8,y:10,color:'#1d173d'}
 }}
 const ranges={amount:[1,100],size:[3,96],angle:[-90,90],width:[1,80],radius:[0,96],x:[-160,160],y:[-160,160]};
 function check(b){if(!b)throw Error('Invalid layer effect.')}
 function clean(v){
   const out=defaults();check(typeof v?.enabled==='boolean');out.enabled=v.enabled;
   for(const k of keys)for(const a of Object.keys(out[k])){
     const x=v[k]?.[a];
     if(a==='points'){
       check(Array.isArray(x)&&x.length===4);
       for(const pts of x)check(Array.isArray(pts)&&pts.length>=2&&pts.length<=12&&pts.every((p,i)=>Array.isArray(p)&&p.length===2&&p.every(n=>Number.isInteger(n)&&n>=0&&n<=255)&&(!i||p[0]>pts[i-1][0]))&&pts[0][0]===0&&pts.at(-1)[0]===255);
       out[k][a]=x.map(p=>p.map(q=>q.slice()));continue
     }
     if(a==='stops'){check(Gradients.valid(x));out[k][a]=Gradients.copy(x);continue}
     if(a==='color')check(Gradients.goodColor(x));
     else if(ranges[a])check(Number.isInteger(x)&&x>=ranges[a][0]&&x<=ranges[a][1]);
     else check(typeof x==='boolean');
     out[k][a]=x
   }
   return out
 }
 const any=f=>!!f&&keys.some(k=>f[k].on);
 const active=l=>!!l&&!l.folder&&l.fx?.enabled&&any(l.fx);
 function style(name){
   const f=defaults();
   if(name==='Sticker'){f.stroke.on=f.shadow.on=true;f.shadow.radius=8;f.shadow.x=2;f.shadow.y=7}
   if(name==='Lantern'){f.glow.on=true;f.glow.amount=100;f.glow.radius=35}
   if(name==='Noir'){f.screen.on=true;f.screen.amount=100;f.screen.size=8;f.curve.on=true;f.curve.points[0]=[[0,0],[80,38],[180,210],[255,255]]}
   if(name==='Dusk'){f.map.on=true;f.map.stops=Gradients.copy(Gradients.presets[1].stops);f.map.amount=78}
   if(name==='Neon'){f.stroke.on=f.glow.on=true;f.stroke.color='#85fff7';f.stroke.width=2;f.glow.color='#29cce9';f.glow.radius=25;f.glow.amount=100}
   if(name==='Film'){f.curve.on=true;f.curve.points=[[[0,17],[59,56],[181,200],[255,246]],[[0,0],[156,177],[255,255]],line(),[[0,22],[168,163],[255,225]]]}
   return f
 }
 function lut(pts){
   // Shape preserving cubic interpolation. All user anchors are hit exactly.
   const n=pts.length,t=[],d=[],u=new Uint8ClampedArray(256);
   for(let i=1;i<n;i++)d.push((pts[i][1]-pts[i-1][1])/(pts[i][0]-pts[i-1][0]));
   t[0]=d[0];t[n-1]=d[n-2];
   for(let i=1;i<n-1;i++)t[i]=d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]);
   for(let i=1;i<n;i++){
     const [x,a]=pts[i-1],[end,b]=pts[i],w=end-x;
     for(let j=0;j<=w;j++){
       const q=j/w,v=1-q;
       u[x+j]=a*v*v*(1+2*q)+b*q*q*(1+2*v)+w*q*v*(v*t[i-1]-q*t[i])
     }
   }
   return u
 }
 function tone(f){
   const tab=f.curve.on?f.curve.points.map(lut):null;
   const ramp=f.map.on?Array.from({length:256},(_,i)=>Gradients.sample(f.map.stops,100*i/255)):null;
   const s=f.screen,c=hexToRGB(s.color),co=Math.cos(s.angle*Math.PI/180)/s.size,si=Math.sin(s.angle*Math.PI/180)/s.size;
   if(!tab&&!ramp&&!s.on)return null;
   return function(data,w,x,y){
     const pix=data.length/4;
     for(let i=0;i<pix;i++){
       let j=i*4;if(!data[j+3])continue;
       let r=data[j],g=data[j+1],b=data[j+2];
       if(tab){r=tab[1][tab[0][r]];g=tab[2][tab[0][g]];b=tab[3][tab[0][b]]}
       if(ramp){
         const m=ramp[Math.round((54*r+183*g+19*b)/256)],a=f.map.amount*m[3]/10000;
         r+=(m[0]-r)*a;g+=(m[1]-g)*a;b+=(m[2]-b)*a
       }
       if(s.on){
         const px=x+i%w+.5,py=y+Math.floor(i/w)+.5;
         let a=px*co+py*si,beta=py*co-px*si;
         a-=Math.round(a);beta-=Math.round(beta);
         const v=(54*r+183*g+19*b)/65280;
         const dist=Math.sqrt(a*a+beta*beta);
         const ink=v<=0?1:v>=1?0:clamp(.5+(Math.sqrt((1-v)/Math.PI)-dist)*s.size);
         const mix=s.amount/100,paper=s.clear?0:mix*(1-ink),d=mix*ink,h=1-mix,alpha=h+d+paper;
         data[j+3]*=alpha;
         if(!alpha)continue;
         r=(r*h+c[0]*d+255*paper)/alpha;g=(g*h+c[1]*d+255*paper)/alpha;b=(b*h+c[2]*d+255*paper)/alpha
       }
       data[j]=r;data[j+1]=g;data[j+2]=b
     }
   }
 }
 // Sliding box passes approximate a Gaussian with bounded support. Keeping
 // the halo in every tile makes the incremental and full renders identical.
 function blur(src,w,h,r){
   if(!r)return src;
   const buf=new Uint8ClampedArray(src.length),tmp=new Uint8ClampedArray(src.length);
   let from=src;
   for(let pass=0;pass<3;pass++){
     const k=Math.floor((r+pass)/3);if(!k)continue;
     const div=2*k+1;
     for(let i=0;i<src.length;i+=w){
       let sum=0;for(let a=0;a<k;a++)sum+=from[i+a];
       for(let x=0;x<w;x++){
         if(x+k<w)sum+=from[i+x+k];if(x>k)sum-=from[i+x-k-1];
         tmp[i+x]=(sum+k)/div|0
       }
     }
     for(let i=0;i<w;i++){
       let sum=0;for(let a=0;a<k;a++)sum+=tmp[i+a*w];
       for(let y=0;y<h;y++){
         if(y+k<h)sum+=tmp[i+(y+k)*w];if(y>k)sum-=tmp[i+(y-k-1)*w];
         buf[i+y*w]=(sum+k)/div|0
       }
     }
     from=buf
   }
   return buf
 }
 // Squared Euclidean transform of the silhouette. Fractional edge samples
 // shift the contour by up to one pixel.
 function distance(alpha,w,h){
   const a=new Float32Array(alpha.length),n=Math.max(w,h);
   const v=new Int32Array(n),z=new Float64Array(n+1),f=new Float32Array(n);
   function scan(at,stride,len,first){
     for(let p=0;p<len;p++){
       const i=at+p*stride;
       f[p]=first?(alpha[i]?((255-alpha[i])/255)**2:1e8):a[i]
     }
     let k=0;v[0]=0;z[0]=-Infinity;z[1]=Infinity;
     for(let q=1;q<len;q++){
       let cut;
       while(true){
         const j=v[k];cut=((f[q]+q*q)-(f[j]+j*j))/(2*(q-j));
         if(cut>z[k])break;k--
       }
       v[++k]=q;z[k]=cut;z[k+1]=Infinity
     }
     k=0;
     for(let q=0;q<len;q++){
       while(z[k+1]<q)k++;
       a[at+q*stride]=(q-v[k])**2+f[v[k]]
     }
   }
   for(let i=0;i<h;i++)scan(i*w,1,w,true);
   for(let i=0;i<w;i++)scan(i,w,h,false);
   return a
 }
 function spread(f){
   if(!f?.enabled)return 0;
   const {stroke:s,glow:g,shadow:h}=f;
   return Math.max(s.on?s.width+1:0,g.on?g.radius:0,h.on?h.radius+Math.max(Math.abs(h.x),Math.abs(h.y)):0)
 }
 function render(src,f,out,box){
   const rect=box||{x:0,y:0,w:src.width,h:src.height};
   const ctx=context(src),dest=context(out),pad=spread(f),grade=tone(f);
   const {stroke:s,glow:g,shadow:h}=f,edge=hexToRGB(s.color),light=hexToRGB(g.color),shade=hexToRGB(h.color);
   const block=pad?576:1200;
   for(let y=rect.y;y<rect.y+rect.h;y+=block)for(let x=rect.x;x<rect.x+rect.w;x+=block){
     const w=Math.min(block,rect.x+rect.w-x)+pad*2,height=Math.min(block,rect.y+rect.h-y)+pad*2;
     const px=ctx.getImageData(x-pad,y-pad,w,height),d=px.data;
     if(grade)grade(d,w,x-pad,y-pad);
     if(pad||h.on||g.on){
       const a=new Uint8ClampedArray(w*height);
       let some=false;
       for(let j=0;j<a.length;j++){a[j]=d[4*j+3];if(a[j])some=true}
       if(some){
         const dist=s.on?distance(a,w,height):null,halo=g.on?blur(a,w,height,g.radius):null;
         const cast=h.on?(g.on&&h.radius===g.radius?halo:blur(a,w,height,h.radius)):null;
         for(let j=pad;j<height-pad;j++)for(let i=j*w+pad,end=(j+1)*w-pad;i<end;i++){
           if(a[i]===255)continue;
           const top=a[i]/255;
           const ring=dist?(1-top)*s.amount*.01*clamp(s.width+1-Math.sqrt(dist[i])):0;
           const lit=halo?(1-top-ring)*clamp(halo[i]*g.amount/12750):0;
           const dark=cast?(1-top-ring-lit)*cast[i-h.x-w*h.y]*h.amount/25500:0;
           const sum=top+ring+lit+dark;if(sum<=top)continue;
           for(let k=0;k<3;k++)d[i*4+k]=(d[i*4+k]*top+edge[k]*ring+light[k]*lit+shade[k]*dark)/sum;
           d[i*4+3]=sum*255
         }
       }
     }
     dest.putImageData(px,x-pad,y-pad,pad,pad,w-2*pad,height-2*pad)
   }
   return out
 }
 const cache=new Map();let pixels=0;
 function drop(c){
   const e=cache.get(c);if(!e)return;
   pixels-=e.out.width*e.out.height;cache.delete(c)
 }
 function expand(b,n,w,h){
   const x=Math.max(0,Math.floor(b.x)-n),y=Math.max(0,Math.floor(b.y)-n);
   return {x,y,w:Math.max(0,Math.min(w,Math.ceil(b.x+b.w)+n)-x),h:Math.max(0,Math.min(h,Math.ceil(b.y+b.h)+n)-y)}
 }
 function damage(p,areas){
   if(!areas)return areas;
   let n=0;for(const l of p.layers)if(active(l)&&l.visible)n=Math.max(n,spread(l.fx));
   return n?areas.map(b=>expand(b,n,p.width,p.height)):areas
 }
 function invalidate(c,areas){
   const e=cache.get(c);if(!e)return;
   if(!areas||!areas.length){drop(c);return}
   for(const b of areas)addArea(e.dirty,expand(b,spread(e.fx),c.width,c.height))
 }
 function view(l){
   const c=l.canvas;if(!active(l))return c;
   let e=cache.get(c);
   if(!e||e.fx!==l.fx||e.out.width!==c.width||e.out.height!==c.height){
     drop(c);
     const limit=12*1024*1024;
     while(cache.size&&pixels+c.width*c.height>limit)drop(cache.keys().next().value);
     e={out:render(c,l.fx,canvas(c.width,c.height)),fx:l.fx,dirty:[]};pixels+=c.width*c.height
   }else{
     cache.delete(c);
     if(e.dirty.length){
       const list=usefulAreas(e.dirty,c.width,c.height);
       if(list)for(const b of list){if(b.w&&b.h)render(c,l.fx,e.out,b)}
       else render(c,l.fx,e.out);
       e.dirty=[];StudioFiles.invalidate(e.out);thumbs.delete(e.out)
     }
   }
   cache.set(c,e);return e.out
 }
 function bakeProject(p,visible=false){
   return p.layers.some(active)?{...p,layers:p.layers.map(l=>!active(l)||visible&&(!l.visible||!l.opacity)?l:{...l,canvas:view(l),fx:undefined})}:p
 }
 function scaled(f,z){
   if(!f||z===1)return f;
   const g=clean(f);
   for(const k of keys)for(const a of ['width','size','radius','x','y'])if(a in g[k]){
     const [lo,hi]=ranges[a];g[k][a]=clamp(Math.round(g[k][a]*z),lo,hi)
   }
   return g
 }
 function clear(){cache.clear();pixels=0}
 return {names,keys,ranges,line,defaults,clean,any,active,style,lut,spread,render,damage,invalidate,view,bakeProject,scaled,clear}
})();
