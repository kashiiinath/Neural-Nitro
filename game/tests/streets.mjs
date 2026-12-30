// Run with Playwright Core and local Vite. Use an isolated page for physics,
// render-model bounds and road clearance without an active race loop.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url);
const {chromium}=require(require.resolve('playwright-core',{paths:['.','../../.tools']}));
const browser=await chromium.launch({channel:'chrome',args:['--enable-unsafe-swiftshader']});
try{
 const page=await browser.newPage();
 await page.route('**/road-check',r=>r.fulfill({contentType:'text/html',body:'<div id="app"></div><div class="pit-menu"><header><span></span></header></div>'}));
 await page.goto('http://127.0.0.1:5173/road-check');
 const result=await page.evaluate(async()=>{
   const {RoadSession}=await import('/src/roadSession.ts');
   const {PlayerCarPhysics}=await import('/src/physics.ts');
   const {motor,fleet,loadCoachwork,patrolId}=await import('/src/motorpool.ts');
   await loadCoachwork();
   const audio={pursuit(){},playCollision(){}};
   const {Box3}=await import('/node_modules/three/build/three.module.js');
   const models=[],sessions=[];
   for(const i of [...fleet.keys(),patrolId]){
     const model=motor(i);
     // Inspect every body panel, including separate glass and trim batches.
     const parts=model.root.children.slice(0,-5);
     const lamp=name=>model.root.getObjectByName(name).material.color.getHex();
     model.drive(3,.2,false,1);
     const initial=lamp('Brake lenses');
     const red=i===patrolId&&lamp('Red bar'),blue=i===patrolId&&lamp('Blue bar');
     model.drive(5,.1,true,2);
     if(initial===lamp('Brake lenses'))throw Error('Missing brake response');
     if(i===patrolId&&(red===lamp('Red bar')||blue===lamp('Blue bar')))throw Error('Light bar failed');
     const bounds=new Box3();
     model.root.updateMatrixWorld(true);
     for(const part of parts)bounds.expandByObject(part,true);
     const {min,max}=bounds;
     models.push({name:model.root.name,width:Math.max(-min.x,max.x),height:max.y,length:Math.max(-min.z,max.z)});
   }
   for(const police of [false,true])for(let i=-1;i<fleet.length;i++){
     const car=new PlayerCarPhysics(),world=new RoadSession(police,i,car,'AT',audio),m=world.map;
     const input={throttle:true,brake:false,left:false,right:false,shiftUpPressed:false,shiftDownPressed:false};
     const blocked=[];
     if(i===0)for(const a of m.nodes)for(const bId of a.links){
       if(bId<a.id)continue;
       const b=m.nodes[bId],dist=Math.hypot(a.x-b.x,a.z-b.z);
       for(let d=0;d<=dist;d+=4){
         const z=a.z+(b.z-a.z)*d/dist,x=a.x+(b.x-a.x)*d/dist+m.bend(z);
         if(world.city.blocked({x,z})){blocked.push([a.id,b.id,x,z]);break}
       }
     }
     const zones=new Set();
     const startSpeed=car.speed;
     let accel=0;
     for(let tick=0;tick<(i===0&&!police?2300:180);tick++){
       world.tick(1/120,input);
       zones.add(m.district(world.pos));
       if(tick===119)accel=car.speed;
     }
     sessions.push({police,i,player:world.visual.root.name,policeOnly:world.vehicles.every(v=>v.root.name==='Patrol Interceptor'),units:world.traffic.units.length,state:world.traffic.state,lap:car.lap,accel,startSpeed,zones:[...zones],blocked});
     world.dispose();
   }
   return {models,sessions};
 });
 console.log(result.models);
 console.table(result.sessions.map(({player,police,units,accel,state,lap,zones})=>({player,police,units,accel,state,lap,zones:zones.join(', ')})));
 assert.equal(new Set(result.models.slice(0,-1).map(v=>[v.width,v.length,v.height].join('/'))).size,result.models.length-1);
 for(const v of result.models)assert(v.height<1.85&&v.height>1.15&&v.width<1.3&&v.length<(v.name==='Regent V12'?2.95:2.75));
 for(const row of result.sessions){
   assert.equal(row.player,row.i<0?'Stock Car':result.models[row.i].name);
   assert.equal(row.units,row.police?6:96);assert.equal(row.policeOnly,row.police);
   assert.equal(row.startSpeed,0);assert.equal(row.lap,0);assert(row.accel>0);assert.deepEqual(row.blocked,[]);
 }
 assert(result.sessions[1].zones.length>1);
 assert.equal(new Set(result.sessions.slice(1,6).map(r=>r.accel)).size,5);
}finally{await browser.close()}
