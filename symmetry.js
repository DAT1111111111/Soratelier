/* Project-relative symmetry geometry. All paths and nib orientations live in
   canvas pixels. A mirror may translate the origin and reverse handedness. */
const Rulers=(()=>{
 const names={off:'Off',vertical:'Vertical',horizontal:'Horizontal',cross:'Four-way',mirror:'Angled',radial:'Radial',kaleido:'Kaleidoscope'};
 const identity=Object.freeze({a:1,b:0,c:0,d:1,e:0,f:0});
 const normal=s=>({
   mode:Object.hasOwn(names,s?.mode)?s.mode:'off',
   count:Number.isFinite(s?.count)?Math.max(2,Math.min(12,Math.round(s.count))):6,
   cx:Number.isFinite(s?.cx)?Math.max(0,Math.min(1,s.cx)):.5,
   cy:Number.isFinite(s?.cy)?Math.max(0,Math.min(1,s.cy)):.5,
   angle:Number.isFinite(s?.angle)?Math.max(-180,Math.min(180,Math.round(s.angle))):0,guide:s?.guide!==false
 });
 const fix=x=>Math.abs(x)<1e-10?0:Math.abs(Math.abs(x)-1)<1e-10?Math.sign(x):x;
 function transforms(raw,w,h){
   const s=normal(raw),x=s.cx*w,y=s.cy*h,ang=s.angle*Math.PI/180,out=[identity];
   function add(a,b,c,d){
     a=fix(a);b=fix(b);c=fix(c);d=fix(d);
     out.push({a,b,c,d,e:x-a*x-c*y,f:y-b*x-d*y});
   }
   function rotate(a){add(Math.cos(a),Math.sin(a),-Math.sin(a),Math.cos(a))}
   function mirror(a){const c=Math.cos(2*a),b=Math.sin(2*a);add(c,b,b,-c)}
   switch(s.mode){
     case 'vertical':mirror(Math.PI/2);break;
     case 'horizontal':mirror(0);break;
     case 'mirror':mirror(Math.PI/2+ang);break;
     case 'cross':mirror(Math.PI/2);mirror(0);rotate(Math.PI);break;
     case 'radial':case 'kaleido':
       for(let i=1;i<s.count;i++)rotate(2*Math.PI*i/s.count);
       if(s.mode==='kaleido')for(let i=0;i<s.count;i++)mirror(Math.PI/2+ang+Math.PI*i/s.count);
       break;
   }
   return out;
 }
 function point(t,p){return {...p,x:t.a*p.x+t.c*p.y+t.e,y:t.b*p.x+t.d*p.y+t.f}}
 function rect(t,r,w,h){
   const ps=[point(t,{x:r.x,y:r.y}),point(t,{x:r.x+r.w,y:r.y}),point(t,{x:r.x,y:r.y+r.h}),point(t,{x:r.x+r.w,y:r.y+r.h})];
   const xx=ps.map(p=>p.x),yy=ps.map(p=>p.y),x=Math.max(0,Math.floor(Math.min(...xx))),y=Math.max(0,Math.floor(Math.min(...yy)));
   return {x,y,w:Math.min(w,Math.ceil(Math.max(...xx)))-x,h:Math.min(h,Math.ceil(Math.max(...yy)))-y}
 }
 return {identity,normal,names,transforms,point,rect}
})();
