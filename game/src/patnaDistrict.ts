import * as T from 'three';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import {detail} from './patnaDetail';
import {masonry} from './patnaMaterials';

type Place=(p:T.Vector3,w:number,h:number,d:number,color:number,rot:number,mat:T.Material,geo:T.BufferGeometry)=>void;
function texture(n:number,draw:(c:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=n;
  draw(canvas.getContext('2d')!);
  const m=new T.CanvasTexture(canvas);m.colorSpace=T.SRGBColorSpace;m.anisotropy=4;
  m.wrapS=m.wrapT=T.RepeatWrapping;
  return m;
}
export function district(night:boolean,place:Place){
  let seed=8507;
  const rand=()=> (seed=seed*16807%2147483647)/2147483647;
  const facade=texture(1024,c=>{
    c.fillStyle=night?'#222d43':'#e0d8cc';c.fillRect(0,0,1024,1024);
    for(let y=0;y<1024;y+=64){
      const shade=c.createLinearGradient(0,y,0,y+64);
      shade.addColorStop(0,'#120e0aac');shade.addColorStop(.22,'#221c1612');shade.addColorStop(1,'#fffcec12');
      c.fillStyle=shade;c.fillRect(0,y,1024,64);
      for(let x=0;x<1024;x+=64){
        const lit=night&&rand()<.36;
        c.fillStyle='#181719';c.fillRect(x+8,y+9,48,40);
        const g=c.createLinearGradient(x,y+10,x+6,y+48);
        g.addColorStop(0,lit?(rand()<.72?'#ffd398':'#d5f2ff'):night?'#2d4467':'#7093a9');
        g.addColorStop(1,lit?'#896644':night?'#091125':'#24303b');
        c.fillStyle=g;c.fillRect(x+10,y+11,44,36);
        c.fillStyle=lit?'#fff6dcad':'#ebe5ce59';c.fillRect(x+10,y+11,rand()*17,36);
        c.fillRect(x+10,y+11,44,rand()*22);
        c.fillStyle='#121922cb';c.fillRect(x+31,y+10,2,38);c.fillRect(x+9,y+19,45,2);
        if(lit)c.fillRect(x+13,y+12,38,1);
        c.fillStyle='#00000070';c.fillRect(x+6,y+49,52,5);
        c.fillStyle=night?'#3c4b5d':'#fff5db';c.fillRect(x+5,y+48,54,2);
        if(rand()<.29){
          c.fillStyle=night?'#192335':'#a39887';c.fillRect(x+37,y+43,21,13);
          c.fillStyle='#151c24';c.beginPath();c.arc(x+51,y+49,5,0,7);c.fill();
        }
      }
    }
    for(let i=0;i<42000;i++){c.fillStyle='#22160b17';c.fillRect(rand()*1024,rand()*1024,1,rand()*6)}
  });
  const glass=new T.MeshStandardMaterial({map:facade,roughness:.57,metalness:.13,
    emissiveMap:night?facade:null,emissive:night?0xffffff:0,emissiveIntensity:1.3});
  const trim=masonry();trim.vertexColors=true;
  const pack=(parts:T.BufferGeometry[],geometry:T.BufferGeometry,color:number)=>{
    const a=geometry.attributes.position;
    const rgb=new T.Color(color),colors=new Float32Array(3*a.count);
    for(let i=0;i<a.count;i++)rgb.toArray(colors,i*3);
    geometry.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(geometry);
  };
  const models=[4,7,11,17,26,35].map((floors,index)=>{
    const shell:T.BufferGeometry[]=[],frame:T.BufferGeometry[]=[],fine:T.BufferGeometry[]=[];
    const H=floors*3.4,W=24,D=24;
    function block(parts:T.BufferGeometry[],x:number,y:number,z:number,w:number,h:number,d:number,color:number){
      pack(parts,new T.BoxGeometry(w,h,d).translate(x,y,z),color);
    }
    function wing(x:number,z:number,w:number,d:number,count:number){
      const body=new T.BoxGeometry(w,count*3.4,d).translate(x,count*1.7,z);
      const uv=body.attributes.uv;
      for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)*Math.round((i<8?d:w)/3.2)/16+index*.12,uv.getY(i)*count/16);
      shell.push(body);
      block(frame,x,count*3.4,z,w+.65,.48,d+.65,0xbcb6ac);
      for(const side of [-1,1])block(frame,x+side*w*.5,count*1.7,z,.45,count*3.4,d*.085,0xb9a995);
    }
    wing(0,0,W-4,D-3,floors);
    wing(index%2?4:-4,0,10,D,floors-1);
    wing(0,index%2?-4:4,W,9,Math.max(2,floors-2));
    block(frame,0,H+1.6,0,8,3.2,7,0x807971);
    block(frame,0,H+3.3,0,9,.32,8,0xb3a798);
    for(const x of [-6,6]){
      pack(frame,new T.CylinderGeometry(1.25,1.4,2.6,12).translate(x,H+1.45,4),0x27303a);
      block(frame,x,H+.46,4,3,.5,3,0x827e77);
    }
    block(frame,2,H+5,1,.12,6,.12,0x353334);
    for(let j=1;j<floors;j++){
      const y=j*3.4;
      if(j%3===0)block(frame,0,y,0,20.6,.32,21.6,0xafa89c);
      for(const sign of [-1,1]){
        const x=sign*10.65,z=sign*10.98;
        block(fine,x,y,0,2.5,.22,18,0xddd3bf);
        block(fine,sign*11.83,y+.58,0,.12,.95,18,0x47525b);
        block(fine,sign*11.83,y+1.09,0,.16,.11,18,0xbebbb2);
        block(fine,0,y,z,19,.22,2.5,0xd2c4aa);
        block(fine,0,y+.61,sign*12.1,19,1,.14,0x3e515b);
        block(fine,0,y+1.15,sign*12.1,19,.09,.16,0xddd6cc);
      }
    }
    for(const sign of [-1,1])for(const a of [-9,-3,3,9]){
      block(fine,sign*11.76,H*.5,a,.24,H,.29,0xbeb6ab);
      block(fine,a,H*.5,sign*12.1,.28,H,.22,0xbeb6ab);
    }
    return [mergeGeometries(shell),mergeGeometries(frame),mergeGeometries(fine)];
  });
  // Slabs and railings are a separate distance tier from the stepped skyline.
  const near=masonry();near.vertexColors=true;near.name='Patna balconies';
  function building(p:T.Vector3,w:number,h:number,d:number,color:number,rot=0){
    const model=models[h<17?0:h<30?1:h<48?2:h<72?3:h<100?4:5];
    const base=p.clone();base.y-=h/2;
    const size=model[0].attributes.position.getY(0);
    const scale=h/size;
    place(base,w/24,scale,d/24,color,rot,glass,model[0]);
    place(base,w/24,scale,d/24,0xffffff,rot,trim,model[1]);
    place(base,w/24,scale,d/24,0xffffff,rot,near,model[2]);
  }
  const foliage=texture(512,c=>{
    for(let i=0;i<135;i++){
      const a=rand()*Math.PI*2,r=Math.sqrt(rand())*202,x=256+Math.cos(a)*r,y=256+Math.sin(a)*r;
      c.strokeStyle='#382e1c';c.lineWidth=1.8;c.beginPath();c.moveTo(256,315);c.lineTo(x,y);c.stroke();
      for(let j=0;j<68;j++){
        const l=rand()*26+20-y*.025;
        c.fillStyle='hsl('+(71+rand()*31)+',38%,'+l+'%)';
        c.beginPath();c.ellipse(x+(rand()-.5)*77,y+(rand()-.5)*72,3+rand()*7,1.5+rand()*3,rand()*3,0,7);c.fill();
      }
    }
  });
  const leaf=new T.MeshLambertMaterial({map:foliage,alphaTest:.41,side:T.DoubleSide,vertexColors:true});
  const bark=new T.MeshLambertMaterial({vertexColors:true});
  const trees=[1,.67,1.21].map((width,k)=>{
    const branches:T.BufferGeometry[]=[],canopy:T.BufferGeometry[]=[];
    function stem(a:T.Vector3,b:T.Vector3,r:number){
      const v=b.clone().sub(a);
      const geo=new T.CylinderGeometry(r*.38,r,v.length(),7);
      geo.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),v.normalize()));
      pack(branches,geo.translate(...a.clone().lerp(b,.5).toArray()),0x604634);
    }
    stem(new T.Vector3(),new T.Vector3(.2,7.6,0),.39);
    for(let j=0;j<16;j++){
      const angle=j*2.4,y=5.2+j*.29,r=width*(2.9+rand())*(1-j/19);
      const end=new T.Vector3(Math.cos(angle)*r,y,Math.sin(angle)*r);
      const joint=end.clone().multiplyScalar(.55);joint.y=y-1.65;
      stem(new T.Vector3(.1,y-2.8,0),joint,.155);stem(joint,end,.081);
      const shade=new T.Color().setScalar(.38+j*.054);
      for(let i=0;i<3;i++){
        const plane=new T.PlaneGeometry(4.3*width,3.2+k*.35);
        plane.rotateX(i===2?1.28:rand()*.56-.28);plane.rotateY(angle+i*1.57);
        pack(canopy,plane.translate(...end.toArray()),shade.getHex());
      }
    }
    return [mergeGeometries(branches),mergeGeometries(canopy)];
  });
  function tree(base:T.Vector3,h:number){
    const k=Math.floor(rand()*3),angle=rand()*6.28,scale=h/11;
    place(base,scale,scale,scale,0xffffff,angle,bark,trees[k][0]);
    place(base,scale,scale,scale,[0xcdd9bc,0x92beaf,0xf6e8a5][k],angle,leaf,trees[k][1]);
  }
  return {tree,building};
}
export function range(material:T.Material,normal:number){
  return material.name==='Patna balconies'?[35,90,170,300][detail]:normal*[.65,.84,1,1.24][detail];
}
