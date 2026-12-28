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
   const {motor,fleet}=await import('/src/motorpool.ts');
   const audio={pursuit(){},playCollision(){}};
   const models=[],sessions=[];
   for(let i=0;i<6;i++){
     const model=motor(i);
     // Inspect every body panel, including separate glass and trim batches.
     const parts=model.root.children.slice(0,-5);
     const lamp=name=>model.root.getObjectByName(name).material.color.getHex();
     model.drive(3,.2,false,1);
     const initial=lamp('Brake lenses');
     const red=i===5&&lamp('Red bar'),blue=i===5&&lamp('Blue bar');
     model.drive(5,.1,true,2);
     if(initial===lamp('Brake lenses'))throw Error('Missing brake response');
     if(i===5&&(red===lamp('Red bar')||blue===lamp('Blue bar')))throw Error('Light bar failed');
     const coords=parts.flatMap(o=>Array.from(o.geometry.attributes.position.array));
     let height=0,width=0,length=0;
     for(let j=0;j<coords.length;j+=3){
       width=Math.max(width,Math.abs(coords[j]));height=Math.max(height,coords[j+1]);length=Math.max(length,Math.abs(coords[j+2]));
     }
     models.push({name:model.root.name,width,height,length,count:coords.length});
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
 assert.equal(new Set(result.models.slice(0,5).map(v=>[v.width,v.length,v.height].join('/'))).size,5);
 for(const v of result.models)assert(v.height<1.85&&v.height>1.15&&v.width<1.3&&v.length<2.75);
 for(const row of result.sessions){
   assert.equal(row.player,row.i<0?'Stock Car':result.models[row.i].name);
   assert.equal(row.units,row.police?6:96);assert.equal(row.policeOnly,row.police);
   assert.equal(row.startSpeed,0);assert.equal(row.lap,0);assert(row.accel>0);assert.deepEqual(row.blocked,[]);
 }
 assert(result.sessions[1].zones.length>1);
 assert.equal(new Set(result.sessions.slice(1,6).map(r=>r.accel)).size,5);
}finally{await browser.close()}
