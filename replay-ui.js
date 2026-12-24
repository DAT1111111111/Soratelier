async function writeReplay(blob,name,type){download(blob,name);return true}
function openReplay(){
 const dlg=$('replay');
 if(!P||busy||gesture||dlg.open||dialog.open)return;
 closePop();closeSide();stopPlacing();render();space=false;
 const track=P.film,{w,h,frames}=track;
 const id=(n,s)=>{n.id=s;return n};
 const clock=ms=>Math.floor(ms/60000)+':'+String(Math.floor(ms/1000)%60).padStart(2,'0')+'.'+Math.floor(ms/100)%10;
 const name=P.name.replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').trim().slice(0,95)||'Painting';
 const preview=id(canvas(w,h),'filmCanvas'),g=context(preview),read=track.reader(),last=frames.length-1;
 const header=node('div','filmHeader'),heading=node('div','filmTitle'),meta=node('small','');
 heading.append(node('strong','','Timelapse'),meta);
 const record=btn('','Record canvas changes',toggleRecord,'recordToggle'),exit=btn('x','Close timelapse',close,'closeReplay');
 header.append(heading,record,exit);
 const box=node('div','screen'),caption=node('span','frameType'),count=node('span','frameCount');
 preview.style.setProperty('--ratio',w/h);preview.classList.add('checkbg');
 box.append(preview,caption,count);
 const controls=node('div','filmControls'),timeline=node('div','timeline'),transport=node('div','transport');
 const filmstrip=node('div','filmstrip'),seek=id(node('input'),'filmSeek'),marker=node('span','filmMarker');
 seek.type='range';seek.min=0;seek.max=last;seek.step=1;seek.setAttribute('aria-label','Timelapse frame');
 timeline.append(filmstrip,marker,seek);
 const play=btn('play','Play',toggle,'filmPlay','Play','primary',16);
 const back=btn('back','Previous frame',()=>step(-1),'filmBack'),next=btn('next','Next frame',()=>step(1),'filmNext');
 const loop=btn('loop','Repeat',()=>{repeat=!repeat;loop.classList.toggle('active',repeat);loop.setAttribute('aria-pressed',repeat)},'filmLoop');
 loop.setAttribute('aria-pressed','false');
 const speed=id(node('select'),'filmSpeed');speed.title='Playback and export speed';speed.setAttribute('aria-label',speed.title);
 for(const n of [.25,.5,1,1.5,2,4,8])speed.add(new Option(n+'×',n,n===1,n===1));
 const time=node('output','timecode'),still=btn('image','Save current frame as PNG',()=>exportFile(false),'filmStill','Save frame','outline',16);
 const video=btn('export','Export WebM video',()=>exportFile(true),'filmExport','Export video','primary',16);
 transport.append(play,back,next,time,loop,speed,node('span','spacer'),still,video);
 const foot=node('div','filmFoot'),note=node('p','note'),clear=btn('trash','Clear recording',askClear,'filmClear','Clear recording','danger',15);
 const confirm=node('div','clearFilm'),cancel=btn('','Cancel clearing',dismiss,'cancelClear','Cancel','outline');
 confirm.append(node('span','','Remove all earlier frames from this project? Your layers stay intact. This cannot be undone.'),cancel,
  btn('trash','Remove earlier frames',()=>{track.reset(surface);markChanged();reopen()},'confirmClear','Clear','danger',16));
 confirm.hidden=true;foot.append(note,clear);
 const action=node('div','filmProgress'),bar=node('progress'),status=node('span',''),abort=btn('x','Cancel video export',()=>controller?.abort(),'abortExport','Cancel','outline',15);
 action.append(status,bar,abort);action.hidden=true;
 const result=node('div','filmResult');result.role='status';result.hidden=true;
 controls.append(timeline,transport,foot,confirm,action,result);
 dlg.replaceChildren(header,box,controls);
 let times=ReelVideo.timing(frames,1),pos=-1,repeat=false,running=false,raf=0,offset=0,controller=null,ready=true;
 const duration=()=>times.at(-1);
 const show=(i,at=times[i])=>{
  if(i!==pos){
   pos=i;g.putImageData(read.seek(i),0,0);seek.value=i;
   caption.textContent=Reel.labels[frames[i].kind];count.textContent=(i+1)+' / '+frames.length;
   seek.setAttribute('aria-valuetext',caption.textContent+' · '+(i+1)+' of '+frames.length);
   marker.style.left=(last?i/last*100:0)+'%';
   back.disabled=!i;next.disabled=i===last
  }
  time.value=clock(at)+' / '+clock(duration())
 };
 function setPlay(on){
  running=on;play.innerHTML=ic(on?'pause':'play',16);
  play.append(node('span','',on?'Pause':'Play'));play.title=on?'Pause':'Play';play.setAttribute('aria-label',play.title)
 }
 function pause(){
  if(raf)cancelAnimationFrame(raf);raf=0;if(running)setPlay(false)
 }
 function tick(t){
  if(!running||!dlg.open)return;
  let ms=Math.max(0,t-offset);
  if(ms>=duration()){
   if(repeat){ms=ms%duration();offset=t-ms}
   else{pause();show(last,duration());return}
  }
  let left=0,right=last;
  while(left<right){const k=(left+right+1)>>1;if(times[k]<=ms)left=k;else right=k-1}
  show(left,ms);raf=requestAnimationFrame(tick)
 }
 function start(i){
  if(!last||!ready)return;
  setPlay(true);show(i);offset=performance.now()-times[i];raf=requestAnimationFrame(tick)
 }
 function toggle(){if(running)pause();else start(pos>=last?0:pos)}
 function step(n){pause();show(clamp(pos+n,0,last))}
 seek.oninput=()=>{pause();show(Number(seek.value))};
 speed.onchange=()=>{
  const playOn=running;pause();times=ReelVideo.timing(frames,+speed.value);
  if(playOn)start(pos);else show(pos,pos===last?duration():times[pos])
 };
 function state(){
  record.classList.toggle('stopped',!track.recording);record.setAttribute('aria-pressed',track.recording);
  record.replaceChildren(node('i'),node('span','',track.recording?'Recording':'Paused'));
  record.title=track.recording?'Pause recording':'Resume recording from the current canvas';
  meta.textContent=P.name+'  ·  '+w+' × '+h+'  ·  '+frames.length+' frame'+(last?'s':'');
  note.textContent=(last?'':track.recording?'Draw a stroke to begin. ':'')+
    (track.recording?'Only canvas changes are recorded. Saved projects include earlier and undone work.':'Recording paused. Resuming captures the current painting.')+
    (track.trimmed?' Some older frames were skipped to save space.':'')+
    (P.background?'':' Transparent areas appear white in video.');
  for(const b of [play,loop,speed,seek,video,clear])b.disabled=!last;
  timeline.hidden=!last;caption.hidden=count.hidden=!last;
  if(!last)time.value='No recording yet'
 }
 function reopen(){pause();dlg.close();dlg.replaceChildren();openReplay()}
 function toggleRecord(){
  pause();const len=frames.length;track.pause(track.recording,surface);markChanged();
  if(len!==frames.length)reopen();else state()
 }
 function askClear(){pause();foot.hidden=result.hidden=true;confirm.hidden=false;cancel.focus()}
 function dismiss(){confirm.hidden=true;foot.hidden=false;clear.focus()}
 function messageLine(s,bad=false){result.textContent=s;result.hidden=!s;result.classList.toggle('danger',bad)}
 async function exportFile(movie){
  if(!ready)return;
  pause();dismiss();messageLine('');busy=true;ready=false;
  controller=new AbortController();
  const signal=controller.signal;
  transport.inert=timeline.inert=true;record.disabled=exit.disabled=true;foot.hidden=true;
  action.hidden=false;abort.hidden=!movie;bar.value=0;bar.max=frames.length;
  const progress=(n,total)=>{bar.value=n;status.textContent='Encoding '+n+' of '+total+' frames'};
  try{
   progress(0,frames.length);
   const blob=movie?await ReelVideo.exportVideo(track,+speed.value,progress,signal):await toBlob(preview,'image/png');
   if(signal.aborted)return;
   abort.hidden=true;bar.value=bar.max;status.textContent='Saving…';
   const filename=name+(movie?' - Timelapse.webm':' - Frame '+(pos+1)+'.png');
   if(await writeReplay(blob,filename,movie?'webm':'png'))messageLine('Exported '+filename+'  ·  '+(blob.size/1048576).toFixed(2)+' MB')
  }catch(e){if(!signal.aborted)messageLine(e.message||'The export failed.',true)}
  finally{
   controller=null;busy=false;ready=true;action.hidden=true;foot.hidden=false;
   transport.inert=timeline.inert=false;record.disabled=exit.disabled=false
  }
 }
 function close(){
  if(!ready){if(!abort.hidden)controller?.abort();return}
  pause();dlg.close();dlg.replaceChildren()
 }
 dlg.oncancel=e=>{e.preventDefault();if(!confirm.hidden)dismiss();else close()};
 dlg.onkeydown=e=>{
  if(!ready||!confirm.hidden||e.target===speed||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.key===' '){e.preventDefault();if(!e.repeat)toggle()}
  else if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1)}
  else if(e.key==='Home'||e.key==='End'){e.preventDefault();pause();show(e.key==='Home'?0:last)}
  else if(e.key.toLowerCase()==='p'){e.preventDefault();if(!e.repeat)close()}
 };
 dlg.onclick=e=>{
  if(e.target!==dlg||!ready)return;
  const r=dlg.getBoundingClientRect();
  if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close()
 };
 dlg.onclose=()=>{if(!dlg.open){pause();dlg.oncancel=dlg.onclick=dlg.onclose=dlg.onkeydown=null;dlg.replaceChildren()}};
 show(last,duration());state();
 dlg.showModal();(last?play:exit).focus({preventScroll:true});
 if(last){
  const n=Math.min(12,frames.length),scratch=canvas(w,h),r=track.reader();
  for(let j=0;j<n;j++){
   const i=Math.round(j*last/(n-1)),c=canvas(170,88),s=Math.min(c.width/w,c.height/h);
   context(scratch).putImageData(r.seek(i),0,0);
   const ctx=context(c);ctx.fillStyle='#fff';ctx.fillRect(0,0,c.width,c.height);
   ctx.drawImage(scratch,(c.width-w*s)/2,(c.height-h*s)/2,w*s,h*s);
   filmstrip.append(c)
  }
  scratch.width=1
 }
}
