const {run,snap,stroke,blank,scene,bar}=require('./art-kit.cjs');
run(async p=>{
 const key=k=>p.keyboard.press(k),click=e=>p.click('#'+e);
 await blank(p);await bar(p,'New vector');
 await stroke(p,[[.2,.6],[.45,.3],[.7,.6]]);
 await click('art-pen');await stroke(p,[[.33,.58]]);await stroke(p,[[.53,.44],[.61,.55]]);await stroke(p,[[.74,.66]]);
 console.log(await scene(p));await key('Enter');await stroke(p,[[.53,.44]]);await snap(p,'v-path');
 await click('vStyle');await snap(p,'v-style');await key('Escape');
 await key('t');await click('addBalloon');await p.fill('#words','Thêm một trang…\nOne more page.');await snap(p,'v-designer');await click('accept');
 await snap(p,'v-type');await key('c');await click('addPanels');await click('layout-manga');await snap(p,'v-panels');await click('accept');
 await snap(p,'v-page');await key('o');await click('vpMode3');await snap(p,'v-vp');await click('vpPlace');await snap(p,'v-vpedit');
 console.log(await scene(p));
});
