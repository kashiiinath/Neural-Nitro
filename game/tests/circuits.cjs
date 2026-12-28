// Run with node tests/circuits.cjs from the game directory.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { compileFunction } = require('node:vm');
const ts = require('typescript');
const THREE = require('three');

// Use the real track spline, gearbox, traffic and collision code. Skip only rendering.
function load(name, imports = {}) {
  const filename = path.join(__dirname, '..', 'src', name + '.ts');
  const { outputText } = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  });
  const exports = {};
  const modules = { three: THREE, ...imports };
  compileFunction(outputText, ['exports', 'require'], { filename })(exports, id => modules[id]);
  return exports;
}
const { SpeedwayTrack,bluewater } = load('track', { './courseProps': { addCourseProps: () => () => {} } });
SpeedwayTrack.prototype.buildMeshes = () => {};
const physics = load('physics');
const { BodyDamage } = load('bodyDamage');
const {brands}=load('sponsors');
const liveries = load('carMesh', { './sponsors': {brands}, './carPaint': {}, './bodyDamage': { BodyDamage } });
const { AIPackManager } = load('ai', {
  './physics': physics,
  './carMesh': {
    AI_LIVERIES: liveries.AI_LIVERIES,
    createStockCarMesh: () => ({ setCrash() {}, damage: new BodyDamage(), root: new THREE.Group(), brakeLights: { color: new THREE.Color() } }),
  },
});
// Check the three contenders on real circuits without a tow or player contact.
// Keep their original qualifying slots and the full grid's pace calculation.
const {cairn}=load('cairn',{'./fort':{buildFort:()=>()=>{}}});
const {redrock}=load('redrock',{'./canyon':{buildCanyon:()=>()=>{}}});
const {coast}=load('coast',{'./riviera':{buildRiviera:()=>()=>{}}});
const {harbour}=load('harbour',{'./harbourRamps':load('harbourRamps'),'./harbourScene':{buildHarbour:()=>()=>{}}});
const {patnaCourse}=load('patna',{'./patnaCity':{buildPatna:()=>()=>{}}});
const patna=patnaCourse('Day');
const {marine}=load('marine',{'./marineScene':{buildMarine:()=>()=>{}}});
let longest=0;
for(const course of [bluewater,cairn,redrock,coast,harbour,patna,marine]){
  const track=new SpeedwayTrack(course),p=new physics.PlayerCarPhysics(),ai=new AIPackManager(new BodyDamage());
  if(course===marine)assert(track.totalLength>longest);
  longest=Math.max(longest,track.totalLength);
  const start=performance.now(),dt=1/120;
  p.resetForRollingStart(track,'AT',physics.GRID_DISTANCE);
  ai.resetForRollingStart(track,.17,physics.GRID_DISTANCE);
  const grid=new Set(ai.cars.map(c=>[c.totalDistance,c.lateral].join(',')));
  assert.equal(grid.size,39);
  for(const c of ai.cars)assert(Math.abs(c.lateral)<track.wallAt(c.s));
  for(let s=0;s<track.totalLength;s+=2){
    const f=track.sampleAt(s);
    assert(Number.isFinite(f.pos.length())&&track.wallAt(s)>track.halfWidthAt(s));
    assert(f.pos.distanceTo(track.sampleAt(s+2).pos)<2.1);
  }
  for(let i=0;i<600;i++){
    p.update(dt,{throttle:true},track,true,0);
    ai.update(dt,track,p,false);
  }
  let ticks=0,gates=0,finish=0,max=0,impacts=0;
  while(!finish||ai.cars.some(c=>c.totalDistance<track.totalLength)){
    if(!finish){
      const k=track.sampleAt(p.s+9,true).curvature;
      const steerAxis=Math.max(-1,Math.min(1,k*p.speed*p.speed*.016-.15*p.lateral-.036*p.lateralVel));
      const e=p.update(dt,{throttle:p.speed<60,steerAxis},track,false,0);
      if(e.checkpointReached)gates++;
      if(e.lapCompleted)finish=ticks;
      max=Math.max(max,Math.abs(p.lateral));
      assert(Math.abs(p.lateral)<=track.wallAt(p.s)+.1);
    }
    ai.update(dt,track,p,true);
    if(ai.wallStrike)impacts++;
    if(ticks%30===0)for(const car of ai.cars)assert(Math.abs(car.lateral)<track.wallAt(car.s)+.5);
    assert(++ticks<400*120,course.name+' stalled');
  }
  assert.equal(gates,course.checkpoints?.length??1);
  assert.equal(p.lap,2);
  console.log(course.name,track.totalLength.toFixed(2),'m',gates,'gates',finish/120,'s',max.toFixed(2),'max offset',impacts,'wall strikes',Math.round(performance.now()-start),'ms CPU');
}
