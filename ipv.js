/* Read-only IPV inspector. No network or application integration. Works in Node 22+ and modern browsers. */
'use strict';
const IPV = (() => {
  const HEAD=0x01000100, INFO=0x01000200, IMAGE=0x01000500, FOOT=0x01000600, TEXT=0x01000900;
  const LABELS=new Map([[HEAD,'Canvas'],[INFO,'Application'],[0x01000300,'Session marker'],[IMAGE,'Image'],
    [FOOT,'Save footer'],[TEXT,'Text'],[0x03000600,'Layer operation'],[0x04000f00,'Text operation']]);
  const PNG=[137,80,78,71,13,10,26,10], encoder=new TextEncoder(),decoder=new TextDecoder('utf-8',{fatal:true});
  const MAX_PIXELS=33554432, MAX_FILE=268435456, MAX_RECORDS=250000;
  const bytes=s=>encoder.encode(s), hex=t=>t.toString(16).toUpperCase().padStart(8,'0');
  const view=a=>new DataView(a.buffer,a.byteOffset,a.byteLength);
  function check(x,msg){if(!x)throw new Error(msg)}
  function size(w,h){check(w>0&&h>0&&w<=65535&&h<=65535&&w*h<=MAX_PIXELS,'Unsupported dimensions '+w+' × '+h)}
  function concat(parts){
    const a=new Uint8Array(parts.reduce((s,p)=>s+p.length,0));let at=0;
    for(const p of parts){a.set(p,at);at+=p.length}return a;
  }
  function number(n){const a=new Uint8Array(4);view(a).setUint32(0,n);return a}
  function at(a,b,k=0){return b.every((v,i)=>a[k+i]===v)}
  function stringAt(a,pos){const n=view(a).getUint16(pos);check(pos+2+n<=a.length,'Short UTF-8 field');return [decoder.decode(a.subarray(pos+2,pos+2+n)),pos+2+n]}
  function record(a,p) {
    const v=view(a);check(p+12<=a.length,'Truncated record header at byte '+p);
    const tag=v.getUint32(p), length=v.getUint32(p+4), end=p+length+12;
    check(end<=a.length,'Truncated payload at byte '+p);
    check(v.getInt32(end-4)===-8-length,'Bad reverse length at byte '+p);
    return {offset:p,tag:hex(tag),label:LABELS.get(tag)||'Other',length,end};
  }
  function readFooter(a) {
    const v=view(a), version=v.getUint32(0);
    let p=stringAt(a,4)[1]; p=stringAt(a,p)[1]+50;
    const width=v.getUint32(p), height=v.getUint32(p+4);size(width,height);
    p=stringAt(a,p+8)[1]+8;
    const count=v.getUint32(p+2);p+=6;
    check(count>0&&count<=16384,'Unrecognized layer count');
    const layers=[],seen=new Set();
    for(let i=0;i<count;i++){
      const r=record(a,p);check(r.tag.startsWith('030004')&&r.length>=35,'Unknown stack record');
      const b=a.subarray(p+8,r.end-4), u=view(b),id=u.getInt32(0), flags=b[4],opacity=u.getFloat32(5);
      const [name,q]=stringAt(b,21);
      check(opacity>=0&&opacity<=1&&!seen.has(id),'Invalid opacity or duplicate layer');seen.add(id);
      if(id!==-1)layers.push({id,name,flags,visible:!!(flags&1),opacity,blend:u.getInt32(9),parent:u.getInt32(q+8)});
      p=r.end;
    }
    return {version,width,height,layers};
  }
  function textItem(a) {
    const v=view(a),[text,p]=stringAt(a,124),[font,q]=stringAt(a,p);
    const box=[100,104,108,112].map(i=>v.getFloat32(i)),pointSize=v.getFloat32(q);
    check([...box,pointSize].every(Number.isFinite)&&pointSize>0&&pointSize<1e6,'Unknown text layout');
    return {id:v.getInt32(8),text,font,size:pointSize,box,rgba:hex(v.getUint32(120))};
  }
  function parse(a){
    if(a instanceof ArrayBuffer)a=new Uint8Array(a);
    check(a instanceof Uint8Array&&a.length>0&&a.length<=MAX_FILE,'Expected a nonempty raw .ipv up to 256 MiB');
    const v=view(a);check(a.length>=12&&v.getUint32(0)===HEAD,'Expected an uncompressed IPV canvas beginning 01 00 01 00');
    const records=[],saves=[],warnings=[],texts=new Map(),images=new Map();
    let creation,app='',p=0,footer=null,preview=null,afterFooter=false,hasImages=false;
    while(p<a.length){
      check(records.length<MAX_RECORDS,'Too many records');
      const r=record(a,p), tag=v.getUint32(p),b=a.subarray(p+8,r.end-4),t=view(b);
      if(tag===HEAD){
        check(p===0&&b.length>=16,'Invalid canvas header'); creation={width:t.getUint32(8),height:t.getUint32(12)};
      }else if(tag===INFO){
        try {const [name,q]=stringAt(b,12),[version]=stringAt(b,q);app=(name+' '+version).slice(0,100)}catch{ /* optional */ }
      }else if(tag===TEXT){
        try {const item=textItem(b);texts.set(item.id,item); r.layer=item.id}
        catch{warnings.push('Text record not interpreted at '+p)}
      }else if(tag===IMAGE){
        if(afterFooter){images.clear();preview=null;afterFooter=false;footer=null}
        check(b.length>=22&&t.getUint32(18)===b.length-22,'Unsupported image layout at '+p);
        const id=t.getInt32(8),kind=t.getInt32(12),data=b.subarray(22);
        const format=!data.length?'Empty':at(data,PNG)?'PNG':at(data,[82,80,78,71])?'RPNG':'Unknown';
        const im={id,format,data,offset:p};r.layer=id;r.format=format;r.kind=kind;
        if(kind===0&&id===-1&&format==='PNG')preview=im;
        else if(kind===1&&id!==-1)images.set(id,im);
        else if(id!==-1)warnings.push('Unmapped image kind at '+p);
        hasImages=true;
      }else if(tag===FOOT){
        footer=null;try{footer=readFooter(b)}catch{warnings.push('Unrecognized footer at '+p+'. Snapshot order and attributes may be incomplete.')}
        saves.push({offset:p,records:records.length+1,images:images.size,preview:!!preview});
        afterFooter=true;
      }
      records.push(r);p=r.end;
    }
    check(hasImages,'This file contains no readable image snapshots');
    if(!afterFooter||records.at(-1).tag!==hex(FOOT))warnings.push('The final record is not a save footer. This may be an unfinished save.');
    const d=footer||(preview&&preview.data.length>=24?{width:view(preview.data).getUint32(16),height:view(preview.data).getUint32(20)}:creation);
    size(d.width,d.height);
    if(!footer)warnings.push('No recognized final stack. Showing image IDs only, in file order.');
    const stack=footer?footer.layers:[...images.keys()].map(id=>({id,name:'',visible:null,opacity:null,blend:null,parent:null}));
    const layers=stack.map(l=>{
      const im=images.get(l.id);
      return {...l,format:im?.format||'No raster',offset:im?.offset??null,bytes:im?.data.length||0,text:texts.get(l.id)};
    });
    const meta={application:app,bytes:a.length,creation,width:d.width,height:d.height,footerVersion:footer?.version??null,
      saves,previewOffset:preview?.offset??null,stackOrder:footer?'bottom to top':'snapshot order only',layers,records,warnings};
    return {meta,images,preview};
  }
  const table=Uint32Array.from({length:256},(_,j)=>{for(let i=0;i<8;i++)j=(j&1)?(j>>>1)^0xedb88320:j>>>1;return j>>>0});
  function crc(a){let c=-1;for(let i=0;i<a.length;i++)c=table[(c^a[i])&255]^(c>>>8);return (c^-1)>>>0}
  async function inflate(parts,n){
    const stream=new Blob(parts).stream().pipeThrough(new DecompressionStream('deflate')).getReader();
    const out=new Uint8Array(n);let p=0;
    try{for(;;){const {value,done}=await stream.read();if(done)break;
      check(p+value.length<=n,'Excess PNG scanline data');out.set(value,p);p+=value.length}}
    catch(e){await stream.cancel().catch(()=>{});throw e}
    check(p===n,'Incomplete PNG scanlines');return out;
  }
  async function pngRead(a,expectedW,expectedH) {
    check(at(a,PNG),'Bad PNG signature');const v=view(a);let p=8,w,h,c,done=false;const parts=[];
    while(p<a.length){
      check(p+12<=a.length,'Truncated PNG chunk');
      const n=v.getUint32(p),z=p+n+12,tag=v.getUint32(p+4);
      check(z<=a.length&&crc(a.subarray(p+4,z-4))===v.getUint32(z-4),'Invalid PNG length or CRC');
      if(tag===0x49484452){
        check(p===8&&n===13,'Invalid IHDR');w=v.getUint32(p+8);h=v.getUint32(p+12);size(w,h);
        check(w===expectedW&&h===expectedH,'PNG size disagrees with its record');
        c=a[p+17]===6?4:a[p+17]===2?3:0;
        check(c&&a[p+16]===8&&!a[p+18]&&!a[p+19]&&!a[p+20],'Expected 8-bit non-interlaced RGB(A) PNG');
      }else if(tag===0x49444154){check(c&&parts.length<65536,'Invalid IDAT');parts.push(a.subarray(p+8,z-4))}
      else if(tag===0x49454e44){check(n===0&&z===a.length,'Invalid IEND');done=true}
      else check((a[p+4]&32||tag===0x504c5445)&&tag!==0x74524e53,'Unsupported PNG chunk');
      p=z;
    }
    check(done&&parts.length,'Incomplete PNG');
    const stride=w*c,scan=await inflate(parts,h*(stride+1)),pixels=new Uint8Array(w*h*4);
    for(let y=0;y<h;y++){
      const start=y*(stride+1)+1,filter=scan[start-1];check(filter<5,'Invalid PNG filter');
      for(let x=0;x<stride;x++){
        const i=start+x,left=x<c?0:scan[i-c],up=y?scan[i-stride-1]:0,diag=x>=c&&y?scan[i-stride-1-c]:0;
        if(filter===1)scan[i]+=left;
        else if(filter===2)scan[i]+=up;
        else if(filter===3)scan[i]+=(left+up)>>>1;
        else if(filter===4){
          const dl=Math.abs(up-diag),du=Math.abs(left-diag),dd=Math.abs(left+up-2*diag);
          scan[i]+=dl<=du&&dl<=dd?left:du<=dd?up:diag;
        }
      }
      if(c===4)pixels.set(scan.subarray(start,start+stride),y*stride);
      else for(let x=0,j=4*w*y;x<stride;x+=3){pixels[j++]=scan[start+x];pixels[j++]=scan[start+x+1];pixels[j++]=scan[start+x+2];pixels[j++]=255}
    }
    return {w,h,pixels,x:0,y:0};
  }
  async function decode(doc,id=null){
    const {width:W,height:H}=doc.meta,im=id===null?doc.preview:doc.images.get(id);
    check(im,'No image snapshot for this entry');
    const a=im.data;
    if(im.format==='PNG')return pngRead(a,W,H);
    if(im.format==='Empty')return {w:1,h:1,pixels:new Uint8Array(4),x:0,y:0,empty:true};
    check(im.format==='RPNG'&&a.length>=61,'Unsupported raster');
    const v=view(a),u=i=>v.getUint32(i);
    check(u(4)===45&&u(8)===0,'Unsupported RPNG header');
    const [cw,ch,w,h,x,yb,pw,ph,pad,,n]=Array.from({length:11},(_,i)=>u(13+4*i));
    size(w,h);size(pw,ph);
    check(cw===W&&ch===H&&x+w<=W&&yb+h<=H,'RPNG rectangle disagrees with canvas');
    check(n%4===0&&n<=4*(w*h+1)&&61+n<=a.length&&u(57+n)===a.length-61-n,'Invalid RPNG index length');
    let covered=0,count=0;
    for(let i=57;i<57+n;i+=4){const run=v.getUint16(i+2);covered+=v.getUint16(i)+run;count+=run}
    check(covered===w*h&&count+pad===pw*ph,'RPNG spans disagree with rectangle or PNG padding');
    const packed=(await pngRead(a.subarray(61+n),pw,ph)).pixels;
    const pixels=new Uint8Array(w*h*4);let source=0,dest=0;
    for(let i=57;i<57+n;i+=4){
      dest+=v.getUint16(i);let run=v.getUint16(i+2);
      while(run){
        const sx=source%pw,dx=dest%w,take=Math.min(pw-sx,w-dx,run);
        const src=((ph-1-Math.floor(source/pw))*pw+sx)*4;
        const dst=((h-1-Math.floor(dest/w))*w+dx)*4;
        pixels.set(packed.subarray(src,src+take*4),dst);
        run-=take;source+=take;dest+=take;
      }
    }
    return {w,h,x,y:H-yb-h,pixels,coveredPixels:count,packedWidth:pw,packedHeight:ph,pad};
  }
  function chunk(tag,data){const b=concat([bytes(tag),data]);return concat([number(data.length),b,number(crc(b))])}
  async function encode(img,W=img.w,H=img.h){
    size(W,H);const a=new Uint8Array(H*(4*W+1)),x=W===img.w?0:img.x,y=H===img.h?0:img.y;
    check(x+img.w<=W&&y+img.h<=H,'Image does not fit');
    for(let r=0;r<img.h;r++)a.set(img.pixels.subarray(r*4*img.w,(r+1)*4*img.w),(r+y)*(W*4+1)+1+x*4);
    const compressed=await new Response(new Blob([a]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer();
    return concat([new Uint8Array(PNG),chunk('IHDR',concat([number(W),number(H),new Uint8Array([8,6,0,0,0])])),
      chunk('IDAT',new Uint8Array(compressed)),chunk('IEND',new Uint8Array(0))]);
  }
  // Round [0,1] to the nearest binary16 value, ties to even. No dependency on Float16Array.
  function half(x){
    if(x===0||x===1)return x;
    const scale=2**(10-Math.max(-14,Math.floor(Math.log2(x))));
    const scaled=x*scale,low=Math.floor(scaled);
    return (scaled-low===0.5 ? low+(low&1) : Math.round(scaled))/scale;
  }
  // Flat Normal model for comparison with the embedded preview, not a full blend engine.
  async function compare(doc,mode='byte'){
    check(['byte','half'].includes(mode),'Unknown rounding model');
    const m=doc.meta,W=m.width,H=m.height;
    check(doc.preview&&m.footerVersion!==null,'Comparison requires a preview and an identified stack');
    check(m.layers.every(l=>l.parent===-5&&l.blend===0&&['PNG','RPNG','Empty'].includes(l.format)&&!(l.flags&~33)),
      'Comparison supports ordinary top-level Normal layers only');
    check(W*H<=16000000,'Comparison limited to 16 million canvas pixels');
    const rgb=new Uint8Array(W*H*3).fill(255);
    for(const l of m.layers)if(l.visible&&l.opacity){
      const im=await decode(doc,l.id);
      for(let y=0;y<im.h;y++){
        let j=((y+im.y)*W+im.x)*3,i=y*im.w*4;
        for(let x=0;x<im.w;x++,i+=4){
          const a=l.opacity*im.pixels[i+3]/255;
          if(a===0){j+=3;continue}
          for(let c=0;c<3;c++,j++){
            const v=im.pixels[i+c]*a+rgb[j]*(1-a);
            rgb[j]=Math.round(mode==='half'&&a!==1?255*half(v/255):v);
          }
        }
      }
    }
    const preview=await decode(doc);let max=0,sum=0,changed=0;
    for(let p=0,i=0;p<W*H;p++){
      const a=preview.pixels[4*p+3]/255;let diff=0;
      for(let c=0;c<3;c++){const d=Math.abs(rgb[i++]-Math.round(a*preview.pixels[4*p+c]+(1-a)*255));sum+=d;diff=Math.max(diff,d)}
      if(diff)changed++;max=Math.max(max,diff);
    }
    return {mode,pixels:W*H,changed,max,meanAbsoluteError:sum/(W*H*3)};
  }
  return {parse,decode,encode,compare,crc,bytes,MAX_FILE};
})();
if(typeof module!=='undefined')module.exports=IPV;
