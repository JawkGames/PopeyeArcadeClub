// Günün oyunu: her 24 saatlik dönemde bir oyun ücretsiz, diğerleri ödüllü reklamla dönem sonuna kadar açılır.
// Dönem, oyuncunun uygulamayı ilk açtığı andan başlar (ör. ilk açılış 14:20 → her gün 14:20'de yenilenir).
export const DAILY_KEY='arcadeclub:daily:v1';
export const DAY_MS=24*3600*1000;
export class DailyGames{
 constructor(store,ids,{now=()=>Date.now(),random=Math.random}={}){
  this.store=store;this.ids=[...ids];this.now=now;this.random=random;let raw={};
  try{raw=JSON.parse(store.getItem(DAILY_KEY)||'{}')||{}}catch{}
  const t=this.now();
  this.data={anchor:Number.isFinite(raw.anchor)&&raw.anchor<=t?raw.anchor:t,period:Number.isInteger(raw.period)?raw.period:-1,game:this.ids.includes(raw.game)?raw.game:null,prev:this.ids.includes(raw.prev)?raw.prev:null,seen:Number.isInteger(raw.seen)?raw.seen:-1,unlocks:raw.unlocks&&typeof raw.unlocks==='object'?raw.unlocks:{}};
  this.refresh();
 }
 save(){try{this.store.setItem(DAILY_KEY,JSON.stringify(this.data))}catch{}}
 periodAt(t=this.now()){return Math.max(0,Math.floor((t-this.data.anchor)/DAY_MS))}
 endsAt(){return this.data.anchor+(this.data.period+1)*DAY_MS}
 // Dönem değiştiyse yeni günün oyununu seçer (bir önceki günün oyunu tekrar gelmez). Değişti mi döner.
 refresh(){
  const p=this.periodAt();if(p===this.data.period&&this.data.game)return false;
  const prev=this.data.game,pool=this.ids.filter(id=>id!==prev),list=pool.length?pool:this.ids;
  this.data.prev=prev;this.data.game=list[Math.min(list.length-1,Math.floor(this.random()*list.length))];this.data.period=p;
  const t=this.now();for(const [id,until] of Object.entries(this.data.unlocks))if(!(until>t))delete this.data.unlocks[id];
  this.save();return true
 }
 game(){this.refresh();return this.data.game}
 isDaily(id){return this.game()===id}
 unlockedUntil(id){this.refresh();return this.data.unlocks[id]>this.now()?this.data.unlocks[id]:0}
 isOpen(id){return this.isDaily(id)||this.unlockedUntil(id)>0}
 // Reklamla açılan oyun, günün oyunu değişene kadar açık kalır.
 unlock(id){if(!this.ids.includes(id))return false;this.refresh();this.data.unlocks[id]=this.endsAt();this.save();return true}
 left(){return Math.max(0,this.endsAt()-this.now())}
 needsReveal(){this.refresh();return this.data.seen!==this.data.period}
 markSeen(){this.data.seen=this.data.period;this.save()}
}
