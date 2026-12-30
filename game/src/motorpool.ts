import * as T from 'three';
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js';
import catalog from '../coachwork/coachwork.glb?url';
import {roadRunningGear} from './carMesh';
import {mergeGeometries} from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export const fleet=[
 {name:'Vela S',type:'Mid-engine wedge',color:0xff5318,axle:1.38,top:310,drive:1.09,turn:1.06,brake:1.08},
 {name:'Ironclad 8',type:'Long-hood muscle',color:0x436cca,axle:1.51,top:288,drive:1.16,turn:.85,brake:.92},
 {name:'Vektor M5',type:'Performance sedan',color:0x1967c8,axle:1.49,top:305,drive:1.17,turn:1.01,brake:1.12},
 {name:'Meridian GT',type:'Touring fastback',color:0x12ae99,axle:1.4,top:298,drive:1,turn:1,brake:1},
 {name:'Sentinel R',type:'Sport sedan',color:0xe9ebed,axle:1.48,top:271,drive:.98,turn:.93,brake:1.03},
 {name:'Stallion GT',type:'V8 fastback',color:0xc52127,axle:1.365,top:282,drive:1.14,turn:.96,brake:1.04},
 {name:'Regent V12',type:'Luxury saloon',color:0x172336,axle:1.66,top:250,drive:.95,turn:.79,brake:1.02},
 {name:'Apex RS',type:'Track special',color:0xe8ebe8,axle:1.235,top:296,drive:1.13,turn:1.26,brake:1.18}
];

// Separate from selectable car IDs. The procedural patrol body uses template 5.
export const patrolId=-2;
const coachwork = new Map([
 [2,{name:'Vektor',accent:0x222634,rim:3,length:5.02}],
 [5,{name:'Stallion',accent:0x191c20,rim:1,length:4.814}],
 [6,{name:'Regent',accent:0xc5bec1,rim:5,length:5.69}],
 [7,{name:'Apex',accent:0xdf161d,rim:0,length:4.596}]
]);
let catalogue:T.Group;
export async function loadCoachwork(){
  if(catalogue)return;
  catalogue=(await new GLTFLoader().loadAsync(catalog)).scene;
}


type P=[number,number,number];
type Mat=T.Material;
const {lerp,clamp,smoothstep}=T.MathUtils;
const pi=Math.PI;
const seq=(n:number)=>Array.from({length:n+1},(_,i)=>i/n);
const bell=(t:number)=>Math.exp(-t*t);


// Lengthwise control points for the scuttle, roof rails, haunches and tail.
// Keep the cabin independent of the lower shell so each has its own rake.
const shapes=[
 {ends:[-2.31,2.21],base:[-1.23,1.45],rail:[-.36,.43],roof:1.175,half:.635,r:.353,
  width:[.88,1.014,1.023,.958,.934,.99,1.066,1.055,.97],deck:[.594,.668,.74,.778,.815,.86,.901,.884,.825]},
 {ends:[-2.48,2.4],base:[-.87,1.83],rail:[-.23,.73],roof:1.349,half:.706,r:.369,
  width:[.92,1.005,1.022,.983,.969,.983,1.04,1.034,.949],deck:[.799,.857,.877,.899,.911,.937,.965,.954,.919]},
 {ends:[-1.985,1.897],base:[-1.04,1.837],rail:[-.421,1.24],roof:1.459,half:.704,r:.33,
  width:[.79,.916,.928,.887,.886,.896,.949,.926,.815],deck:[.71,.768,.824,.85,.881,.908,.947,.963,.94]},
 {ends:[-2.36,2.276],base:[-.953,1.912],rail:[-.165,.545],roof:1.265,half:.66,r:.355,
  width:[.746,.959,1.006,.934,.916,.953,1.048,1.014,.878],deck:[.627,.706,.779,.818,.841,.867,.902,.882,.82]},
 {ends:[-2.419,2.395],base:[-1.126,1.732],rail:[-.493,.917],roof:1.409,half:.718,r:.357,
  width:[.841,.963,.981,.946,.944,.957,1,.98,.89],deck:[.759,.816,.842,.867,.885,.914,.961,.967,.911]}
];
function loft(a:number[],t:number){
  const q=clamp(t,0,1)*(a.length-1),i=Math.min(a.length-2,Math.floor(q)),u=q-i;
  const b=a[i],c=a[i+1],d=(c-(a[i-1]??b))*.5,e=((a[i+2]??c)-b)*.5;
  return b+u*(d+u*(3*(c-b)-2*d-e+u*(2*(b-c)+d+e)));
}

