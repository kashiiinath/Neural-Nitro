import type {PlayerCarPhysics} from './physics';
export class Challenge {
  time=0;
  score=0;
  chain=0;
  grace=0;
  status='';
  constructor(readonly id:number, readonly target:number){}
  step(dt:number,p:PlayerCarPhysics,hit:number){
    this.time+=dt;

      const angle=Math.abs(p.driftAngle)*180/Math.PI;
      if(hit>.1||p.spinning||p.wrongWay){this.chain=this.grace=0}
      else if(p.isDrifting&&p.speed>12&&angle>6){
        this.grace=1.2;
        this.chain+=dt;
        this.score+=dt*Math.min(50,angle)*p.speed*.12*this.combo;
      }else if((this.grace-=dt)<=0)this.chain=0;
      this.status=Math.floor(this.score)+' / '+this.target+' PTS   |   '+Math.round(angle)+' deg   |   x'+this.combo;
      if(this.time>=90)return this.score>=this.target?'TARGET BEATEN':'DRIFT COMPLETE';
  }
  get combo(){return Math.min(5,1+Math.floor(this.chain/2))}
}
