'use strict';
const {run,assert,snap,save,slide,fs,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(30000);
 const click=id=>p.locator('#'+id).click();
 const ev=(fn,a)=>p.evaluate(fn,a);
 const tip=await ev(()=>{
   // An original sprig drawn into a single channel. Use the public image importer.
   const c=canvas(320,320),g=context(c);
   g.lineWidth=7;g.strokeStyle=g.fillStyle='#2d2857';g.lineCap='round';g.lineJoin='round';
   function stem(x,y,angle,s){
     g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);
     g.beginPath();g.moveTo(0,0);g.bezierCurveTo(17,-56,-4,-123,2,-197);g.stroke();
     for(let i=0;i<5;i++){
       const y=-106-i*22;
       for(let side of [-1,1]){
         const k=1-i*.085;g.save();g.translate(i<2?5:2,y-(side===1?5:0));g.scale(side*k,k);
         g.beginPath();g.moveTo(0,0);g.bezierCurveTo(4,-24,28,-47,36,-38);g.bezierCurveTo(47,-26,19,-7,0,0);g.fill();g.restore()
       }
     }
     g.beginPath();g.ellipse(3,-213,9,24,.05,0,Math.PI*2);g.fill();
     g.beginPath();g.moveTo(9,-38);g.quadraticCurveTo(18,-95,63,-124);g.quadraticCurveTo(46,-63,9,-38);g.fill();g.restore()
   }
   stem(144,292,-.42,.84);stem(144,292,.04,1.14);stem(149,294,.61,.77);
   return c.toDataURL().split(',')[1]
 });
 await click('presetName');await click('createBrush');
 await p.setInputFiles('#tipFile',{name:'sprig.png',mimeType:'image/png',buffer:Buffer.from(tip,'base64')});
 await p.waitForFunction(()=>!$('tipRead').hidden);
 await p.fill('#tipName','Sea lavender');await slide(p,'lab-size',96);await slide(p,'lab-spacing',68);
 await click('labTab1');await slide(p,'lab-scatter',20);await slide(p,'lab-rotationJitter',16);await slide(p,'lab-inkJitter',32);await slide(p,'lab-sizeJitter',31);
 await click('labTab0');await p.waitForTimeout(135);await snap(p,'atelier-designer');
 await save(p,()=>click('exportBrush'),'Sea lavender.sorabrush');await click('accept');
 const picture=await ev(()=>{
   const d=demoProject(),[sky,clouds,islands,ocean,cliff,house,grass,birds,blooms,blank]=d.layers,W=d.width,H=d.height;
   const nest=(group,children,closed=false)=>{
     const folder=LayerStack.folder(group);folder.closed=closed;
     for(const l of children)l.depth=(l.depth||0)+1;
     return [...children,folder]
   };
   const bg=nest('Sky and water',[sky,clouds,islands,ocean],true);
   const coast=nest('Lighthouse',[cliff,house],true);
   const front=nest('Foreground',[grass,blooms,blank]);
   const stacks=[...bg,...coast,birds,...front];
   const mask=(l,stops)=>{
     const c=l.mask=canvas(W,H),g=context(c),r=g.createLinearGradient(0,0,0,H);
     for(const [k,color] of stops)r.addColorStop(k,color);
     g.fillStyle=r;g.fillRect(0,0,W,H);l.maskDensity=1;l.maskDisabled=false
   };
   mask(clouds,[[0,'#929292'],[.5,'white']]);
   mask(blooms,[[.5,'black'],[.78,'white']]);
   mask(front.at(-1),[[.44,'black'],[.5,'white']]);
   blank.name='Sea lavender';
   const ink=new InkEngine(W,H),g=context(blank.canvas);
   let s=1;
   for(const [color,path] of [['#34297a',[[49,1046],[94,995],[181,1018],[286,1053]]],['#b7a3ff',[[17,1044],[75,1043],[155,1026],[263,1078]]],['#e9beff',[[1151,1066],[1211,1040],[1374,978],[1440,972]]]]){
     const pts=path.map(([x,y],i)=>({x,y,t:i*48,pen:false,p:1}));
     ink.begin(g,{...brush(),pressure:false,preset,tool:'brush',color,seed:157+s++},pts[0]);
     for(const a of pts.slice(1))ink.move(a);ink.end()
   }
   const p={width:W,height:H,name:'Sea lavender',layers:stacks,active:stacks.indexOf(blooms),editMask:true,background:'#ffffff'};
   useProject(p,false);setColor('#7562d8');LayerMasks.setShade(0);fit();render();$('stack').scrollTop=0;
   return [p.layers.length,LayerStack.planes(p),P.active,IPV.crc(context(surface).getImageData(0,0,W,H).data)]
 });
 assert.equal(picture[0],13);assert.equal(picture[1],13);
 await p.waitForSelector('#notify',{state:'hidden'});await snap(p,'atelier-preview');
 await click('maskSolo');await snap(p,'atelier-inspect');await click('maskBack');
 await save(p,()=>ev(()=>saveFile('sora')),'Sea lavender.sora');
 await save(p,()=>ev(()=>saveFile('psd')),'Sea lavender.psd');
 await save(p,()=>ev(()=>saveFile('png')),'Sea lavender.png');
 const check=await ev(async()=>{
   const files=[await StudioFiles.decode(await StudioFiles.encode(P)),await Photoshop.read(new File([await Photoshop.write(P)],'Sea lavender.psd'))];
   return files.map(d=>[d.layers.length,LayerStack.planes(d),d.active,IPV.crc(context(compositeProject(d)).getImageData(0,0,d.width,d.height).data)])
 });
 assert.deepEqual(check,[picture,picture]);console.log('Full artwork roundtrip',picture);
 const layouts=[];
 for(const [width,height] of [[1366,768],[1152,720],[1024,640],[860,620],[768,850],[540,790],[390,800],[360,650]]){
   await p.setViewportSize({width,height});await p.waitForTimeout(120);
   if(width<=850)await ev(()=>openSide('layers'));
   const report=await ev(()=>{
     const keys=['maskBar','maskSolo','maskInk','maskBlack','maskWhite','maskDone','maskOptions','newMask','newFolder','layerHead','newLayer','inspector'];
     const overflow=keys.filter(id=>{const e=$(id),r=e.getBoundingClientRect();return !r.width||r.x<0||r.right>innerWidth+1||e.scrollWidth>e.clientWidth+1});
     return {overflow,panel:$('stack').clientHeight,shade:$('maskInk').clientWidth}
   });
   layouts.push([width,report]);
   if(width===1024||width===390)await snap(p,'atelier-'+width);
   if(width<=850)await ev(()=>closeSide())
 }
 console.log('Layers layout',JSON.stringify(layouts));
 for(const [w,r] of layouts){
   assert.deepEqual(r.overflow,[],'Screen '+w);assert(r.panel>=42,'No room for a layer at '+w);assert(r.shade>=29)
 }
},{width:1600,height:1040});
