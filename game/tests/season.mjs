import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1366,height:768}});
 const errors=[]; page.on('pageerror',e=>{console.error(e);errors.push(String(e))});page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));errors.push(m.text())}});
 await page.route('**/src/main.ts*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('new NeuralNitroGame()', 'window.game=new NeuralNitroGame()')
     .replace('requestAnimationFrame(this.loop);','if(window.game)return;requestAnimationFrame(this.loop);');
   await route.fulfill({response,body});
 });
 await page.goto('http://127.0.0.1:5173/');
 await page.waitForFunction(()=>window.game!==undefined,null,{timeout:120000});

 const {mkdirSync}=await import('node:fs');
 const dir='../screenshots/championship/';
 mkdirSync(dir,{recursive:true});
 const snap=async name=>{
   await page.waitForTimeout(680);
   await page.screenshot({path:dir+name+'.jpg',quality:91});
   console.log(name);
 };
 const click=async text=>page.locator('#world footer button').filter({hasText:text}).first().click({timeout:60000});
 const enter=()=>page.evaluate(()=>{game.front.mode=5;game.front.show('mode');game.front.input(0,0,true,false)});
 await enter();
 await snap('home');
 await page.keyboard.press('ArrowRight');await page.keyboard.press('Enter');
 await page.locator('#world.schedule').waitFor({timeout:5000});await page.keyboard.press('Escape');
 for(const [index,name] of [[1,'KASHIF #21'],[3,'NAVEEN #36'],[4,'ABHISHEK #88'],[0,'KASHI #07']]){
   await page.evaluate(i=>{game.world.close();localStorage.setItem('nn.arcade',String(i+1))},index);
   await enter();
   assert.ok((await page.locator('#world').innerText()).includes(name));
 }
 await page.setViewportSize({width:390,height:844});await snap('mobile-home');
 await click('Race calendar');await snap('mobile-calendar');await click('Championship home');
 await page.setViewportSize({width:1366,height:768});
 await click('Personal bests');await click('Championship home');
 await click('Driver standings');await click('Championship home');
 await click('Race calendar');await snap('calendar');
 assert.equal(await page.locator('#world .venue-image').count(),6);
 await click('Patna GP');await snap('patna');
 await click('Next');await snap('marine');
 await click('Previous');await click('Standard');
 assert.equal(await page.evaluate(()=>game.track.course.id),'patna');
 await page.keyboard.press('Enter');await page.evaluate(()=>game.front.tick(1.3));
 const drive=()=>page.evaluate(()=>{
    const g=game;
    g.readInput=()=>{
      const p=g.player,t=g.track;
      const k=t.sampleAt(p.s+10,true).curvature;
      const upcoming=Math.max(...[10,50,100,155].map(d=>Math.abs(t.sampleAt(p.s+d,true).curvature)));
      const target=t.patna?60:Math.min(85,Math.sqrt(36/Math.max(.001,upcoming)));
      return {throttle:p.speed<target,brake:p.speed>target+6,
        steerAxis:Math.max(-1,Math.min(1,k*p.speed*p.speed*.016-.16*p.lateral-.037*p.lateralVel))};
    };
 });

 await drive();
 const schedule=['patna','marine','777','cairn','redrock','coast'];
 for(let i=0;i<schedule.length;i++){
   await page.evaluate(()=>game.renderFrame(.016));
   if(i===0)await snap('intro');
   const round=await page.evaluate(()=>{
     const g=game;
     for(let j=0;j<60000&&['countdown','racing'].includes(g.phase);j++)g.step(1/120);
     g.renderFrame(.016);
     if(g.phase==='runout')g.showResults();
     return [g.track.course.id,g.completedRace,g.cup.active.rounds.length,g.timing.completedLaps];
   });
   console.log(round);
   assert.equal(round[0],schedule[i]);assert.equal(round[2],i+1);
   if(i<2)assert.ok(round[1]);
   if(!i)await snap('results');
   await page.evaluate(()=>game.continueResults());
   const final=i===5;
   assert.equal(await page.locator('#world footer button').filter({hasText:'Trophy'}).count(),Number(final));
   if(!i){
     await snap('standings');await page.setViewportSize({width:390,height:844});await snap('mobile-standings');await page.setViewportSize({width:1366,height:768});
     await click('Home');await snap('progress');await click('Race calendar');await snap('season-calendar');await click('Championship home');
     const before=await page.evaluate(()=>JSON.stringify(game.cup.saved));
     await click('Main menu');
     await page.evaluate(()=>{game.front.mode=0;game.front.show('mode');game.front.game.resetCourse();game.front.game.race(0,false);game.finishRace(true)});
     assert.equal(await page.evaluate(()=>JSON.stringify(game.cup.saved)),before);
     await page.reload();await page.waitForFunction(()=>window.game!==undefined,null,{timeout:120000});
     assert.equal(await page.evaluate(()=>JSON.stringify(game.cup.saved)),before);
     await enter();await click('Resume round');await click('Race now');await drive();
   }else if(!final)await click('Next round');
 }
 await snap('final');await click('Trophy');await snap('trophy');
 await click('Standings');await click('Trophy');await click('Victory drive');await snap('parade');await click('Skip');
 assert.equal(await page.evaluate(()=>game.front.page),'title');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
