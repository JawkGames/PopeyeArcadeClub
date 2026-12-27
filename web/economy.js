// One local Club account across every game. Purchases use earned virtual gold or verified ad rewards.
export const SAVE_KEY='arcadeclub:economy:v1';
const n=(v,max=99999999)=>Math.max(0,Math.min(max,Math.floor(Number(v)||0)));
export const OUTFITS=[
 {id:'sailor',tr:'Liman Denizcisi',en:'Harbor Sailor',price:0,ads:0,hat:'sailor',c:['#2350ad','#e63930','#f0f3f9','#593424','#fff9e9']},
 {id:'keeper',tr:'Sarı Yağmurluk',en:'Dock Keeper',price:450,ads:1,hat:'souwester',c:['#ffd12b','#184b99','#2659a8','#443629','#ffe563']},
 {id:'captain',tr:'Liman Kaptanı',en:'Harbor Captain',price:900,ads:2,hat:'captain',c:['#1653a8','#fce5b3','#233f79','#392b23','#ffd051']},
 {id:'engineer',tr:'Liman Ustası',en:'Dock Engineer',price:1400,ads:3,hat:'helmet',c:['#ed8137','#234c91','#355a86','#493225','#ffcf45']}
];
export const DYES=[
 {id:'original',tr:'Özgün',en:'Original',price:0,ads:0,color:null,accent:null},
 {id:'ocean',tr:'Okyanus',en:'Ocean',price:180,ads:1,color:'#048fcd',accent:'#ffdb55'},
 {id:'cherry',tr:'Kiraz',en:'Cherry',price:180,ads:1,color:'#ea4147',accent:'#ffe8b6'},
 {id:'spinach',tr:'Ispanak',en:'Spinach',price:220,ads:1,color:'#21ab62',accent:'#ffdb45'},
 {id:'sunset',tr:'Gün Batımı',en:'Sunset',price:250,ads:1,color:'#f9852c',accent:'#275ed2'},
 {id:'violet',tr:'Mor İnci',en:'Violet',price:280,ads:1,color:'#8f4bca',accent:'#ffda45'},
 {id:'turquoise',tr:'Turkuaz',en:'Turquoise',price:320,ads:2,color:'#09cbb3',accent:'#ed3d51'},
 {id:'gold',tr:'Altın',en:'Gold',price:500,ads:2,color:'#ffca29',accent:'#1754a5'}
];
export function styleFor(outfit='sailor',dye='original'){
 const o=OUTFITS.find(x=>x.id===outfit)||OUTFITS[0],d=DYES.find(x=>x.id===dye)||DYES[0],c=[...o.c];if(d.color){c[0]=d.color;c[1]=d.accent}
 return {id:o.id,hat:o.hat,c,signature:o.id+':'+d.id}
}
export class Economy{
 constructor(store,notify=()=>{}){this.store=store;this.notify=notify;let raw={},hadSave=false;try{let saved=store.getItem(SAVE_KEY);hadSave=!!saved;raw=JSON.parse(saved||'{}')||{}}catch{}
 // Import prior Arcade Club per-game earned gold once, without accessing standalone saves.
 if(!hadSave){try{const legacy={};for(let i=0;i<store.length;i++){const key=store.key(i),m=key?.match(/^arcadeclub:game:([a-z]+):/);if(!m)continue;let x;try{x=JSON.parse(store.getItem(key))}catch{continue}if(x&&typeof x==='object'&&!Array.isArray(x)&&Number.isFinite(x.coins))legacy[m[1]]=Math.max(legacy[m[1]]||0,n(x.coins,500000))}raw.gold=Object.values(legacy).reduce((a,b)=>a+b,0);raw.earned=legacy}catch{}}
 this.data={gold:n(raw.gold),ownedOutfits:['sailor',...(Array.isArray(raw.ownedOutfits)?raw.ownedOutfits.filter(id=>OUTFITS.some(x=>x.id===id)&&id!=='sailor'):[])],ownedDyes:['original',...(Array.isArray(raw.ownedDyes)?raw.ownedDyes.filter(id=>DYES.some(x=>x.id===id)&&id!=='original'):[])],outfit:'sailor',dye:'original',progress:raw.progress&&typeof raw.progress==='object'?raw.progress:{},earned:raw.earned&&typeof raw.earned==='object'?raw.earned:{},daily:typeof raw.daily==='string'?raw.daily:'',bonusDay:typeof raw.bonusDay==='string'?raw.bonusDay:'',bonusCount:n(raw.bonusCount,4)};
 if(this.data.ownedOutfits.includes(raw.outfit))this.data.outfit=raw.outfit;if(this.data.ownedDyes.includes(raw.dye))this.data.dye=raw.dye;if(!hadSave)try{this.store.setItem(SAVE_KEY,JSON.stringify(this.data))}catch{}}
 save(){try{this.store.setItem(SAVE_KEY,JSON.stringify(this.data))}catch{}this.notify(this.snapshot())}
 balance(){return this.data.gold}
 snapshot(){return JSON.parse(JSON.stringify(this.data))}
 current(){return styleFor(this.data.outfit,this.data.dye)}
 adjust(delta,reason='game',game='club'){if(!Number.isSafeInteger(delta)||Math.abs(delta)>50000||delta===0)return delta===0;if(this.data.gold+delta<0||this.data.gold+delta>99999999)return false;this.data.gold+=delta;if(delta>0&&game!=='club')this.data.earned[game]=n(n(this.data.earned[game])+delta);this.save();return true}
 item(kind,id){return (kind==='outfit'?OUTFITS:kind==='dye'?DYES:[]).find(x=>x.id===id)}
 list(kind){return kind==='outfit'?this.data.ownedOutfits:kind==='dye'?this.data.ownedDyes:[]}
 owns(kind,id){return this.list(kind).includes(id)}
 equip(kind,id){if(!this.item(kind,id)||!this.owns(kind,id))return false;this.data[kind]=id;this.save();return true}
 buy(kind,id){let item=this.item(kind,id);if(!item||this.owns(kind,id)||this.balance()<item.price)return false;this.data.gold-=item.price;this.list(kind).push(id);this.data[kind]=id;this.save();return true}
 adProgress(kind,id){return n(this.data.progress[kind+':'+id],this.item(kind,id)?.ads||0)}
 earnedAd(kind,id){let item=this.item(kind,id);if(!item||this.owns(kind,id)||!item.ads)return false;const key=kind+':'+id;this.data.progress[key]=Math.min(item.ads,this.adProgress(kind,id)+1);if(this.data.progress[key]===item.ads){this.list(kind).push(id);this.data[kind]=id}this.save();return true}
 dateKey(){let d=new Date();return d.getFullYear()+'-'+(d.getMonth()+1)+'-'+d.getDate()}
 dailyAvailable(){return this.data.daily!==this.dateKey()}
 collectDaily(){if(!this.dailyAvailable())return false;this.data.daily=this.dateKey();this.data.gold=n(this.data.gold+120);this.save();return true}
 bonusAvailable(){return this.data.bonusDay!==this.dateKey()||this.data.bonusCount<4}
 collectBonus(){if(!this.bonusAvailable())return false;if(this.data.bonusDay!==this.dateKey()){this.data.bonusDay=this.dateKey();this.data.bonusCount=0}this.data.bonusCount++;this.data.gold=n(this.data.gold+100);this.save();return true}
}
