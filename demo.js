/* Wind at Cape Aoi. An original, seeded painting in editable raster layers. */
globalThis.makeDemo=()=>{
 const W=1440,H=1080,sea=603,layers=[];
 let s=462536,ctx;
 const rand=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);
 const r=(a,b)=>a+(b-a)*rand(), pick=arr=>arr[Math.floor(rand()*arr.length)];
 const canvas=(w=W,h=H)=>{let c=document.createElement('canvas');c.width=w;c.height=h;return c};
 const layer=name=>{let c=canvas();ctx=c.getContext('2d',{willReadFrequently:true});ctx.lineCap='round';ctx.lineJoin='round';layers.push({name,canvas:c})};
 const {sin,cos,PI,abs,min,max,floor,sqrt,round}=Math;
 const clamp=x=>max(0,min(1,x));
 const shade=(x,y,x2,y2,...colors)=>{
   let g=ctx.createLinearGradient(x,y,x2,y2);
   colors.forEach((c,i)=>Array.isArray(c)?g.addColorStop(c[0],c[1]):g.addColorStop(i/(colors.length-1),c));return g;
 };
 const vert=(y,Y,...c)=>shade(0,y,0,Y,...c);
 const draw=(p,c,d,w=1)=>{if(c){ctx.fillStyle=c;ctx.fill(p)}if(d){ctx.strokeStyle=d;ctx.lineWidth=w;ctx.stroke(p)}return p};
 const path=(str,...args)=>draw(new Path2D(str),...args);
 const poly=(pts,c,d,w)=>{
   let p=new Path2D();p.moveTo(pts[0],pts[1]);for(let i=2;i<pts.length;i+=2)p.lineTo(pts[i],pts[i+1]);
   if(c)p.closePath();return draw(p,c,d,w)
 };
 const line=(x,y,X,Y,c,w=1)=>{ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(X,Y);ctx.lineWidth=w;ctx.strokeStyle=c;ctx.stroke()};
 const rect=(x,y,w,h,c)=>{ctx.fillStyle=c;ctx.fillRect(x,y,w,h)};
 const dot=(x,y,w,h,c,a=0)=>{ctx.beginPath();ctx.ellipse(x,y,w,h,a,0,PI*2);ctx.fillStyle=c;ctx.fill()};
 const silk=(x,y,w,h,c,a=0)=>{
   let u=cos(a),v=sin(a);
   poly([x-w*u,y-w*v,x-w*u*.28-h*v,y-w*v*.28+h*u,x+w*u,y+w*v,x+w*u*.21+h*v,y+w*v*.21-h*u],c)
 };
 // Seamless value noise shared by the cloud contours, rock facets and meadows.
 const noise=new Float32Array(65536);for(let i=0;i<noise.length;i++)noise[i]=r(-1,1);
 const n=(x,y)=>{
   let X=floor(x),Y=floor(y);x-=X;y-=Y;x*=x*(3-2*x);y*=y*(3-2*y);
   let a=(X&255)+((Y&255)<<8),b=(X+1&255)+((Y&255)<<8);
   return (noise[a]*(1-x)+noise[b]*x)*(1-y)+(noise[a+256&65535]*(1-x)+noise[b+256&65535]*x)*y
 };
 const fb=(x,y)=>n(x,y)+.53*n(x*2.06+128,y*2.06)+.27*n(x*4.15,y*4.15+51)+.13*n(x*8.6,y*8.6)+.06*n(x*18,y*18);
 // Clear ultramarine to warm sea mist.
 layer('Sky');
 rect(0,0,W,H,vert(0,sea,'#125ab9',[.28,'#228ad6'],[.72,'#62cbeb'],'#ffedcf'));
 rect(0,0,W,sea,shade(0,420,1440,200,'#3be5f832','#2fa7ff00','#112abe3d'));
 for(let i=0;i<180;i++){
   let x=r(-400,1600),y=r(0,565),length=r(40,340);
   silk(x,y,length,r(1,6),'#def7ff05',-.18+.0003*y)
 }
 layer('Summer clouds');
 // High brush-thin wisps.
 for(let [x,y,m] of [[-100,175,440],[440,250,280],[1070,63,530],[1120,356,580],[100,342,260],[655,362,325]]){
   for(let i=0;i<100;i++){
     let k=rand(),dist=m*k,v=rand()**3*47;
     let px=x+dist,py=y-.29*dist+.00029*dist*dist+v;
     silk(px,py,r(20,104)*(1-.72*k),r(.4,3.2),'#faffff11',-.28+.00058*dist)
   }
 }
 // Billows are groups of overlapping curved lobes. Warp the outlines and
 // the reflected-light bands in the same noise space to keep their edges related.
 function billows(lobes,fade){
   const a=[],c=canvas(W,sea+4),g=c.getContext('2d',{willReadFrequently:true}),image=g.createImageData(W,c.height),pixels=image.data;
   for(let v of lobes){
     let [x,y,w,h]=v;
     a.push(v);
     for(let i=0;i<10;i++){
       let u=r(-3.05,.03),sz=r(.11,.37);
       a.push([x+w*cos(u)*.89,y+h*sin(u)*.88,sz*w,sz*h]);
     }
   }
   for(let b of a){b[4]=1/b[2];b[5]=1/b[3];b[6]=min(b[2],b[3]);b[7]=min(1,(b[2]+b[3])/105)}
   const pal=[[131,150,208],[163,186,228],[194,209,238],[225,232,244],[254,245,223],[255,255,246]];
   for(let y=0;y<c.height;y++){
     let row=a.filter(b=>abs(y-b[1])<b[3]+31);if(!row.length)continue;
     let mi=max(0,floor(min(...row.map(b=>b[0]-b[2])))-34),ma=min(W,max(...row.map(b=>b[0]+b[2]))+34);
     let active=[];
     for(let x=mi;x<ma;x++){
       if((x-mi)%20===0)active=row.filter(b=>abs(x+10-b[0])<b[2]+41);
       if(!active.length)continue;
       let dx=fb(x/46,y/37),dy=fb(80+x/40,y/34),fine=n(x/2.3,y/2.1)*.72;
       let X=x+dx*10+fine,Y=y+dy*9-fine,edge=-1e3,light=-1;
       for(let j=0;j<active.length;j++){
         let b=active[j],u=(X-b[0])*b[4],v=(Y-b[1])*b[5],sq=1-u*u-v*v;
         if(sq<-.17)continue;
         let d=sq*b[6];
         edge=max(edge,d);
         let ll=(-u*.29-v*.69+sqrt(max(0,sq))*.24)*b[7];
         if(d>-.75)light=max(light,ll+.14*clamp(d/48));
       }
       if(edge<-.9)continue;
       let brush=n(x/11,y/10)+.55*n(320+x/7,y/6)+.28*n(x/3.4,y/2.8);
       let t=(light+.16*dx-.05*dy+.04*brush+fade*.16)*5.5;
       t+=.27*sin(t*PI*2)/PI;
       let b=min(4,max(0,floor(t))),k=clamp(t-b),sky=clamp((y-440)/169)*.4;
       let idx=(x+y*W)*4,gr=r(-2.2,2.2)+brush*1.2;
       for(let i=0;i<3;i++)pixels[idx+i]=(pal[b][i]*(1-k)+pal[b+1][i]*k)*(1-sky)+[246,238,219][i]*sky+gr;
       pixels[idx+3]=255*clamp(.69+.42*edge);
     }
   }
   g.putImageData(image,0,0);ctx.globalAlpha=1-fade*.31;ctx.drawImage(c,0,0);ctx.globalAlpha=1;
 }
 billows([[41,560,330,105],[518,543,204,94],[763,576,199,84],[1184,565,183,102],[1458,506,226,138],[1368,414,82,91]],.85);
 billows([[-56,441,242,161],[101,389,124,109],[247,327,142,146],[350,274,143,154],[415,308,84,99],[457,454,184,159],[314,501,226,180],[635,509,108,79]],0);
 billows([[-7,518,214,142],[97,476,103,79],[170,529,182,93],[278,565,232,87],[495,573,208,76],[598,578,181,51],[802,581,94,57]],.47);
 billows([[1366,563,144,112],[1489,396,126,158],[1229,579,118,69]],.42);
 for(let i=0;i<186;i++){
   let x=r(-35,1480),y=r(491,612);
   silk(x,y,r(3,137),r(.6,4.2),'#fff8de20',-.07+.00055*(y-494))
 }

 // Receding coast. Separate ridge scales keep nearer headlands more angular.
 layer('Blue islands');
 function ridge(x0,x1,y,h,paint,dust,freq,seed){
   let outline=[x0,sea+9],ridgeY=x=>y-h*clamp((x1-x)/(x1-x0))**.63*(.93+fb(seed+x/freq,seed)*.32+fb(x/39,4.5)*.076);
   for(let i=x0;i<=x1;i+=2)outline.push(i,ridgeY(i)+r(-.6,.6));
   outline.push(x1,y,x1,sea+9);
   let mask=poly(outline,paint);ctx.save();ctx.clip(mask);
   for(let i=0;i<375;i++){
     let x=r(x0,x1),u=ridgeY(x),d=r(3,24);
     silk(x,u+r(0,h),d,r(1,5),dust,.63+sin(x/72)*.45+r(-.27,.27))
   }
   for(let i=0;i<118;i++){
     let x=r(x0,x1),u=r(y-7,y);
     rect(x,u,r(.4,5.4),r(.6,2.7),'#fff4d6a6')
   }
   ctx.restore();
 }
 ridge(-80,810,603,99,vert(473,608,'#829acf','#c1d1df'),'#c8d6ed48',183,35);
 ridge(-40,590,604,115,vert(476,620,'#5074aa','#94b8d0'),'#9cb6d142',142,22);
 ridge(-140,312,604,107,vert(494,611,'#285273','#637fa2'),'#9cccc417',86,6);
 path('M733 603 q28 -2 45 -11 q8 -3 21 -2 l29 8 32 5Z','#94b9ce');
 layer('Sea glass');
 rect(0,sea,W,H-sea,vert(sea,1040,'#2478b6',[.07,'#278dc2'],[.25,'#208ec2'],[.49,'#12abc5'],[.7,'#20cfc6'],'#57cdc3'));
 rect(0,sea,880,H-sea,shade(0,sea,890,sea,'#1260a047','#2c8fdc00','#7fffc700'));
 // Broad submerged shapes and horizontal facets of light.
 for(let i=0;i<2500;i++){
   const x=r(-170,1250),u=rand(),y=sea+u*386,w=r(10,145)*(.2+u);
   silk(x,y,w,r(1,7)*(.3+u),pick(['#075ca024','#a6edd511','#bceaf51a','#1c71a31c','#1f77bf2c']),.018*sin(x*.01+y*.014))
 }
 for(let i=0;i<3800;i++){
   let x=r(-90,1190),z=rand(),y=sea+411*z*z,w=r(.7,33)*(.25+z*z*.84),a=.035*sin(x/54+y/20);
   let v=n(x/(43+z*139),y/(29*z*z+4));
   let c=v>.45?'#f6feffba':v>-.19?'#a4ebe961':'#134e8c47';
   silk(x,y,w,r(.18,1.28)*(.42+z),c,a)
 }
 for(let i=0;i<1000;i++){
   const x=r(0,1),y=sea+rand()**1.4*311;
   let px=246+(x-.5)*r(40,470+(y-sea)*1.1);
   let z=clamp((y-sea)/310);
   if(rand()>.17+z*.49) silk(px,y,r(1,15)*(.24+z*1.2),r(.22,.98)*(.6+z),'#fffccdce',r(-.024,.024));
 }
 for(let i=0;i<16;i++){
   let x=r(50,385),y=r(634,832),w=r(2,8);
   silk(x,y,w*1.7,.63,'#fffbe5');silk(x,y,w,.8,'#fffbe5',1.54)
 }
 rect(0,sea,W,1.3,'#fffde7a4');
 function ship(x,y,k){
   ctx.save();ctx.translate(x,y);ctx.scale(k,k);
   dot(-2,2,34,1.7,'#225e96af');line(-16,2,67,1,'#fff9debc',1.3);
   poly([-17,-4,17,-4,12,1,-11,0],'#28416a');
   line(-2,-50,-2,-4,'#33506a',1);
   poly([-4,-46,-5,-10,-21,-8],'#fffae1');
   path('M0 -43 Q14 -21 13 -8 L0 -8Z','#fffff1');
   poly([2,-32,13,-8,9,-8],'#caccdd');
   poly([-3,-49,-3,-46,6,-48],'#e76038');
   for(let i=0;i<16;i++){let d=r(-12,10);silk(d,3+i*r(.3,1.6),r(.1,7),.7,'#f7efc786')}
   ctx.restore()
 }
 ship(389,710,.95);ship(516,646,.43);ship(119,646,.27);
 // Foam breaks along the base of the cliffs.
 for(let i=0;i<1750;i++){
   let x=r(479,1340),y=715+.21*(x-489)+19*sin(x/54)+24*n(x/71,9.42)+r(0,82);
   silk(x,y,r(2,54),r(.6,3.5),pick(['#b4f3d980','#96e9da71','#e3fff896','#edfff689','#0bc3bf69']),r(-.072,.071))
 }
 function rock(x,y,w,h){
   dot(x,y+1,w*1.2,h*.16,'#13486db7');
   const a=x-w,b=x+w;
   poly([a,y,a+w*.47,y-h*.74,x-w*.21,y-h,x+w*.49,y-h*.84,b,y-.12*h,x+w*.62,y+.13*h], '#294a64');
   poly([a,y,a+w*.47,y-h*.74,x-w*.21,y-h,x+w*.49,y-h*.84,x+w*.04,y-h*.73,x-w*.25,y-h*.5,x-w*.63,y], '#868084');
   poly([x-w*.21,y-h,x+w*.49,y-h*.84,x+w*.07,y-h*.73,a+w*.47,y-h*.74],'#c2b3a1');
   for(let i=0;i<21;i++)silk(r(a-w*.4,b+w*.4),r(y-1,y+h*.25),r(.5,w*.77),r(.5,1.5),'#f5fff6b3',r(-.016,.016))
 }
 for(let p of [[511,829,27,18],[469,838,11,8],[556,802,37,33],[598,814,27,22],[721,852,30,19],[744,858,13,10],[541,848,11,10],[119,926,43,22],[183,935,21,15],[209,926,8,9],[412,868,13,12]])rock(...p);

 layer('Headland');
 const high=x=>629+.00054*(x-1092)**2+.027*(x-1092)+5.4*fb(x/172,81.2);
 const rim=x=>high(x)+clamp((x-488)/602)*(6+123*(.5+.24*fb(x/80,28)));
 function bank(a,b,fn,bottom,paint){
   let pts=[a,bottom];for(let x=a;x<=b;x+=7)pts.push(x,fn(x));pts.push(b,bottom);
   return poly(pts,paint)
 }
 // Stone face cut into the hillside.
 let foot=x=>771+.186*(x-544)+31*fb(x/90,11);
 let face=[563,777];
 for(let x=565;x<1343;x+=3)face.push(x,high(x));
 for(let x=1342;x>=565;x-=3)face.push(x,foot(x)+r(-3,2));
 ctx.save();ctx.clip(poly(face,vert(690,886,'#894a48','#26394e','#274357')));
 for(let i=0;i<93;i++){
   let x=555+i*7+r(-14,10),y=high(x)-24,w=r(6,96),d=foot(x)-y+r(0,80);
   let c=pick(['#32415c','#745d62','#504458','#6c5f65','#474556','#233e52']);
   let hue=pick(['#b08670','#9e7461','#ab8069','#ecaf75','#cf9166']);
   poly([x,y,x+w,y,x+w*.97,y+d*.55,x+w*.66,y+d,x-w*.24,y+d,x+w*.1,y+d*.5],c);
   let u=r(.14,.51);
   poly([x,y,x+w*u,y,x+w*u*.88,y+d*.5,x-w*.18,y+d*.76,x-w*.3,y+d*.87,x-w*.09,y+d*.34],hue);
   for(let j=0;j<19;j++){
     let k=r(0,1),px=x+r(-8,w),py=y+d*k;
     silk(px,py,r(1,21),r(.54,4.5),pick(['#322f4569','#ffca8a80','#172b4352']),r(-2,-.7))
   }
 }
 rect(523,701,911,350,vert(706,888,'#42353626','#253c5f4d','#123a51c9'));ctx.restore();
 for(let i=0;i<45;i++){
   let x=r(600,980);
   rock(x,foot(x)-3,r(5,27),r(5,25));
 }
 // Meadow cutouts, rim bushes, a sunny grass surface.
 for(let i=0;i<460;i++){
   let x=r(577,1409),y=rim(x)+r(0,17);
   dot(x,y,r(4,31),r(4,19),pick(['#314d47','#314a42','#445536','#263e40','#303e39']))
 }

 let profile=[];for(let x=566;x<=1446;x+=2)profile.push(x,high(x));
 for(let x=1446;x>=566;x-=2)profile.push(x,rim(x)+r(-2,8));
 let turf=poly(profile,shade(670,641,1386,820,'#d2ca58','#7db435','#439042'));
 ctx.save();ctx.clip(turf);
 for(let i=0;i<1530;i++){
   let x=r(566,1460),y=r(high(x)-10,rim(x)+20),l=r(2,32);
   let k=fb(x/123,y/30);
   silk(x,y,l,r(.44,4.4),k>.18?'#ffec764e':k<-.22?'#164c5353':'#6cb44186',-.19+r(-.18,.13))
 }
 ctx.restore();
 function shrub(x,y,size,light){
   const palette=light?['#1e4550','#24594b','#437c35','#719b2b','#9eb335']:['#122d40','#1d4543','#346441','#4a813e','#659a34'];
   dot(x,y,size,size*.75,palette[0]);
   for(let i=0;i<38;i++){
     let j=r(0,2*PI),radius=sqrt(rand()),u=cos(j)*radius,v=sin(j)*radius*.8;
     let t=clamp(.41-.35*u-.5*v+r(-.22,.22));
     dot(x+u*size,y+v*size,size*r(.06,.28),size*r(.06,.26),palette[round(t*4)],j)
   }
 }
 for(let i=0;i<88;i++){let x=r(607,1013);shrub(x,rim(x)+r(1,12),r(3,16),true)}
 for(let i=0;i<57;i++){let x=r(1260,1450);shrub(x,high(x)-r(0,31),r(25,73),true)}
 for(let i=0;i<1580;i++){
   let x=r(575,1444),y=high(x)+r(-1,rim(x)-high(x)),h=r(1,6);
   line(x,y,x+r(-.3,2.1),y-h,pick(['#fff179be','#ffcf51ac','#3c792e9f','#a8be2eaa']),r(.4,2))
 }

 layer('The light station');
 // Keeper's cottage and the warm plane of its roof.
 const dark='#273653',deep='#152d43',trim='#92abb7',cream='#ffefcb',sun='#fffdea',red='#be3b25',hot='#f9612a';
 function win(x,y,w,h,lit){
   rect(x-3,y-4,w+6,h+8,lit?'#d1a991':'#435984');
   rect(x-1.6,y-2,w+3.2,h+6,lit?'#f7ebca':'#b9cedb');
   rect(x,y,w,h,vert(y,y+h,deep,'#335475','#71a0ad'));
   rect(x+w*.46,y,1.5,h,'#eeebc9');rect(x,y+h*.38,w,1.5,'#d9e2dc');
   rect(x-4,y+h+2,w+9,2.8,lit?'#fff9d9':'#a3afc7')
 }
 poly([934,646,1217,694,1385,690,1278,643,1020,618],'#1e53549c');
 poly([1086,559,1160,502,1285,560,1285,632,1090,639],cream,dark,1.8);
 poly([1171,554,1285,558,1285,632,1171,635],vert(552,632,'#697797','#98abbb','#b2b8ac'));
 rect(1212,495,22,44,'#fff0c8');rect(1225,495,9,44,'#7291ac');
 rect(1208,492,30,6,deep);rect(1209,489,28,4,'#a84a31');
 poly([1072,562,1124,497,1230,500,1301,566,1170,564,1125,510,1078,567],dark);
 poly([1123,496,1232,499,1303,561,1173,558],shade(1156,490,1184,562,'#dd4527','#cd3422','#982e29'));
 for(let i=0;i<25;i++){
   let f=i/25;
   line(1123+f*109,496+f*3,1173+f*130,558+3*f,pick(['#ffc16160','#99203255','#ff926630']),r(1.3,2.7))
 }
 for(let i=0;i<13;i++){
   let f=i/13;
   line(1124+f*50,496+f*62,1232+f*71,499+62*f,'#7a343055',1.2)
 }
 line(1123,496,1233,499,'#ff9c48',4);
 poly([1071,558,1123,493,1178,560,1171,560,1123,503,1081,562],'#ffdfac');
 poly([1081,562,1123,503,1171,560,1144,552,1119,516,1094,559],'#ad8c88');
 poly([1168,562,1284,565,1284,583,1182,576],'#586386');
 line(1169,562,1297,565,'#f1bf8c',2.4);
 dot(1122,543,9,9,'#b29e8d');dot(1122,543,6,6,dark);line(1116,543,1128,543,cream,1.3);
 win(1134,580,19,29,true);win(1195,585,17,22,false);win(1242,586,17,22,false);
 rect(1173,617,108,9,'#788598');
 for(let j=0;j<17;j++)shrub(1277+r(-11,59),633+r(-3,17),r(9,32),true);
 // Tapered limewashed tower. Distinct sun, half-light, cold shade, and blue rim.
 let tower=path('M958 300 Q950 452 927 631 Q990 653 1092 636 Q1067 442 1062 300Z',shade(933,448,1080,448,'#ffddaa',[.12,'#fff1c8'],[.27,'#fffbe3'],[.52,'#fff6d8'],[.72,'#f7dfc0'],'#ddddce'),dark,2.3);
 ctx.save();ctx.clip(tower);
 poly([1021,293,1068,288,1105,644,1021,653,1026,545,1028,471,1024,402],
   shade(1022,447,1083,446,'#949ab5','#7084a9','#83a7c3','#afccd0'));
 path('M1019 291 Q1035 452 1022 642 L1012 646 Q1029 445 1017 291Z','#ffd29b8f');
 path('M1053 303 Q1064 503 1082 661 L1102 661 L1070 303Z','#cae4d24f');
 poly([930,280,1095,278,1083,377,1023,363,979,338,946,328],'#57638891');
 poly([1039,580,1095,621,1099,649,1036,644],'#4e70934f');
 for(let i=0;i<760;i++){
   let x=r(922,1094),y=r(299,661);
   silk(x,y,r(.4,4),r(.36,2.4),pick(['#926f5d19','#93756f14','#fffae51d','#83999912']),r(-.2,.2))
 }
 for(let j=0;j<18;j++){
   let y=304+j*19.6;
   path('M925 '+y+' q87 13 174 3',null,'#85534715',1.2)
 }
 for(let j=0;j<4;j++){
   let y=326+j*74;
   poly([936,y,1083,y+6,1084,y+8,935,y+2],'#79535313')
 }
 // Windows face the sea. Dark reveal, reflected sky, sunlit stone sill.
 for(let [x,y,w,h] of [[999,354,14,28],[994,444,16,30],[989,523,17,32]]){
   poly([x-1,y+h,x+w+5,y+h,x+w+11,y+h+11,x+7,y+h+10],'#bd958c81');
   win(x,y,w,h,true);
   rect(x-5,y-5,w+10,4,'#fffce7');
   line(x,y+2,x+w*.45,y+1,'#659fb0',2)
 }
 for(let [x,y] of [[1045,400],[1053,483]]){
   poly([x,y,x+11,y-1,x+12,y+24,x+1,y+25],deep);
   line(x+4,y,x+6,y+24,'#4c7390',2);
   line(x,y+26,x+14,y+25,'#acbdca',3)
 }
 poly([947,610,1000,626,1096,624,1101,648,991,651,921,636],'#c7b9aa');
 path('M921 618 Q1006 644 1101 625 L1102 646 Q996 663 921 637Z','#71849d');
 path('M918 616 Q962 631 1021 631 L1020 647 Q969 647 919 631Z','#f6e0bd');
 ctx.restore();
 // Vermilion doorway and step.
 path('M963 641 L963 596 Q981 577 999 596 L999 644Z','#e7c8a0','#fffde3',5);
 path('M967 642 L967 597 Q981 583 995 597 L995 642Z',deep);
 path('M969 642 L969 600 Q980 590 992 598 L992 643Z','#ba3821');
 for(let i=972;i<994;i+=5)line(i,602,i,641,'#6d291ed9',1);
 rect(968,597,25,4,'#eb6c33');rect(974,605,13,13,deep);line(980,605,980,618,'#83adc5',1);
 dot(988,627,1.8,1.8,'#ffeb9d');
 poly([953,639,1004,642,1013,648,948,645],'#fce0ac');poly([948,645,1013,648,1015,653,947,649],'#858c88');
 // Projecting gallery and cast-iron supporting brackets.
 for(let i=0;i<=7;i++){
   let k=i/7,a=940+139*k,b=958+104*k,u=289+6*sin(k*PI);
   poly([a,u,b,u+38,b+5,u+25,a+10,u+6],k<.53?'#8d8078':'#30415d');
 }
 path('M944 288 L951 310 Q1012 320 1069 310 L1077 286Z',shade(949,296,1065,296,'#7c3735','#cc4222','#872331','#482d46'),dark,2);
 path('M947 301 Q1009 312 1071 301',null,'#fa8450',2);
 path('M929 279 Q1011 269 1090 280 L1090 292 Q1015 307 929 290Z',dark,deep,2);
 path('M930 278 L1090 279 L1089 285 Q1007 296 930 284Z',shade(928,282,1092,282,'#ffdd9e','#ec5630','#993033','#571e34'));
 // Lantern room with mirror glints showing through its blue glazing.
 poly([959,202,1061,204,1061,277,958,277],shade(958,220,1060,220,'#f39150','#be3927','#902832','#512a3b'),deep,2);
 rect(962,213,96,46,vert(212,256,'#182f50','#316b87','#7cd0e3'));
 poly([965,218,1000,213,985,251,965,253],'#8bd9eb');
 poly([969,213,980,213,965,241,965,227],'#fff2bfce');
 rect(1043,215,17,40,'#203b59');
 dot(1009,238,18,22,'#19304e');dot(1008,237,11.5,20,'#f9cb6d');
 rect(998,222,17,29,'#fff3ad');dot(1007,236,7,12,'#fffedc');
 for(let i=0;i<8;i++)line(997,224+i*4,1017,224+i*4,'#b16f41',1);
 for(let i of [961,974,992,1024,1045,1059]){
   line(i,210,i,266,deep,4);line(i-1,218,i-1,255,'#f79651',1.2)
 }
 rect(958,255,103,5,deep);
 for(let y of [258,267,275])line(960,y,1059,y,'#461e2eaf',1.2);
 rect(952,204,115,7,deep);
 path('M941 204 Q959 173 1007 160 Q1044 163 1077 205 Q1012 215 941 204Z',
  shade(953,184,1076,199,'#fc7e38','#f8491b','#d82b21','#86222e','#732434'),deep,2);
 path('M1007 160 Q1034 172 1043 208 L1077 205 Q1042 166 1007 160Z','#95203094');
 for(let i=0;i<11;i++){
   let px=944+i*13;
   path('M1008 162 Q'+(1007+(px-1007)*.76)+' 169 '+px+' 205',null,i<4?'#ffb959c9':'#6c122880',1.64)
 }
 path('M940 202 Q1011 210 1078 203 L1079 207 Q1008 215 941 206Z','#6f2328');
 path('M940 202 Q972 205 995 205',null,'#ffb24f',2);
 line(1008,166,1008,122,deep,3.5);line(1009,160,1009,125,hot,1);
 dot(1008,150,7,7,'#97302d');dot(1006,147,3.4,3,'#ffad42');
 dot(1008,162,13,4,red);dot(1008,124,2.8,2.8,dark);
 line(993,136,1027,136,deep,1.6);poly([993,136,1001,132,1001,139],deep);
 poly([1018,132,1028,130,1026,137,1029,141,1018,139],'#c33b25',dark,1);
 // Ring rail.
 for(let i=0;i<=12;i++){
   let k=(1-cos(i*PI/12))/2;
   line(929+k*160,246+7*sin(i*PI/12),929+k*160,280+8*sin(i*PI/12),deep,2.5)
 }
 for(let i of [246,262,279]){
   path('M929 '+i+' Q1003 '+(i+14)+' 1089 '+i,null,deep,i===246?3.5:2);
   path('M928 '+(i-1)+' Q958 '+(i+5)+' 984 '+(i+5),null,'#ffd178',.95)
 }
 for(let j=0;j<27;j++)shrub(r(1010,1122),639+r(-1,11),r(4,12),true);
 for(let j=0;j<20;j++)shrub(r(892,951),636+r(-2,8),r(6,16),true);

 layer('Meadow trail');
 const slope=x=>933-305*(x/1440)**3.7-93*(1-clamp(x/407))**2+11*fb(x/270,216)-60*clamp((x-744)/550)**2*(1-.86*clamp((x-1300)/140));

 let meadow=bank(-4,1444,slope,1083,shade(596,753,726,1098,'#bdc748',[.34,'#92ae31'],[.66,'#619532'],[.9,'#19714a'],'#2d6946'));
 ctx.save();ctx.clip(meadow);
 // Warm and cool masses in the grass.
 for(let i=0;i<7900;i++){
   let x=r(-70,1520),yy=slope(x),y=r(yy-12,1107),f=clamp((y-665)/427);
   let q=fb(x/184,y/78)+.3*fb(x/49,y/23)-.3*cos((x+2*y)/63);
   let c=q>.79?'#fff24b83':q>.19?'#d8d34375':q>-.12?'#8fbe33a3':q>-.52?'#30674165':'#13514d84';
   silk(x,y,r(4,49),r(1,12)*(.45+f),c,r(-.41,-.03)-x*.000047);
 }
 ctx.restore();
 // Sunlit path zigzags across the slope towards the station.
 let road=path('M953 648 Q1010 657 1086 654 C1171 649 1314 668 1254 700 C1202 731 1134 766 1149 799 C1177 850 980 848 832 942 Q738 1004 820 1090 L1102 1090 Q969 1040 1011 994 C1100 921 1368 876 1243 797 C1178 755 1358 718 1302 679 Q1233 639 1080 644 L996 644Z',
   vert(642,1075,'#c7ae61','#e1bd71','#f5d38c','#e8ae6c'));
 ctx.save();ctx.clip(road);
 for(let i=0;i<1660;i++){
   let y=r(652,1080),x=r(700,1441),f=clamp((y-625)/430);
   let col=pick(['#ffde96ab','#ffe6a875','#bd84586b','#eee09c79','#9b734a5e']);
   silk(x,y,r(.8,27)*(.42+f),r(.6,4.7)*(.31+f),col,r(-.37,.16))
 }
 for(let i=0;i<80;i++){
   let x=r(786,1363),y=r(739,1094),f=clamp((y-690)/337),w=r(1,12)*f;
   dot(x,y+1.5,w,w*.39,'#b07551',-.17);dot(x-1,y-1,w*.83,w*.38,'#efd385',-.17)
 }
 ctx.restore();
 ctx.save();ctx.clip(meadow);
 // Spindrift shadows, climbing hedge and grass blades.
 for(let i=0;i<7300;i++){
   let x=r(-20,1460),y=r(slope(x),1102);
   if(ctx.isPointInPath(road,x,y))continue;
   let g=clamp((y-571)/519),h=r(1,15)*(.18+g),a=r(-.18,1);
   let c=pick(['#ced844','#f0e268','#c0cd26','#acc63b','#3d8437','#4a881e','#468639','#62892a','#d7db2f']);
   poly([x-h*.18,y,x+a*h,y-h,x+.12*h,y-h*.16],c)
 }
 ctx.restore();
 for(let i=0;i<1970;i++){
   let x=r(-5,1448),y=slope(x)+r(-2,15),h=ctx.isPointInPath(road,x,y)?0:r(3,14)*(.5+(1440-x)*.0003);
   if(h)line(x,y,x+r(-2,8),y-h,pick(['#89a530','#629736','#88a934','#abc140','#d4d245','#cbd443']),r(.8,2.48))
 }
 // Weathered wire fence. The posts cast long violet shadows.
 function fence(posts){
   for(let i=1;i<posts.length;i++){
     let [x,y,h]=posts[i-1],[u,v,k]=posts[i],w=.75+h*.012;
     for(let f of [.81,.44])path('M'+x+' '+(y-f*h)+' Q'+(x+u)*.5+' '+((y+v-f*(h+k))*.5+5+h*.11)+' '+u+' '+(v-f*k),null,'#42312dc4',w);
   }
   for(let [x,y,h] of posts){
     let w=h*.096,lean=h*r(-.13,.09);
     poly([x-w,y,x+w,y-2,x+h*1.49,y+h*.38,x+h*1.41,y+h*.48],'#36504664');
     poly([x-w,y+2,x+lean-w,y-h,x+lean+w*.93,y-h+.4,x+w,y],'#684431',deep,.8);
     poly([x-w*.94,y,x+lean-w,y-h,x+lean-w*.1,y-h,x-w*.43,y],'#d0a66f');
     poly([x+lean-w,y-h,x+lean-w*.11,y-h-2,x+lean+w,y-h+.3,x+lean,y-h+1.4],'#f5dfa0');
     for(let k of [.81,.44])dot(x+lean*k,y-k*h,w*.4,w*.4,'#291f26');
     for(let j=0;j<20;j++){
       let u=x+r(-2,2)*w,v=y+r(-2,7);
       line(u,v,u+w*r(.1,1.6),v-r(.4,2.5)*w,pick(['#699d26','#46902d','#adbe2c','#d1de4c']),r(.74,2.3))
     }
   }
 }
 fence([[704,682,22],[739,669,24],[774,658,23],[809,652,22],[841,647,24],[870,642,22],[898,639,22]].map(([x,y,h])=>[x,high(x)+6,h]));
 fence([[531,1032,92],[676,962,81],[816,910,73],[921,864,59],[1004,827,52],[1077,784,41],[1139,745,33],[1194,713,28],[1240,689,25],[1250,696,20]].map(([x,y,h])=>[x,x<800?y:slope(x)+5,h]));
 // Closer patches of deep foliage.
 for(let i=0;i<133;i++){
   let x=r(0,774),y=1097-r(5,83)-91*(1-x/774);
   if(y>slope(x)-4)shrub(x,y,r(13,54),rand()<.19)
 }
 for(let i=0;i<121;i++){
   let x=r(1091,1480),y=1020-.59*(x-1170)+r(-53,181);
   shrub(x,y,r(13,59),rand()<.4)
 }

 layer('Seabirds');
 function gull(x,y,z,a,bright){
   ctx.save();ctx.translate(x,y);ctx.rotate(a);ctx.scale(z,z);
   path('M-36 -12 Q-14 -14 -1 -2 Q9 -13 18 -13 L34 -12 Q12 -11 1 4 L-2 4 Q-15 -10 -36 -12Z',bright?'#fffaed':'#24426c');
   if(bright)path('M-36 -12 Q-14 -14 0 1 Q10 -12 25 -12 L17 -9 L1 4 L-2 4 Q-16 -10 -36 -12Z','#a8bfe2');
   dot(-1,1,5.5,2.7,bright?'#fff9dd':'#253653',.07);ctx.restore()
 }
 gull(744,220,.69,-.16,true);gull(803,176,.43,.11,true);
 gull(696,169,.43,-.28,true);gull(860,222,.35,-.23,true);
 gull(444,385,.75,-.26,false);gull(521,350,.52,.17,false);gull(574,363,.31,.14,false);

 layer('Wildflowers');
 // Small sun-spots behind the detailed front row.
 for(let i=0;i<850;i++){
   let x=r(-60,1463),y=r(slope(x)-.7,1087);
   if(ctx.isPointInPath(road,x,y))continue;
   if(fb(x/81,y/37)<.16)continue;
   let rad=r(.21,2.6)*clamp((y-637)/268)+.44;
   dot(x,y,rad*1.2,rad*.78,pick(['#ffec80','#ffda34','#ffe472','#fffdf0','#ffe330','#ffb723','#fff6cc']))
 }
 function leaf(x,y,d,w,c,lean){
   const vx=d*lean;ctx.beginPath();ctx.moveTo(x,y);
   ctx.quadraticCurveTo(x+vx*.42-w,y-d*.44,x+vx,y-d);
   ctx.quadraticCurveTo(x+vx*.59+w,y-d*.35,x,y);ctx.fillStyle=c;ctx.fill()
 }
 for(let i=0;i<2430;i++){
   let left=rand()<.66,x=left?r(-60,793):r(1045,1490);
   let edge=left?min(1073,933+x*.2):1043-(x-1030)*.513;
   let y=r(edge,1175),h=r(4,91),k=r(-.74,1.16);
   let c=pick(['#0e4040','#1d6542','#1a483f','#106343','#427d34','#629f31','#95ab27','#91bc3e','#398448','#b9cd35']);
   leaf(x,y,h,r(1,9.5),c,k);
   if(rand()<.5)leaf(x+2,y,h*.66,r(2,9),c,k+r(.12,.53));
 }
 function daisy(x,y,size,h,white,tilt){
   const px=x+r(-.57,.23)*h;
   ctx.beginPath();ctx.moveTo(px,y+h);ctx.quadraticCurveTo(px+r(-13,15),y+h*.43,x,y);
   ctx.strokeStyle=pick(['#83a529','#3e7a2b','#609b37','#67992d']);ctx.lineWidth=size*.17+.68;ctx.stroke();
   const mid=x*.34+px*.66;
   leaf(mid,y+.73*h,h*r(.24,.5),size*.64,pick(['#83ae2c','#739d27','#a9bc2e']),r(-1.4,1.2));
   ctx.save();ctx.translate(x,y);ctx.rotate(tilt);ctx.scale(1,r(.43,.96));
   let count=white?10:7;
   for(let j=0;j<count;j++){
     let a=j*PI*2/count+r(-.13,.13),d=size*r(.34,.52);
     dot(d*cos(a),d*sin(a),size*r(.41,.69),size*r(.14,.3),white?pick(['#fffcdf','#fffdf0','#fffdf9','#f3e7cf','#fff6db']):pick(['#ffec48','#ffdc1b','#ffb805','#ffde09','#ffce00']),a)
   }
   dot(0,1,size*.36,size*.33,white?'#ed9123':'#d34e0e');
   dot(-.4,-.7,size*.26,size*.27,white?'#ffc61d':'#ff9513');
   dot(-size*.17,-size*.16,size*.13,size*.12,'#fff48a');ctx.restore()
 }
 for(const [x,y,w,h,size,count] of [[-18,847,154,47,8,23],[174,937,116,26,5,26],[440,989,197,35,7,29],[890,876,67,13,4,22],[1375,808,130,44,6,40],[134,1004,204,99,14,44],[633,1062,147,79,11,19],[1259,1014,176,95,14,53],[18,1008,154,121,17,15]]){
   let stems=[];
   for(let i=0;i<count;i++){
     let a=r(-1,1),b=r(-1,1);
     stems.push([x+a*w,y+b*h*(1-a*a*.46),size*r(.5,1.3),r(4,12)*size,rand()<.58,r(-.88,.39)])
   }
   stems.sort((a,b)=>a[1]-b[1]);for(let d of stems)if(!ctx.isPointInPath(road,d[0],d[1]+d[3])&&!ctx.isPointInPath(road,d[0],d[1]))daisy(...d)
 }

return {width:W,height:H,layers};};
