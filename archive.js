/* Single disk, stored ZIP. PNG data is already compressed. No third-party dependencies. */
function zipFiles(files){
  const body=[],directory=[];let offset=0,toc=0;
  for(const [path,data,checksum] of files){
    const name=IPV.bytes(path),n=data.size??data.length,crc=checksum??IPV.crc(data);
    const a=new Uint8Array(30),v=new DataView(a.buffer);
    v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,2048,true);v.setUint16(12,33,true);
    v.setUint32(14,crc,true);v.setUint32(18,n,true);v.setUint32(22,n,true);v.setUint16(26,name.length,true);
    const b=new Uint8Array(46),w=new DataView(b.buffer);
    w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);b.set(a.subarray(4),6);w.setUint32(42,offset,true);
    body.push(a,name,data);directory.push(b,name);offset+=30+name.length+n;toc+=46+name.length;
  }
  if(offset+toc>0xffffffff||files.length>=65535)throw Error('Archive too large for ZIP32');
  const end=new Uint8Array(22),v=new DataView(end.buffer);
  v.setUint32(0,0x06054b50,true);v.setUint16(8,files.length,true);v.setUint16(10,files.length,true);
  v.setUint32(12,toc,true);v.setUint32(16,offset,true);
  return new Blob([...body,...directory,end],{type:'application/zip'});
}
async function archive(doc,progress=()=>{}){
  const meta=JSON.parse(JSON.stringify(doc.meta)),parts=[];
  let total=0;
  if(doc.preview){
    await IPV.decode(doc);
    parts.push(['preview.png',doc.preview.data]);total+=doc.preview.data.length;
  }
  for(const [i,l] of meta.layers.entries()){
    progress(i+1,meta.layers.length);
    if(!['PNG','RPNG','Empty'].includes(l.format)){l.exportNote='No supported raster';continue}
    const result=await IPV.decode(doc,l.id);
    let {x,y,w,h,empty}=result;
    l.file='layers/'+String(i+1).padStart(3,'0')+'-id-'+l.id+'.png';
    l.crop={x,y,width:w,height:h,empty:!!empty};
    const a=await IPV.encode(result);total+=a.length;
    if(total>384*1024*1024)throw new Error('Archive exceeds 384 MiB. Use the CLI to write each layer separately.');
    parts.push([l.file,a]);
  }
  parts.push(['manifest.json',IPV.bytes(JSON.stringify(meta,null,2))]);
  return zipFiles(parts);
}
