/* Collection runtime: one shared sound preference, quick start and independent game saves. */
(function(){
 const id=document.currentScript?.dataset.game;if(!id)return;const prefix='arcadeclub:game:'+id+':';
 const embedded=window.parent!==window;let settings={sound:0,language:'tr'},api=null,started=false;
 try{const ns=window.parent.localStorage;settings.sound=Number(ns.getItem('arcadeclub:sound'))||0;settings.language=ns.getItem('arcadeclub:language')||window.parent.document.documentElement.lang||'tr'}catch{}
 function wrap(store,prop){
  if(!store)return;const get=store.getItem.bind(store),set=store.setItem.bind(store),remove=store.removeItem.bind(store),key=store.key.bind(store);
  const keys=()=>Array.from({length:store.length},(_,i)=>key(i)).filter(k=>k?.startsWith(prefix));
  const methods={getItem:k=>get(prefix+String(k)),setItem:(k,v)=>set(prefix+String(k),String(v)),removeItem:k=>remove(prefix+String(k)),clear:()=>keys().forEach(remove),key:i=>keys()[Number(i)]?.slice(prefix.length)??null};
  const proxy=new Proxy({}, {get:(_,k)=>k==='length'?keys().length:k in methods?methods[k]:typeof k==='string'?(get(prefix+k)??undefined):undefined,set:(_,k,v)=>{set(prefix+String(k),String(v));return true},deleteProperty:(_,k)=>{remove(prefix+String(k));return true},ownKeys:()=>keys().map(k=>k.slice(prefix.length)),getOwnPropertyDescriptor:(_,k)=>({configurable:true,enumerable:true,value:get(prefix+String(k))})});
  try{Object.defineProperty(window,prop,{value:proxy,configurable:true})}catch{}
 }
 try{wrap(window.localStorage,'localStorage');wrap(window.sessionStorage,'sessionStorage')}catch{}
 const send=(type,fields={})=>{if(embedded)parent.postMessage({type,id,...fields},location.origin)};
 const common=(method,...args)=>{try{return embedded?parent.ClubAdsGateway?.call(window,method,...args):false}catch{return false}};
 const ads=Object.freeze(Object.fromEntries(['native','test','init','available','busy','warm','show','privacy','banner'].map(method=>[method,(...args)=>common(method,...args)])));
 const economy=(method,...args)=>{try{return embedded?parent.ClubEconomyGateway?.call(window,method,...args):false}catch{return false}};
 const audio=(method,...args)=>{try{return embedded?parent.ClubAudioGateway?.call(window,method,...args):false}catch{return false}};
 const wallet=Object.freeze({balance:()=>Number(economy('balance'))||0,adjust:(delta,reason)=>economy('adjust',delta,reason)===true});
 const cosmetics=Object.freeze({current:()=>economy('style')||null});
 window.Club={ads,wallet,cosmetics,enabled:embedded,settings,sfx:(name,vol=1,rate=1)=>audio('sfx',name,vol,rate)===true,musicRate:rate=>audio('musicRate',rate),get started(){return started},bind(callbacks){api=callbacks;api.sound?.(settings.sound)},ready(){started=true;send('club:ready')},error(message){send('club:error',{message:String(message)})},exit(){send('club:exit')},get api(){return api}};
 if(embedded){document.documentElement.classList.add('club-embedded');document.addEventListener('DOMContentLoaded',()=>document.body.classList.add('club-embedded'));const style=document.createElement('link');style.rel='stylesheet';style.href='../../club-game.css';document.head?.append(style);if(!document.head)document.addEventListener('DOMContentLoaded',()=>document.head.append(style));}
 const contexts=new Set();
 for(const key of ['AudioContext','webkitAudioContext']){try{const Native=window[key];if(!Native)continue;window[key]=class extends Native{constructor(...a){super(...a);contexts.add(this)}}}catch{}}
 function silence(){document.querySelectorAll('audio,video').forEach(a=>{try{a.pause()}catch{}});contexts.forEach(a=>a.suspend?.().catch(()=>{}));}
 addEventListener('message',e=>{if(e.source!==parent||e.origin!==location.origin)return;if(e.data?.type==='club:stop'){silence();api?.stop?.()}if(e.data?.type==='club:pause'){api?.pause?.();silence()}if(e.data?.type==='club:resume'){api?.resume?.();api?.sound?.(settings.sound);if(!document.hidden&&settings.sound!==2){api?.unlock?.();contexts.forEach(c=>c.resume?.().catch(()=>{}))}}if(e.data?.type==='club:sound'&&[0,1,2].includes(e.data.mode)){settings.sound=e.data.mode;api?.sound?.(settings.sound)}});
 addEventListener('pagehide',silence);document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 if(embedded){const unlockAll=()=>{audio('unlock');api?.unlock?.()};document.addEventListener('pointerdown',unlockAll,{passive:true});document.addEventListener('keydown',unlockAll,{passive:true});try{Element.prototype.requestFullscreen=function(){send('club:fullscreen');return Promise.resolve()}}catch{};try{document.exitFullscreen=function(){send('club:fullscreen');return Promise.resolve()}}catch{}}
})();
