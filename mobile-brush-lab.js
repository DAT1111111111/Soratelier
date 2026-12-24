/* A stamp is a 160 by 160 coverage map. The same TipLab sampler powers the
   drawing, library, test pad and the portable brush profile. */
async function saveBrushPackage(blob,name){return Device.save(blob,name)}
const BrushLab=(()=>{
 const N=TipLab.stampSize;
 const defaults=()=>({size:56,opacity:1,hardness:1,smoothing:.12,spacing:.82,angle:0,scatter:0,follow:false,
   pressureMin:.32,pressureCurve:.86,rotationJitter:0,sizeJitter:0,inkJitter:0});
 const fields=[
   ['size','Size',1,350,' px',1],['opacity','Opacity',1,100,'%',100],
   ['spacing','Spacing',2,200,'%',100],['angle','Angle',-180,180,'°',1],
   ['scatter','Scatter',0,100,'%',100],['rotationJitter','Angle variation',0,180,'°',1],
   ['sizeJitter','Size variation',0,95,'%',100],['inkJitter','Ink variation',0,100,'%',100],
   ['hardness','Hardness',0,100,'%',100],['smoothing','Stabilizer',0,100,'%',100],
   ['pressureMin','Minimum size',0,100,'%',100],['pressureCurve','Pressure curve',25,250,'%',100]
 ];
 function settings(input){
   const s=defaults();
   for(const [key,,low,high,,scale] of fields)if(Number.isFinite(input?.[key]))s[key]=clamp(input[key],low/scale,high/scale);
   s.follow=!!input?.follow;return s
 }
 function encode(alpha){
   let raw='';for(let i=0;i<alpha.length;i+=4096)raw+=String.fromCharCode(...alpha.subarray(i,i+4096));
   return btoa(raw)
 }
 function parse(text){
   const v=JSON.parse(text);
   if(!v||v.format!=='soratelier-brush'||v.version!==1||typeof v.name!=='string'||!v.name.trim()||v.name.length>48||!v.settings||!TipLab.decodeStamp(v.settings.stamp))throw Error('Choose a valid Soratelier brush file.');
   return {name:v.name.trim(),pressure:v.pressure!==false,settings:{...settings(v.settings),stamp:v.settings.stamp}}
 }
 function unique(seed){
   const used=n=>customBrushes.some(e=>e.name.toLowerCase()===n.toLowerCase());
   let name=seed.slice(0,32),i=2;while(used(name))name=seed.slice(0,26)+' '+i++;return name
 }
 function stampFrom(c){
   const d=context(c).getImageData(0,0,N,N).data,a=new Uint8Array(N*N);
   for(let i=0;i<a.length;i++)a[i]=d[i*4+3];return a
 }
 function put(c,a){
   const g=context(c),im=g.createImageData(N,N),d=im.data;
   for(let i=0,k=0;i<a.length;i++,k+=4){d[k]=46;d[k+1]=47;d[k+2]=85;d[k+3]=a[i]}
   g.putImageData(im,0,0)
 }
 function fit(c){
   const a=stampFrom(c);let l=N,t=N,r=0,b=0;
   for(let y=0,i=0;y<N;y++)for(let x=0;x<N;x++,i++)if(a[i]>1){
     l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)
   }
   if(r<l||b<t)return;
   const w=r-l+1,h=b-t+1,s=(N-8)/Math.max(w,h),old=copyCanvas(c),g=context(c);
   g.clearRect(0,0,N,N);g.imageSmoothingQuality='high';g.drawImage(old,l,t,w,h,(N-w*s)/2,(N-h*s)/2,w*s,h*s)
 }
 function builtIn(c,kind){
   const g=context(c);g.save();g.clearRect(0,0,N,N);g.translate(N/2,N/2);g.scale(N/160,N/160);
   g.fillStyle=g.strokeStyle='#2e2f55';g.lineCap='round';g.lineJoin='round';g.beginPath();
   if(kind==='petal'){
     for(let i=0;i<6;i++){g.beginPath();g.ellipse(0,-41,15,32,0,0,Math.PI*2);g.fill();g.rotate(Math.PI/3)}
   }else if(kind==='spark'){
     for(let i=0;i<4;i++){g.moveTo(0,76);g.bezierCurveTo(7,13,13,7,76,0);g.lineTo(0,0);g.closePath();g.rotate(Math.PI/2)}g.fill()
   }else if(kind==='bristle'){
     for(let x=-65;x<76;x+=10){
       g.lineWidth=2+(x+100)%4;g.beginPath();const a=Math.sqrt(72**2-Math.min(x*x,70*70))*.55;
       g.moveTo(x,-a);g.quadraticCurveTo(x+7,0,x-5,a);g.stroke()
     }
   }else if(kind==='round'){
     g.arc(0,0,72,0,Math.PI*2);g.fill()
   }else if(kind==='leaf'){
     g.moveTo(-52,62);g.bezierCurveTo(-75,-16,-5,-47,54,-68);g.bezierCurveTo(45,11,28,54,-52,62);g.fill();
     g.globalCompositeOperation='destination-out';g.lineWidth=4;g.beginPath();g.moveTo(-56,63);g.quadraticCurveTo(-6,2,31,-35);g.stroke()
   }
   g.restore()
 }
 function imageTip(c,raw,mode){
   const g=context(c);g.clearRect(0,0,N,N);
   // Crop at source resolution so a small mark on a large canvas keeps its shape.
   const W=raw.width,H=raw.height;
   let l=W,r=-1,t=H,b=-1;
   for(let y=0;y<H;y+=128){
     const rows=Math.min(128,H-y),data=context(raw).getImageData(0,y,W,rows).data;
     for(let j=0,k=0;j<rows;j++)for(let x=0;x<W;x++,k+=4){
       const a=data[k+3];if(!a)continue;
       if(mode!=='alpha'){
         const ink=LayerMasks.luminance(data,k);
         if(!(mode==='dark'?a-ink:ink))continue
       }
       if(x<l)l=x;if(x>r)r=x;if(j+y<t)t=j+y;if(j+y>b)b=j+y
     }
   }
   if(r<0)return false;
   const sw=r-l+1,sh=b-t+1,s=(N-8)/Math.max(sw,sh),w=sw*s,h=sh*s;
   g.imageSmoothingQuality='high';g.drawImage(raw,l,t,sw,sh,(N-w)/2,(N-h)/2,w,h);
   const d=g.getImageData(0,0,N,N).data,a=new Uint8Array(N*N);
   for(let i=0,k=0;i<a.length;i++,k+=4){
     const m=LayerMasks.luminance(d,k);
     a[i]=mode==='alpha'?d[k+3]:mode==='light'?m:d[k+3]-m
   }
   put(c,a);if(a.some(x=>x>0))fit(c);return !!a.some(x=>x>0)
 }
 function open(existing=null){
   if(!P||busy||gesture||Workshop.current)return;
   const root=node('div','brushDesigner');root.id='brushStudio';
   root.innerHTML='<div class="tipColumn"><div class="labLine"><h3>Brush tip</h3><div id="tipHistory"></div></div>'+
     '<div class="tipBoard"></div><div id="tipTools" class="labLine"></div><div id="tipSource"></div>'+
     '<div id="tipImports"></div><select id="tipRead" aria-label="Read tip from image" hidden><option value="alpha">Transparency</option><option value="dark">Dark on light</option><option value="light">Light on dark</option></select></div>'+
     '<div class="strokeColumn"><div class="labLine"><h3>Test pad</h3><div id="testTools"></div></div><div class="padStage"></div>'+
     '<div id="tipNameRow"><label for="tipName">Brush name</label><input id="tipName" type="text" maxlength="32" autocomplete="off" spellcheck="false"></div>'+
     '<div class="segments" id="tipTabs"></div><div id="tipKnobs"></div><div id="tipSwitches"></div></div>';
   const $r=id=>root.querySelector('#'+id);
   const tip=canvas(N,N),pad=canvas(860,260);tip.id='tipDrawing';pad.id='tipTest';
   tip.setAttribute('aria-label','Draw the brush tip');pad.setAttribute('aria-label','Draw a test stroke');
   root.querySelector('.tipBoard').append(tip);root.querySelector('.padStage').append(pad);
   const name=$r('tipName'),read=$r('tipRead'),knobs=$r('tipKnobs'),tabs=$r('tipTabs'),switches=$r('tipSwitches');
   const editingActive=existing&&existing.id===customId&&tool==='brush';
   let s=settings(editingActive?brush():existing?.settings),usePressure=editingActive?pressure:existing?.pressure!==false;
   let pen=17,erase=false,history=[],writing=null,testing=null,source=null,job=0,stampDirty=true,alpha=null,section=0,anim=0,strokes=[],auto=true,live=true;
   const warn=msg=>{if(live&&root.isConnected&&$('error'))$('error').textContent=msg||''};
   name.value=existing?existing.name:unique('My stamp');
   if(existing)put(tip,TipLab.decodeStamp(existing.settings.stamp));else builtIn(tip,'petal');
   function current(){if(stampDirty||!alpha){alpha=stampFrom(tip);stampDirty=false}return alpha}
   function params(k){
     return {...s,stamp:current(),color:'#5145c4',tool:'brush',preset:'pen',seed:1594+k,pressure:usePressure,arms:[{a:1,b:0,c:0,d:1,e:0,f:0}]}
   }
   function simulate(){
     const path=[];
     for(let i=0;i<=165;i++){
       const u=i/165;
       path.push({x:64+u*(pad.width-128),y:pad.height*(.5+.208*Math.cos(u*7.4+.35)),p:.22+.78*Math.sin(Math.PI*u)**.7,pen:true,t:i*4})
     }
     return [path]
   }
   const penEngine=new InkEngine(pad.width,pad.height);
   function redraw(){
     anim=0;if(!live)return;
     if(testing){testing.refresh=true;return}
     const g=context(pad);g.clearRect(0,0,pad.width,pad.height);
     if(!current().some(Boolean))return;
     let i=0;
     for(const points of auto?simulate():strokes){
       if(!points.length)continue;
       penEngine.begin(g,params(i++),points[0]);
       for(let j=1;j<points.length;j++)penEngine.move(points[j],j%9!==0);
       penEngine.end()
     }
   }
   function preview(){if(!anim)anim=requestAnimationFrame(redraw)}
   function modified(){stampDirty=true;warn('');preview()}
   function push(){
     if(history.length>=24)history.shift();history.push(context(tip).getImageData(0,0,N,N));
     $r('undoTip').disabled=false
   }
   function undo(){
     if(!history.length)return;context(tip).putImageData(history.pop(),0,0);$r('undoTip').disabled=!history.length;modified()
   }
   function sample(e,c){
     const r=c.getBoundingClientRect(),pen=e.pointerType==='pen';return {x:(e.clientX-r.left)*c.width/r.width,y:(e.clientY-r.top)*c.height/r.height,p:pen?clamp(e.pressure,.04,1):1,pen,t:e.timeStamp}
   }
   function line(a,b){
     const g=context(tip);g.save();g.lineWidth=pen*(a.pen?.2+.8*a.p:1);g.strokeStyle=g.fillStyle='#2e2f55';
     g.lineCap='round';g.globalCompositeOperation=erase?'destination-out':'source-over';g.beginPath();
     if(Math.hypot(b.x-a.x,b.y-a.y)<.01){g.arc(a.x,a.y,g.lineWidth/2,0,Math.PI*2);g.fill()}
     else{g.moveTo(a.x,a.y);g.lineTo(b.x,b.y);g.stroke()}g.restore();modified()
   }
   tip.onpointerdown=e=>{
     if(writing||e.button!==0)return;e.preventDefault();tip.setPointerCapture(e.pointerId);push();
     const a=sample(e,tip);writing={id:e.pointerId,last:a};line(a,a)
   };
   tip.onpointermove=e=>{
     if(writing?.id!==e.pointerId)return;const p=sample(e,tip);line(writing.last,p);writing.last=p
   };
   tip.onpointerup=tip.onpointercancel=tip.onlostpointercapture=e=>{if(writing?.id===e.pointerId)writing=null};
   pad.onpointerdown=e=>{
     if(testing||e.button!==0)return;e.preventDefault();pad.setPointerCapture(e.pointerId);
     const reset=auto||strokes.length>=10||anim;
     auto=false;if(strokes.length>=10)strokes.shift();
     if(reset){cancelAnimationFrame(anim);redraw()}
     const path=[sample(e,pad)],ink=current().some(Boolean);
     if(ink)penEngine.begin(context(pad),params(strokes.length),path[0]);
     strokes.push(path);testing={id:e.pointerId,path,ink}
   };
   pad.onpointermove=e=>{
     if(testing?.id!==e.pointerId||testing.path.length>=1024)return;
     const point=sample(e,pad);testing.path.push(point);
     if(testing.ink)penEngine.move(point)
   };
   pad.onpointerup=pad.onpointercancel=pad.onlostpointercapture=e=>{
     if(testing?.id!==e.pointerId)return;
     if(testing.ink)penEngine.end();
     if(testing.refresh)preview();testing=null
   };
   $r('tipHistory').append(btn('undo','Undo tip edit',undo,'undoTip','','',16),btn('fit','Fit drawing to tip',()=>{push();fit(tip);modified()},'fitTip','','',16),btn('trash','Clear tip',()=>{push();context(tip).clearRect(0,0,N,N);modified()},'clearTip','','',16));
   $r('undoTip').disabled=true;
   const draw=btn('brush','Draw tip',()=>toolMode(false),'drawTip','','',17),rub=btn('eraser','Erase tip',()=>toolMode(true),'eraseTip','','',17);
   function toolMode(v){erase=v;draw.setAttribute('aria-pressed',!v);rub.setAttribute('aria-pressed',v)}
   toolMode(false);$r('tipTools').append(draw,rub,slider('Pen','tipPen',pen,1,85,'',n=>pen=n));
   for(const k of ['round','petal','spark','bristle','leaf']){
     const b=btn('','Use '+k+' shape',()=>{push();builtIn(tip,k);read.hidden=true;modified()},'shape-'+k,'','shapeChoice');
     const mini=canvas(N,N);builtIn(mini,k);b.append(mini);$r('tipSource').append(b)
   }
   function loadRaw(c){
     const temp=canvas(N,N),g=context(temp);g.drawImage(c,0,0,N,N);
     const src=g.getImageData(0,0,N,N).data;
     let hasAir=false;for(let k=3;k<src.length;k+=4)if(src[k]<245){hasAir=true;break}
     source=c;read.value=hasAir?'alpha':'dark';read.hidden=false;read.onchange()
   }
   read.onchange=()=>{
     if(!source)return;
     push();const ok=imageTip(tip,source,read.value);modified();
     if(!ok)warn('No visible ink. Try another image mode or draw on the tip.')
   };
   const file=node('input');file.type='file';file.id='tipFile';file.hidden=true;
   file.accept='.sorabrush,image/png,image/jpeg,image/webp,image/bmp';
   file.onchange=async e=>{
     const f=e?.picked||file.files?.[0];if(!f)return;file.value='';const ticket=++job;
     try{
       if(/\.sorabrush$/i.test(f.name)){
         if(f.size>128*1024)throw Error('The brush file is too large.');
         const b=parse(await f.text());if(!live||ticket!==job)return;
         push();s=settings(b.settings);usePressure=b.pressure;
         put(tip,TipLab.decodeStamp(b.settings.stamp));read.hidden=true;name.value=unique(b.name);
         controls();modified();return
       }
       if(f.size>36*1024*1024||!(/\.(png|jpe?g|webp|bmp)$/i.test(f.name)||/^image\/(png|jpeg|webp|bmp)$/.test(f.type)))throw Error('Choose a PNG, JPEG, WebP, BMP or .sorabrush file.');
       const image=await createImageBitmap(f);
       try{
         if(!live||ticket!==job)return;
         const z=Math.min(1,1200/Math.max(image.width,image.height)),c=canvas(Math.max(1,Math.round(image.width*z)),Math.max(1,Math.round(image.height*z)));
         const g=context(c);g.imageSmoothingQuality='high';g.drawImage(image,0,0,c.width,c.height);loadRaw(c)
       }finally{image.close()}
     }catch(err){warn(err instanceof SyntaxError?'This is not a valid .sorabrush file.':err.message)}
   };
   function sampleArtwork(merged){
     job++;
     const c=merged?compositeProject({...P,background:null}):LayerStack.raw();
     loadRaw(sel?Marquee.extract(c,sel):c)
   }
   const sourceButton=btn('select',sel?'Use selection on this layer':'Use this layer',()=>sampleArtwork(false),'tipFromLayer',sel?'Selection':'Layer','outline',15);
   const mergedButton=btn('layers',sel?'Use visible artwork in selection':'Use visible artwork without paper',()=>sampleArtwork(true),'tipFromVisible','Merged','outline',15);
   $r('tipImports').append(sourceButton,mergedButton,btn('folder','Load image or brush file',()=>Device.pick('brush',file),'tipLoad','File…','outline',15),file);
   $r('testTools').append(btn('reset','Sample stroke',()=>{strokes=[];auto=true;preview()},'padSample','Sample','',14),btn('x','Clear test pad',()=>{strokes=[];auto=false;preview()},'padClear','Clear','',14));
   const labels=['Brush','Variation','Pressure'];
   function controls(){
     knobs.replaceChildren();switches.replaceChildren();
     const sets=[['size','opacity','spacing','angle','hardness','smoothing'],['scatter','rotationJitter','sizeJitter','inkJitter'],['pressureMin','pressureCurve']];
     for(const k of sets[section]){
       const [key,title,min,max,suffix,scale]=fields.find(v=>v[0]===k);
       knobs.append(slider(title,'lab-'+key,Math.round(s[key]*scale),min,max,suffix,v=>{s[key]=v/scale;preview()}))
     }
     for(const [i,button] of [...tabs.children].entries())button.setAttribute('aria-pressed',i===section);
     const follow=toggleLabel('Turn with stroke',s.follow,v=>{s.follow=v;preview()});
     follow.querySelector('input').id='lab-follow';
     const pressureBox=toggleLabel('Pen pressure',usePressure,v=>{usePressure=v;preview()});
     pressureBox.querySelector('input').id='lab-pressure';
     switches.append(follow,pressureBox)
   }
   for(const [i,label] of labels.entries())tabs.append(btn('',label,()=>{section=i;controls()},'labTab'+i,label));
   controls();
   function profile(){
     const label=name.value.trim();if(!label)throw Error('Name this brush before saving.');
     if(!current().some(x=>x>0))throw Error('Draw or load a brush tip before saving.');
     return {name:label,settings:{...settings(s),stamp:encode(current())},pressure:usePressure}
   }
   function saveProfile(copy=false){
     const b=profile(),replacing=!!existing&&!copy;
     if(!replacing&&customBrushes.length>=32)throw Error('The library holds 32 saved brushes. Export a brush file or remove an unused brush.');
     if(copy)b.name=unique(b.name);
     if(customBrushes.some(c=>(!replacing||c.id!==existing.id)&&c.name.toLowerCase()===b.name.toLowerCase()))throw Error('That brush name is already in use.');
     const entry={...b,kind:'pen',id:replacing?existing.id:Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,7)};
     if(replacing)customBrushes=customBrushes.map(c=>c.id===entry.id?entry:c);else customBrushes.unshift(entry);
     previewCache.clear();const stored=persistBrushes();lastShelf='Saved';choosePreset(entry.kind,entry);
     if(stored)toast('Saved '+entry.name+' in Brush library · Saved')
   }
   const exportBtn=btn('export','Export brush file',async b=>{
     try{
       const v=profile(),data=JSON.stringify({format:'soratelier-brush',version:1,...v});
       const filename=v.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_')+'.sorabrush';
       b.disabled=true;warn('');
       if(await saveBrushPackage(new Blob([data],{type:'application/octet-stream'}),filename))toast('Brush file exported')
     }catch(err){warn(err.message)}finally{b.disabled=false}
   },'exportBrush','Export brush','outline',15);
   modal(existing?'Edit brush':'Create brush',root,existing?'Save changes':'Save brush',()=>saveProfile(),null,exportBtn);
   if(existing){
     const copy=btn('duplicate','Save as copy',()=>{try{saveProfile(true);dialog.close()}catch(err){warn(err.message)}},'copyBrush','Save copy','outline',15);
     exportBtn.after(copy)
   }
   dialog.addEventListener('close',()=>{live=false;job++;cancelAnimationFrame(anim);source=null;history=[];strokes=[]},{once:true});
   dialog.onkeydown=e=>{
     if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==='z'&&e.target!==name){e.preventDefault();undo()}
     else if(e.key==='Enter'&&e.target===name){e.preventDefault();$('accept').click()}
   };
   preview()
 }
 return {open,parse,encode,stampFrom,imageTip,builtIn}
})();
