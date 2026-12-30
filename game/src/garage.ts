import {TOP_KPH} from './physics';
import * as T from 'three';
import {PLAYER_LIVERY,AI_LIVERIES,createStockCarMesh} from './carMesh';
import {motor,fleet,buildFor,heroId} from './motorpool';

export const paints=[PLAYER_LIVERY,...AI_LIVERIES.slice(0,3)];

export function remembered(key:string, ids:number[]){
  try{const n=Number(localStorage.getItem('nn.'+key));if(ids.includes(n))return n}catch{}
  return ids[0];
}
export function save(key:string,id:number){try{localStorage.setItem('nn.'+key,String(id))}catch{}}
export const selectedPaint=()=>paints[remembered('paint',paints.map((_,i)=>i))];


export const stock={name:'Stock Car',type:'Circuit racer',drive:1,turn:1,brake:1,top:TOP_KPH.AT};
export const garageIds=[-1,...fleet.map((_,i)=>i)];
export const vehicle=(id:number)=>id<0?stock:fleet[id];
export function arcadeChoice(){
  try{if(localStorage.getItem('nn.arcade')!==null)return roadChoice()}catch{}
  return heroId;
}
export const roadChoice=()=>remembered('arcade',garageIds.map(i=>i+1))-1;
export const cameraState=()=>({angle:.78,zoom:1,elevation:.16,orbit:false,section:0,revision:0});
export type CameraState=ReturnType<typeof cameraState>;

// The stock car uses its existing suspension, livery and lamp controls on the street.
let streetStock:ReturnType<typeof createStockCarMesh>|undefined;
export function streetCar(id:number){
  if(id>=0)return motor(id);
  const car=streetStock??=createStockCarMesh(PLAYER_LIVERY);
  car.setLivery(selectedPaint());car.root.name=stock.name;
  return {root:car.root,wheels:car.wheels,drive(distance:number,steer:number,braking:boolean){
    car.setWheelTravel(distance,0,0);
    car.frontWheels.forEach(w=>w.rotation.y=-steer);
    car.brakeLights.color.setHex(braking?0xff2222:0x881111);
  },dispose(){car.root.removeFromParent()}};
}

