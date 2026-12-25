/* Lantern Ferry • a layered river study for painting with light.
   All marks and paper grain are generated locally at document resolution. */
const Lantern=(()=>{
 const W=1440,H=960,Y=568,TAU=Math.PI*2;
 const {cos,sin,abs,round,floor,pow,sqrt}=Math;
 function make(){
   let seed=91278011;
   const rand=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
   const range=(a,b)=>a+rand()*(b-a),pick=a=>a[Math.floor(rand()*a.length)];
   let g;const layers=[];
   function add(name,fx){
     const l=layer(name,canvas(W,H));if(fx)l.fx=fx;
     layers.push(l);g=context(l.canvas);g.lineCap='round';g.lineJoin='round';return l
   }
   function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
   function oval(x,y,w,h,c,a=0){
     g.fillStyle=c;g.beginPath();g.ellipse(x,y,w,h,a,0,TAU);g.fill()
   }
   function path(d,fill,stroke,width=1){
     const p=new Path2D(d);if(fill){g.fillStyle=fill;g.fill(p)}
     if(stroke){g.strokeStyle=stroke;g.lineWidth=width;g.stroke(p)}
   }
   function line(x,y,u,v,c,t=1){g.strokeStyle=c;g.lineWidth=t;g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.stroke()}
   function stops(q,colors){colors.forEach((c,i)=>q.addColorStop(i/(colors.length-1),c));return q}
   function grad(y,end,...c){return stops(g.createLinearGradient(0,y,0,end),c)}
   function glow(x,y,r,...c){return stops(g.createRadialGradient(x,y,0,x,y,r),c)}
   function local(x,y,s,angle,fn){g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);fn();g.restore()}
   function spark(x,y,s,c){
     local(x,y,s,0,()=>path('M-1 0 Q0 0 0 -1.6 Q0 0 1 0 Q0 0 0 1.6 Q0 0 -1 0',c))
   }
   function leaf(x,y,s,a,c){
     local(x,y,s,a,()=>path('M0 0 Q9 -5 24 -2 Q11 3 0 0',c))
   }
   function ridge(x,y,w,h,col,salt){
     g.fillStyle=col;g.beginPath();g.moveTo(x,Y+2);
     for(let i=0;i<=w;i+=2){
       let t=i/w;
       const v=.31*sin(11*t+salt)+.18*sin(22*t+salt)+.04*sin(62*t+salt)+.024*sin(217*t+salt)+.008*sin(438*t);
       const fade=Math.min(1,x>0?i/103:1,x+w<W?(w-i)/104:1);
       g.lineTo(x+i,Y+2+(y-h*(.43+v)+range(-2,2)-Y-2)*(.5-.5*cos(Math.PI*fade)))
     }
     g.lineTo(x+w,Y+2);g.closePath();g.fill()
   }
   add('01   ·   Apricot sky');
   rect(0,0,W,Y+1,grad(0,590,'#181e50','#433872','#9c5385','#f48687','#ffbb87','#ffe39e'));
   const X=895,M=295;
   rect(0,0,W,Y,glow(X,M,525,'#ffe791a0','#ff9f7b41','#ff5f4a00'));
   for(let i=0;i<360;i++){
     const x=rand()*W,y=rand()**1.7*318;
     g.globalAlpha=range(.24,.95)*(1-y/380);
     oval(x,y,rand()*1.35+.28,rand()*.9+.45,'#fff5d6');
     if(i%39===0)spark(x,y,range(2.3,5.2),'#ffefd0')
   }
   g.globalAlpha=1;
   oval(X,M,189,189,glow(X,M,189,'#fff5a5','#ffdb8e77','#ffdb8e00'));
   oval(X,M,94,94,grad(M-94,M+96,'#fffed8','#fff1b6','#ffd785'));
   for(let i=0;i<186;i++){
     const x=range(-79,79),y=range(-89,89);
     if(x*x+y*y<82*82)oval(X+x,M+y,range(2,9),range(.3,2.6),'#ffd39130')
   }
   function cloud(x,y,s,dark){
     const c=dark?'#cca0ad42':'#ffe5ba73';
     local(x,y,s,-.04,()=>{
       for(let i=0;i<26;i++){
         const t=range(-1,1),h=1-t*t;
         oval(t*136,range(-8,6)*h,range(19,68)*h+5,range(1,9)*h+1,c)
       }
       for(let i=0;i<18;i++){
         const t=range(-200,200);
         line(t,15+i*1.1,t+range(15,145),14+i*1.12,dark?'#fff0da31':'#fff0be88',rand()*1.4+.3)
       }
     })
   }
   for(const spec of [[304,140,1.22,true],[1200,113,.92,true],[1028,204,.55,true],[1112,263,.87,false],[706,324,.98,false],[427,266,.67,true],[80,340,1.45,false],[1363,371,.64,false],[758,396,.8,false]])cloud(...spec);
   for(let i=0;i<55;i++){
     const x=rand()*W,y=range(295,482);
     line(x,y,x+range(12,163),y-1.8,'#ffe1a745',range(.4,2.2))
   }
   add('02   ·   Distant hills');
   ridge(-2,520,1448,136,grad(365,Y,'#ad5d80','#ee8e84','#ffcb92'),.36);
   ridge(-2,548,1448,132,grad(414,Y,'#904f80','#bf6383','#f7a983'),1.98);
   ridge(-2,555,886,242,grad(306,Y,'#533e72','#864674','#cb7084'),1);
   ridge(1070,583,470,262,grad(300,Y,'#604b80','#af6284'),2.15);
   for(let i=0;i<53;i++)oval(rand()*W,range(467,555),range(15,200),range(1,3),'#ffc99737');
   const tree=(x,y,s,c)=>{
     local(x,y,s,0,()=>{
       line(0,1,.6,-64,c,2.4);
       for(let j=0;j<9;j++){
         const t=-62+j*6.4,w=3+j*1.38;
         for(const a of [-1,1]){
           const e=w*range(.64,1.23);
           path('M0 '+(t-11)+' Q'+a*e*.3+' '+(t-1)+' '+a*e+' '+(t+5)+' L0 '+(t+range(3,8))+'Z',c)
         }
       }
     })
   };
   const lights=[];
   function town(x,y,w,h,c,skew){
     for(let i=0;i<5;i++){
       const a=x+i*w/5,b=y-h*range(.34,.96),p=w/6;
       rect(a,b,p,y-b,c);
       path('M'+(a-3)+' '+(b+2)+' l'+(p*.58)+' '+(-h*.21)+' l'+(p*.68)+' '+h*.21+'Z',c);
       for(let z=a+3;z<a+p-3;z+=5)if(rand()>.46)lights.push([z,b+range(3,7),range(1.5,3),range(1.2,4.6)])
     }
   }
   function tower(x,y,s,c){
     local(x,y,s,0,()=>{
       line(0,-121,0,-191,c,2.5);
       for(let j=0;j<6;j++)oval(0,-162-j*4,7-j*.83,1.25,c);
       oval(0,-188,2.4,3.2,c);
       rect(-18,-119,36,120,c);
       for(let i=0;i<4;i++){
         const a=-119+i*31,w=33+i*6;
         rect(-w*.61,a,w*1.22,27,c);
         for(let j=-2;j<=2;j++)lights.push([x+(j*7.8-1.7)*s,y+(a+5)*s,3*s,10*s]);
         rect(-w*.71,a+17,w*1.42,3,c);
         line(-w*.69,a+11,w*.69,a+11,c,1.7);
         for(const side of [-1,1]){
           g.save();g.scale(side,1);g.translate(0,a);
           path('M0 -31 C4 -23 '+(w*.4)+' -2 '+w+' -14 Q'+(w-.5)+' -2 '+(w*.68)+' 0 L0 2Z',c);
           line(w,-13,w+2,-17,c,1.4);
           g.restore()
         }
       }
       rect(-42,-11,84,11,c)
     })
   }
   add('03   ·   The river town');
   ridge(-2,586,730,166,grad(404,Y,'#583963','#75517b','#8e5676'),.8);
   for(let i=0;i<43;i++){
     const x=rand()*566,y=513+40*x/566;tree(x,y,range(.35,1),'#554069')
   }
   tower(387,474,.89,'#49345e');tower(1186,486,.51,'#674269');
   path('M0 435 Q179 505 344 459 Q435 437 493 509 Q551 518 582 552 L710 563 L710 571 H0Z',grad(440,570,'#493461','#784567'));
   path('M980 571 Q1036 542 1110 535 Q1150 471 1193 477 Q1270 389 1440 418V571Z',grad(406,571,'#513560','#774767'));
   for(let i=0;i<90;i++){
     const x=range(1115,W),y=535-(x-1115)*.29+range(-19,7);
     tree(x,y,range(.3,.86),'#4b345c')
   }
   for(let j=0;j<2;j++){
     for(let x=0;x<686;x+=116)town(x,Y-j*21,132,range(26,59),j?'#5a3c64':'#442d57');
     for(let x=1042;x<W;x+=111)town(x,Y-j*18,131,range(25,61),j?'#553863':'#412b53')
   }
   for(const [x,y,w,h] of lights)rect(x,y,w,h,pick(['#ffc37b','#ff985d','#ffd599','#eb7965']));
   // A bridge of stone arches crosses the remaining band of haze.
   const quay='#4c3054';
   path('M502 563 Q814 520 1109 561 L1111 568 Q809 538 498 570Z',quay);
   for(let i=0;i<9;i++){
     const x=556+i*62,h=17+11*sin(i/9*Math.PI);
     path('M'+x+' 570v-'+h+'h62v'+h+'h-5q-23 -'+(h*1.7)+' -52 0Z',quay)
   }
   for(let i=0;i<28;i++){
     const x=531+i*21,y=553-15*sin(i/27*Math.PI);
     line(x,y,x,y-7,quay,2);if(i%3===0)rect(x-1.1,y-8,2.9,3,'#ffe599')
   }
   path('M526 547 Q813 512 1112 549',null,quay,2);
   // Migrating birds over the shoulder of the moon.
   for(const [x,y,k] of [[663,218,.7],[768,273,1.16],[824,263,.78],[689,255,.99],[738,304,.64],[801,306,.55],[1088,378,.42],[1114,360,.66]]){
     local(x,y,k,range(-.44,.38),()=>path('M-17 -4 Q-4 -5 0 1 Q6 -7 16 -8 Q4 -4 0 5 Q-5 -1 -17 -4Z','#422e54'))
   }
   const skyline=compositeProject({width:W,height:H,layers,background:null});
   add('04   ·   Ripples');
   rect(0,Y,W,H-Y,grad(Y,H,'#de7f88','#765282','#484475','#243764','#141f45'));
   g.save();g.globalAlpha=.42;
   for(let j=0;j<H-Y;j++){
     const u=j/(H-Y),ox=(sin(j*.43)+sin(j*.097)+range(-1,1))*u*28;
     g.drawImage(skyline,0,Y-j-1,W,1,-46+ox,Y+j,W+92,1)
   }
   g.restore();skyline.width=1;
   for(let i=0;i<2350;i++){
     const y=rand()**1.7,x=range(-80,W),n=Y+y*(H-Y);
     const a=range(1,32)*(.4+3*y);
     rect(x,n,a,range(.4,1.5+3*y),pick(['#211d4754','#3d315a73','#8f639955','#37446f75','#ffa99b29','#8490bb42']))
   }
   const stream=(x,y,h,w,colors)=>{
     for(let i=0;i<h*1.55;i++){
       const k=rand()**1.6,yy=y+h*k,t=range(-.6,1);
       const u=x+range(-w,w)*(.3+k*.8)+sin(yy*.113)*k*w*.27;
       g.globalAlpha=(1-k*.85)*range(.3,.96);
       oval(u,yy,range(1,w*.8),range(.45,1.2+k*1.5),pick(colors))
     }
     g.globalAlpha=1
   };
   stream(899,568,335,78,['#ffc084','#fa8b66','#ffe396','#f88a72']);
   for(const x of [81,172,330,396,504,688,1155,1278,1357])stream(x,Y,range(36,124),range(6,16),['#e57074','#ffab70','#ffbc83']);
   for(let i=0;i<120;i++){
     const x=range(13,1420),y=range(575,811);
     line(x,y,x+range(6,83),y+.4,'#efe2b975',range(.3,1.2))
   }
   add('05   ·   Homeward');
   // The punt follows the bright reflection towards the distant bridge.
   const hull='#181b38',wine='#422441',post='#2c1b34';
   oval(761,725,286,17,'#171b3bb5');
   for(let i=0;i<150;i++){
     const y=rand(),x=range(524+67*y,965-28*y);
     oval(x,723+y*96,range(7,61),range(.7,4.4),pick(['#281d4099','#241732b0','#25224b94']))
   }
   stream(666,722,149,39,['#ea6660','#f7a259','#ffda78']);
   stream(882,724,138,29,['#da414b','#ff814c','#ffcb69']);
   path('M478 662 Q562 689 692 682 Q903 688 1067 645 Q1037 690 946 718 C877 732 687 739 574 718 Q501 702 478 662Z',hull);
   path('M487 670 Q704 721 1057 655 L1031 677 Q776 735 508 691Z',grad(664,721,'#97414b','#54243e','#271b35'));
   path('M476 661 Q562 688 699 682 Q899 686 1068 644',null,'#e87451',4);
   path('M513 692 Q758 732 1031 676',null,'#bc6153',2);
   for(let i=0;i<31;i++){
     const u=i/30,x=509+515*u,y=676+21*sin(u*3.1)-16*u;
     line(x,y,x+2,y+9,'#42233c',2)
   }
   path('M548 671V579 Q551 525 587 516 L841 498 Q887 507 902 562 V668Z',wine);
   rect(570,569,300,103,grad(569,672,'#a54540','#fd9e44','#963640'));
   for(let j=0;j<8;j++){
     const x=570+j*37;
     rect(x+3,570,32,85,grad(570,659,'#d9533a','#ffd678','#ffad41','#d95630'));
     rect(x,563,5,113,post);
     for(let k=1;k<4;k++)line(x+9*k,571,x+9*k,654,'#a33131ab',.9);
     for(let k=0;k<7;k++)rect(x,573+k*12,37,1.3,'#933339a1')
   }
   rect(571,589,294,4,wine);rect(567,631,309,3,'#8d343c');rect(572,653,303,5,post);
   for(let i=0;i<10;i++)rect(565+i*35,651,4,27,post);
   for(const x of [560,603,706,744,819,868]){
     rect(x,541,8,136,post);rect(x,573,1.8,90,'#ef9854')
   }
   path('M513 578 Q546 567 555 527 Q576 507 633 508 L788 494 Q861 488 887 523 Q900 550 932 555 Q752 590 513 578Z',grad(490,579,'#272043','#653147','#391f3a'));
   for(let x=562;x<882;x+=8){
     const y=514-(x-562)*.043,t=(x-717)/160;
     path('M'+x+' '+y+' q'+(t*11)+' 43 '+(t*34)+' '+(60-t*4-7*t*t),null,'#df655146',1.7)
   }
   path('M515 577 Q758 593 930 556 L915 567 Q760 599 543 585Z',post);
   path('M516 576 Q742 591 931 555',null,'#d56849',2);
   path('M541 536 Q605 527 726 522 Q856 515 898 542 Q867 522 836 491 L609 498 Q581 527 541 536Z',hull);
   path('M563 530 Q840 488 900 542',null,'#cf584a',2);
   line(599,497,846,490,'#cf694f',4);
   for(const [x,y] of [[602,491],[842,486],[519,568],[925,549]])oval(x,y,3.5,6,'#ffa956');
   rect(541,666,386,10,'#35203a');line(548,666,919,663,'#ff9056',2);
   // The ferryman, his scarf and a long bamboo pole.
   path('M947 669 L953 635 L951 608 L963 589 L980 591 L989 624 L998 642 L987 645 L989 663 L981 664 L973 643 L966 666Z',hull);
   oval(967,580,11,14,hull,.05);
   path('M940 582 L964 562 Q980 566 995 577Z',post);
   path('M938 581 L964 562 L996 577',null,'#ca7056',2);
   path('M956 600 Q947 605 939 610 L924 602 M981 598 Q987 607 1003 615',null,hull,7);
   path('M959 589 Q931 576 911 592 Q933 583 950 596Z','#d5483d');
   line(901,597,1113,653,'#211835',3.2);
   line(953,610,1030,631,'#feae61',.85);
   for(let j=0;j<6;j++){
     const t=j*5;
     path('M'+(933+t*3)+' '+(717+t)+' q'+(108-t*2)+' '+(-10+t*.6)+' '+(199+t*3)+' '+(5+t*.16),null,'#f0a0868a',1.5)
   }
   const lamps=[];
   function lamp(x,y,s,a=0){
     local(x,y,s,a,()=>{
       oval(0,1,19,25,grad(-23,25,'#a8283d','#ff6433','#ffb53f','#e94126','#9b2534'));
       oval(-2,0,13,22,glow(1,-4,22,'#fff5a5','#ffbb46','#ffad4505'));
       for(let j=-2;j<=2;j++)path('M'+(3*j)+' -22 q'+(11*j)+' 22 0 44',null,'#a231335f',.9);
       rect(-8,-25,16,4,post);rect(-7,21,14,4,post);
       line(0,24,0,33,'#f2ab55',1.1);
       for(let i=-1;i<2;i++)line(i,32,i+1,43+rand()*3,'#e24a34',1)
     });
     lamps.push([x,y,s])
   }
   for(let i=0;i<7;i++){
     const x=551+i*55,y=595-i*i*.4;
     line(x,577-i*i*.44,x,y-8,wine,1.6);lamp(x,y,.49,.05*sin(i))
   }
   for(const [x,y,s] of [[512,623,.81],[926,608,.93]]){
     line(x,y-60,x,y-12,post,1.3);lamp(x,y,s)
   }
   // Floating lanterns drift in and out of the reflected moonlight.
   for(let i=0;i<41;i++){
     const t=rand()**2,x=range(54,1390),y=579+t*350;if(x>470&&x<1100&&y>625&&y<740)continue;
     const s=.17+t*.86;
     local(x,y,s,range(-.04,.04),()=>{
       oval(0,4,29,3,'#ff936284');rect(-14,-2,28,3,'#341c3a');
       path('M-11 -2 L-12 -20 L2 -25 L13 -19 L11 -2Z',grad(-23,0,'#ffd875','#ff8d42','#ff5031'));
       path('M-11 -2 L-12 -20 L2 -16 L1 -2Z','#fff198b3');
       oval(0,-15,4.7,6,'#fff2a3')
     });
     lamps.push([x,y-s*11,s*.6]);stream(x,y+3,32*s,8*s,['#ff7843','#ffd985'])
   }
   add('06   ·   Willow shade');
   const ink='#12182e',indigo='#292143';
   path('M-10 -20 H462 Q359 19 306 30 Q171 58 113 181 Q56 360 64 554 Q75 742 175 886 L-10 817Z',grad(0,790,'#171832','#271831','#171b31'));
   path('M18 376 Q78 131 238 107 Q416 90 528 -21',null,ink,17);
   path('M80 558 Q52 258 163 187 Q280 96 387 75',null,'#281538',9);
   path('M1457 -20H1140 Q1221 45 1362 67 Q1381 101 1457 202Z',ink);
   path('M1454 164 Q1234 76 1160 61 Q1097 42 1065 -2',null,ink,13);
   for(let i=0;i<144;i++){
     const x=rand()<.64?range(4,620):range(1030,1440);
     const l=x<720?1-x/622:(x-1026)/417;
     const t=range(44,386)*l+range(0,57),ox=range(-80,80);
     const c=pick([indigo,ink,'#1c1836','#382044','#25203e']);
     path('M'+x+' -20 q'+ox+' '+(t*.63)+' '+(ox*.49)+' '+(t+8),null,c,range(.6,2.6));
     for(let y=0;y<t-20;y+=range(6,16)){
       const v=y/t,a=x+ox*(1.8*v-1.31*v*v);
       leaf(a,y,range(.5,1.78),range(.78,2.4),rand()<.13?'#562a54':c)
     }
   }
   for(const [x,y,s] of [[.5,780,1],[1460,756,-1]]){
     g.save();g.translate(x,y);g.scale(s,1);
     path('M-5 -110 Q101 -26 310 50 Q419 102 584 184 H-5Z',ink);
     for(let i=0;i<119;i++){
       const a=range(0,564),b=-50+235*a/564+range(-22,45),d=range(-74,86),h=(1-a/670)*range(68,254);
       const c=pick([ink,'#251a36','#0c1931','#1d2141']);
       path('M'+a+' '+b+' q'+(d*.12)+' '+(-h*.57)+' '+d+' '+(-h)+' q'+(-d*.66)+' '+(h*.49)+' '+(7-d)+' '+h,c);
       if(rand()<.17)for(let j=0;j<12;j++)leaf(a+d*(1-j*.036),b-h+j*3,range(.3,.81),range(-2.8,-.6),'#7d4557')
     }
     g.restore()
   }
   for(let i=0;i<530;i++){
     const right=rand()>.45,x=range(-10,569),y=782+183*x/569+range(-36,74),s=range(.6,2.55);
     leaf(right?W-x:x,y,s,range(-3,0),pick([ink,'#0c1a32','#252146','#3c264b','#212c4a','#33204a']))
   }
   add('07   ·   Swaying lanterns');
   path('M-16 15 Q172 281 600 -21 M1078 -20 Q1308 234 1480 167',null,'#221830',3.3);
   for(const [x,y,top,s,a] of [[147,323,130,2.84,-.1],[301,242,117,1.83,.06],[411,157,83,1.18,-.11],[489,110,44,.87,.08],[1197,167,80,1.1,.03],[1320,242,145,1.92,-.05],[1421,378,175,2.7,.18]]){
     line(x,top-6,x,y,'#241631',s);lamp(x,y,s,a)
   }
   for(let i=0;i<37;i++){
     const x=range(62,1422),y=range(86,490);
     if(x>666&&x<1014)continue;
     const k=range(.16,.76);
     local(x,y,k,range(-.47,.47),()=>{
       path('M-6 10 Q-13 -2 -10 -11 Q0 -14 10 -11 Q14 -1 6 10Z',grad(-13,10,'#fa5545','#ff9751','#fff58d'));
       oval(0,9,5,1.65,'#fff4bb')
     });lamps.push([x,y,k*.52])
   }
   const fire=LayerFX.style('Lantern');fire.glow.radius=47;fire.glow.color='#ff7d2d';
   const aura=add('08   ·   Amber light',fire);aura.blend='screen';
   for(const [x,y,s] of lamps){
     const r=s*58;
     oval(x,y,r,r,glow(x,y,r,'#ffb050a1','#ff631b42','#ff472300'));
     oval(x,y,s*6,s*8,'#ffe4905e')
   }
   // Grain sits on an independent layer so painters can change or hide it.
   const texture=add('09   ·   Washi grain');texture.blend='overlay';texture.opacity=.16;
   const im=g.createImageData(W,H),buf=new Uint32Array(im.data.buffer);
   for(let i=0;i<buf.length;i++){
     const k=round((rand()+rand())*112+14);buf[i]=0xff000000|k*0x010101
   }
   g.putImageData(im,0,0);
   const stars=LayerFX.style('Lantern');stars.glow.color='#ffb544';stars.glow.radius=13;
   const fleck=add('10   ·   Fireflies',stars);fleck.blend='screen';
   for(let j=0;j<310;j++){
     const x=rand()*W,y=rand()**.5*H,s=range(.44,2.8);
     if(y<538&&x>510&&x<1000)continue;
     oval(x,y,s,s*.84,pick(['#ffde83','#ffbd59','#ffd87293']));
     if(rand()<.13)spark(x,y,s*3,'#ffe8a2')
   }
   return {name:'Lantern Ferry',width:W,height:H,active:layers.length-1,layers,background:'#ffffff',sample:true}
 }
 return {make}
})();
