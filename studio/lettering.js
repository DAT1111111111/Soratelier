/* Text remains Unicode and editable. Font metrics and wrapping are recalculated
   at the requested size, independently of the visible canvas zoom. */
const Lettering=(()=>{
 const fonts=['Segoe UI','Arial','Arial Black','Calibri','Cambria','Georgia','Times New Roman','Comic Sans MS','Impact','Trebuchet MS','Courier New','Consolas','Verdana','Tahoma','Bahnschrift','Palatino Linotype','Yu Gothic','Meiryo','Malgun Gothic'];
 const measuring=document.createElement('canvas').getContext('2d');
 const cache=new WeakMap();
 function typography(g,o){
   // Keep generic Android families generic and use a Windows fallback for
   // named mobile typefaces when editing text on a different computer.
   const aliases={'Roboto':'"Segoe UI"','sans-serif-light':'"Segoe UI Light"','sans-serif-medium':'"Segoe UI Semibold"','sans-serif-black':'"Arial Black"','sans-serif-condensed':'"Arial Narrow"','sans-serif-smallcaps':'"Segoe UI"'};
   const family=/^(serif|monospace|sans-serif|cursive|fantasy|system-ui)$/i.test(o.face)?o.face:'"'+o.face+'"'+(Object.hasOwn(aliases,o.face)?', '+aliases[o.face]:'');
   g.font=(o.italic?'italic ':'')+(o.bold?'bold ':'')+o.size+'px '+family+', sans-serif';
   if('letterSpacing' in g)g.letterSpacing=o.tracking+'px';
   g.textBaseline='middle';g.textAlign='left';g.direction='inherit'
 }
 function layout(o){
   if(cache.has(o))return cache.get(o);
   const g=measuring;typography(g,o);
   const lines=[],measure=t=>g.measureText(t).width;
   function wrap(text){
     if(!o.wrap||measure(text)<=o.wrap){lines.push(text);return}
     let line='';
     for(const term of text.match(/\s+|[^\s]+/gu)||[]){
       if(line&&measure(line+term)>o.wrap){lines.push(line.trimEnd());line=''}
       if(!line&&/^\s+$/.test(term))continue;
       if(measure(term)>o.wrap){
         const pieces=typeof Intl.Segmenter==='function'?[...new Intl.Segmenter(undefined,{granularity:'grapheme'}).segment(term)].map(s=>s.segment):Array.from(term);
         for(const ch of pieces){
           if(line&&measure(line+ch)>o.wrap){lines.push(line);line=''}
           line+=ch
         }
       }else line+=term
     }
     if(line||!lines.length)lines.push(line.trimEnd())
   }
   for(const t of o.text.replace(/\r\n?/g,'\n').split('\n'))wrap(t);
   const widths=lines.map(measure),line=o.size*o.leading;
   const w=Math.max(o.wrap||1,...widths),h=Math.max(o.size,o.size+(lines.length-1)*line);
   const balloon=o.balloon!=='none',pad=(balloon?o.pad:0)+o.outline+o.size*.07;
   const W=(w+pad*2)*(o.balloon==='oval'?1.26:1),H=(h+pad*2)*(o.balloon==='oval'?1.24:1);
   const frame={x:-W/2,y:-H/2,w:W,h:H},x0=-w/2;
   const results={lines:lines.map((s,i)=>({s,y:(i-(lines.length-1)/2)*line,x:x0+(w-widths[i])*({left:0,center:.5,right:1})[o.align],width:widths[i]})),frame};
   cache.set(o,results);return results
 }
 const hasTail=o=>o.balloon==='speech'||o.balloon==='oval';
 function tail(o){
   const r=layout(o).frame;
   return {x:r.w*o.tailX,y:r.h*o.tailY}
 }
 function bounds(o,withTail=false){
   const r=layout(o).frame,pts=Geometry.corners(r);
   if(withTail&&hasTail(o))pts.push(tail(o));
   return Geometry.box(pts,o.balloon==='none'?0:o.edge)
 }
 function bubble(o,body=new Path2D(),tip=new Path2D()){
     const {frame:r}=layout(o);
     if(o.balloon==='oval')body.ellipse(0,0,r.w/2,r.h/2,0,0,Math.PI*2);
     else body.roundRect(r.x,r.y,r.w,r.h,o.balloon==='caption'?0:Math.min(r.h*.32,r.w*.32,o.size*.9));
     const tailOn=hasTail(o);
     if(tailOn){
       const t=tail(o),u=t.x/(r.w/2),v=t.y/(r.h/2);
       const d=o.balloon==='oval'?Math.hypot(u,v):Math.max(Math.abs(u),Math.abs(v));
       const k=.61/Math.max(.01,d),cx=t.x*k,cy=t.y*k;
       const m=Math.max(.01,Math.hypot(t.x,t.y)),size=Math.min(r.w,r.h)*.2;
       const a=-t.y/m*size,b=t.x/m*size;
       tip.moveTo(cx+a,cy+b);tip.lineTo(cx-a,cy-b);tip.lineTo(t.x,t.y);tip.closePath()
     }
     return {body,tip,tailOn}
 }
 function draw(g,o){
   const {lines}=layout(o);typography(g,o);
   g.lineJoin='round';g.lineCap='round';
   if(o.balloon!=='none'){
     const {body,tip,tailOn}=bubble(o);
     if(o.edge){g.strokeStyle=o.edgeColor;g.lineWidth=o.edge*2;g.stroke(body);if(tailOn)g.stroke(tip)}
     g.fillStyle=o.paper;g.fill(body);if(tailOn)g.fill(tip)
   }
   g.fillStyle=o.fill;g.strokeStyle=o.stroke;g.lineWidth=2*o.outline||1;
   for(const a of lines){
     if(o.outline)g.strokeText(a.s,a.x,a.y);
     g.fillText(a.s,a.x,a.y);
     if(o.underline)g.fillRect(a.x,a.y+o.size*.49,a.width,Math.max(.6,o.size/18))
   }
 }
 function initial(at,balloon,doc=P){
   const size=clamp(Math.round(Math.min(doc.width,doc.height*1.4)/24),12,140);
   return {type:'text',matrix:Geometry.translate(at.x,at.y),text:'',size,face:'Segoe UI',bold:balloon!=='none',italic:false,underline:false,align:'center',tracking:0,leading:1.22,wrap:0,
     fill:color,stroke:'#ffffff',outline:0,opacity:1,balloon,edgeColor:'#1b223b',paper:'#ffffff',edge:Math.max(1,Math.round(size*.06)),
     pad:Math.round(size*.45),tailX:.31,tailY:.94}
 }
 const title=o=>o.text.trim().replace(/\s+/g,' ').slice(0,44);
 function open(at,existing=null,balloon='none'){
   if(gesture||busy||Workshop.current||dialog.open)return;
   if(existing?!ArtTools.writable():!moreLayer())return;
   const orig=existing||initial(at,balloon),form=node('div','typeDesigner');form.id='typeDesigner';
   form.innerHTML='<section><label for="words" class="artLabel">Text</label><textarea id="words" rows="4" maxlength="4096" spellcheck="true" placeholder="Type here…" aria-label="Text"></textarea>'+
    '<div class="typePreview"><canvas width="820" height="430" id="typeSample" aria-label="Text preview"></canvas></div><div id="textMeasure"></div>'+
    '<p class="note">Drag the lettering to move it. Click the text again to edit. Drag the gold point to position a speech tail.</p></section>'+
    '<section id="typestyle"></section>';
   const panel=form.querySelector('#typestyle'),words=form.querySelector('#words'),preview=form.querySelector('#typeSample');
   const controls={};words.value=orig.text;
   function row(...elements){const r=node('div','typeRow');r.append(...elements);panel.append(r);return r}
   function f(label,key,kind='text',min=0,max=1000,step=1){
     const l=node('label','field',label),field=node(Array.isArray(kind)?'select':'input');
     field.id=key==='size'?'fontSize':key==='face'?'font':key==='paper'?'balloonPaper':key;
     if(Array.isArray(kind))for(const [v,s] of kind)field.add(new Option(s,v));
     else{
       field.type=kind;
       if(kind==='number')Object.assign(field,{min,max,step});
       if(kind==='checkbox'){l.className='typeCheck';l.prepend(field);field.checked=orig[key]}
     }
     controls[key]=field;
     if(kind!=='checkbox'){field.value=orig[key];l.append(field)}
     field.setAttribute('aria-label',label);
     if(key==='face'){
       field.maxLength=80;field.setAttribute('list','typeFaces');
       const list=node('datalist');list.id='typeFaces';for(const name of fonts)list.append(new Option(name,name));l.append(list)
     }
     return l
   }
   row(f('Typeface','face'),f('Size · px','size','number',4,1600,.5));
   row(f('Bold','bold','checkbox'),f('Italic','italic','checkbox'),f('Underline','underline','checkbox'));
   row(f('Align','align',[['left','Left'],['center','Center'],['right','Right']]),f('Wrap · px (0 off)','wrap','number',0,32768));
   row(f('Line height','leading','number',.5,5,.05),f('Letter spacing','tracking','number',-50,500,.5));
   row(f('Ink','fill','color'),f('Outline','stroke','color'),f('Width · px','outline','number',0,180,.5));
   row(f('Balloon','balloon',[['none','Text only'],['speech','Speech'],['oval','Oval speech'],['caption','Caption']]),f('Padding','pad','number',0,1000));
   const bubble=row(f('Paper','paper','color'),f('Border','edgeColor','color'),f('Width · px','edge','number',0,180,.5));
   function collect(strict=false){
     const o={...orig,text:words.value};
     for(const [k,c] of Object.entries(controls)){
       if(c.type==='number'){
         const value=c.valueAsNumber;
         if(strict&&(!Number.isFinite(value)||value<+c.min||value>+c.max))throw Error(c.getAttribute('aria-label')+' must be between '+c.min+' and '+c.max+'.');
         o[k]=clamp(Number.isFinite(value)?value:orig[k],+c.min,+c.max)
       }else o[k]=c.type==='checkbox'?c.checked:c.value
     }
     o.face=o.face.trim();
     if(!/^[\p{L}\p{N}\p{M} ._()-]{1,80}$/u.test(o.face)){
       if(strict)throw Error('Enter an installed typeface name.');o.face='Segoe UI'
     }
     if(strict&&!o.text.trim())throw Error('Enter your text before saving.');
     return o
   }
   function show(){
     const o=collect();if(!o.text.trim())o.text='Aa';
     const r=bounds(o,true),s=Math.min(770/r.w,380/r.h,4);
     bubble.hidden=o.balloon==='none';controls.pad.disabled=bubble.hidden;
     const g=context(preview);g.clearRect(0,0,preview.width,preview.height);g.save();g.translate(410,215);g.scale(s,s);g.translate(-r.x-r.w/2,-r.y-r.h/2);draw(g,o);g.restore();
     form.querySelector('#textMeasure').textContent=Math.ceil(r.w)+' × '+Math.ceil(r.h)+' px · '+layout(o).lines.length+' line'+(layout(o).lines.length===1?'':'s')
   }
   form.oninput=show;form.onchange=show;
   modal(existing?'Edit text':'Add text',form,existing?'Apply changes':'Add text',()=>{
     const o=collect(true);
     if(existing){
       const rename=A().name===title(existing)?title(o):A().name;
       ArtTools.commit({kind:'text',items:[o]},0,-1,rename)
     }else ArtTools.create(title(o),{kind:'text',items:[o]},'text',0);
   },'words');
   show();
   dialog.onkeydown=e=>{if(e.key==='Enter'&&(e.ctrlKey||e.metaKey)&&!e.isComposing){e.preventDefault();$('accept').click()}}
 }
 return {layout,hasTail,tail,bounds,bubble,draw,initial,open,title}
})();
