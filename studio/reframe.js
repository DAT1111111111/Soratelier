/* Pixel-aligned canvas framing. The rectangle lives in the original page
   coordinate space, including negative origins for an extended margin. */
const Reframe=(()=>{
 const {row,group,button,segmented,drag}=StudioUI;
 const whole=()=>({x:0,y:0,w:P.width,h:P.height});
 const copyRect=r=>({x:r.x,y:r.y,w:r.w,h:r.h});
 function validate(r){
   if(!canFit(r.w,r.h,LayerStack.planes(P)))throw Error('Use whole pixels from 1 to 8192, up to 16.7 MP per layer and 100 MP total.');
   if(!Number.isInteger(r.x)||!Number.isInteger(r.y)||r.x>=P.width||r.y>=P.height||r.x+r.w<=0||r.y+r.h<=0)throw Error('Keep part of the original canvas inside the frame.')
 }
 function trim(){
   const c=compositeProject({...P,background:null}),g=context(c);
   let l=c.width,t=c.height,r=-1,b=-1;
   for(let y=0;y<c.height;y+=128){
     const h=Math.min(128,c.height-y),p=g.getImageData(0,y,c.width,h).data;
     for(let j=0;j<h;j++){
       const k=j*c.width*4+3;let left=0,right=c.width-1;
       while(left<c.width&&!p[k+4*left])left++;if(left===c.width)continue;
       while(right>left&&!p[k+right*4])right--;
       l=Math.min(l,left);r=Math.max(r,right);b=y+j;t=Math.min(t,y+j)
     }
   }
   c.width=1;return r>=0?{x:l,y:t,w:r-l+1,h:b-t+1}:null
 }
 function apply(r,background=P.background){
   validate(r);
   const {x,y,w,h}=r;
   if(!x&&!y&&w===P.width&&h===P.height&&P.background===background)return;
   const old=P,n=LayerStack.planes(old),m=Geometry.translate(-x,-y);
   function plane(c,mask=false){
     const d=canvas(w,h),g=context(d);
     if(mask){g.fillStyle='#fff';g.fillRect(0,0,w,h)}
     g.drawImage(c,-x,-y);return d
   }
   const result=old.layers.map(l=>{
     const v={...l};
     if(l.drawing){
       v.drawing=ArtData.validate(ArtData.apply(l.drawing,m));v.canvas=ArtData.render(v.drawing,w,h)
     }else if(l.canvas)v.canvas=plane(l.canvas);
     if(l.mask)v.mask=plane(l.mask,true);
     return v
   });
   const next={...old,layers:result,background,width:w,height:h};
   const ruler=Rulers.normal(old.ruler);
   next.ruler=Rulers.normal({...ruler,cx:(ruler.cx*old.width-x)/w,cy:(ruler.cy*old.height-y)/h});
   if(old.perspective)next.perspective=Perspective.normalize({...old.perspective,points:old.perspective.points.map(p=>({
     x:clamp((p.x*old.width-x)/w,-12,12),y:clamp((p.y*old.height-y)/h,-12,12)
   }))});
   let stored=snapshot();
   const cost=(old.width*old.height+w*h)*4*n;
   const reset=()=>{sel=null;Marquee.forget();LayerFX.clear();stopPlacing();ArtTools.state.chain=-1};
   P=next;reset();Frames.sync();
   pushEdit({cost,swap(){const tmp=snapshot();P=stored;P.film=tmp.film;stored=tmp;reset()}});
   updateUI();options();fit();recordAction('resize')
 }
 function open(){
   if(busy||gesture||!P)return;
   Frames.stop();flushPaint();closePop();
   const source=P;
   let r=whole(),anchor=[.5,.5],ratio=0,bg=P.background,pose=null,grab=null;
   const stage=node('div','studioPreview'),image=node('div','frameImage'),controls=node('div','studioSettings'),root=node('div','studioSplit cropStudio');
   const title=node('b','studioLayerName'),preview=canvas(480,320);
   preview.id='cropPreview';image.append(preview);
   const z=Math.min(1,1200/Math.max(P.width,P.height)),small=canvas(Math.max(1,Math.round(P.width*z)),Math.max(1,Math.round(P.height*z)));
   const artwork=P.background?compositeProject({...P,background:null}):surface;
   context(small).drawImage(artwork,0,0,small.width,small.height);
   if(artwork!==surface)artwork.width=1;
   const trimButton=button('Trim visible',()=>{
     const a=trim();if(!a){$('error').textContent='The visible artwork is empty.';return}replace(a)
   },'cropTrim');
   const selected=button('Selection',()=>{if(sel)replace(copyRect(sel))},'cropSelection');selected.disabled=!sel;
   const restore=button('Reset',()=>{bg=P.background;paper.set(bg?'white':'clear');choose(1,1,false);replace(whole())},'cropReset','reset');
   stage.append(title,image,row(trimButton,selected,restore));
   const form=node('div','frameFields'),inputs={};
   for(const [k,name] of [['w','Width'],['h','Height'],['x','Left'],['y','Top']]){
     const label=node('label','frameValue',name),field=node('input');label.append(field);
     field.type='number';field.id='crop'+k.toUpperCase();field.setAttribute('aria-label',name+' in pixels');
     field.min=k==='w'||k==='h'?1:-8191;field.max=8192;field.step=1;
     field.oninput=()=>{
       if(!field.value||!Number.isInteger(+field.value)){field.setAttribute('aria-invalid','true');return}
       field.removeAttribute('aria-invalid');const value=+field.value;
       if(k==='w'||k==='h'){
         if(value<=0)return;
         size(k==='w'?value:ratio?Math.max(1,Math.round(value*ratio)):r.w,k==='h'?value:ratio?Math.max(1,Math.round(value/ratio)):r.h)
       }else r[k]=value;
       sync(k)
     };
     inputs[k]=field;form.append(label)
   }
   function size(w,h){
     r={x:r.x+Math.round((r.w-w)*anchor[0]),y:r.y+Math.round((r.h-h)*anchor[1]),w,h}
   }
   function replace(a){r=a;ratio=0;ratios.set('free');sync()}
   const ratios=segmented([['free','Free'],['1:1','1:1'],['4:5','4:5'],['3:2','3:2'],['16:9','16:9'],['9:16','9:16']],v=>{
     if(v==='free'){ratio=0;return}
     const [u,b]=v.split(':').map(Number);ratio=u/b;
     const f=Math.max(1,Math.floor(Math.min(r.w/u,r.h/b)));
     size(u*f,b*f);sync()
   });
   const anchors=node('div','frameAnchors');
   function choose(x,y,snap=true){
     anchor=[x/2,y/2];
     for(const [i,b] of [...anchors.children].entries())b.setAttribute('aria-pressed',String(i===x+y*3));
     if(snap){r.x=Math.round((P.width-r.w)*anchor[0]);r.y=Math.round((P.height-r.h)*anchor[1]);sync()}
   }
   for(let j=0;j<3;j++)for(let i=0;i<3;i++){
     const label=['Top','Middle','Bottom'][j]+' '+['left','center','right'][i];
     anchors.append(btn('',label,()=>choose(i,j),'','','framePoint'))
   }
   choose(1,1,false);
   const pad=node('input');pad.type='number';pad.min=0;pad.max=4095;pad.value=32;pad.id='cropPad';pad.setAttribute('aria-label','Border width in pixels');
   const extend=button('Add border',()=>{
     const p=+pad.value;if(!Number.isInteger(p)||p<1||p>4095){$('error').textContent='Choose a border from 1 to 4095 px.';return}
     replace({x:r.x-p,y:r.y-p,w:r.w+2*p,h:r.h+2*p})
   },'cropExtend','plus');
   const paper=segmented([['white','White'],['clear','Transparent']],bg?'white':'clear',v=>{bg=v==='white'?'#ffffff':null;paint()});
   const offset=group('Anchor',anchors),border=group('Border · px',row(pad,extend),paper);
   controls.append(group('Aspect ratio',ratios),form,row(offset,border),
     node('small','studioNote','Drag the frame to move it or resize from an edge. Cropping affects all layers and frames. Pixels outside are removed. Text and vector objects stay editable.'));
   root.append(stage,controls);
   function sync(skip=''){
     for(const [k,el] of Object.entries(inputs))if(k!==skip){el.value=r[k];el.removeAttribute('aria-invalid')}
     title.textContent=r.w+' × '+r.h+' px';
     $('error').textContent='';
     try{validate(r)}catch(e){$('error').textContent=e.message}
     paint()
   }
   function paint(){
     if(!root.isConnected)return;
     const W=Math.max(1,image.clientWidth),H=Math.max(1,image.clientHeight),q=Math.min(devicePixelRatio||1,2);
     const w=Math.round(W*q),h=Math.round(H*q);
     if(preview.width!==w||preview.height!==h){preview.width=w;preview.height=h}
     const g=context(preview);g.setTransform(q,0,0,q,0,0);g.clearRect(0,0,W,H);
     if(!grab){
       const left=Math.min(0,r.x),top=Math.min(0,r.y),right=Math.max(P.width,r.x+r.w),bottom=Math.max(P.height,r.y+r.h);
       const scale=Math.max(.0001,Math.min((W-36)/(right-left),(H-36)/(bottom-top)));
       pose={scale,ox:(W-(right+left)*scale)/2,oy:(H-(bottom+top)*scale)/2}
     }
     const {scale:s,ox,oy}=pose,x=ox+r.x*s,y=oy+r.y*s,rw=r.w*s,rh=r.h*s;
     g.fillStyle='#e6e7f0';g.fillRect(0,0,W,H);
     g.save();g.beginPath();g.rect(x,y,rw,rh);g.rect(ox,oy,P.width*s,P.height*s);g.clip();
     g.fillStyle='#fff';g.fillRect(0,0,W,H);
     if(!bg){g.fillStyle='#e2e4ee';for(let yy=0;yy<H;yy+=8)for(let xx=(yy%16?0:8);xx<W;xx+=16)g.fillRect(xx,yy,8,8)}
     g.drawImage(small,ox,oy,P.width*s,P.height*s);g.restore();
     g.fillStyle='#1f254568';g.beginPath();g.rect(0,0,W,H);g.rect(x,y,rw,rh);g.fill('evenodd');
     g.lineWidth=1;g.strokeStyle='#ffffff99';g.beginPath();
     for(const f of [1/3,2/3]){
       g.moveTo(x+rw*f,y);g.lineTo(x+rw*f,y+rh);g.moveTo(x,y+rh*f);g.lineTo(x+rw,y+rh*f)
     }
     g.stroke();g.lineWidth=3;g.strokeStyle='#31286e99';g.strokeRect(x,y,rw,rh);g.strokeStyle='#fff';g.lineWidth=1.5;g.strokeRect(x,y,rw,rh);
     for(const i of [0,.5,1])for(const j of [0,.5,1])if(i!==.5||j!==.5){
       g.beginPath();g.arc(x+rw*i,y+rh*j,4.5,0,2*Math.PI);g.fillStyle='#564bda';g.fill();g.stroke()
     }
   }
   function at(e){
     const b=preview.getBoundingClientRect();return [(e.clientX-b.left-pose.ox)/pose.scale,(e.clientY-b.top-pose.oy)/pose.scale]
   }
   function edge(v,n){
     const near=15/pose.scale;
     return Math.abs(v)<near&&v<n/2?-1:Math.abs(v-n)<near?1:0
   }
   drag(preview,e=>{
     const [x,y]=at(e),a=edge(x-r.x,r.w),b=edge(y-r.y,r.h);
     grab={x,y,a,b,base:{...r}}
   },e=>{
     const [x,y]=at(e),{a,b,base:t}=grab;
     const dx=Math.round(x-grab.x),dy=Math.round(y-grab.y);
     if(!a&&!b){r={...t,x:clamp(t.x+dx,1-t.w,P.width-1),y:clamp(t.y+dy,1-t.h,P.height-1)}}
     else{
       let w=clamp(t.w+a*dx,1,8192),h=clamp(t.h+b*dy,1,8192);
       if(ratio){
         if(a&&(!b||Math.abs(dx)>Math.abs(dy)*ratio))h=Math.max(1,Math.round(w/ratio));
         else w=Math.max(1,Math.round(h*ratio))
       }
       r={x:t.x+Math.round((t.w-w)*(1-a)/2),y:t.y+Math.round((t.h-h)*(1-b)/2),w,h}
     }
     sync()
   },()=>{grab=null;paint()});
   modal('Crop & extend',root,'Apply',()=>{
     if(P!==source)throw Error('Open the canvas again.');
     if(Object.values(inputs).some(el=>!el.value||!el.validity.valid))throw Error('Check the frame dimensions and position.');
     apply(r,bg)
   });
   const ro=new ResizeObserver(paint);ro.observe(image);
   StudioUI.onDismiss(root,()=>{ro.disconnect();small.width=preview.width=1});sync()
 }
 return {open,trim,apply}
})();
