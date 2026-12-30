import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1600,height:900}});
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

 const fs=await import('node:fs');
 fs.mkdirSync('src/venues',{recursive:true});
 for(let i=0;i<6;i++){
  await page.locator('.stage-steps button').nth(i).click();
  await page.waitForFunction(()=>!game.front.loading);
  const [id,length,url]=await page.evaluate(()=>{
    game.tour.reset();game.renderFrame(.02);
    return [game.track.course.id,game.track.totalLength,game.renderer.domElement.toDataURL('image/jpeg',.91)];
  });
  console.log(id,length);
  fs.writeFileSync('src/venues/'+id+'.jpg',Buffer.from(url.split(',')[1],'base64'));
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
