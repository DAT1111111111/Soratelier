/* Standalone SVG for a single editable layer. User strings are emitted as
   text nodes, never parsed as markup. There are no external image references. */
const ArtSVG=(()=>{
 const G=Geometry;
 const num=x=>String(+x.toFixed(6));
 const xy=(x,y)=>num(x)+' '+num(y);
 const xml=s=>String(s).replace(/[\0-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]/g,'\ufffd')
   .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
 // Implement only the path commands used by Geometry and Lettering.
 class Pen{
   constructor(budget){this.d='';this.budget=budget}
   put(s){
     this.budget.left-=s.length;
     if(this.budget.left<0)throw Error('This SVG exceeds 64 MiB of path data. Split the objects across layers first.');
     this.d+=s
   }
   moveTo(x,y){this.put('M'+xy(x,y))}
   lineTo(x,y){this.put('L'+xy(x,y))}
   bezierCurveTo(a,b,c,d,e,f){this.put('C'+xy(a,b)+' '+xy(c,d)+' '+xy(e,f))}
   closePath(){this.put('Z')}
   arc(x,y,r){this.ellipse(x,y,r,r)}
   ellipse(x,y,w,h){
     const arc='A'+xy(w,h)+' 0 1 1 ';
     this.put('M'+xy(x+w,y)+arc+xy(x-w,y)+arc+xy(x+w,y)+'Z')
   }
   roundRect(x,y,w,h,r){
     const arc='A'+xy(r,r)+' 0 0 1 ';
     this.put('M'+xy(x+r,y)+'H'+num(x+w-r)+arc+xy(x+w,y+r)+'V'+num(y+h-r)+arc+xy(x+w-r,y+h)+
       'H'+num(x+r)+arc+xy(x,y+h-r)+'V'+num(y+r)+arc+xy(x+r,y)+'Z')
   }
 }
 function path(o,pen){
   const common='stroke-linejoin="'+o.join+'" stroke-miterlimit="5" stroke-linecap="'+o.cap+'"';
   const d=G.path(o,pen()).d,variable=o.nodes.some(n=>n.p!==1)||o.nodes.length===1;
   const stroke=variable||!o.width?'none':o.stroke;
   let s='<path d="'+d+'" fill="'+(o.fill||'none')+'" fill-rule="evenodd" stroke="'+stroke+'" stroke-width="'+num(o.width)+'" '+common+'/>';
   if(variable&&o.width)s+='<path fill="'+o.stroke+'" d="'+G.pressurePath(o,pen()).d+'"/>';
   return s
 }
 function lettering(o,pen){
   let s='';
   if(o.balloon!=='none'){
     const {body,tip,tailOn}=Lettering.bubble(o,pen(),pen()),parts=tailOn?[body,tip]:[body];
     if(o.edge)for(const p of parts)s+='<path d="'+p.d+'" fill="none" stroke="'+o.edgeColor+'" stroke-width="'+num(o.edge*2)+'" stroke-linejoin="round"/>';
     for(const p of parts)s+='<path d="'+p.d+'" fill="'+o.paper+'"/>'
   }
   const lines=Lettering.layout(o).lines;
   s+='<text xml:space="preserve" dominant-baseline="central" font-family="'+xml(o.face)+', sans-serif" font-size="'+num(o.size)+'"'+
      ' font-weight="'+(o.bold?'bold':'normal')+'" font-style="'+(o.italic?'italic':'normal')+'" letter-spacing="'+num(o.tracking)+'"'+
      ' fill="'+o.fill+'" stroke="'+(o.outline?o.stroke:'none')+'" stroke-width="'+num(2*o.outline)+'" stroke-linejoin="round" paint-order="stroke fill">';
   for(const a of lines)s+='<tspan x="'+num(a.x)+'" y="'+num(a.y)+'">'+xml(a.s)+'</tspan>';
   s+='</text>';
   if(o.underline)for(const a of lines)s+='<rect x="'+num(a.x)+'" y="'+num(a.y+o.size*.49)+'" width="'+num(Math.max(0,a.width))+'" height="'+num(Math.max(.6,o.size/18))+'" fill="'+o.fill+'"/>';
   return s
 }
 function panels(d,dimensions){
   const frames=d.items.map(o=>'<polygon points="'+Comics.polygon(o).map(q=>xy(q.x,q.y)).join(' ')+'"/>').join('');
   let s='';
   if(d.paper&&frames)s+='<defs><mask id="gutter" x="0" y="0" maskUnits="userSpaceOnUse" '+dimensions+'><rect '+dimensions+' fill="white"/><g fill="black">'+frames+'</g></mask></defs><rect '+dimensions+' mask="url(#gutter)" fill="'+d.paper+'"/>';
   if(d.width)s+='<g stroke="'+d.stroke+'" stroke-width="'+num(d.width)+'" fill="none" stroke-miterlimit="4">'+frames+'</g>';
   return s
 }
 function layer(p){
   const l=p.layers[p.active],d=ArtData.validate(l.drawing);
   const {width:w,height:h}=p,dimensions='width="'+w+'" height="'+h+'"',budget={left:64*1024*1024},pen=()=>new Pen(budget);
   const result=['<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" '+dimensions+' viewBox="0 0 '+w+' '+h+'">\n<title>'+xml(l.name)+'</title>'];
   let mask='';
   if(l.mask&&!l.maskDisabled&&(l.maskDensity??1)>0){
     const c=canvas(w,h),g=context(c);g.fillStyle='#fff';g.fillRect(0,0,w,h);
     LayerMasks.cover(c,l.mask,l.maskDensity??1);
     result.push('<defs><mask x="0" y="0" maskUnits="userSpaceOnUse" id="coverage" '+dimensions+'><image '+dimensions+' xlink:href="'+c.toDataURL('image/png')+'"/></mask></defs>');
     mask=' mask="url(#coverage)"'
   }
   result.push('<g opacity="'+num(l.opacity)+'"'+mask+'>');
   if(d.kind==='panels')result.push(panels(d,dimensions));
   else for(const o of d.items){
     const content=o.type==='path'?path(o,pen):lettering(o,pen);
     result.push('<g transform="matrix('+o.matrix.map(num).join(' ')+')" opacity="'+num(o.opacity)+'">'+content+'</g>')
   }
   result.push('</g></svg>');
   return new Blob([result.join('\n')],{type:'image/svg+xml;charset=utf-8'})
 }
 return {layer}
})();
