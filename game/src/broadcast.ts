import * as T from 'three';
import type {SpeedwayTrack} from './track';
import type {PlayerCarPhysics} from './physics';
import type {AICar} from './ai';
import {formatTime} from './hud';

const lead=2.6;
const clamp=T.MathUtils.clamp;
const ease=T.MathUtils.smootherstep;
const write=(el:Element,value:string)=>{if(el.textContent!==value)el.textContent=value};

export class Broadcast {
  private hud=document.getElementById('hud')!;
  private slate=document.getElementById('director')!;
  private lights=document.getElementById('signals')!;
  private stats=document.getElementById('race-data')!;
  private shot=new T.PerspectiveCamera();
  private hold=0;
  private skipped=false;
  private entry='';
  private rank=40;
  private since=0;
  active=false;

  constructor(){
    this.slate.querySelector('button')!.onclick=()=>this.skip();
  }
  start(active:boolean,reduced=false,entry=''){
    this.active=active;
    this.entry=entry;
    this.hold=active&&!reduced?lead:0;
    this.skipped=reduced;
    this.rank=40;
    this.since=0;
    this.hud.classList.toggle('broadcast',active);
    this.hud.classList.remove('on-air');
    this.stats.hidden=!active;
    this.lights.hidden=this.slate.hidden=true;
  }
  green(){
    this.lights.hidden=true;
    this.skip();
  }
  skip(){
    if(this.slate.hidden)return false;
    this.skipped=true;
    this.hold=0;
    this.slate.hidden=true;
    this.hud.classList.remove('on-air');
    return true;
  }
  // Hold only the establishing shots. The normal five-second rolling grid
  // still advances through every fixed physics step, even on a skip.
  establishing(dt:number){
    if(this.hold<=0)return false;
    this.hold=this.hold<=dt+1e-8?0:this.hold-dt;
    return true;
  }
  timing(best:number,done:number,count:number){
    const fields=this.stats.getElementsByTagName('span');
    write(fields[0],Number.isFinite(best)?formatTime(best):'--:--.--');
    write(fields[1],done+'/'+count);
    const percent=count?Math.min(100,100*done/count):0;
    this.stats.style.setProperty('--cleared',percent+'%');
  }
  position(rank:number,time:number){
    if(rank===this.rank){this.since=time;return}
    if(time-this.since<.28||!this.hud.querySelector('#callout-banner.hidden')||
       !this.hud.querySelector('#wrong-way[hidden]'))return;
    const gain=this.rank-rank;
    this.rank=rank;
    this.since=time;
    return gain>0?'OVERTAKE  +'+gain:'POSITION  '+gain;
  }
  camera(base:T.PerspectiveCamera,track:SpeedwayTrack,p:PlayerCarPhysics,cars:AICar[],left:number){
    const n=clamp(4-Math.ceil(left-1e-8),0,3);
    this.lights.hidden=left<=0||left>3.000001;
    if(!this.lights.hidden)this.lights.dataset.lit=String(n);
    const show=!this.skipped&&left>3;
    this.slate.hidden=!show;
    this.hud.classList.toggle('on-air',show);
    if(this.skipped||left<=2.1)return base;
    try{
      const cam=this.shot.copy(base,false);
      const frame=track.sampleAt(p.s);
      const wide=this.hold>1.2,grid=this.hold>0,rival=left>4.15;
      const u=lead-this.hold;
      // Brief dips between independent camera positions avoid flying through the grid.
      const cut=grid?Math.min(Math.abs(this.hold-1.2),this.hold):Math.min(5-left,Math.abs(left-4.15));
      this.slate.style.backgroundColor='rgba(5,9,16,'+(.78*(1-ease(cut,0,.13)))+')';
      const caption=wide?track.course.name:grid?'40 CARS  /  '+p.totalLaps+' LAPS':rival?'ROLLING START':this.entry;
      write(this.slate.querySelector('small')!,wide?'ARCADE   /   '+(track.totalLength/1000).toFixed(2)+' KM':grid?'STARTING GRID   /   P'+this.rank:rival?'ON TRACK':'PLAYER');
      write(this.slate.querySelector('strong')!,caption);
      let eye:T.Vector3,aim:T.Vector3;
      if(grid){
        
        aim=track.trackToWorld(p.s+(wide?175:101),0,1);
        eye=wide?track.trackToWorld(p.s+100,44-24*u,337-54*u)
          :track.trackToWorld(p.s-44+14*u,5,25-4*u);
        cam.up.set(0,1,0);
        cam.fov=wide?68:48;
      }else{
        const car=rival?cars[4]:p;
        const sample=rival?track.sampleAt(car.s):frame;
        aim=track.trackToWorld(car.s,car.lateral,.79);
        const side=car.lateral>0?-1:1;
        const t=clamp((4.15-left)/1.15,0,1);
        eye=aim.clone().addScaledVector(sample.right,side*(rival?5.6:6.4-1.7*t))
          .addScaledVector(sample.tangent,rival?3.5-(5-left)*4:-1.8-3.7*t)
          .addScaledVector(sample.up,rival?1.35:.64+.85*t);
        cam.up.copy(sample.up);
        cam.fov=44+clamp((1.45-cam.aspect)*42,0,56);
      }
      cam.position.copy(eye);
      cam.lookAt(aim);
      const blend=ease(3-left,0,.9);
      cam.position.lerp(base.position,blend);
      cam.quaternion.slerp(base.quaternion,blend);
      cam.fov=T.MathUtils.lerp(cam.fov,base.fov,blend);
      cam.updateProjectionMatrix();
      if(Number.isFinite(cam.position.lengthSq()+cam.quaternion.lengthSq()))return cam;
    }catch(error){console.warn('Grid camera unavailable',error)}
    this.skipped=true;
    this.hold=0;
    this.slate.hidden=true;
    this.hud.classList.remove('on-air');
    return base;
  }
}
