import {formatTime} from './hud';
import {circuitLocation} from './showcase';

export type RaceSummary={
  entry:string,model:string,rank:number,gained:number,elapsed:number,lap:number,speed:string,
  improved:boolean,fasterLap:boolean,personal:number
};
export type RecordRow={name:string,time:number,entry?:string,model?:string};
export type Destination='retry'|'garage'|'home';
const clock=(time:number)=>Number.isFinite(time)?formatTime(time):'—';

export function recordRows(rows:RecordRow[],current?:RecordRow){
  return rows.map((r,i)=>{
    const li=document.createElement('li');
    const detail=typeof r.entry==='string'?r.entry:'';
    for(const text of ['0'+(i+1),detail?detail+'  /  '+r.name:r.name,typeof r.model==='string'?r.model:'—',clock(r.time)]){
      const span=document.createElement('span');span.textContent=text;li.append(span);
    }
    if(r===current){li.className='new-time';li.setAttribute('aria-current','true')}
    return li;
  });
}

export class ArcadeReport {
  readonly el=document.createElement('section');
  private back=()=>{};
  constructor(){
    this.el.className='arcade-report';
    this.el.hidden=true;
  }
  input(direction:number,ok:boolean,back:boolean){
    if(back)return this.back();
    const actions=Array.from(this.el.querySelectorAll('button')).filter(b=>!b.hidden);
    const i=actions.indexOf(document.activeElement as HTMLButtonElement);
    if(ok)return actions[Math.max(0,i)]?.click();
    if(direction)actions[(i+direction+actions.length)%actions.length]?.focus();
  }
  show(event:{name:string,id:string,gear:string,mirror:boolean},time:number,r:RaceSummary,
       rows:RecordRow[],initials:string,save:(rows:RecordRow[],name:string)=>boolean,finish:(to:Destination)=>void){
    const el=this.el;
    el.hidden=false;
    const complete=Number.isFinite(time);
    const qualifies=complete&&time>0&&rows.filter(row=>row.time<=time).length<5;
    const header=(title:string)=>{
      el.innerHTML='<header><b>ARCADE RACE &nbsp; / &nbsp; '+event.gear+(event.mirror?' · MIRROR':'')+'</b><span>'+circuitLocation(event.id)+'</span></header>'+
        '<h2 id="arcade-title">'+title+'</h2><h3>'+event.name+'</h3>';
    };
    const records=(current?:RecordRow,persisted=true)=>{
      header('Circuit Records');
      const personal=Math.min(r.personal,...rows.map(row=>row.time));
      el.insertAdjacentHTML('beforeend','<div class="record-metrics"><span>Personal best <b>'+clock(personal)+'</b></span><span>This race <b>'+(complete?clock(time):'DNF')+'</b></span></div>'+
        '<div class="record-labels"><span>Pos</span><span>Driver / ID</span><span>Vehicle</span><span>Race time</span></div>'+
        '<ol aria-label="Local top five"></ol><p role="status"></p>'+
        '<nav><button>Race Again</button><button>Return to Garage</button><button>Main Menu</button></nav>');
      el.querySelector('ol')!.append(...recordRows(rows,current));
      el.querySelector('p')!.textContent=!rows.length?'No local records yet. Finish a race and save your time.':
        current?(persisted?'Your time is highlighted · Saved on this device':'Session only · Device storage unavailable'):'Local top five · This device';
      const actions=['retry','garage','home'] as const;
      el.querySelectorAll('button').forEach((b,i)=>b.onclick=()=>finish(actions[i]));
      this.back=()=>finish('home');
      el.querySelector('button')!.focus();
    };
    header('Race Highlights');
    const stats=[['Total time',clock(r.elapsed)],['Best lap',clock(r.lap)],['Top speed',r.speed],['Positions gained',(r.gained>0?'+':'')+r.gained]];
    const result=complete?(r.rank===1?'Winner':r.rank<=3?'Podium finish':'Classified'):'Time expired · DNF';
    el.insertAdjacentHTML('beforeend','<div class="race-hero"><strong>P'+r.rank+'</strong><div><b></b><small>'+result+' &nbsp; / &nbsp; '+r.model+'</small></div></div>'+
      '<dl>'+stats.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>'+
      '<p role="status">'+(r.improved?'New race personal best':r.fasterLap?'New lap personal best':'Race personal best · '+clock(r.personal))+'</p>'+
      '<nav><button>Circuit Records →</button></nav>');
    el.querySelector('.race-hero b')!.textContent=r.entry;
    const next=el.querySelector('button')!;
    next.onclick=this.back=()=>records();
    if(qualifies){
      const nav=el.querySelector('nav')!;
      const button=document.createElement('button');
      button.textContent='Save your record';
      nav.append(button);
      button.onclick=()=>{
        const field=document.createElement('input');
        field.maxLength=3;field.value=initials;field.setAttribute('aria-label','Three initials');
        field.oninput=()=>field.value=field.value.toUpperCase().replace(/[^A-Z0-9]/g,'');
        nav.insertBefore(field,button);
        field.focus();field.select();
        button.textContent='Save';
        el.querySelector('p')!.textContent='Use three letters or digits for the local top five.';
        button.onclick=()=>{
          if(!/^[A-Z0-9]{3}$/.test(field.value)){field.focus();return}
          const row={name:field.value,time,entry:r.entry,model:r.model};
          rows=[...rows,row].sort((a,b)=>a.time-b.time).slice(0,5);
          records(row,save(rows,row.name));
        };
        field.onkeydown=e=>{
          if(e.key==='Enter'){e.preventDefault();button.click()}
          if(e.key==='ArrowRight'&&field.selectionStart===3)button.focus();
        };
      };
    }
    next.focus();
  }
}
