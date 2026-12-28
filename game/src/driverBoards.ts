import * as T from 'three';
import type {SpeedwayTrack} from './track';
import {drivers} from './motorpool';

// Race metres after world scaling. A negative station indicates the left verge.
// Each row follows the driver order on the garage vinyls.
const sites:Record<string,number[]>={
  patna:[-393,780,2120,-4590],
  marine:[449,2141,5030,-9030,-11020,12900,-15700,17100],
  '777':[175,-442,-945,1330],
  cairn:[-164,615,-1180,2290],
  redrock:[-90,805,1830,3490],
  coast:[-205,1320,3160,-5940],
  harbour:[-235,965,-3050,4720,5980,-8200,9900,-11420]
};
const entries=['Vela S','Ironclad 8','Meridian GT','Sentinel R'].map(car=>drivers[car]);
let atlas:T.CanvasTexture|undefined;
function artwork(){
  if(atlas)return atlas;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=1024;
  const c=canvas.getContext('2d')!;
  entries.forEach(({name,number,accent},i)=>{
    c.save();c.translate(0,i*256);
    c.fillStyle='#090f1d';c.fillRect(0,0,1024,256);
    c.fillStyle=accent;c.fillRect(0,12,1024,10);c.fillRect(0,234,1024,10);
    c.transform(1,0,-.2,1,26,0);
    c.fillRect(716,22,266,212);
    for(const x of [36,65,94])c.fillRect(x,53,15,150);
    c.textBaseline='middle';c.textAlign='center';
    c.fillStyle='white';c.font='1000 153px Arial Black, Arial';
    c.fillText(name,409,138,545);
    c.fillStyle='#091322';c.font='1000 145px Arial Black, Arial';
    c.fillText('#'+number,846,137,225);
    c.restore();
  });
  atlas=new T.CanvasTexture(canvas);atlas.colorSpace=T.SRGBColorSpace;atlas.anisotropy=8;
  return atlas;
}

export function installBoards(track:SpeedwayTrack){
  const row=sites[track.course.id];
  if(!row)return;
  const positions:number[]=[],uv:number[]=[],indices:number[]=[];
  const posts=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshLambertMaterial({color:0x374253}),row.length*2);
  const temp=new T.Object3D();
  row.forEach((station,i)=>{
    const s=Math.abs(station),side=Math.sign(station);
    const f=track.sampleAt(s);
    const centre=track.trackToWorld(s,side*(track.wallAt(s)+3.35),6.6);
    const axis=f.right.clone().multiplyScalar(.409).addScaledVector(f.tangent,-.9125*side);
    for(const [x,y] of [[-6.5,-1.55],[6.5,-1.55],[6.5,1.55],[-6.5,1.55]]){
      const p=centre.clone().addScaledVector(axis,x).addScaledVector(f.up,y);
      positions.push(p.x,p.y,p.z);
      uv.push(x<0?0:1,1-(i%4+(y<0?.99:.01))/4);
    }
    const a=i*4;indices.push(a,a+1,a+2,a,a+2,a+3);
    for(let j=0;j<2;j++){
      temp.position.copy(centre).addScaledVector(axis,j?4:-4).addScaledVector(f.up,-4.65);
      temp.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),f.up);
      temp.scale.set(.29,6.3,.29);temp.updateMatrix();posts.setMatrixAt(i*2+j,temp.matrix);
    }
  });
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  const coords=new T.Float32BufferAttribute(uv,2);
  geo.setAttribute('uv',coords);geo.setIndex(indices);
  const faces=new T.Mesh(geo,new T.MeshBasicMaterial({map:artwork(),side:T.DoubleSide}));
  faces.name='Driver boards';
  faces.userData.stations=row;
  faces.userData.labels=entries.map(d=>d.name+' #'+d.number);
  track.group.add(posts,faces);
  const previous=track.onMirror;
  track.onMirror=()=>{
    previous?.();
    for(let i=0;i<coords.count;i++)coords.setX(i,1-coords.getX(i));
    coords.needsUpdate=true;
  };
}
