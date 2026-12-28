export type Point={x:number,z:number};
export type Junction=Point & {id:number,links:number[]};
export const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(v:number,a:number,b:number)=>Math.min(b,Math.max(a,v));
export const angle=(a:Point,b:Point)=>Math.atan2(b.x-a.x,a.z-b.z);
export function delta(a:number){return Math.atan2(Math.sin(a),Math.cos(a))}
export function random(seed:number){
  return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296};
}
export class Network{
  readonly xs:number[];
  readonly zs:number[];
  readonly nodes:Junction[]=[];
  readonly express:[number,number][]=[];
  readonly places:{name:string,id:number}[];
  readonly start:number;
  readonly river:number;
  readonly tunnel:number;
  readonly highway:number;
  get width(){return this.xs.at(-1)!}
  get depth(){return this.zs.at(-1)!}
  constructor(readonly police:boolean){
    this.xs=police?[0,390,780,1150,1420,1670,1890,2120,2360,2630,2920,3290,3700,4200]:
      [0,600,1200,1700,2120,2400,2640,2880,3120,3370,3700,4150,4700,5300,6000];
    this.zs=police?[0,365,680,930,1190,1430,1650,1880,2130,2390,2750,3190,3600]:
      [0,540,1100,1630,2020,2380,2650,2910,3180,3500,3870,4300,4800];
    this.river=police?8:9;this.tunnel=police?2:3;this.highway=police?4:5;
    for(const [j,z] of this.zs.entries())for(const [i,x] of this.xs.entries()){
      const id=this.id(i,j),node={x,z,id,links:[] as number[]};
      this.nodes.push(node);
      const link=(to:number)=>{node.links.push(to);this.nodes[to].links.push(id)};
      if(i)link(id-1);
      if(j&&(!(j===this.river+1&&i%3===1)))link(this.id(i,j-1));
    }
    if(police){
      // Two independent diagonals cut across the orthogonal city streets.
      for(const [i,j,sign] of [[2,3,1],[3,4,1],[4,5,1],[5,6,1],[6,7,1],[7,7,-1],[8,6,-1],[9,5,-1],[10,4,-1],[11,3,-1]]){
        const a=this.id(i,j+(sign<0?1:0)),b=this.id(i+1,j+(sign>0?1:0));
        this.nodes[a].links.push(b);this.nodes[b].links.push(a);this.express.push([a,b]);
      }
    }
    this.start=this.id(6,7);
    const poi=police?
      ['Civic Plaza','West Docks','Skyway','Exchange Garage','Port Bridge','Foundry','North Underpass','East Market']:
      ['Central Towers','Bay Works','Summit Lookout','Pine Forest','Riverside','Farm Valley','Granite Tunnel','Hillcrest Homes'];
    this.places=poi.map((name,i)=>({name,id:[this.start,this.id(2,11),this.id(3,1),this.id(police?8:11,police?6:2),this.id(6,this.river),this.id(12,10),this.id(5,this.tunnel),this.id(10,7)][i]}));
    this.places.push({name:'Fuel Plaza',id:this.id(4,6)},{name:'West Fuel',id:this.id(2,5)});
  }
  id(i:number,j:number){return j*this.xs.length+i}
  point(id:number){const n=this.nodes[id];return {x:n.x+this.bend(n.z),z:n.z}}
  bend(z:number){
    if(this.police||z>=1630)return 0;
    const j=z<540?0:z<1100?1:2;
    const t=(z-this.zs[j])/(this.zs[j+1]-this.zs[j]);
    return [1,-1,1][j]*96*Math.sin(t*Math.PI)**2;
  }
  height(z:number){
    const ramp=clamp(1-z/(this.police?930:2020),0,1);
    return (this.police?42:192)*ramp*ramp*(3-2*ramp);
  }
  column(x:number){return clamp(this.xs.findIndex(v=>v>x)-1,0,this.xs.length-2)}
  row(z:number){return clamp(this.zs.findIndex(v=>v>z)-1,0,this.zs.length-2)}
  half(i:number,vertical:boolean){return i===(vertical?6:this.highway)?16:i%3===0?11:7}
  nearest(p:Point){
    const x=p.x-this.bend(p.z);
    const nearest=(a:number[],v:number)=>a.reduce((k,q,i)=>Math.abs(q-v)<Math.abs(a[k]-v)?i:k,0);
    return this.id(nearest(this.xs,x),nearest(this.zs,p.z));
  }
  district(p:Point){
    const i=this.column(p.x-this.bend(p.z)),j=this.row(p.z);
    if(j===this.river)return 'River crossing';
    if(j>this.river)return i<6?'West Docks':this.police?'Foundry':'Farm Valley';
    if(j<this.tunnel)return this.police?'Skyway':i<7?'Summit Pass':'Pine Forest';
    if(j===this.tunnel)return 'Granite Hills';
    if(i<3)return 'Freight Terminal';
    if(i>=9)return this.police?'East Market':'Hillcrest';
    return i<6?'Arts Quarter':this.police?'Civic Plaza':'Central Towers';
  }
  isTunnel(p:Point){return p.x>this.xs[4]+38&&p.x<this.xs[6]-38&&Math.abs(p.z-this.zs[this.tunnel])<15&&Math.abs(p.x-this.xs[5])>38}
  road(p:Point){
    const n=this.nodes[this.nearest(p)],i=n.id%this.xs.length,j=Math.floor(n.id/this.xs.length);
    const dx=Math.abs(p.x-this.bend(p.z)-n.x),dz=Math.abs(p.z-n.z);
    const bridge=this.row(p.z)===this.river&&i%3===1;
    let distance=Math.min(bridge?Infinity:dx-this.half(i,true),dz-this.half(j,false));
    for(const [a,b] of this.express){
      const A=this.nodes[a],B=this.nodes[b],x=B.x-A.x,z=B.z-A.z;
      const t=clamp(((p.x-A.x)*x+(p.z-A.z)*z)/(x*x+z*z),0,1);
      distance=Math.min(distance,Math.hypot(A.x+x*t-p.x,A.z+z*t-p.z)-10);
    }
    return distance;
  }
  route(from:number,to:number){
    const costs=this.nodes.map(()=>Infinity),prev=new Map<number,number>(),queue=new Set([from]);
    costs[from]=0;
    while(queue.size){
      let best=-1;
      for(const id of queue)if(best<0||costs[id]<costs[best])best=id;
      if(best===to)break;
      queue.delete(best);
      for(const k of this.nodes[best].links){
        const c=costs[best]+dist(this.nodes[best],this.nodes[k]);
        if(c<costs[k]){costs[k]=c;prev.set(k,best);queue.add(k)}
      }
    }
    const path=[to];while(prev.has(path[0]))path.unshift(prev.get(path[0])!);
    return path;
  }
}

