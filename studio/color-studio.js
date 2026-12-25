Object.assign(glyphs,{
 fx:'M4 17L17 4l3 3L7 20zM13 8l3 3M6 3v6M3 6h6m9 8v7m-3.5-3.5h7',
 crop:'M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14M15 9l6-6',
 clipboard:'M7 5H4v16h16V5h-3M8 3h8v5H8zM8 12h8m-8 4h6',
 kit:'M3 8h18v12H3zM8 8V5q0-1 1-1h6q1 0 1 1v3M3 13h18m-10-1v3h2v-3z',
 fillGap:'M3 16V5h7m4 0h7v11M3 20h18M9 12l3 3 3-3m-3 3V8'
});
const StudioUI=(()=>{
 function button(name,fn,id='',icon=''){return btn(icon,name,fn,id,name,'studioChoice',16)}
 function select(title,values,value,change,id=''){
   const s=node('select','studioSelect');s.id=id;s.title=title;s.setAttribute('aria-label',title);
   for(const pair of values){
     const [v,text]=Array.isArray(pair)?pair:[pair,pair];
     s.add(new Option(text,v))
   }
   s.value=value;s.onchange=()=>change(s.value);return s
 }
 function group(name,...kids){
   const a=node('div','studioGroup');if(name)a.append(node('h3','studioLabel',name));a.append(...kids);return a
 }
 function row(...kids){const a=node('div','studioRow');a.append(...kids);return a}
 function segmented(values,value,change){
   const a=node('div','segments');
   for(const [key,name] of values){
     const b=button(name,()=>{a.set(key);change(key)});b.dataset.key=key;a.append(b)
   }
   a.set=k=>{for(const b of a.children)b.setAttribute('aria-pressed',String(b.dataset.key===k))};
   a.set(value);return a
 }
 function drag(el,start,move,done){
   let pointer=null;el.style.touchAction='none';
   el.onpointerdown=e=>{
     if(pointer!==null||e.button!==0)return;
     if(start(e)===false)return;e.preventDefault();
     pointer=e.pointerId;el.setPointerCapture(pointer)
   };
   el.onpointermove=e=>{if(pointer===e.pointerId)move(e)};
   el.onlostpointercapture=e=>{if(e.pointerId!==pointer)return;pointer=null;done?.(e)}
 }
 function ink(label,initial,change){
   const swatch=btn('',label+' picker',()=>{wheel.hidden=!wheel.hidden},'','','paintChip');
   const hex=node('input','toneHex');hex.maxLength=7;hex.setAttribute('aria-label',label+' hex');hex.spellcheck=false;
   const choices=row(swatch,hex);
   const wheel=node('div','tonePicker');wheel.hidden=true;
   const box=node('div','toneBox'),dot=node('i'),hue=node('div','toneHue'),marker=node('i');
   box.append(dot);hue.append(marker);wheel.append(box,hue);const field=group('',choices,wheel);
   let current,h=0,s=1,v=1;
   function sync(c,fromWheel=false){
     current=c;
     if(!fromWheel){
       const [r,g,b]=hexToRGB(c).map(n=>n/255);v=Math.max(r,g,b);
       const d=v-Math.min(r,g,b);s=v?d/v:0;
       if(d)h=(((v===r?(g-b)/d:v===g?2+(b-r)/d:4+(r-g)/d)*60+360)%360)
     }
     swatch.style.background=c;swatch.style.color=(hexToRGB(c).reduce((a,x,i)=>a+x*[.21,.72,.07][i],0)>150?'#151839':'#fff');swatch.innerHTML=ic('drop',15);hex.value=c.toUpperCase();
     box.style.backgroundColor='hsl('+h+' 100% 50%)';dot.style.left=s*100+'%';dot.style.top=100-v*100+'%';marker.style.left=h/3.6+'%'
   }
   const set=(c,fromWheel=false)=>{sync(c,fromWheel);change(c)};
   hex.oninput=()=>{const c='#'+hex.value.trim().replace(/^#/,'');if(Gradients.goodColor(c))set(c)};
   hex.onchange=()=>{let a=hex.value.trim().replace(/^#/,'');if(a.length===3)a=a.split('').map(x=>x+x).join('');if(Gradients.goodColor('#'+a))set('#'+a);else sync(current)};
   for(const [name,c] of [['Foreground',color],['Background',secondary],['White','#ffffff'],['Black','#000000']]){
     const b=btn('',name,()=>set(c),'','','miniInk');b.style.background=c;choices.append(b)
   }
   for(const el of [box,hue]){
     const pick=e=>{
       const r=el.getBoundingClientRect(),x=clamp((e.clientX-r.left)/r.width);
       if(el===hue)h=x*359.99;else{s=x;v=1-clamp((e.clientY-r.top)/r.height)}
       set(fromHSV([h,s,v]),true)
     };
     drag(el,pick,pick)
   }
   field.sync=sync;sync(initial);return field
 }
 function onDismiss(root,release){
   // close events are queued. A previous modal can finish closing after
   // another one has already mounted inside this shared dialog.
   const dispose=()=>{
     if(root.isConnected&&dialog.open)return;
     dialog.removeEventListener('close',dispose);release()
   };
   dialog.addEventListener('close',dispose)
 }
 return {button,select,group,row,segmented,drag,ink,onDismiss}
})();
const ColorStudio=(()=>{
 const {group,row,button,select,segmented,drag,ink}=StudioUI;
 let copied=null;
 function bake(){
   if(!canStyle()||A().drawing||!LayerFX.active(A()))return;
   const c=copyCanvas(LayerFX.view(A()));
   structure(()=>{A().canvas=c;delete A().fx},costLayer()*2)
 }
 const copy=()=>{if(A().fx){copied=LayerFX.clean(A().fx);toast('Layer effects copied')}};
 function canStyle(){
   if(!P||gesture||busy)return false;
   if(A().folder){toast('Select an individual layer inside the folder.');return false}
   if(!LayerStack.accessible(A(),false)){toast('Unlock the layer and its folder first.');return false}
   return true
 }
 function setEffect(f){
   if(!canStyle())return;
   const next=LayerFX.any(f)?LayerFX.clean(f):null;
   if(JSON.stringify(next)===JSON.stringify(A().fx||null))return;
   structure(()=>{if(next)A().fx=next;else delete A().fx});
   if(LayerStack.isMask())LayerMasks.showOnly(false)
 }
 function paste(){if(copied)setEffect(copied)}
 function toggle(){if(A().fx)setEffect({...A().fx,enabled:!A().fx.enabled})}
 function editor(start,change,library){
   let stops=Gradients.copy(start),index=0,dragging=0;
   const wrap=node('div','rampEditor'),track=node('div','rampTrack'),bar=node('div','rampBar'),handle=node('div','rampKnobs');
   track.append(bar,handle);
   const strip=node('div','rampGallery');
   const picker=ink('Stop color',stops[0][1],c=>{stops[index][1]=c;refresh(false)});
   const opacity=slider('Opacity','stopOpacity',100,0,100,'%',n=>{stops[index][2]=n;refresh(false)});
   const pos=slider('Position','stopPosition',0,0,100,'%',n=>place(n));
   const tag=node('span','studioLabel');
   const remove=button('Remove',()=>{
     if(index<=0||index>=stops.length-1)return;stops.splice(index--,1);refresh()
   },'stopRemove','minus');
   const add=button('Add',()=>insert(),'stopAdd','plus');
   const flip=btn('swap','Reverse stops',()=>{index=stops.length-1-index;stops=Gradients.flip(stops);refresh()},'stopFlip','','studioChoice');
   const tools=row(tag,add,remove,flip);
   function choose(s,notify=true){stops=Gradients.copy(s);index=0;refresh(true,notify)}
   function insert(position){
     if(stops.length>=8)return;
     let best=0,left=0;
     for(let i=1;i<stops.length;i++){
       const gap=stops[i][0]-stops[i-1][0];
       if(gap>best){best=gap;left=stops[i-1][0]}
     }
     const n=position??Math.round(left+best/2);
     if(n<1||n>99||stops.some(x=>x[0]===n))return;
     const [r,g,b,a]=Gradients.sample(stops,n);index=stops.findIndex(k=>k[0]>n);
     stops.splice(index,0,[n,RGBhex(r,g,b),a]);refresh()
   }
   function place(n){
     if(index>0&&index<stops.length-1){
       stops[index][0]=clamp(Math.round(n),stops[index-1][0]+1,stops[index+1][0]-1);refresh(false)
     }
   }
   function refresh(focus=true,notify=true){
     bar.style.background=Gradients.swatch(stops);
     if(handle.childElementCount!==stops.length){
       handle.replaceChildren();stops.forEach((_,i)=>{
         const b=btn('','Select stop '+(i+1),(_,e)=>{if(e.detail===0){index=i;refresh(true,false)}},'','','rampStop');b.dataset.index=i;handle.append(b)
       })
     }
     [...handle.children].forEach((b,i)=>{
       b.style.left=stops[i][0]+'%';b.style.setProperty('--stop',stops[i][1]);b.setAttribute('aria-pressed',String(i===index))
     });
     const item=stops[index];tag.textContent='Stop '+(index+1)+' / '+stops.length;
     const p=pos.querySelector('input');p.sync(item[0]);remove.disabled=p.disabled=!index||index===stops.length-1;
     add.disabled=stops.length>=8;opacity.querySelector('input').sync(item[2]);if(focus)picker.sync(item[1]);
     if(notify)change(Gradients.copy(stops))
   }
   const percent=e=>{const b=track.getBoundingClientRect();return Math.round(100*clamp((e.clientX-b.left)/b.width))};
   drag(track,e=>{
     const b=e.target.closest('button'),n=percent(e);
     if(!b&&stops.length<8&&!stops.some(s=>s[0]===n))insert(n);
     else{
       index=b?+b.dataset.index:stops.map(s=>Math.abs(s[0]-n)).reduce((a,d,i)=>d<Math.abs(stops[a][0]-n)?i:a,0);
       refresh(true,false)
     }
     dragging=stops[index][0]-n
   },e=>place(percent(e)+dragging));
   function paintGallery(){
     strip.replaceChildren();
     for(const item of [...library,...Gradients.presets]){
       const b=btn('',item.name,()=>choose(item.stops),'','','rampSample');b.style.background=Gradients.swatch(item.stops);strip.append(b)
     }
   }
   paintGallery();refresh(true,false);
   wrap.append(strip,track,tools,picker,pos,opacity);wrap.choose=choose;wrap.gallery=paintGallery;
   wrap.stops=()=>Gradients.copy(stops);return wrap
 }
 function gradient(){
   const cfg={...Gradients.options},saved=Gradients.saved.slice();
   const root=node('div','gradientStudio');
   const segments=segmented([['linear','Linear'],['radial','Radial'],['mirror','Mirror'],['sweep','Sweep']],cfg.type,v=>{cfg.type=v;preview()});
   const demo=canvas(500,124);demo.className='gradientPreview';
   const pair=toggleLabel('Use current paint colors',!cfg.stops,v=>{
     cfg.stops=v?null:edit.stops();if(v)edit.choose(Gradients.pair(),false);preview()
   });
   const edit=editor(cfg.stops||Gradients.pair(),s=>{cfg.stops=s;pair.querySelector('input').checked=false;preview()},saved);
   const reverse=toggleLabel('Reverse',cfg.reverse,x=>{cfg.reverse=x;preview()});
   function preview(){
     const g=context(demo),t=cfg.type,a=t==='linear'?{x:0,y:62}:{x:250,y:62};
     g.clearRect(0,0,demo.width,demo.height);
     g.fillStyle=Gradients.make(g,a,t==='linear'?500:t==='radial'?163:250,0,{type:t,stops:Gradients.stopsFor(cfg)});
     g.fillRect(0,0,500,124)
   }
   const input=node('input','studioName');input.placeholder='Name a gradient';input.maxLength=40;
   input.setAttribute('aria-label','Gradient name');
   const library=node('div','rampSaved');
   const save=button('Save preset',()=>{
     const name=input.value.trim()||'Gradient '+(saved.length+1);
     if(saved.length>=Gradients.MAX){$('error').textContent='Remove a saved gradient first.';return}
     if(saved.some(s=>s.name.toLowerCase()===name.toLowerCase())){$('error').textContent='Choose a different name.';return}
     saved.unshift({name,stops:edit.stops()});input.value='';refresh()
   },'gradientSave','plus');
   input.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();e.stopPropagation();save.click()}};
   function refresh(){
     if($('error'))$('error').textContent='';edit.gallery();library.replaceChildren();
     for(const item of saved){
       const pick=button(item.name,()=>edit.choose(item.stops)),c=node('i');c.style.background=Gradients.swatch(item.stops);pick.prepend(c);
       const del=btn('trash','Remove '+item.name,()=>{saved.splice(saved.indexOf(item),1);refresh()});
       library.append(row(pick,del))
     }
   }
   root.append(demo,segments,row(pair,reverse),edit,row(input,save),library);
   preview();refresh();
   modal('Gradient studio',root,'Apply',()=>{Gradients.replace(saved);Gradients.set(cfg);options()})
 }
 function curves(f,src,change){
   let channel=0,index=0;
   const plot=canvas(520,312);plot.className='curvePlot';plot.id='curveGraph';
   const colors=['#564bda','#d94a62','#157e67','#3578d8'];
   const names=['RGB','Red','Green','Blue'];
   const segments=segmented(names.map((n,i)=>[String(i),n]),'0',n=>{channel=+n;index=0;draw()});
   const hist=names.map(()=>new Uint32Array(256));
   const data=context(src).getImageData(0,0,src.width,src.height).data;
   for(let i=0;i<data.length;i+=4)if(data[i+3]){
     hist[0][(data[i]*54+data[i+1]*183+data[i+2]*19)>>8]++;
     for(let j=0;j<3;j++)hist[j+1][data[i+j]]++
   }
   const info=node('span','studioLabel');
   const del=button('Remove',()=>{f.points[channel].splice(index,1);index=0;update()},'curveRemove','minus');
   const reset=button('Reset',()=>{f.points[channel]=LayerFX.line();index=0;update()},'curveReset','reset');
   const ix=x=>12+x*496/255,iy=y=>300-y*288/255;
   const g=context(plot);
   function draw(){
     const pts=f.points[channel],h=hist[channel],max=Math.log(1+Math.max(1,...h));
     const t=LayerFX.lut(pts);
     g.fillStyle='#f7f8fc';g.fillRect(0,0,520,312);
     g.fillStyle='#e2e3ee';
     for(let i=0;i<256;i++){const v=Math.log(1+h[i])/max*268;g.fillRect(ix(i),300-v,2,v)}
     g.strokeStyle='#d1d3e1';g.lineWidth=1.5;
     g.beginPath();for(let i=0;i<=4;i++){
       const n=255*i/4;g.moveTo(ix(n),12);g.lineTo(ix(n),300);g.moveTo(12,iy(n));g.lineTo(508,iy(n))
     }
     g.moveTo(12,300);g.lineTo(508,12);g.stroke();
     g.beginPath();for(let i=0;i<256;i++)g.lineTo(ix(i),iy(t[i]));
     g.strokeStyle=colors[channel];g.lineJoin='round';g.lineWidth=4;g.stroke();
     for(const [i,[x,y]] of pts.entries()){
       g.beginPath();g.arc(ix(x),iy(y),i===index?9:7,0,Math.PI*2);g.fillStyle=i===index?colors[channel]:'#fff';g.fill();g.stroke()
     }
     info.textContent=pts[index][0]+' → '+pts[index][1];del.disabled=!index||index===pts.length-1
   }
   function update(){draw();change()}
   function pos(e){
     const r=plot.getBoundingClientRect();
     return [clamp(Math.round(((e.clientX-r.left)*520/r.width-12)*255/496),0,255),clamp(Math.round((300-(e.clientY-r.top)*312/r.height)*255/288),0,255)]
   }
   drag(plot,e=>{
     const p=pos(e),pts=f.points[channel];
     let d=22,nearest=-1;
     pts.forEach(([x,y],i)=>{const v=Math.hypot(x-p[0],.62*(y-p[1]));if(v<=d){d=v;nearest=i}});
     if(nearest<0)nearest=pts.findIndex(([x])=>x===p[0]);
     if(nearest<0){
       if(pts.length>=12)return false;index=pts.findIndex(([x])=>x>p[0]);pts.splice(index,0,p);update()
     }else{index=nearest;draw()}
   },e=>{
     const [x,y]=pos(e),pts=f.points[channel];
     if(index&&index<pts.length-1)pts[index][0]=clamp(x,pts[index-1][0]+1,pts[index+1][0]-1);
     pts[index][1]=y;update()
   });
   draw();return group('',segments,plot,row(info,del,reset),node('small','studioNote','Tap the graph to add a point. Drag a point to change the tones.'))
 }
 function effects(){
   if(!canStyle())return;
   Frames.stop();flushPaint();
   const original=A(),project=P,idx=P.active;
   let f=original.fx?LayerFX.clean(original.fx):LayerFX.defaults();
   let tab=LayerFX.keys.find(k=>f[k].on)||'curve',before=false,only=!LayerStack.accessible(original),raf=0;
   const z=Math.min(1,780/Math.max(P.width,P.height),Math.sqrt(4400000/(P.width*P.height*Math.max(1,LayerStack.planes(P)))));
   const w=Math.max(1,Math.round(P.width*z)),h=Math.max(1,Math.round(P.height*z));
   const mini=c=>{const b=canvas(w,h),g=context(b);g.imageSmoothingQuality='high';g.drawImage(c,0,0,w,h);return b};
   const doc={...P,width:w,height:h,layers:P.layers.map((l,i)=>({...l,canvas:l.canvas&&mini(i===idx?l.canvas:LayerFX.view(l)),mask:l.mask&&mini(l.mask),fx:undefined}))};
   const src=doc.layers[idx].canvas,out=canvas(w,h),preview=canvas(w,h);preview.id='fxPreview';
   const root=node('div','fxStudio studioSplit'),stage=node('div','studioPreview'),image=node('div','studioImage');
   const controls=node('div','studioSettings'),tabs=node('div','fxTabs'),edit=node('div','fxSettings');
   const title=node('b','studioLayerName',original.name);
   const solo=toggleLabel('Layer only',only,x=>{only=x;queue()});
   const compare=button('Before',b=>{before=!before;b.setAttribute('aria-pressed',String(before));b.querySelector('span').textContent=before?'Show effects':'Before';queue()},'fxCompare','eye');
   let magnification=1,dx=0,dy=0,pan;
   const magnify=button('1×',()=>{magnification=magnification===1?2:magnification===2?4:1;dx=dy=0;position()},'fxZoom');
   magnify.title='Magnify preview, then drag to pan';magnify.setAttribute('aria-label','Magnify preview');
   const previewBar=row(solo,magnify,compare);
   function position(){
     const m=magnification,maxX=Math.max(0,(preview.offsetWidth*m-image.clientWidth)/2),maxY=Math.max(0,(preview.offsetHeight*m-image.clientHeight)/2);
     dx=clamp(dx,-maxX,maxX);dy=clamp(dy,-maxY,maxY);
     preview.style.transform='translate('+dx+'px,'+dy+'px) scale('+m+')';
     magnify.querySelector('span').textContent=m+'×';image.style.cursor=m>1?'grab':'zoom-in'
   }
   drag(image,e=>{
     pan=[e.clientX-dx,e.clientY-dy,e.clientX,e.clientY]
   },e=>{
     if(magnification===1)return;
     dx=e.clientX-pan[0];dy=e.clientY-pan[1];position()
   },e=>{if(magnification===1&&Math.hypot(pan[2]-e.clientX,pan[3]-e.clientY)<8)magnify.click()});
   const observer=new ResizeObserver(position);observer.observe(image);
   const master=toggleLabel('Effects',f.enabled,x=>{f.enabled=x;queue()});
   const preset=select('Layer style',[['','Quick styles'],...['Sticker','Dusk','Film','Lantern','Neon','Noir']],'',name=>{
     if(!name)return;
     f=LayerFX.style(name);tab=LayerFX.keys.find(k=>f[k].on);preset.value='';build()
   },'fxStyle');
   const clear=btn('reset','Remove all layer effects',()=>{f=LayerFX.defaults();build()},'fxClear','','studioChoice');
   image.append(preview);stage.append(title,image,previewBar);
   controls.append(row(master,preset,clear),tabs,edit);
   root.append(stage,controls);
   function paint(){
     raf=0;if(!root.isConnected)return;
     doc.layers[idx].canvas=before||!f.enabled||!LayerFX.any(f)?src:LayerFX.render(src,LayerFX.scaled(f,z),out);
     if(only){const g=context(preview);g.clearRect(0,0,w,h);g.drawImage(doc.layers[idx].canvas,0,0)}
     else compositeProject(doc,preview);
     preview.classList.toggle('before',before)
   }
   function queue(){if(!raf)raf=requestAnimationFrame(paint)}
   function flags(){
     master.querySelector('input').checked=f.enabled;
     for(const b of tabs.children){
       b.setAttribute('aria-pressed',String(tab===b.dataset.fx));b.classList.toggle('hasEffect',f[b.dataset.fx].on)
     }
   }
   for(const k of LayerFX.keys){
     const b=button(LayerFX.names[k],()=>{tab=k;build()});b.dataset.fx=k;tabs.append(b)
   }
   function build(){
     const setting=f[tab],name=LayerFX.names[tab];
     const enable=toggleLabel(name,setting.on,v=>{setting.on=v;if(v)f.enabled=true;flags();queue()});
     enable.querySelector('input').id='fxOn';
     const change=()=>{
       setting.on=f.enabled=true;enable.querySelector('input').checked=true;
       if(before)compare.click();flags();queue()
     };
     edit.replaceChildren(row(enable,btn('reset','Reset '+name,()=>{f[tab]=LayerFX.defaults()[tab];build()},'fxReset','','studioChoice',16)));
     if(tab==='curve')edit.append(curves(setting,src,change));
     if(tab==='map')edit.append(editor(setting.stops,s=>{setting.stops=s;change()},Gradients.saved));
     if(setting.color)edit.append(ink(name+' color',setting.color,c=>{setting.color=c;change()}));
     const fields={width:['Width',' px'],radius:['Softness',' px'],x:['Horizontal',' px'],y:['Vertical',' px'],size:['Dot pitch',' px'],angle:['Angle','°'],amount:[tab==='screen'||tab==='map'?'Strength':'Opacity','%']};
     for(const [prop,[text,unit]] of Object.entries(fields))if(prop in setting){
       edit.append(slider(text,'fx-'+prop,setting[prop],...LayerFX.ranges[prop],unit,v=>{setting[prop]=v;change()}))
     }
     if(tab==='screen')edit.append(toggleLabel('Transparent paper',setting.clear,v=>{setting.clear=v;change()}));
     flags();queue()
   }
   modal('Layer effects',root,'Apply',()=>{
     if(P!==project||A()!==original)throw Error('Select the layer again.');
     setEffect(f)
   });
   build();
   StudioUI.onDismiss(root,()=>{
     observer.disconnect();if(raf)cancelAnimationFrame(raf);
     for(const l of doc.layers){if(l.canvas)l.canvas.width=1;if(l.mask)l.mask.width=1}
     src.width=out.width=preview.width=1
   })
 }
 return {effects,gradient,toggle,copy,paste,bake,hasCopy:()=>!!copied}
})();
