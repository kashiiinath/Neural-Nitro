import {StreetSmoke} from './raceEffects';
import * as T from 'three';
import {Network,Streets,angle,clamp,delta,dist,type Point} from './network';
import {City} from './city';
import {streetCar,vehicle} from './garage';
import {TOP_KPH} from './physics';
import {motor,patrolId} from './motorpool';
import type {PlayerCarPhysics,InputState,TransmissionMode} from './physics';
import type {SpeedwayTrack} from './track';
import type {ArcadeAudio} from './audio';
import {drivingSound} from './drivingSound';
import {displaySpeed,speedUnit} from './units';

// Moving tangent frame. The existing physics solver owns the powertrain,
// tyre load, transmission, slip and low-speed bicycle model. Streets own
// the global transform, grade, collisions and unrestricted heading.
const flat={pos:new T.Vector3(),right:new T.Vector3(1,0,0),up:new T.Vector3(0,1,0),tangent:new T.Vector3(0,0,-1),curvature:0,bank:0};
const frame={
  direction:1,totalLength:Infinity,checkpointS:Infinity,
  sampleAt:()=>flat,wrapS:(s:number)=>s,wallAt:()=>1e8,halfWidthAt:()=>1e8
};
export class RoadSession{
  readonly map:Network;
  readonly city:City;
  readonly traffic:Streets;
  readonly pos:Point;
  private readonly tyreSmoke:StreetSmoke;
  readonly visual:ReturnType<typeof streetCar>;
  readonly vehicles:ReturnType<typeof motor>[];
  readonly camera=new T.PerspectiveCamera(62,1,.09,1550);
  readonly hud=document.createElement('section');
  readonly atlas=document.createElement('canvas');
  private readout=document.createElement('div');
  private status=document.createElement('div');
  private nav=document.createElement('button');
  private destination=-1;
  private path:number[]=[];
  private lastNode=-1;
  private expanded=false;
  private accumulator=0;
  private timer=0;
  private soundDelay=0;
  private road:SpeedwayTrack;
  private steerCam=0;
  private heading=0;
  private point=new T.Vector3();
  private slots=new Map<number,number>();
  private colors=[0x617684,0x882725,0xb7bbb0,0x405969,0xece3d2,0x546241];
  private rolls=new Float64Array(18);
  private started=false;
  private sky?:T.Mesh<T.SphereGeometry,T.MeshBasicMaterial>;
  private lastState='';
  private notice=document.createElement('div');
  private noticeTime=0;
  constructor(readonly police:boolean,readonly choice:number,readonly player:PlayerCarPhysics,private readonly gear:TransmissionMode,readonly audio:ArcadeAudio,course?:SpeedwayTrack){
    const m=this.map=new Network(police);
    this.city=new City(m);
    this.traffic=new Streets(m);
    course?.group.traverse(node=>{
      if(node instanceof T.Mesh&&node.geometry instanceof T.SphereGeometry&&node.geometry.parameters.radius===1360){
        const mat=new T.MeshBasicMaterial({map:node.material.map,color:police?0xffaa82:0xffffff,side:T.BackSide,depthWrite:false,fog:false});
        this.sky=new T.Mesh(node.geometry,mat);
        this.sky.renderOrder=3;
        this.city.scene.add(this.sky);
      }
    });
    this.road={...frame,tunnelShade:()=>m.isTunnel(this.pos)?1:0} as unknown as SpeedwayTrack;
    const spawn=m.point(m.start);
    this.pos={x:spawn.x+3.1,z:spawn.z+55};
    player.resetForRollingStart(this.road,gear,0);
    player.setPracticeLaunch(this.road,0,0);
    player.lap=player.totalLaps=0;
    this.visual=streetCar(choice);
    this.city.scene.add(this.visual.root);
    this.tyreSmoke=new StreetSmoke(this.city.scene,this.visual.wheels,(_,z)=>m.height(z)+.01);
    // Recycle a small set of detailed traffic meshes, independent of the
    // simulation population. Patrol units always have a dedicated model.
    this.vehicles=Array.from({length:police?6:18},(_,i)=>{
      const car=police?motor(patrolId):motor([1,4,3][i%3],this.colors[i%6]);
      this.city.scene.add(car.root);

      return car;
    });
    this.hud.id='road-session';
    this.hud.dataset.mode=police?'pursuit':'roam';
    this.hud.dataset.vehicle=vehicle(choice).name;
    this.hud.dataset.players='1';
    this.hud.dataset.population=String(this.traffic.units.length);
    this.status.className='road-status';
    this.readout.className='road-speed';
    this.nav.className='road-nav';this.nav.textContent='Choose destination';
    this.atlas.width=this.atlas.height=640;
    this.atlas.setAttribute('aria-label','Expand map or select a destination');
    this.nav.onclick=()=>this.toggleMap();
    this.atlas.onclick=e=>{
      if(!this.expanded)return this.toggleMap();
      const r=this.atlas.getBoundingClientRect(),s=this.scale;
      const p={x:(e.clientX-r.left-r.width/2)*640/r.width/s+m.width/2,z:(e.clientY-r.top-r.height/2)*640/r.height/s+m.depth/2};
      this.route(m.nearest(p));this.toggleMap();
    };
    const places=document.createElement('div');places.className='road-places';
    for(const site of [...m.places,{name:'Clear route',id:-1}]){
      const b=document.createElement('button');b.textContent=site.name;
      b.onclick=()=>{this.route(site.id);this.toggleMap()};places.append(b);
    }
    this.notice.className='road-notice';
    this.hud.append(this.notice,this.atlas,this.status,this.readout,this.nav,places);
    document.getElementById('app')!.append(this.hud);
    document.querySelector('.pit-menu header span')!.textContent=police?'Police Chase':'Open World';

  }
  private get scale(){return 565/Math.max(this.map.width,this.map.depth)}
  toggleMap(){
    this.expanded=!this.expanded;
    this.hud.classList.toggle('expanded',this.expanded);
    this.timer=0;
  }
  get mapOpen(){return this.expanded}
  route(id:number){
    this.destination=id;this.lastNode=-1;this.timer=0;
  }
  private drawMap(){
    const m=this.map,p=this.pos,full=this.expanded,s=full?this.scale:.86;
    const ox=full?m.width/2:p.x,oz=full?m.depth/2:p.z;
    const ctx=this.atlas.getContext('2d')!;
    ctx.fillStyle='#0c151c';ctx.fillRect(0,0,640,640);
    const X=(x:number)=>320+(x-ox)*s,Z=(z:number)=>320+(z-oz)*s;
    ctx.fillStyle='#155273';ctx.fillRect(0,Z(m.zs[m.river])+2,640,s*(m.zs[m.river+1]-m.zs[m.river])-4);
    const start=m.nearest(p);
    if(start!==this.lastNode){
      this.lastNode=start;
      this.path=this.destination<0?[]:m.route(start,this.destination);
    }
    if(this.destination>=0&&dist(p,m.point(this.destination))<18){this.destination=-1;this.path=[]}
    function edge(a:number,b:number){
      const A=m.nodes[a],B=m.nodes[b];
      ctx.moveTo(X(A.x+m.bend(A.z)),Z(A.z));
      const count=A.z===B.z||m.police?1:14;
      for(let k=1;k<=count;k++){
        const z=A.z+(B.z-A.z)*k/count;
        ctx.lineTo(X(A.x+(B.x-A.x)*k/count+m.bend(z)),Z(z));
      }
    }
    ctx.beginPath();
    for(const n of m.nodes)for(const k of n.links)if(n.id<k)edge(n.id,k);
    ctx.lineWidth=full?2:13;ctx.strokeStyle='#7a8d98';ctx.stroke();
    ctx.beginPath();let metres=0;
    for(let i=1;i<this.path.length;i++){
      edge(this.path[i-1],this.path[i]);
      metres+=dist(m.nodes[this.path[i-1]],m.nodes[this.path[i]]);
    }
    ctx.lineWidth=full?5:11;ctx.strokeStyle='#ff6526';ctx.stroke();
    const dot=(q:Point,col:string,r:number)=>{ctx.fillStyle=col;ctx.beginPath();ctx.arc(X(q.x),Z(q.z),r,0,7);ctx.fill()};
    for(const site of m.places){
      const v=m.point(site.id);dot(v,'#ffd577',full?5:9);
      ctx.fillStyle='#fff';ctx.font=full?'bold 13px Arial':'bold 28px Arial';
      ctx.fillText(site.name,Math.min(515,X(v.x)+8),Z(v.z)-8);
    }
    for(const u of this.traffic.units)dot(u,this.police?'#ff394c':'#9fd9e6',full?3:this.police?13:5);
    let guidance='';
    if(this.destination>=0){
      const goal=m.point(this.destination);
      dot(goal,'#ff6526',full?9:19);
      const base=m.point(start),out=m.point(this.path[1]??this.destination);
      const fromNode=dist(p,base),along=(p.x-base.x)*(out.x-base.x)+(p.z-base.z)*(out.z-base.z);
      const follow=fromNode<32||along>fromNode*dist(base,out)*.64;
      const next=follow?out:base;
      metres+=follow?dist(p,out)-dist(base,out):fromNode;
      const turn=delta(angle(p,next)-this.heading);
      guidance=(Math.abs(turn)<.55?'Ahead':Math.abs(turn)>2.5?'Turn back':turn<0?'Left':'Right')+' / '+(metres/1000).toFixed(1)+' km';
    }
    ctx.save();ctx.translate(X(p.x),Z(p.z));ctx.rotate(this.heading);
    const r=full?10:29;ctx.fillStyle='#fff';ctx.beginPath();ctx.moveTo(0,-r);ctx.lineTo(r*.72,r);ctx.lineTo(0,r*.6);ctx.lineTo(-r*.72,r);ctx.fill();ctx.restore();
    this.nav.textContent=full?'Close map':guidance||'Map / Set waypoint';
  }
  tick(dt:number,input:InputState){
    const p=this.player,m=this.map,q=this.pos,spec=vehicle(this.choice),a=this.traffic;
    if(a.done)return this.tyreSmoke.fade(dt);
    const speed=p.speed;
    p.lateral=0;
    if(!p.spinning)p.heading=0;
    const prev=p.wheelDistance;
    const events=p.update(dt,input,this.road,false,0);
    if(events.perfectShift)this.audio.playPerfectShift(p.gear);
    const ds=p.wheelDistance-prev;
    const grade=(m.height(q.z+1)-m.height(q.z-1))*.5;
    const accel=(p.speed-speed)*(p.speed>speed?spec.drive:input.brake?spec.brake:1);
    const drag=m.road(q)>2?Math.max(0,p.speed-12)*.95:0;
    p.speed=clamp(speed+accel+(Math.cos(this.heading)*grade*9.81*Math.sign(ds)-drag)*dt,0,(this.choice<0?TOP_KPH[this.gear]:spec.top)/3.6);
    if(!p.spinning){
      const turn=p.maneuvering?-p.heading:ds*clamp(Math.tan(p.steerInput*.45)/2.85,-34/(p.speed*p.speed+100),34/(p.speed*p.speed+100));
      this.heading=delta(this.heading+turn*spec.turn);
      p.heading=0;
    }
    const slip=p.maneuvering?0:p.lateralVel*dt*.15;
    const sin=Math.sin(this.heading),cos=Math.cos(this.heading);
    const next={x:q.x+ds*sin+slip*cos,z:q.z-ds*cos+slip*sin};
    this.soundDelay-=dt;
    if(this.city.blocked(next)){
      if(speed>5&&this.soundDelay<=0){this.audio.playCollision(Math.min(1,speed/52),'contact');this.soundDelay=.35}
      p.speed=0;p.lateralVel=0;
      const back={x:q.x-Math.sign(ds)*sin*.55,z:q.z+Math.sign(ds)*cos*.55};
      if(!this.city.blocked(back))Object.assign(q,back);
    }else Object.assign(q,next);
    a.update(dt,q,this.heading,p.signedSpeed,(u,v)=>this.city.visible(u,v));
    for(const u of a.units){
      const gap=dist(q,u);
      if(gap>4.7)continue;
      const side=(q.x-u.x)*cos+(q.z-u.z)*sin;
      if(Math.abs(side)>2.1)continue;
      const behind=(q.x-u.x)*sin-(q.z-u.z)*cos>0;
      if(!behind&&speed>u.speed)p.speed=Math.max(0,u.speed*.82);
      const push={x:q.x+Math.sign(side||1)*cos*dt*5,z:q.z+Math.sign(side||1)*sin*dt*5};
      if(!this.city.blocked(push))Object.assign(q,push);
      if(this.soundDelay<=0&&Math.abs(speed-u.speed)>4){this.audio.playCollision(.35,'contact');this.soundDelay=.45}
    }
    if(this.police&&a.state!==this.lastState){
      this.lastState=a.state;
      this.notice.textContent=a.state==='Pursuit'?'Detected / Lose sight of patrols':a.state==='Search'?'Stay out of sight for 12 seconds':'';
      this.noticeTime=2.8;
    }
    this.tyreSmoke.update(dt,p,q,this.heading,m.isTunnel(q)?1:0);
    this.noticeTime-=dt;
    this.timer-=dt;
  }
  run(elapsed:number,read:()=>InputState,camera:number,back:boolean,renderer:T.WebGLRenderer){
    this.accumulator+=elapsed;
    while(this.accumulator>=1/120){this.tick(1/120,read());this.accumulator-=1/120}
    this.render(renderer,camera,back,elapsed);
  }
  render(renderer:T.WebGLRenderer,mode:number,back=false,elapsed=0){
    const m=this.map,p=this.player,a=this.traffic,q=this.pos,cam=this.camera,y=m.height(q.z);
    this.city.update(q,a.time);
    const yaw=this.heading-p.bodyYaw;
    const slope=(z:number)=>Math.atan2(m.height(z+1)-m.height(z-1),2);
    const place=(car:Pick<typeof this.visual,"root">,v:Point,dir:number)=>{
      car.root.position.set(v.x,m.height(v.z)+.07,v.z);
      car.root.rotation.set(-slope(v.z),-dir,0,'XYZ');
    };
    place(this.visual,q,yaw);
    this.visual.root.visible=mode<2&&!back;
    this.visual.drive(p.wheelDistance,p.wheelAngle,this.lastBrake>.05&&!p.reversing);
    if(!this.police){
      const nearest=a.units.map((v,i)=>({i,d:dist(q,v)})).filter(v=>v.d<500).sort((u,v)=>u.d-v.d).slice(0,this.vehicles.length);
      for(const [slot,id] of this.slots)if(!nearest.some(v=>v.i===id))this.slots.delete(slot);
      const active=new Set(this.slots.values());
      for(const {i} of nearest)if(!active.has(i)){
        let slot=0;
        while(this.slots.has(slot))slot++;
        this.slots.set(slot,i);
      }
    }
    this.vehicles.forEach((car,i)=>{
      const v=a.units[this.police?i:this.slots.get(i)??-1];car.root.visible=!!v&&dist(v,q)<500;
      if(!car.root.visible)return;
      place(car,v,v.yaw);
      // Keep the base wheel at distance, skip the separate spoke and rotor draws.
      const close=dist(v,q)<85;
      for(const wheel of car.wheels)wheel.children[0].visible=close;
      this.rolls[i]+=v.speed*elapsed;
      const flash=this.police&&a.heat?1+((Math.floor(a.time*5)+i)%2):0;
      car.drive(this.rolls[i],0,v.speed<3,flash);
    });
    this.steerCam+=delta(this.heading-this.steerCam)*(1-Math.exp(-elapsed*9));
    const dir=(mode<2?this.steerCam:yaw)+(back?Math.PI:0);
    const d=back?-2.6:[7.4,10,-2.6,-1.53][mode],height=back?1.55:[3.2,4.6,.9,1.27][mode];
    let gap=d;
    while(gap>1&&this.city.blocked({x:q.x-Math.sin(dir)*gap,z:q.z+Math.cos(dir)*gap}))gap-=.6;
    const cx=q.x-Math.sin(dir)*gap,cz=q.z+Math.cos(dir)*gap;
    cam.position.set(cx,m.height(cz)+height,cz);
    cam.aspect=renderer.domElement.clientWidth/renderer.domElement.clientHeight;
    cam.fov=cam.aspect<1?77:61;cam.updateProjectionMatrix();
    cam.lookAt(this.point.set(q.x+Math.sin(dir)*12,y+1.04-slope(q.z)*Math.cos(dir)*12,q.z-Math.cos(dir)*12));
    this.sky?.position.copy(cam.position);
    renderer.render(this.city.scene,cam);
    if(a.done){this.audio.pursuit();this.audio.updateEngine(0,0,0,false)}
    else{
      drivingSound(this.audio,p,this.road,p.gasAmount,this.lastBrake);
      if(this.police&&a.heat)this.audio.pursuit(a.nearest);
    }
    if(this.timer<=0||a.done&&!this.hud.querySelector('.road-end')){
      this.timer=.12;this.drawMap();
      this.notice.hidden=this.noticeTime<=0||a.done;
      this.readout.innerHTML='<small>'+vehicle(this.choice).name+'</small><strong>'+displaySpeed(p.speed)+'</strong> '+speedUnit()+' <b>'+(p.reversing?'R':p.gear)+'</b>';
        this.status.dataset.alert=a.capture?'capture':a.search?'search':'';
        this.status.style.setProperty('--progress',100*Math.min(1,a.capture?a.capture/3:a.search/12)+'%');
      const info=this.police?a.state+'   /   Heat '+a.heat+'   /   '+(Number.isFinite(a.nearest)?Math.round(a.nearest)+' m':'Out of range')+(a.capture?'   /   Capture '+a.capture.toFixed(1)+' / 3':a.search?'   /   Clear in '+Math.ceil(12-a.search)+' s':''):'Open World';
      this.status.textContent=info+'   /   '+m.district(q);
      if(a.done&&!this.hud.querySelector('.road-end')){
        const end=document.createElement('div');end.className='road-end';
        end.innerHTML='<small>NEURAL NITRO / POLICE CHASE</small><strong>'+a.state+'</strong><p>Heat '+a.heat+' / '+Math.floor(a.time)+' seconds</p><button>Return to modes</button>';
        this.hud.append(end);end.querySelector('button')!.onclick=()=>this.exit();
      }
      if(!this.started){this.hud.dataset.ready='true';this.started=true}
    }
  }
  lastBrake=0;
  exit=()=>{};
  dispose(){
    this.tyreSmoke.dispose();
    this.audio.pursuit();this.hud.remove();
    for(const car of [this.visual,...this.vehicles])car.dispose();
    this.sky?.removeFromParent();
    this.sky?.material.dispose();
    this.city.dispose();
  }
}
