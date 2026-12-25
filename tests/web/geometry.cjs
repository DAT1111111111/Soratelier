'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const src=fs.readFileSync(path.join(__dirname,'../studio/geometry.js'),'utf8');
const G=Function('const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(x,a));\n'+src+'\nreturn Geometry')();
let seed=19;
const rand=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296-.5)*400;
const pt=()=>({x:rand(),y:rand(),ox:rand(),oy:rand(),ix:rand(),iy:rand(),p:.5+rand()/500});
let worst=0,round=0;
for(let i=0;i<750;i++){
 const a=pt(),b=pt(),pivot=.02+(rand()+200)/420,ns=G.split([a,b],0,pivot);
 const m=G.about(a,G.mul(G.rotate(rand()/8),G.scale(.5+rand()/600,1+rand()/400)));
 round=Math.max(round,G.distance(b,G.inverse(m,G.point(m,b))));
 for(let k=0;k<=80;k++){
   const t=k/80,orig=G.cubic(a,b,t);
   const other=t<pivot?G.cubic(ns[0],ns[1],t/pivot):G.cubic(ns[1],ns[2],(t-pivot)/(1-pivot));
   worst=Math.max(worst,G.distance(orig,other))
 }
}
assert(worst<1e-9&&round<1e-9);
const ellipse=G.nodesFor('circle',{x:0,y:0},{x:200,y:200});
let radiusError=0;
for(const p of G.flatten({nodes:ellipse,closed:true}))radiusError=Math.max(radiusError,Math.abs(Math.hypot(p.x-100,p.y-100)-100));
const C=Function('Geometry',fs.readFileSync(path.join(__dirname,'../studio/comics.js'),'utf8')+'\nreturn Comics')(G);
const settings={style:'grid',columns:3,rows:4,margin:12,gutter:19,width:5,paper:'#ffffff',stroke:'#111111'};
for(const [style,n] of Object.entries({grid:12,single:1,hero:3,manga:5,slash:2,blank:0})){
 const d=C.layout({...settings,style},640,800);
 assert.equal(d.items.length,n);assert(d.items.every(o=>C.valid(o.points)))
}
const page=C.layout({...settings,style:'single'},640,800);
for(let i=0;i<720;i++){
 const a=i*Math.PI/360,dx=Math.cos(a),dy=Math.sin(a),q={x:320,y:400};
 const out=C.cut(page,0,q,{x:q.x+dx,y:q.y+dy});
 assert.equal(out.items.length,2);
 const [u,v]=out.items.map(o=>Math.min(...o.points.map(p=>Math.abs((p.y-q.y)*dx-(p.x-q.x)*dy))));
 assert(Math.abs(u+v-24)<1e-8);assert(!out.items.some(o=>C.inside(o.points,q)))
}
assert.equal(C.cut(page,0,{x:0,y:0},{x:0,y:20}),null);
console.log('PASS all 6 layouts and 720 checks for cut angles, border clearance and gutters.');
assert(radiusError<.028);assert.equal(G.simplify([{x:0,y:0,p:1},{x:1,y:0,p:.2},{x:2,y:0,p:1}],.001).length,3);
console.log('PASS 750 cubic splits, 60,750 samples, and inverse transforms. Maximum geometric errors',worst,round,'ellipse',radiusError)
