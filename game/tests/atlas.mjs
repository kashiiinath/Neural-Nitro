import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:600}});
 const errors=[]; page.on('pageerror',e=>{console.error(e);errors.push(String(e))});page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));errors.push(m.text())}});
 await page.route('**/src/main.ts*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('new NeuralNitroGame()', 'window.game=new NeuralNitroGame()')
     .replace('requestAnimationFrame(this.loop);','if(window.game)return;requestAnimationFrame(this.loop);');
   await route.fulfill({response,body});
 });
 await page.goto('http://127.0.0.1:5173/');
 await page.waitForFunction(()=>window.game!==undefined,null,{timeout:120000});
 await page.evaluate(()=>{
   const g=window.game;
   g.front.mode=0;g.front.show('mode');g.front.game.resetCourse();g.front.show('course');
 });
 const snap=async name=>{if(process.env.SNAP)await page.screenshot({path:process.env.SNAP+name+'.jpg'})};
 const names=['patna','marine','777','cairn','redrock','coast','harbour'];
 for(const i of process.env.QUICK?[0]:[1,2,3,4,5,6,0]){
   const start=Date.now();
   await page.locator('.stage-steps button').nth(i).click();
   await page.waitForFunction(()=>!game.front.loading);
   const result=await page.evaluate(()=>{
     game.renderFrame(1);
     return [game.track.course.id,game.renderer.info.render.calls,game.renderer.info.render.triangles];
   });
   console.log(result,Date.now()-start,'ms selection');
   assert.equal(result[0],names[i]);
   await page.waitForTimeout(450);await snap('map'+i);
   if(i===0){
     await page.setViewportSize({width:390,height:844});
     await page.evaluate(()=>game.renderFrame(.2));
     await snap('portrait');
     assert.equal(await page.evaluate(()=>[...document.querySelectorAll('#showcase button,#showcase h1,#showcase .stage-facts div')].every(b=>{
       const r=b.getBoundingClientRect();return r.left>=-1&&r.right<=innerWidth+1;
     })),true);
     await page.setViewportSize({width:1000,height:600});
     await page.locator('.stage-flip').click();
     assert.equal(await page.evaluate(()=>game.track.direction),-1);
     await page.locator('.stage-flip').click();
     await page.locator('#showcase .menu-back').click();
     assert.equal(await page.evaluate(()=>game.front.page),'mode');
     await page.evaluate(()=>game.front.show('course'));
   }
   await page.locator('.stage-ok').click();
   assert.equal(await page.evaluate(()=>game.front.page),'gear');
   await page.evaluate(()=>{game.front.game.race(0,false);game.renderFrame(0)});
   assert.equal(await page.evaluate(()=>game.aiPack.cars.length),39);
   await page.evaluate(()=>{game.returnToTitle();game.front.mode=0;game.front.show('course')});
 }
 for(const time of ['Day','Sunset','Night']){
   if(time!=='Day')await page.locator('.change-time').click();
   await page.waitForFunction(()=>!game.front.loading);
   assert.equal(await page.evaluate(()=>game.track.course.condition),time);
   await page.evaluate(()=>game.renderFrame(3));await page.waitForTimeout(450);await snap(time);
   await page.evaluate(()=>{game.front.game.race(0,false);game.renderFrame(0);game.broadcast.skip();for(let i=0;i<600;i++)game.step(1/120);game.renderFrame(.016)});
   assert.equal(await page.evaluate(()=>game.phase),'racing');
   await snap(time+'Start');
   if(time==='Night'){
     const bench=await page.evaluate(async()=>{
       const g=game,gl=g.renderer.getContext();
       const pixel=new Uint8Array(4);
       const stamp=performance.now();
       for(let frame=0;frame<12;frame++){
         for(let j=0;j<2;j++)g.step(1/120);
         g.renderFrame(1/60);
         gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
       }
       return {msPerFrame:(performance.now()-stamp)/12,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
         calls:g.renderer.info.render.calls,triangles:g.renderer.info.render.triangles,
         renderer:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)};
     });
     console.log('Night grid, synchronized readback',bench);
   }
   for(const s of [210,1080,1430,3680]){
     await page.evaluate(s=>{
       const g=game,p=g.player;p.s=p.totalDistance=s;p.syncTransform(g.track);g.renderFrame(.1);
     },s);
     await snap(time+s);
   }
   if(time==='Night'){
     const finish=await page.evaluate(()=>{
       const g=game,p=g.player;
       // Reset the visual inspection run, then drive continuously using only inputs.
       g.startRace();g.renderFrame(0);g.broadcast.skip();
       const read=g.readInput;
       g.readInput=()=>{
         const k=g.track.sampleAt(p.s+9,true).curvature;
         return {throttle:p.speed<60,steerAxis:Math.max(-1,Math.min(1,k*p.speed*p.speed*.016-.15*p.lateral-.036*p.lateralVel))};
       };
       let gates=0,contacts=0;
       for(let i=0;i<42000&&(g.phase==='countdown'||g.phase==='racing');i++){
         const before=p.checkpointsCleared;
         g.step(1/120);
         if(p.checkpointsCleared>before)gates++;
         if(Math.abs(p.lateral)>g.track.wallAt(p.s)-1.3)contacts++;
       }
       g.readInput=read;
       g.renderFrame(.016);
       return [g.phase,p.lap,gates,contacts,g.totalRaceTime,g.finishPosition.textContent,g.timing.completedLaps];
     });
     console.log('Patna classification',finish);
     assert.deepEqual(finish.slice(0,3),['runout',4,3]);
     assert.equal(finish[6],3);
     await snap('classified');
   }
   await page.evaluate(()=>{game.returnToTitle();game.front.mode=0;game.front.show('course')});
 }
 await page.locator('.stage-next').click();
 await page.waitForFunction(()=>!game.front.loading);
 assert.equal(await page.evaluate(()=>game.track.course.id),'marine');
 await page.locator('.stage-next').click();
 await page.waitForFunction(()=>!game.front.loading);
 assert.equal(await page.evaluate(()=>game.track.course.id),'777');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
