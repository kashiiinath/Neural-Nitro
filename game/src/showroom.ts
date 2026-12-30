import {garageIds as ids,cameraState,paints,remembered,roadChoice,save,vehicle} from './garage';
import {buildFor,saveBuild,palette,drivers,carDriver,type Build} from './motorpool';
import {TOP_KPH} from './physics';
import './showroom.css';


const category=['Stock Cars','Supercars','Muscle Cars','Sedans','Sports Cars','Sedans','Muscle Cars','Luxury','Supercars'];
const colors=['Flame','Saffron','Jade','Sky','Cobalt','Violet','Ice','Steel','Carbon'];
const groups=['Paint','Wheels','Body','Livery','Lights'];
const presets=[.78,0,-Math.PI/2,Math.PI,Math.PI/2];
const clamp=(n:number,min:number,max:number)=>Math.min(max,Math.max(min,n));

export class Showroom{
  readonly el=document.createElement('div');
  readonly camera=cameraState();
  choice=roadChoice();
  paint=0;
  private filter='All cars';
  private group=0;
  private actions:(()=>void)[]=[];
  private drag?:[number,number];
  constructor(private play:()=>void,private back:()=>void){
    const el=this.el;el.id='bay';el.hidden=true;
    el.onclick=e=>{
      const b=(e.target as Element).closest('button');
      if(b)this.actions[Number(b.dataset.action)]?.();
    };
    el.onpointerdown=e=>{
      if(!(e.target as Element).matches('.stage'))return;
      this.drag=[e.clientX,e.clientY];el.setPointerCapture(e.pointerId);
      this.camera.orbit=false;
      el.querySelector('.poses button:last-child')?.setAttribute('aria-pressed','false');
    };
    el.onpointermove=e=>{
      if(!this.drag)return;
      const c=this.camera;
      c.angle-=(e.clientX-this.drag[0])*.012;
      c.elevation=clamp(c.elevation+(e.clientY-this.drag[1])*.006,.025,1.25);
      this.drag=[e.clientX,e.clientY];
    };
    el.onlostpointercapture=()=>this.drag=undefined;
    el.onwheel=e=>{
      if((e.target as Element).matches('.stage')){
        e.preventDefault();this.zoom(-Math.sign(e.deltaY)*.12);
      }
    };
  }
  open(){
    this.choice=roadChoice();this.paint=remembered('paint',paints.map((_,i)=>i));
    this.filter='All cars';this.group=0;
    Object.assign(this.camera,cameraState());this.render();
  }
  private zoom(d:number){this.camera.zoom=clamp(this.camera.zoom+d,.78,2.35)}
  private pose(i:number){
    Object.assign(this.camera,{angle:presets[i],orbit:false,zoom:1,elevation:i===0?.16:.083});
  }
  private change(id:number){
    this.choice=id;this.pose(0);this.render();
  }
  private button(text:string,fn:()=>void,on=false,attrs=''){
    return '<button type="button" data-action="'+(this.actions.push(fn)-1)+'" aria-pressed="'+on+'" '+attrs+'>'+text+'</button>';
  }
  private options(){
    const id=this.choice,b=buildFor(id),c=this.camera;
    const row=(title:string,key:keyof Build,labels:string[],initial=0,swatch=false)=>
      '<fieldset><legend>'+title+'</legend>'+labels.map((label,i)=>key==='rim'&&i===id+1?'':this.button(swatch&&i?'':label,()=>{
        b[key]=i;saveBuild(id,b);c.revision++;this.render();
      },(b[key]??initial)===i,swatch&&i?'class="chip" aria-label="'+title+' '+label+'" title="'+label+'" style="background:'+palette[i-1]+'"':'')).join('')+'</fieldset>';
    if(id<0)return '<fieldset><legend>Team livery</legend>'+paints.map((p,i)=>this.button('#'+p.number+' '+p.sponsor,()=>{
      this.paint=i;save('paint',i);c.revision++;this.render();
    },i===this.paint)).join('')+'</fieldset>';
    const paint=(title:string,key:keyof Build)=>row(title,key,['Factory',...colors],0,true);
    const toggle=(label:string,key:keyof Build)=>row(label,key,['Fitted','Remove']);
    const tabs=groups.map((g,i)=>this.button(g,()=>{
      this.group=i;this.pose([0,2,4,2,1][i]);this.render();
    },this.group===i)).join('');
    let content='';
    switch(this.group){
      case 0:content=paint('Body','paint')+paint('Accent','accent')+row('Finish','finish',['Metallic','Gloss','Matte']);break;
      case 1:content=row('Design','rim',['Factory','Split 5','Five','Nine','Split 7','Six'])+
        paint('Rim','metal')+row('Finish','polish',['Satin','Polished','Matte']);break;
      case 2:content=toggle('Rear spoiler','wing')+toggle('Front bumper lip','front')+toggle('Rear bumper lip','rear')+toggle('Side skirts','skirts');break;
      case 3:content=row('NEURAL NITRO Racing','driver',['Clean',...Object.values(drivers).map(d=>'#'+d.number+' '+d.name)],Object.keys(drivers).indexOf(carDriver(id))+1)+((id<=1||id===5)?toggle('Racing stripes','bands'):'');break;
      case 4:content=row('Headlight tone','lights',['White','Ice blue','Amber']);break;
    }
    return '<div class="groups">'+tabs+ '</div><p class="edit-hint">'+['Choose body and accent colours','Choose rim design and finish','Fit or remove components','Select a driver and race number','Choose headlight colour'][this.group]+'</p>'+content+this.button('Restore factory',()=>{
      saveBuild(id,{});c.revision++;this.render();
    },false,'class="restore"');
  }
  private visible(){return ids.filter(id=>this.filter==='All cars'||category[id+1]===this.filter)}
  private render(){
    const c=this.camera,id=this.choice,car=vehicle(id),s=c.section;
    const focus=this.el.contains(document.activeElement)&&document.activeElement?.matches(':focus-visible')?(document.activeElement as HTMLElement).dataset.action:undefined;
    const scroll=this.el.querySelector('.options')?.scrollTop??0;
    this.actions=[];
    const nav=['All cars','Customize','View'].map((name,i)=>this.button(name,()=>{
      c.section=i;if(i===0)this.filter='All cars';this.pose(0);this.group=0;this.render();
    },s===i)).join('');
    const stats=[['Top speed',id<0?TOP_KPH.AT+' AT / '+TOP_KPH.MT+' MT':car.top+' km/h'],
      ['Acceleration',car.drive+'&times;'],['Handling',car.turn+'&times;'],['Braking',car.brake+'&times;'],];
    let panel='';
    if(s===0){
      panel='<aside><em>'+car.type+'</em><h1>'+car.name+'</h1><dl>'+stats.map(([k,v],i)=>{
        const key=(['top','drive','turn','brake'] as const)[i];
        const ratio=car[key]/Math.max(...ids.map(n=>vehicle(n)[key]));
        return '<div style="--rating:'+ratio*100+'%"><dt>'+k+'</dt><dd>'+v+'</dd></div>';
      }).join('')+
        '</dl><p>'+(id<0?'Solo speed in km/h':'Street tuning')+' &middot; bars vs fleet max</p></aside>'+
        '<div class="collection"><div class="filters">'+['All cars',...new Set(category)].map(cat=>this.button(cat==='All cars'?'All '+ids.length:cat,()=>{
          this.filter=cat;this.change(this.visible().includes(id)?id:this.visible()[0]);
        },this.filter===cat)).join('')+'</div><div class="rack">'+this.visible().map(i=>
          this.button('<canvas width="320" height="144" data-car="'+i+'"></canvas>'+vehicle(i).name,()=>this.change(i),id===i)).join('')+'</div></div>';
    }else if(s===1)panel='<section class="options"><em>'+car.type+'</em><h1>'+car.name+'</h1>'+this.options()+'</section>';
    else panel='<div class="poses">'+['Reset','Front','Left','Rear','Right'].map((label,i)=>this.button(label,()=>{this.pose(i);this.render()})).join('')+
      this.button('Orbit',()=>{c.orbit=!c.orbit;this.render()},c.orbit)+'</div>';
    this.el.dataset.section=String(s);
    this.el.innerHTML='<div class="stage"></div><nav><strong><i>NN</i> Garage</strong>'+nav+this.button('Back',this.back)+'</nav>'+panel+
      '<div class="bar"><span>Drag to rotate</span>'+this.button('&minus;',()=>this.zoom(-.16),false,'aria-label="Zoom out"')+
      this.button('+',()=>this.zoom(.16),false,'aria-label="Zoom in"')+this.button('Select &amp; play',this.play,false,'class="launch"')+'</div>';
    if(focus)this.el.querySelector<HTMLButtonElement>('[data-action="'+focus+'"]')?.focus({preventScroll:true});
    const options=this.el.querySelector('.options');if(options)options.scrollTop=scroll;
    this.el.querySelector('.rack [aria-pressed=true]')?.scrollIntoView({inline:'nearest',block:'nearest'});
  }
  input(x:number,y:number,ok:boolean,source?:string){
    const buttons=Array.from(this.el.querySelectorAll('button'));
    const focus=buttons.indexOf(document.activeElement as HTMLButtonElement);
    if(ok)return focus>=0?buttons[focus].click():this.play();
    if(source==='Tab'||y||focus>=0||this.camera.section===1){
      const step=x||y;
      buttons[focus<0?(step>0?0:buttons.length-1):(focus+step+buttons.length)%buttons.length]?.focus();return;
    }
    if(this.camera.section===2){this.camera.orbit=false;this.camera.angle+=x*.35;return}
    const ids=this.visible();this.change(ids[(ids.indexOf(this.choice)+x+ids.length)%ids.length]);
  }
}
