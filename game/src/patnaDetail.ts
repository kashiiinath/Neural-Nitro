export const levels=['Low','Medium','High','Ultra'];
export let detail=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0?1:2;
try{
  const saved=levels.indexOf(localStorage.getItem('nitro.patna.detail')||'');
  if(saved>=0)detail=saved;
}catch{}
export function cycleDetail(){
  detail=(detail+1)%levels.length;
  try{localStorage.setItem('nitro.patna.detail',levels[detail])}catch{}
}
