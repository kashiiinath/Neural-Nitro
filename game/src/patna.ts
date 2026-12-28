import {MathUtils} from 'three';
import type {Circuit} from './track';
import {buildPatna} from './patnaCity';

export const conditions=['Day','Sunset','Night'] as const;
export function patnaCourse(condition:typeof conditions[number]):Circuit{
  return {
    id:'patna',name:'Patna GP',condition,difficulty:'Expert',laps:3,
    samples:2800,smoothRadius:12,gridSpacing:16,gridStagger:5,
    bendPreview:true,initialTime:74,checkpoint:.485,bonuses:[49,51],
    tunnel:[.732,.758],practice:[1180,1425,1630],
    ...(condition==='Sunset'?{lateSun:[-.78,.24,.57] as [number,number,number]}:
      {daySun:[-.45,.73,.52] as [number,number,number]}),
    route(c){
      c(0,-160,0,-320,0,-480);
      c(0,-535,45,-580,100,-580);
      c(175,-580,255,-580,330,-580);
      c(385,-580,430,-625,430,-680);
      c(430,-770,430,-850,430,-940);
      c(430,-1060,610,-1060,610,-940);
      c(610,-840,610,-740,610,-640);
      c(610,-585,655,-540,710,-540);
      c(790,-540,870,-540,950,-540);
      c(1016,-540,1070,-486,1070,-420);
      c(1070,-315,1070,-205,1070,-100);
      c(1070,33,870,33,870,-100);
      c(870,-128,870,-157,870,-185);
      c(870,-318,670,-318,670,-185);
      c(670,-35,670,120,670,270);
      c(670,353,603,420,520,420);
      c(397,420,273,420,150,420);
      c(67,420,0,353,0,270);
      c(0,180,0,90,0,0);
    },
    profile:[[0,0,0],[.09,0,0],[.135,1,.045],[.18,2,0],[.246,15,0],
      [.285,16,.065],[.32,14,0],[.39,0,0],[.48,0,.04],[.525,0,0],
      [.58,0,.055],[.615,0,0],[.66,0,-.05],[.71,0,0],[.8,0,0],
      [.86,6,.035],[.92,1,0],[.96,0,0],[1,0,0]],
    roadInset:s=>2.25*(MathUtils.smoothstep(s,2230,2410)-MathUtils.smoothstep(s,3240,3440)),
    switchbacks:[
      {brake:1130,apex:1424,exit:1570,apexSpeed:56,right:true},
      {brake:2620,apex:2926,exit:3080,apexSpeed:59,right:true},
      {brake:3090,apex:3326,exit:3480,apexSpeed:58}
    ],
    scenery:buildPatna
  };
}
