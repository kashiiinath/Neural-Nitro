import * as T from 'three';
import {Reflector} from 'three/examples/jsm/objects/Reflector.js';
import {detail} from './patnaDetail';
import {stone} from './patnaMaterials';
import type {SpeedwayTrack} from './track';

export function ganga(t:SpeedwayTrack){
  const marine=t.marine,clock={value:0},enabled={value:0};
  const river=new Reflector(new T.PlaneGeometry(marine?6700:3400,marine?10600:610),
    {textureWidth:384,textureHeight:216,multisample:0,clipBias:.002});
  river.rotation.x=-Math.PI/2;
  river.position.set(...(marine?[800,-7,0]:[500,-5,-910]) as [number,number,number]);
  const mat=river.material as T.ShaderMaterial;
  Object.assign(mat.uniforms,{clock,enabled,grain:{value:stone()},tint:{value:new T.Color(t.night?0x102237:t.course.lateSun?0x805f51:0x466260)}});
  mat.vertexShader='varying vec3 world;\n'+mat.vertexShader.replace('vUv =','world=(modelMatrix*vec4(position,1.)).xyz; vUv =');
  mat.fragmentShader=`
    uniform sampler2D tDiffuse,grain;
    uniform float clock,enabled;
    uniform vec3 tint;
    varying vec3 world;
    varying vec4 vUv;
    void main(){
      vec2 p=world.xz;
      vec2 n=texture2D(grain,p*vec2(.003,.009)+clock*vec2(.003,.012)).rg-.5;
      n+=.62*(texture2D(grain,p.yx*vec2(.026,.006)-clock*.009).rg-.5);
      float ripple=sin(p.y*1.6+n.x*6.+clock*1.5)*.003;
      vec2 uv=vUv.xy/vUv.w+vec2(.018*n.x,.09*n.y+ripple);
      vec3 ray=normalize(cameraPosition-world);
      float fresnel=pow(1.-abs(ray.y),4.);
      vec3 light=texture2D(tDiffuse,clamp(uv,.001,.999)).rgb;
      float sparkle=pow(max(0.,.51+n.x+n.y),6.);
      vec3 base=tint*(.83+.38*fresnel+n.y)+sparkle*vec3(.16,.19,.22);
      gl_FragColor=vec4(mix(base,light,enabled*(.28+.46*fresnel))+base*.18,1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`;
  const reflect=river.onBeforeRender;
  const eye=new T.Vector3(),dir=new T.Vector3(),next=new T.Vector3();
  let last=-1;
  river.onBeforeRender=function(...args){
    const [renderer,,camera]=args;
    enabled.value=detail>0&&renderer.extensions.has('EXT_color_buffer_float')?1:0;
    if(!enabled.value)return;
    const target=river.getRenderTarget(),width=[0,256,512,896][detail];
    camera.getWorldDirection(next);
    if(target.width===width&&clock.value-last<[0,.1,.05,.025][detail]&&
       eye.distanceToSquared(camera.position)<4&&dir.dot(next)>.9998)return;
    target.setSize(width,width*9/16);
    eye.copy(camera.position);dir.copy(next);last=clock.value;
    reflect.apply(this,args);
  };
  mat.addEventListener('dispose',()=>river.getRenderTarget().dispose());
  t.group.add(river);
  return clock;
}