export class Studio{
  private scene=new T.Scene();
  private camera=new T.PerspectiveCamera(32,1,.1,65);
  private model?:ReturnType<typeof motor>;
  private stock?:ReturnType<typeof createStockCarMesh>;
  private angle=.78;
  private zoom=1;
  private elevation=.16;
  private last=-2;
  private revision=-1;
  private transition=0;
  private thumbs=new Map<number,HTMLCanvasElement>();
  constructor(){
    const scene=this.scene;
    scene.background=new T.Color(0x151922);
    scene.fog=new T.Fog(0x1b202b,10,27);
    scene.add(new T.HemisphereLight(0xfffaff,0x847674,1.65));
    const floor=new T.Mesh(new T.CircleGeometry(32,128),new T.MeshPhongMaterial({color:0x252831,shininess:48}));
    floor.rotation.x=-Math.PI/2;floor.position.y=-.012;scene.add(floor);
    for(const r of [3.35,3.45,5.7]){
      const ring=new T.Mesh(new T.RingGeometry(r,r+(r===3.35?.025:.012),192),new T.MeshBasicMaterial({color:r===3.35?0xfe5428:0x535765}));
      ring.rotation.x=-Math.PI/2;ring.position.y=-.008;scene.add(ring);
    }
    for(const x of [-1,1]){
      const lamp=new T.DirectionalLight(x<0?0xfff7ed:0xb2cbff,2.1);
      lamp.position.set(x*4,5,x*3);scene.add(lamp);
      for(let i=0;i<9;i++){
        const strip=new T.Mesh(new T.BoxGeometry(.054,6,.05),new T.MeshBasicMaterial({color:i===0?0xff5426:0x414757}));
        strip.rotation.z=-.48;
        strip.position.set(x*(5+i*.76),2.6,8);scene.add(strip);
      }
    }
    const rail=new T.Mesh(new T.BoxGeometry(40,.035,.04),new T.MeshBasicMaterial({color:0x444658}));
    rail.position.set(0,.09,7.6);scene.add(rail);
    const rim=new T.DirectionalLight(0xffdfc7,1.35);rim.position.set(-1,3,5);scene.add(rim);
  }
  draw(renderer:T.WebGLRenderer,dt:number,paint:number,v:CameraState,choice:number){
    const canvas=renderer.domElement,cam=this.camera;
    const w=canvas.clientWidth,h=canvas.clientHeight;
    const portrait=w/h<.94;
    if(this.last!==choice||this.revision!==v.revision){
      if(this.last!==choice)this.transition=1;
      this.model?.dispose();this.model=undefined;
      this.stock?.root.removeFromParent();
      if(choice<0){
        this.stock??=createStockCarMesh(PLAYER_LIVERY);
        this.scene.add(this.stock.root);
      }else{
        this.model=motor(choice,undefined,buildFor(choice));
        this.scene.add(this.model.root);
      }
      if(this.revision!==v.revision)this.thumbs.delete(choice);
      this.revision=v.revision;this.last=choice;
    }
    if(choice<0)this.stock!.setLivery(paints[paint]);
    const root=choice<0?this.stock!.root:this.model!.root;
    cam.aspect=w/h;
    const fog=this.scene.fog as T.Fog;
    fog.near=100;fog.far=120;
    // Capture at most one catalogue thumbnail per frame using the showroom renderer.
    let captured=false;
    for(const el of document.querySelectorAll<HTMLCanvasElement>('#bay canvas[data-car]')){
      if(el.dataset.ready)continue;
      const id=Number(el.dataset.car);
      let photo=this.thumbs.get(id);
      if(!photo){
        if(captured)continue;
        captured=true;root.visible=false;
        const temp=id<0?undefined:motor(id);
        if(id<0){this.stock??=createStockCarMesh(PLAYER_LIVERY);this.stock.setLivery(paints[paint])}
        const item=temp?.root??this.stock!.root;
        this.scene.add(item);item.visible=true;item.rotation.y=1.2;
        const span=Math.min(h,w/2);
        cam.position.set(0,1.23,-(id===6?6.85:5.85)*h/span);cam.lookAt(0,.7,0);
        cam.clearViewOffset();cam.updateProjectionMatrix();renderer.render(this.scene,cam);
        const c=photo=document.createElement('canvas');c.width=320;c.height=144;
        const scale=canvas.width/w;
        c.getContext('2d')!.drawImage(canvas,(w-2*span)*scale/2,(h-.9*span)*scale/2,2*span*scale,.9*span*scale,0,0,320,144);
        this.thumbs.set(id,c);temp?.dispose();
        if(item!==root)item.removeFromParent();
        root.visible=true;
      }
      el.getContext('2d')!.drawImage(photo,0,0);el.dataset.ready='1';
    }
    if(v.orbit)v.angle+=dt*.31;
    const smooth=1-Math.exp(-10*dt);
    this.angle+=Math.atan2(Math.sin(v.angle-this.angle),Math.cos(v.angle-this.angle))*smooth;
    this.zoom+=(v.zoom-this.zoom)*smooth;this.elevation+=(v.elevation-this.elevation)*smooth;
    this.transition*=Math.exp(-6*dt);
    root.rotation.y=this.angle-.16*this.transition;
    const distance=Math.max(6.35,(portrait?10.6:v.section===2?11.3:v.section===1?16.9:15.7)/cam.aspect)*(choice===6?1.14:1)*(1+.12*this.transition)/this.zoom;
    fog.near=distance+3;fog.far=distance+19;
    cam.position.set(0,.69+Math.sin(this.elevation)*distance,-Math.cos(this.elevation)*distance);
    cam.lookAt(0,.69,0);
    const cx=portrait||v.section===2?.5:v.section===0?.615:.335;
    const cy=portrait?(v.section===2?.45:.326):v.section===0?.421:.48;
    cam.setViewOffset(w,h,w*(.5-cx),h*(.5-cy),w,h);
    renderer.render(this.scene,cam);
  }
}
