/* A procedural brush library. Tips are generated as alpha fields. The same
   variant, orientation, and offset are transformed for every symmetry copy. */
const TipLab=(()=>{
 const groups=[
   ['Ink',['pen','liner','ink','calligraphy','marker','pixel']],
   ['Sketch',['pencil','chalk','charcoal','rake']],
   ['Paint',['gouache','wash','airbrush','spray','splatter']],
   ['Pattern',['halftone','stitch','beads','spark']],
   ['Nature',['leaf','grass','flower']]
 ];
 // name, diameter, opacity, hardness, stabilizer, spacing (fraction of diameter),
 // angle, scatter radius, turn with the path
 const defs={
   pen:['Studio Pen',18,1,1,.26],
   liner:['Fineliner',4,1,1,.42],
   ink:['Tapered Ink',29,1,1,.47],
   calligraphy:['Broad Nib',43,1,.95,.45,.048,-43,0],
   marker:['Chisel Marker',55,.48,.88,.28],
   pixel:['Pixel Square',8,1,1,0,.16,0,0],
   pencil:['Pencil',14,.9,.72,.12],
   chalk:['Chalk',47,.8,.55,.14,.14,-15,.03],
   charcoal:['Charcoal',37,.92,.82,.17,.085,27,.04],
   rake:['Rake',52,1,.95,.27,.03,82,0],
   gouache:['Dry Gouache',66,.96,.82,.18,.075,-34,.025],
   wash:['Edge Wash',108,.4,.46,.3,.11,0,.025],
   airbrush:['Airbrush',115,.34,.15,.18],
   spray:['Fine Spray',88,.78,.7,.13,.11,0,.08],
   splatter:['Ink Splatter',116,1,.92,.09,.32,0,.26],
   halftone:['Halftone',73,.9,.86,.25],
   stitch:['Stitches',22,1,.95,.3,1.16,0,0,true],
   beads:['Dot Chain',15,.98,.9,.28,1.17,0,0],
   spark:['Starlight',53,.98,.94,.17,.79,0,.43],
   leaf:['Leaves',63,.95,.86,.26,.47,-32,.26,true],
   grass:['Meadow',74,.96,.97,.13,.22,0,.14],
   flower:['Blossom',56,1,.94,.23,.82,0,.3]
 };
 const TAU=2*Math.PI,N=160,cache=new Map(),unit=v=>Math.min(1,Math.max(0,v));
 function defaults(key){
   const [,size,opacity,hardness,smoothing,spacing,angle,scatter,follow]=defs[key];
   return {size,opacity,hardness,smoothing,spacing:spacing||.085,angle:angle||0,scatter:scatter||0,follow:!!follow}
 }
 function rng(seed){
   let n=seed>>>0;
   return ()=>{n=(Math.imul(n,1664525)+1013904223)>>>0;return n/4294967296}
 }
 function tip(key,variant){
   const id=key+'/'+variant;
   if(cache.has(id))return cache.get(id);
   const seed=Array.from(key).reduce((s,c)=>s*23+c.charCodeAt(0)>>>0,variant+139);
   const random=rng(seed),rnd=(a,b)=>a+(b-a)*random();
   const c=document.createElement('canvas');c.width=c.height=N;
   const g=c.getContext('2d',{willReadFrequently:true});g.scale(N/2,N/2);g.translate(1,1);
   g.fillStyle=g.strokeStyle='#fff';g.lineCap='round';g.lineJoin='round';
   const el=(x,y,w,h=w,angle=0)=>{g.beginPath();g.ellipse(x,y,w,h,angle,0,TAU);g.fill()};
   function path(s){g.fill(new Path2D(s))}
   function stroke(s,w){g.lineWidth=w;g.stroke(new Path2D(s))}
   switch(key){
    case 'calligraphy':el(0,0,.975,.137);break;
    case 'beads':el(0,0,.88);break;
    case 'stitch':stroke('M-.69 0 L.69 0',.295);break;
    case 'spark':
     path('M0 -1 C.11 -.23 .15 -.1 .84 0 C.15 .1 .11 .23 0 1 C-.11 .23 -.15 .1 -.84 0 C-.15 -.1 -.11 -.23 0 -1');
     if(variant%2){el(.58,-.58,.085);el(-.61,.48,.055)}
     break;
    case 'flower':{
     const k=5+variant%2;
     for(let j=0;j<k;j++){g.rotate(TAU/k);g.globalAlpha=rnd(.84,1);path('M0 .03 Q-.54 -.51 -.25 -.82 Q-.12 -.96 0 -.81 Q.18 -.94 .27 -.8 Q.5 -.38 0 .03')}
     g.globalCompositeOperation='destination-out';g.globalAlpha=.9;el(0,0,.23);
     g.globalCompositeOperation='source-over';g.globalAlpha=1;
     for(let j=0;j<7;j++)el(.145*Math.sin(j*TAU/7),.145*Math.cos(j*TAU/7),.034);
     el(0,0,.053);break
    }
    case 'leaf':{
     const n=variant%2;
     path(n?'M-.81 .16 Q-.4 -.83 .94 -.16 Q.36 .42 -.81 .16':'M-.77 .17 C-.48 -.52 .29 -.31 .96 -.27 Q.32 .53 -.77 .17');
     stroke('M-.95 .31 Q-.74 .12 -.49 .08',.052);
     g.globalCompositeOperation='destination-out';g.globalAlpha=.76;
     stroke('M-.77 .18 Q-.31 .01 .62 -.16',.045);
     for(let i=0;i<3;i++){
       const x=-.42+i*.23,y=.06-i*.046;
       stroke('M'+x+' '+y+'l.17 -.16 M'+x+' '+y+'l.21 .09',.018)
     }break
    }
    case 'grass':
     for(let i=0;i<11;i++){
       const x=rnd(-.62,.62),h=rnd(.53,1.7),s=x*.65+rnd(-.28,.28),y=rnd(.66,.9);
       g.globalAlpha=rnd(.54,1);g.beginPath();g.moveTo(x-.04,y);
       g.quadraticCurveTo(x-.08,y-h*.62,Math.max(-.97,Math.min(.97,x+s)),y-h);
       g.quadraticCurveTo(x+.035,y-h*.62,x+.053,y);g.closePath();g.fill()
     }break;
    case 'rake':
     for(let i=0;i<9;i++){
       const x=(i-4)*.222;g.globalAlpha=.95-.1*Math.abs(i-4);el(x,0,i%2?.045:.07,.09)
     }break;
    case 'gouache':
     for(let j=0;j<118;j++){
       const x=rnd(-.9,.9),y=rnd(-.08,.08);
       g.globalAlpha=rnd(.36,.94);stroke('M'+x+' '+(y-rnd(.2,.44))+'l'+rnd(-.07,.07)+' '+rnd(.43,.76),rnd(.012,.064))
     }
     g.globalCompositeOperation='destination-out';
     for(let i=0;i<16;i++){g.globalAlpha=rnd(.22,.89);stroke('M'+rnd(-.9,.9)+' -.56v1.12',rnd(.008,.035))}
     break;
    case 'spray':case 'splatter':{
     const spray=key==='spray';
     for(let i=0;i<(spray?310:38);i++){
       const r=(random()**(spray?.75:.48))*.94,a=random()*TAU;
       const size=spray?rnd(.006,.022):.011+.087*random()**4;
       g.globalAlpha=spray?rnd(.14,.89):rnd(.58,1);el(r*Math.cos(a),r*Math.sin(a),size,size*rnd(.76,1.18),a)
     }break
    }
    case 'wash':
    case 'chalk':
    case 'charcoal':{
     const image=g.createImageData(N,N),data=image.data;
     const a=rnd(0,6),b=rnd(0,6);const cells=Float32Array.from({length:400},random);
     for(let y=0;y<N;y++)for(let x=0;x<N;x++){
       const u=(x+.5)*2/N-1,v=(y+.5)*2/N-1,t=Math.atan2(v,u);
       const edge=.91+.031*Math.sin(t*7+a)+.025*Math.cos(t*11+b)+.017*Math.sin(t*23);
       const rad=Math.hypot(u,v*(key==='charcoal'?1.5:key==='chalk'?1.16:1))/edge;
       const noise=unit(.5+.27*Math.sin(u*13+a)*Math.cos(v*10+b)+.16*Math.cos(v*27+u*11));
       const n=cells[(y>>3)*20+(x>>3)],f=random();
       let value;
       if(key==='wash')value=(.35+.31*noise+.31*Math.exp(-((rad-.917)**2)*240)+.05*f)*unit((1-rad)*18);
       if(key==='chalk')value=unit((1-rad)*3.1)*unit(.88*f+.44*n-.16+.22*noise);
       if(key==='charcoal')value=unit((1-rad)*7)*unit((.58+noise*.25+n*.32+.36*f)*(f>.1?1:.15));
       data[(y*N+x)*4+3]=unit(value)*255
     }
     g.putImageData(image,0,0);break
    }
   }
   const d=g.getImageData(0,0,N,N).data;
   const alpha=new Uint8Array(N*N);for(let j=0;j<alpha.length;j++)alpha[j]=d[4*j+3];
   cache.set(id,alpha);return alpha
 }
 const variants={grass:7,spark:4,leaf:4,spray:12,splatter:12,flower:4};
 const variable=new Set(['grass','spark','leaf','flower','splatter']);
 const jitter={grass:.17,spark:.32,leaf:.88,spray:Math.PI,splatter:Math.PI,flower:Math.PI};
 const customCache=new Map();
 function decodeStamp(data){
   if(data instanceof Uint8Array&&data.length===N*N)return data;
   if(typeof data!=='string'||data.length!==Math.ceil(N*N/3)*4)return null;
   if(customCache.has(data))return customCache.get(data);
   try{
     const bytes=atob(data);if(bytes.length!==N*N)return null;
     const alpha=Uint8Array.from(bytes,c=>c.charCodeAt(0));
     if(!alpha.some(v=>v>0))return null;
     if(customCache.size>=32)customCache.delete(customCache.keys().next().value);
     customCache.set(data,alpha);return alpha
   }catch{return null}
 }
 function make(engine,settings){
   const custom=decodeStamp(settings.stamp),k=custom?'stamp':engine.kind,d=custom?['Custom tip',56,1,1,.1,.32]:defs[k];
   if(!d||!d[5])return null;
   const spin=custom?unit((settings.rotationJitter||0)/180)*Math.PI:(jitter[k]||0);
   const varySize=custom?unit(settings.sizeJitter||0):0,varyInk=custom?unit(settings.inkJitter||0):0;
   const rand=rng(settings.seed??(Math.random()*0x100000000));
   const base=Math.PI/180*(settings.angle??d[6]??0),scatter=unit(settings.scatter??d[7]??0);
   const spacing=Math.max(.018,Math.min(2,settings.spacing??d[5])),follow=settings.follow??d[8]??false;
   let direction=0,first=true;
   const pixel=k==='pixel';
   function dab(p,angle){
     if(Number.isFinite(angle))direction=angle;
     const theta=base+(follow?direction:0)+spin*(2*rand()-1);
     const variant=Math.floor(rand()*(variants[k]||1));
     const src=pixel?null:custom||tip(k,variant);
     const ox=(2*rand()-1)*p.r*scatter,oy=(2*rand()-1)*p.r*scatter;
     const posX=p.x+ox,posY=p.y+oy,r=Math.max(.5,p.r*(varySize?1-varySize*rand():variable.has(k)?.62+rand()*.43:1));
     const gain=(varyInk?1-varyInk*rand():variable.has(k)?.66+.34*rand():1)*(.48+.52*p.p);
     const co=Math.cos(theta),si=Math.sin(theta);
     const soft=(1-engine.hardness)*.72;
     const {coverage:mask,width:W,height:H}=engine;
     for(let i=0;i<engine.arms.length;i++){
       const m=engine.arms[i],cx=m.a*posX+m.c*posY+m.e,cy=m.b*posX+m.d*posY+m.f;
       const radius=r*1.425+1;
       let x0=Math.max(0,Math.floor(cx-radius)),y0=Math.max(0,Math.floor(cy-radius)),x1=Math.min(W,Math.ceil(cx+radius)),y1=Math.min(H,Math.ceil(cy+radius));
       if(x1<=x0||y1<=y0)continue;
       if(pixel){
         const size=Math.max(1,Math.round(2*r)),half=size/2;
         const sx=Math.floor(posX-half+.5)+half,sy=Math.floor(posY-half+.5)+half;
         const startX=Math.round(m.a*sx+m.c*sy+m.e-half),startY=Math.round(m.b*sx+m.d*sy+m.f-half);
         x0=Math.max(0,startX);x1=Math.min(W,startX+size);y0=Math.max(0,startY);y1=Math.min(H,startY+size);
         if(x1<=x0||y1<=y0)continue;
         for(let y=y0;y<y1;y++)mask.fill(255,y*W+x0,y*W+x1);
         engine._touch(i,x0,y0,x1,y1);continue
       }
       const scale=N*.5/r,ux=(m.a*co+m.c*si)*scale,uy=(m.b*co+m.d*si)*scale;
       const vx=(m.c*co-m.a*si)*scale,vy=(m.d*co-m.b*si)*scale;
       const grain=(k==='chalk'||k==='charcoal'||k==='gouache'||k==='wash')?engine.grain:null;
       let changed=false;
       for(let y=y0;y<y1;y++){
         const oy=y+.5-cy,ox=x0+.5-cx;
         let u=(N-1)*.5+ox*ux+oy*uy,v=(N-1)*.5+ox*vx+oy*vy;
         for(let x=x0,idx=y*W+x0;x<x1;x++,idx++,u+=ux,v+=vx){
           if(u<0||v<0||u>=N-1||v>=N-1)continue;
           const a=u|0,b=v|0,fx=u-a,fy=v-b,off=b*N+a;
           let value=((1-fy)*(src[off]*(1-fx)+src[off+1]*fx)+fy*(src[off+N]*(1-fx)+src[off+N+1]*fx))*gain;
           if(!value)continue;
           if(soft){const du=u*2/N-1,dv=v*2/N-1;value*=unit((1-.48*soft-du*du-dv*dv)/(1.3*soft)+.56)}
           if(grain){
             const dx=x+.5-m.e,dy=y+.5-m.f;
             const xx=Math.floor(m.a*dx+m.b*dy),yy=Math.floor(m.c*dx+m.d*dy);
             const q=grain[((yy&255)<<8)+(xx&255)];
             value*=k==='chalk'?.15+.85*q:k==='charcoal'?.36+.64*q:k==='wash'?.91+.09*q:.76+.24*q
           }
           value=Math.round(value);
           if(value>mask[idx]){mask[idx]=value;changed=true}
         }
       }
       if(changed)engine._touch(i,x0,y0,x1,y1)
     }
     first=false
   }
   return {dab,spacing:p=>pixel?Math.max(.55,p.r*.49):Math.max(.62,p.r*2*spacing),follow:!!follow,get first(){return first},pixel}
 }
 return {groups,defs,defaults,make,decodeStamp,stampSize:N}
})();
