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
  readonly places:{name:string,id:number,hindi?:string}[];
  readonly start:number;
  readonly river:number;
  readonly tunnel:number;
  readonly highway:number;
  get width(){return this.xs.at(-1)!}
  get depth(){return this.zs.at(-1)!}
  constructor(readonly police:boolean){
    this.xs=police?[0,390,780,1150,1420,1670,1890,2120,2360,2630,2920,3290,3700,4200]:
      [0,900,1800,2700,3600,4600,5500,6400,7200,8000,8500,9000,9600,10200,10800,11300,11800,12300,12900,13600,14400,15200,16000,16800,17600,18400,19200,20000,21000,22000];
    this.zs=police?[0,365,680,930,1190,1430,1650,1880,2130,2390,2750,3190,3600]:
      [0,900,1700,4200,4440,4800,5250,5700,6200,6700,7200,7800,8500,9300,10200,11100,12000];
    this.river=police?8:2;this.tunnel=police?2:9;this.highway=police?4:3;
    for(const [j,z] of this.zs.entries())for(const [i,x] of this.xs.entries()){
      const id=this.id(i,j),node={x,z,id,links:[] as number[]};
      this.nodes.push(node);
      const link=(to:number)=>{node.links.push(to);this.nodes[to].links.push(id)};
      if(i)link(id-1);
      if(j&&!(j===this.river+1&&!this.crossing(i))){
        if(!police&&i===10&&j===10)link(this.id(i,j-2));
        else if(police||i!==10||j!==9)link(this.id(i,j-1));
      }
    }
    if(police){
      // Two independent diagonals cut across the orthogonal city streets.
      for(const [i,j,sign] of [[2,3,1],[3,4,1],[4,5,1],[5,6,1],[6,7,1],[7,7,-1],[8,6,-1],[9,5,-1],[10,4,-1],[11,3,-1]]){
        const a=this.id(i,j+(sign<0?1:0)),b=this.id(i+1,j+(sign>0?1:0));
        this.nodes[a].links.push(b);this.nodes[b].links.push(a);this.express.push([a,b]);
      }
    }
    this.start=police?this.id(6,7):this.id(15,5);
    this.places=police?['Civic Plaza','West Docks','Skyway','Exchange Garage','Port Bridge','Foundry','North Underpass','East Market','Fuel Plaza','West Fuel'].map((name,i)=>({name,id:[this.start,this.id(2,11),this.id(3,1),this.id(8,6),this.id(6,this.river),this.id(12,10),this.id(5,this.tunnel),this.id(10,7),this.id(4,6),this.id(2,5)][i]})):
      ([
        ['Golghar',15,5,'गोलघर'],['Gandhi Maidan',16,6,'गांधी मैदान'],['JP Ganga Path',13,3,'जेपी गंगा पथ'],['Marine Drive',8,3,'मरीन ड्राइव'],
        ['JP Setu',5,3,'जेपी सेतु'],['Gandhi Setu',23,3,'महात्मा गांधी सेतु'],['Bihar Museum',11,8,'बिहार संग्रहालय'],
        ['Patna Sahib',27,7,'पटना साहिब'],['Eco Park',10,10,'इको पार्क'],['Patna Junction',16,10,'पटना जंक्शन'],
        ['Patna Airport',7,11,'पटना हवाई अड्डा'],['Boring Road',10,6,'बोरिंग रोड'],['Kankarbagh',19,11,'कंकड़बाग'],
        ['Danapur',2,7,'दानापुर'],['Hajipur approach',23,1,'हाजीपुर'],['Ashok Rajpath',20,5,'अशोक राजपथ'],
        ['Bailey Road',6,9,'बेली रोड'],['Bypass',21,14,'बाईपास'],['Digha',5,5,'दीघा']
      ] as const).map(([name,i,j,hindi])=>({name,id:this.id(i,j),hindi}));
  }
  crossing(i:number){return this.police?i%3!==1:i===5||i===23}
  get north(){return this.zs[this.river]}
  get south(){return this.zs[this.river+1]}
  fly(z:number){return 8*Math.min(1,Math.max(0,(270-Math.abs(z-6700))/200))}
  surface(p:Point,upper=true){
    return !this.police&&upper&&Math.abs(p.x-8500)<13?this.fly(p.z):this.height(p.z);
  }
  distance(path:number[]){
    let d=0;
    for(let i=1;i<path.length;i++)d+=dist(this.nodes[path[i-1]],this.nodes[path[i]]);
    return d;
  }
  directions(id:number,from:number){
    const a=this.nodes[id],b=this.nodes[from],incoming=angle(b,a);
    return this.places.map(place=>{
      const route=this.route(id,place.id);
      const turn=delta(angle(a,this.nodes[route[1]??id])-incoming);
      return {...place,turn,distance:this.distance(route),next:route[1]};
    }).filter(r=>r.distance>0&&r.next!==from).sort((a,b)=>a.distance-b.distance).slice(0,3);
  }
  id(i:number,j:number){return j*this.xs.length+i}
  point(id:number){const n=this.nodes[id];return {x:n.x+this.bend(n.z),z:n.z}}
  bend(_z:number){return 0}
  height(z:number){
    if(!this.police)return 0;
    const ramp=clamp(1-z/(this.police?930:2020),0,1);
    return (this.police?42:192)*ramp*ramp*(3-2*ramp);
  }
  column(x:number){return clamp(this.xs.findIndex(v=>v>x)-1,0,this.xs.length-2)}
  row(z:number){return clamp(this.zs.findIndex(v=>v>z)-1,0,this.zs.length-2)}
  half(i:number,vertical:boolean){if(!this.police)return (vertical?[5,23,10]:[3,9,14]).includes(i)?13:i%3===0?9:6;return i===(vertical?6:this.highway)?16:i%3===0?11:7}
  nearest(p:Point){
    const x=p.x-this.bend(p.z);
    const nearest=(a:number[],v:number)=>a.reduce((k,q,i)=>Math.abs(q-v)<Math.abs(a[k]-v)?i:k,0);
    return this.id(nearest(this.xs,x),nearest(this.zs,p.z));
  }
  district(p:Point){
    const i=this.column(p.x-this.bend(p.z)),j=this.row(p.z);
    if(!this.police){
      if(p.z<this.north)return p.x<11000?'Sonepur approach':'Hajipur approach';
      if(p.z<this.south-20)return p.x<11000?'JP Setu':'Mahatma Gandhi Setu';
      if(p.z<4400)return 'JP Ganga Path · Marine Drive';
      if(p.z>9850)return 'Patna Bypass';
      if(p.x<3200)return 'Danapur';
      if(p.x<7400)return p.z>7350?'Airport Road':'Digha';
      if(p.x<10000)return p.z<6400?'Boring Road':'Bailey Road';
      if(p.x>17900)return 'Patna City · Sahib';
      if(p.z>7350)return 'Kankarbagh';
      if(p.x>13300)return 'Ashok Rajpath';
      return p.z<5450?'Gandhi Maidan':'Central Patna';
    }
    if(j===this.river)return 'River crossing';
    if(j>this.river)return i<6?'West Docks':this.police?'Foundry':'Farm Valley';
    if(j<this.tunnel)return this.police?'Skyway':i<7?'Summit Pass':'Pine Forest';
    if(j===this.tunnel)return 'Granite Hills';
    if(i<3)return 'Freight Terminal';
    if(i>=9)return this.police?'East Market':'Hillcrest';
    return i<6?'Arts Quarter':this.police?'Civic Plaza':'Central Towers';
  }
  isTunnel(p:Point){if(!this.police)return Math.abs(p.x-8500)<14&&Math.abs(p.z-6700)<14;return p.x>this.xs[4]+38&&p.x<this.xs[6]-38&&Math.abs(p.z-this.zs[this.tunnel])<15&&Math.abs(p.x-this.xs[5])>38}
  road(p:Point){
    const n=this.nodes[this.nearest(p)],i=n.id%this.xs.length,j=Math.floor(n.id/this.xs.length);
    const dx=Math.abs(p.x-this.bend(p.z)-n.x),dz=Math.abs(p.z-n.z);
    const bridge=p.z>this.north&&p.z<this.south&&!this.crossing(i);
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
      const from=i<4?map.start:map.police?map.id(4+i%3,5):i<18?map.id(13+i%5,4+Math.floor((i-4)/5)):Math.floor(this.rng()*map.nodes.length);
      const a=map.nodes[from],to=a.links[i<4?i:i%a.links.length],b=map.nodes[to];
      const t=i===0?.32:i<4?.68:.08+.84*this.rng(),z=a.z+(b.z-a.z)*t;
      const yaw=angle(a,b);
      this.units.push({from,to,x:a.x+(b.x-a.x)*t+map.bend(z)+(map.police?3:-3)*Math.cos(yaw),z:z+(map.police?3:-3)*Math.sin(yaw),yaw,speed:13,role:map.police?'Patrol':'Traffic',wait:0});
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
        target={x:b.x+m.bend(z)+Math.sign(a.z-b.z)*(police?3:-3),z};
      }else target={x:u.x+clamp(b.x+m.bend(b.z)-u.x,-22,22),z:b.z+Math.sign(b.x-a.x)*(police?3:-3)};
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
