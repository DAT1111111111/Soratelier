/* Per-device color sets, recent brush colors and bookmarks. */
const Pigment=(()=>{
 const storeKey='Soratelier.paintbox.v1';
 const classic=['#181c29','#ffffff','#f46366','#ffac55','#ffda54','#47bc86','#28acc2','#5076ed','#985de2'];
 const valid=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
 const unique=(a,n)=>[...new Set((Array.isArray(a)?a:[]).filter(valid).map(c=>c.toLowerCase()))].slice(0,n);
 let sets=[],recent=[],active='studio',favorites=new Set(),picker,add,manage,ready=false;
 function store(){
  try{localStorage.setItem(storeKey,JSON.stringify({sets,active,recent,favorites:[...favorites]}))}
  catch{toast('Device storage is full. Palette changes will last until you close Soratelier.')}
 }
 function read(){
  let p;try{p=JSON.parse(localStorage.getItem(storeKey))}catch{}
  if(!p||typeof p!=='object')return;
  recent=unique(p.recent,9);
  if(Array.isArray(p.sets))sets=p.sets.filter(s=>typeof s?.name==='string'&&s.name.trim())
   .slice(0,32).map(s=>({name:s.name.slice(0,40),colors:unique(s.colors,36)}));
  if(p.active==='recent'||sets[p.active]&&Number.isInteger(+p.active))active=String(p.active);
  if(Array.isArray(p.favorites))favorites=new Set(p.favorites.filter(s=>typeof s==='string').slice(-512))
 }
 const favorite=k=>favorites.has(k);
 function star(key,name,change){
  const b=btn('star','',()=>{
   if(favorite(key))favorites.delete(key);else favorites.add(key);
   update();store();change()
  },'favorite-'+key,'','starBrush',17);
  function update(){
   const on=favorite(key);b.classList.toggle('starred',on);b.setAttribute('aria-pressed',String(on));
   b.title=(on?'Unfavorite ':'Favorite ')+name;b.setAttribute('aria-label',b.title)
  }
  update();return b
 }
 function render(){
  if(!ready)return;
  if(!sets[active]&&active!=='recent')active='studio';
  picker.replaceChildren(new Option('Studio','studio'),new Option('Recent colors','recent'));
  sets.forEach((s,i)=>picker.add(new Option(s.name,i)));picker.value=active;
  const list=active==='studio'?classic:active==='recent'?recent:sets[active].colors;
  const palette=$('palette');palette.replaceChildren();
  for(const c of list){
   const b=btn('',c,()=>setColor(c));
   b.style.background=c;b.dataset.color=c;
   if(c==='#ffffff')b.className='light';
   b.classList.toggle('selected',c===color);
   palette.append(b)
  }
  if(!list.length)palette.append(node('small','emptySwatches',active==='recent'?'Colors you paint with will appear here.':'Click + to save your current color.'));
  const text=sets[active]?'Save color to '+sets[active].name:'Save color to My colors';
  add.title=text;add.setAttribute('aria-label',text)
 }
 function create(name,colors=[]){
  if(sets.length>=32){toast('Remove a palette to make space for a new one.');return}
  const base=name.trim().slice(0,32)||'Palette';let i=1;name=base;
  while(sets.some(s=>s.name===name))name=base+' '+(++i);
  sets.push({name,colors:unique(colors,36)});active=String(sets.length-1);render();store();return name
 }
 function saveColor(){
  if(!sets[active]){
   const i=sets.findIndex(s=>s.name==='My colors');
   if(i===-1){if(!create('My colors'))return}else active=String(i)
  }
  const set=sets[active];
  if(set.colors.includes(color)){render();toast('This color is already saved.');return}
  if(set.colors.length>=36){toast('This palette is full. Choose or create another.');return}
  set.colors.push(color);render();store()
 }
 function remember(c){
  if(!ready||recent[0]===c||!valid(c))return;
  recent=unique([c,...recent],9);if(active==='recent')render();store()
 }
 // A small weighted color histogram keeps sampling cost independent of source size.
 // Farthest point seeding gives accent colors a chance before centroid refinement.
 function colors(image){
  const ratio=Math.min(1,144/Math.max(image.width,image.height)),w=Math.max(1,Math.round(image.width*ratio)),h=Math.max(1,Math.round(image.height*ratio));
  const c=canvas(w,h),g=context(c);g.imageSmoothingQuality='high';g.drawImage(image,0,0,w,h);
  const p=g.getImageData(0,0,w,h).data,bins=new Map();c.width=1;
  for(let i=0;i<p.length;i+=4){
   if(p[i+3]<80)continue;
   const r=p[i],g=p[i+1],b=p[i+2],k=(r>>3)*1024+(g>>3)*32+(b>>3),bin=bins.get(k)||[0,0,0,0];
   bin[0]+=r;bin[1]+=g;bin[2]+=b;bin[3]++;bins.set(k,bin)
  }
  const points=Array.from(bins.values(),([r,g,b,n])=>[r/n,g/n,b/n,n]);
  if(!points.length)return [];
  const dist=(a,b)=>.85*(a[0]-b[0])**2+1.3*(a[1]-b[1])**2+.85*(a[2]-b[2])**2;
  const means=[points.reduce((a,b)=>a[3]>=b[3]?a:b)];
  while(means.length<9){
   let best,score=0;
   for(const p of points){
    let d=Infinity;for(const q of means)d=Math.min(d,dist(q,p));
    const s=d*Math.sqrt(p[3]);if(d>=130&&s>score){score=s;best=p}
   }
   if(!best)break;means.push(best)
  }
  for(let n=0;n<7;n++){
   const sums=means.map(()=>[0,0,0,0]);
   for(const p of points){
    let index=0,small=Infinity;
    for(let i=0;i<means.length;i++){const d=dist(means[i],p);if(d<small){small=d;index=i}}
    const sum=sums[index];for(let j=0;j<3;j++)sum[j]+=p[j]*p[3];sum[3]+=p[3]
   }
   sums.forEach(([r,g,b,n],i)=>{if(n)means[i]=[r/n,g/n,b/n,n]})
  }
  const light=([r,g,b])=>.21*r+.72*g+.07*b;
  return means.sort((a,b)=>light(a)-light(b)).map(a=>RGBhex(...a))
 }
 function extract(image,name='Reference'){
  const palette=colors(image);if(!palette.length){toast('No visible colors to sample.');return}
  const title=create(name,palette);if(!title)return;
  toast('Saved '+palette.length+' colors to '+title+'.');return title
 }
 function edit(){
  const current=sets[active];
  floating(manage,box=>{
   box.className='mobileSheet paletteSheet';
   const h=node('div','sheetHeading');
   h.append(node('strong','','Palettes'),btn('x','Close palettes',closePop));box.append(h);
   function cmd(icon,name,fn,id,cls=''){box.append(btn(icon,name,()=>{closePop();fn()},id,name,'item '+cls))}
   cmd('plus','New palette',()=>{
    modal('New palette',field('Name','paletteName','text',''),'Create',()=>{
     const n=$('paletteName').value.trim();if(!n)throw Error('Enter a name for your palette.');create(n)
    },'paletteName')
   },'paletteNew');
   if(Reference.image)cmd('image','Extract from reference',()=>extract(Reference.image,Reference.title),'paletteRef');
   cmd('palette','Extract from canvas',()=>{flushPaint();extract(surface,P.name)},'paletteCanvas');
   if(current){
    box.append(node('hr'));
    if(current.colors.includes(color))cmd('minus','Remove '+color.toUpperCase(),()=>{
     current.colors=current.colors.filter(c=>c!==color);render();store()
    },'paletteRemove');
    cmd('pencil','Rename palette',()=>nameDialog('Rename palette',current.name,n=>{current.name=n.slice(0,40);render();store()}),'paletteRename');
    cmd('trash','Delete palette',()=>modal('Delete palette?',node('p','',current.name+' · '+current.colors.length+' colors'),'Delete',()=>{
     sets.splice(sets.indexOf(current),1);active='studio';render();store()
    }),'paletteDelete','danger')
   }
   if(active==='recent'&&recent.length)cmd('trash','Clear recent colors',()=>{recent=[];render();store()},'clearRecent','danger')
  },352)
 }
 function init(){
  read();picker=node('select');picker.id='paletteList';picker.setAttribute('aria-label','Color palette');
  picker.onchange=()=>{active=picker.value;render();store()};
  const group=node('div','paletteBar');add=btn('plus','Save color',saveColor,'saveColor','','outline',19);
  manage=btn('more','Manage palettes',edit,'manageColors','','outline');
  group.append(picker,add,manage);$('palette').before(group);ready=true;render()
 }
 return {init,remember,star,favorite,extract,colors,storeKey,library:()=>({sets:sets.slice(),active,recent,favorites:[...favorites]}),adopt(v){sets=v.sets;favorites=new Set(v.favorites);render()}}
})();
