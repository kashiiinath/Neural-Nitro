// Run against local Vite with headless Chrome.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{

 const page=await browser.newPage({viewport:{width:1200,height:720}});
 page.setDefaultTimeout(90000);
 const errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.goto('http://127.0.0.1:5173/');
 const click=name=>page.getByRole('button',{name,exact:true}).first().click();
 await click('Garage');
 const names=['Stock Car','Vela S','Ironclad 8','Vektor M5','Meridian GT','Sentinel R','Stallion GT','Regent V12','Apex RS'];
 assert.deepEqual(await page.locator('#bay .rack button').allTextContents(),names);
 await page.waitForSelector('#bay canvas[data-car="4"][data-ready]');
 for(const name of names){
   await click(name);
   assert.equal(await page.locator('#bay h1').textContent(),name);
 }
 for(const [id,name] of [[2,'Vektor M5'],[5,'Stallion GT'],[6,'Regent V12'],[7,'Apex RS']]){
   const check=await page.evaluate(async id=>{
     const {motor,loadCoachwork}=await import('/src/motorpool.ts');
     await loadCoachwork();
     const car=motor(id,undefined,{paint:3,driver:2,wing:1,lights:1});
     const get=key=>car.root.getObjectByName(key);
     car.drive(4,.32,true);
     const result=[car.root.name,car.wheels.length,get('Driver vinyl').visible,get('Wing').visible,
       get('Enamel').material.color.getHexString(),get('Brake lenses').material.color.getHexString(),
       get('Day lights').material.color.getHexString(),car.wheels.every(w=>w.rotation.x<0)];
     car.dispose();
     return result;
   },id);
   assert.deepEqual(check,[name,4,true,false,'14c998','ff5344','82dfff',true]);
 }
 await click('Supercars');
 assert.equal(await page.locator('#bay .rack button').count(),2);
 await click('All cars');
 await click('Apex RS');await click('Select & play');
 assert.equal(await page.evaluate(()=>localStorage.getItem('nn.arcade')),'8');
 await page.reload();await click('Garage');
 assert.equal(await page.locator('#bay h1').textContent(),'Apex RS');
 await click('Vela S');await click('Customize');
 for(const action of ['Body Jade','Matte','Wheels','Nine','Rim Saffron','Livery','#88 ABHISHEK','Lights','Amber','Body'])await click(action);
 for(const label of ['Rear spoiler','Front bumper lip','Rear bumper lip','Side skirts']){
   await page.locator('fieldset').filter({hasText:label}).getByText('Remove').click();
 }
 for(const action of ['View','Orbit','Right','Left','Front','Rear','Reset','Zoom in','Zoom out','Select & play'])await click(action);
 await page.reload();await click('Garage');
 assert.equal(await page.locator('#bay h1').textContent(),'Vela S');
 const checks=await page.evaluate(async()=>{
   const {motor}=await import('/src/motorpool.ts');
   const player=motor(0),traffic=motor(0,0xff0000);
   const mesh=n=>player.root.getObjectByName(n);
   return [mesh('Enamel').material.color.getHexString(),mesh('Rim face').material.color.getHexString(),
     mesh('Day lights').material.color.getHexString(),mesh('Enamel').material.roughness,
     ['Wing','Front lip','Rear lip','Skirts'].every(n=>!mesh(n).visible),
     mesh('Driver vinyl').visible,traffic.root.getObjectByName('Wing').visible];
 });
 assert.deepEqual(checks,['14c998','ffbb29','ffda85',.86,true,true,true]);
 await click('Select & play');await click('Open World');
 assert.match(await page.locator('#patna-launch .pn-ride').innerText(),/Vela S/i);
 await page.keyboard.press('Enter');await page.waitForSelector('#road-session[data-map=central][data-ready]',{timeout:60000});
 assert.equal(await page.locator('#road-session').getAttribute('data-vehicle'),'Vela S');
 assert.deepEqual(errors,[]);
 console.log('Showroom and gameplay selection passed');
}finally{await browser.close()}
