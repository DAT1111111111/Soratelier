let placing=false,shapeMask=null;
function stopPlacing(){
 if(!placing)return;placing=false;toast('');pointerIcon();drawRuler()
}
function setOrigin(p){
 P.ruler={...P.ruler,cx:clamp(Math.round(p.x)/P.width),cy:clamp(Math.round(p.y)/P.height)};
 drawRuler()
}
function showCopies(p,d){
 const box=$('ghosts'),s=P.ruler;
 if(!s||s.mode==='off'||!s.guide){if(box.childElementCount)box.replaceChildren();return}
 const arms=gesture?.engine?.arms||Rulers.transforms(s,P.width,P.height);
 let n=0;
 for(let j=1;j<arms.length;j++){
  const q=Rulers.point(arms[j],p);if(!inside(q)||Math.abs(q.x-p.x)+Math.abs(q.y-p.y)<1)continue;
  const el=box.children[n++]||box.appendChild(node('i','ghost'));
  Object.assign(el.style,{left:offsetX+q.x*zoom+'px',top:offsetY+q.y*zoom+'px',width:Math.max(6,d)+'px',height:Math.max(6,d)+'px'})
 }
 while(box.childElementCount>n)box.lastChild.remove()
}
function drawRuler(){
 Perspective.draw();ArtUI.draw();
 const svg=$('guides'),btn=$('symmetry');if(!P||!svg||!btn)return;
 const s=P.ruler,mode=s.mode,on=mode!=='off',arms=Rulers.transforms(s,P.width,P.height).length;
 btn.classList.toggle('active',on);btn.setAttribute('aria-pressed',on);btn.title=on?'Symmetry · '+Rulers.names[mode]+' ('+arms+' copies)':'Symmetry (Y)';
 btn.querySelector('span').textContent=on?Rulers.names[mode]+' ×'+arms:'Symmetry';
 svg.replaceChildren();$('ghosts').replaceChildren();
 if(!on||!s.guide&&!placing)return;
 const W=P.width*zoom,H=P.height*zoom,cx=W*s.cx,cy=H*s.cy,r=Math.hypot(W,H)+1;
 const ns='http://www.w3.org/2000/svg';
 const add=(name,props)=>{const g=document.createElementNS(ns,name);for(const k in props)g.setAttribute(k,props[k]);svg.append(g)};
 function ray(a,both,weak=false){
   const dx=r*Math.cos(a),dy=r*Math.sin(a);
   const ends={x1:cx-(both?dx:0),y1:cy-(both?dy:0),x2:cx+dx,y2:cy+dy};
   add('line',{...ends,stroke:'#fff','stroke-opacity':weak?.42:.75,'stroke-width':2});
   add('line',{...ends,stroke:weak?'#646e91':'#5541db','stroke-width':1.15,'stroke-opacity':.96,'stroke-dasharray':weak?'2 5':'7 5'})
 }
 const start=s.angle*Math.PI/180-Math.PI/2;
 if(mode==='vertical'||mode==='cross')ray(Math.PI/2,true);
 if(mode==='horizontal'||mode==='cross')ray(0,true);
 if(mode==='mirror')ray(start,true);
 if(mode==='radial'||mode==='kaleido'){
   for(let i=0;i<s.count;i++){
    ray(start+2*Math.PI*i/s.count,false);
    if(mode==='kaleido')ray(start+(i+.5)*2*Math.PI/s.count,false,true)
   }
 }
 add('circle',{cx,cy,r:placing?10:5,fill:'#fff',stroke:'#5541db','stroke-width':1.5});
 add('circle',{cx,cy,r:placing?5:2.1,fill:'#564bda'})
}
function openOrigin(){
 closePop();placing=true;drawRuler();pointerIcon();toast('Place the center on the canvas. Press Esc to cancel.',30000)
}
function symmetryMenu(b){
 if(gesture||busy)return;
 stopPlacing();
 const build=panel=>{
  panel.classList.add('rulerMenu');
  const header=node('div','popTitle');header.append(node('strong','','Symmetry'),btn('x','Close symmetry controls',closePop,'','','',16));panel.append(header);
  const grid=node('div','rulerGrid'),detail=node('div','rulerDetail');
  const symbols={off:'no',vertical:'symmetry',horizontal:'horizontal',cross:'cross',mirror:'mirror',radial:'radial',kaleido:'kaleido'};
  for(const [key,label] of Object.entries(Rulers.names)){
    const b=btn(symbols[key],label,()=>{P.ruler={...P.ruler,mode:key,guide:true};drawRuler();refresh();markChanged()},'ruler-'+key,label,'',20);
    grid.append(b)
  }
  const change=patch=>{P.ruler=Rulers.normal({...P.ruler,...patch});drawRuler()};
  function refresh(){
   const s=P.ruler;detail.replaceChildren();
   for(const b of grid.children){b.classList.toggle('active',b.id==='ruler-'+s.mode);b.setAttribute('aria-pressed',b.classList.contains('active'))}
   if(s.mode==='off'){detail.append(node('p','note','Choose a guide to repeat brush strokes, erasing, smudging, blurring and shapes.'));return}
   if(['radial','kaleido'].includes(s.mode))detail.append(slider('Sectors','rulerCount',s.count,2,12,'',n=>{change({count:n});summary()},markChanged));
   if(s.mode==='mirror'||s.mode==='kaleido')detail.append(slider('Angle','rulerAngle',s.angle,-180,180,'°',n=>change({angle:n}),markChanged));
   const row=node('div','rulerButtons');
   row.append(btn('center','Place the center on the canvas',openOrigin,'placeOrigin','Place center','outline',16),
    btn('reset','Reset guide center',()=>{change({cx:.5,cy:.5,angle:0});markChanged();refresh()},'resetOrigin','Reset','',15));
   const switches=node('div','guideOptions');
   const label=node('span','copyCount');
   function summary(){const n=Rulers.transforms(P.ruler,P.width,P.height).length;label.textContent=n+' strokes'}
   summary();
   switches.append(toggleLabel('Show guides',s.guide,yes=>{change({guide:yes});markChanged()}),label);
   detail.append(row,switches);
   const x=Math.round(s.cx*P.width),y=Math.round(s.cy*P.height);
   detail.append(node('p','note','Center at '+x+', '+y+' px. Guides stay out of exports and replays.'))
  }
  panel.append(grid,detail);refresh()
 };
 floating(b,build,324);
 if(!pop.hidden)pop.style.top=Math.max(8,Math.min(parseFloat(pop.style.top),innerHeight-443))+'px'
}
function drawRepeatedShape(ctx,a,b,settings){
 if(settings.tool==='gradient'||P.ruler.mode==='off')return PaintOps.draw(ctx,a,b,settings);
 const w=P.width,h=P.height;
 if(!shapeMask||shapeMask.width!==w||shapeMask.height!==h)shapeMask=canvas(w,h);
 const g=context(shapeMask);g.clearRect(0,0,w,h);let hit=false;
 const cfg={...settings,opacity:1,alphaLock:false};
 for(const m of Rulers.transforms(P.ruler,w,h)){
    g.save();g.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);hit=PaintOps.draw(g,a,b,cfg)||hit;g.restore()
 }
 if(!hit)return null;
 ctx.save();ctx.globalCompositeOperation=settings.alphaLock?'source-atop':'source-over';ctx.globalAlpha=settings.opacity;ctx.drawImage(shapeMask,0,0);ctx.restore();return full()
}
