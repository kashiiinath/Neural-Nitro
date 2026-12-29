import * as T from 'three';
import {masonry} from './patnaMaterials';
import {createRoadTexture,createGrassTexture} from './textures';
import {treeModel,treeMaterial} from './woodland';
import {random} from './network';

function canvas(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d')!);
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}
function elevation(seed:number,night:boolean){
 return canvas(512,512,g=>{
   const r=random(seed);
   g.fillStyle=['#dfd9c9','#b8c5c7','#f1d7b6','#dcd2ce'][seed];g.fillRect(0,0,512,512);
   for(let y=0;y<512;y+=64){
     g.fillStyle='#0002';g.fillRect(0,y,512,9);g.fillStyle='#fff6';g.fillRect(0,y+60,512,4);
     for(let x=0;x<512;x+=64){
       const lit=r()<.42;
       g.fillStyle='#55595a';g.fillRect(x+6,y+11,52,40);
       const pane=g.createLinearGradient(0,y,0,y+60);
       pane.addColorStop(0,night&&lit?'#ffe1a1':night?'#182234':'#455668');
       pane.addColorStop(1,night&&lit?'#ffad55':night?'#28354c':'#92a5af');
       g.fillStyle=pane;g.fillRect(x+9,y+13,46,36);
       g.fillStyle='#222e37';g.fillRect(x+31,y+12,2,37);g.fillRect(x+7,y+21,49,2);
       if(r()<.34){g.fillStyle='#dad1ae99';g.fillRect(x+10,y+15,10+r()*18,32)}
       g.fillStyle='#f5f1e5';g.fillRect(x+3,y+50,57,4);
       if(r()<.28){g.fillStyle='#e0e1da';g.fillRect(x+40,y+36,19,14);g.fillStyle='#384250';g.beginPath();g.arc(x+47,y+43,5,0,7);g.fill()}
     }
   }
   for(let j=0;j<1400;j++){g.fillStyle='#3d2c1412';g.fillRect(r()*512,r()*512,1,25*r())}
 });
}
export class Kit{
 box=new T.BoxGeometry(); pole=new T.CylinderGeometry(.5,.5,1,16); round=new T.CylinderGeometry(.5,.5,1,48);
 dome=new T.SphereGeometry(.5,40,20,0,Math.PI*2,0,Math.PI/2);
 roof=new T.CylinderGeometry(.03,.5,1,24);
 plane=new T.PlaneGeometry();
 trees=[treeModel(0),treeModel(1),treeModel(3),treeModel(0,true)];
 leaves=treeMaterial(512);
 stone=masonry();metal=masonry(0xffffff,true);
 plain=new T.MeshLambertMaterial();
 lamp=new T.MeshBasicMaterial();
 glass=new T.MeshStandardMaterial({roughness:.22,metalness:.54});
 road=masonry();
 grass=new T.MeshLambertMaterial({map:createGrassTexture()});
 facade=[0,1,2,3].map(i=>new T.MeshStandardMaterial({map:elevation(i,false),roughness:.78}));
 nightMaps=[0,1,2,3].map(i=>elevation(i,true));
 labels=new Map<string,T.MeshBasicMaterial>();
 red=new T.MeshBasicMaterial();green=new T.MeshBasicMaterial();
 constructor(){
   this.road.map=createRoadTexture();this.road.normalScale.set(.48,.48);
   this.grass.map!.repeat.set(440,240);
 }
 sign(text:string,bg:string,road=false){
   const key=bg+text;
   if(!this.labels.has(key)){
     const map=canvas(768,road?288:144,g=>{
       const h=g.canvas.height;
       g.fillStyle=bg;g.fillRect(0,0,768,h);g.strokeStyle='#f4f7ec';g.lineWidth=5;g.strokeRect(8,8,752,h-16);
       g.fillStyle='#fff';
       if(road)text.split('|').forEach((line,i)=>{
         const [arrow,en,hi,km]=line.split(';');
         const y=i*88+18;g.textAlign='left';g.font='bold 64px Arial';g.fillText(arrow,24,y+62);
         g.font='bold 33px Arial';g.fillText(hi,110,y+35,430);
         g.font='bold 34px Arial';g.fillText(en.toUpperCase(),110,y+72,430);
         g.font='bold 42px Arial';g.textAlign='right';g.fillText(km+' km',737,y+54,185);
       });
       else{g.textAlign='center';g.font='900 76px Arial';g.fillText(text,384,98,720)}
     });
     this.labels.set(key,new T.MeshBasicMaterial({map,side:T.DoubleSide}));
   }
   return this.labels.get(key)!;
 }
 light(night:boolean,wet:boolean){
   this.lamp.color.setHex(night?0xffdf97:0xebe8ce);
   this.road.roughness=wet?.27:1.27;this.road.color.setHex(wet?0x999da7:0xf5f4ed);
   this.road.envMapIntensity=wet?1.5:.24;
   this.facade.forEach((m,i)=>{m.emissiveMap=this.nightMaps[i];m.emissiveIntensity=night?.46:0;m.emissive.setHex(0xffffff);m.needsUpdate=true});
 }
 dispose(){
   for(const geo of [this.box,this.pole,this.round,this.dome,this.roof,this.plane,...this.trees])geo.dispose();
   for(const mat of [this.stone,this.metal,this.plain,this.lamp,this.glass,this.road,this.grass,this.leaves,...this.facade,...this.labels.values(),this.red,this.green]){
     mat.map?.dispose();mat.dispose();
   }
   this.nightMaps.forEach(m=>m.dispose());
 }
}
type Batch={geo:T.BufferGeometry,mat:T.Material,items:[T.Matrix4,T.Color][]};
export class Block{
 readonly group=new T.Group();
 readonly solids:number[][]=[];
 private batches=new Map<string,Batch>();
 private dummy=new T.Object3D();
 constructor(readonly kit:Kit,readonly near:boolean){}
 put(color:number,x:number,y:number,z:number,w:number,h:number,d:number,mat:T.Material=this.kit.plain,geo:T.BufferGeometry=this.kit.box,ry=0,rx=0,rz=0){
   const key=geo.id+'-'+mat.id;
   if(!this.batches.has(key))this.batches.set(key,{geo,mat,items:[]});
   const obj=this.dummy;
   obj.position.set(x,y,z);obj.scale.set(w,h,d);obj.rotation.set(rx,ry,rz,'YXZ');obj.updateMatrix();
   this.batches.get(key)!.items.push([obj.matrix.clone(),new T.Color(color)]);
 }
 panel(label:string,x:number,y:number,z:number,w:number,rot=0,bg='#064b44',road=false){
   this.put(0xffffff,x,y,z,w,w*(road?288:144)/768,1,this.kit.sign(label,bg,road),this.kit.plane,rot);
 }
 tree(x:number,z:number,h:number,type=0){
   this.put(0xffffff,x,0,z,h,h,h,this.kit.leaves,this.kit.trees[this.near?type:3],x+z);
 }
 solid(x:number,z:number,w:number,d:number){this.solids.push([x,z,w/2+1.15,d/2+1.15])}
 finish(){
   for(const {geo,mat,items} of this.batches.values()){
     const m=new T.InstancedMesh(geo,mat,items.length);
     items.forEach(([a,b],i)=>{m.setMatrixAt(i,a);m.setColorAt(i,b)});
     m.castShadow=this.near&&mat!==this.kit.road&&mat!==this.kit.lamp&&geo!==this.kit.plane;
     m.receiveShadow=this.near;m.computeBoundingSphere();this.group.add(m);
   }
   this.batches.clear();
 }
 dispose(){this.group.removeFromParent();this.group.children.forEach(o=>(o as T.InstancedMesh).dispose())}
}