export type Unit=Point & {from:number,to:number,yaw:number,speed:number,role:string,wait:number};
export class Streets{
  readonly units:Unit[]=[];
  readonly rng;
  heat=0;
  state='Patrol';
  nearest=Infinity;
  search=0;
  capture=0;
  time=0;
  seen=0;
  last=0;
  done=false;
  constructor(readonly map:Network){
    this.rng=random(map.police?72:125);
    if(!map.police)this.state='Free roam';
    const start=map.nodes[map.start];
    for(let i=0;i<(map.police?6:96);i++){
      const from=i<4?map.start:map.police?map.id(4+i%3,5):i<18?map.id(4+i%5,5+Math.floor((i-4)/5)):Math.floor(this.rng()*map.nodes.length);
      const a=map.nodes[from],to=a.links[i<4?i:i%a.links.length],b=map.nodes[to];
      const t=i===0?.32:i<4?.68:.08+.84*this.rng(),z=a.z+(b.z-a.z)*t;
      const yaw=angle(a,b);
      this.units.push({from,to,x:a.x+(b.x-a.x)*t+map.bend(z)+3*Math.cos(yaw),z:z+3*Math.sin(yaw),yaw,speed:13,role:map.police?'Patrol':'Traffic',wait:0});
    }
    this.last=start.id;
  }
  update(dt:number,p:Point,yaw:number,speed:number,visible:(a:Point,b:Point)=>boolean){
    if(this.done)return;
    const m=this.map,police=m.police;
    this.time+=dt;
    this.nearest=Infinity;
    let contact=false;
    if(police){
      for(const u of this.units){
        const gap=dist(p,u);this.nearest=Math.min(this.nearest,gap);
        if(gap<(this.heat?220:125)&&visible(u,p))contact=true;
      }
      if(contact){
        this.seen+=dt;this.search=0;this.last=m.nearest(p);
        this.heat=Math.min(5,1+Math.floor(this.seen/18));this.state='Pursuit';
      }else if(this.heat){
        this.state='Search';this.search+=dt;
        if(this.search>=12){this.state='Escaped';this.done=true;return}
      }
      this.capture=this.nearest<9&&Math.abs(speed)<4&&contact?this.capture+dt:0;
      if(this.capture>3){this.state='Busted';this.done=true;return}
    }
    for(const [i,u] of this.units.entries()){
      const gap=dist(u,p),active=police&&this.heat>0;
      const a=m.nodes[u.from],b=m.nodes[u.to],vert=a.x===b.x;
      const direct=active&&contact&&gap<115&&visible(u,p)&&i!==4;
      u.role=!active?police?'Patrol':'Traffic':!contact?'Search':i===4?'Roadblock':i>=2?'Intercept':'Pursuit';
      const goal=contact&&i>=2?m.nearest({x:p.x+Math.sin(yaw)*(i===4?260:160),z:p.z-Math.cos(yaw)*(i===4?260:160)}):this.last;
      const end=m.point(u.to),left=dist(u,end);
      const hold=u.role==='Roadblock'&&goal===u.to&&left<13;
      if(hold)u.speed=0;
      if(!direct&&!hold&&left<10){
        const options=b.links.filter(k=>k!==u.from);
        const route=active&&u.to!==goal?m.route(u.to,goal):[];
        u.from=u.to;u.to=route[1]??options[Math.floor(this.rng()*options.length)]??b.links[0];
        continue;
      }
      let target=end;
      if(vert){
        const z=u.z+clamp(b.z-u.z,-22,22);
        target={x:b.x+m.bend(z)+Math.sign(a.z-b.z)*3,z};
      }else target={x:u.x+clamp(b.x+m.bend(b.z)-u.x,-22,22),z:b.z+Math.sign(b.x-a.x)*3};
      if(!vert&&a.z!==b.z)target=end;
      if(direct){
        const lead=Math.min(Math.abs(speed)*.35,gap*.28,12);
        target={x:p.x+Math.sin(yaw)*lead,z:p.z-Math.cos(yaw)*lead};
        if(!visible(u,target))target=p;
      }
      let desired=active?Math.min(86,42+this.heat*6+gap*.13):m.half(vert?b.id%m.xs.length:Math.floor(b.id/m.xs.length),vert)>12?32:14+i%7;
      if(!direct)desired=Math.min(desired,Math.max(8,left*.64));
      if(hold)desired=0;
      if(!police){
        const red=(Math.floor(this.time/8)+u.to)%2===+vert;
        if(red&&left>14&&left<35)desired=Math.min(desired,(left-14)*1.1);
        const forward=Math.sin(u.yaw),north=-Math.cos(u.yaw);
        const ahead=(q:Point)=>{
          const x=q.x-u.x,z=q.z-u.z,d=x*forward+z*north;
          if(d>0&&d<28&&Math.abs(z*forward-x*north)<2.2)desired=Math.min(desired,Math.max(0,(d-6)*1.4));
        };
        ahead(p);
        for(const v of this.units)if(v!==u&&Math.abs(u.x-v.x)<30)ahead(v);
      }
      const change=delta((hold?angle(a,b)+Math.PI/2:angle(u,target))-u.yaw);
      u.yaw+=clamp(change,-dt*2.9,dt*2.9);
      if(Math.abs(change)>.6)desired=Math.min(7,desired);
      u.speed+=clamp(desired-u.speed,-dt*28,dt*(active?14:5));
      const oldX=u.x,oldZ=u.z;
      u.x+=Math.sin(u.yaw)*dt*u.speed;u.z-=Math.cos(u.yaw)*dt*u.speed;
      if(police&&!visible({x:oldX,z:oldZ},u)){
        u.x=oldX;u.z=oldZ;u.speed=0;
        const near=m.nearest(u);
        u.from=m.nodes[near].links[0];u.to=near;
      }
      if(direct&&gap<4.9){u.speed=Math.min(u.speed,Math.abs(speed));u.x-=Math.sin(u.yaw)*dt*8;u.z+=Math.cos(u.yaw)*dt*8}
    }
  }
}
