/* A gradient is a list of [position %, sRGB hex, opacity %]. Anonymous
   paint ramps, saved presets and layer maps use the same representation. */
const Gradients=(()=>{
 const MAX=36,storeKey='Soratelier.gradients.1',types=['linear','radial','mirror','sweep'];
 const presets=[
  ['Tidal pool','#13244c','#20699a','#4fd3c7','#ffefd0'],
  ['Golden hour','#442050','#cd4660','#ff995b','#fff0aa'],
  ['Peony','#29154d','#a02b68','#ff7992','#ffe6bc'],
  ['Rain clouds','#122137','#526a8e','#a1bacb','#faf7ea'],
  ['Verdigris','#142d34','#208876','#c3e58a','#fff7e6'],
  ['Amber glass','#2a122d','#a45235','#f9c270','#fffae2'],
  ['Wisteria','#213966','#896fc2','#d9a0de','#fff4ed'],
  ['Midnight','#090f26','#26256b','#4b53ba','#7cbffe'],
  ['Graphite','#161821','#faf8f1']
 ].map(([name,...swatches])=>({name,stops:swatches.map((c,i)=>[Math.round(100*i/(swatches.length-1)),c,100])}));
 const goodColor=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
 const int=(n,a,b)=>Number.isInteger(n)&&n>=a&&n<=b;
 const valid=stops=>Array.isArray(stops)&&int(stops.length,2,8)&&stops.every((s,i)=>Array.isArray(s)&&s.length===3&&int(s[0],0,100)&&goodColor(s[1])&&int(s[2],0,100)&&(!i||s[0]>stops[i-1][0]))&&stops[0][0]===0&&stops.at(-1)[0]===100;
 const copy=s=>s.map(k=>k.slice()),flip=s=>copy(s).reverse().map(([n,c,a])=>[100-n,c,a]);
 const pair=(a=color,b=secondary)=>[[0,a,100],[100,b,100]];
 const natural=()=>({type:'linear',stops:null,reverse:false});
 let live=natural(),saved=[];
 const check=x=>x&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=40&&valid(x.stops);
 try{
  const data=JSON.parse(localStorage.getItem(storeKey)||'{}');
  if(Array.isArray(data.saved))saved=data.saved.filter(check).slice(0,MAX).map(({name,stops})=>({name,stops}));
  if(types.includes(data.live?.type)&&(!data.live.stops||valid(data.live.stops)))live={type:data.live.type,stops:data.live.stops||null,reverse:data.live.reverse===true}
 }catch{}
 function persist(){
  try{localStorage.setItem(storeKey,JSON.stringify({saved,live}));return true}
  catch{toast('Gradient storage is full. Changes apply to this session only.');return false}
 }
 function sample(stops,pos){
  const n=clamp(pos,0,100),i=Math.max(1,stops.findIndex(a=>a[0]>=n)),a=stops[i-1],b=stops[i];
  const f=(n-a[0])/(b[0]-a[0]),lo=hexToRGB(a[1]),hi=hexToRGB(b[1]);
  return [...lo.map((v,j)=>Math.round(v+(hi[j]-v)*f)),Math.round(a[2]+(b[2]-a[2])*f)]
 }
 const cssColor=([,c,a])=>c+Math.round(a*255/100).toString(16).padStart(2,'0');
 const swatch=s=>'linear-gradient(90deg,'+s.map(k=>cssColor(k)+' '+k[0]+'%').join(',')+')';
 function colors(s,mask){
  if(!mask)return s;
  return s.map(([n,c,a])=>{const [r,g,b]=hexToRGB(c),v=Math.round(.2126*r+.7152*g+.0722*b);return [n,RGBhex(v,v,v),a]})
 }
 function stopsFor(cfg=live,mask=LayerStack.isMask()){
  const s=cfg.stops||pair(mask?LayerMasks.ink():color,mask?LayerMasks.other():secondary);
  return colors(cfg.reverse?flip(s):s,mask)
 }
 function paint(settings){
  if(!live.stops&&!live.reverse&&live.type==='linear')return settings;
  return {...settings,ramp:{type:live.type,stops:stopsFor()}}
 }
 function make(g,a,dx,dy,r){
  const t=r.type,w=Math.hypot(dx,dy);
  let p;
  if(t==='radial')p=g.createRadialGradient(a.x,a.y,0,a.x,a.y,w);
  else if(t==='sweep'&&g.createConicGradient)p=g.createConicGradient(Math.atan2(dy,dx),a.x,a.y);
  else if(t==='mirror')p=g.createLinearGradient(a.x-dx,a.y-dy,a.x+dx,a.y+dy);
  else p=g.createLinearGradient(a.x,a.y,a.x+dx,a.y+dy);
  for(const s of r.stops){
   const n=s[0]/100;
   if(t==='mirror'){if(n)p.addColorStop((1-n)/2,cssColor(s));p.addColorStop((1+n)/2,cssColor(s))}
   else p.addColorStop(n,cssColor(s))
  }
  return p
 }
 const set=(cfg)=>{live={type:cfg.type,stops:cfg.stops?copy(cfg.stops):null,reverse:!!cfg.reverse};persist()};
 const controls=p=>{
  const selector=btn('','Gradient editor',open,'editGradient','','rampChip');
  const chip=node('i');chip.style.background=swatch(stopsFor());selector.append(chip,node('span','',live.type[0].toUpperCase()+live.type.slice(1)));selector.insertAdjacentHTML('beforeend',ic('chevron',14));
  p.append(selector,btn('swap','Reverse gradient',()=>{
   if(!live.stops&&live.type==='linear'&&!live.reverse){swap()}else set({...live,reverse:!live.reverse});options()
  },'reverseGradient'))
 };
 function open(){ColorStudio.gradient()}
 return {storeKey,MAX,types,presets,goodColor,valid,check,copy,flip,pair,sample,swatch,make,paint,set,open,controls,stopsFor,persist,
  get options(){return live},get saved(){return saved},replace(items,write=true){saved=items;if(write)persist()}}
})();
