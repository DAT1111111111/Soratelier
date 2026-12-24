/* A rectangle has no mask. Irregular selections carry one byte per pixel,
   cropped to the smallest occupied box. Coordinates are document pixels. */
const Marquee=(()=>{
 const names={replace:'Replace',add:'Add',subtract:'Subtract',intersect:'Intersect'};
 const state={mode:'replace',tolerance:22,visible:true,connected:true};
 const active=t=>['select','lasso','wand'].includes(t);
 const within=(s,x,y)=>!!s&&x>=s.x&&y>=s.y&&x<s.x+s.w&&y<s.y+s.h&&(!s.mask||s.mask[(y-s.y)*s.w+x-s.x]!==0);
 function packed(x,y,w,h,mask){
   let l=w,r=-1,t=h,b=-1,count=0;
   for(let j=0,k=0;j<h;j++)for(let i=0;i<w;i++,k++)if(mask[k]){
     if(i<l)l=i;if(i>r)r=i;if(j<t)t=j;if(j>b)b=j;count++
   }
   if(!count)return null;
   const W=r-l+1,H=b-t+1,box={x:x+l,y:y+t,w:W,h:H};
   if(count!==W*H){
     if(w===W&&h===H)box.mask=mask;
     else{
       const a=box.mask=new Uint8Array(W*H);
       for(let i=0,p=t*w+l;i<H;i++,p+=w)a.set(mask.subarray(p,p+W),i*W)
     }
   }
   return box
 }
 function crop(s,x,y,w,h){
   if(!s)return null;
   const l=Math.max(x,s.x),t=Math.max(y,s.y),r=Math.min(x+w,s.x+s.w),b=Math.min(y+h,s.y+s.h);
   if(l>=r||t>=b)return null;
   if(l===s.x&&t===s.y&&r===s.x+s.w&&b===s.y+s.h)return s;
   const dst={x:l,y:t,w:r-l,h:b-t};if(!s.mask)return dst;
   const a=new Uint8Array(dst.w*dst.h);
   for(let j=t;j<b;j++){
     const k=(j-s.y)*s.w+l-s.x;a.set(s.mask.subarray(k,k+dst.w),(j-t)*dst.w)
   }
   return packed(l,t,dst.w,dst.h,a)
 }
 function offset(s,x,y){return crop({...s,x:s.x+x,y:s.y+y},0,0,P.width,P.height)}
 function combine(a,b,how){
   if(how==='replace')return b;
   if(!a)return how==='subtract'?null:b;
   if(!b)return how==='intersect'?null:a;
   if(how==='intersect'&&!a.mask)return crop(b,a.x,a.y,a.w,a.h);
   if(how==='intersect'&&!b.mask)return crop(a,b.x,b.y,b.w,b.h);
   let x=a.x,y=a.y,w=a.w,h=a.h;
   if(how==='add'){
      x=Math.min(x,b.x);y=Math.min(y,b.y);w=Math.max(a.x+a.w,b.x+b.w)-x;h=Math.max(a.y+a.h,b.y+b.h)-y
   }
   const mask=new Uint8Array(w*h);
   for(let j=y,k=0;j<y+h;j++)for(let i=x;i<x+w;i++,k++){
     const first=within(a,i,j),second=within(b,i,j);
     mask[k]=how==='add'?first||second:how==='subtract'?first&&!second:first&&second
   }
   return packed(x,y,w,h,mask)
 }
 function polygon(points,W=P.width,H=P.height){
   if(points.length<3)return null;
   let l=W,t=H,r=0,b=0;
   for(const p of points){l=Math.min(l,p.x);r=Math.max(r,p.x);t=Math.min(t,p.y);b=Math.max(b,p.y)}
   l=Math.max(0,Math.floor(l));t=Math.max(0,Math.floor(t));r=Math.min(W,Math.ceil(r));b=Math.min(H,Math.ceil(b));
   if(l>=r||t>=b)return null;
   const c=canvas(r-l,b-t),g=context(c);
   g.translate(-l,-t);g.beginPath();for(const p of points)g.lineTo(p.x,p.y);
   g.closePath();g.fill('evenodd');
   const data=g.getImageData(0,0,c.width,c.height).data,mask=new Uint8Array((r-l)*(b-t));
   c.width=c.height=1;
   for(let i=0;i<mask.length;i++)mask[i]=data[i*4+3]>=128?1:0;
   return packed(l,t,r-l,b-t,mask)
 }
 // Compare alpha and unassociated RGB to the original seed. Scanline runs
 // bound queue growth even for a very large connected region.
 function wand(c,x,y,tolerance=state.tolerance,connected=state.connected){
   const w=c.width,h=c.height,n=w*h;
   x=Math.floor(x);y=Math.floor(y);
   if(x<0||y<0||x>=w||y>=h)return null;
   const tol=clamp(Math.round(tolerance),0,255);
   if(tol===255)return {x:0,y:0,w,h};
   const src=context(c).getImageData(0,0,w,h).data;
   const seed=(x+y*w)*4,R=src[seed],G=src[seed+1],B=src[seed+2],A=src[seed+3];
   const mask=new Uint8Array(n);
   const fits=i=>{
     const k=i*4,a=src[k+3];
     return Math.abs(a-A)<=tol&&(!a||!A||Math.max(Math.abs(src[k]-R),Math.abs(src[k+1]-G),Math.abs(src[k+2]-B))<=tol)
   };
   if(!connected){for(let i=0;i<n;i++)mask[i]=fits(i)?1:0}
   else{
     const runs=[x+y*w];mask[runs[0]]=2;
     while(runs.length){
       const i=runs.pop();if(mask[i]===1)continue;
       const row=i-i%w;let left=i,right=i;
       while(left>row&&mask[left-1]!==1&&fits(left-1))left--;
       while(right+1<row+w&&mask[right+1]!==1&&fits(right+1))right++;
       mask.fill(1,left,right+1);
       for(let d=-w;d<=w;d+=2*w){
         const end=right+d;if(left+d<0||end>=n)continue;
         let run=false;
         for(let j=left+d;j<=end;j++){
           if(mask[j]===1||!fits(j)){run=false;continue}
           if(!run&&!mask[j]){mask[j]=2;runs.push(j)}run=true
         }
       }
     }
   }
   return packed(0,0,w,h,mask)
 }
 function extract(c,s){
   const piece=canvas(s.w,s.h),g=context(piece);
   g.drawImage(c,-s.x,-s.y);
   if(s.mask){
     const im=g.getImageData(0,0,s.w,s.h),a=new Uint32Array(im.data.buffer);
     for(let i=0;i<a.length;i++)if(!s.mask[i])a[i]=0;
     g.putImageData(im,0,0)
   }
   return piece
 }
 function erase(c,s){
   const g=context(c);
   if(!s.mask){g.clearRect(s.x,s.y,s.w,s.h);return}
   const im=g.getImageData(s.x,s.y,s.w,s.h),a=new Uint32Array(im.data.buffer);
   for(let i=0;i<a.length;i++)if(s.mask[i])a[i]=0;
   g.putImageData(im,s.x,s.y)
 }
 function constrain(g,original,s,b){
   if(!s?.mask||!b)return;
   const x=Math.max(s.x,Math.floor(b.x)),y=Math.max(s.y,Math.floor(b.y));
   const w=Math.min(s.x+s.w,Math.ceil(b.x+b.w))-x,h=Math.min(s.y+s.h,Math.ceil(b.y+b.h))-y;
   if(w<=0||h<=0)return;
   const im=g.getImageData(x,y,w,h),a=new Uint32Array(im.data.buffer);
   const src=new Uint32Array(context(original).getImageData(x,y,w,h).data.buffer);
   for(let j=0,i=0;j<h;j++){
     let k=(j+y-s.y)*s.w+x-s.x;
     for(let m=0;m<w;m++,i++,k++)if(!s.mask[k])a[i]=src[i]
   }
   g.putImageData(im,x,y)
 }
 // Generate only boundary runs. Highly fragmented color selections fall
 // back to a bounded bitmap, avoiding millions of SVG nodes or path edges.
 const outlines=new WeakMap();
 function boundary(s){
   const hit=outlines.get(s.mask);if(hit)return hit;
   const {mask:a,w,h}=s;let path=new Path2D(),n=0;
   for(let y=0;y<=h&&n<=60000;y++){
     let run=-1;
     for(let x=0;x<=w;x++){
       const on=x<w&&((y>0?a[(y-1)*w+x]:0)!==(y<h?a[y*w+x]:0));
       if(on&&run<0)run=x;
       if(!on&&run>=0){path.moveTo(run,y);path.lineTo(x,y);n++;run=-1}
     }
   }
   for(let x=0;x<=w&&n<=60000;x++){
     let run=-1;
     for(let y=0;y<=h;y++){
       const on=y<h&&((x>0?a[y*w+x-1]:0)!==(x<w?a[y*w+x]:0));
       if(on&&run<0)run=y;
       if(!on&&run>=0){path.moveTo(x,run);path.lineTo(x,y);n++;run=-1}
     }
   }
   if(n>60000){
     const img=canvas(w,h),g=context(img);
     for(let y=0;y<h;y+=128){
       const rows=Math.min(128,h-y),data=g.createImageData(w,rows),pixels=new Uint32Array(data.data.buffer);
       for(let i=0;i<pixels.length;i++)if(a[y*w+i])pixels[i]=0x78fe6442;
       g.putImageData(data,0,y)
     }
     path=img
   }
   outlines.set(s.mask,path);return path
 }
 function trace(g,path){
   const z=1/zoom;g.lineWidth=2.25*z;g.strokeStyle='#ffffffe8';g.stroke(path);
   g.lineWidth=1.1*z;g.setLineDash([4*z,4*z]);g.strokeStyle='#1e183a';g.stroke(path);g.setLineDash([])
 }
 function draw(){
   const rect=$('selection'),ol=$('selectionArt'),lasso=gesture?.type==='lasso'?gesture.points:null;
   const hide=typeof Workshop!=='undefined'&&Workshop.editing('transform');
   rect.style.display='none';ol.hidden=true;
   if(hide)return;
   if(sel&&!sel.mask)Object.assign(rect.style,{display:'block',left:sel.x*zoom+'px',top:sel.y*zoom+'px',width:sel.w*zoom+'px',height:sel.h*zoom+'px'});
   if(!sel?.mask&&!lasso)return;
   const dpr=Math.min(2,window.devicePixelRatio||1);
   const W=Math.ceil(stage.clientWidth*dpr),H=Math.ceil(stage.clientHeight*dpr);
   if(ol.width!==W||ol.height!==H){ol.width=W;ol.height=H}
   ol.hidden=false;
   const g=ol.getContext('2d');g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,W,H);g.scale(dpr,dpr);g.translate(offsetX,offsetY);g.scale(zoom,zoom);
   if(sel?.mask){
     g.save();g.translate(sel.x,sel.y);const path=boundary(sel);
     if(path instanceof Path2D)trace(g,path);else{g.imageSmoothingEnabled=false;g.drawImage(path,0,0)}
     g.restore()
   }
   if(lasso?.length){
     const path=new Path2D();
     for(const p of lasso)path.lineTo(p.x,p.y);
     path.closePath();g.fillStyle='rgba(102,82,237,.15)';g.fill(path,'evenodd');trace(g,path)
   }
 }
 function invert(){
   if(!sel)return selectRect(full());
   selectRect(combine(full(),sel,'subtract'))
 }
 // Defer continuous slider updates, keeping the original seed and the
 // selection that existed before the last click. No document history entry.
 let last=null,repeat=0;
 function forget(){clearTimeout(repeat);last=null}
 function refine(now=false){
   clearTimeout(repeat);
   if(!last)return;
   function update(){
     const job=last;
     if(!job||tool!=='wand'||job.rev!==revision||job.node!==A()||job.mask!==LayerStack.isMask()||gesture||busy||Workshop.current||job.made!==sel){forget();return}
     flushPaint();
     const fresh=wand(state.visible?surface:LayerStack.raw(),job.x,job.y);
     sel=job.made=combine(job.prev,fresh,job.how);
     draw();
     if($('deselect'))$('deselect').hidden=!sel
   }
   if(now)update();else repeat=setTimeout(update,60)
 }
 function adjust(grow){
   if(!sel)return;
   const x=Math.max(0,sel.x-1),y=Math.max(0,sel.y-1),w=Math.min(P.width,sel.x+sel.w+1)-x,h=Math.min(P.height,sel.y+sel.h+1)-y;
   const data=new Uint8Array(w*h);
   for(let j=0;j<h;j++)for(let i=0;i<w;i++){
     const a=i+x,b=j+y;
     let match=!grow;
     search:for(let row=b-1;row<=b+1;row++)for(let col=a-1;col<=a+1;col++){
       if(within(sel,col,row)===grow){match=grow;break search}
     }
     data[j*w+i]=match?1:0
   }
   const result=packed(x,y,w,h,data);
   if(!result){toast('The selection is too small to shrink further.');return}
   selectRect(result)
 }
 function start(g,a,e){
   const how=e.shiftKey&&(e.altKey||e.ctrlKey)?'intersect':e.shiftKey?'add':e.altKey||e.ctrlKey?'subtract':state.mode;
   if(g.type==='wand'){
     flushPaint();const hit=wand(state.visible?surface:LayerStack.raw(),a.x,a.y);
     if(hit){
       const prev=sel;selectRect(combine(prev,hit,how));
       last={x:a.x,y:a.y,prev,how,made:sel,rev:revision,node:A(),mask:LayerStack.isMask()}
     }
     return
   }
   g.how=how;g.points=[a];gesture=g;if(how==='replace')sel=null;draw()
 }
 function extend(g,p){
   const last=g.points.at(-1);if(Math.hypot(last.x-p.x,last.y-p.y)*zoom>=.7)g.points.push(p)
 }
 function finish(g,p,cancel){
   if(cancel)return selectRect(g.sel);
   if(p&&g.type==='lasso')extend(g,p);
   const fresh=g.type==='lasso'?polygon(g.points):p?rangeRect(g.start,p):sel;
   selectRect(combine(g.sel,fresh,g.how))
 }
 function items(){return [
   ['Select all',()=>selectRect(full()),'Ctrl A','select'],['Deselect',()=>selectRect(null),'Ctrl D','x',!sel],
   ['Invert selection',invert,'Ctrl ⇧ I','invertSel',!sel],
   ['Grow selection',()=>adjust(true),'+1 px','expand',!sel],['Shrink selection',()=>adjust(false),'−1 px','pinch',!sel],null,
   ['Free transform',()=>Workshop.start('transform'),'Ctrl T','transform',!sel],
   ['Filters',()=>Workshop.start('filters'),'F','filters',!sel],
   ['Copy to new layer',()=>{copyPixels();pastePixels()},'','duplicate',!sel],
   ['Clear selected pixels',clearPixels,'Del','eraser',!sel||A().locked||LayerStack.alphaLocked()]
 ]}
 function controls(p){
   const row=node('div','segments');row.setAttribute('aria-label','Selection mode');
   for(const [id,name] of Object.entries(names)){
     const b=btn('sel'+id,name+' selection',()=>{state.mode=id;options()},'sel-'+id,'','',17);
     b.setAttribute('aria-pressed',id===state.mode);row.append(b)
   }
   p.append(row,divider());
   if(tool==='wand'){
     p.append(slider('Tolerance','wandTolerance',state.tolerance,0,255,'',n=>{state.tolerance=n;refine()},()=>refine(true)),toggleLabel('Connected',state.connected,v=>{state.connected=v;refine(true)}),toggleLabel('All layers',state.visible,v=>{state.visible=v;refine(true)}))
   }else p.append(node('span','optHint',sel?sel.w+' × '+sel.h+' px':tool==='lasso'?'Draw around an area':'Drag to select an area'));
   const more=btn('chevron','Selection actions',b=>menu(b,items()),'selectActions','Selection','outline',14);
   p.append(divider(),more);
   const clear=btn('x','Deselect',()=>selectRect(null),'deselect');clear.hidden=!sel;p.append(clear)
 }
 return {active,state,within,forget,adjust,packed,crop,offset,combine,polygon,wand,erase,extract,constrain,draw,invert,start,extend,finish,items,controls}
})();
