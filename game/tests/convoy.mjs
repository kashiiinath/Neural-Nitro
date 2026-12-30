import {createRequire} from 'node:module';
import {mkdirSync} from 'node:fs';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
const phase=Number(process.argv[2]||2);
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
 const dir='../screenshots/convoy';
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

await snap('home');
const inspect=()=>run(()=>game.convoy.cars.map(c=>[c.root.name,c.root.userData.entry,c.root.position.toArray(),c.root.getObjectByName('Driver vinyl')?.visible]));
const first=await inspect();console.log(first);
await run(()=>game.titleTime=12);await snap('moving');
assert.notDeepEqual(await inspect(),first);
assert.equal(await run(()=>game.track.course.id),'marine');
for(const [width,height] of [[390,844],[800,480],[1920,1080]]){
 await p.setViewportSize({width,height});
 await p.waitForTimeout(200);
 await run(()=>{game.resizeBuffer();game.renderFrame(.016)});
 await p.screenshot({path:'../screenshots/convoy/home-'+width+'.jpg'});
}
await show('garage');
assert.deepEqual((await p.locator('#bay .rack button').allTextContents()).sort(),first.map(c=>c[0]).sort());
assert.equal(first[0][1],'KASHI #07');
await show('title');
for(const i of [0,1,2,3]){
 await p.locator('#front .choices button').nth(i).click();
 assert.equal(await run(()=>game.front.page),['mode','garage','settings','mode'][i]);
 await p.keyboard.press('Escape');
}
assert.deepEqual(errors,[]);
}finally{console.log(errors);await browser.close()}
