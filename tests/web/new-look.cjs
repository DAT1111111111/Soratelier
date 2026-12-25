const {run,assert,snap,stroke,slide,fs,file}=require('./kit.cjs');
run(async p=>{
 p.setDefaultTimeout(17000);
 const click=id=>p.locator('#'+id).click();
 const states=[];
 async function capture(view,id){
   await p.setViewportSize({width:view[0],height:view[1]});
   await p.waitForTimeout(220);
   states.push(await p.evaluate(key=>{
    const test=id=>{const e=document.querySelector(id);return [e.scrollWidth-e.clientWidth,e.scrollHeight-e.clientHeight]};
    const visible=['#tool-brush','#tool-hand','#tool-transform','#navFilters','#keys','#frontColor','#export','#previewApply'];
    const overflow=visible.filter(id=>{
     const el=document.querySelector(id),r=el?.getBoundingClientRect();
     return r?.width&&(r.left<0||r.top<0||r.right>innerWidth+.2||r.bottom>innerHeight+.2)
    });
    return {key,overflow,tools:test('#tools'),header:test('header'),opts:test('#opts'),panel:test('#workbench'),body:document.querySelector('.benchBody')?test('.benchBody'):null}
   },id));
   await snap(p,'new-'+id);
 }
 const big=[1440,900],mid=[1366,768],small=[1024,650],tiny=[565,640],phone=[390,790];
 await capture(big,'home');
 await click('tool-wand');await capture(big,'wand');await capture(small,'wandSmall');await capture(tiny,'wandTiny');await capture(phone,'wandPhone');
 await p.setViewportSize({width:big[0],height:big[1]});
 await click('tool-lasso');await stroke(p,[[.6,.18],[.76,.13],[.86,.3],[.89,.63],[.69,.69],[.60,.54],[.6,.18]],8);await capture(big,'lasso');
 await click('tool-transform');await capture(big,'pose');
 await click('distortMode');await capture(mid,'poseMid');
 await capture(small,'poseSmall');await capture(tiny,'poseTiny');await capture(phone,'posePhone');
 await click('previewCancel');await p.setViewportSize({width:big[0],height:big[1]});await p.keyboard.press('Control+d');
 await click('navFilters');await p.waitForFunction(()=>!document.querySelector('#previewApply')?.disabled);
 await click('filter-hsl');await slide(p,'fx-hue',21);await p.waitForFunction(()=>!document.querySelector('#previewApply')?.disabled);
 await capture(big,'filters');await capture(mid,'filtersMid');await capture(small,'filtersSmall');await capture(tiny,'filtersTiny');await capture(phone,'filtersPhone');
 await click('previewCancel');await p.setViewportSize({width:mid[0],height:mid[1]});await click('tool-liquify');
 await capture(mid,'warp');await capture(small,'warpSmall');await capture(tiny,'warpTiny');await capture(phone,'warpPhone');
 fs.writeFileSync(file('new-geometry.json'),JSON.stringify(states));
 console.log('Recorded',states.length,'views',states.filter(x=>x.overflow.length).map(x=>x.key));
});
