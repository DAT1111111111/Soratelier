/* Lily Pond. An original, editable looping study drawn with canvas paths.
   Working coordinates are 960 × 720, with independent paint and cel layers. */
const Pond=(()=>{
 const W=800,H=600,N=30;
 const {PI,sin,cos,sqrt,pow}=Math,T=PI*2;
 const polar=(x,y,r,a)=>[x+r*cos(a),y+r*sin(a)];
 function random(seed){
  let s=seed|0;
  return ()=>{s=(Math.imul(1664525,s)+1013904223)|0;return (s>>>0)/4294967296}
 }
 function painter(g){
  function gradient(r,colors){colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));return r}
  const grad=(x,y,a,b,...c)=>gradient(g.createLinearGradient(x,y,a,b),c);
  const glow=(x,y,r,...c)=>gradient(g.createRadialGradient(x,y,0,x,y,r),c);
  function oval(x,y,r,h,a,f,s,w=1){
   g.beginPath();g.ellipse(x,y,r,h,a,0,T);finish(f,s,w)
  }
  function finish(f,s,w=1){if(f){g.fillStyle=f;g.fill()}if(s){g.lineWidth=w;g.strokeStyle=s;g.stroke()}}
  function line(points,s,w=1,f){
   g.beginPath();g.moveTo(...points[0]);for(let i=1;i<points.length;i++)g.lineTo(...points[i]);
   if(f)g.closePath();finish(f,s,w)
  }
  function path(d,f,s,w=1){
   const p=new Path2D(d);if(f){g.fillStyle=f;g.fill(p)}if(s){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}
  }
  function star(x,y,r,c){
   g.save();g.translate(x,y);g.scale(r,r*1.35);
   path('M0 -1 Q.06 -.06 .78 0 Q.06 .06 0 1 Q-.06 .06 -.78 0 Q-.06 -.06 0 -1',c);g.restore()
  }
  return {grad,glow,oval,line,path,finish,star}
 }
 function water(g){
  const rng=random(771),{grad,glow,oval,line,path}=painter(g);
  g.fillStyle=grad(165,720,695,0,'#77dbc0','#1bb2a9','#087a92','#144473');g.fillRect(0,0,960,720);
  oval(716,567,490,490,0,glow(716,567,490,'#032f74dd','#103b7000'));
  oval(45,210,590,590,0,glow(45,210,590,'#a0eed896','#78e3bf00'));
  for(let i=0;i<85;i++){
   const x=rng()*1080-60,y=rng()*800-40,r=15+70*rng();
   oval(x,y,r,r*(.32+rng()*.4),-.48,rng()<.6?'#143c740c':'#a6fff10c')
  }
  // Stems and submerged leaves at the shaded edges.
  for(const [x,y,k] of [[-35,410,1],[1000,405,-1],[760,-90,-1],[340,795,1]]){
   for(let i=0;i<9;i++){
    const edge=x+k*(35+165*rng()),ty=y+(rng()-.5)*280;
    g.save();g.translate(x,y);g.scale(k,1);g.rotate((rng()-.5)*2.5);
    g.scale(.42+rng(),.45+rng());
    path('M-6 3Q96 -19 193 37Q113 26 -5 10','#123a6631');
    path('M0 0Q26 -90 144 -109Q83 -104 7 6','#032d5834');g.restore();
    oval(edge,ty,8+rng()*21,4+rng()*9,-.3,'#062e5930')
   }
  }
  // Sunlight broken into interlocking caustics by the water.
  function wave(x,y){return [x+24*sin(.009*y+.014*x)+14*cos(.024*y),y+15*sin(.017*x+.013*y)+13*cos(x*.01-.021*y)]}
  for(let i=-2;i<13;i++)for(let j=-2;j<12;j++){
   const x=(i+(j%2)*.5)*93,y=j*74,pts=[];
   for(let k=0;k<6;k++)pts.push(wave(x+54*cos(PI/6+T*k/6),y+49*sin(PI/6+T*k/6)));
   for(let k=0;k<3;k++){
    const a=pts[k],b=pts[k+1],r=rng();
    g.beginPath();g.moveTo(...a);g.quadraticCurveTo((a[0]+b[0])*.5+(r-.5)*28,(a[1]+b[1])*.5-12+15*r,...b);
    g.strokeStyle='#abfbe70b';g.lineWidth=9;g.stroke();
    g.lineWidth=1.2+r*2;g.strokeStyle=r>.73?'#bafff536':'#befdef15';g.stroke()
   }
  }
  for(let i=0;i<80;i++){
   const x=1200*rng()-120,y=740*rng(),r=15+rng()*144;
   line([[x,y],[x+r,y-r*.67],[x+r+25,y-r*.62],[x+26,y+7]],null,0,i%2?'#caffdf08':'#023e7e09')
  }
  for(let i=0;i<730;i++){
   const x=rng()*960,y=rng()*720,r=.35+2.3*pow(rng(),5);
   oval(x,y,r*(1+rng()*2.4),r,-.29,rng()<.72?'#bcfff15f':'#0049684a')
  }
 }
 function leaves(g){
  const rng=random(402),{grad,glow,oval,line,path,finish,star}=painter(g);
  const pads=[
   [-14,36,132,.15,0],[168,0,95,.6,1],[232,67,75,.3,2],[55,221,73,1,0],
   [160,148,92,.33,1],[28,116,75,2.4,2],[95,31,73,1.1,2],[232,173,36,-.52,1],
   [810,696,128,-2.04,0],[952,479,69,2.48,1],[934,632,131,-2,1],[787,599,80,-2.15,2],
   [926,660,70,-2.71,2],[695,696,47,-2.6,1],[35,714,62,4.7,1],[111,704,29,-1.1,2],
   [852,-13,64,1.74,2],[961,79,83,2.4,0],[899,23,58,2.05,1]
  ];
  for(const [x,y,r] of pads){
   oval(x+15,y+26,r*1.09,r*.94,-.22,'#032e545a');
   oval(x+9,y+13,r*1.04,r*.93,-.22,'#052e505b');
   oval(x-3,y+2,r*1.16,r*.96,-.22,null,'#cefdf95b',1.6)
  }
  for(const [x,y,r,angle,tone] of pads){
   g.save();g.translate(x,y);g.scale(r/100,r*.89/100);g.rotate(angle);
   const shades=[['#369d79','#178777','#126165'],['#9bcf63','#52b969','#138871'],['#daeb81','#8fd064','#33a678']][tone];
   const pts=[[6,-2]];
   for(let j=0;j<=100;j++){
    const a=.14+(T-.35)*j/100,b=(1+.022*sin(a*8)+.014*cos(a*13)+.01*rng())*100;
    pts.push(polar(0,0,b,a))
   }
   line(pts,'#06494f98',2.2,grad(-61,-76,57,77,...shades));g.save();g.clip();
   for(let j=0;j<16;j++){
    const a=T*(j+.23*rng())/16;
    line([[3,0],polar(0,0,65,a),polar(0,0,100,a+.044)],'#195f474e',1.5);
    line([[2,2],polar(0,0,76,a+.03)],'#e7ffba52',1.3);
    for(let k=0;k<4;k++){
     const d=48+k*11,s=k%2?1:-1;
     line([polar(0,0,d,a),polar(0,0,d+14,a+.13*s)],'#116c4d30',1)
    }
   }
   for(let i=0;i<90;i++){
    const [a,b]=polar(0,0,100*sqrt(rng()),rng()*T),r=rng()*3;
    oval(a,b,r,r*.67,0,i%2?'#efffa329':'#12633620')
   }
   g.restore();
   line(pts.slice(45,100),'#f4ffc08c',2.8);
   for(let i=0;i<3;i++){
    const [a,b]=polar(0,0,15+60*rng(),rng()*T),q=1.2+rng()*4;
    oval(a+1,b+3,q,q*.88,0,'#12594a7d');oval(a,b,q,q*.88,0,'#e0ffdc7e','#ebffeb86');
    oval(a-q*.33,b-q*.33,q*.35,q*.31,0,'#fff')
   }
   g.restore()
  }
  function lotus(x,y,s){
   oval(x+2,y+8,82*s,68*s,0,'#153e625e');
   g.save();g.translate(x,y);g.scale(s,s*.86);
   for(let row=0;row<3;row++){
    const n=13-2*row;
    for(let i=0;i<n;i++){
     g.save();g.rotate((i+.41*row)*T/n);g.scale(1-row*.19,1-row*.23+.13*rng());
     const c=grad(0,-86,3,-4,row?'#ffe8e6':'#ff7799','#fff2eb','#ffb7c2','#fa6c83');
     path('M0 1 Q-36 -20 -4 -86 Q38 -48 4 2Z',c,'#c9558170',1.45);
     path('M2 1Q-13 -38 -4 -82 Q11 -28 8 -8','#ffffff64');
     path('M-7 -22Q-10 -46 -4 -79',null,'#fff6f2a6',1.6);g.restore()
    }
   }
   for(let j=0;j<27;j++){
    const [x,y]=polar(0,0,12+8*rng(),j*T/27);
    oval(x,y,2.8,5,j*T/27+PI/2,j%2?'#ffc447':'#fff098')
   }
   oval(0,0,13,13,0,grad(0,-12,0,9,'#fff58b','#ff9839'));
   for(let j=0;j<10;j++)oval(...polar(0,0,7*sqrt(rng()),j*T/10),1.5,1.5,0,'#e66d43');
   g.restore()
  }
  lotus(134,106,1.08);lotus(844,612,.84);lotus(912,53,.38);
  for(const [x,y,a,s] of [[302,102,.32,.82],[140,315,-.4,.55],[663,628,1,1],[629,683,.4,.62],[824,150,2,.65],[750,515,2.8,.6],[321,34,-1.4,.67],[228,553,.4,.52],[560,355,-.83,.43]]){
   g.save();g.translate(x,y);g.rotate(a);g.scale(s,s);
   path('M-17 4Q5 -8 19 0Q-3 22 -17 4','#04305554');
   path('M-19 0Q-2 -16 17 -5Q-4 14 -19 0',grad(-22,0,10,0,'#fff6ed','#ffacc0','#fa7393'));
   line([[-15,-1],[7,-4]],'#fff6efab',1.6);g.restore()
  }
 }

 function koi(g,t,red){
  const rng=random(red?132:511),{grad,glow,oval,line,path,finish,star}=painter(g);
  const s=red ? .92 : 1,phase=t*3+(red?2.4:0);
  const head=t+.025*sin(2*t)+(red?PI+.27:.21),rx=red?215:209,ry=178;
  // The travelling wave is strongest at the tail. Map all fins, scales and
  // markings through the same local spine coordinates as the body.
  function rig(u){
   const a=head-1.68*u*s,m=Math.min(1,Math.max(0,u));
   const side=sin(phase-u*7.7)*m*m*48+5*sin(2*t+.7);
   const bend=sin(phase-u*7.7)*2*m*48-7.7*cos(phase-u*7.7)*m*m*48;
   const x=478+(rx+side)*cos(a),y=354+(ry+side)*sin(a);
   const dx=(rx+side)*sin(a)*1.68*s+bend*cos(a),dy=-(ry+side)*cos(a)*1.68*s+bend*sin(a),d=Math.hypot(dx,dy);
   return {x,y,nx:-dy/d,ny:dx/d}
  }
  const bones=Array.from({length:129},(_,i)=>rig(i/100));
  function at(u,v=0){
   const i=Math.max(0,Math.min(127,Math.floor(u*100))),q=u*100-i;
   const a=bones[i],b=bones[i+1];
   return [a.x+(b.x-a.x)*q+s*v*(a.nx+(b.nx-a.nx)*q),a.y+(b.y-a.y)*q+s*v*(a.ny+(b.ny-a.ny)*q)]
  }
  function width(u){
   return 49*sqrt(Math.max(0,1-Math.exp(-17*u)))*(.97+.16*sin(u*6.2)-.84*pow(u/.83,1.44)+.12*pow(u/.83,7))
  }
  function edge(from,to,fn,n=53){
   const pts=[];
   for(let k=0;k<=n;k++){const u=from+(to-from)*k/n;pts.push(at(u,fn(u,k/n)))}
   return pts
  }
  function body(scale=1,u0=0,u1=.84){
   return edge(u0,u1,u=>width(u)*scale).concat(edge(u1,u0,u=>-width(u)*scale))
  }
  const contour=body(1,0,.793),outline=red?'#ad452e':'#753940';
  g.save();g.translate(18,32);
  line(body(1.12),null,0,'#03285424');line(contour,null,0,'#03234a65');
  for(const d of [-1,1]){
   line([at(.2),at(.37,d*86),at(.34,d*25)],null,0,'#03214a45');
   line([at(.73),at(1,d*34),at(1.09,d*66),at(.94),at(.8)],null,0,'#01294e41')
  }
  g.restore();
  // Paired, translucent pectoral and pelvic fins with fine radial rays.
  for(const d of [-1,1])for(const [u,v,k] of [[.198,30,1],[.52,16,.56]]){
   const beat=.89+.11*sin(phase*2+.3);
   const p=at(u,d*v),q=at(u+.195*k,d*(v-3*k)),tip=at(u+.17*k,d*(v+61*k*beat));
   g.beginPath();g.moveTo(...p);g.bezierCurveTo(...at(u-.035*k,d*(v+30*k)),...at(u+.072*k,d*(v+72*k*beat)),...tip);
   g.bezierCurveTo(...at(u+.23*k,d*(v+38*k)),...at(u+.23*k,d*(v+26*k)),...q);g.closePath();
   finish(grad(...p,...tip,red?'#fe501ddd':'#ee843ccc','#fff5daea','#ffefcea6'),red?'#fa883f':'#ffdaa5',1.7);
   for(let i=0;i<12;i++){
    const m=i/12;
    g.beginPath();g.moveTo(...p);
    g.quadraticCurveTo(...at(u+(.02+.065*m)*k,d*(v+32*k)),...at(u+(.075+.133*m)*k,d*(v+(49+13*sin(m*PI)-15*m)*k*beat)));
    finish(null,i%2?'#fffef6b5':'#d46d3665',i%2?1.8:.9)
   }
  }
  // Broad split tail, each lobe rippling away from the rear of the spine.
  const root=at(.735),end=at(1.09),flick=sin(phase-8)*13;
  for(const d of [-1,1]){
   const tip=at(1.075,d*51+flick),cleft=at(.967,flick*.4);
   g.beginPath();g.moveTo(...at(.755,-d*6));g.quadraticCurveTo(...at(.97,d*-4),...cleft);
   g.quadraticCurveTo(...at(1.025,d*18+flick),...tip);
   g.bezierCurveTo(...at(.99,d*57+flick),...at(.87,d*18),...at(.771,d*10));g.closePath();
   finish(grad(...root,...end,'#ff7d2b','#ffae51e6','#fff0cfdf','#fffdf3b8'),'#fff4d4dd',1.6);
   for(let i=0;i<11;i++){
    const m=i/11;
    g.beginPath();g.moveTo(...at(.78,d*(9-8*m)));
    g.quadraticCurveTo(...at(.92,d*(26-20*m)),...at(1.058-m*.09,d*(49-42*m)+flick*(1-.6*m)));
    finish(null,i%2?'#fff5d3c7':'#cf542955',i%2?1.6:1)
   }
  }
  const nose=at(0),tail=at(.84);
  line(contour,null,0,grad(...nose,...tail,...(red?['#f95a27','#e54420','#e84b1e','#ff8833']:['#fffadb','#fff5da','#fff7e6','#ffcd95'])));
  for(const d of [-1,1])line(edge(0,.745,u=>d*width(u)),'#184a5f9c',2.2);
  g.save();line(contour);g.closePath();g.clip();
  function patch(u,v,a,b,col,fracture){
   const pts=[];
   for(let i=0;i<42;i++){
    const f=i*T/42,k=1+.12*sin(f*3+v)+.09*cos(f*6+v)+(rng()-.5)*fracture;
    pts.push(at(u+k*a*cos(f),v+k*b*sin(f)))
   }
   line(pts,null,0,col)
  }
  const base=red?'#fff4da':'#fc4b21';
  for(const [u,v,r,b] of red?
   [[.054,15,.068,15],[.2,-34,.078,31],[.325,34,.119,31],[.52,-12,.087,24],[.69,8,.069,21],[.8,-8,.078,17]]:
   [[.107,1,.076,29],[.254,-30,.066,39],[.32,-20,.071,39],[.39,22,.078,27],[.493,-7,.046,22],[.575,17,.065,24],[.716,-9,.055,22]]){
   patch(u,v,r,b,base,.19);
   if(!red)patch(u-.014,v+1,r*.83,b*.71,'#f8361d',.22)
  }
  if(red){
   for(const [u,v,r,b] of [[.23,16,.027,14],[.39,-32,.048,24],[.438,-21,.034,15],[.52,15,.047,11],[.62,6,.034,10],[.753,-14,.024,8]]){
    patch(u,v,r,b,'#27313f',.41);patch(u+.012,v-2,r*.6,b*.6,'#162338',.44)
   }
   for(let j=0;j<15;j++)oval(...at(.29+.4*rng(),(rng()-.5)*55),rng()*3+1,2,0,'#302936')
  }
  // Side shading, lustrous dorsal stripe and rows of scale crescents.
  for(const d of [-1,1]){
   for(let j=0;j<8;j++){
    const k=1-j*.062;
    const pts=edge(0,.84,u=>width(u)*d*k).concat(edge(.84,0,u=>width(u)*d*1.4));
    line(pts,null,0,d===1?'#4522430d':'#bf362408')
   }
  }
  line(body(.38,.065,.8),null,0,'#fff4c919');
  for(let row=-4;row<=4;row++)for(let j=0;j<16;j++){
   const u=.225+j*.034+Math.abs(row%2)*.017,w=width(u),v=row*w*.19,size=w*.116;
   if(rng()>.74)continue;
   g.beginPath();g.moveTo(...at(u,v-size));g.quadraticCurveTo(...at(u+.025,v),...at(u,v+size));
   finish(null,rng()>.4?'#fffde774':'#9c381c26',rng()*1.15+.65)
  }
  for(let i=0;i<53;i++){
   const u=rng()*.71+.057,v=width(u)*(.3-rng()*.82);
   oval(...at(u,v),rng()*2.2+.7,.7+rng(),t,'#fffee58a')
  }
  for(const d of [-1,1]){
   const p=at(.189,d*35),q=at(.176,d*13);
   g.beginPath();g.moveTo(...p);g.quadraticCurveTo(...at(.215,d*26),...q);
   finish(null,red?'#952f27b8':'#c15d4673',1.8);
   line(edge(.04,.156,(u,k)=>d*width(u)*(.72+.1*sin(k*PI)),26),'#ffffe2bc',2.1)
  }
  g.restore();
  for(const d of [-1,1])line(edge(.751,.827,(u,k)=>d*(9+6*k)),'#fff1c6a9',1.4);
  line(edge(.05,.6,u=>-width(u)*.954),'#fff9ccbd',2.1);
  line(edge(.065,.135,u=>-width(u)*.38),'#fffff39e',4.1);
  // Dorsal fin is translucent, tapering back over the body.
  const ridge=edge(.33,.68,(u,k)=>-sin(PI*k)*(8+4*cos(8*k+phase)));
  line(ridge.concat(edge(.68,.33,u=>1)),'#ffcd7b99',1.3,'#ffe3a685');
  line(ridge,'#fff7d6c4',1.7);
  for(const d of [-1,1]){
   const v=d*width(.091)*.924,p=at(.091,v);
   oval(...p,7.1,7.1,0,'#ffc362',outline,1.1);
   oval(...p,5.15,5.15,0,'#172238');oval(p[0]-1.65,p[1]-1.6,1.8,1.8,0,'#fff');
   oval(...at(.046,d*16),1.7,2.6,t,outline);
   const b=at(.018,d*13);g.beginPath();g.moveTo(...b);
   g.quadraticCurveTo(...at(-.013,d*30),...at(.04,d*(45+sin(phase)*3)));finish(null,red?'#ffb755':'#ffdfb4',1.9)
  }
  g.beginPath();g.moveTo(...at(.009,-11));g.quadraticCurveTo(...at(.023,-1),...at(.007,10));finish(null,'#882c2baf',1.8)
 }
 function ripples(g,t){
  const rng=random(243),{star,oval,line}=painter(g);
  for(const [x,y,delay,r] of [[301,214,0,88],[614,537,.54,130],[432,615,.77,64],[765,252,.1,76],[173,463,.59,60]]){
   for(let k=0;k<3;k++){
    const v=(t/T+delay+k/3)%1;
    g.save();g.globalAlpha=pow(1-v,1.55);
    for(const [begin,end] of [[.14,2.3],[2.63,4.1],[4.49,6]]){
     g.beginPath();g.ellipse(x,y,9+v*r,5+v*r*.69,-.23,begin,end);
     g.lineWidth=k===0?2.4:1.55;g.strokeStyle='#faffffcc';g.stroke()
    }
    g.restore()
   }
  }
  for(let k=0;k<75;k++){
   const x=960*rng(),y=720*rng(),size=rng(),f=1+sin(t*2+rng()*T),d=1.5+f*size;
   g.globalAlpha=.18+.4*f;
   if(k%5===0)star(x,y,2+d*1.7,'#fffde2');
   else oval(x+f*4,y,d*2.6,d*.56,-.24,'#e3fff4')
  }
  g.globalAlpha=1
 }
 function make(){
  const layers=[];
  function paint(name,fn){
   const c=canvas(W,H),g=context(c);g.save();g.scale(W/960,H/720);g.lineJoin=g.lineCap='round';fn(g);g.restore();
   const l=layer(name,c);layers.push(l);return l
  }
  paint('Sunlit water',water);
  for(let i=0;i<N;i++){
   const t=i*T/N;
   const l=paint('Koi '+String(i+1).padStart(2,'0'),g=>{koi(g,t,false);koi(g,t,true);ripples(g,t)});
   l.visible=!i;l.hold=1
  }
  paint('Water lilies',leaves);
  return {name:'Lily Pond',width:W,height:H,background:'#ffffff',layers,active:1,motion:{fps:12,mode:'loop',onion:false,tint:24}}
 }
 return {make}
})();
