// IDs 0-7 are consumed by the existing championship, split and record flows.
export const modes=['Arcade Race','Time Trial / Time Attack','Section Practice','Records','Settings','World Championship','Split Screen','Play with Friends / LAN','Drift Competition','Police Chase','Open World','Garage'];
export const order=[0,5,1,2,8,9,10,6,7,11,3,4];
export const special=(id:number)=>id===8;
export const descriptions=[
 '40 cars / Beat the clock','Personal records and ghost laps','Practise a single sector','Personal leaderboards','Audio, display and controls',
 'Six rounds / Championship points','Two drivers on one device','Private room on a local network',
 '90 seconds / Chain clean slides','Port Meridian / Break sight for 12 seconds','Central Patna / Free roam and traffic','Road vehicles and circuit liveries'
];
