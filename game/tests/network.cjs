const assert=require('node:assert/strict'),ts=require('typescript'),fs=require('fs');
const api={};
new Function('exports',ts.transpileModule(fs.readFileSync('src/network.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText)(api);
const {Network,Streets,dist}=api;
for(const police of [false,true]){
 const m=new Network(police),sim=new Streets(m),p=m.point(m.start);
 let roads=0;
 for(const n of m.nodes){
   const route=m.route(m.start,n.id);
   assert.equal(route[0],m.start);
   assert.equal(route.at(-1),n.id);
   for(let i=1;i<route.length;i++)assert(m.nodes[route[i-1]].links.includes(route[i]));
   for(const k of n.links)if(k>n.id)roads+=dist(n,m.nodes[k]);
 }
 console.log({police,width:m.width,depth:m.depth,nodes:m.nodes.length,roads});
 assert.equal(sim.units.length,police?6:96);
 assert.deepEqual([...new Set(sim.units.map(v=>v.role))],[police?'Patrol':'Traffic']);
 const initial=sim.units.map(u=>({...u}));
 const advance=(seconds,sight,speed=20)=>{for(let i=0;i<seconds*30;i++)sim.update(1/30,p,0,speed,()=>sight)};
 if(!police){
   advance(65,true);
   const moved=sim.units.filter((u,i)=>dist(u,initial[i])>50).length;
   const offset=Math.max(...sim.units.map(u=>m.road(u)));
   console.log('Traffic moved',moved,'max off pavement',offset);
   assert(moved>=85);assert(offset<6);assert(!sim.done);
   continue;
 }
 advance(1,false);
 assert.equal(sim.state,'Patrol');
 advance(.2,true);
 assert.equal(sim.state,'Pursuit');
 assert(sim.units.some(u=>u.role==='Intercept'));
 assert(sim.units.some(u=>u.role==='Roadblock'));
 advance(4,false);assert.equal(sim.state,'Search');
 advance(10,false);assert.equal(sim.state,'Escaped');assert(sim.done);
 const arrest=new Streets(m);
 for(let i=0;i<16*120;i++)arrest.update(1/120,p,0,0,()=>true);
 console.log('Stationary driver',arrest.state,arrest.nearest);
 assert.equal(arrest.state,'Busted');
}
