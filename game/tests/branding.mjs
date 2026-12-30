import {writeFileSync} from 'node:fs';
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
 const snap=async name=>{if(process.env.SNAP)await page.screenshot({path:process.env.SNAP+name+'.jpg',quality:93})};
 const roster=['Patna GP','Patna Marine Drive','Bluewater Park','Fort Cairn','Redrock Ridge','Crescent Bay','Harbour City'];
 const entries=['KASHI #07','KASHIF #21','NAVEEN #36','ABHISHEK #88'];
 await page.waitForTimeout(850);
 const hero=await page.evaluate(()=>{
   const g=game;g.renderFrame(.01);
   return [g.track.course.id,g.convoy.cars[0].root.userData.entry,g.titleCamera.position.toArray()];
 });
 assert.deepEqual(hero.slice(0,2),['marine','KASHI #07']);
 await snap('hero');
 assert.notDeepEqual(hero[2],await page.evaluate(()=>{game.renderFrame(2);return game.titleCamera.position.toArray()}));
 await page.getByRole('button',{name:'Play now',exact:true}).click();
 await page.locator('#front .choices button').first().click();
 assert.deepEqual(await page.locator('.stage-steps button').evaluateAll(els=>els.map(b=>b.getAttribute('aria-label'))),roster);
 for(let i=0;i<7;i++){
   if(i)await page.locator('.stage-next').click();
   await page.waitForFunction(()=>!game.front.loading);
   const title=await page.evaluate(()=>{game.renderFrame(1);return game.track.course.name});
   assert.equal(title,roster[i]);
   assert.equal(await page.locator('.stage-steps button[aria-pressed=true]').innerText(),'0'+(i+1));
   await page.waitForTimeout(450);await snap('course'+i);
   await page.locator('.stage-ok').click();
   const result=await page.evaluate(()=>{
     const g=game;
     g.front.game.race(0,false);g.renderFrame(.01);g.broadcast.skip();
     for(let tick=0;tick<600;tick++)g.step(1/120);
     const board=g.track.group.getObjectByName('Driver boards');
     const sheet=document.createElement('canvas');sheet.width=2000;sheet.height=1200;
     const ctx=sheet.getContext('2d');
     for(let j=0;j<4;j++){
       const station=board.userData.stations[j];
       const p=g.player;p.s=p.totalDistance=Math.abs(station)-33;p.lateral=0;p.syncTransform(g.track);
       g.renderFrame(.1);
       ctx.drawImage(g.renderer.domElement,(j%2)*1000,Math.floor(j/2)*600,1000,600);
     }
     return {labels:board.userData.labels,phase:g.phase,count:g.aiPack.cars.length,
       sheet:sheet.toDataURL('image/jpeg',.94).split(',')[1]};
   });
   assert.deepEqual(result.labels,entries);assert.equal(result.phase,'racing');assert.equal(result.count,39);
   if(process.env.SNAP)writeFileSync(process.env.SNAP+'boards'+i+'.jpg',Buffer.from(result.sheet,'base64'));
   console.log(i+1,title,result.labels,result.phase);
   await page.evaluate(()=>{game.returnToTitle();game.front.mode=0;game.front.show('course')});
 }
 await page.locator('.stage-next').click();
 await page.waitForFunction(()=>!game.front.loading);
 assert.equal(await page.evaluate(()=>game.track.course.id),'patna');
 await page.evaluate(()=>{game.front.show('title');game.renderFrame(0)});
 assert.equal(await page.evaluate(()=>game.track.course.id),'marine');
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
