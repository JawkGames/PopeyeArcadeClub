// Harbor Cup: every five rounds form one new circuit. The first circuit stays intact.
// All generated rivals and gameplay upgrades are derived from data, with bounded difficulty.
import { RIVALS, POPEYE, THEMES } from './rivals.js';
import { LEVELS, mix } from './ai.js';
import { read, save } from './save.js';
export function safeIndex(n) { return Number.isSafeInteger(n) && n >= 0 ? n : 0; }
function rng(n) { let s=(n+1)>>>0; return ()=>{s=Math.imul(s^s>>>15,2246822519)>>>0;s=Math.imul(s^s>>>13,3266489917)>>>0;return ((s^s>>>16)>>>0)/4294967296;}; }
const palette=['#23a6b1','#fabe3b','#eb5757','#824bc4','#41b968','#226dcc','#e67125','#f3e7d2'];
export function roundInfo(n) {
  n=safeIndex(n);
  const i=n%RIVALS.length, circuit=Math.floor(n/RIVALS.length), base=RIVALS[i];
  if (!circuit) return { ...base, ri:i, round:n, circuit,target:11 };
  const r=rng(n), p=palette[Math.floor(r()*palette.length)], q=palette[Math.floor(r()*palette.length)];
  const skill=1-Math.exp(-Math.max(0,n-4)/55);
  return { ...base, ri:i, round:n, circuit, theme:(base.theme+circuit)%THEMES.length,
    target:[9,11,13][Math.floor(r()*3)], lv:1+skill*.7, look:{...base.look, shirt:p, pants:q===p?'#243b58':q, stripe:'#f8efe2'} };
}
export function roundAI(lv) {
  if(lv<=.5)return mix(LEVELS.easy,LEVELS.medium,lv*2);
  if(lv<=1)return mix(LEVELS.medium,LEVELS.hard,(lv-.5)*2);
  // A finite, attainable ceiling instead of impossible computer speed.
  const k=Math.min(1,(lv-1)/.7);
  return mix(LEVELS.hard,{rt:.085,err:10,spd:1.04,jump:.94,smart:.98,miss:.02},k);
}
export const SUITS=[
 { name:'Sailor',cost:0,colors:[POPEYE.shirt,POPEYE.collar,POPEYE.pants,POPEYE.shoe] },
 { name:'Captain',cost:350,colors:['#fff8e6','#226dcc','#123464','#17191f'] },
 { name:'Deckhand',cost:490,colors:['#159f96','#fbd747','#0a4851','#3a2a22'] },
 { name:'Fisher',cost:660,colors:['#c63432','#fff0cb','#23344d','#2a2230'] },
 { name:'Spinach',cost:840,colors:['#3fae49','#ffd33d','#1f5a35','#3a2a22'] },
 { name:'Night',cost:1100,colors:['#473065','#70eaff','#201c46','#1b1830'] },
 { name:'Admiral',cost:1500,colors:['#f2c230','#ffffff','#1d2f5e','#17191f'] }
];
export const BALLS=[{name:'Classic',cost:0,frame:'volleyBall0'},{name:'Coral',cost:280,frame:'volleyBall1'},{name:'Lagoon',cost:480,frame:'volleyBall2'},{name:'Treasure',cost:900,frame:'volleyBall3'}];
export const SKILLS=[
 {id:'speed',symbol:'»',costs:[220,450,720],bonus:[0,.025,.05,.08]},
 {id:'jump',symbol:'↑',costs:[220,470,750],bonus:[0,.02,.045,.07]},
 {id:'spin',symbol:'✦',costs:[300,650],bonus:[0,1,2]}
];
const groups={suit:SUITS,ball:BALLS};
const key='progress-v2';
function initial(){return {coins:Math.max(0,Math.min(2500,safeIndex(+read('wins',0))*20)),owned:{suit:[0],ball:[0]},equipped:{suit:0,ball:0},watches:{},skills:{speed:0,jump:0,spin:0},skillAds:{},daily:{date:'',free:false,ads:0}};}
export function createProgress(raw){
 const p=initial();try{const q=typeof raw==='string'?JSON.parse(raw):raw;if(q&&typeof q==='object'){
  p.coins=Math.min(Number.MAX_SAFE_INTEGER,safeIndex(q.coins));
  for(const kind of Object.keys(groups)){const n=groups[kind].length;p.owned[kind]=[...new Set([0,...(Array.isArray(q.owned?.[kind])?q.owned[kind].filter(i=>Number.isInteger(i)&&i>=0&&i<n):[])])];p.equipped[kind]=p.owned[kind].includes(q.equipped?.[kind])?q.equipped[kind]:0;}
  for(const kind of Object.keys(groups))for(let i=1;i<groups[kind].length;i++){const k=kind+':'+i;p.watches[k]=Math.min(adsFor(groups[kind][i].cost),safeIndex(q.watches?.[k]));}
  for(const s of SKILLS){p.skills[s.id]=Math.min(s.costs.length,safeIndex(q.skills?.[s.id]));p.skillAds[s.id]=Math.min(2,safeIndex(q.skillAds?.[s.id]));}
  p.daily={date:typeof q.daily?.date==='string'?q.daily.date:'',free:q.daily?.free===true,ads:Math.min(3,safeIndex(q.daily?.ads))};
 }}catch{}return p;
}
export const progress=createProgress(read(key,null));
// The embedded collection owns all gold. Preserve old standalone saves but
// never transfer a legacy balance into the shared wallet or mint it again.
if(globalThis.window?.Club?.enabled && window.Club.wallet){
  Object.defineProperty(progress,'coins',{enumerable:true,configurable:true,get(){return window.Club.wallet.balance()},set(value){
    const delta=value-window.Club.wallet.balance();
    if(Number.isSafeInteger(delta)&&delta!==0)window.Club.wallet.adjust(delta,'Volleyball reward');
  }});
}
export const persist=()=>save(key,JSON.stringify(progress));
export const adsFor=cost=>Math.max(2,Math.min(5,Math.ceil(cost/350)));
export function selectedLook(p=progress){const c=SUITS[p.equipped.suit].colors;return {...POPEYE,shirt:c[0],collar:c[1],pants:c[2],shoe:c[3]};}
export function selectedBall(p=progress){return BALLS[p.equipped.ball].frame;}
export function gain(p,n){p.coins=Math.min(Number.MAX_SAFE_INTEGER,p.coins+safeIndex(n));return p.coins;}
export function itemPurchase(p,kind,i,ad=false){
 const item=groups[kind]?.[i];if(!item)return false;
 if(p.owned[kind].includes(i)){p.equipped[kind]=i;return !ad;}
 const k=kind+':'+i;
 if(ad){p.watches[k]=safeIndex(p.watches[k])+1;if(p.watches[k]<adsFor(item.cost))return true;}
 else {if(p.coins<item.cost)return false;p.coins-=item.cost;}
 p.owned[kind].push(i);p.equipped[kind]=i;return true;
}
export function skillPurchase(p,id,ad=false){
 const s=SKILLS.find(x=>x.id===id),lv=p.skills[id]||0,cost=s?.costs[lv];
 if(!cost)return false;
 if(ad){p.skillAds[id]=safeIndex(p.skillAds[id])+1;if(p.skillAds[id]<3)return true;}
 else{if(p.coins<cost)return false;p.coins-=cost;}
 p.skills[id]=lv+1;p.skillAds[id]=0;return true;
}
export function effects(p=progress){return Object.fromEntries(SKILLS.map(s=>[s.id,s.bonus[p.skills[s.id]]||0]));}
export function dayKey(now=new Date()){return [now.getFullYear(),now.getMonth()+1,now.getDate()].join('-');}
export function dailyState(p,day=dayKey()){if(p.daily.date!==day)p.daily={date:day,free:false,ads:0};return p.daily;}
export function chest(p,ad=false,day=dayKey()){const d=dailyState(p,day);if(ad){if(d.ads>=3)return false;d.ads++;gain(p,150);}else{if(d.free)return false;d.free=true;gain(p,100);}return true;}
export function roundReward(n,won,kind){return won&&kind!=='2p' ? 65+(kind==='tour'?Math.min(200,safeIndex(n)*9):0) : 0;}
