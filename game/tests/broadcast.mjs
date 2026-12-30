import {createRequire} from 'node:module';
import assert from 'node:assert/strict';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage({viewport:{width:1000,height:600}});
 page.on('pageerror',console.error);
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
   g.front.show('mode');g.front.mode=1;g.front.game.resetCourse();g.front.mode=0;g.front.game.race(0,false);
   const render=g.renderer.render.bind(g.renderer);
   g.renderer.render=(scene,camera)=>{
     window.lastCamera=camera;
     return render(scene,camera);
   };
 });
 async function frame(ticks,label){
   const result=await page.evaluate(count=>{
     const g=window.game;
     for(let i=0;i<count;i++)g.step(1/120);
     g.renderFrame(1/60);
     const el=id=>document.getElementById(id);
     return [g.phase,g.countdownTimer,g.player.totalDistance,el('callout-main').textContent,
       el('signals').hidden?'off':el('signals').dataset.lit,g.aiPack.cars.length,
       el('director').hidden?'':el('director').innerText,window.lastCamera===g.camera];
   },ticks);
   console.log(label,result);
   if(process.env.SNAP)await page.screenshot({path:process.env.SNAP+label+'.jpg'});
   return result;
 }
 const first=await frame(1,'aerial');
 assert.equal(first[5],39);
 assert.equal(first[7],false);
 assert.equal(await page.evaluate(()=>{
   const g=window.game;
   return g.aiPack.cars.every((car,i)=>Math.abs(car.totalDistance-g.player.totalDistance-
     9-Math.floor(i/2)*20-(i%2)*8)<1e-6&&Math.abs(car.lateral)===3.65);
 }),true);
 assert.equal((await frame(202,'grid'))[2],first[2]);
 await frame(155,'pack');
 assert.match((await frame(128,'hero'))[6],/KASHI #07/);
 for(const [ticks,name,digit] of [[84,'three',3],[120,'two',2],[120,'one',1]]){
   const state=await frame(ticks,name);
   assert.deepEqual(state.slice(3,5),[String(digit),String(4-digit)]);
   if(digit===1)assert.equal(state[7],true);
 }
 assert.equal((await frame(101,'before'))[0],'countdown');
 const go=await frame(1,'go');
 assert.equal(go[0],'racing');
 assert.deepEqual(go.slice(3,5),['GO!','off']);
 assert.ok(Math.abs(go[2])<.01);
 await frame(201,'race');
 await page.evaluate(()=>window.game.startRace());
 await frame(1,'again');
 await page.keyboard.press('Enter');
 const skip=await frame(1,'skip');
 assert.equal(skip[7],true);
 assert.equal(skip[6],'');
 const green=await frame(599,'green');
 assert.deepEqual(green,go);
 const checks=await page.evaluate(()=>{
   const g=window.game;
   const text=id=>document.getElementById(id).textContent;
   g.hud.advanceCallout(2);
   const stats=[text('hud-pos'),text('hud-lap'),text('hud-gear'),text('race-data')];
   const move=g.broadcast.position(39,1);
   const lost=g.broadcast.position(40,2);
   g.broadcast.start(true);
   g.broadcast.shot.copy=()=>{throw Error('Test fallback')};
   const camera=g.broadcast.camera(g.camera,g.track,g.player,g.aiPack.cars,5);
   return [stats,move,lost,camera===g.camera,g.broadcast.establishing(1/120)];
 });
 assert.deepEqual(checks,[['40','1/8','3','BEST --:--.--CP 0/1'],'OVERTAKE  +1','POSITION  -1',true,false]);
 const events=await page.evaluate(()=>{
   const g=window.game,p=g.player,t=g.track;
   const result=[];
   const text=id=>document.getElementById(id).textContent;
   for(let lap=1;lap<=8;lap++){
     for(const gate of [t.checkpointS,t.totalLength]){
       p.totalDistance=(lap-1)*t.totalLength+gate-.1;
       p.s=t.wrapS(p.totalDistance);
       p.syncTransform(t);
       g.currentLapTime=gate===t.checkpointS?10:20+lap;
       g.totalRaceTime+=11;
       g.step(1/120);
       if(lap===1)g.renderFrame(1/60);
       result.push([text('callout-main'),text('callout-sub'),text('race-data'),g.phase]);
     }
   }
   return result;
 });
 assert.equal(events[0][0],'CHECKPOINT!');
 assert.match(events[0][2],/CP 1\/1/);
 assert.equal(events[1][0],'LAP 2 / 8');
 assert.match(events[1][1],/PERSONAL BEST/);
 assert.match(events[1][2],/BEST 0:21.*CP 0\/1/);
 assert.equal(events[13][0],'FINAL LAP!');
 assert.equal(events[15][3],'runout');
 console.log('Grid, cameras, timing, skip, standings, checkpoints, laps and finish passed.');
}finally{await browser.close()}
