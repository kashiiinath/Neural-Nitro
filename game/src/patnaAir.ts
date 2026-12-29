import * as T from 'three';
import {random,type Point} from './network';
import {radiance} from './patnaMaterials';

export const times=['Morning','Afternoon','Sunset','Night'];
export const weather=['Clear','Cloudy','Rain','Fog','Wet roads'];
export const quality=['Low','Medium','High','Ultra'];
const days=[
  [0x6ba7d5,0xffe2bb,0xffdaa1,2.35,1.55,.36],
  [0x3782c0,0xd9e5ec,0xfff2df,3.05,1.45,.92],
  [0x5a659d,0xffab72,0xff904a,1.86,1.12,.16],
  [0x031126,0x253756,0x98bfff,.55,.68,.48]
];
const noiseGLSL=`
uniform sampler2D grain;
uniform vec3 zenith,horizon,sun,lightColor;
uniform float clock,cover,dark;
float noise2(vec2 p){return texture2D(grain,p/256.).r;}
float field(vec2 p){
 return .52*noise2(p)+.26*noise2(2.06*p)+.14*noise2(4.14*p)+.08*noise2(p*8.22);
}
vec3 air(vec3 ray){
 float glow=max(0.,dot(ray,sun));
 return mix(horizon,zenith,pow(max(0.,ray.y),.48))+lightColor*(pow(glow,18.)*.32+pow(glow,1100.)*2.5)*(1.-cover*.8);
}
`;
export class PatnaAir{
 time=1;weather=0;quality=1;
 readonly sun=new T.DirectionalLight();
 readonly hemi=new T.HemisphereLight();
 readonly sky:T.Mesh;
 readonly water:T.Mesh;
 readonly rain:T.Points;
 readonly dust:T.Points;
 private noise:T.DataTexture;
 private u={
   grain:{value:null as T.DataTexture|null},clock:{value:0},sun:{value:new T.Vector3()},zenith:{value:new T.Color()},
   lightColor:{value:new T.Color()},horizon:{value:new T.Color()},dark:{value:0},cover:{value:0},layers:{value:4},
   river:{value:new T.Vector2()},bridges:{value:new T.Vector2()},mist:{value:.001},origin:{value:new T.Vector3()},spray:{value:0}
 };
 get wet(){return this.weather===2||this.weather===4}
 get night(){return this.time===3}
 constructor(private scene:T.Scene,north:number,south:number,bridges:number[]){
   const rng=random(732);
   const noise=this.noise=new T.DataTexture(Uint8Array.from({length:65536},()=>255*rng()),256,256,T.RedFormat);
   noise.wrapS=noise.wrapT=T.RepeatWrapping;noise.minFilter=noise.magFilter=T.LinearFilter;noise.needsUpdate=true;
   this.u.grain.value=noise;this.u.river.value.set(north,south);this.u.bridges.value.set(bridges[0],bridges[1]);
   const skyMat=new T.ShaderMaterial({uniforms:this.u,side:T.BackSide,depthWrite:false,
    vertexShader:`varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:noiseGLSL+`
    varying vec3 dir;uniform int layers;
    void main(){
      vec3 r=normalize(dir);vec3 c=air(r);
      if(r.y>0.02){
        float transmission=1.;vec3 clouds=vec3(0.);
        for(int i=0;i<8;i++){
          if(i>=layers)break;
          float h=(float(i)+.5)/float(layers);
          vec2 p=r.xz*(9.+h*3.)/(r.y+.09)+vec2(clock*.09,clock*.032);
          float density=smoothstep(.54-cover*.31,.77-cover*.2,field(p)-.38*abs(h-.52));
          float a=1.-exp(-density*5./float(layers));
          float shade=.52+.54*h+.32*(field(p)-field(p+sun.xz*.7));
          clouds+=transmission*a*mix(vec3(1.),lightColor,.48)*shade*(1.-.53*cover)*(1.-.91*dark);
          transmission*=1.-a;
        }
        c=mix(c,c*transmission+clouds,smoothstep(.02,.2,r.y));
      }
      gl_FragColor=vec4(c,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`});
   this.sky=new T.Mesh(new T.SphereGeometry(1250,40,22),skyMat);
   this.sky.renderOrder=-10;
   const geo=new T.PlaneGeometry(3100,south-north,180,130);geo.rotateX(-Math.PI/2);
   this.water=new T.Mesh(geo,new T.ShaderMaterial({uniforms:this.u,
    vertexShader:`uniform float clock;varying vec3 wp;
    void main(){
      wp=(modelMatrix*vec4(position,1.)).xyz;
      vec2 d=normalize(vec2(.8,.45));
      float f=dot(wp.xz,d)*.128-clock*1.1;
      wp.xz+=d*.16*cos(f);wp.y+=.18*sin(f)+.095*sin(wp.z*.24+clock);
      gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
    }`,
    fragmentShader:noiseGLSL+`
    varying vec3 wp;uniform vec2 river,bridges;uniform float mist;
    void main(){
      vec2 p=wp.xz*vec2(.25,.91);
      float a=field(p+clock*.35),b=field(p.yx-clock*.27);
      vec3 N=normalize(vec3((a-.5)*.32,1.,(b-.5)*.45));
      vec3 V=normalize(cameraPosition-wp);
      float shore=min(wp.z-river.x,river.y-wp.z)+field(wp.xz*.05)*13.;
      float fresnel=.04+.96*pow(1.-max(0.,dot(N,V)),5.);
      vec3 base=mix(vec3(.24,.225,.14),vec3(.036,.13,.14),smoothstep(18.,130.,shore))*(1.-.92*dark);
      vec3 R=reflect(-V,N);
      vec3 col=mix(base,air(R),fresnel)+lightColor*pow(max(0.,dot(R,sun)),180.)*1.6;
      float bridge=min(abs(wp.x-bridges.x),abs(wp.x-bridges.y));
      col+=dark*(vec3(.95,.45,.16)+vec3(0.,.24,.32)*sin(wp.z*.16))*exp(-bridge*.024)*pow(a,3.)*2.;
      float fade=1.-exp(-pow(length(cameraPosition-wp)*mist,2.));
      gl_FragColor=vec4(mix(col,horizon,fade),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`}));
   this.water.position.set(0,-4,(north+south)/2);
   const particles=(rain:boolean)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(Float32Array.from({length:(rain?4200:220)*3},rng),3));
    const pts=new T.Points(g,new T.ShaderMaterial({uniforms:this.u,transparent:true,depthWrite:false,
      vertexShader:`uniform float clock,spray;uniform vec3 origin;varying float alpha;
      void main(){
        float age=fract(position.y+clock*${rain?'1.42':'.61'});
        vec3 p=${rain?'cameraPosition+vec3((position.x-.5)*44.+age*1.4,10.-age*20.,(position.z-.5)*44.)':'origin+vec3((position.x-.5)*5.,age*2.,(position.z-.5)*6.)'};
        vec4 v=viewMatrix*vec4(p,1.);
        alpha=${rain?'.44':'spray*(1.-age)*.18'};
        gl_PointSize=clamp(${rain?'80.':'175.'}/-v.z,1.,${rain?'14.':'38.'});
        gl_Position=projectionMatrix*v;
      }`,
      fragmentShader:`varying float alpha;
      void main(){vec2 p=gl_PointCoord-.5;p.x+=p.y*.07;p.x*=${rain?'8.':'1.'};gl_FragColor=vec4(${rain?'.78,.87,1.':'.86,.81,.72'},alpha*(1.-smoothstep(.05,.5,length(p))));}`}));
    pts.frustumCulled=false;return pts;
   };
   this.rain=particles(true);this.dust=particles(false);
   scene.add(this.sky,this.water,this.rain,this.dust,this.sun,this.sun.target,this.hemi);
   this.sun.shadow.bias=-.0002;this.sun.shadow.normalBias=.035;
   Object.assign(this.sun.shadow.camera,{left:-85,right:85,top:85,bottom:-85,near:1,far:600});
   this.sun.shadow.camera.updateProjectionMatrix();
   this.apply();
 }
 apply(){
   const [sky,haze,sun,key,ambient,elev]=days[this.time],u=this.u;
   const cover=[0,.66,.94,.8,.24][this.weather];
   u.dark.value=+this.night;u.cover.value=cover;u.layers.value=[1,3,5,8][this.quality];
   u.zenith.value.setHex(sky).lerp(new T.Color(this.night?0x1e293b:0x738594),cover);
   u.horizon.value.setHex(haze).lerp(new T.Color(this.night?0x414e60:0xb9c3c9),cover);
   u.lightColor.value.setHex(sun).multiplyScalar(this.night?.12:1);
   u.sun.value.set(this.time===0?1:-1,elev*1.6,.4).normalize();
   this.sun.color.setHex(sun);this.sun.intensity=key*(1-cover*.83);
   this.hemi.color.setHex(this.night?0xbdd1ff:0xe3efff);this.hemi.groundColor.setHex(0xf2d4ad);
   this.hemi.intensity=ambient;
   this.sun.castShadow=this.quality>0;
   const size=[512,1024,2048,2048][this.quality];
   if(size!==this.sun.shadow.mapSize.x){this.sun.shadow.map?.dispose();this.sun.shadow.map=null;this.sun.shadow.mapSize.setScalar(size)}
   this.scene.environment=radiance(this.night,this.time===2);
   this.scene.environmentIntensity=this.night?.35:.8;
   this.scene.fog=new T.FogExp2(u.horizon.value,u.mist.value=this.weather===3?.009:this.weather===2?.0033:[.0037,.0025,.00195,.0016][this.quality]);
   this.rain.visible=this.weather===2;
   this.rain.geometry.setDrawRange(0,[750,1600,2700,4200][this.quality]);
 }
 update(p:Point,camera:T.Camera,t:number,spray:number){
   this.u.clock.value=t;this.u.spray.value=spray;this.dust.visible=spray>0;
   this.u.origin.value.set(p.x,.2,p.z);
   this.sky.position.copy(camera.position);
   this.water.position.x=Math.floor(p.x/50)*50;
   this.sun.target.position.set(p.x,0,p.z);
   this.sun.position.copy(this.sun.target.position).addScaledVector(this.u.sun.value,250);
 }
 dispose(){
   for(const item of [this.sky,this.water,this.dust,this.rain]){
     item.geometry.dispose();(item.material as T.Material).dispose();
   }
   this.noise.dispose();this.sun.shadow.dispose();
 }
}
