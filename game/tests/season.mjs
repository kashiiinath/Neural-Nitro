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
   const body=(await response.text()).replace('new RollingStartGame()', 'window.game=new RollingStartGame()')
     .replace('requestAnimationFrame(this.loop);','if(window.game)return;requestAnimationFrame(this.loop);');
   await route.fulfill({response,body});
 });
 await page.goto('http://localhost:5173/');
 await page.waitForFunction(()=>window.game!==undefined);
 await page.evaluate(()=>{
    const g=game;
    g.front.mode=5;g.front.show('mode');g.front.game.resetCourse();
    g.front.game.race(5,false);
    g.readInput=()=>{
      const p=g.player,t=g.track;
      const k=t.sampleAt(p.s+10,true).curvature;
      const upcoming=Math.max(...[10,50,100,155].map(d=>Math.abs(t.sampleAt(p.s+d,true).curvature)));
      const target=t.patna?60:Math.min(85,Math.sqrt(36/Math.max(.001,upcoming)));
      return {throttle:p.speed<target,brake:p.speed>target+6,
        steerAxis:Math.max(-1,Math.min(1,k*p.speed*p.speed*.016-.16*p.lateral-.037*p.lateralVel))};
    };
 });
 const schedule=['777','cairn','redrock','coast','patna','marine','harbour'];
 for(let i=0;i<schedule.length;i++){
   const round=await page.evaluate(()=>{
     const g=game;
     for(let j=0;j<60000&&['countdown','racing'].includes(g.phase);j++)g.step(1/120);
     g.renderFrame(.016);
     const row=[g.track.course.id,g.totalRaceTime,g.completedRace,g.finishPosition.textContent,
       g.cup.active.rounds.length,g.timing.completedLaps,g.track.course.laps];
     if(g.phase==='runout')g.showResults();
     g.continueResults();
     return row;
   });
   console.log('Round',i+1,round);
   assert.equal(round[0],schedule[i]);
   assert.equal(round[4],i+1);
   if(i===4||i===5)assert.equal(round[2],true);
   if(i<6)await page.locator('#world footer button').first().click();
 }
 assert.match(await page.locator('#world').innerText(),/final standings/i);
 console.log('Personal result',await page.evaluate(()=>game.cup.records.AT));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
