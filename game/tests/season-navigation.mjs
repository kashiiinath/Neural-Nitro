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
 const pad=(x,y,ok=false,back=false)=>page.evaluate(([x,y,ok,back])=>game.world.input(x,y,ok,back,'pad'),[x,y,ok,back]);
 await pad(1,0);await pad(0,0,true);
 await page.locator('#world.schedule').waitFor({timeout:3000});
 await pad(0,1);await pad(0,0,true);
 assert.equal(await page.locator('#world').getAttribute('data-venue'),'777');
 await pad(0,0,false,true);await pad(0,0,false,true);
 await click('Start season');await click('Mirror');
 await page.keyboard.press('Enter');
 await page.evaluate(()=>{game.front.tick(1.3);game.finishRace(true);game.continueResults()});
 assert.ok(await page.evaluate(()=>game.cup.active.mirror));
 await page.setViewportSize({width:390,height:844});
 await snap('mobile-standings');await click('Home');await snap('mobile-home');await click('Race calendar');await snap('mobile-calendar');
 await click('Championship home');await click('Retire');await click('Cancel');
 assert.equal(await page.evaluate(()=>game.cup.saved.rounds.length),1);
 await click('Retire');await click('Retire');
 assert.ok(await page.evaluate(()=>!game.cup.saved&&!game.cup.active));
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
