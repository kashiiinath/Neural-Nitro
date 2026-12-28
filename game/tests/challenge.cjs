const assert=require('node:assert/strict');
const ts=require('typescript');
const api={};
new Function('exports',ts.transpileModule(require('fs').readFileSync('src/challenge.ts','utf8'),{
  compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}
}).outputText)(api);
const car={s:998,lateral:1,speed:35,isDrifting:true,driftAngle:.4};
const tick=(event,seconds,hit=0)=>{
  for(let i=0;i<seconds*120;i++){
    const result=event.step(1/120,car,hit);
    if(result)return result;
  }
};
const drift=new api.Challenge(8,1300);
tick(drift,5);
assert.equal(drift.combo,3);
const points=drift.score;
tick(drift,1,.5);
assert.equal(drift.combo,1);
assert.equal(drift.score,points);
assert.equal(tick(drift,85),'TARGET BEATEN');
console.log('Drift timer, combo, contact reset and score passed');
