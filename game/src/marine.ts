import {MathUtils} from 'three';
import type {Circuit} from './track';
import {buildMarine} from './marineScene';

// Race metres. The two riverbanks are connected at both ends by playable spans.
const gates=[.135,.28,.425,.57,.715,.86];
export const marine:Circuit={
  id:'marine',name:'Patna Marine Drive',condition:'Night',difficulty:'Master',
  laps:1,samples:8192,smoothRadius:14,gridSpacing:19,gridStagger:7,
  daySun:[-.48,.65,-.58],bendPreview:true,initialTime:58,
  checkpoint:gates[0],checkpoints:gates,bonuses:[45,45,45,45,45,45],
  practice:[5150,5697,5920],tunnel:[.468,.482],
  route(c){
    // West promenade, rising S and the Setu approach.
    c(0,-300,0,-580,0,-860);
    c(0,-1130,170,-1170,170,-1440);
    c(170,-1710,-60,-1750,-60,-2020);
    c(-60,-2200,-60,-2380,-60,-2560);
    c(-60,-2737,83,-2880,260,-2880);
    c(620,-2880,1000,-2880,1360,-2880);
    c(1537,-2880,1680,-2737,1680,-2560);
    // Double hairpin at the grain docks.
    c(1680,-2290,1680,-2050,1680,-1820);
    c(1680,-1650,1936,-1650,1936,-1820);
    c(1936,-1900,1936,-1980,1936,-2060);
    c(1936,-2230,2192,-2230,2192,-2060);
    c(2192,-1910,2192,-1770,2192,-1620);
    c(2192,-1220,1630,-1450,1630,-1050);
    // East bank, market underpass and floodplain.
    c(1630,-650,1630,-280,1630,120);
    c(1630,480,1440,520,1440,880);
    c(1440,1200,1650,1240,1650,1560);
    c(1650,1850,1650,2140,1650,2430);
    c(1650,2695,1435,2910,1170,2910);
    c(870,2910,570,2910,270,2910);
    c(60,2910,-110,2740,-110,2530);
    // Old ghat switchbacks and the pit boulevard.
    c(-110,2350,-110,2190,-110,2010);
    c(-110,1850,-350,1850,-350,2010);
    c(-350,2080,-350,2150,-350,2220);
    c(-350,2380,-590,2380,-590,2220);
    c(-590,2070,-590,1930,-590,1780);
    c(-590,1350,0,1550,0,1120);
    c(0,730,0,350,0,0);
  },
  profile:[[0,1,0],[.05,1,0],[.12,6,0],[.16,2,.045],[.205,25,0],
    [.24,25,0],[.28,2,.05],[.32,1,0],[.38,1,0],[.43,9,0],
    [.49,0,0],[.53,0,0],[.59,7,0],[.65,1,0],[.7,18,0],
    [.74,18,0],[.8,1,0],[.88,1,0],[.92,6,0],[.96,1,0],[1,1,0]],
  roadInset:s=>1.8*(MathUtils.smoothstep(s,5400,5600)-MathUtils.smoothstep(s,7400,7650)),
  switchbacks:[
    {brake:5250,apex:5697,exit:5907,apexSpeed:64},
    {brake:5930,apex:6339,exit:6549,apexSpeed:64,right:true},
    {brake:13930,apex:14373,exit:14571,apexSpeed:62},
    {brake:14590,apex:14961,exit:15159,apexSpeed:62,right:true}
  ],
  scenery:buildMarine
};
