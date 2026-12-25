/* Morphological closing on a fill reference. Process only the selection
   bounds, with linear-time passes independent of the gap size. */
const SmartFill=(()=>{
 const key='Soratelier.fill.1';
 const defaults=()=>({gap:0,grow:0,global:false,erase:false});
 function valid(v){return !!v&&['gap','grow'].every(k=>Number.isInteger(v[k])&&v[k]>=0&&v[k]<=12)&&typeof v.global==='boolean'&&typeof v.erase==='boolean'}
 let config=defaults();try{const v=JSON.parse(localStorage.getItem(key));if(valid(v))config=v}catch{}
 function set(v){
   if(!valid(v))return;
   config={gap:v.gap,grow:v.grow,global:v.global,erase:v.erase};
   try{localStorage.setItem(key,JSON.stringify(config))}catch{toast('Fill settings are temporary.')}
 }
 const advanced=v=>v.global||v.gap||v.grow;
 // Sliding count of set pixels. Ignore coordinates outside the canvas.
 function spread(a,temp,w,h,lo,hi,shrink){
   const check=shrink?0:1,yes=shrink?0:1,no=1-yes;
   for(let j=0;j<a.length;j+=w){
     let n=0;for(let i=0;i<Math.min(w,hi);i++)n+=a[j+i]===check;
     for(let x=0;x<w;x++){
       if(x+hi<w)n+=a[j+x+hi]===check;
       if(x>lo)n-=a[j+x-lo-1]===check;
       temp[j+x]=n?yes:no
     }
   }
   const col=new Uint16Array(w);
   for(let i=0;i<w*Math.min(h,hi);i++)col[i%w]+=temp[i]===check;
   for(let y=0;y<h;y++){
     const add=y+hi<h,sub=y>lo;
     for(let i=y*w,x=0;x<w;x++,i++){
       if(add)col[x]+=temp[i+hi*w]===check;
       if(sub)col[x]-=temp[i-(lo+1)*w]===check;
       a[i]=col[x]?yes:no
     }
   }
 }
 // Mark just the seed's connected component. No recursion on large art.
 function component(a,w,h,seed){
   let n=0,stack=new Uint32Array(512);
   function run(i,row){
     const start=row*w,end=start+w;
     let l=i,r=i;while(l>start&&a[l-1]===1)l--;while(r+1<end&&a[r+1]===1)r++;
     a.fill(2,l,r+1);
     if(n===stack.length){const b=new Uint32Array(n*2);b.set(stack);stack=b}
     stack[n++]=l;stack[n++]=r;return r
   }
   run(seed,Math.floor(seed/w));
   while(n){
     const r=stack[--n],l=stack[--n],y=Math.floor(l/w);
     if(y)for(let i=l-w;i<=r-w;i++)if(a[i]===1)i=run(i,y-1);
     if(y<h-1)for(let i=l+w;i<=r+w;i++)if(a[i]===1)i=run(i,y+1)
   }
   for(let i=0;i<a.length;i++)a[i]=a[i]===2?1:0
 }
 function region(w,h,seed,matches,mask,cfg){
   const a=new Uint8Array(w*h),temp=cfg.gap||cfg.grow?new Uint8Array(a.length):null;
   for(let i=0;i<a.length;i++)a[i]=matches(i)?1:0;
   if(!cfg.global){
     const lo=cfg.gap>>1,hi=cfg.gap-lo;
     let start=seed;
     if(cfg.gap){
       spread(a,temp,w,h,lo,hi,true);
       if(!a[seed]){
         // A seed near a line can still be part of a surviving footprint.
         // Do not jump across the line to a neighboring region.
         const x=seed%w,y=Math.floor(seed/w);let best=Infinity;start=-1;
         for(let j=Math.max(0,y-hi);j<=Math.min(h-1,y+lo);j++)for(let i=Math.max(0,x-hi);i<=Math.min(w-1,x+lo);i++){
           const dist=(x-i)**2+(y-j)**2;if(!a[j*w+i]||dist>=best)continue;
           start=j*w+i;best=dist
         }
         if(start<0)return null
       }
     }
     component(a,w,h,start);
     if(cfg.gap){
       spread(a,temp,w,h,hi,lo,false);
       for(let i=0;i<a.length;i++)if(a[i]&&!matches(i))a[i]=0
     }
   }
   if(cfg.grow)spread(a,temp,w,h,cfg.grow,cfg.grow,false);
   if(mask)for(let i=0;i<a.length;i++)if(!mask[i])a[i]=0;
   return a
 }
 function controls(p){
   const b=btn('fillGap','Fill settings',open,'smartFill',config.erase?'Erase':config.global?'All matches':config.gap||config.grow?'Gap '+config.gap+' · +'+config.grow:'Smart fill');
   if(advanced(config)||config.erase)b.classList.add('fillSet');p.append(b)
 }
 function open(){
   const {row,button,segmented}=StudioUI;
   const v={...config},wrap=node('div','fillStudio');
   let layers=allLayers,tol=tolerance,alpha=fillOpacity;
   const mode=segmented([['fill','Paint'],['erase','Erase']],v.erase?'erase':'fill',s=>{v.erase=s==='erase'});
   const region=segmented([['local','Connected'],['global','All matches']],v.global?'global':'local',s=>{v.global=s==='global';sync()});
   const gap=slider('Close gaps','gapSize',v.gap,0,12,' px',n=>{v.gap=n});
   const grow=slider('Expand','growSize',v.grow,0,12,' px',n=>{v.grow=n});
   const reference=toggleLabel('Sample all visible layers',layers,n=>layers=n);
   function sync(){gap.querySelector('input').disabled=v.global}
   sync();
   const strength=slider('Opacity','smartAlpha',Math.round(alpha*100),1,100,'%',n=>alpha=n/100);
   const limit=slider('Tolerance','smartTol',tol,0,255,'',n=>tol=n);
   const tip=node('small','studioNote','Close gaps seals small breaks in an outline. Lower it for narrow shapes. Expand reaches underneath line art. Erase respects alpha lock and is unavailable on masks.');
   wrap.append(mode,region,reference,limit,strength,gap,grow,tip);
   const reset=button('Reset',()=>{
     Object.assign(v,defaults());layers=false;tol=18;alpha=1;
     for(const [id,n] of Object.entries({gapSize:0,growSize:0,smartTol:18,smartAlpha:100}))$(id).sync(n);
     reference.querySelector('input').checked=false;mode.set('fill');region.set('local');sync()
   },'fillReset');
   modal('Smart fill',wrap,'Apply',()=>{set(v);allLayers=layers;tolerance=tol;fillOpacity=alpha;options()},null,reset)
 }
 function fill(ctx,x,y,settings){
   if(config.erase&&(settings.alphaLock||LayerStack.isMask())){toast('To erase a fill, select pixels and turn off Alpha Lock.');return null}
   const r=PaintOps.flood(ctx,x,y,{...settings,smart:advanced(config)?config:null,erase:config.erase});
   if(!r&&config.gap&&!config.global)toast('No fill here. Try a smaller gap size.');
   return r
 }
 return {valid,get options(){return {...config}},region,set,fill,controls,open}
})();
