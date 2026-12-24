/* Air Mail, an original three-panel exercise. The painted sky and skyline
   support real path, lettering and frame layers that can be taken apart. */
function airMail(){
 const W=1800,H=1200,G=Geometry,ink='#192042',night='#293666',fur='#fff6df',shade='#cfdbef',blue='#526598',rose='#f35642',red='#bd3340',gold='#ffc34a',white='#ffffff';
 const layers=[],add=(name,d)=>{
   ArtData.validate(d);const l=layer(name,ArtData.render(d,W,H));l.drawing=d;layers.push(l)
 };
 const letter=(words,x,y,extra,angle=0)=>{
   const o={...Lettering.initial({x,y},'none',{width:W,height:H}),size:40,pad:22,leading:1.08,tracking:.4,edge:5,text:words,fill:ink,stroke:ink,edgeColor:ink,...extra};
   o.matrix=G.mul(o.matrix,G.rotate(angle));add(words,{kind:'text',items:[o]})
 };
 const page={kind:'panels',width:9,gutter:29,stroke:ink,paper:'#ffffff',
   items:[[[42,42],[1008,42],[1008,1158],[42,1158]],[[1046,42],[1758,42],[1758,460],[1046,622]],[[1046,660],[1758,498],[1758,1158],[1046,1158]]]
    .map(a=>Comics.panel(a.map(([x,y])=>({x,y}))))};
 const c=canvas(W,H),g=context(c);g.lineJoin='round';g.lineCap='round';
 const rect=(color,x,y,w,h)=>{g.fillStyle=color;g.fillRect(x,y,w,h)};
 const ellipse=(color,x,y,a,b)=>{g.fillStyle=color;g.beginPath();g.ellipse(x,y,a,b,0,0,Math.PI*2);g.fill()};
 const stroke=(color,w,def)=>{g.strokeStyle=color;g.lineWidth=w;g.stroke(new Path2D(def))};
 const fill=(color,def)=>{g.fillStyle=color;g.fill(new Path2D(def))};
 function gradient(y1,y2,...stops){
   const ramp=g.createLinearGradient(0,y1,0,y2);
   stops.forEach((v,i)=>ramp.addColorStop(i/(stops.length-1),v));return ramp
 }
 let seed=72;const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 function section(index,draw){
   g.save();g.clip(Comics.trace(page.items[index].points));draw();g.restore()
 }
 function cloud(x,y,w,h,color,edge){
   g.save();g.translate(x,y);g.scale(w/300,h/100);
   fill(edge,'M-31 82 Q-43 73 24 69 Q41 48 73 54 Q101 14 143 30 Q167 -12 210 14 Q249 20 245 47 Q273 45 280 69 Q353 76 322 81 L182 87 L207 92 L54 94 L109 86 Z');
   fill(color,'M-38 78 Q54 73 68 65 Q94 51 112 63 Q148 26 170 46 Q190 29 217 48 Q233 62 242 66 Q256 57 302 76 L124 78 L169 80 L-5 81 Z');
   rect(edge,54,99,96,2);rect(color,6,93,24,3);rect(edge,271,90,30,2);g.restore()
 }
 function stars(count,x,y,w,h){
   for(let i=0;i<count;i++){
     const u=x+rnd()*w,v=y+rnd()*h,r=.5+2.1*rnd();ellipse('#fffad3',u,v,r,r);
     if(rnd()>.86){rect('#fff9d8',u-.8,v-8,1.6,16);rect('#fff9d8',u-6,v-.8,12,1.6)}
   }
 }
 function dots(x,y,w,h,dir,color,max=3){
   for(let j=0;j<h;j+=11)for(let i=(j%22)*.5;i<w;i+=11){
     const radius=(dir>0?j/h:1-j/h)*max;if(radius>.5)ellipse(color,x+i,y+j,radius,radius)
   }
 }
 function city(y,scale,front,side,glow){
   for(let x=5;x<1015;){
     const w=Math.round((20+rnd()*56)*scale),h=Math.round((30+rnd()*167)*scale),top=y-h;
     rect(front,x,top,w,h+130);rect(side,x+w*.72,top,w*.28,h+140);
     rect(front,x+w*.18,top-15*scale,w*.45,17*scale);
     if(rnd()<.4){rect(side,x+w*.33,top-39*scale,2*scale,30*scale);rect(glow,x+w*.33,top-40*scale,2*scale,3)}
     const stride=13*scale;
     for(let v=top+11*scale;v<y;v+=stride){
       for(let u=x+5*scale;u<x+w*.68-3*scale;u+=stride)if(rnd()>.54)rect(rnd()<.6?side:glow,u,v,7*scale,5*scale)
     }
     if(rnd()>.5)rect(glow,x+w*.72,top,2*scale,h*.4);
     x+=w+Math.floor((rnd()-.55)*14)
   }
 }
 section(0,()=>{
   rect(gradient(30,760,'#233b81','#5966b8','#e68891','#ffb261','#ffebb1'),0,0,1030,1200);
   dots(0,20,1050,205,-1,'#1a2a673b',2.6);stars(69,50,37,945,320);
   const glow=g.createRadialGradient(680,586,115,680,586,415);
   glow.addColorStop(0,'#fff8a5bd');glow.addColorStop(1,'#ffbf6500');rect(glow,200,150,900,900);
   ellipse('#fff8c8',680,586,158,158);
   cloud(-65,104,529,147,'#796ab1','#fba3a7');
   cloud(708,51,471,121,'#6768ae','#dd93b2');
   cloud(550,171,237,44,'#ab79ac','#ffc4a1');
   cloud(20,268,408,105,'#bf82ac','#ffd1ae');
   cloud(797,284,496,128,'#ca799b','#ffd09e');
   cloud(89,390,538,132,'#f29580','#ffe2af');
   cloud(843,466,364,97,'#f59573','#ffdf97');
   cloud(472,570,202,41,'#ffbc72','#ffe4a6');
   for(let i=0;i<22;i++){
     const x=rnd()*1100,y=277+Math.floor(rnd()*388);
     rect('#fff6c78c',x,y,20+rnd()*135,1+rnd()*4)
   }
   fill('#cf7792','M20 651 L80 597 119 620 186 580 273 645 389 581 486 637 555 614 642 668 714 621 792 652 868 562 917 602 1016 530 L1020 775 H20Z');
   city(734,.61,'#aa637f','#cd797b','#ffe79a');
   // A narrow lattice tower echoes the three vanishing directions in the sky.
   g.save();g.translate(811,731);g.scale(.82,.82);
   fill('#7b5383','M-69 10 Q-12 -83 -9 -239 L-6 -249 -3 -311 3 -311 6 -249 10 -237 Q13 -85 69 10 L37 10 Q0 -78 -37 10Z');
   for(let j=0;j<7;j++){const t=12+25*j,w=10+j*j*.84;stroke('#e68b7e',4,'M'+(-w)+' '+(t-216)+' L'+w+' '+(t-192)+' M'+w+' '+(t-216)+' L'+(-w)+' '+(t-192))}
   for(const [y,w] of [[-230,37],[-121,57],[-77,77]]){rect('#5f4b78',-w/2,y,w,13);rect('#ffe094',-w/2,y+2,w,4)}
   rect('#714366',-1.7,-345,3.4,63);ellipse('#fffed4',0,-345,4,4);g.restore();
   city(827,.9,'#604d7b','#845778','#ffd17d');
   city(993,1.2,'#34385f','#484671','#ffb872');
   // Telephone wires and the near pole.
   const pole='#282947';
   for(const [x,y,w] of [[0,184,5],[0,213,3],[0,496,6],[0,520,3],[0,761,7],[0,824,3]]){
     const end=y<400?135:y-100;stroke(pole,w,'M'+x+' '+y+' Q495 '+(y+302)+' 1045 '+end)
   }
   stroke(pole,4,'M-20 275 Q570 526 1060 83');
   g.save();g.translate(141,370);g.rotate(-.047);
   rect(pole,-19,-77,37,1000);rect('#715270',12,-65,5,520);
   for(const [y,w] of [[-40,212],[9,143],[95,175]]){
     rect(pole,-w/2,y,w,12);
     for(let i=-1;i<=1;i+=2)for(const a of [.29,.43]){
       const x=w*a*i;rect(pole,x-3,y-20,6,21);
       for(let j=0;j<3;j++)ellipse(pole,x,y-10-j*5,9,3);
       stroke(pole,3,'M'+x+' '+(y+3)+' L0 '+(y+58))
     }
   }
   for(const x of [-69,25]){
     rect('#4a416b',x,143,45,78);rect(pole,x-2,141,49,13);rect(pole,x,212,45,7);
     rect('#ac647b',x+35,154,4,58);stroke(pole,4,'M'+(x+22)+' 142 Q'+(x+32)+' 113 3 101')
   }
   stroke(pole,4,'M-84 -56 Q-193 64 -85 143 T-7 278 Q17 298 -31 320');
   stroke(pole,4,'M68 80 Q192 346 1004 264 M75 85 Q250 278 924 178');
   g.restore();
   for(let i=0;i<9;i++){
     const x=461+rnd()*329,y=330+rnd()*135;g.save();g.translate(x,y);g.scale(.48+rnd()*.65,.7);
     if(i%3===1)g.rotate(-.34);
     fill('#31335c','M-16 -6 Q-4 -5 0 1 Q6 -6 15 -8 Q6 -3 0 6 Q-7 -3 -16 -6Z');g.restore()
   }
   rect('#18213c',0,1066,1050,150);rect('#c66870',0,1065,1050,23);rect('#ffc374',0,1065,1050,8);rect('#403b66',0,1092,1050,8);
   for(let x=19;x<1020;x+=126){rect(ink,x,1072,4,89);rect('#60507b',x+3,1100,7,55)}
   dots(0,1100,1020,65,1,'#15153299',4)
 });
 section(1,()=>{
   rect(gradient(45,604,'#374796','#709ada','#89dcf0','#faecb4'),1016,20,800,620);
   stars(40,1060,32,700,320);dots(1020,40,765,160,-1,'#1c357453');
   cloud(898,321,449,132,'#bbdbff','#fff6c5');cloud(1548,310,386,87,'#c0deff','#fff6dc');
   for(let i=0;i<43;i++){
     const x=850+rnd()*900,y=43+rnd()*526,w=46+rnd()*302;
     stroke(i%3?'#e9f9ffad':'#2239794f',i%6?2:5,'M'+x+' '+y+' l'+w+' '+(-w*.25))
   }
 });
 section(2,()=>{
   rect(gradient(625,1160,'#ffca61','#ff865b','#e9445a'),1025,450,800,750);
   g.save();g.translate(1464,975);for(let j=0;j<28;j++){
     g.rotate(Math.PI/14);fill('#fff09b73','M0 0 L-27 -710 H28Z')
   }g.restore();
   dots(1018,805,800,369,1,'#c4315551',3.3)
 });
 // Fine print grain is part of the painted background alone.
 const pixels=g.getImageData(0,0,W,H),data=pixels.data;
 for(let i=0;i<data.length;i+=4)if(data[i+3]){
   const v=(rnd()-.5)*12;data[i]+=v;data[i+1]+=v;data[i+2]+=v
 }
 g.putImageData(pixels,0,0);
 layers.push(layer('Twilight · painted sky',c));

let items=[];
 const done=name=>{add(name,{kind:'vector',items});items=[]};
 function part(nodes,fill,stroke=ink,width=7,closed=true,opacity=1,matrix=G.identity()){
   items.push({type:'path',nodes,stroke,fill,width,cap:'round',join:'round',opacity,matrix,closed})
 }
 // Small absolute-coordinate pen notation for this illustration.
 function pen(s,fill=null,stroke=ink,width=7,opacity=1){
   const t=s.match(/[MLCQZ]|-?\d+(?:\.\d+)?/g),nodes=[];let k=0,cmd='M',closed=false;
   const number=()=>Number(t[k++]),p=()=>G.node(number(),number());
   while(k<t.length){
     if(/^[MLCQZ]$/.test(t[k]))cmd=t[k++];
     if(cmd==='Z'){closed=true;break}
     const a=nodes.at(-1);
     if(cmd==='M'||cmd==='L'){nodes.push(p());cmd='L';continue}
     const b=p(),d=cmd==='C'?p():b,e=p(),f=cmd==='Q'?2/3:1;
     a.ox=(b.x-a.x)*f;a.oy=(b.y-a.y)*f;e.ix=(d.x-e.x)*f;e.iy=(d.y-e.y)*f;
     nodes.push(e)
   }
   if(closed&&nodes.length>2&&G.distance(nodes[0],nodes.at(-1))<.01){
     const last=nodes.pop();nodes[0].ix=last.ix;nodes[0].iy=last.iy
   }
   part(nodes,fill,stroke,width,closed,opacity)
 }
 const solid=(s,color,opacity=1)=>pen(s,color,ink,0,opacity);
 const line=(s,color=ink,width=5,opacity=1)=>pen(s,null,color,width,opacity);
 const oval=(x,y,rx,ry,color,border=ink,w=0,tilt=0)=>part(G.nodesFor('circle',{x:x-rx,y:y-ry},{x:x+rx,y:y+ry}),color,border,w,true,1,tilt?G.about({x,y},G.rotate(tilt)):G.identity());
 function spark(x,y,r,color=fur){
   const nodes=[G.node(x,y-r),G.node(x+r*.16,y-r*.2),G.node(x+r*.7,y),G.node(x+r*.16,y+r*.2),G.node(x,y+r),G.node(x-r*.16,y+r*.2),G.node(x-r*.7,y),G.node(x-r*.16,y-r*.2)];part(nodes,color,ink,0)
 }
 const back='#344575';
 oval(543,1083,255,12,'#151939');
 // Loose tail and the view from the roof.
 pen('M560 1026 C631 1076 761 1108 780 1028 C794 963 704 951 741 866 C756 830 806 842 799 880 C794 923 878 955 850 1045 C818 1147 650 1126 537 1078Z',night,ink,10);
 solid('M779 883 C769 918 833 958 838 995 Q840 950 800 914 Q787 903 791 884Z',blue);
 pen('M742 910 C722 820 806 824 798 883 Q802 900 810 912 L788 903 780 919 766 908 753 922Z',fur,ink,8);
 line('M784 1024 Q812 1034 853 1013',ink,16);line('M728 1074 L734 1112',ink,19);
 pen('M409 832 Q445 801 559 818 C600 843 599 893 620 947 L634 941 631 961 650 955 Q689 1005 666 1057 Q640 1091 521 1085 Q429 1089 357 1080 C295 1063 325 1001 359 962 L352 952 368 951 Q348 920 409 832Z',back,ink,10);
 solid('M560 856 Q591 887 615 953 L600 946 L613 969 Q591 950 571 980 Q569 944 543 939 L560 919 546 924Z',shade);
 solid('M610 954 Q673 961 666 1042 Q647 1071 603 1072 Q642 1041 618 1011 Q621 987 597 973Z',fur);
 solid('M373 965 Q352 1008 412 1017 Q460 1021 492 1080 L395 1081 Q293 1078 365 973Z',night);
 pen('M422 1082 C433 1050 411 1003 375 1016 Q341 1030 331 1060 Q317 1081 345 1082Z',fur,ink,8);
 line('M351 1080 Q348 1069 357 1062',ink,4);line('M375 1080 Q372 1067 380 1065',ink,4);
 line('M563 971 Q584 1020 542 1056',ink,7);line('M380 965 Q402 959 417 968',blue,7);
 pen('M390 772 Q373 705 392 616 Q403 575 425 608 L492 669 C517 655 550 654 576 662 Q637 589 662 583 Q681 597 666 730 Q684 760 682 795 L702 799 678 818 701 829 Q669 850 634 854 Q588 879 461 870 Q356 859 333 805 L359 812 349 783 378 794Z',back,ink,11);
 solid('M393 629 Q391 583 436 639 L461 668 Q418 669 395 702Z',night);
 solid('M598 666 Q651 606 656 606 L652 704Z','#e98c94');
 solid('M388 736 Q438 652 522 680 Q595 660 632 714 Q525 690 471 724 L477 714 Q450 722 429 743 L430 733Z',blue);
 solid('M617 682 Q690 747 665 812 L678 804 Q661 826 627 842 Q575 856 528 853 Q611 821 594 780 L614 790 603 767 Q635 788 636 748 L653 756Z',fur);
 solid('M388 740 Q391 821 531 842 Q472 879 388 832 L359 817 384 819 371 803 394 812Z',night);
 line('M639 722 L641 698',ink,7);line('M656 752 Q678 750 690 737',ink,4);
 line('M667 787 L732 769',ink,4);line('M671 803 L730 803',ink,4);
 line('M392 707 Q373 696 369 671',ink,5);line('M379 726 Q356 720 350 700',ink,4);
 // A vermilion scarf leads the eye back to the foreground.
 pen('M409 838 Q333 825 292 851 Q246 890 158 842 L183 883 132 896 Q220 941 309 893 Q341 866 407 886Z',rose,ink,8);
 solid('M168 894 Q236 918 296 881 Q333 861 381 865 L372 877 Q328 875 293 897 Q224 930 168 894Z',red);
 line('M206 871 Q250 885 289 864','#ffb04c',6);
 pen('M388 825 Q477 866 617 836 Q638 838 619 871 Q578 902 507 907 Q457 921 382 876 L361 886 368 858 Q365 828 388 825Z',rose,ink,9);
 solid('M386 857 Q471 904 603 869 Q519 924 436 896Z',red);
 line('M451 862 Q524 879 599 854','#ffd36a',6);
 pen('M385 842 Q398 849 372 884 Q361 924 318 946 L311 923 279 930 Q321 899 337 860 Q359 833 385 842Z',rose,ink,7);
 line('M332 913 Q353 896 365 873','#ffab56',6);
 spark(799,756,18);spark(854,702,9);spark(325,676,16);spark(310,707,8);
 done('Miso · rooftop');

// Two views of the folded letter.
 function plane(){
   pen('M1118 299 L1680 130 1439 454 1333 365 1219 443 1251 344Z',white,ink,10);
   pen('M1251 344 L1680 130 1319 354 1219 443Z','#8694cf',ink,7);
   pen('M1219 443 L1319 354 1340 364Z','#484e86',ink,6);
   pen('M1319 354 L1680 130 1439 454Z','#fff7df',ink,8);
   solid('M1328 353 L1627 165 1407 374Z','#dfe7ff');
   solid('M1150 295 L1613 155 1253 331Z','#cae7fc');
   line('M1335 276 L1482 212',white,6);
   pen('M1448 377 C1438 369 1413 352 1428 340 Q1445 328 1452 349 Q1469 329 1479 345 C1489 365 1465 367 1448 377Z',rose,ink,3);
 }
 plane();const planeItems=items.slice();
 line('M1128 229 L1376 153',fur,8);line('M1185 186 L1318 146',white,3);
 line('M1096 538 L1317 455',white,9);line('M1128 551 L1255 492',white,3);
 line('M1552 381 L1693 184',fur,6);
 spark(1627,312,29);spark(1682,281,12);spark(1140,369,17);spark(1101,380,9);
 const flight=G.mul(G.translate(286,72),G.mul(G.rotate(.255),G.scale(.295)));
 items.push(...planeItems.map(o=>({...o,matrix:flight,width:o.width*1.35})));
 line('M159 564 C611 637 191 252 258 469 Q294 565 586 296',fur,4);
 spark(510,252,15);spark(541,221,7);spark(699,117,13);
 done('Flight · paper plane');
 // Portrait. The ears, face, paws, pupils and scarf are separate paths.
 pen('M1377 1036 Q1230 1009 1182 1182 L1748 1190 Q1797 1115 1645 1019Z',night,ink,12);
 pen('M1293 1058 Q1310 1012 1402 1007 L1689 1009 Q1696 1071 1597 1150 L1563 1190 1483 1190 L1376 1121Z',rose,ink,10);
 solid('M1315 1048 L1652 1037 Q1614 1122 1500 1132 Q1406 1134 1315 1048Z',red);
 line('M1421 1110 Q1506 1161 1605 1117',gold,8);
 oval(1503,1153,27,31,gold,ink,7);line('M1484 1151 L1526 1151',ink,4);
 // Rounded cheek tufts and an asymmetric cap.
 pen('M1286 828 Q1268 743 1299 679 Q1307 660 1325 672 Q1382 699 1415 736 Q1466 714 1518 715 Q1565 644 1651 622 Q1673 618 1672 648 Q1685 711 1661 794 Q1711 838 1712 925 L1740 921 1719 949 1742 954 Q1710 997 1679 1005 L1699 1019 Q1634 1083 1537 1095 Q1398 1111 1312 1052 Q1276 1035 1254 1007 L1273 1001 Q1225 981 1217 946 L1246 949 1227 927 1257 932 Q1250 874 1286 828Z',fur,ink,12);
 solid('M1289 834 Q1268 714 1312 675 Q1354 697 1415 742 Q1465 722 1519 723 Q1569 650 1658 629 Q1682 685 1654 795 Q1711 850 1704 925 L1674 919 Q1661 893 1612 873 Q1527 850 1481 806 L1448 767 Q1432 825 1387 857 Q1371 866 1339 885 L1280 896 1272 861Z',back);
 solid('M1306 808 Q1299 732 1316 700 Q1369 730 1389 753Z','#f99594');
 solid('M1543 728 Q1591 678 1648 650 Q1658 697 1636 775Z','#f99594');
 solid('M1313 774 L1316 719 Q1360 748 1370 786 L1354 776 1359 798Z','#f6c1b8');
 solid('M1574 732 Q1610 681 1646 675 L1634 699 1631 683 1611 735Z','#f6c1b8');
 line('M1558 736 Q1621 750 1654 793',ink,7);line('M1295 828 Q1324 774 1391 745',ink,7);
 solid('M1340 821 Q1382 750 1442 756 Q1411 771 1394 799 L1396 783 1378 805 1372 796Z',blue);
 solid('M1475 748 Q1549 709 1630 810 L1614 800 1624 822 Q1580 773 1529 775 L1545 787Z',blue);
 solid('M1263 1002 Q1331 1050 1436 1048 L1406 1063 Q1557 1080 1683 977 L1664 1008 1677 1019 Q1580 1094 1490 1089 Q1353 1095 1292 1034Z',shade);
 line('M1414 737 Q1406 699 1382 688',ink,7);line('M1434 731 Q1447 691 1477 690',ink,6);
 function eye(x,y,tilt){
   oval(x,y,62,77,white,ink,10,tilt);
   oval(x-7,y-8,50,63,ink,ink,5,tilt);
   oval(x-10,y+9,42,42,'#20aeb7');
   oval(x-13,y+24,33,26,'#7ae6ca');
   oval(x-14,y-14,29,49,ink,ink,2,tilt);
   oval(x-23,y-42,18,20,white);
   oval(x+14,y-23,7,8,white);
   oval(x+11,y+40,5,5,white)
 }
 eye(1344,906,.05);eye(1566,872,-.07);
 line('M1282 875 Q1308 814 1360 826',ink,10);line('M1503 844 Q1536 780 1602 799',ink,10);
 line('M1291 856 L1271 838',ink,9);line('M1589 795 L1602 771',ink,8);
 oval(1321,994,49,17,'#ffbbab',ink,0,-.06);oval(1620,956,51,20,'#ffbbab',ink,0,-.16);
 for(let j=0;j<3;j++){
   line('M'+(1299+j*20)+' 983 L'+(1293+j*20)+' 1000','#eb8278',5);
   line('M'+(1598+j*20)+' 946 L'+(1594+j*20)+' 965','#eb8278',5)
 }
 pen('M1420 967 Q1437 949 1449 948 Q1467 958 1487 962 Q1475 1029 1441 1009 Q1426 1002 1420 967Z',red,ink,7);
 solid('M1435 991 Q1454 967 1474 986 Q1462 1019 1435 993Z','#ffa2a3');
 pen('M1428 927 Q1442 916 1462 921 Q1470 925 1449 941 Q1432 942 1428 927Z','#ee8b8f',ink,6);
 line('M1446 941 Q1430 979 1399 957',ink,7);line('M1446 941 Q1469 972 1497 947',ink,7);
 line('M1301 963 L1201 958',ink,4);line('M1310 981 L1224 1002',ink,4);
 line('M1630 924 L1747 892',ink,5);line('M1644 944 L1757 938',ink,5);line('M1641 963 L1746 983',ink,4);
 // A raised paw with pads.
 pen('M1105 1196 Q1100 1131 1084 1096 Q1057 1057 1077 1033 Q1091 1010 1110 1027 Q1116 990 1140 992 Q1164 991 1172 1015 Q1194 991 1218 1012 Q1234 1029 1222 1054 Q1253 1041 1266 1062 Q1280 1082 1249 1115 Q1237 1143 1271 1196Z',fur,ink,11);
 oval(1104,1061,13,19,'#ed888d',ink,3,-.27);oval(1144,1035,16,20,'#ed888d',ink,3,-.16);oval(1191,1045,13,19,'#ed888d',ink,3,.24);
 pen('M1136 1094 Q1155 1056 1183 1082 Q1198 1105 1215 1100 Q1235 1121 1210 1130 Q1189 1136 1170 1126 Q1147 1147 1120 1126 Q1108 1109 1136 1094Z','#f69594',ink,4);
 line('M1176 971 L1174 923',fur,10);line('M1135 979 L1107 938',fur,10);line('M1210 970 L1226 943',fur,8);
 spark(1707,599,42);spark(1731,661,15);spark(1516,666,22);spark(1117,893,23);
 done('Miso · special delivery');
 add('Frames · three panels',page);
 letter('AIR MAIL',296,155,{face:'Impact',size:105,italic:true,fill:'#fff3c4',outline:8,tracking:3},-.075);
 letter('FWISH!',1560,427,{face:'Impact',size:68,italic:true,fill:white,outline:6,tracking:3},-.24);
 letter('For me?',1168,777,{face:'Segoe UI',bold:true,italic:true,size:40,balloon:'speech',paper:white,tailX:.27,tailY:1.64},-.075);
 const perspective=Perspective.defaults(1);Object.assign(perspective,{snap:false,visible:false,opacity:.4,rays:20});
 perspective.points[0]={x:680/W,y:691/H};
 return {name:'Air Mail',width:W,height:H,active:4,layers,background:'#ffffff',perspective,dpi:144,sample:true}
}
function openComicStudy(){
 useProject(airMail(),true);ArtTools.edit();ArtTools.select();ArtTools.refresh()
}
