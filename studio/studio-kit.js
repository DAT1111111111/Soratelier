/* A portable, offline brush and palette library. Kits never contain artwork,
   project references, recent history or device identifiers. */
const StudioKit=(()=>{
 const {button,row,group}=StudioUI;
 const format='soratelier-kit',limit=2*1024*1024;
 const ranges={size:[.1,350],opacity:[0,1],hardness:[0,1],smoothing:[0,1],spacing:[.001,2],angle:[-360,360],scatter:[0,1],pressureMin:[0,1],pressureCurve:[.25,2.5],rotationJitter:[0,180],sizeJitter:[0,.95],inkJitter:[0,1]};
 const parts=['brushes','palettes','gradients','favorites'];
 const check=(ok,msg='This is not a valid Soratelier studio kit.')=>{if(!ok)throw Error(msg)};
 function label(name){
   check(typeof name==='string'&&name.trim().length>0&&name.length<=48&&!/[\u0000-\u001f]/.test(name));return name.trim()
 }
 function brush(b){
   check(b&&Object.hasOwn(presets,b.kind)&&typeof b.kind==='string'&&typeof b.id==='string'&&/^[\w-]{1,80}$/.test(b.id)&&b.settings&&typeof b.settings==='object');
   const s=b.settings,result={};
   for(const [key,[min,max]] of Object.entries(ranges)){
     if(!(key in s)&&!['size','smoothing','opacity','hardness'].includes(key))continue;
     check(Number.isFinite(s[key])&&s[key]>=min&&s[key]<=max,'A brush setting is outside the supported range.');
     result[key]=s[key]
   }
   if('stamp' in s&&s.stamp!=null){check(typeof s.stamp==='string'&&TipLab.decodeStamp(s.stamp),'A brush stamp is damaged.');result.stamp=s.stamp}
   if('follow' in s)result.follow=!!s.follow;
   return {name:label(b.name),kind:b.kind,id:b.id,settings:result,pressure:b.pressure!==false}
 }
 function read(v){
   check(v?.format===format&&v.version===1);
   for(const k of parts)check(Array.isArray(v[k])&&v[k].length<=({brushes:32,palettes:32,gradients:36,favorites:512})[k]);
   const brushes=v.brushes.map(brush);check(new Set(brushes.map(b=>b.id)).size===brushes.length);
   const palettes=v.palettes.map(s=>{
     check(s&&Array.isArray(s.colors)&&s.colors.length<=36&&s.colors.every(Gradients.goodColor));
     return {name:label(s.name).slice(0,40),colors:[...new Set(s.colors.map(c=>c.toLowerCase()))]}
   });
   const gradients=v.gradients.map(s=>{check(Gradients.check(s));return {name:label(s.name),stops:Gradients.copy(s.stops)}});
   const favorites=v.favorites.filter(k=>typeof k==='string'&&(Object.hasOwn(presets,k)||brushes.some(b=>'user-'+b.id===k)));
   return {format,version:1,brushes,palettes,gradients,favorites}
 }
 function pack(){
   const p=Pigment.library();
   return read({format,version:1,brushes:customBrushes,palettes:p.sets,gradients:Gradients.saved,favorites:p.favorites})
 }
 function unique(name,items,max){
   let n=name.slice(0,max),i=1;
   while(items.some(s=>s.name.toLowerCase()===n.toLowerCase())){
     const suffix=' ('+(++i)+')';n=name.slice(0,max-suffix.length)+suffix
   }
   return n
 }
 const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 function merge(data,include=parts){
   const v=read(data),p=Pigment.library(),b=customBrushes.slice(),g=Gradients.saved.slice(),ids=new Map();
   const counts={brushes:0,palettes:0,gradients:0,favorites:0};
   for(const item of v.brushes){
     let dst=b.find(o=>{
       const local=brush(o);
       return local.pressure===item.pressure&&local.kind===item.kind&&eq(local.settings,item.settings)&&(local.id===item.id||local.name===item.name||local.name.startsWith(item.name.slice(0,42)+' ('))
     });
     if(!dst&&include.includes('brushes')){
       dst={...item,name:unique(item.name,b,48)};
       if(b.some(o=>o.id===dst.id))dst.id=Device.key();
       b.push(dst);counts.brushes++
     }
     if(dst)ids.set('user-'+item.id,'user-'+dst.id)
   }
   if(include.includes('palettes'))for(const set of v.palettes){
     if(p.sets.some(s=>eq(s.colors,set.colors)&&(set.colors.length||s.name===set.name)))continue;
     p.sets.push({...set,name:unique(set.name,p.sets,40)});counts.palettes++
   }
   if(include.includes('gradients'))for(const grad of v.gradients){
     if(g.some(s=>eq(s.stops,grad.stops)))continue;
     g.push({...grad,name:unique(grad.name,g,40)});counts.gradients++
   }
   if(include.includes('favorites'))for(const key of v.favorites){
     const dest=ids.get(key)||(Object.hasOwn(presets,key)?key:null);
     if(dest&&!p.favorites.includes(dest)){p.favorites.push(dest);counts.favorites++}
   }
   const full=[];
   if(b.length>32)full.push((b.length-32)+' brushes');if(p.sets.length>32)full.push((p.sets.length-32)+' palettes');if(g.length>Gradients.MAX)full.push((g.length-Gradients.MAX)+' gradients');
   return {counts,b,p,g,full,total:Object.values(counts).reduce((a,b)=>a+b,0)}
 }
 function commit(plan){
   const {b,p,g,full,total}=plan;
   if(full.length)throw Error('Free space for '+full.join(', ')+' or deselect that category.');
   if(!total)return false;
   const rows=[[savedBrushKey,b],[Pigment.storeKey,p],[Gradients.storeKey,{saved:g,live:Gradients.options}]];
   const saved=rows.map(([k])=>[k,localStorage.getItem(k)]);
   let n=0;
   try{for(const [k,v] of rows){localStorage.setItem(k,JSON.stringify(v));n++}}
   catch{
     while(n){const [k,v]=saved[--n];if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}
     throw Error('Storage is full. Your original library has been kept.')
   }
   customBrushes=b;Pigment.adopt(p);Gradients.replace(g,false);previewCache.clear();options();return true
 }
 function blob(v){return new Blob([JSON.stringify(read(v))],{type:'application/octet-stream'})}
 async function parse(file){
   check(file&&file.size>0&&file.size<=limit,'Choose a .sorakit file up to 2 MB.');
   let data;try{data=JSON.parse(await file.text())}catch{throw Error('Could not read this kit. Choose a .sorakit file.')}
   return read(data)
 }
 function starter(){
   const brushes=[];
   function stamp(id,name,size,settings,draw){
     const c=canvas(160,160),g=context(c);g.translate(80,80);g.lineJoin=g.lineCap='round';
     const line=(d,t)=>{const p=new Path2D(d);if(!t)g.fill(p);else{g.lineWidth=t;g.stroke(p)}};
     const oval=(x,y,r,h,a=0)=>{g.beginPath();g.ellipse(x,y,r,h,a,0,Math.PI*2);g.fill()};
     draw(g,line,oval);
     const b={size,opacity:1,hardness:1,smoothing:.22,spacing:.7,angle:0,scatter:0,follow:false,pressureMin:.54,pressureCurve:1,rotationJitter:0,sizeJitter:0,inkJitter:0,...settings};
     b.stamp=BrushLab.encode(BrushLab.stampFrom(c));
     brushes.push({name,id:'ferry-'+id,kind:'pen',pressure:true,settings:b})
   }
   stamp('fireflies','Firefly trail',42,{sizeJitter:.7,scatter:.82,spacing:.58,inkJitter:.34,rotationJitter:20},(g,line,oval)=>{
     const light=g.createRadialGradient(0,0,2,0,0,66);light.addColorStop(0,'#000');light.addColorStop(.22,'#0006');light.addColorStop(1,'#0000');g.fillStyle=light;oval(0,0,66,66);
     g.fillStyle='#000';line('M0 -72Q4 -3 53 0Q4 3 0 72Q-4 4 -53 0Q-4 -4 0 -72');
     oval(44,-40,6,6);oval(-26,37,4,4)
   });
   stamp('willow','Willow sprig',98,{sizeJitter:.37,spacing:.28,scatter:.14,rotationJitter:33,follow:true},(g,line)=>{
     line('M-68 0 Q-26 -1 70 -28',3);
     for(let i=0;i<5;i++){
       g.save();g.translate(i*22-49,-3-i*4.3);g.scale(1-i*.074,1-i*.084);
       line('M0 0Q12 -34 48 -57 Q32 -22 0 0M4 0Q18 39 61 60Q34 28 4 0');g.restore()
     }
   });
   stamp('lantern','Silk lantern',87,{spacing:.88,rotationJitter:6,sizeJitter:.14},(g,line,oval)=>{
     oval(0,-14,46,50);
     g.globalCompositeOperation='destination-out';
     for(const d of [-1,1]){g.save();g.scale(d,1);line('M11 -65C39 -33 39 6 11 38',4);g.restore()}
     line('M0 -65V38',3);g.globalCompositeOperation='source-over';
     g.fillRect(-21,-73,42,9);g.fillRect(-19,36,38,8);line('M0 43V56',4);
     for(let i=-2;i<=2;i++)line('M0 55L'+i*5+' 74',3)
   });
   stamp('ripples','River glints',95,{spacing:.4,scatter:.5,inkJitter:.45,sizeJitter:.46},(g,line,oval)=>{
     for(const [x,y,r,h] of [[-28,-33,40,3],[42,-28,20,2],[12,-4,60,5],[-49,13,22,2],[-12,32,24,3],[43,46,32,2]])oval(x,y,r,h)
   });
   stamp('swallow','Distant swallows',64,{spacing:1.14,scatter:.68,rotationJitter:21,sizeJitter:.64},(g,line)=>{
     line('M-74 -28Q-14 -23 0 4Q19 -27 74 -37 Q15 -14 3 24L13 46L-1 35L-13 44L-7 21Q-23 -13 -74 -28')
   });
   stamp('reeds','River reeds',122,{spacing:.22,scatter:.1,sizeJitter:.39,rotationJitter:13},(g,line)=>{
     line('M-8 74 Q-28 14 -67 -54 Q-26 -14 0 60 Q-20 -12 -12 -78 Q-1 -10 1 42 Q18 -34 61 -66 Q29 -20 8 64 Q34 20 72 3 Q21 44 12 74Z')
   });
   const palettes=[{name:'Lantern Ferry',colors:['#15172f','#382143','#5a3869','#97527f','#d77789','#ff884f','#ffa361','#ffcf7a','#ffefb2']},{name:'Moonlit water',colors:['#162044','#213c61','#1e677c','#3a8d95','#76c4b9','#c3eacb','#ffdb95','#ff9a61','#ca6167']}];
   const gradients=[{name:'Apricot sky',stops:[[0,'#181e50',100],[23,'#433872',100],[42,'#9c5385',100],[63,'#f48687',100],[84,'#ffbb87',100],[100,'#ffe39e',100]]},{name:'Ember glow',stops:[[0,'#fff4a8',100],[21,'#ffb250',83],[50,'#fb6229',24],[100,'#ff4723',0]]},{name:'Night river',stops:[[0,'#de7f88',100],[27,'#765282',100],[70,'#243764',100],[100,'#141f45',100]]}];
   return read({format,version:1,brushes,palettes,gradients,favorites:brushes.map(b=>'user-'+b.id)})
 }
 function open(){
   if(!P||busy||gesture)return;
   const root=node('div','kitStudio'),list=node('div','kitList'),summary=node('div','studioNote'),file=node('input');
   let data=pack(),loading=false;
   const choices={};
   file.type='file';file.id='kitFile';file.hidden=true;file.accept='.sorakit';
   const head=node('div','kitHeader'),logo=node('div','kitLogo');logo.innerHTML=ic('kit',25);
   head.append(logo,summary);
   const hint=node('small','studioNote','Transfer presets between Windows and Android with a .sorakit file. Your paintings and recent colors stay on this device.');
   const pick=button('Import kit',()=>{if(window.SoraFiles)Device.pick('kit',file);else file.click()},'kitOpen','folder');
   const reset=button('My library',()=>{data=pack();loading=false;build()},'kitBack','undo');
   const extra=node('div');extra.append(pick,reset);
   const gift=button('Lantern Ferry kit',()=>{data=starter();loading=true;build()},'kitFerry','fx');
   const desc=node('small','studioNote','6 brushes, 2 palettes, 3 gradients');
   const bundle=group('',gift,desc);bundle.classList.add('kitStarter');
   root.append(head,list,bundle,hint,file);
   const selected=()=>parts.filter(k=>choices[k].checked);
   const payloadForSelection=()=>{
     const payload=pack();for(const k of parts)if(!selected().includes(k))payload[k]=[];
     if(!payload.brushes.length)payload.favorites=payload.favorites.filter(k=>Object.hasOwn(presets,k));
     return payload
   };
   function describe(){
     const plan=loading?merge(data,selected()):null,payload=plan?null:payloadForSelection(),n=plan?plan.total:parts.reduce((s,k)=>s+payload[k].length,0);
     if(payload)choices.favorites.parentElement.querySelector('b').textContent=String(choices.brushes.checked?data.favorites.length:data.favorites.filter(k=>Object.hasOwn(presets,k)).length);
     summary.textContent=loading?n?'Add '+n+(n===1?' new item':' new items')+' to this device.':'There are no new items in this selection.':'My library  ·  '+n+(n===1?' item':' items')+' selected';
     $('error').textContent=plan?.full.length?'Free space for '+plan.full.join(', ')+' or deselect that category.':'';
     $('accept').disabled=!n||!!plan?.full.length;
     if(loading)for(const k of parts)choices[k].parentElement.querySelector('b').textContent='+'+plan.counts[k]
   }
   function build(){
     pick.hidden=bundle.hidden=loading;reset.hidden=!loading;
     $('accept').querySelector('span').textContent=loading?'Add to library':'Export kit';
     $('accept').setAttribute('aria-label',loading?'Add to library':'Export kit');
     list.replaceChildren();
     for(const [k,name] of Object.entries({brushes:'Saved brushes',palettes:'Color palettes',gradients:'Gradients',favorites:'Favorite brushes'})){
       const n=data[k].length,label=toggleLabel('',!!n,describe),icon=node('span');icon.innerHTML=ic(({brushes:'brush',palettes:'palette',gradients:'gradient',favorites:'star'})[k],19);
       const title=group('',node('strong','',name));
       if(n&&k!=='favorites')title.append(node('small','',data[k].map(s=>s.name).join(' · ')));
       label.append(icon,title,node('b','',String(n)));list.append(label);
       const check=label.querySelector('input');check.disabled=!n;check.dataset.kit=k;choices[k]=check
     }
     hint.textContent=loading?'Matching items are skipped. Name conflicts get a new name. Your existing presets are kept.':'Move presets between Windows and Android with a .sorakit file. Art and recent colors stay on this device.';
     describe()
   }
   file.onchange=async e=>{
     const f=e?.picked||file.files?.[0];if(!f)return;file.value='';
     try{const v=await parse(f);if(!root.isConnected||!dialog.open)return;data=v;loading=true;build()}
     catch(err){if(root.isConnected)$('error').textContent=err.message}
   };
   modal('Studio kit',root,'Export kit',async()=>{
     if(loading){if(commit(merge(data,selected())))toast('Studio kit added to your library');return true}
     const payload=payloadForSelection();
     const result=await Device.save(blob(payload),'Soratelier.sorakit',Device.desktop?'kit':false);
     if(!result)return false;
     toast('Studio kit exported');return true
   },null,extra);build()
 }
 return {open,merge,commit,read,pack,blob,parse,starter}
})();
