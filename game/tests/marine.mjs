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
   g.front.mode=0;g.front.show('course');
 });
 const snap=async name=>{if(process.env.SNAP)await page.screenshot({path:process.env.SNAP+name+'.jpg'})};
 const start=Date.now();
 assert.equal(await page.locator('.stage-steps button').count(),7);
 await page.locator('.stage-steps button').nth(1).click();
 await page.waitForFunction(()=>!game.front.loading);
 console.log('Load ms',Date.now()-start);
 await page.evaluate(()=>game.renderFrame(1));
 await page.waitForTimeout(480);await snap('preview');
 assert.equal(await page.locator('.change-time').isVisible(),false);
 console.log(await page.locator('#showcase').innerText());
 await page.locator('.stage-ok').click();
 assert.equal(await page.evaluate(()=>game.front.page),'gear');
 await page.evaluate(()=>{
   game.front.game.race(0,false);game.renderFrame(.016);
   window.marineLayout=game.track;
 });
 const grid=await page.evaluate(()=>[game.track.totalLength,game.track.course.id,game.aiPack.cars.length]);
 assert.equal(grid[1],'marine');assert.equal(grid[2],39);console.log('Grid',grid);
 const bench=async label=>{
   console.log(label,await page.evaluate(()=>{
     const g=game,gl=g.renderer.getContext(),pixel=new Uint8Array(4);
     const stamp=performance.now();
     for(let i=0;i<20;i++){
       g.step(1/120);g.step(1/120);g.renderFrame(1/60);
       gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel);
     }
     return {ms:(performance.now()-stamp)/20,draws:g.renderer.info.render.calls,
       triangles:g.renderer.info.render.triangles,width:gl.drawingBufferWidth,height:gl.drawingBufferHeight,
       gpu:gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER)};
   }));
 };
 const drive=async target=>page.evaluate(target=>{
   const g=game,p=g.player;
   if(!window.startInput)window.startInput=g.readInput;
   g.readInput=()=>{
     const k=g.track.sampleAt(p.s+9,true).curvature;
     return {throttle:p.speed<60,steerAxis:Math.max(-1,Math.min(1,k*p.speed*p.speed*.016-.15*p.lateral-.036*p.lateralVel))};
   };
   for(let j=0;j<45000&&(g.phase==='countdown'||g.phase==='racing'&&p.totalDistance<target);j++){
     g.step(1/120);
     if(!Number.isFinite(p.totalDistance))throw Error('Invalid position');
   }
   g.renderFrame(.016);
   return [g.phase,p.checkpointsCleared,p.totalDistance,g.totalRaceTime,g.finishPosition.textContent,g.timing.completedLaps];
 },target);
 await drive(3);await snap('start');await bench('Grid');
 for(const s of [605,3050,3275,3720,5600,8350,12170,12600,14700]){
   const state=await drive(s);
   assert.equal(state[0],'racing');
   assert.equal(state[1],(await page.evaluate(()=>game.track.course.checkpoints.filter(f=>f*game.track.totalLength<game.player.totalDistance).length)));
   await snap('s'+s);
   if(s===3275)await bench('Bridge');
 }
 const finish=await drive(18000);console.log('Arcade',finish);
 assert.equal(finish[0],'runout');assert.equal(finish[5],1);
 await snap('finish');
 await page.evaluate(()=>{
   const g=game;
   g.showResults();
 });
 assert.equal(await page.locator('#classification li').count(),40);
 await page.waitForTimeout(600);await snap('classified');
 await page.evaluate(()=>{
   const g=game;
   g.returnToTitle();g.front.mode=5;
   g.cup.start('AT',false);
   const order=Array.from({length:40},(_,i)=>i);
   g.cup.finish(order);
   g.nextRound();
 });
 assert.equal(await page.evaluate(()=>game.track===marineLayout),true);
 const cup=await drive(18000);console.log('Round two',cup);
 assert.equal(cup[0],'runout');
 await page.evaluate(()=>{game.showResults();game.continueResults()});
 await page.waitForTimeout(600);await snap('standings');
 assert.match(await page.locator('#world').innerText(),/bluewater park/i);
 await page.locator('#world footer button').first().click();
 assert.equal(await page.evaluate(()=>game.track.course.id),'777');
 for(let i=2;i<6;i++){
   await page.evaluate(()=>{game.finishRace(true);game.continueResults()});
   if(i<5)await page.locator('#world footer button').first().click();
 }
 assert.equal(await page.evaluate(()=>game.cup.active.rounds.length),6);
 assert.match(await page.locator('#world').innerText(),/final standings/i);
 await page.waitForTimeout(600);await snap('final');
 assert.deepEqual(errors,[]);
 console.log('Marine Drive selection, physics, gates, classification and championship passed');
}finally{await browser.close()}
