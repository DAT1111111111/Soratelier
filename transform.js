/* Free transform. Four destination corners are the source of truth.
   Ordinary affine moves use the canvas renderer. Distorted quads use one
   inverse homography for both selected pixels and the selection mask. */
const FreeTransform=(()=>{
 const dist=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y);
 const mid=(a,b)=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
 const center=q=>mid(mid(q[0],q[2]),mid(q[1],q[3]));
 const angle=q=>Math.atan2(q[1].y-q[0].y,q[1].x-q[0].x);
 const turn=(p,o,a)=>({x:o.x+(p.x-o.x)*Math.cos(a)-(p.y-o.y)*Math.sin(a),y:o.y+(p.y-o.y)*Math.cos(a)+(p.x-o.x)*Math.sin(a)});
 const spin=(q,a)=>{const o=center(q);return q.map(p=>turn(p,o,a))};
 const shift=(q,x,y)=>q.map(p=>({x:p.x+x,y:p.y+y}));
 const corners=({x,y,w,h})=>[{x,y},{x:x+w,y},{x:x+w,y:y+h},{x,y:y+h}];
 const affine=q=>Math.abs(q[0].x+q[2].x-q[1].x-q[3].x)<1e-6&&Math.abs(q[0].y+q[2].y-q[1].y-q[3].y)<1e-6;
 function valid(q){
   let side=0;
   for(let i=0;i<4;i++){
     const a=q[i],b=q[(i+1)%4],c=q[(i+2)%4],v=(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
     if(!Number.isFinite(v)||Math.abs(v)<.05||side*v<0||Math.abs(a.x)>262144||Math.abs(a.y)>262144)return false;
     side=v
   }
   return true
 }
 function resize(q,origin,sx,sy){
   // Coordinates in the two local edge directions. The opposite handle stays fixed.
   const ux=q[1].x-q[0].x,uy=q[1].y-q[0].y,vx=q[3].x-q[0].x,vy=q[3].y-q[0].y,det=ux*vy-uy*vx;
   return q.map(p=>{
     const x=p.x-origin.x,y=p.y-origin.y,u=(x*vy-y*vx)*sx/det,v=(ux*y-uy*x)*sy/det;
     return {x:origin.x+u*ux+v*vx,y:origin.y+u*uy+v*vy}
   })
 }
 function box(q,extra=0){
   const l=clamp(Math.floor(Math.min(...q.map(p=>p.x)))-extra,0,P.width),t=clamp(Math.floor(Math.min(...q.map(p=>p.y)))-extra,0,P.height);
   const r=clamp(Math.ceil(Math.max(...q.map(p=>p.x)))+extra,0,P.width),b=clamp(Math.ceil(Math.max(...q.map(p=>p.y)))+extra,0,P.height);
   return {x:l,y:t,w:r-l,h:b-t}
 }
 function inverse([p,q,r,s]){
   const X=p.x-q.x+r.x-s.x,Y=p.y-q.y+r.y-s.y;
   const u=q.x-r.x,v=s.x-r.x,m=q.y-r.y,n=s.y-r.y,det=u*n-v*m;
   const g=(X*n-v*Y)/det,h=(u*Y-X*m)/det;
   const a=q.x-p.x+g*q.x,b=s.x-p.x+h*s.x,c=p.x;
   const d=q.y-p.y+g*q.y,e=s.y-p.y+h*s.y,f=p.y;
   return [e-f*h,c*h-b,b*f-c*e,f*g-d,a-c*g,c*d-a*f,d*h-e*g,b*g-a*h,a*e-b*d]
 }
 function project(ctx,src,q,nearest,live=false,cache=null){
   const w=src.width,h=src.height;
   if(affine(q)){
     const [a,b,,d]=q;ctx.save();ctx.imageSmoothingEnabled=!nearest;
     ctx.imageSmoothingQuality=live?'low':'high';
     ctx.setTransform((b.x-a.x)/w,(b.y-a.y)/w,(d.x-a.x)/h,(d.y-a.y)/h,a.x,a.y);
     ctx.drawImage(src,0,0);ctx.restore();return
   }
   const {x,y,w:W,h:H}=box(q);if(W<1||H<1)return;
   const [a,b,c,d,e,f,g,h0,i]=inverse(q);
   const input=cache?.data||context(src).getImageData(0,0,w,h).data;
   if(cache)cache.data=input;
   const step=live?Math.max(1,Math.ceil(Math.sqrt(W*H/440000))):1;
   const width=Math.ceil(W/step),height=Math.ceil(H/step);
   const tmp=canvas(width,height),t=context(tmp),im=t.createImageData(width,height),out=im.data;
   const xstep=W/width,ystep=H/height;
   for(let j=0,k=0;j<height;j++){
     const Y=y+(j+.5)*ystep;
     for(let m=0;m<width;m++,k+=4){
       const X=x+(m+.5)*xstep,den=g*X+h0*Y+i;
       if(Math.abs(den)<1e-12)continue;
       const u=(a*X+b*Y+c)/den,v=(d*X+e*Y+f)/den;
       if(u<0||u>=1||v<0||v>=1)continue;
       if(nearest){
         const p=((v*h|0)*w+(u*w|0))*4;
         out[k]=input[p];out[k+1]=input[p+1];out[k+2]=input[p+2];out[k+3]=input[p+3];continue
       }
       const U=clamp(u*w-.5,0,w-1),V=clamp(v*h-.5,0,h-1);
       const ix=U|0,iy=V|0,tx=U-ix,ty=V-iy;
       const p=(iy*w+ix)*4,r=p+(ix+1<w?4:0),dy=iy+1<h?w*4:0;
       const w0=(1-tx)*(1-ty)*input[p+3],w1=tx*(1-ty)*input[r+3],w2=(1-tx)*ty*input[p+dy+3],w3=tx*ty*input[r+dy+3];
       const alpha=w0+w1+w2+w3;
       if(alpha>0){
         for(let z=0;z<3;z++)out[k+z]=(input[p+z]*w0+input[r+z]*w1+input[p+dy+z]*w2+input[r+dy+z]*w3)/alpha;
         out[k+3]=alpha
       }
     }
   }
   t.putImageData(im,0,0);ctx.save();ctx.imageSmoothingEnabled=!nearest;ctx.drawImage(tmp,x,y,W,H);ctx.restore();tmp.width=tmp.height=1
 }
 function transformedMask(s,q){
   if(!s)return null;
   const {x,y,w,h}=box(q);if(w<1||h<1)return null;
   if(!s.mask&&affine(q)&&Math.abs(q[0].y-q[1].y)<1e-5&&Math.abs(q[0].x-q[3].x)<1e-5&&q.every(p=>Number.isInteger(p.x)&&Number.isInteger(p.y)))return {x,y,w,h};
   const [a,b,c,d,e,f,g,h0,i]=inverse(q),mask=new Uint8Array(w*h);
   for(let j=y+.5,k=0;j<y+h;j++)for(let l=x+.5;l<x+w;l++,k++){
     const den=g*l+h0*j+i,u=(a*l+b*j+c)/den,v=(d*l+e*j+f)/den;
     if(u>=0&&v>=0&&u<1&&v<1)mask[k]=s.mask?s.mask[(v*s.h|0)*s.w+(u*s.w|0)]:1
   }
   return Marquee.packed(x,y,w,h,mask)
 }
 function create(s,ui){
   const region=s.target,all=!region.mask&&region.w===P.width&&region.h===P.height;
   const src=all?s.source:Marquee.extract(s.source,region),out=context(s.preview),cache={};
   // Only irregular selections need a second cutout. Everything outside
   // the original frame can be restored directly from the source layer.
   const under=region.mask?canvas(region.w,region.h):null;
   if(under){
     context(under).drawImage(s.source,-region.x,-region.y);
     Marquee.erase(under,{...region,x:0,y:0})
   }
   const orig=corners(s.target),svg=$('poseGuides'),inputs={};
   let q=orig,ratio=true,distort=false,nearest=false,tick=0,previous=box(orig,3);
   const same=()=>orig.every((p,i)=>dist(q[i],p)<.000001);
   function paint(live=false){
     if(tick)cancelAnimationFrame(tick);tick=0;
     const identity=same(),next=box(q,3),areas=[];
     addArea(areas,previous);addArea(areas,next);previous=next;
     for(const {x,y,w,h} of areas){
       out.clearRect(x,y,w,h);
       if(!identity&&!s.original)continue;
       out.drawImage(s.source,x,y,w,h,x,y,w,h);
       if(identity)continue;
       const l=Math.max(region.x,x),t=Math.max(region.y,y);
       const W=Math.min(x+w,region.x+region.w)-l,H=Math.min(y+h,region.y+region.h)-t;
       if(W<=0||H<=0)continue;
       out.clearRect(l,t,W,H);
       if(under)out.drawImage(under,l-region.x,t-region.y,W,H,l,t,W,H)
     }
     if(!identity)project(out,src,q,nearest,live,cache);
     if(!s.showOriginal)render(areas)
   }
   function set(points,live=false){
     if(!valid(points))return;
     q=points;sync();place();
     if(live){if(!tick)tick=requestAnimationFrame(()=>paint(true))}
     else paint()
   }
   function nudge(k,step){set(shift(q,k==='arrowleft'?-step:k==='arrowright'?step:0,k==='arrowup'?-step:k==='arrowdown'?step:0))}
   function place(){
     if(s.showOriginal){svg.setAttribute('hidden','');return}
     svg.removeAttribute('hidden');
     const pts=q.map(p=>({x:offsetX+p.x*zoom,y:offsetY+p.y*zoom}));
     const middle=mid(pts[0],pts[1]),o=center(pts);
     let dx=middle.x-o.x,dy=middle.y-o.y,len=Math.max(.001,Math.hypot(dx,dy));
     let handle={x:middle.x+dx/len*32,y:middle.y+dy/len*32};
     if(handle.y<12||handle.x<12||handle.x>stage.clientWidth-12||handle.y>stage.clientHeight-12)handle={x:middle.x-dx/len*32,y:middle.y-dy/len*32};
     const xy=p=>p.x+','+p.y;
     const points=pts.map(xy).join(' ');
     let content='<polygon class="poseFill" points="'+points+'" data-grip="move"/>';
     for(let j=0;j<2;j++){
       const u=j?3:1,v=j?1:3,w=2;
       for(const t of [1/3,2/3]){
         const interp=(a,b)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
         content+='<line class="poseLine" x1="'+interp(pts[0],pts[u]).x+'" y1="'+interp(pts[0],pts[u]).y+'" x2="'+interp(pts[v],pts[w]).x+'" y2="'+interp(pts[v],pts[w]).y+'"/>'
       }
     }
     content+='<polygon class="poseBorder" points="'+points+'"/><polyline class="poseBorder" points="'+xy(middle)+' '+xy(handle)+'"/>';
     const shortest=Math.min(...pts.map((p,i)=>dist(p,pts[(i+1)%4])));
     function dot(p,key,r,cursor,cls=''){
       const hit=key.startsWith('corner')?clamp(shortest*.32,4,11):11;
       r=Math.min(r,hit*.78);
       return '<g data-grip="'+key+'" style="cursor:'+cursor+'"><circle cx="'+p.x+'" cy="'+p.y+'" r="'+hit+'" class="poseHit"/><circle class="poseDot '+cls+'" cx="'+p.x+'" cy="'+p.y+'" r="'+r+'"/></g>'
     }
     const cursor=['nwse-resize','nesw-resize','nwse-resize','nesw-resize'];
     for(let j=0;j<4;j++){
       const a=pts[j],b=pts[(j+1)%4];if(dist(a,b)>42)content+=dot(mid(a,b),'edge'+j,3.6,distort?'move':j%2?'ew-resize':'ns-resize')
     }
     pts.forEach((p,j)=>content+=dot(p,'corner'+j,5.5,distort?'crosshair':cursor[j]));
     content+=dot(handle,'rotate',6.5,'grab','turn');
     svg.innerHTML=content
   }
   function sync(){
     const o=center(q),vals={X:o.x,Y:o.y,Width:dist(q[0],q[1]),Height:dist(q[0],q[3]),Angle:angle(q)*180/Math.PI};
     for(const [k,v] of Object.entries(vals))if(inputs[k])inputs[k].value=Number(v.toFixed(2));
     $('uniformScale').setAttribute('aria-pressed',ratio);
     $('affineMode').setAttribute('aria-pressed',!distort);$('distortMode').setAttribute('aria-pressed',distort);
     $('poseHint').textContent=distort?'Drag a corner independently or move an edge.':'Drag inside to move. Use the round handle to rotate. Hold Ctrl to distort.';
     $('interpolation').value=nearest?'pixel':'smooth'
   }
   function field(label,name,units){
     const item=node('label','poseField'),input=node('input');
     item.append(node('span','',label));input.type='number';input.id='pose'+name;input.step='any';
     input.setAttribute('aria-label',label);inputs[name]=input;
     const slot=node('div','poseInput');slot.append(input,node('span','',units));item.append(slot);
     input.onchange=()=>{
       const v=input.valueAsNumber,o=center(q);
       if(!Number.isFinite(v)){sync();return}
       if(name==='Angle')set(spin(q,v*Math.PI/180-angle(q)));
       else if(name==='X'||name==='Y')set(shift(q,name==='X'?v-o.x:0,name==='Y'?v-o.y:0));
       else{
         const horiz=name==='Width',k=clamp(v,1,65536)/dist(q[0],q[horiz?1:3]);
         set(resize(q,o,horiz||ratio?k:1,!horiz||ratio?k:1))
       }
       sync()
     };
     return item
   }
   const modes=node('div','segments poseModes');
   modes.append(btn('transform','Scale and rotate',()=>{distort=false;sync();place()},'affineMode','Transform'),btn('distort','Adjust corners independently',()=>{distort=true;sync();place()},'distortMode','Distort'));
   const hint=node('p','toolNote');hint.id='poseHint';ui.append(modes,hint,Workshop.heading('Position'));
   const grid=node('div','poseFields');grid.append(field('Center X','X','px'),field('Center Y','Y','px'));ui.append(grid);
   const size=Workshop.heading('Size'),link=btn('link','Keep aspect ratio',()=>{ratio=!ratio;sync()},'uniformScale','Link','',14);
   size.append(link);ui.append(size);
   const dims=node('div','poseFields');dims.append(field('Width','Width','px'),field('Height','Height','px'));ui.append(dims);
   const rot=node('div','poseFields');rot.append(field('Rotation','Angle','°'));const turners=node('div','poseButtons');
   turners.append(btn('rotate','Rotate 90° left',()=>set(spin(q,-Math.PI/2)),'turnLeft'),btn('rotate','Rotate 90° right',()=>set(spin(q,Math.PI/2)),'turnRight'));
   rot.append(turners);ui.append(rot);
   const flips=node('div','poseFlips');
   flips.append(btn('flip','Flip horizontal',()=>set([q[1],q[0],q[3],q[2]]),'flipH','Horizontal','outline',15),btn('flip','Flip vertical',()=>set([q[3],q[2],q[1],q[0]]),'flipV','Vertical','outline',15));
   const interpolation=node('select');interpolation.id='interpolation';interpolation.setAttribute('aria-label','Interpolation');
   interpolation.add(new Option('Smooth','smooth'));interpolation.add(new Option('Nearest pixel','pixel'));interpolation.onchange=()=>{nearest=interpolation.value==='pixel';paint()};
   ui.append(flips,Workshop.heading('Interpolation'),interpolation);
   function begin(grip,e,a){
     const i=Number(grip.slice(-1))||0;
     return {grip,i,a,q,free:distort||e.ctrlKey||e.metaKey,base:angle(q)}
   }
   function drag(g,p,e){
     const {grip,i,q:start,a}=g,dx=p.x-a.x,dy=p.y-a.y,o=center(start);
     let next;
     if(grip==='move')next=shift(start,Math.round(dx),Math.round(dy));
     else if(grip==='rotate'){
       let r=Math.atan2(p.y-o.y,p.x-o.x)-Math.atan2(a.y-o.y,a.x-o.x);
       if(e.shiftKey)r=Math.round((r+g.base)*12/Math.PI)*Math.PI/12-g.base;
       next=spin(start,r)
     }else{
       const edge=grip.startsWith('edge');
       if(g.free) next=start.map((pt,j)=>j===i||(edge&&j===(i+1)%4)?{x:pt.x+dx,y:pt.y+dy}:pt);
       else{
         const from=edge?mid(start[i],start[(i+1)%4]):start[i];
         const anchor=e.altKey?o:edge?mid(start[(i+2)%4],start[(i+3)%4]):start[(i+2)%4];
         const u={x:start[1].x-start[0].x,y:start[1].y-start[0].y},v={x:start[3].x-start[0].x,y:start[3].y-start[0].y};
         const ax=from.x-anchor.x,ay=from.y-anchor.y;
         let sx=1,sy=1;
         if(!edge&&ratio!==!!e.shiftKey){
           sx=sy=1+(dx*ax+dy*ay)/Math.max(.001,ax*ax+ay*ay)
         }else{
           if(!edge||i%2===1)sx=1+(dx*v.y-dy*v.x)/(ax*v.y-ay*v.x);
           if(!edge||i%2===0)sy=1+(u.x*dy-u.y*dx)/(u.x*ay-u.y*ax)
         }
         next=resize(start,anchor,Math.max(.001,sx),Math.max(.001,sy))
       }
     }
     set(next,true)
   }
   sync();place();stage.style.cursor='default';
   return {place,begin,drag,nudge,end(g,bad){if(bad)set(g.q);else paint()},
     reset(){nearest=distort=false;ratio=true;set(orig)},
     finish(){if(same())return {same:true};paint();return {selection:transformedMask(s.original,q),bounds:box([...orig,...q],3)}},
     dispose(){
       cancelAnimationFrame(tick);
       if(src!==s.source)src.width=src.height=1;
       if(under)under.width=under.height=1;
       cache.data=null
     }
   }
 }
 return {create,project,box,corners,valid,transformedMask,inverse}
})();
