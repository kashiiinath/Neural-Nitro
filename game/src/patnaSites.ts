import {Block} from './patnaKit';
import {random} from './network';

export const sites=['Golghar','Gandhi Maidan','Bihar Museum','Patna Sahib','Eco Park','Patna Junction','Patna Airport'];
// All local facades look south. Destination nodes are the public road entrances.
export function site(b:Block,name:string,x:number,z:number){
 const k=b.kit,r=random(x+z),pi=Math.PI;
 const box=(c:number,u:number,y:number,v:number,w:number,h:number,d:number,m=k.stone)=>b.put(c,x+u,y,z+v,w,h,d,m);
 const round=(c:number,u:number,y:number,v:number,w:number,h:number,m=k.stone)=>b.put(c,x+u,y,z+v,w,h,w,m,k.round);
 const cap=(c:number,u:number,y:number,v:number,w:number,h:number,m=k.stone)=>b.put(c,x+u,y,z+v,w,h*2,w,m,k.dome);
 const label=(s:string,y:number,v:number,w:number)=>b.panel(s,x,y,z+v,w,0,'#173747');
 const white=0xf5ede0,gold=0xe6a632,brick=0x9c4b36;
 if(name==='Golghar'){
   b.solid(x,z,36,36);
   round(0x9e917f,0,.6,0,45,1.2);
   cap(0xe0be83,0,1,0,39,27);
   round(0xc39160,0,2,0,40,1);
   for(const side of [-1,1]){
     for(let i=0;i<145;i++){
       const t=i/145,a=side*(t*pi*1.09+.23),y=1+t*26.5;
       const rad=19.5*Math.sqrt(1-((y-1)/27)**2)+.68;
       for(const [offset,h,w,c] of [[0,.32,2.2,0xd1ad75],[.97,1.08,.28,0xe3c389]]){
         const d=rad+offset;
         b.put(c,x+Math.sin(a)*d,y+h*.5,z+Math.cos(a)*d,.84,h,w,k.stone,k.box,a);
       }
     }
   }
   round(white,0,27.9,0,9,.8);round(0xa36d40,0,28.6,0,7,.6);
   for(let j=0;j<24;j++)round(white,4*Math.sin(j*pi/12),28.8,4*Math.cos(j*pi/12),.14,1.25);
   box(0x594636,0,2.7,19.5,3,3.6,.4);label('गोलघर   •   GOLGHAR',1.6,24,9);
 }else if(name==='Gandhi Maidan'||name==='Eco Park'){
   const field=name==='Gandhi Maidan';
   box(0x88a359,0,.04,0,158,.15,111);
   for(let i=0;i<100;i++){
     const a=i*pi/50;
     b.put(0xd5b780,x+73*Math.sin(a),.14,z+48*Math.cos(a),5.8,.12,4,k.plain,k.box,a);
     if(i%2===0)b.tree(x+79*Math.sin(a),z+54*Math.cos(a),9+r()*8,i%3);
   }
   if(field){
     box(0xb28b71,0,2,20,8,4,7);
     const bronze=0x664f37;
     for(const side of [-1,1]){
       b.put(bronze,x+side*.86,6.1,z+20,1.18,5,1.2,k.metal,k.pole,0,side*.28,side*.18);
       b.put(bronze,x+side*2,10,z+20,1,4.7,1,k.metal,k.pole,0,-.42,side*.5);
     }
     b.put(bronze,x,9.3,z+20,5,6,3.5,k.metal,k.roof);
     round(bronze,0,12.7,20,1.9,2,k.metal);cap(bronze,0,13.6,20,2,1,k.metal);
     round(bronze,3.2,7.5,22,.15,8,k.metal);
     round(white,32,16,20,.3,32);
     [0xff812d,white,0x16864a].forEach((c,i)=>box(c,36,31-i*1.4,20,8,1.4,.12));
     b.solid(x,z+20,8,7);
   }else{
     b.put(0x397c81,x,.18,z,83,.15,50,k.glass,k.round);
     for(let i=0;i<45;i++)b.tree(x-60+r()*120,z+(i%2?1:-1)*(27+r()*14),7+r()*9,i%3);
     for(let i=0;i<6;i++)box(0xf8bf55,i*7-18,.52,10,2,.55,4);
   }
   label(field?'गांधी मैदान  •  GANDHI MAIDAN':'इको पार्क  •  ECO PARK',2.5,55,14);
 }else if(name==='Bihar Museum'){
   for(let i=0;i<4;i++){
     const u=i*28-42,h=[12,18,11,15][i],v=i%2*8;
     box(i===2?0xc39d6e:brick,u,h/2,v,27,h,38);
     box(0x365365,u,3,v+19,26,5,.4,k.glass);
     for(let j=-12;j<=12;j+=1.5)box(0x743523,u+j,h/2+2.5,v+19.35,.12,h-5,.4);
   }
   box(0x887360,0,5,30,65,.6,12);label('बिहार संग्रहालय   BIHAR MUSEUM',7,27.7,22);
   b.solid(x,z,112,42);
 }else if(name==='Patna Sahib'){
   box(white,0,6,0,54,12,34);box(white,0,16,0,26,10,26);
   for(const h of [5,11.9,16,21])box(0xd4c4a1,0,h,0,h<13?55:28,.65,h<13?35:28);
   for(const [u,v,w,y] of [[0,0,14,21],[-23,13,6,12],[23,13,6,12],[-23,-13,6,12],[23,-13,6,12],[-10,10,4,21],[10,10,4,21]]){
     round(white,u,y+2,v,w*.74,4);
     for(let j=0;j<14;j++)round(white,u+.42*w*Math.sin(j*pi/7),y+2,v+.42*w*Math.cos(j*pi/7),.32,4);
     cap(gold,u,y+4,v,w,w*.68,k.metal);
     b.put(gold,x+u,y+4+w*.8,z+v,w*.26,w*.5,w*.26,k.metal,k.roof);
     round(gold,u,y+5+w,v,.22,3,k.metal);
   }
   for(let i=-5;i<=5;i++)for(const y of [2.1,7.6]){
     box(0x4d4540,i*4.6,y,17.1,2.5,3,.25);cap(0x4d4540,i*4.6,y+1.45,17.2,2.5,1.45);
   }
   round(0xff7a17,31,18,18,.28,36);label('TAKHT SRI HARMANDIR JI',4.9,17.55,19);
   b.solid(x,z,54,34);
 }else if(name==='Patna Junction'){
   box(0xf0cf9b,0,6,0,118,12,22);box(0xdd7b54,0,10,5,23,20,21);
   for(let i=-12;i<=12;i++){
     box(0x7a372c,i*4.6,5,11.3,.6,10,1);
     box(0x34434f,i*4.6+2,7.5,11.4,2.8,3,.35,k.glass);
     box(0x405369,i*4.6,5,15,5,.3,9);
   }
   b.put(white,x,16,z+15.8,6,.45,6,k.stone,k.round,0,pi/2);
   box(0x333333,0,17,16.2,.22,2,.18);box(0x333333,1,16,16.2,2,.22,.15);
   label('पटना जंक्शन   PATNA JUNCTION',10,16.4,21);b.solid(x,z,120,32);
   for(let j=0;j<4;j++){
     for(const side of [-1,1])box(0x575557,0,.2,-25-j*8+side,185,.38,.17,k.metal);
     for(let i=-82;i<90;i+=2)box(0x675346,i,.13,-25-j*8,.36,.23,3);
     if(j%2)for(let i=-3;i<=3;i++){
       box(0x284677,i*22,2.5,-25-j*8,21.6,4,3.5);
       box(white,i*22,4.5,-25-j*8,21.6,.4,3.5);
       for(let q=-9;q<10;q+=2)box(0x92c2d0,i*22+q,3,-23.2-j*8,1.55,1,.15,k.glass);
     }
   }
 }else if(name==='Patna Airport'){
   box(0x507988,0,6,0,128,12,28,k.glass);
   for(let i=-12;i<=12;i++){
     box(white,i*5,5,15,.5,10,1);
     b.put(white,x+i*5,12.4,z,5.1,.75,40,k.metal,k.box,0,.09);
   }
   round(white,74,18,0,6,36);round(0x45617b,74,36,0,13,6,k.glass);round(white,74,39,0,15,1);
   round(0xcf2c29,74,44,0,.27,10);
   label('PATNA   •   जय प्रकाश नारायण',9,16,40);
   box(0x494d50,0,.05,-58,198,.14,31);
   for(let j=-8;j<=8;j++)box(white,11*j,.16,-58,6,.06,.4);
   b.put(white,x,3,z-55,4,40,4,k.stone,k.round,0,0,pi/2);box(white,0,3,-55,9,.6,39);
   box(0xc13c28,-16,6,-55,5,7,.5);b.solid(x,z,128,28);
 }
}
