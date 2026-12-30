import {mkdirSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
mkdirSync('../screenshots',{recursive:true});
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1280,height:720}});
 const errors=[]; page.on('pageerror',e=>{console.error(e);errors.push(String(e))});page.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(0,500));errors.push(m.text())}});
 await page.route('**/src/main.ts*',async route=>{
   const response=await route.fetch();
   const body=(await response.text()).replace('new NeuralNitroGame()', 'window.game=new NeuralNitroGame()')
     .replace('requestAnimationFrame(this.loop);','if(window.game)return;requestAnimationFrame(this.loop);');
   await route.fulfill({response,body});
 });
 await page.goto('http://127.0.0.1:5173/');
 await page.waitForFunction(()=>window.game!==undefined,null,{timeout:90000});

 await page.evaluate(()=>{game.front.mode=0;game.front.show('mode');game.front.game.resetCourse();game.front.show('course')});
 for(const [id,s,x,h,look,offset] of [['grid',-62,0,3,70,0],['city',2490,-4,3,59,-14],['river',4560,9,7,-75,76],['bridge',3240,0,4,98,0],['road',1930,-4,2,55,-6]]){
  if(id==='river'){await page.locator('.stage-next').click();await page.waitForFunction(()=>!game.front.loading)}
  const frame=await page.evaluate(([s,x,h,look,offset])=>{
   const g=game,t=g.track,c=g.camera;
   g.renderFrame(.016);t.updateScenery(.016,s,0,t.trackToWorld(s,x,h));
   c.position.copy(t.trackToWorld(s,x,h));c.up.set(0,1,0);c.lookAt(t.trackToWorld(s+look,offset,look===98?21:look<0?10:4));
   c.clearViewOffset();c.fov=60;c.updateProjectionMatrix();
   for(let i=0;i<2;i++)g.renderer.render(g.scene,c);
   return [t.course.id,g.renderer.info.render.calls,g.renderer.info.render.triangles,g.renderer.domElement.toDataURL('image/jpeg',.95).split(',')[1]];
  },[s,x,h,look,offset]);
  assert.equal(frame[0],['grid','city'].includes(id)?'patna':'marine');
  writeFileSync('../screenshots/'+process.argv[2]+'-'+id+'.jpg',Buffer.from(frame.pop(),'base64'));console.log(id,frame);
 }
 assert.deepEqual(errors,[]);
}finally{await browser.close()}
