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

 assert.equal((await drive(18000))[0],'runout');
 await page.evaluate(()=>game.showResults());
 await page.waitForTimeout(600);await snap('order');
 await page.keyboard.press('Enter');
 const report=page.locator('.arcade-report');
 await report.getByText('Race Highlights').waitFor();
 console.log(await report.innerText());await snap('highlights');
 await report.getByText('Save your record').click();
 await report.locator('input').fill('K07');
 await page.keyboard.press('Enter');
 await report.getByText('Circuit Records').waitFor();
 await page.waitForTimeout(600);
 console.log(await report.innerText());await snap('records');
 assert.equal(await report.locator('.new-time').count(),1);
 await page.keyboard.press('Enter');
 assert.equal(await page.evaluate(()=>game.phase),'countdown');
 for(const action of ['Return to Garage','Main Menu']){
   await page.evaluate(()=>{if(game.phase==='title')game.front.game.race(0,false);game.finishRace(true);game.continueResults()});
   await report.locator('button').first().click();
   await report.getByText(action).click();
   assert.equal(await page.evaluate(()=>game.front.page),action==='Main Menu'?'title':'garage');
 }
 await page.reload();await page.waitForFunction(()=>window.game!==undefined,null,{timeout:120000});
 assert.ok(await page.evaluate(()=>Object.keys(localStorage).some(k=>k.startsWith('rollingstart.arcade.')&&localStorage[k].includes('K07'))));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
