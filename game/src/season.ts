import {arcadeChoice,paints,remembered,vehicle} from './garage';
import {buildFor,carDriver,drivers} from './motorpool';
import {standings,YOU,type Entry,type Season} from './championship';
import {circuitLocation} from './showcase';
import './season.css';

// Metres sampled from the game by tests/venues.mjs alongside each camera still.
const venues:Record<string,[number,string,string]>={
  patna:[5048.192,'Day','Ganga Riverfront Circuit'],
  marine:[17670.786,'Night','Ganga Night Run'],
  '777':[1554.915,'Day','Park speedway'],
  cairn:[2490.186,'Sunset','Mountain pass'],
  redrock:[3817.702,'Day','Desert canyon'],
  coast:[7032.517,'Afternoon','Coastal highway']
};
export function roundInfo(id:string){
  const [length,condition,subtitle]=venues[id];
  return {length:(length/1000).toFixed(3)+' km',condition,subtitle,location:circuitLocation(id)};
}
export function cupEntry():Entry{
  const car=arcadeChoice();
  const driver=car<0?0:buildFor(car).driver??Object.keys(drivers).indexOf(carDriver(car))+1;
  return {car,driver,paint:remembered('paint',paints.map((_,i)=>i))};
}
export function entryName(entry:Entry){
  const stock=paints[entry.paint];
  const driver=Object.values(drivers)[entry.driver-1];
  return {model:vehicle(entry.car).name,name:entry.car<0?stock.sponsor:driver?.name??'You',
    number:entry.car<0?stock.number:driver?.number??'—'};
}
export const digits=(i:number)=>String(i).padStart(2,'0');
export function progress(s?:Season){
  const table=s?standings(s):[];
  const index=table.findIndex(row=>row.id===YOU);
  const total=table[index]?.total??0;
  return {total,position:s?.rounds.length?'P'+(index+1):'Unranked',gap:(table[0]?.total??0)-total,leader:table[0]?.id};
}
export function calendarRow(c:{id:string,name:string},i:number,s?:Season){
  const info=roundInfo(c.id),order=s?.rounds[i];
  const current=i===(s?.rounds.length??0);
  const state=order?'Completed · '+(order[40]===-1?'DNF':'P'+(1+order.indexOf(YOU))):current?'Current':'Upcoming';
  return '<span class="venue-image" data-venue="'+c.id+'"></span><span class="venue-title"><small>R'+digits(i+1)+' &nbsp; / &nbsp; '+state+'</small><strong>'+c.name+'</strong><span>'+info.location+'</span></span><span class="distance">'+info.length+'<small>'+info.condition+'</small></span>';
}
