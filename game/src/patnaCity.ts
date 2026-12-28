import {district,range} from './patnaDistrict';
import {masonry} from './patnaMaterials';
import {ganga} from './ganga';
import * as T from 'three';
import type {SpeedwayTrack} from './track';

const V=T.Vector3;
type Point=T.Vector3;
function canvas(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const el=document.createElement('canvas');
  el.width=w;el.height=h;draw(el.getContext('2d')!);
  const map=new T.CanvasTexture(el);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return map;
}
export function buildPatna(t:SpeedwayTrack){
  const night=t.night,late=!!t.course.lateSun;
  const group=t.group, L=t.totalLength;
  let seed=7207;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const point=(s:number,x=0,h=0)=>t.trackToWorld(s,x,h);
  const yaw=(s:number)=>{const q=t.sampleAt(s).right;return Math.atan2(-q.z,q.x)};
  const cube=new T.BoxGeometry();
  const crowd=new T.MeshLambertMaterial(),solid=masonry(),lit=new T.MeshBasicMaterial();
  const {tree,building}=district(t.night,box);
  const batches=new Map<string,{mat:T.Material,geo:T.BufferGeometry,rows:[T.Matrix4,number][]}>();
  const temp=new T.Object3D();
  function box(p:Point,w:number,h:number,d:number,color:number,rot=0,mat:T.Material=solid,geo:T.BufferGeometry=cube,q?:T.Quaternion){
    const key=[geo.id,mat.id,Math.floor(p.x/330),Math.floor(p.z/330)].join('.');
    if(!batches.has(key))batches.set(key,{mat,geo,rows:[]});
    temp.position.copy(p);temp.scale.set(w,h,d);
    if(q)temp.quaternion.copy(q);else temp.rotation.set(0,rot,0);
    temp.updateMatrix();batches.get(key)!.rows.push([temp.matrix.clone(),color]);
  }
  function beam(a:Point,b:Point,r:number,color:number,mat:T.Material=solid){
    const delta=b.clone().sub(a);
    box(a.clone().lerp(b,.5),r,delta.length(),r,color,0,mat,cube,
      new T.Quaternion().setFromUnitVectors(new V(0,1,0),delta.normalize()));
  }
  const mesh=(geo:T.BufferGeometry,mat:T.Material,p:Point)=>{
    const obj=new T.Mesh(geo,mat);obj.position.copy(p);group.add(obj);return obj;
  };
  const signMaterials=new Map<string,T.Material>();
  function board(s:number,x:number,h:number,w:number,height:number,label:string,tilt=0){
    if(!signMaterials.has(label)){
      const map=canvas(1024,160,c=>{
        c.fillStyle='#091525';c.fillRect(0,0,1024,160);
        c.fillStyle='#ff6323';c.fillRect(0,0,1024,8);
        c.fillStyle='#15bf97';c.fillRect(0,152,1024,8);
        c.textAlign='center';c.textBaseline='middle';
        c.font='italic 1000 99px Arial Black, Arial';c.fillStyle='#fff8dc';
        c.fillText(label,512,85,825);
        c.transform(1,0,-.3,1,24,0);
        for(const i of [26,53,947,974]){
          c.fillStyle=i<512?'#ff732b':'#28deaf';c.fillRect(i,14,17,132);
        }
      });
      signMaterials.set(label,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    }
    const obj=mesh(new T.PlaneGeometry(w,height),signMaterials.get(label)!,point(s,x,h));
    obj.rotation.y=yaw(s)+tilt;
    obj.userData.lettering=true;
  }
  t.onMirror=()=>group.children.forEach(o=>{if(o.userData.lettering)o.scale.x*=-1});
  // River edge, ghats and raised road bed. All structure stays below the ribbon.
  box(new V(500,-4,-48),3300,4,1190,0x78874c);
  box(new V(500,-5,-1680),3300,5,1000,0x657c53);
  for(let i=0;i<9;i++)box(new V(500,-2-i*.46,-644-i*1.8),2400,.5,2,0xbf936c);
  const clock=ganga(t);
  for(let s=0;s<L;s+=8){
    const f=t.sampleAt(s),over=f.pos.z<-640;
    box(point(s,0,-2.15),t.wallAt(s)*2+.4,2.55,9.9,0x817e79,yaw(s));
    if(over&&s%40===0)for(const side of [-1,1])
      box(point(s,side*10,-15),3,27,4,0x948980,yaw(s));
    if(!over&&s%16===0)box(point(s,0,-7),26,10,18,0x9d8872,yaw(s));
    if(s%32===0){
      for(const side of [-1,1]){
        const x=side*(t.wallAt(s)+1);
        box(point(s,x,.45),.5,1.8,.5,0x51565b,yaw(s));
        box(point(s,x-side*3,10.86),1.88,.26,.76,0x364352,yaw(s));
        beam(point(s,x,9),point(s,x-side*2,10.5),.085,0x4d5459);
        beam(point(s,x),point(s,x,10),.17,0x3a424b);
        beam(point(s,x,10),point(s,x-side*3,10.8),.14,0x435566);
        box(point(s,x-side*3,10.7),1.65,.18,.65,night?0xffedbc:0xe6f6ff,yaw(s),lit);
      }
    }
  }
  // Twin steel through-trusses with diagonal bracing and saffron marker lights.
  for(const start of [1040,1590])for(let j=0;j<8;j++){
    const s=start+j*28;
    for(const side of [-1,1]){
      const x=side*18.5;
      beam(point(s,x,17),point(s+28,-x,17),.23,0x536972);
      beam(point(s,x,1),point(s+28,x,1),.43,0x536972);
      box(point(s,x,16),1.16,2.5,2,0x344450,yaw(s));
      beam(point(s,x,14),point(s+6,x,17),.42,0x677985);
      beam(point(s,x,-1),point(s,x,17),.83,0x35647a);
      beam(point(s,x,17),point(s+28,x,17),.78,0x6ba2ad);
      beam(point(s,x,j%2?17:0),point(s+28,x,j%2?0:17),.6,0x39768c);
      beam(point(s,x,16.4),point(s+28,x,16.4),.23,side>0?0xff792f:0x52ffda,lit);
      beam(point(s,x,17),point(s+28,0,17),.34,0x53889a);
    }
    beam(point(s,-19,17),point(s,19,17),.86,0x437e97);
  }
  // Urban flyover. The supporting rows clear both walls and the centre lanes.
  for(let s=t.tunnelEntry;s<t.tunnelExit;s+=12){
    box(point(s,0,10),100,2,12.1,0x868991,yaw(s));
    for(const side of [-1,1]){
      box(point(s,side*18,4),2.5,10,2.5,0x99999a);
      box(point(s,side*9,8.9),.45,.2,10,0xffdc91,0,lit);
    }
  }
  for(const [s,text] of [[0,'NEURAL NITRO'],[t.checkpointS,'CHECKPOINT'],[1042,'GANGA   /   SETU'],[t.tunnelEntry-6,'PATNA   /   BIHAR']] as const){
    for(const x of [-18,18])box(point(s,x,5),1,12,1,0x333f4f,yaw(s));
    box(point(s,0,10.3),38,4.2,1,0x192239,yaw(s));
    board(s-0.56,0,10.3,37.9,4.1,text);
  }
  // Turn-in references and chevrons are well outside the continuous wall.
  for(const [entry,side] of [[480,-1],[870,1],[1282,-1],[1865,1],[2260,-1],[2769,-1],[3169,1],[3938,-1],[4540,-1]]){
    for(const d of [100,50]){
      board(entry-d,side*18,4,4,2.4,String(d));
      box(point(entry-d,side*18,1.8),.24,3.6,.24,0x374457);
    }
    for(let i=0;i<4;i++){
      const s=entry+30+i*32;
      board(s,side*19,4.9,10,2.9,side<0?'>>>':'<<<',-side*.95);
      box(point(s,side*19,2),.36,4,.38,0x374457);
    }
  }
  // Low shopfronts, striped awnings and rooftop water tanks along the town straight.
  for(const [start,side] of [[2480,-1],[3515,1],[183,-1]]){
    for(let i=0;i<8;i++){
      const s=start+i*22,x=side*29;
      const h=10+(i%4)*3;
      building(point(s,x,h/2-1),13,h+2,19,0xffdda6,yaw(s));
      board(s,side*21.8,7,17,2.4,['PATNA   |   GP','GANGA MOTORS','BIHAR TEA','KASHI #07'][i%4],-side*1.56);
      for(let j=0;j<10;j++)box(point(s-9+j*2,side*21,5.5),3,.32,2,j%2?0xff7836:0xfff1c8,yaw(s));
    }
  }
  // Distant skyline and mixed-use blocks. Conservative footprint test includes bends.
  function clear(x:number,z:number,r:number){
    for(let i=0;i<t.samples.length;i+=5){
      const p=t.samples[i].pos;
      if((p.x-x)**2+(p.z-z)**2<(r+25)**2)return false;
    }
    return true;
  }
  const paint=[0xffeed5,0xffc38b,0xc3d4e0,0xe5a585,0xffefad,0xc4e2de];
  for(let x=-280;x<1400;x+=52)for(let z=-602;z<720;z+=52){
    if((x>30&&x<605&&z>-420&&z<300)||rand()<.17||!clear(x,z,26))continue;
    const h=14+rand()**2*65,w=23+rand()*13,d=26+rand()*9;
    building(new V(x,h/2-2,z),w,h,d,night?0xffffff:paint[Math.floor(rand()*6)]);
  }
  for(let i=0;i<85;i++){
    const h=22+rand()*75;
    building(new V(i*24-440,h/2-4,-1210-rand()*100),23,h,30,0xcac6c4);
  }
  const plant=(x:number,z:number)=>tree(new V(x,-2,z),7+rand()*8);
  for(let i=0;i<610;i++){
    const s=rand()*L,p=point(s,(rand()<.5?-1:1)*(23+rand()*17));
    if(p.z>-630&&clear(p.x,p.z,2)&&(s>260&&s<L-155))plant(p.x,p.z);
  }
  // Small river ferries, kept clear of the piers.
  for(const [x,z] of [[290,-760],[760,-840],[535,-800],[145,-953],[971,-715]]){
    box(new V(x,-4,z),27,2.8,7,0x223b53);
    box(new V(x,-2,z),21,2,6,0xf0e6cf);
    box(new V(x,-.8,z),22,.6,7,0xe45c34);
    for(let k=-4;k<5;k++)box(new V(x+2*k,-2,z),1.35,1,6.1,night?0xffdb74:0x285069,0,lit);
    box(new V(x+5,1,z),.3,4,.3,0x232f3b);
  }
  // Gandhi Maidan oval, perimeter paths and flagstaff.
  for(const [r,y,c] of [[1,-1.8,0xd9b679],[.955,-1.7,0x66a53c]]){
    const oval=mesh(new T.CylinderGeometry(1,1,.3,64),new T.MeshLambertMaterial({color:c}),new V(313,y,22));
    oval.scale.set(250*r,1,232*r);
  }
  for(let i=0;i<82;i++)plant(313+253*Math.cos(i*.077),22+233*Math.sin(i*.077));
  box(new V(85,27,120),.55,58,.55,0xfdf9ec);
  [0xff8119,0xffffff,0x138846].forEach((c,i)=>box(new V(94,54-4*i,120),18,4,.25,c));
  const wheel=mesh(new T.TorusGeometry(1.68,.11,6,24),solid,new V(94,50,120.15));
  wheel.material=new T.MeshBasicMaterial({color:0x152564});
  // Golghar-inspired masonry dome with twin stepped stairways.
  const sandstone=masonry(0xb69a73);
  const dome=new V(88,-2,-330);
  mesh(new T.LatheGeometry(Array.from({length:31},(_,i)=>new T.Vector2(4+33*Math.cos(i*Math.PI/60),45*Math.sin(i*Math.PI/60))),64),sandstone,dome);
  mesh(new T.CylinderGeometry(6,6,2,40),sandstone,new V(88,43,-330));
  for(const [radius,y] of [[37,-.3],[36.9,2],[36.7,4],[6,44],[5.9,44.8]]){
    mesh(new T.TorusGeometry(radius,.3,8,96),sandstone,new V(88,y,-330)).rotation.x=Math.PI/2;
  }
  for(let j=0;j<32;j++){
    const a=j*Math.PI/16;
    box(new V(88+5.8*Math.sin(a),44.5,-330+5.8*Math.cos(a)),.15,1.35,.15,0x38332d);
  }
  for(const dir of [-1,1])for(let i=0;i<92;i++){
    const a=i/92*Math.PI/2,r=5+33*Math.cos(a),b=dir*(i*.038+.38);
    const p=new V(88+r*Math.sin(b),45*Math.sin(a)-1.5,-330+r*Math.cos(b));
    box(p,1.95,1.4,3.8,0xd79956,b);
    if(i%4===0)box(p.clone().add(new V(0,1,0)),.55,1.3,.6,0xffcb7d,b,night?lit:solid);
  }
  // Instanced, distance-culled spectator rows and cantilevered grandstands.
  const spectators=[0xff6922,0xffdd94,0x138d74,0xf8ffff,0x3474db,0xc93232];
  for(const [start,side] of [[-125,-1],[35,1],[2160,-1],[4290,1]]){
    for(let j=0;j<6;j++){
      const s=start+j*22;
      box(point(s,side*27,14),17,.6,23,0xc9d6dc,yaw(s));
      box(point(s,side*34,5),1,18,22,0x535d72,yaw(s));
      for(let row=0;row<9;row++){
        const x=side*(20+row*1.42),h=2.8+row*.95;
        box(point(s,x,h-2),1.65,4,22.3,0x36547a,yaw(s));
        for(let k=0;k<22;k++){
          const a=s+k-10.5;
          box(point(a,x,h+.57),.68,1,.54,spectators[Math.floor(rand()*6)],yaw(s),crowd);
          box(point(a,x,h+1.24),.38,.42,.39,0x9d6446,yaw(s),crowd);
        }
      }
      if(j%3===1)board(s,side*18,13,21,3, j===1?'KASHI #07':'PATNA GP',-side*1.4);
    }
  }
  for(const [s,x,name] of [[320,-19,'GOLGHAR'],[705,19,'KASHI #07'],[1920,19,'GANGA DRIVE'],[2580,-19,'PATNA GP'],[3495,19,'KASHI #07'],[3950,-19,'MAIDAN']] as const){
    board(s,x,5,16,3,name,-Math.sign(x)*1.23);
    box(point(s,x,2),.65,5,.7,0x464856);
  }
  const tiles:T.InstancedMesh[]=[];
  for(const {geo,mat,rows} of batches.values()){
    const obj=new T.InstancedMesh(geo,mat,rows.length);
    rows.forEach(([matrix,color],i)=>{obj.setMatrixAt(i,matrix);obj.setColorAt(i,new T.Color(color))});
    obj.computeBoundingSphere();group.add(obj);tiles.push(obj);
  }
  return (dt:number,s=0)=>{
    clock.value+=dt;
    const pos=t.sampleAt(s).pos;pos.x*=t.direction;
    for(const obj of tiles){
      const b=obj.boundingSphere!;
      obj.visible=b.center.distanceToSquared(pos)<(b.radius+range(obj.material as T.Material,obj.material===crowd?380:930))**2;
    }
  };
}
