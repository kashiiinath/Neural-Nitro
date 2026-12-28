import * as T from 'three';

// One tile stores mineral relief, roughness and pore occlusion in four channels.
let mineral:T.DataTexture;
export function stone(){
  if(mineral)return mineral;
  const n=512,data=new Uint8Array(n*n*4),height=new Float32Array(n*n);
  let seed=372;
  const random=()=> (seed=seed*16807%2147483647)/2147483647;
  for(let period=1;period<=64;period*=2){
    const m=n/period,field=Float32Array.from({length:m*m},random);
    const at=(x:number,y:number)=>field[x%m+(y%m)*m]-.5;
    for(let i=0;i<n*n;i++){
      const x=i%n/period,y=Math.floor(i/n)/period,u=Math.floor(x),v=Math.floor(y);
      const a=x-u,b=y-v;
      height[i]+=((1-b)*((1-a)*at(u,v)+a*at(u+1,v))+b*((1-a)*at(u,v+1)+a*at(u+1,v+1)))/period**.27;
    }
  }
  for(let i=0;i<n*n;i++){
    const h=height[i],j=i*4;
    data[j]=128+60*(h-height[i%n===511?i-511:i+1]);
    data[j+1]=128+60*(h-height[(i+n)%height.length]);
    data[j+2]=Math.min(255,221+h*24);
    data[j+3]=Math.min(255,211+44*h);
  }
  mineral=new T.DataTexture(data,n,n);
  mineral.wrapS=mineral.wrapT=T.RepeatWrapping;
  mineral.generateMipmaps=true;mineral.minFilter=T.LinearMipmapLinearFilter;
  mineral.magFilter=T.LinearFilter;mineral.needsUpdate=true;
  return mineral;
}

// Linear radiance above 1 in the sky, sun disc and sodium lamps survives PMREM filtering.
const skies=new Map<string,T.DataTexture>();
export function radiance(night:boolean,late:boolean){
  const key=night?'night':late?'dusk':'day';
  if(skies.has(key))return skies.get(key)!;
  const data=new Uint16Array(256*128*4);
  for(let y=0;y<128;y++)for(let x=0;x<256;x++){
    const v=y/128-.5,disc=Math.exp(-((x-98)**2+(y-(late?74:95))**2)/3);
    const l=night?Math.exp(-v*v*280)*Math.pow(.5+.5*Math.sin(x*1.72),12)*7:disc*52;
    const sky=v<0?[.28,.24,.19]:[.55,.77,1.15];
    for(let i=0;i<3;i++)data[(x+y*256)*4+i]=T.DataUtils.toHalfFloat(sky[i]*(night?.13:late?.55:1)+l*[1,.73,.44][i]);
    data[(x+y*256)*4+3]=15360;
  }
  const map=new T.DataTexture(data,256,128,T.RGBAFormat,T.HalfFloatType);
  map.mapping=T.EquirectangularReflectionMapping;map.needsUpdate=true;
  skies.set(key,map);return map;
}
export function masonry(color=0xffffff,metal=false){
  const m=new T.MeshStandardMaterial({color,normalMap:stone(),normalScale:new T.Vector2(.27,.27),
    roughnessMap:stone(),roughness:metal?.68:1.52,metalness:metal?.77:.035,metalnessMap:metal?stone():null,aoMap:stone(),aoMapIntensity:.21});
  return m;
}
