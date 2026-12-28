import * as T from 'three';
import {Network,random,dist,type Point} from './network';
import {createRoadTexture,createGrassTexture} from './textures';
import {treeMaterial,treeModel} from './woodland';

function facade(){
  const c=document.createElement('canvas');c.width=256;c.height=512;
  const g=c.getContext('2d')!,rng=random(712);
  g.fillStyle='#b6bec2';g.fillRect(0,0,256,512);
  for(let y=0;y<512;y+=32)for(let x=0;x<256;x+=32){
    g.fillStyle=['#3a526c','#475f73','#668298','#879aa7','#b0c4cf'][Math.floor(rng()*5)];
    g.fillRect(x+2,y+2,28,24);
    g.fillStyle='#293b4c';g.fillRect(x+2,y+2,28,3);g.fillRect(x+15,y+3,2,23);
    if(rng()<.15){g.fillStyle='#f4d08a';g.fillRect(x+3,y+6,11,19)}
    g.fillStyle='#666e73';g.fillRect(x,y+28,32,2);
  }
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;return map;
}

type Solid={x:number,z:number,w:number,d:number};
type Batch={geo:T.BufferGeometry,mat:T.Material,items:[T.Matrix4,T.Color][]};
export class City{
  readonly scene=new T.Scene();
  readonly sun=new T.DirectionalLight(0xffebce,2.35);
  readonly signals:{x:number,z:number,id:number,vert:boolean,mesh:T.Mesh}[]=[];
  private solids=new Map<number,Solid[]>();
  private tiles=new Map<number,T.Group>();
  private batches=new Map<string,Batch>();
  private textMaps=new Map<string,T.SpriteMaterial>();
  private box=new T.BoxGeometry(1,1,1);
  private cylinder=new T.CylinderGeometry(.5,.5,1,14);
  private peak=new T.ConeGeometry(.5,1,8);
  private foliage=treeModel(2,true);
  private tree=treeMaterial(512);
  private pavement=new T.MeshLambertMaterial({color:0x858989});
  private plain=new T.MeshLambertMaterial();
  private windows=new T.MeshPhongMaterial({map:facade(),shininess:56});
  private asphalt=new T.MeshLambertMaterial({map:createRoadTexture()});
  private grass=new T.MeshLambertMaterial({map:createGrassTexture(),side:T.DoubleSide});
  private on=new T.MeshBasicMaterial({color:0x3aff97});
  private stop=new T.MeshBasicMaterial({color:0xff391b});
  private bulb=new T.SphereGeometry(.23,8,6);
  private dummy=new T.Object3D();
  constructor(readonly map:Network){
    const scene=this.scene;
    scene.background=new T.Color(0x9fcced);scene.fog=new T.FogExp2(0xb6cee1,.00182);
    if(map.police){
      scene.background=new T.Color(0xeea285);
      scene.fog=new T.FogExp2(0xb7898d,.00195);
      this.sun.color.setHex(0xffae73);
      this.sun.intensity=1.9;
    }
    scene.add(new T.HemisphereLight(0xe2eeff,0xffdec3,1.65),this.sun,this.sun.target);
    this.sun.castShadow=true;this.sun.shadow.mapSize.setScalar(2048);
    Object.assign(this.sun.shadow.camera,{left:-86,right:86,top:86,bottom:-86,near:4,far:520});
    this.sun.shadow.camera.updateProjectionMatrix();this.sun.shadow.bias=-.00018;this.sun.shadow.normalBias=.035;
    this.grass.map!.repeat.set(1,1);
    const floor=new T.PlaneGeometry(map.width+600,map.depth+600,1,540);
    floor.rotateX(-Math.PI/2);floor.translate(map.width/2,0,map.depth/2);
    const pos=floor.getAttribute('position'),uv=floor.getAttribute('uv');
    for(let i=0;i<pos.count;i++){
      const z=pos.getZ(i),water=z>map.zs[map.river]+20&&z<map.zs[map.river+1]-20;
      pos.setY(i,water?-15:map.height(z)-.16);
      uv.setXY(i,pos.getX(i)/45,z/45);
    }
    floor.computeVertexNormals();
    const ground=new T.Mesh(floor,this.grass);ground.receiveShadow=true;scene.add(ground);
    const z0=map.zs[map.river],z1=map.zs[map.river+1];
    this.part(0x397997,map.width/2,-5,(z0+z1)/2,map.width+500,1,z1-z0-26);
    this.roads();
    this.blocks();
    for(const [key,batch] of this.batches){
      const m=new T.InstancedMesh(batch.geo,batch.mat,batch.items.length);
      batch.items.forEach(([matrix,color],i)=>{m.setMatrixAt(i,matrix);m.setColorAt(i,color)});
      m.castShadow=batch.mat!==this.asphalt;m.receiveShadow=true;
      this.tiles.get(Number(key.split(':')[0]))!.add(m);
    }
    this.batches.clear();
  }
  private tile(x:number,z:number){
    const id=Math.floor(x/400)+100*Math.floor(z/400);
    if(!this.tiles.has(id)){const g=new T.Group();this.tiles.set(id,g);this.scene.add(g)}
    return id;
  }
  private part(color:number,x:number,y:number,z:number,w:number,h:number,d:number,geo:T.BufferGeometry=this.box,mat:T.Material=this.plain,rx=0,ry=0,rz=0){
    const tile=this.tile(x,z),key=tile+':'+geo.id+':'+mat.id;
    if(!this.batches.has(key))this.batches.set(key,{geo,mat,items:[]});
    const t=this.dummy;t.position.set(x,y,z);t.rotation.set(rx,ry,rz,'YXZ');t.scale.set(w,h,d);t.updateMatrix();
    this.batches.get(key)!.items.push([t.matrix.clone(),new T.Color(color)]);
  }
  private solid(x:number,z:number,w:number,d:number){
    const box={x,z,w:w/2+1.22,d:d/2+1.22};
    for(let i=Math.floor((x-box.w)/64);i<=Math.floor((x+box.w)/64);i++)
      for(let j=Math.floor((z-box.d)/64);j<=Math.floor((z+box.d)/64);j++){
        const k=i+j*200;
        if(!this.solids.has(k))this.solids.set(k,[]);
        this.solids.get(k)!.push(box);
      }
  }
  blocked(p:Point){
    const m=this.map,x=p.x-m.bend(p.z);
    if(x< -5||p.z< -5||x>m.width+5||p.z>m.depth+5)return true;
    if(p.z>m.zs[m.river]+17&&p.z<m.zs[m.river+1]-17&&m.road(p)>-.7)return true;
    return !!this.solids.get(Math.floor(p.x/64)+Math.floor(p.z/64)*200)?.some(b=>Math.abs(b.x-p.x)<b.w&&Math.abs(b.z-p.z)<b.d);
  }
  visible(a:Point,b:Point){
    if(this.blocked(b))return false;
    const n=dist(a,b)/4;
    for(let i=1;i<n;i++)if(this.blocked({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n}))return false;
    return true;
  }
  private label(text:string,x:number,y:number,z:number,w:number){
    if(!this.textMaps.has(text)){
      const c=document.createElement('canvas');c.width=512;c.height=96;
      const g=c.getContext('2d')!;g.fillStyle='#113a42';g.fillRect(0,0,512,96);
      g.strokeStyle='#f4eee6';g.lineWidth=5;g.strokeRect(5,5,502,86);
      g.font='bold 46px Arial';g.textAlign='center';g.fillStyle='#fff';g.fillText(text.toUpperCase(),256,65,470);
      const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;
      this.textMaps.set(text,new T.SpriteMaterial({map}));
    }
    const s=new T.Sprite(this.textMaps.get(text));s.position.set(x,y,z);s.scale.set(w,w*96/512,1);
    this.tiles.get(this.tile(x,z))!.add(s);
  }
  private roads(){
    const m=this.map;
    for(const node of m.nodes){
      const i=node.id%m.xs.length,j=Math.floor(node.id/m.xs.length),x=node.x,z=node.z;
      const y=m.height(z),wx=m.half(i,true),wz=m.half(j,false);
      for(const vert of [true,false]){
        const next=vert?m.id(i,j+1):m.id(i+1,j);
        if(!node.links.includes(next)||(!vert&&i===m.xs.length-1))continue;
        const w=vert?wx:wz,len=dist(node,m.nodes[next]),bridge=vert&&j===m.river;
        const n=Math.ceil(len/(z<2000?11:24)),step=len/n;
        for(let k=0;k<n;k++){
          const t=(k+.5)*step,zp=z+(vert?t:0),xp=x+(vert?0:t)+m.bend(zp),yp=m.height(zp);
          const bend=vert?m.bend(zp+step/2)-m.bend(zp-step/2):0;
          const rise=vert?m.height(zp+step/2)-m.height(zp-step/2):0;
          const len3=Math.hypot(step,bend,rise),yaw=vert?Math.atan2(bend,step):Math.PI/2,pitch=-Math.asin(rise/len3);
          const strip=(offset:number,up:number,width:number,h:number,l:number,c:number,mat:T.Material=this.plain)=>{
            this.part(c,xp+offset*Math.cos(yaw),yp+up,zp-offset*Math.sin(yaw),width,h,l,this.box,mat,pitch,yaw);
          };
          strip(0,vert?-.17:-.19,w*2,.36,len3+1.2,0xffffff,this.asphalt);
          if(t>17&&len-t>17){
            for(const s of [-1,1]){
              strip(.16*s,.035,.102,.016,len3+.05,0xffc048);
              strip((w-.46)*s,.03,.15,.025,len3+.05,0xe8e4db);
              if(w>=11)strip(w*.5*s,.036,.15,.02,4.8,0xf4f2eb);
              if(bridge){
                strip(w*s,.55,.38,1.15,len3+.2,0x8999a0);
                strip(w*s,1.21,.29,.22,len3+.2,0xeee9e3);
                if(k%3===1)strip(w*s,-2.7,1.2,6.6,1.4,0x575e67);
                if(k===4||k===n-5){
                  strip(w*s,12,1.65,26,2,0xce4834);
                  strip(0,21,2*w+2,1.35,2,0xa13f37);
                  strip(0,24,2*w+2,1,2,0xa13f37);
                }
              }else if(j>=m.tunnel&&j<m.river){
                strip((w+1.65)*s,.035,3.25,.19,len3+.12,0xa2a19d);
              }
            }
            if(k%4===2){
              const pole=w+.56;
              strip(pole,4,.16,8,.16,0x38454d);strip(pole-1.2,8,2.6,.14,.17,0x3a4650);
              strip(pole-2.3,7.91,1.15,.12,.43,0xffebaf);
            }
          }
        }
        if(!vert&&j===m.tunnel&&(i===4||i===5)){
          const l=len-76,cx=x+len/2;
          for(const side of [-1,1]){
            this.part(0x636870,cx,y+3,z+side*(w+1),l,8,2);
            this.solid(cx,z+side*(w+1),l,2);
            for(let q=0;q<l;q+=14)this.part(0xffbb44,cx-l/2+q,y+3.7,z+side*(w-.08),5,.45,.18);
          }
          this.part(0x565d61,cx,y+8,z,l,2,w*2+4);
          this.part(0x557750,cx,y+9,z,l,2,w*2+4);
          for(let q=0;q<l;q+=18)this.part(0xffe8b8,cx-l/2+q,y+6.85,z,4,.16,.6);
        }
      }
      if(j>=m.tunnel&&j<=m.river&&node.links.length===4){
        for(const s of [-1,1]){
          for(let a=-wx+1;a<wx;a+=1.4)this.part(0xe3dfd0,x+a,m.height(z+s*(wz+3))+.07,z+s*(wz+3),.65,.03,2.7);
          const px=x+s*(wx+.6),pz=z+s*(wz+.6);
          this.part(0x28343c,px,y+2.8,pz,.18,5.6,.18);
          this.part(0x18222c,px,y+5,pz,.68,1.64,.64);
          const mesh=new T.Mesh(this.bulb,this.stop);
          mesh.position.set(px,y+5,pz+.34);this.tiles.get(this.tile(px,pz))!.add(mesh);
          this.signals.push({x:px,z:pz,id:node.id,vert:true,mesh});
        }
      }
    }
    for(const [a,b] of m.express){
      const A=m.nodes[a],B=m.nodes[b],x=(A.x+B.x)/2,z=(A.z+B.z)/2;
      const len=dist(A,B),angle=Math.atan2(B.x-A.x,B.z-A.z);
      this.part(0xe9edf8,x,-.153,z,20,.36,len,this.box,this.asphalt,0,angle);
      for(const side of [-1,1]){
        this.part(0xffbb47,x+.14*side*Math.cos(angle),.06,z-.14*side*Math.sin(angle),.11,.02,len-42,this.box,this.plain,0,angle);
        for(let d=25;d<len-25;d+=15){
          this.part(0xffffff,A.x+d*Math.sin(angle)+side*5*Math.cos(angle),.065,A.z+d*Math.cos(angle)-side*5*Math.sin(angle),.14,.025,5,this.box,this.plain,0,angle);
        }
      }
    }
    for(const p of m.places){
      const v=m.point(p.id),y=m.height(v.z);
      this.label(p.name,v.x,y+8.3,v.z,14);
      this.part(0x344451,v.x,y+7,v.z,36,.45,.54);
      for(const s of [-1,1])this.part(0x344451,v.x+s*17.5,y+3.5,v.z,.44,7,.54);
    }
  }
  private blocks(){
    const m=this.map,r=random(m.police?341:951);
    for(let j=0;j<m.zs.length-1;j++)for(let i=0;i<m.xs.length-1;i++){
      if(j===m.river)continue;
      const x=m.xs[i],z=m.zs[j],w=m.xs[i+1]-x,d=m.zs[j+1]-z;
      const boulevard=m.express.some(([a,b])=>Math.min(m.nodes[a].x,m.nodes[b].x)===x&&Math.min(m.nodes[a].z,m.nodes[b].z)===z);
      const rural=j<m.tunnel||(!m.police&&j>m.river&&i>=6);
      const industry=!rural&&(i<3||j>m.river);
      const housing=!m.police&&i>=9&&!rural&&!industry;
      const high=!rural&&!industry&&!housing;
      if(high||industry||housing){
        const platform=new T.PlaneGeometry(w-40,d-40,1,32).rotateX(-Math.PI/2);
        const attr=platform.getAttribute('position');
        for(let k=0;k<attr.count;k++)attr.setY(k,m.height(z+d/2+attr.getZ(k))-.08);
        platform.computeVertexNormals();
        const lot=new T.Mesh(platform,this.pavement);lot.position.set(x+w/2,0,z+d/2);lot.receiveShadow=true;
        this.tiles.get(this.tile(x,z))!.add(lot);
      }
      const nx=Math.max(2,Math.floor((w-48)/(housing?37:66))),nz=Math.max(2,Math.floor((d-48)/(housing?42:68)));
      if(!rural)for(let a=0;a<nx;a++)for(let b=0;b<nz;b++){
        const dx=(w-48)/nx,dz=(d-48)/nz;
        const px=x+24+dx*(a+.5),pz=z+24+dz*(b+.5),y=m.height(pz);
        const sx=dx*(.48+r()*.39),sz=dz*(.55+r()*.33);
        if(boulevard&&m.road({x:px,z:pz})<Math.hypot(sx,sz)*.51)continue;
        if(((i===4&&j===6)||(i===10&&j===7)||(i===2&&j===5))&&a===0&&b===0){
          this.part(0xff5625,px,y+6,pz,37,.65,27);
          this.part(0xe4e7e7,px,y+5.5,pz,37,.42,27);
          for(const s of [-10,0,10]){this.part(0xeeeeee,px+s,y+2.7,pz,.6,5.5,.65);this.part(0xff4835,px+s,y+1,pz,1.1,2,2);this.solid(px+s,pz,1.1,2)}
          this.label('NN Fuel',px,y+7.5,pz+12,10);continue;
        }
        if(m.police&&i===7&&j===6&&a===nx-1&&b===0){
          for(let k=1;k<=5;k++){
            this.part(0x878986,px,y+k*4,pz,56,.56,55);
            this.part(0xe8af44,px,y+k*4+.44,pz+27,56,.35,.5);
          }
          for(const sx of [-24,0,24])for(const sz of [-24,0,24]){
            this.part(0x6d727b,px+sx,y+10,pz+sz,1.5,20,1.5);this.solid(px+sx,pz+sz,1.5,1.5);
          }
          this.label('P / Exchange',px,y+9,pz+28,14);continue;
        }
        if(r()<.16)continue;
        const h=high?16+Math.pow(r(),2)*(i>=5&&i<9?144:72):industry?10+r()*16:5+r()*5;
        const color=high?[0x8eacbf,0xb6aeac,0x95a6bd,0xdee3db,0xa5bbc4][Math.floor(r()*5)]:industry?0x8e9796:0xe4c6a3;
        this.part(color,px,y+h/2-3,pz,sx,h+6,sz,this.box,industry?this.plain:this.windows);
        this.solid(px,pz,sx,sz);
        this.part(housing?0xa35843:0x65727e,px,y+h,pz,sx+1,.81,sz+1);
        this.part(0x6d7b80,px,y+h+1,pz,sx*.44,2.4,sz*.53);
        for(const side of [-1,1]){
          this.part(0x314151,px,y+2.2,pz+side*(sz/2+.1),sx*.56,4.6,.3);
          this.part(0xb3bbbf,px+side*(sx/2+.1),y+3,pz,.42,6,sz*.57);
          if(high){
            this.part(0x334552,px+side*sx*.46,y+h/2,pz,1.3,h,sz+.86);
            this.part(0x334552,px,y+h/2,pz+side*sz*.46,sx+.8,h,1.32);
          }
        }
        if(high){
          const accent=m.police?0xff8c43:0x43c8e9;
          this.part(accent,px,y+5.3,pz,sx+.4,.32,sz+.42);
          for(let t=-2;t<=2;t++){
            this.part(0x81acbf,px+sx*t*.13,y+2.4,pz,sx*.12,3.7,sz+.6);
            this.part(0x405565,px,y+2.4,pz+sz*t*.13,sx+.62,3.7,sz*.12);
          }
          if(r()<.22)this.label(['METRO','NORTHBANK','EXCHANGE','CENTRAL','TERMINAL'][Math.floor(r()*5)],px,y+7,pz+sz*.51,13);
        }
        if(housing){
          this.part(0xab5e42,px,y+h+1,pz,sx*1.34,4,sz*1.34,this.peak);
        }
        if(high&&h>70){
          this.part(0x5a6369,px,y+h+6,pz,.4,13,.4);
          this.part(0xff4937,px,y+h+12.6,pz,.6,.7,.6);
        }
        if(industry&&r()<.36){
          this.part(0xc8c5be,px,y+h+6,pz,7,14,7,this.cylinder);
          this.part(0xc85938,px,y+h+11,pz,7.2,2,7.2,this.cylinder);
        }
      }
      for(let k=0;k<(rural?220:24);k++){
        const pz=z+25+r()*(d-50),px=x+m.bend(pz)+22+r()*(w-44),scale=6+r()*10;
        if(boulevard&&m.road({x:px,z:pz})<5)continue;
        if(!rural&&(this.blocked({x:px,z:pz})||(i===4&&j===6)||(i===10&&j===7)||(i===2&&j===5)||(i===7&&j===6)))continue;
        if(rural&&j>m.river&&k>55)break;
        this.part(0xffffff,px,m.height(pz),pz,scale,scale,scale,this.foliage,this.tree);
        this.solid(px,pz,.38,.38);
      }
      if(rural&&j===1&&i===3){
        const vx=x+41,vz=z+28,vy=m.height(vz);
        this.part(0x9d8260,vx,vy+.12,vz,42,.6,12);
        this.label('Summit outlook',vx,vy+3,vz,8);
        for(let post=-20;post<=20;post+=4)this.part(0x50382a,vx+post,vy+1,vz+6,.18,2,.18);
        this.part(0x794534,vx,vy+1.8,vz+6,41,.13,.15);
      }
      if(rural&&j>m.river){
        for(let t=0;t<16;t++){
          const xx=x+40+(w-80)*t/16;
          this.part(t%2?0x9b9944:0xb9a055,xx,.04,z+d*.5,(w-80)/17,.3,d-125);
        }
        const bx=x+70,bz=z+46;
        this.part(0xad4d31,bx,5,bz,33,10,19);
        this.part(0x5d5950,bx,10,bz,35,1,21);this.solid(bx,bz,33,19);
        this.part(0xaaaaa0,bx+25,10,bz,12,20,12,this.cylinder);this.solid(bx+25,bz,12,12);
      }
      if(rural&&j<m.tunnel){
        const pz=z+d*.5,px=x+w*.5+m.bend(pz);
        this.part(0x607960,px,m.height(pz)-22,pz,w*.72,110+r()*170,d*.63,this.peak);
        this.solid(px,pz,w*.26,d*.25);
      }
      if(j===0||i===0||i===m.xs.length-2||j===m.zs.length-2){
        for(let k=0;k<6;k++){
          const px=i===0?-245:i===m.xs.length-2?m.width+245:x+w*r(),pz=j===0?-260:j===m.zs.length-2?m.depth+260:z+r()*d;
          this.part(0x688093,px,m.height(pz),pz,420,180+r()*290,410,this.peak);
        }
      }
    }
  }
  update(p:Point,time:number){
    for(const [id,g] of this.tiles){
      const j=Math.floor((id+1)/100),i=id-100*j;
      g.visible=Math.abs(i*400+200-p.x)<1180&&Math.abs(j*400+200-p.z)<1180;
    }
    for(const s of this.signals)if(dist(s,p)<250)s.mesh.material=(Math.floor(time/8)+s.id)%2===+s.vert?this.stop:this.on;
    const y=this.map.height(p.z);
    this.sun.position.set(p.x-90,y+152,p.z+60);this.sun.target.position.set(p.x,y,p.z);
  }
  dispose(){
    const materials=new Set<T.Material>();
    this.scene.traverse(o=>{
      if(o instanceof T.Mesh){o.geometry.dispose();materials.add(o.material);if(o instanceof T.InstancedMesh)o.dispose()}
    });
    for(const m of [...materials,...this.textMaps.values()]){
      if('map' in m&&m.map instanceof T.Texture)m.map.dispose();
      m.dispose();
    }
    this.sun.shadow.dispose();
  }
}
