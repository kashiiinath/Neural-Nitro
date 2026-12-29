import {AI_LIVERIES} from './carMesh';
import {YOU,points,standings,type Season} from './championship';
import {formatTime} from './hud';

// Freeze at the player's finish. Runout cars no longer follow racing physics.
export class Classification {
  private times=new Map<number,number>();
  private board=document.createElement('section');
  constructor(){
    this.board.id='classification';
    this.board.hidden=true;
    document.getElementById('finish-screen')!.append(this.board);
  }
  reset(){
    this.times.clear();
    this.board.hidden=true;
    this.board.replaceChildren();
  }
  sample(cars:readonly {id:number,totalDistance:number}[],line:number,time:number){
    for(const c of cars)if(c.totalDistance>=line&&!this.times.has(c.id))this.times.set(c.id,time);
  }
  scroll(direction:number){
    const list=this.board.querySelector('ol');
    if(list)list.scrollTop+=direction*list.clientHeight*.78;
  }
  show(ids:number[],timeout:boolean,clock:number,entry:string,model:string,cup?:Season){
    if(!timeout)this.times.set(YOU,clock);
    const leader=this.times.get(ids[0]);
    const list=document.createElement('ol');
    const title=document.createElement('h3');
    title.textContent=timeout?'Order at timeout':'Order at finish';
    for(const [i,id] of ids.slice(0,40).entries()){
      const you=id===YOU,car=AI_LIVERIES[id],time=this.times.get(id);
      const label=you&&entry==='You'?'YOU':you?'YOU · '+entry:car.sponsor+' #'+car.number;
      const gap=time!==undefined&&leader!==undefined&&i>0&&time>=leader?'+'+(time-leader).toFixed(2)+' s':'';
      const status=you&&timeout?'DNF':time===undefined?'On track':formatTime(time);
      const row=document.createElement('li');
      if(you)row.className='player';
      for(const text of [String(i+1).padStart(2,'0'),label,model&&you?model:'Stock Car',status,gap,cup?points(you&&timeout?41:i+1)+' pts':'']){
        const cell=document.createElement('span');cell.textContent=text;row.append(cell);
      }
      if(i<3&&time!==undefined)row.classList.add('medal');
      list.append(row);
    }
    const hint=document.createElement('p');
    hint.textContent='↑ ↓   Browse field   /   '+(cup?'Round points':'Gap to leader');
    const podium=document.createElement('div');
    podium.className='podium-strip';
    for(const row of Array.from(list.children).slice(0,3)){
      if(!row.classList.contains('medal'))continue;
      const badge=document.createElement('b');
      badge.textContent='P'+(podium.childElementCount+1)+'  '+row.children[1].textContent;
      podium.append(badge);
    }
    this.board.replaceChildren(title,podium,list,hint);
    if(cup){
      const table=standings(cup),place=table.findIndex(row=>row.id===YOU);
      const summary=document.createElement('div');
      summary.className='round-recap';
      summary.textContent='Round 0'+cup.rounds.length+'  /  +'+points(table[place].places.at(-1)!)+' pts · Overall P'+(place+1)+' · '+table[place].total+' pts · '+(6-cup.rounds.length)+' remaining';
      this.board.insertBefore(summary,podium);
    }
    this.board.hidden=false;
  }
}
