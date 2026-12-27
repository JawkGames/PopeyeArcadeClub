/* Each installed mini-game has its own persistent save namespace, even in one WebView. */
(function(){
 const id=document.currentScript?.dataset.game;if(!id)return;const prefix='arcadeclub:game:'+id+':';
 function wrap(store,prop){
  if(!store)return;const get=store.getItem.bind(store),set=store.setItem.bind(store),remove=store.removeItem.bind(store),key=store.key.bind(store);
  const keys=()=>Array.from({length:store.length},(_,i)=>key(i)).filter(k=>k?.startsWith(prefix));
  const methods={getItem:k=>get(prefix+String(k)),setItem:(k,v)=>set(prefix+String(k),String(v)),removeItem:k=>remove(prefix+String(k)),clear:()=>keys().forEach(remove),key:i=>keys()[Number(i)]?.slice(prefix.length)??null};
  const proxy=new Proxy({}, {get:(_,k)=>k==='length'?keys().length:k in methods?methods[k]:typeof k==='string'?(get(prefix+k)??undefined):undefined,set:(_,k,v)=>{set(prefix+String(k),String(v));return true},deleteProperty:(_,k)=>{remove(prefix+String(k));return true},ownKeys:()=>keys().map(k=>k.slice(prefix.length)),getOwnPropertyDescriptor:(_,k)=>({configurable:true,enumerable:true,value:get(prefix+String(k))})});
  try{Object.defineProperty(window,prop,{value:proxy,configurable:true})}catch{}
 }
 try{wrap(window.localStorage,'localStorage');wrap(window.sessionStorage,'sessionStorage')}catch{}
 const contexts=new Set();
 for(const key of ['AudioContext','webkitAudioContext']){try{const Native=window[key];if(!Native)continue;window[key]=class extends Native{constructor(...a){super(...a);contexts.add(this)}}}catch{}}
 function silence(){document.querySelectorAll('audio,video').forEach(a=>{try{a.pause()}catch{}});contexts.forEach(a=>a.suspend?.().catch(()=>{}));}
 addEventListener('message',e=>{if(e.source===parent&&e.origin===location.origin&&e.data?.type==='club:stop')silence()});
 addEventListener('pagehide',silence);document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
 if(window.parent!==window){try{Element.prototype.requestFullscreen=function(){parent.postMessage({type:'club:fullscreen'},location.origin);return Promise.resolve()}}catch{};try{document.exitFullscreen=function(){parent.postMessage({type:'club:fullscreen'},location.origin);return Promise.resolve()}}catch{}}
})();