// An indexed patch shares normals across adjacent sections. Split the mesh
// only at sheet-metal folds, lighting recesses or changes of finish.
class Panels{
  bins=new Map<Mat,T.BufferGeometry[]>();
  add(m:Mat,g:T.BufferGeometry){
    if(!this.bins.has(m))this.bins.set(m,[]);
    this.bins.get(m)!.push(g);
  }
  patch(m:Mat,cols:number|number[],rows:number|number[],fn:(u:number,v:number)=>P){
    const x=typeof cols==='number'?seq(cols):cols,y=typeof rows==='number'?seq(rows):rows;
    const p:number[]=[],uv:number[]=[],indices:number[]=[];
    for(const [j,v] of y.entries())for(const [i,u] of x.entries()){
      const k=p.length/3,l=k-x.length;
      p.push(...fn(u,v));uv.push(u,v);
      if(i&&j)indices.push(l-1,l,k,l-1,k,k-1);
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();this.add(m,g);return g;
  }
  tube(m:Mat,pts:P[],r:number,steps=12,radial=5){
    const curve=new T.CatmullRomCurve3(pts.map(p=>new T.Vector3(...p)));
    this.add(m,new T.TubeGeometry(curve,steps,r,radial,false));
  }
  ball(m:Mat,p:P,w:number,h:number,d:number){
    this.add(m,new T.SphereGeometry(1,14,8).scale(w,h,d).translate(...p));
  }
  build(){
    const group=new T.Group();
    for(const [mat,geos] of this.bins){
      const mesh=new T.Mesh(mergeGeometries(geos),mat);
      mesh.castShadow=true;mesh.receiveShadow=true;mesh.name=mat.name;group.add(mesh);
    }
    return group;
  }
}

function lettering(w:number,h:number,draw:(g:CanvasRenderingContext2D)=>void){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  draw(canvas.getContext('2d')!);
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
  return new T.MeshBasicMaterial({map,side:T.DoubleSide,alphaTest:.4});
}
// Fixed by vehicle name so reordering the garage never changes a driver.
// Keep numbers as strings to preserve leading zeroes.
export const drivers:Record<string,{name:string,number:string,accent:string}>={
  'Vela S':      {name:'KASHI',   number:'07',accent:'#ff833e'},
  'Ironclad 8':  {name:'KASHIF',  number:'21',accent:'#82e3ff'},
  'Meridian GT': {name:'NAVEEN',  number:'36',accent:'#51ffcd'},
  'Sentinel R':  {name:'ABHISHEK',number:'88',accent:'#ffce45'}
};

// Longitudinal bounds clear the intakes, seams and recessed door handles.
const doorBounds:Record<string,[number,number]>={
  'Vela S':[-.79,.39], 'Ironclad 8':[-.84,.57],
  'Meridian GT':[-.52,.52], 'Sentinel R':[-.89,-.15]
};
const films=new Map<string,T.MeshStandardMaterial>();
function driverVinyl(car:string){
  const existing=films.get(car);
  if(existing)return existing;
  const driver=drivers[car];
  if(!driver||!doorBounds[car])return;
  const {name,number,accent}=driver;
  const art=lettering(1280,480,g=>{
    g.translate(52,0);g.transform(1,0,-.16,1,38,0);
    g.fillStyle='#fff';g.fillRect(0,12,1170,456);
    g.fillStyle='#091326';g.fillRect(10,22,1150,436);
    g.fillStyle=accent;g.fillRect(22,34,492,412);
    g.fillRect(546,299,578,10);
    g.textAlign='center';
    g.font='1000 421px "Arial Black",Arial';
    g.fillStyle='#071022';g.fillText(number,269,390,466);
    g.fillStyle='white';g.font='1000 162px "Arial Black",Arial';
    g.fillText(name,835,258,582);
    g.font='900 51px Arial';g.fillStyle=accent;
    g.fillText('NEURAL NITRO RACING',835,385,576);
  });
  const vinyl=new T.MeshStandardMaterial({name:'Driver vinyl',map:art.map,roughness:.38,
    side:T.DoubleSide,alphaTest:.5,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2});
  films.set(car,vinyl);return vinyl;
}

function decal(index:number){
  return lettering(1024,280,g=>{
    const police=index===5;
    if(police){
      g.fillStyle='#eff4f4';g.fillRect(0,0,1024,280);
      g.fillStyle='#092544';g.fillRect(0,15,1024,17);g.fillRect(0,246,1024,13);
      g.fillStyle='#ca922f';g.fillRect(0,34,1024,7);g.fillRect(0,234,1024,7);
      g.beginPath();g.moveTo(45,76);g.lineTo(125,56);g.lineTo(205,76);g.quadraticCurveTo(203,191,125,223);g.quadraticCurveTo(45,191,45,76);g.fill();
      g.fillStyle='#122c48';g.font='bold 98px Arial';g.fillText('\u2605',81,170);
      g.font='italic 1000 161px Arial Black, Arial';g.fillText('POLICE',224,178,766);
      g.font='bold 34px Arial';g.fillText('P O R T   M E R I D I A N    /    0 7',278,220);
    }else{
      g.fillStyle=index===4?'#0a1728':'#fcf8e8';
      g.font='italic 1000 107px Arial Black, Arial';g.fillText(['VELA   /   S','IRONCLAD  8','KITE   RX','MERIDIAN GT','SENTINEL R'][index],26,188,962);
      g.fillRect(25,218,970,9);
    }
  });
}
function tag(index:number){
  return lettering(512,128,g=>{
    g.fillStyle='#111820';g.fillRect(0,0,512,128);g.strokeStyle='#cdd3d8';g.lineWidth=6;g.strokeRect(5,5,502,118);
    g.fillStyle='#ff6736';g.fillRect(13,15,53,98);g.fillStyle='#fff';g.font='bold italic 31px Arial';g.fillText('NN',15,76);
    g.font='900 87px Arial';g.fillText(index===5?'PM  007':['VS  310','IC  288','RX  236','GT  298','SR  271'][index],90,95,393);
  });
}

const cache=new Map<number,T.Group>();
function body(index:number){
  const police=index===patrolId,id=police?4:index,car=fleet[id],shape=shapes[id]??shapes[4];
  const model=coachwork.get(index);
  if(police)index=5;
  const {ends:[front,rear],base,rail,roof,half,r}=shape;
  const axle=car.axle,envMap=roadRunningGear().sky;
  const metallic=(name:string,color:number,metalness:number,roughness:number,coat=0)=>
    new T.MeshPhysicalMaterial({name,color,metalness,roughness,clearcoat:coat,clearcoatRoughness:.135,envMap,envMapIntensity:1.55,side:T.DoubleSide});
  const paint=metallic('Enamel',police?0x101e32:car.color,.42,.264,.91);
  const dark=metallic('Satin carbon',0x151a21,.22,.39,.19);
  const silver=metallic('Brushed aluminium',0xb9c5cb,.72,.23,.42);
  const trim=new T.MeshLambertMaterial({name:'Recesses',color:0x090b11,side:T.DoubleSide});
  const accent=metallic('Coach stripe',model?.accent??[0x1d2128,0xe7ecf3,0x152235,0xc0a370,0x203149][id],.45,.32);
  const glass=metallic('Solar glass',0x101e2e,.54,.135,1);
  glass.transparent=true;glass.opacity=.89;glass.envMapIntensity=1.75;glass.depthWrite=false;glass.forceSinglePass=true;
  const lamp=(name:string,color:number)=>new T.MeshBasicMaterial({name,color,side:T.DoubleSide});
  const white=lamp('Day lights',0xe2f8ff),red=lamp('Brake lenses',0xd70b16),amber=lamp('Markers',0xff881a);
  const ledBlue=lamp('Blue bar',0x0044ee),ledRed=lamp('Red bar',0xdd1c18);
  // Separate only the trim batches that players can change independently.
  function part(name:string,base:T.MeshPhysicalMaterial){
    const mat=base.clone();mat.name=name;return mat;
  }
  const skirt=part('Skirts',dark),bands=part('Bands',accent);
  const wing=part('Wing',id===0||id===2?dark:paint);
  if(model){
    const shell=catalogue.getObjectByName(model.name)!.clone();
    const root=new T.Group();
    root.add(shell);
    const wingStripe=part('Wing stripe',accent);
    const finishes:Record<string,Mat>={
      Vinyl:driverVinyl('Vela S')!,
      Caliper:metallic('Calipers',index===7?0xffb720:0xae1422,.31,.26,.65),
      WingStripe:wingStripe,
      Enamel:paint,Black:trim,Chrome:silver,Glass:glass,Carbon:dark,Accent:accent,
      FrontLip:part('Front lip',dark),RearLip:part('Rear lip',dark),Skirts:skirt,
      LED:white,Brake:red,Orange:amber,Bands:bands,Wing:part('Wing',dark),
      Lens:metallic('Tail lens',0x720815,.24,.175,1),
      Interior:metallic('Interior',0x1b1d25,.04,.78)
    };
    glass.opacity=.95;
    glass.depthWrite=true;
    shell.traverse(o=>{
      if(!(o instanceof T.Mesh))return;
      const key=o.name.slice(model.name.length+1);
      o.material=finishes[key];o.name=o.material.name;
      if(key==='Vinyl'){
        // Mirror the U direction on the driver's side so lettering reads on both doors.
        const pos=o.geometry.getAttribute('position');
        const uv=new T.BufferAttribute(new Float32Array(pos.count*2),2);
        for(let i=0;i<pos.count;i++){
          uv.setXY(i,.5+Math.sign(pos.getX(i))*(pos.getZ(i)+.292)/.65,(pos.getY(i)-.36)/.245);
        }
        o.geometry.setAttribute('uv',uv);
      }
      o.castShadow=o.receiveShadow=true;
    });
    const detail=new Panels();
    const plate=lettering(512,128,g=>{
      g.fillStyle='#0e121a';g.fillRect(0,0,512,128);
      g.fillStyle='#ff5528';g.fillRect(8,8,18,112);
      g.fillStyle='white';g.textAlign='center';g.font='900 63px Arial';
      g.fillText(car.name.toUpperCase(),266,88,444);
    });
    detail.patch(plate,8,1,(u,v)=>[(u-.5)*.495,.382+v*.122,model.length/2+.049-.021*(u-.5)**2]);
    root.add(detail.build());
    return root;
  }
  const p=new Panels(),length=rear-front;
  const width=(z:number)=>loft(shape.width,(z-front)/length);
  const deck=(z:number)=>loft(shape.deck,(z-front)/length);
  const arch=r+.046;
  const flare=(z:number)=>bell((Math.abs(z)-axle)/.46);
  const crown=(z:number)=>deck(z)+.027+.052*flare(z);
  const edge=(z:number)=>Math.abs(Math.abs(z)-axle);
  const bottom=(z:number)=>edge(z)<arch?r+Math.sqrt(Math.max(0,arch**2-edge(z)**2)):.127;
  const sideX=(z:number,t:number)=>width(z)*loft([.962,.998,1,.987,.977,.97,.956,.957,.935],t)
     +(.024+.021*flare(z))*bell((t-.22)/.09)-.026*bell((t-.78)/.13)*(1-flare(z));
  const side=(s:number,z:number,t:number,lift=0):P=>[s*(sideX(z,t)+lift),lerp(crown(z),bottom(z),t),z];
  const cap=(u:number,z:number,d=0):P=>{
    const x=Math.abs(u),h=deck(z)+.043*(1-x*x)+.049*flare(z)*x*x+.019*bell((x-.77)/.095)*smoothstep(-z,.66,1.27);
    return [u*sideX(z,0),lerp(h,crown(z),smoothstep(x,.81,1))+d,z];
  };
  // Hood and rear deck. The center of the greenhouse is an open aperture.
  for(const [a,b] of [[front,base[0]+.25],[base[1]-.25,rear]]){
    p.patch(paint,26,17,(u,v)=>cap(u*2-1,lerp(a,b,v)));
  }
  const swage=[0,.045,.11,.18,.22,.28,.4,.59,.74,.82,.92,1];
  const badge=decal(index);
  const vinyl=police?undefined:driverVinyl(id===2?fleet[0].name:car.name);
  for(const s of [-1,1]){
    const ranges=[[front,-axle-arch],[-axle+arch,axle-arch],[axle+arch,rear]];
    const lip=(z:number,t:number):P=>[side(s,z,t)[0],lerp(crown(z),.127,t),z];
    for(const [a,b] of ranges){
      const panel=p.patch(paint,Math.max(7,Math.ceil((b-a)*10)),swage,(u,t)=>lip(lerp(a,b,u),t));
      if(vinyl&&a<0&&b>0){
        // Reuse the exact painted triangles. Reverse U on the opposite door.
        const film=panel.clone(),{position,uv}=film.attributes;
        const [start,end]=doorBounds[car.name];
        for(let i=0;i<uv.count;i++){
          const u=(position.getZ(i)-start)/(end-start);
          uv.setXY(i,s>0?1-u:u,(.635-uv.getY(i))/(id===4?.34:id===2?.26:.49));
        }
        p.add(vinyl,film);
      }
      p.patch(skirt,10,3,(u,v)=>{const z=lerp(a,b,u);return [s*(sideX(z,1)+.031*Math.sin(v*pi)),.134-.052*v,z]});
    }
    for(const z0 of [-axle,axle]){
      // Circular well with a rolled lip, liner, and vertical returns at the sill.
      const zAt=(u:number)=>z0-arch*Math.cos(u*pi);
      p.patch(paint,26,swage,(u,t)=>{
        const z=zAt(u),y=lerp(crown(z),r+arch*Math.sin(pi*u),t);
        const v=clamp((crown(z)-y)/(crown(z)-.127),0,1);
        return [s*(sideX(z,v)+.027*smoothstep(t,.74,1)),y,z];
      });
      const archPoint=(u:number,v:number):P=>{
        const z=zAt(u),y=r+arch*Math.sin(pi*u),t=(crown(z)-y)/(crown(z)-.127);
        return [s*(sideX(z,t)+.027-.4*v),y,z];
      };
      p.patch(trim,26,1,archPoint);
      p.tube(id===2?dark:paint,seq(24).map(u=>archPoint(u,0)),id===2?.025:.018,30,6);
      for(const sign of [-1,1]){
        const z=z0+sign*arch;
        p.patch(trim,1,2,(u,v)=>[s*(sideX(z,1)-.36*u),lerp(.115,r,v),z]);
      }
    }
    p.patch(paint,28,5,(u,v)=>{
      const z=lerp(base[0],base[1],u);return cap(s*lerp(.72,1,v),z);
    });
    const a=-axle+arch+.045,b=axle-arch-.05;
    const stripe=(u:number,v:number)=>{
      const z=lerp(a,b,u),t=.855-.078*u+v*.095;return side(s,z,t,.006);
    };
    p.patch(police?silver:accent,30,2,stripe);
    p.patch(skirt,28,2,(u,v)=>side(s,lerp(a,b,u),.948+.05*v,.015));
    p.patch(badge,30,8,(u,v)=>{
      const z=lerp(a+.06,b-.06,s>0?1-u:u);
      return side(s,z,police?lerp(.869,.123,v):lerp(.807,.593,v),.012);
    });
    const doors=id===4||id===2?[a+.025,.16,b-.03]:[a+.055,b-.08];
    for(const z of doors){
      p.tube(trim,seq(9).map(t=>side(s,z-.062*Math.sin(t*pi)+.02*t,t,.008)),.005,20,4);
    }
    for(const z of doors.slice(1)){
      const h=side(s,z-.17,.337,.014);p.ball(dark,h,.018,.023,.098);
      p.ball(silver,[h[0]+s*.011,h[1]+.006,h[2]],.016,.011,.076);
    }
    if(id===0||id===3){
      const start=id===0?.42:a+.008,end=id===0?b-.016:a+.31;
      p.patch(trim,7,8,(u,v)=>side(s,lerp(start+.18*v,end,u),.29+v*(.44-.18*u),.014));
      for(let k=0;k<3;k++)p.patch(dark,5,2,(u,v)=>side(s,lerp(start+.064*k,end,u),.33+k*.067+v*.026,.022));
    }
    p.tube(trim,seq(14).map(t=>cap(s*(.5+.136*t),lerp(front+.135,base[0]-.04,t),.004)),.005);
  }
  p.patch(trim,1,1,(u,v)=>[lerp(-.76,.76,u),.112,lerp(front,rear,v)]);
  // Convex, raked glass cut to the roof and beltline, with a dark interior,
  // recessed seals, separate quarter lights and black B pillars.
  const glassSide=(s:number,u:number,v:number,off=0):P=>{
    const z=lerp(lerp(base[0],rail[0],v),lerp(base[1],rail[1],v),u);
    const x=lerp(.84*width(z),half,v)+.045*Math.sin(pi*v)-.028*(2*u-1)**2;
    const y=lerp(deck(z)+.025,roof-.027,v)+.033*Math.sin(pi*u)*v;
    return [s*(x+off),y,z];
  };
  for(const s of [-1,1]){
    p.patch(trim,14,5,(u,v)=>glassSide(s,u,v,-.049));
    p.patch(glass,22,8,(u,v)=>glassSide(s,u,v));
    for(const [a,b,mat] of [[0,.034,paint],[.034,.052,trim],[.9,.917,trim],[.917,1,paint]] as const)
      p.patch(mat,3,8,(u,v)=>glassSide(s,lerp(a,b,u),v,.006));
    const pillar=id===0?.73:id===3?.68:.54;
    p.patch(trim,3,6,(u,v)=>glassSide(s,pillar+.039*(u-.5)-.053*v,v,.008));
    for(const v of [0,1]){
      const arc=seq(16).map(u=>glassSide(s,u,v,.004));
      p.tube(v===1?paint:dark,arc,v===1?.041:.022,22,7);
      if(!v&&id>=3)p.tube(silver,arc.map(([x,y,z])=>[x+s*.019,y+.009,z]),.008,18);
    }
    const mount=glassSide(s,.096,.12);
    const mx=s*(width(mount[2])+.109),my=mount[1]+.058,mz=mount[2]+.036;
    p.tube(dark,[mount,[mx-s*.097,my-.053,mz],[mx,my,mz]],.026,6,7);
    p.ball(dark,[mx,my,mz],.127,.064,.079);
    p.ball(police?dark:paint,[mx,my+.023,mz-.01],.126,.054,.079);
    p.ball(silver,[mx,my,mz+.057],.093,.041,.018);
    p.ball(white,[mx+s*.022,my,mz-.077],.075,.006,.009);
  }
  const roofPanel=(u:number,v:number):P=>{
    const a=glassSide(1,v,1),k=u*2-1;
    return [k*a[0],a[1]+.053*(1-k*k),a[2]+(v-.5)*.14*(1-k*k)];
  };
  p.patch(id===0||id===2?dark:paint,16,13,roofPanel);
  for(const back of [0,1]){
    const screen=(u:number,v:number):P=>{
      const k=u*2-1,c=glassSide(1,back,v),f=back?1:-1;
      return [k*c[0],c[1]+(1-k*k)*lerp(.019,.053,v)+.024*Math.sin(pi*v)*(1-k*k),c[2]+f*(1-k*k)*lerp(.177,.07,v)];
    };
    p.patch(trim,16,5,(u,v)=>{const q=screen(u,v);q[2]+=(back?-.087:.087);return q});
    p.patch(glass,22,10,screen);
    for(const v of [0,1])p.tube(trim,seq(14).map(u=>screen(u,v)),.016,18,6);
    for(const u of [0,1])p.tube(paint,seq(9).map(v=>screen(u,v)),.037,15,8);
    if(!back)for(const s of [-1,1])p.tube(dark,seq(6).map(u=>screen(.49+s*(.024+.395*u),.071+.028*u)),.009);
    if(back)for(let k=1;k<7;k++)p.tube(dark,seq(9).map(u=>screen(.055+u*.89,k/8)),.002,10,3);
  }
  if(id===1||id===2||id===0)for(const s of [-1,1]){
    const band=(u:number)=>s*(.032+u*(id===1?.186:.079));
    p.patch(bands,5,16,(u,v)=>cap(band(u),lerp(front,base[0]-.158,v),.005));
    if(id===1)p.patch(bands,5,10,(u,v)=>{const q=roofPanel(.5+.65*band(u),v);q[1]+=.005;return q});
  }

  // Convex fascia with a recessed grille, stamped bumper and lower valance.
  for(const sign of [-1,1]){
    const back=sign===1,z=back?rear:front;
    const face=(x:number,t:number,offset=0):P=>{
      const k=Math.abs(x),upper=cap(x,z);
      const bulge=(1-k**3)*(.146+.054*Math.sin(t*pi)-.076*bell((t-.56)/.125));
      return [x*sideX(z,1-t),lerp(.117,upper[1],t),z+sign*(bulge*(1-smoothstep(t,.865,1))+offset)];
    };
    const panel=(mat:Mat,x0:number,x1:number,y0:number,y1:number,off:number,n=14)=>
      p.patch(mat,n,6,(u,v)=>face(lerp(x0,x1,u),lerp(y0,y1,v),off));
    const ribbon=(mat:Mat,a:number,b:number,y:number,h:number,off:number,slant=0)=>
      p.patch(mat,14,2,(u,v)=>face(lerp(a,b,u),y+h*v+slant*u,off));
    p.patch(paint,36,[0,.06,.13,.21,.29,.36,.39,.44,.5,.56,.6,.68,.76,.83,.865,.9,.935,.967,1],(u,v)=>face(2*u-1,v));
    panel(dark,-.99,.99,0,.156,.009,28);
    p.patch(part(back?'Rear lip':'Front lip',dark),30,3,(u,v)=>{const q=face(u*2-1,.01,.025);q[2]+=sign*.089*v;q[1]-=.026*v;return q});
    ribbon(accent,-.95,.95,.082,.017,.026);
    if(!back){
      const grille=id===1?.92:id===4?.521:.45;
      p.patch(trim,20,8,(u,v)=>face((2*u-1)*(grille-.04*v+.03*Math.sin(v*pi)),lerp(id===1?.505:.18,id===4?.796:id===1?.803:.514,v),.014));
      for(let k=0;k<(id===4?8:4);k++)ribbon(id===4?silver:dark,-grille+.042,grille-.042,(id===1?.546:.211)+k*.071,.014,.028);
      if(id===1)panel(trim,-.52,.52,.165,.386,.015);
      for(let k=-8;k<=8;k++){
        const x=.046*k;
        panel(dark,x-.004,x+.004,.19,.439,.031,2);
      }
      p.patch(silver,4,3,(u,v)=>face((u-.5)*.122*(.4+.6*v),.665+.066*v,.03));
    }else{
      panel(trim,-.967,.967,.145,.306,.012,28);
      panel(dark,-.39,.39,.336,.59,.012);
      const plate=tag(index);
      panel(plate,-.235,.235,.372,.538,.024);
      const name=lettering(512,88,g=>{
        g.fillStyle='#f8faff';g.font='italic bold 56px Arial';g.textAlign='center';
        g.fillText(police?'POLICE':car.name.toUpperCase().split('').join(' '),256,67,490);
      });
      panel(name,-.267,.267,.622,.739,.022);
      ribbon(trim,-.924,.924,.582,.009,.022);
      if(id===3)ribbon(red,-.865,.865,.774,.027,.02);
      for(let i=-3;i<=3;i++){
        const q=face(i*.133,.112,.063);
        p.patch(dark,1,2,(u,v)=>[q[0],q[1]-.105+v*.151,q[2]+.066*u-.23*(1-v)]);
      }
    }
    for(const s of [-1,1]){
      if(!back){
        p.patch(trim,10,6,(u,v)=>face(s*lerp(.54+.083*v,.908+.036*v,u),.151+.295*v+.034*u,.021));
        for(let k=0;k<3;k++)ribbon(dark,s*.622,s*.891,.195+k*.075,.027,.032,.034);
        if(id===1||id===3){
          for(const x of [.59,.799]){
            const center=face(s*x,.665,.046);
            for(const [mat,radius,depth] of [[trim,.104,.009],[silver,.086,.022],[dark,.065,.029],[white,.042,.038]] as const){
              p.ball(mat,[center[0],center[1],center[2]-depth],radius,radius,.043);
            }
            p.tube(white,seq(20).map(t=>[center[0]+.079*Math.sin(2*pi*t),center[1]+.079*Math.cos(2*pi*t),center[2]-.066]),.0065,22,4);
          }
        }else{
          const light=(u:number,v:number,d:number)=>face(s*(.427+.505*u+.038*v),.552+.195*v+.118*u-.042*u*v,d);
          p.patch(dark,16,5,(u,v)=>light(u,v,.02));
          p.patch(white,17,2,(u,v)=>light(.04+.914*u,.744+.112*v,.034));
          p.patch(white,3,6,(u,v)=>light(.033+u*.038+.13*v,.18+.57*v,.036));
          for(const x of [.41,.67]){
            const q=light(x,.416,.032);
            p.ball(silver,q,.053,.038,.027);p.ball(white,[q[0],q[1],q[2]-.015],.035,.026,.02);
          }
          p.patch(amber,2,2,(u,v)=>light(.86+u*.092,.16+v*.274,.033));
        }
        const seam=seq(18).map(t=>cap(s*(.665+.23*Math.sin(pi*t*.79)),front+.012+t*.54,.007));
        if(id===0||id===3)p.tube(dark,seam,.009,16);
      }else{
        const lens=(u:number,v:number,off:number)=>face(s*(.292+.654*u+.026*v),.605+.224*v+.056*u-.041*u*v,off);
        p.patch(trim,18,6,(u,v)=>lens(u,v,.02));
        const bars=id===1?3:id===2?2:1;
        for(let k=0;k<bars;k++){
          const a=(k+.056)/bars,b=(k+.944)/bars;
          for(const y of [.19,.701])p.patch(red,12,2,(u,v)=>lens(lerp(a,b,u),y+.126*v,.034));
          for(const x of [a,b-.032])p.patch(red,2,3,(u,v)=>lens(x+.029*u,.215+.52*v,.033));
        }
        if(id===0||id===4)for(let k=0;k<6;k++)p.patch(red,2,2,(u,v)=>lens(.42+.074*k+.024*u,.351+.252*v,.035));
        p.patch(silver,5,2,(u,v)=>lens(.085+.245*u,.386+.113*v,.036));
        ribbon(red,s*.661,s*.91,.331,.026,.028);
        const outlet=face(s*.714,.176,.012);
        for(const [mat,rad,d] of [[silver,.069,.038],[trim,.056,.043]] as const){
          const tip=new T.CylinderGeometry(rad,rad,.066,18).rotateX(pi/2).scale(1.48,1,1);
          p.add(mat,tip.translate(outlet[0],outlet[1],outlet[2]+d));
        }
      }
    }
  }
  // Tail aero is an airfoil with a tapered section and swept supports.
  const wingY=id===2?roof+.092:id===0?1.067:deck(rear)+.064,wingZ=rear-(id===2?.449:.096);
  if(id!==4||!police){
    const span=id===0?.993:id===2?.78:.842;
    p.patch(wing,20,12,(u,v)=>{
      const k=u*2-1;
      return [span*k,wingY+.027*Math.sin(pi*2*v)+.033*k*k+.022*Math.cos(pi*2*v),wingZ+.124*Math.cos(2*pi*v)-.08*k*k];
    });
    if(id===0||id===2)for(const s of [-1,1]){
      p.tube(wing,[[s*.58,id===2?roof-.04:.856,wingZ-.093],[s*.58,wingY,wingZ]],.028,4,6);
      p.ball(wing,[s*span,wingY+.032,wingZ-.081],.014,.085,.161);
    }
  }
  if(police){
    for(const s of [-1,1]){
      p.tube(dark,[[s*.36,.174,front-.131],[s*.36,.226,front-.235],[s*.36,.72,front-.224],[s*.36,.74,front-.117]],.043,14,8);
      p.tube(trim,[[s*.402,roof,.128],[s*.402,roof+.071,.128]],.027,3,6);
      for(let k=0;k<6;k++){
        const x=s*(.062+.102*k);
        p.ball(s<0?ledRed:ledBlue,[x,roof+.113,.128],.057,.041,.129);
        p.ball(s<0?ledRed:ledBlue,[x*.49,.473,front-.238],.027,.022,.032);
      }
    }
    for(const y of [.31,.57])p.tube(dark,[[-.41,y,front-.232],[.41,y,front-.232]],.035,4,8);
    for(const h of [.071,.155])p.ball(dark,[0,roof+h,.128],.674,.018,.157);
    p.tube(dark,[[.33,roof-.045,.757],[.33,roof+.293,.858]],.007,3,4);
    const sign=lettering(768,224,g=>{
      g.fillStyle='white';g.font='italic 1000 153px Arial';g.fillText('POLICE',64,167);
    });
    p.patch(sign,16,4,(u,v)=>cap((.5-u)*.887,lerp(front+.41,front+.76,v),.006));
  }
  return p.build();
}

const rims=new Map<number,T.Group>();
function alloy(index:number){
  if(rims.has(index))return rims.get(index)!;
  const m=new Panels();
  const metal=new T.MeshPhongMaterial({color:index===5?0x434952:0xb7bbc0,side:T.DoubleSide,shininess:90,specular:0xeeeeee});
  metal.name='Rim face';
  const grey=new T.MeshPhongMaterial({color:0x303441,side:T.DoubleSide,specular:0x777777});
  const rotor=lettering(512,512,g=>{
    const fill=g.createRadialGradient(256,256,0,256,256,256);
    fill.addColorStop(0,'#101317');fill.addColorStop(.68,'#757776');fill.addColorStop(.87,'#8a8b88');fill.addColorStop(.91,'#0b1015');fill.addColorStop(1,'#32363b');
    g.fillStyle=fill;g.fillRect(0,0,512,512);
    g.translate(256,256);
    for(let k=0;k<26;k++){
      g.rotate(pi/13);g.fillStyle='#262529';
      for(let i=0;i<3;i++){g.beginPath();g.arc(151+i*26,i*8,5,0,pi*2);g.fill()}
    }
  });
  m.add(rotor,new T.CircleGeometry(.247,36).rotateY(pi/2).translate(.168,0,0));
  const polar=(a:number,r:number,x:number):P=>[x,r*Math.cos(a),r*Math.sin(a)];
  for(const [r,d,mat] of [[.237,.014,metal],[.207,.008,grey],[.048,.018,metal]] as const)
    m.patch(mat,36,2,(u,v)=>polar(2*pi*u,r+v*d,.17+.023*Math.sin(pi*v)));
  const n=[5,5,9,7,6,10][index];
  for(let i=0;i<n;i++){
    const a=i*2*pi/n;
    for(const side of (index===0||index===3?[-1,1]:[0])){
      const spoke=(u:number,v:number)=>polar(a+(u-.5)*lerp(.42,.127,v)+v*(.085+side*.113),.047+.19*v,.184+.015*Math.sin(pi*u)+.01*v);
      m.patch(metal,2,3,spoke);
      m.patch(grey,1,3,(u,v)=>{const q=spoke(0,v);q[0]-=.018*u;return q});
    }
  }
  for(let i=0;i<5;i++)m.add(metal,new T.CircleGeometry(.009,6).rotateY(pi/2).translate(...polar(2*pi*i/5,.035,.19)));
  m.add(grey,new T.CircleGeometry(.028,14).rotateY(pi/2).translate(.196,0,0));
  const group=m.build();rims.set(index,group);return group;
}

export const palette=['#ff4822','#ffbb29','#14c998','#39baff','#434fe3','#af66ee','#f4f5f7','#92979f','#21232b'];
export const lamps=['#e2f8ff','#82dfff','#ffda85'];
// The title always shows the original team entry, independent of saved builds.
export const heroId=fleet.findIndex(car=>drivers[car.name]?.name==='KASHI');
export const rimStyles=[0,1,2,3,4];
export type Build=Partial<Record<'paint'|'accent'|'finish'|'rim'|'metal'|'polish'|'wing'|'front'|'rear'|'skirts'|'driver'|'bands'|'lights',number>>;
export const carDriver=(index:number)=>drivers[fleet[index].name]?fleet[index].name:'';
// The old hatchback's paint and livery settings should not transfer to the sedan.
const buildKey=(id:number)=>'nn.build.'+(id===2?'vektor':id);
export function buildFor(id:number):Build{
  try{
    const saved=JSON.parse(localStorage.getItem(buildKey(id))||'{}');
    const limits:Required<Build>={paint:palette.length,accent:palette.length,metal:palette.length,
      finish:2,polish:2,rim:rimStyles.length,wing:1,front:1,rear:1,skirts:1,
      driver:Object.keys(drivers).length,bands:1,lights:lamps.length-1};
    const build:Build={};
    for(const key of Object.keys(limits) as (keyof Build)[]){
      const value=saved[key];
      if(Number.isInteger(value)&&value>=0&&value<=limits[key])build[key]=value;
    }
    return build;
  }catch{return {}}
}
export function saveBuild(id:number,build:Build){
  try{localStorage.setItem(buildKey(id),JSON.stringify(build))}catch{}
}
export function motor(index:number,color?:number,build:Build=color===undefined&&index!==patrolId?buildFor(index):{}){
  if(!cache.has(index))cache.set(index,body(index));
  const root=cache.get(index)!.clone(),id=index===patrolId?4:index,spec=shapes[id],model=coachwork.get(index);
  root.name=index===patrolId?'Patrol Interceptor':fleet[index].name;
  const dynamic=new Map<string,T.MeshBasicMaterial>();
  const owned:Mat[]=[];
  root.traverse(o=>{
    if(!(o instanceof T.Mesh))return;
    const part=o.name;
    if((part==='Wing'||part==='Wing stripe')&&build.wing||part==='Front lip'&&build.front||part==='Rear lip'&&build.rear||
      part==='Skirts'&&build.skirts||part==='Bands'&&build.bands)o.visible=false;
    const painted=part==='Enamel'||part==='Wing'&&!model&&id!==0;
    const stripe=part==='Coach stripe'||part==='Bands'||part==='Wing stripe';
    const shade=painted?build.paint:stripe?build.accent:0;
    if(shade||painted&&build.finish||part==='Day lights'&&build.lights){
      const mat=o.material=o.material.clone();owned.push(mat);
      if(shade)mat.color.set(palette[shade-1]);
      if(part==='Day lights')mat.color.set(lamps[build.lights!]);
      if(painted&&build.finish){
        const matte=build.finish===2;
        mat.roughness=matte?.86:.19;mat.metalness=matte?.04:.16;mat.clearcoat=matte?0:1;
      }
    }
    if(o.name==='Driver vinyl'){
      o.castShadow=false;
      const assignment=build.driver===undefined?carDriver(index):Object.keys(drivers)[build.driver-1];
      o.visible=color===undefined&&!!assignment;
      if(o.visible){
        o.material=driverVinyl(assignment);
        const driver=drivers[assignment];
        root.userData.entry=driver.name+' #'+driver.number;
      }

    }
    if(o.name==='Brake lenses'||o.name==='Blue bar'||o.name==='Red bar'){
      o.material=o.material.clone();dynamic.set(o.name,o.material);owned.push(o.material);
    }
    if(color!==undefined&&o.name==='Enamel'){
      o.material=o.material.clone();o.material.color.setHex(color);owned.push(o.material);
    }
  });
  const gear=roadRunningGear(),wheels:T.Mesh[]=[];
  const rearHub=model?root.getObjectByName(model.name+'_Rear_R')!.position:undefined;
  const radius=rearHub?rearHub.y+.019:spec.r;
  gear.shadow.scale.set(.95,(model?.length??(spec.ends[1]-spec.ends[0]))/4.625,1);root.add(gear.shadow);
  for(const s of [-1,1])for(const front of [-1,1]){
    const wheel=gear.wheel(s),z=front*fleet[id].axle;
    const hub=model?root.getObjectByName(model.name+(front<0?'_Front_R':'_Rear_R'))!.position:undefined;
    const offset=hub?hub.x:loft(spec.width,(z-spec.ends[0])/(spec.ends[1]-spec.ends[0]))-.146;
    const rim=alloy(build.rim?rimStyles[build.rim-1]:model?.rim??(index===patrolId?5:index)).clone();
    if(model||build.metal||build.polish){
      const face=rim.getObjectByName('Rim face') as T.Mesh<T.BufferGeometry,T.MeshPhongMaterial>;
      const mat=face.material=face.material.clone();owned.push(mat);
      if(model)mat.color.setHex(index===6?0xb3b8c1:index===7?0x343840:0x747e8b);
      if(build.metal)mat.color.set(palette[build.metal-1]);
      if(build.polish){mat.shininess=build.polish===1?150:6;mat.specular.setHex(build.polish===1?0xffffff:0x171717)}
    }
    rim.rotation.y=s<0?pi:0;wheel.add(rim);
    wheel.scale.set(.79,radius/.392,radius/.392);
    wheel.position.set(s*offset,radius-.019,hub?.z??z);
    wheel.rotation.order='YXZ';wheel.castShadow=true;
    root.add(wheel);wheels.push(wheel);
  }
  function lights(braking:boolean,flash=0){
    dynamic.get('Brake lenses')!.color.setHex(braking?0xff5344:0xe71022);
    dynamic.get('Red bar')?.color.setHex(flash===1?0xff4332:0x610812);
    dynamic.get('Blue bar')?.color.setHex(flash===2?0x51ccff:0x092e76);
  }
  function drive(distance:number,steer:number,braking:boolean,flash=0){
    lights(braking,flash);
    for(const w of wheels){w.rotation.x=-distance/radius;w.rotation.y=w.position.z<0?-steer:0}
  }
  return {root,contact:gear.shadow,wheels,lights,drive,dispose(){root.removeFromParent();owned.forEach(m=>m.dispose())}};
}
