/* Geometry stays in layer-local units. Only the affine transform changes
   during an object transform, even after many successive resizes. */
const Geometry=(()=>{
 const identity=()=>[1,0,0,1,0,0];
 const translate=(x,y)=>[1,0,0,1,x,y];
 const scale=(x,y=x)=>[x,0,0,y,0,0];
 const rotate=a=>[Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a),0,0];
 const mul=(m,n)=>[
   m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],
   m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],
   m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
 const about=(c,m)=>mul(translate(c.x,c.y),mul(m,translate(-c.x,-c.y)));
 const point=(m,p)=>({x:m[0]*p.x+m[2]*p.y+m[4],y:m[1]*p.x+m[3]*p.y+m[5]});
 const det=m=>m[0]*m[3]-m[1]*m[2];
 function inverse(m,p){
   const x=p.x-m[4],y=p.y-m[5],k=det(m);
   return {x:(x*m[3]-y*m[2])/k,y:(y*m[0]-x*m[1])/k}
 }
 const distance=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 const mid=(a,b,t=.5)=>({x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
 function nearest(a,b,q){
   const x=b.x-a.x,y=b.y-a.y,d=x*x+y*y,t=d?clamp(((q.x-a.x)*x+(q.y-a.y)*y)/d):0;
   const p=mid(a,b,t);return {...p,t,d:distance(q,p)}
 }
 function box(pts,pad=0){
   let l=Infinity,t=Infinity,r=-Infinity,b=-Infinity;
   for(const p of pts){l=Math.min(l,p.x);t=Math.min(t,p.y);r=Math.max(r,p.x);b=Math.max(b,p.y)}
   if(l>r)return null;
   return {x:l-pad,y:t-pad,w:r-l+pad*2,h:b-t+pad*2}
 }
 const corners=r=>[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.h},{x:r.x,y:r.y+r.h}];
 const center=r=>({x:r.x+r.w/2,y:r.y+r.h/2});
 const contained=(r,p,t=0)=>p.x>=r.x-t&&p.y>=r.y-t&&p.x<=r.x+r.w+t&&p.y<=r.y+r.h+t;
 function ctrl(a,incoming=false){
   return {x:a.x+((incoming?a.ix:a.ox)||0),y:a.y+((incoming?a.iy:a.oy)||0)}
 }
 const node=(x,y,p=1)=>({x,y,p});
 const curve=(a,b)=>!!(a.ox||a.oy||b.ix||b.iy);
 function cubic(a,b,t){
   if(!curve(a,b))return mid(a,b,t);
   const u=1-t,c=ctrl(a),d=ctrl(b,true),ea=u*u*u,eb=3*u*u*t,ec=3*u*t*t,ed=t*t*t;
   return {x:a.x*ea+c.x*eb+d.x*ec+b.x*ed,y:a.y*ea+c.y*eb+d.y*ec+b.y*ed}
 }
 function nodesFor(shape,a,b){
   if(shape==='line')return [node(a.x,a.y),node(b.x,b.y)];
   const l=Math.min(a.x,b.x),t=Math.min(a.y,b.y),r=Math.max(a.x,b.x),bottom=Math.max(a.y,b.y);
   if(shape==='rect')return [node(l,t),node(r,t),node(r,bottom),node(l,bottom)];
   const cx=(l+r)/2,cy=(t+bottom)/2,rx=(r-l)*.276142374915397,ry=(bottom-t)*.276142374915397;
   return [{...node(cx,t),ix:-rx,ox:rx},{...node(r,cy),iy:-ry,oy:ry},{...node(cx,bottom),ix:rx,ox:-rx},{...node(l,cy),iy:ry,oy:-ry}]
 }
 function smooth(nodes,index,closed,amount=1){
   const n=nodes.length,a=nodes[index],left=nodes[index===0&&closed?n-1:index-1],right=nodes[index===n-1&&closed?0:index+1];
   if(!left&&!right)return {...a};
   const u=left||a,v=right||a,len=distance(u,v)||1;
   const dx=(v.x-u.x)/len*amount/3,dy=(v.y-u.y)/len*amount/3;
   const prev=distance(u,a),next=distance(v,a);
   return {...a,ix:-dx*prev,iy:-dy*prev,ox:dx*next,oy:dy*next}
 }
 function simplify(list,tolerance){
   if(list.length<3)return list.slice();
   const keep=new Uint8Array(list.length),last=list.length-1,work=[];keep[0]=keep[last]=1;
   // Bound the worst case for long, noisy tablet strokes.
   for(let a=0;a<last;a+=512){const b=Math.min(a+512,last);keep[b]=1;work.push(a,b)}
   while(work.length){
     const b=work.pop(),a=work.pop();let best=tolerance,found=0;
     const start=list[a],end=list[b],dx=end.x-start.x,dy=end.y-start.y,len=dx*dx+dy*dy;
     for(let j=a+1;j<b;j++){
       const v=list[j],x=v.x-start.x,y=v.y-start.y,t=len?clamp((x*dx+y*dy)/len):0;
       const d=Math.max(Math.hypot(x-t*dx,y-t*dy),Math.abs(v.p-start.p-(end.p-start.p)*t)*tolerance*18);
       if(d>best){best=d;found=j}
     }
     if(found){keep[found]=1;if(found>a+1)work.push(a,found);if(b>found+1)work.push(found,b)}
   }
   return list.filter((_,i)=>keep[i])
 }
 function split(nodes,i,t=.5){
   const j=(i+1)%nodes.length,a=nodes[i],b=nodes[j],out=nodes.slice();
   let p=mid(a,b,t);
   if(curve(a,b)){
     const c=ctrl(a),d=ctrl(b,true);
     const ac=mid(a,c,t),cd=mid(c,d,t),db=mid(d,b,t),u=mid(ac,cd,t),v=mid(cd,db,t);
     p=mid(u,v,t);
     out[i]={...a,ox:ac.x-a.x,oy:ac.y-a.y};out[j]={...b,ix:db.x-b.x,iy:db.y-b.y};
     Object.assign(p,{ix:u.x-p.x,iy:u.y-p.y,ox:v.x-p.x,oy:v.y-p.y})
   }
   p.p=a.p+(b.p-a.p)*t;out.splice(i+1,0,p);return out
 }
 function segments(item,fn){
   const ns=item.nodes;for(let i=0;i<ns.length-1+Number(item.closed);i++)fn(ns[i],ns[(i+1)%ns.length],i)
 }
 const paths=new WeakMap(),outlines=new WeakMap(),controlBoxes=new WeakMap();
 function controlBox(item){
   if(controlBoxes.has(item))return controlBoxes.get(item);
   let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity,weight=1;
   function consider(x,y){left=Math.min(x,left);right=Math.max(x,right);top=Math.min(y,top);bottom=Math.max(y,bottom)}
   for(const p of item.nodes){
     consider(p.x,p.y);consider(p.x+(p.ix||0),p.y+(p.iy||0));consider(p.x+(p.ox||0),p.y+(p.oy||0));weight=Math.max(weight,p.p)
   }
   const pad=weight*item.width*(item.join==='miter'?2.5:item.cap==='square'?.71:.5);
   const b={x:left-pad,y:top-pad,w:right-left+2*pad,h:bottom-top+2*pad};controlBoxes.set(item,b);return b
 }
 function path(item,d=null){
   if(!d){if(paths.has(item))return paths.get(item);d=new Path2D();paths.set(item,d)}
   const p=item.nodes[0];d.moveTo(p.x,p.y);
   segments(item,(a,b)=>{
     if(curve(a,b)){const c=ctrl(a),e=ctrl(b,true);d.bezierCurveTo(c.x,c.y,e.x,e.y,b.x,b.y)}
     else d.lineTo(b.x,b.y)
   });
   if(item.closed)d.closePath();
   return d
 }
 function closest(item,q){
   let best=null;
   segments(item,(a,b,index)=>{
     let prev=a;
     const count=curve(a,b)?32:1;
     for(let k=1;k<=count;k++){
       const v=cubic(a,b,k/count),p=nearest(prev,v,q);
       if(!best||p.d<best.d)best={d:p.d,index,t:(k-1+p.t)/count};
       prev=v
     }
   });
   return best
 }
 function flatten(item){
   const pts=[item.nodes[0]],limit=Math.min(64,Math.max(2,Math.floor(65536/item.nodes.length)));
   segments(item,(a,b)=>{
     const n=curve(a,b)?Math.min(limit,Math.max(4,Math.ceil((distance(a,b)+distance(a,ctrl(a))+distance(b,ctrl(b,true)))/4))):1;
     for(let j=1;j<=n;j++)pts.push({...cubic(a,b,j/n),p:a.p+(b.p-a.p)*j/n,vertex:j===n})
   });
   return pts
 }
 function drawPath(g,o){
   const d=path(o);
   if(o.fill){g.fillStyle=o.fill;g.fill(d,'evenodd')}
   if(!o.width)return;
   g.strokeStyle=g.fillStyle=o.stroke;g.lineWidth=o.width;
   g.lineCap=o.cap;g.lineJoin=o.join;g.miterLimit=5;
   const dot=p=>{g.beginPath();g.arc(p.x,p.y,o.width*p.p/2,0,Math.PI*2);g.fill()};
   if(o.nodes.length===1){dot(o.nodes[0]);return}
   if(o.nodes.every(n=>n.p===1)){g.stroke(d);return}
   // One nonzero-winding silhouette keeps translucent pressure strokes even.
   g.fill(pressurePath(o))
 }
 function pressurePath(o,ink=null){
   if(!ink){if(outlines.has(o))return outlines.get(o);ink=new Path2D();outlines.set(o,ink)}
   const pts=flatten(o),last=pts.length-1;
   // Keep every subpath clockwise. The union can be filled once at any opacity.
   function join(a,b,c,r){
     if(!a||!c)return;
     const first=distance(b,a),second=distance(c,b);if(!first||!second)return;
     const ux=(b.x-a.x)/first,uy=(b.y-a.y)/first,vx=(c.x-b.x)/second,vy=(c.y-b.y)/second;
     const z=ux*vy-uy*vx;if(Math.abs(z)<1e-8)return;
     const x=z>0?uy:-vy,y=z>0?-ux:vx,xx=z>0?vy:-uy,yy=z>0?-vx:ux;
     const divisor=1+ux*vx+uy*vy;
     ink.moveTo(b.x,b.y);ink.lineTo(b.x+x*r,b.y+y*r);
     if(o.join==='miter'&&divisor>=2/25)ink.lineTo(b.x+(x+xx)*r/divisor,b.y+(y+yy)*r/divisor);
     ink.lineTo(b.x+xx*r,b.y+yy*r);ink.closePath()
   }
   for(let i=0;i<=last;i++){
     const a=pts[i],r=o.width*a.p/2,b=pts[i+1],terminal=!o.closed&&(i===0||i===last);
     if(!last||(terminal?o.cap==='round':o.join==='round'||(i>0&&!a.vertex))){
       ink.moveTo(a.x+r,a.y);ink.arc(a.x,a.y,r,0,Math.PI*2)
     }else if(!terminal&&i<last)join(pts[i?i-1:last-1],a,b,r);
     if(!b)break;
     const length=distance(a,b);if(!length)continue;
     const x=(a.y-b.y)/length,y=(b.x-a.x)/length,t=o.width*b.p/2;
     function section(ax,ay,bx,by,ra,rb){
       ink.moveTo(ax+x*ra,ay+y*ra);ink.lineTo(ax-x*ra,ay-y*ra);
       ink.lineTo(bx-x*rb,by-y*rb);ink.lineTo(bx+x*rb,by+y*rb);ink.closePath()
     }
     const square=!o.closed&&o.cap==='square';
     const left=square&&i===0?r:0,right=square&&i===last-1?t:0;
     const ax=a.x-y*left,ay=a.y+x*left,bx=b.x+y*right,by=b.y-x*right;
     if(left)section(ax,ay,a.x,a.y,r,r);
     section(a.x,a.y,b.x,b.y,r,t);
     if(right)section(b.x,b.y,bx,by,t,t)
   }
   return ink
 }
 return {identity,translate,scale,rotate,mul,about,point,inverse,det,distance,mid,nearest,box,corners,center,contained,ctrl,node,curve,cubic,nodesFor,smooth,simplify,split,segments,path,closest,flatten,pressurePath,controlBox,drawPath}
})();
