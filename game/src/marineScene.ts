import {district,range} from './patnaDistrict';
import {masonry} from './patnaMaterials';
import {ganga} from './ganga';
import * as T from 'three';
import type {SpeedwayTrack} from './track';

const V=T.Vector3;
const saffron=0xff8a2c, ivory=0xfff7e4, green=0x24ed99, ice=0x9cdcff;
const bands=[saffron,ivory,green];
function paint(w:number,h:number,draw:(c:CanvasRenderingContext2D)=>void){
  const a=document.createElement('canvas');a.width=w;a.height=h;
  draw(a.getContext('2d')!);
  const map=new T.CanvasTexture(a);map.anisotropy=4;map.colorSpace=T.SRGBColorSpace;return map;
}

export function buildMarine(t:SpeedwayTrack){
  const clock=ganga(t),L=t.totalLength;
  const P=(s:number,x=0,h=0)=>t.trackToWorld(s,x,h);
  const angle=(s:number)=>{const r=t.sampleAt(s).right;return Math.atan2(-r.z,r.x)};
  const concrete=masonry(),glow=new T.MeshBasicMaterial();
  const steel=masonry(0xd7e1e7,true);
  const people=new T.MeshLambertMaterial();
  let seed=709;
  const rnd=()=> (seed=seed*16807%2147483647)/2147483647;
  const cube=new T.BoxGeometry();
  const {tree,building}=district(t.night,box);
  const batches=new Map<string,{mat:T.Material,geo:T.BufferGeometry,items:[T.Matrix4,number][]}>();
  const obj=new T.Object3D();
  function box(p:T.Vector3,w:number,h:number,d:number,color:number,yaw=0,mat:T.Material=concrete,geo:T.BufferGeometry=cube,q?:T.Quaternion){
    const key=[mat.id,geo.id,Math.floor(p.x/400),Math.floor(p.z/400)].join(':');
    if(!batches.has(key))batches.set(key,{geo,mat,items:[]});
    obj.position.copy(p);obj.scale.set(w,h,d);
    if(q)obj.quaternion.copy(q);else obj.rotation.set(0,yaw,0);
    obj.updateMatrix();batches.get(key)!.items.push([obj.matrix.clone(),color]);
  }
  const up=new V(0,1,0);
  function beam(a:T.Vector3,b:T.Vector3,w:number,color:number,mat:T.Material=steel){
    const v=b.clone().sub(a);
    box(a.clone().lerp(b,.5),w,v.length(),w,color,0,mat,cube,new T.Quaternion().setFromUnitVectors(up,v.normalize()));
  }
  const signs=new Map<string,T.MeshBasicMaterial>();
  function ad(s:number,x:number,h:number,w:number,height:number,label:string,turn=0){
    if(!signs.has(label)){
      const map=paint(1024,160,c=>{
        c.fillStyle='#071321';c.fillRect(0,0,1024,160);
        c.fillStyle='#ff8a2d';c.fillRect(0,0,1024,8);
        c.fillStyle='#32e4a1';c.fillRect(0,152,1024,8);
        c.font='italic 1000 100px Arial Black, Arial';c.textAlign='center';c.textBaseline='middle';
        c.fillStyle='#fff8e8';c.fillText(label,512,86,833);
        c.transform(1,0,-.32,1,24,0);
        for(const x of [20,50,953,983]){
          c.fillStyle=x<512?'#ff9529':'#16ed99';c.fillRect(x,16,18,128);
        }
      });
      signs.set(label,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
    }
    const panel=new T.Mesh(new T.PlaneGeometry(w,height),signs.get(label)!);
    panel.position.copy(P(s,x,h));panel.rotation.y=angle(s)+turn;
    panel.userData.board=true;t.group.add(panel);
  }
  t.onMirror=()=>t.group.children.forEach(o=>{if(o.userData.board)o.scale.x*=-1});
  // Masonry quays on both banks. Leave the dock loops open to the river.
  for(const [x,z,w,d] of [[-1000,0,1650,9200],[2730,0,1800,9200],[-380,2090,760,1400],[2030,-1940,900,1200]]){
    box(new V(x,-7,z),w,9,d,0x3a4848);
  }
  const portal=(s:number,label:string)=>{
    for(const side of [-1,1]){
      box(P(s,side*18,5),1.1,12,1.5,0x4f6479,angle(s),steel);
      box(P(s-.85,side*18,5),.34,10,.15,side<0?saffron:green,angle(s),glow);
    }
    box(P(s,0,11),38,4.4,1.3,0x1d3146,angle(s));
    ad(s-.8,0,11,37.8,4.1,label);
    for(let j=-2;j<=2;j++)box(P(s-.6,j*1.3,8.3),.82,.55,.4,green,angle(s),glow);
  };
  portal(0,'NEURAL NITRO');
  t.course.checkpoints!.forEach((f,i)=>portal(L*f,'CHECKPOINT   /   0'+(i+1)));
  portal(3180,'GANGA NIGHT RUN');portal(12195,'PATNA MARINE DRIVE');
  const bridge=(s:number)=>s>=3060&&s<=4390||s>=12030&&s<=13200;
  // Tiled deck, maintenance walk, handrails and light pools.
  for(let s=0;s<L;s+=12){
    const y=angle(s),r=t.wallAt(s),span=bridge(s);
    box(P(s,0,-2.7),2*r+6,3.3,14.8,0x566779,y);
    if(span)for(const side of [-1,1]){
      beam(P(s,side*18.65,-2),P(s+12,side*18.65,-2),.37,bands[Math.floor(s/144)%3],glow);
      beam(P(s,side*16,-5),P(s+12,side*16,-5),1.6,0x447794);
    }
    if(s%48===0){
      for(const x of [-11,11]){
        const a=P(s,x,-3),b=a.clone();b.y=-10;
        beam(a,b,3.2,0x8996a0,concrete);
        box(P(s,x,-4.2),6,2,6,0xcad0c8,y);
      }
    }
    if(!span&&s%24===0){
      const q=P(s,-r-5,-1.9);
      box(q,10,2,27,0x978880,y);
      box(P(s,-r-9,-.6),.65,1.4,27,0xc5b9ac,y);
      if(s%72===0&&s>290&&s<L-240){
        tree(P(s,-r-5,-1),8+rnd()*5);
      }
    }
    for(const side of [-1,1]){
      const x=side*(r+1);
      beam(P(s,x,.2),P(s,x,1.8),.13,0x9ab6c6);
      beam(P(s,x,1.72),P(s+12,x,1.72),.11,0xb2cddd);
      if(side===1&&s>=4512&&s<=4584){
        bands.forEach((color,i)=>beam(P(s,x,1.54-i*.24),P(s+12,x,1.54-i*.24),.11,color,glow));
      }else if(span||s%48===0)beam(P(s,x,1.08),P(s+12,x,1.08),.105,bands[Math.floor(s/96)%3],glow);
      if(s%36!==0)continue;
      const pole=side*(r+2),a=P(s,pole,8.5);
      beam(P(s,pole,-1),P(s,pole,12),.25,0x395166);
      box(P(s,pole,.1),.58,2.3,.58,0x758291,y,steel);
      box(P(s,pole-side*3.7,11.04),2.16,.28,.94,0x344658,y,steel);
      beam(a,P(s,pole-side*4,11),.2,0x8aa2b3);
      beam(P(s,pole,11),P(s,pole-side*4,11),.18,0x9eb9c9);
      box(P(s,pole-side*3.7,10.87),2,.21,.82,ivory,y,glow);
      if(s%72===0){
        // Three swept fins, a continuous architectural light motif.
        bands.forEach((color,j)=>{
          beam(P(s,pole,5.2-j*.95),P(s,pole+side*2.6,10-j*1.14),.3,color,glow);
          beam(P(s,pole+side*2.6,10-j*1.14),P(s,pole+side*2.85,11.1-j*1.14),.28,color,glow);
        });
      }
    }
  }
  // Cable-stayed north crossing. Twin tapered pylons with independently lit edges.
  for(const s of [3330,3650,3970]){
    for(const side of [-1,1]){
      const x=side*21;
      beam(P(s,x,-9),P(s,x,22),4.5,0xb1bec5,concrete);
      beam(P(s,x,19),P(s,side*4,92),3.6,0xb4c8d4,concrete);
      beam(P(s-2.4,x,19),P(s-2.4,side*4,92),.65,side<0?saffron:green,glow);
      box(P(s,x,-6),11,6,17,0x788e99,angle(s));
      const foot=P(s,x,-9);foot.y=-9;
      beam(foot,P(s,x,-9),6,0x688294,concrete);
      for(const dir of [-1,1])for(let j=0;j<13;j++){
        const h=88-j*3.65;
        const a=P(s,side*(4+(92-h)*17/73),h),b=P(s+dir*(152-j*10),x,.6);
        box(b,1.35,2.5,2.2,0x435369,angle(s),steel);
        box(a,4.1,1.2,4.1,0x657e92,angle(s),steel);
        beam(a,b,.23,0xbcd4dc);
        if(j%3===0)beam(a,b,.31,bands[Math.floor(j/5)],glow);
      }
    }
    for(const h of [21,90])beam(P(s,h===21?-21:-5,h),P(s,h===21?21:5,h),2.8,0xbacbd1,concrete);
    beam(P(s-1.6,-5,90),P(s-1.6,5,90),.6,ivory,glow);
    box(P(s,0,92),.8,1.3,.8,0xff3428,0,glow);
  }
  // The breakwater's service stair and a row of low bollard lights.
  for(const [x,side] of [[-174,1],[1829,-1]]){
    for(let z=-3180;z<3200;z+=40){
      if((x<0&&z>1300&&z<2850)||(x>0&&z<-1230&&z>-2720))continue;
      for(let k=0;k<6;k++)box(new V(x+side*k*2,-2.65-.67*k,z),2.15,.74,40.1,0x776d64);
      box(new V(x,-1.8,z),1.2,2.2,1.2,0x393848);
      box(new V(x,-.55,z),1.6,.35,1.6,ivory,0,glow);
      box(new V(x,-1.75,z),.2,.14,40,0xffae55,0,glow);
    }
  }
  // Southern steel railway-style crossing with cross-braced trusses.
  for(let i=0;i<30;i++){
    const s=12200+28*i;
    for(const side of [-1,1]){
      const x=side*19;
      beam(P(s,x,1),P(s+28,x,1),.42,0x7893a3);
      beam(P(s,x,16),P(s+5,x,18),.52,0xacc1c6);
      beam(P(s,x,18),P(s+28,-x,18),.22,0x7897a1);
      box(P(s,x,17),1.3,2.4,2,0x395473,angle(s),steel);
      beam(P(s,x,0),P(s,x,18),.95,0x89a1ac);
      beam(P(s,x,i%2?0:18),P(s+28,x,i%2?18:0),.66,0x5786a4);
      beam(P(s,x,18),P(s+28,x,18),1.15,0x638299);
      beam(P(s,x,17.3),P(s+28,x,17.3),.23,bands[Math.floor(i/3)%3],glow);
      beam(P(s,x,18),P(s+28,0,18),.48,0xaec5cc);
    }
    beam(P(s,-19,18),P(s,19,18),.86,0x97adbd);
  }
  for(let s=t.tunnelEntry;s<t.tunnelExit;s+=10){
    box(P(s,0,10),58,2,10.3,0x48566c,angle(s));
    for(const side of [-1,1]){
      box(P(s,side*18,4),2.8,11,3,0x77869a,angle(s));
      box(P(s,side*8,8.9),.6,.16,8,ivory,angle(s),glow);
      box(P(s,side*20,4),1,11,10.4,0x50657d,angle(s));
    }
  }
  // City silhouette. Keep a conservative exclusion radius around every road sample.
  const clear=(x:number,z:number)=>{
    for(let i=0;i<t.samples.length;i+=8){
      const p=t.samples[i].pos;
      if((p.x-x)**2+(p.z-z)**2<85**2)return false;
    }
    return true;
  };
  for(const side of [-1,1])for(let z=-4200;z<4200;z+=55)for(let row=0;row<3;row++){
    const x=side<0?-205-row*106-rnd()*39:1870+row*106+rnd()*39;
    if(!clear(x,z))continue;
    const h=18+Math.pow(rnd(),2)*115,w=25+rnd()*24,d=22+rnd()*21;
    building(new V(x,h/2-3,z),w,h,d,0xffffff);
    if(h>80)box(new V(x,h-3,z),w+1.2,.9,d+1.2,rnd()<.5?ice:saffron,0,glow);
  }
  for(let i=0;i<54;i++){
    const x=320+rnd()*940,z=rnd()*5300-2650;
    box(new V(x,-5.8,z),28,3,7,0x465675);
    box(new V(x,-3.4,z),19,2,6,0xe0e8ed);
    box(new V(x,-2,z),22,.65,7,0xa65339);
    for(let j=-4;j<=4;j++)box(new V(x+2*j,-3.3,z),1.4,1.2,6.2,ivory,0,glow);
  }
  // Race control, grandstands, staffed marshal huts and braking references.
  for(const [s,side] of [[-155,-1],[22,1],[8650,-1],[13820,1]]){
    for(let j=0;j<7;j++){
      const a=s+20*j,y=angle(a);
      box(P(a,side*30,14),21,.85,20.4,0x7d8a99,y);
      box(P(a,side*38,5),1.3,18,20.3,0x30415d,y);
      box(P(a,side*21,13.4),2,.28,20,ivory,y,glow);
      for(let r=0;r<9;r++){
        const x=side*(21+r*1.72),h=3+r;
        box(P(a,x,h-2),1.85,4,20.4,0x215476,y);
        for(let k=0;k<18;k++){
          const b=a+k*1.1-9;
          box(P(b,x,h+.52),.72,1.05,.52,[saffron,ivory,green,ice,0xf24658][Math.floor(rnd()*5)],y,people);
          box(P(b,x,h+1.19),.4,.42,.4,0xbc8064,y,people);
        }
      }
      if(j%3===1)ad(a,side*19.8,12.6,21,3,j===1?'KASHI #07':'GANGA NIGHT RUN',-side*1.47);
    }
  }
  for(let j=0;j<4;j++)building(P(38+23*j,-35,8),19,21,22,0xddeaff,angle(38+23*j));
  ad(72,-24,18,55,5,'PATNA MARINE DRIVE',Math.PI/2);
  for(let i=0;i<40;i++){
    const s=-12-19*Math.floor(i/2)-(i%2)*7,x=i%2?3.65:-3.65;
    box(P(s,x,.033),3,.03,.19,ivory);
    for(const side of [-1,1])box(P(s+1,x+side*1.5,.033),.14,.03,2.1,ivory);
  }
  for(const [s,dir] of [[2650,1],[4250,1],[5490,-1],[6130,1],[6980,1],[7520,-1],[11430,1],[13070,1],[14175,-1],[14763,1],[15597,1],[16194,-1]]){
    for(const d of [150,100,50]){
      ad(s-d,-dir*18,4.2,4,2.4,String(d));
      box(P(s-d,-dir*18,2),.3,4,.3,0x748a96);
    }
    for(let i=0;i<5;i++){
      const a=s+40+36*i;
      ad(a,-dir*20,4.2,10,3,dir>0?'>>>':'<<<',dir*.98);
      box(P(a,-dir*20,2),.36,4,.36,0x677488);
    }
    const a=s-195;
    box(P(a,dir*22,2),6,6,6,0x47668c,angle(a));
    box(P(a,dir*22,5),7,.45,7,saffron,angle(a),glow);
    box(P(a,dir*22,3.4),6.2,1.5,6.2,0x1d293a,angle(a));
    box(P(a,dir*18,1.15),.7,1.45,.55,0xff6611,angle(a));
    box(P(a,dir*18,2.1),.52,.5,.55,ivory,angle(a));
    ad(a-3.2,dir*22,1.8,6,1.5,'MARSHAL');
  }
  const tiles:T.InstancedMesh[]=[];
  for(const {mat,geo,items} of batches.values()){
    const mesh=new T.InstancedMesh(geo,mat,items.length);
    items.forEach(([m,c],i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c))});
    mesh.computeBoundingSphere();tiles.push(mesh);t.group.add(mesh);
  }
  return (dt:number,s=0)=>{
    clock.value+=dt;
    const p=t.sampleAt(s).pos;p.x*=t.direction;
    for(const mesh of tiles){
      const b=mesh.boundingSphere!;
      mesh.visible=b.center.distanceToSquared(p)<(b.radius+range(mesh.material as T.Material,mesh.material===people?420:1080))**2;
    }
  };
}
