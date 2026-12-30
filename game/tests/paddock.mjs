import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const phase=Number(process.argv[2]||8);
const errors=[];
try{
const p=await browser.newPage({viewport:{width:1366,height:768}});
p.on('pageerror',e=>errors.push(String(e)));
p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
await p.route('**/src/main.ts*',async route=>{
 const response=await route.fetch();
 const body=(await response.text()).replace('new NeuralNitroGame()', 'window.game=new NeuralNitroGame()').replace('requestAnimationFrame(this.loop);','if(window.game&&!window.tickOnce)return;if(!window.game)requestAnimationFrame(this.loop);');
 await route.fulfill({response,body});
});
if(phase===8){
 const boot=await browser.newPage();
 await boot.route('**/src/main.ts*',async route=>{
   for(const [width,height] of [[1920,1080],[1366,768],[800,480]]){
     await boot.setViewportSize({width,height});
     const dir='../screenshots/paddock/'+width;
     mkdirSync(dir,{recursive:true});
     await boot.screenshot({path:dir+'/loading.jpg'});
   }
   await route.abort();
 });
 await boot.goto('http://127.0.0.1:5173/');
 await boot.locator('#boot button').waitFor({state:'visible'});
 for(const [width,height] of [[1920,1080],[1366,768],[800,480]]){
   await boot.setViewportSize({width,height});
   const dir='../screenshots/paddock/'+width;
   mkdirSync(dir,{recursive:true});
   await boot.screenshot({path:dir+'/recovery.jpg'});
 }
 await boot.close();
}
await p.goto('http://127.0.0.1:5173/');
await p.waitForFunction(()=>window.game!==undefined,null,{timeout:120000});
assert.equal(await p.evaluate(()=>getComputedStyle(document.documentElement).getPropertyValue('--ember')),'#ff602c');
const run=fn=>p.evaluate(fn);
const snap=async name=>{
 for(const [width,height] of (phase===8?[[1920,1080],[800,480],[1366,768]]:[[1366,768]])){
 await p.setViewportSize({width,height});
 await run(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>{game.resizeBuffer();resolve()}))));
 await run(()=>{
   if(game.front.page==='garage'||game.streets){
     window.tickOnce=true;
     for(let i=0;i<8;i++)game.loop(performance.now());
     window.tickOnce=false;
   }else game.renderFrame(.016);
 });
 await p.waitForTimeout(450);
 const dir='../screenshots/paddock/'+width;
 mkdirSync(dir,{recursive:true});
 await p.screenshot({path:dir+'/'+name+'.jpg',quality:87});
 const outside=await run(()=>[...document.querySelectorAll('button')].filter(b=>{
 const r=b.getBoundingClientRect();return r.width&&getComputedStyle(b).visibility==='visible'&&(r.right>innerWidth+2||r.bottom>innerHeight+2||r.left< -2||r.top< -2)&&!b.closest('.rack,.options,.filters,.choices,.controls-content,.pit-actions')
 }).map(b=>b.innerText.slice(0,18)));
 if(outside.length)console.log(name,width,outside);
 }
 console.log(name);
};
const show=page=>p.evaluate(page=>game.front.show(page),page);
if(phase>=2)await snap('home');
await p.keyboard.press('Enter');
assert.equal(await run(()=>game.front.page),'mode');
if(phase>=3){
 await snap('modes');
 await run(()=>{game.front.mode=0;game.front.show('mode');game.front.input(0,0,true,false)});
 await p.waitForFunction(()=>!game.front.loading);
 assert.equal(await p.locator('.stage-steps button').count(),7);
 await snap('circuit');
 if(phase>=5){await show('gear');await snap('setup')}
}
if(phase>=4){
 await show('title');await show('garage');await snap('garage');
 await p.locator('#bay .rack button').nth(1).click();await p.locator('#bay nav button').nth(1).click();await snap('customize');
}
if(phase>=5){
 await show('title');
 await run(()=>{game.front.mode=0;game.front.show('mode');game.front.input(0,0,true,false)});
 await p.waitForFunction(()=>!game.front.loading);
 await run(()=>{game.front.show('gear');game.front.game.race(0,false);game.step(1/120)});
 await snap('intro');
 if(phase>=6){
   await run(()=>{for(let i=0;i<705;i++)game.step(1/120)});
   await snap('lights');
   await run(()=>{for(let i=0;i<480;i++)game.step(1/120)});
   await snap('race');
   await p.keyboard.press('Escape');
   assert.equal(await run(()=>game.pause.open),true);
   await snap('pause');
   await p.keyboard.press('Escape');
   assert.equal(await run(()=>game.pause.open),false);
   if(phase>=7){
     await run(()=>game.finishRace(true));await snap('results');
     assert.equal(await p.locator('#classification li').count(),40);
     await run(()=>{game.returnToTitle();game.front.mode=5;game.front.show('mode');game.front.input(0,0,true,false)});
     await snap('championship');
     await p.keyboard.press('Escape');
   }
 }
}
if(phase===8){
 const mode=async id=>{
  await p.evaluate(id=>{game.front.mode=id;game.front.show('mode');game.front.input(0,0,true,false)},id);
  await p.waitForFunction(()=>!game.front.loading);
 };
 await show('settings');await snap('settings');
 await run(()=>game.front.input(0,0,true,false));await snap('mix');
 await p.keyboard.press('Escape');
 await run(()=>{game.front.input(0,1,false,false);game.front.input(0,0,true,false)});await snap('controls');
 await p.keyboard.press('Escape');
 await mode(7);await snap('lan');
 await show('mode');await run(()=>game.front.openUpdates());await snap('updates');await p.keyboard.press('Escape');
 await show('settings');await run(()=>game.front.game.credits());await snap('credits');await p.keyboard.press('Escape');
 await mode(2);await run(()=>game.front.input(0,0,true,false));await snap('practice');
 for(const id of [8,1]){
   await mode(id);
   await p.evaluate(id=>{game.front.show('gear');game.front.game.race(id,false);for(let j=0;j<940;j++)game.step(1/120)},id);
   await snap(id===8?'drift':'trial');
   await run(()=>game.returnToTitle());
 }
 for(const id of [10,9]){
   await mode(id);
   await p.evaluate(id=>{game.front.show('gear');game.front.game.race(id,false)},id);
   await snap(id===10?'explore':'police');
   if(id===10){await p.keyboard.press('n');await snap('map')}
   await run(()=>game.streets.exit());
 }
 await mode(3);await snap('records');await p.keyboard.press('Escape');
 await mode(6);await snap('split');
}
assert.deepEqual(errors,[]);
}finally{console.log(errors);await browser.close()}
