import {broker,isAndroid,iap} from './club-ads.js';
import CATALOG from './catalog.js';
import HOW from './how-to.js';
import {Economy,OUTFITS,DYES,styleFor} from './economy.js';
import {clubAudio} from './club-audio.js';
import {DailyGames} from './daily-game.js';
const $=id=>document.getElementById(id);
const t={tr:{play:'OYNA',tag:'20 oyun, tek liman!',welcome:'LİMANA HOŞ GELDİN!',choose:'Oyununu seç',summary:'20 oyun · Spor, arcade ve bulmaca',note:'Bütün oyunlar bu koleksiyonun içinde.',all:'Tümü',sport:'Spor',arcade:'Arcade',puzzle:'Bulmaca',back:'Oyunlar',loading:'Oyun yükleniyor…',cancel:'İptal',error:'Oyun yüklenemedi. Geri dönüp tekrar dene.',rotate:'↻ Telefonunu yatay çevirerek daha rahat oynayabilirsin.',resume:'Devam',recent:'Son oynanan',dailyTag:'GÜNÜN OYUNU',today:'Günün oyunu',revealTitle:'Günün Oyunu',revealSub:'Bugün ücretsiz açılan oyun seçiliyor…',revealNote:'Bu oyun bugün ücretsiz! Diğer oyunları kısa bir reklamla açabilirsin.',lockText:'Bu oyun kilitli. Kısa bir reklam izle, yeni günün oyunu gelene kadar açık kalsın.',lockWatch:'Reklam izle, aç',lockToday:'Günün oyununu oyna',close:'Kapat',hr:'sa',min:'dk',renews:'Yenilenmesine',buyAll:'⭐ Tüm oyunları aç',buyNote:'Tek seferlik ödeme. Bütün oyunlar kalıcı açılır, reklamlar kalkar.',restore:'Satın alımı geri yükle',bought:'Teşekkürler! Tüm oyunlar açıldı.',buyFail:'Satın alma tamamlanamadı.',buyNone:'Satın alma bulunamadı.',buyWeb:'Satın alma yalnız Play Store sürümünde çalışır.',waiting:'Bekleniyor…'},en:{play:'PLAY',tag:'20 games, one harbor!',welcome:'WELCOME TO THE HARBOR!',choose:'Choose your game',summary:'20 games · Sports, arcade and puzzles',note:'All games are included in this collection.',all:'All',sport:'Sports',arcade:'Arcade',puzzle:'Puzzles',back:'Games',loading:'Loading game…',cancel:'Cancel',error:'Unable to load. Go back and try again.',rotate:'↻ Turn your phone sideways for a bigger play area.',resume:'Resume',recent:'Last played',dailyTag:'GAME OF THE DAY',today:'Game of the day',revealTitle:'Game of the Day',revealSub:'Picking today\'s free game…',revealNote:'This game is free today! Unlock the others with a short ad.',lockText:'This game is locked. Watch a short ad to keep it open until the next game of the day.',lockWatch:'Watch ad to unlock',lockToday:'Play the game of the day',close:'Close',hr:'h',min:'min',renews:'Renews in',buyAll:'⭐ Unlock all games',buyNote:'One-time payment. Every game stays open for good, ads are removed.',restore:'Restore purchase',bought:'Thank you! All games unlocked.',buyFail:'Purchase not completed.',buyNone:'No purchase found.',buyWeb:'Purchases work only in the Play Store version.',waiting:'Please wait…'}};
let sound=0;try{sound=Number(localStorage.getItem('arcadeclub:sound'))||0}catch{}if(![0,1,2].includes(sound))sound=0;clubAudio.setMode(sound);let lang='tr',category='all',current=null,frame=null,loadTimer=null,launch=0,view='boot';try{lang=localStorage.getItem('arcadeclub:language')||(/tr/i.test(navigator.language)?'tr':'en')}catch{}if(!t[lang])lang='en';
const banner=owner=>broker.banner(iap.owned?null:owner);
const economy=new Economy(localStorage,()=>paintGold());
const daily=new DailyGames(localStorage,CATALOG.map(g=>g.id));
const canPlay=id=>iap.owned||daily.isOpen(id);
let paused=false,shopBusy=false,shopKind='outfit',selected='sailor',wardrobeModule=null;
const ui={
 tr:{gold:'Altın',shop:'Kostüm Mağazası',daily:'Günlük Hazine',costumes:'Kostümler',colors:'Renkler',equip:'Giy',equipped:'Giyildi',owned:'Sende var',locked:'Kilitli',watch:'Reklam izle',noGold:'Yeterli altın yok. Oyunlardan altın kazanabilirsin.',adFailed:'Reklam hazır değil veya tamamlanmadı.',claimed:'Ödül alındı!',free:'Ücretsiz +120 altın',bonus:'Reklam izle +100 altın',already:'Bugün aldın',pause:'Duraklatıldı',start:'OYNA',goal:'Oyun nasıl oynanır?',preview:'Kostümü deneyebilirsin. Alınca tüm oyunlarda giyilir.',exitAsk:'Oyundan çıkılsın mı?',yes:'Evet',no:'Hayır'},
 en:{gold:'Gold',shop:'Wardrobe',daily:'Daily Treasure',costumes:'Outfits',colors:'Colors',equip:'Equip',equipped:'Equipped',owned:'Owned',locked:'Locked',watch:'Watch ad',noGold:'Not enough gold. Earn more by playing games.',adFailed:'Ad unavailable or not completed.',claimed:'Reward collected!',free:'Free +120 gold',bonus:'Watch ad +100 gold',already:'Claimed today',pause:'Paused',start:'PLAY',goal:'How to play',preview:'Preview any outfit. Unlock it to wear it in every game.',exitAsk:'Leave the game?',yes:'Yes',no:'No'}
};
const u=()=>ui[lang];
function imgIcon(icon){let img=document.createElement('img');img.src='assets/ui/'+icon+'.webp';img.alt='';img.draggable=false;return img}
function paintGold(){for(let key of ['gold-count','play-gold','shop-gold'])if($(key))$(key).textContent=economy.balance().toLocaleString(lang==='tr'?'tr-TR':'en-US');if($('gold-label'))$('gold-label').textContent=u().gold}
function showAd(kind,meta){clubAudio.setBlocked('ad',true);const r=broker.show(kind,meta);if(r&&typeof r.then==='function')return r.finally(()=>clubAudio.setBlocked('ad',false));clubAudio.setBlocked('ad',false);return r}
window.ClubEconomyGateway=Object.freeze({call(source,method,...args){if(source!==frame?.contentWindow||!current)return false;if(method==='balance')return economy.balance();if(method==='style')return economy.current();if(method==='adjust')return economy.adjust(args[0],String(args[1]||'game').slice(0,80),current.id);return false}});
window.ClubAudioGateway=Object.freeze({call(source,method,...args){if(source!==frame?.contentWindow||!current)return false;if(method==='sfx')return clubAudio.gameSfx(current.id,String(args[0]||''),args[1]??1,args[2]??1);if(method==='unlock'){clubAudio.unlock();return true}if(method==='musicRate'){clubAudio.setMusicRate(args[0]);return true}return false}});
window.ClubAdsGateway=Object.freeze({
 call(source,method,...args){if(source!==frame?.contentWindow)return false;
  switch(method){case 'native':return isAndroid;case 'test':return broker.test;case 'init':return broker.init();
   case 'available':return iap.owned&&args[0]==='interstitial'?false:broker.available(args[0]);case 'busy':return broker.busy();case 'warm':return broker.warm(args[0]);
   case 'show':return iap.owned&&args[0]==='interstitial'?false:showAd(args[0],args[1]);case 'privacy':return broker.privacy();
   case 'banner':return false;default:return false}
 }
});
const words=()=>t[lang];const name=g=>g[lang];const byId=id=>CATALOG.find(g=>g.id===id);
const soundNames={tr:['Müzik ve efekt','Yalnız efekt','Tamamen sessiz'],en:['Music and effects','Effects only','Silent']};
const icons=['music','effects','mute'];
function paintSound(){for(const id of ['club-sound','play-sound']){const el=$(id);if(!el)continue;el.replaceChildren(imgIcon(icons[sound]));el.dataset.mode=String(sound);el.title=soundNames[lang][sound];el.setAttribute('aria-label',soundNames[lang][sound])}}
function soundCycle(){sound=(sound+1)%3;try{localStorage.setItem('arcadeclub:sound',String(sound))}catch{}paintSound();clubAudio.setMode(sound);if(sound!==2)clubAudio.ui('soft');frame?.contentWindow?.postMessage({type:'club:sound',mode:sound},location.origin)}
function render(){document.documentElement.lang=lang;paintSound();paintGold();const a=words();$('shop-label').textContent=u().shop;$('gift-label').textContent=u().daily;$('pause-title').textContent=u().pause;$('game-start').querySelector('span').textContent=u().start;$('game-resume').querySelector('span').textContent=a.resume;$('pause-home').querySelector('span').textContent=a.back;$('exit-title').textContent=u().exitAsk;$('exit-yes').querySelector('span').textContent=u().yes;$('exit-no').querySelector('span').textContent=u().no;$('tagline').textContent=a.tag;$('enter').innerHTML='<span>▶</span> '+a.play;$('welcome').textContent=a.welcome;$('choose').textContent=a.choose;$('summary').textContent=a.summary;$('note').textContent=a.note;$('introLang').textContent=$('lang').textContent='🌐 '+lang.toUpperCase();$('back').querySelector('span').textContent=a.back;$('cancel').textContent=a.cancel;$('rotate-hint').textContent=a.rotate;if(current)$('play-title').textContent=name(current);$('filters').replaceChildren();for(const c of ['all','sport','arcade','puzzle']){const b=document.createElement('button');b.type='button';b.textContent=a[c];b.dataset.cat=c;b.className=c===category?'active':'';b.setAttribute('aria-pressed',String(c===category));b.onclick=()=>{clubAudio.ui('soft');category=c;render()};$('filters').append(b)}const grid=$('games');grid.replaceChildren();for(const g of CATALOG.filter(x=>category==='all'||x.category===category)){const b=document.createElement('button');b.className='game-card';b.dataset.game=g.id;b.setAttribute('aria-label',name(g)+' '+g.mode.toUpperCase());const img=document.createElement('img');img.src='assets/icons/'+g.id+'.webp';img.alt='';img.width=180;img.height=180;const art=document.createElement('div');art.className='card-art';art.append(img);b.append(art);const n=document.createElement('span');n.className='game-name';n.textContent=name(g);b.append(n);const badge=document.createElement('span');badge.className='badge';badge.textContent=g.mode.toUpperCase()+' • '+a[g.category];b.append(badge);const arrow=document.createElement('span');arrow.className='play-arrow';arrow.setAttribute('aria-hidden','true');arrow.append(imgIcon('play'));b.append(arrow);const lock=document.createElement('span');lock.className='lock-tag';b.append(lock);b.onclick=()=>{if(canPlay(g.id)){clubAudio.ui('open');openGame(g.id)}else lockAsk(g.id)};grid.append(b)}paintLocks()}
function show(id){for(const k of ['intro','catalog','player','boot'])$(k).hidden=id!==k;view=id;if(id==='catalog'){broker.init();banner('catalog');clubAudio.setPaused(false);clubAudio.setTrack('home');paintLocks();setTimeout(maybeReveal,300)}else if(id==='intro'){banner(null);clubAudio.setPaused(false);clubAudio.setTrack('home')}else banner(null)}
function fullscreen(){if(document.fullscreenElement){document.exitFullscreen?.().catch(()=>{});return}document.documentElement.requestFullscreen?.().catch(()=>{})}
function exitGame({pop=false}={}){if(broker.busy())return;paused=false;askPaused=false;$('pause-overlay').hidden=true;$('exit-confirm').hidden=true;$('game-intro').hidden=true;$('club-pause').disabled=true;launch++;clearTimeout(loadTimer);if(frame){try{frame.contentWindow?.postMessage({type:'club:stop'},location.origin);frame.contentWindow?.dispatchEvent(new Event('blur'));}catch{}frame.remove();frame=null}current=null;$('game-loading').hidden=true;$('rotate-hint').hidden=true;show('catalog');if(!pop){history.replaceState({club:'catalog'},'',location.pathname+location.search)}}
function openGame(id,{pop=false}={}){
 if(broker.busy())return;const g=byId(id);if(!g)return;if(!canPlay(id)){if(current||frame)exitGame({pop:true});else if(view!=='catalog')show('catalog');if(!pop)history.replaceState({club:'catalog'},'',location.pathname+location.search);lockAsk(id);return}if(current||frame)exitGame({pop:true});
 current=g;paused=false;show('player');clubAudio.setPaused(false);clubAudio.setTrack(id);$('play-title').textContent=name(g);$('rotate-hint').hidden=g.orientation!=='landscape';
 $('game-intro').hidden=true;$('game-loading').hidden=true;$('pause-overlay').hidden=true;$('club-pause').disabled=true;
 $('intro-game-art').src='assets/icons/'+id+'.webp';$('intro-game-name').textContent=name(g);$('intro-type').textContent=words()[g.category]+' · 3D';$('intro-game-how').textContent=HOW[id]?.[lang]||u().goal;
 if(!pop)history.pushState({club:'game',id},'','#'+encodeURIComponent(id));
 startGame()
}
function startGame(){
 if(!current||frame||broker.busy())return;const g=current,id=g.id,ticket=++launch;
 $('game-intro').hidden=true;$('game-art').src='assets/icons/'+id+'.webp';$('game-load-text').textContent=words().loading;$('game-loading').hidden=false;
 try{localStorage.setItem('arcadeclub:last',id)}catch{}
 const f=document.createElement('iframe');f.className='game-frame '+g.orientation;f.title='Popeye '+name(g);f.setAttribute('allow','fullscreen; autoplay');f.setAttribute('allowfullscreen','');f.src='games/'+id+'/'+g.entry;frame=f;
 f.addEventListener('load',()=>{if(ticket!==launch)return;try{if(!f.contentDocument||!f.contentDocument.querySelector('script'))throw Error('invalid entry');f.focus()}catch{$('game-load-text').textContent=words().error}});
 f.addEventListener('error',()=>{if(ticket===launch)$('game-load-text').textContent=words().error});$('frame-slot').replaceChildren(f);loadTimer=setTimeout(()=>{if(ticket===launch&&!$('game-loading').hidden)$('game-load-text').textContent=words().error},45000)
}
function setPause(on){
 if(!frame||broker.busy()||$('club-pause').disabled||!$('exit-confirm').hidden)return;
 const api=frame.contentWindow?.Club?.api;if(!api)return;
 let status=api.status?.()?.state;
 if(on&&!['play','playing','intro','pause','paused','dying'].includes(status))return;
 paused=on;clubAudio.setPaused(on);clubAudio.ui(on?'back':'click');$('pause-overlay').hidden=!on;$('club-pause').replaceChildren(imgIcon(on?'play':'pause'));$('club-pause').setAttribute('aria-label',on?words().resume:u().pause);
 frame.contentWindow.postMessage({type:on?'club:pause':'club:resume'},location.origin);
 if(!on)frame.focus();
}
let askPaused=false;
function askExit(){
 if(broker.busy())return;if(!frame||$('club-pause').disabled){clubAudio.ui('back');exitGame();return}
 if(!$('exit-confirm').hidden)return;askPaused=!paused;clubAudio.ui('soft');clubAudio.setPaused(true);
 if(askPaused)frame.contentWindow?.postMessage({type:'club:pause'},location.origin);
 $('exit-confirm').hidden=false;$('exit-no').focus()
}
function cancelExit(){
 if($('exit-confirm').hidden)return;$('exit-confirm').hidden=true;clubAudio.ui('click');
 if(askPaused&&frame){clubAudio.setPaused(false);frame.contentWindow?.postMessage({type:'club:resume'},location.origin);frame.focus()}askPaused=false
}
function selectedItem(){return economy.item(shopKind,selected)}
let previewSeq=0;
async function preview(){const version=++previewSeq;const state=economy.snapshot(),style=styleFor(shopKind==='outfit'?selected:state.outfit,shopKind==='dye'?selected:state.dye);try{wardrobeModule??=await import('./club3d/wardrobe.js');if(version!==previewSeq||!$('shop').open)return;await wardrobeModule.showWardrobe($('wardrobe-preview'),style)}catch{if(version===previewSeq&&$('shop').open)$('wardrobe-preview').textContent='3D önizleme yüklenemedi'}}
function shopRender(message=''){
 const state=economy.snapshot(),list=shopKind==='outfit'?OUTFITS:DYES,item=selectedItem();if(!item)return;
 $('shop-title').textContent=u().shop;$('tab-outfits').querySelector('span').textContent=u().costumes;$('tab-dyes').querySelector('span').textContent=u().colors;$('tab-outfits').classList.toggle('active',shopKind==='outfit');$('tab-dyes').classList.toggle('active',shopKind==='dye');
 $('shop-grid').replaceChildren();for(const entry of list){let b=document.createElement('button');b.className='shop-card'+(selected===entry.id?' selected':'');b.dataset.item=entry.id;if(shopKind==='dye'){let sw=document.createElement('span');sw.className='swatch';sw.style.background=entry.color||'#2767a0';b.append(sw)}else b.append(imgIcon('wardrobe'));let text=document.createElement('span');text.textContent=entry[lang];let small=document.createElement('small');small.textContent=state[shopKind]===entry.id?u().equipped:economy.owns(shopKind,entry.id)?u().owned:entry.price+' '+u().gold;text.append(small);b.append(text);b.onclick=()=>{if(!shopBusy){clubAudio.ui('soft');selected=entry.id;shopRender()}};$('shop-grid').append(b)}
 $('item-title').textContent=item[lang];$('shop-status').textContent=message||u().preview;const owns=economy.owns(shopKind,item.id),equipped=state[shopKind]===item.id;
 $('buy-gold').hidden=owns;$('buy-ad').hidden=owns||!item.ads;$('equip-item').hidden=!owns;$('buy-gold').disabled=shopBusy||economy.balance()<item.price;$('buy-ad').disabled=shopBusy;$('equip-item').disabled=shopBusy||equipped;
 $('buy-gold').querySelector('span').textContent=item.price+' '+u().gold;$('buy-ad').querySelector('span').textContent=u().watch+' '+economy.adProgress(shopKind,item.id)+'/'+item.ads;$('equip-item').querySelector('span').textContent=equipped?u().equipped:u().equip;paintGold();preview()
}
function openShop(){if(broker.busy())return;clubAudio.ui('open');banner(null);shopKind='outfit';selected=economy.snapshot().outfit;$('shop').showModal();shopRender()}
function closeShop(){if(shopBusy)return;clubAudio.ui('back');$('shop').close()}
async function watchShop(){if(shopBusy||!selectedItem()||economy.owns(shopKind,selected))return;let kind=shopKind,id=selected;shopBusy=true;shopRender();let ok=await Promise.resolve(showAd('rewarded')).catch(()=>false);if(ok){economy.earnedAd(kind,id);clubAudio.ui('coin')}else clubAudio.ui('error');shopBusy=false;shopRender(ok?u().claimed:u().adFailed)}
function dailyRender(message=''){ $('daily-title').textContent=u().daily;$('daily-status').textContent=message||u().preview;$('daily-free').querySelector('span').textContent=economy.dailyAvailable()?u().free:u().already;$('daily-free').disabled=shopBusy||!economy.dailyAvailable();$('daily-ad').querySelector('span').textContent=u().bonus;$('daily-ad').disabled=shopBusy||!economy.bonusAvailable() }
$('shop-open').onclick=openShop;$('shop-close').onclick=closeShop;$('shop').addEventListener('close',()=>{previewSeq++;wardrobeModule?.closeWardrobe();if(view==='catalog')banner('catalog')});$('shop').addEventListener('cancel',e=>{if(shopBusy)e.preventDefault()});
$('tab-outfits').onclick=()=>{if(!shopBusy){clubAudio.ui('soft');shopKind='outfit';selected=economy.snapshot().outfit;shopRender()}};$('tab-dyes').onclick=()=>{if(!shopBusy){clubAudio.ui('soft');shopKind='dye';selected=economy.snapshot().dye;shopRender()}};
$('buy-gold').onclick=()=>{if(!shopBusy){const ok=economy.buy(shopKind,selected);clubAudio.ui(ok?'buy':'error');shopRender(ok?u().claimed:u().noGold)}};$('equip-item').onclick=()=>{if(!shopBusy&&economy.equip(shopKind,selected)){clubAudio.ui('chime');shopRender(u().equipped)}};$('buy-ad').onclick=watchShop;
$('gift-open').onclick=()=>{if(!broker.busy()){clubAudio.ui('open');banner(null);$('daily').showModal();dailyRender()}};$('daily-close').onclick=()=>{if(!shopBusy){clubAudio.ui('back');$('daily').close()}};$('daily').addEventListener('close',()=>{if(view==='catalog')banner('catalog')});$('daily').addEventListener('cancel',e=>{if(shopBusy)e.preventDefault()});$('daily-free').onclick=()=>{if(!shopBusy&&economy.collectDaily()){clubAudio.ui('daily');dailyRender(u().claimed)}};$('daily-ad').onclick=async()=>{if(shopBusy||!economy.bonusAvailable())return;shopBusy=true;dailyRender();let ok=await Promise.resolve(showAd('rewarded')).catch(()=>false);if(ok){economy.collectBonus();clubAudio.ui('daily')}else clubAudio.ui('error');shopBusy=false;dailyRender(ok?u().claimed:u().adFailed)};
$('game-start').onclick=startGame;$('club-pause').addEventListener('pointerdown',e=>e.preventDefault());$('club-pause').onclick=()=>setPause(!paused);$('game-resume').onclick=()=>setPause(false);$('pause-home').onclick=askExit;$('exit-yes').onclick=()=>{clubAudio.ui('back');exitGame()};$('exit-no').onclick=cancelExit;
addEventListener('message',e=>{if(e.origin!==location.origin||e.source!==frame?.contentWindow)return;if(e.data?.type==='club:fullscreen')fullscreen();if(e.data?.type==='club:exit')exitGame();if(e.data?.type==='club:ready'&&e.data.id===current?.id){clearTimeout(loadTimer);$('game-loading').hidden=true;$('club-pause').disabled=false;$('club-pause').replaceChildren(imgIcon('pause'));frame.focus();frame.contentWindow.postMessage({type:'club:sound',mode:sound},location.origin)}if(e.data?.type==='club:error')$('game-load-text').textContent=words().error;});
$('club-privacy').onclick=()=>broker.privacy();$('enter').onclick=()=>{clubAudio.ui('open');show('catalog');history.replaceState({club:'catalog'},'',location.pathname+location.search)};$('home').onclick=()=>{clubAudio.ui('back');show('intro')};$('back').onclick=askExit;$('cancel').onclick=()=>{clubAudio.ui('back');exitGame()};$('full').onclick=$('play-full').onclick=fullscreen;for(const k of ['club-sound','play-sound']){$(k).addEventListener('pointerdown',e=>e.preventDefault());$(k).onclick=soundCycle;}$('lang').onclick=$('introLang').onclick=()=>{clubAudio.ui('soft');$('languages').showModal()};$('closeLang').onclick=()=>{clubAudio.ui('back');$('languages').close()};document.querySelectorAll('[data-lang]').forEach(b=>b.onclick=()=>{clubAudio.ui('click');lang=b.dataset.lang;try{localStorage.setItem('arcadeclub:language',lang)}catch{}render();$('languages').close()});addEventListener('popstate',()=>{const id=decodeURIComponent(location.hash.slice(1));if(byId(id))openGame(id,{pop:true});else if(view==='player')exitGame({pop:true});else show('catalog')});addEventListener('keydown',e=>{if(e.key==='Escape'&&view==='player'&&!document.fullscreenElement){if(!$('exit-confirm').hidden)cancelExit();else if(frame)setPause(!paused);else exitGame()}if(e.key.toLowerCase()==='o'&&view!=='player')fullscreen()});
// Günün oyunu + reklamla açma (daily-game.js). Kilitli kart → reklam; günün oyunu ışıkla seçilir.
const anyDialog=()=>[...document.querySelectorAll('dialog')].some(d=>d.open);
function leftText(ms){const a=words(),h=ms/3600000;return h>=1?Math.ceil(h)+' '+a.hr:Math.max(1,Math.ceil(ms/60000))+' '+a.min}
function paintLocks(){
 const a=words(),left=leftText(daily.left()),today=daily.game(),tg=byId(today);
 for(const b of document.querySelectorAll('#games .game-card')){const id=b.dataset.game,tag=b.querySelector('.lock-tag'),isDaily=id===today,until=isDaily||iap.owned?0:daily.unlockedUntil(id),locked=!isDaily&&!until&&!iap.owned;
  b.classList.toggle('daily-pick',isDaily);b.classList.toggle('locked',locked);if(tag){tag.textContent=isDaily?'⭐ '+a.dailyTag:locked?'🔒 🎬':iap.owned?'':'⏳ '+left;tag.hidden=!tag.textContent}}
 const chip=$('today');if(chip&&tg){chip.textContent='⭐ '+a.today+': '+name(tg)+' · '+a.renews+' '+left;chip.onclick=()=>{clubAudio.ui('open');openGame(today)}}
}
let lockId=null,lockBusy=false;
function lockAsk(id){const g=byId(id);if(!g||broker.busy()||anyDialog())return;lockId=id;clubAudio.ui('soft');banner(null);lockRender();$('lock').showModal()}
function lockRender(message=''){const a=words(),g=byId(lockId);if(!g)return;$('lock-title').textContent=name(g);$('lock-art').src='assets/icons/'+g.id+'.webp';$('lock-text').textContent=a.lockText+' ('+leftText(daily.left())+')';$('lock-status').textContent=message;$('lock-watch').querySelector('span').textContent=a.lockWatch;$('lock-watch').disabled=lockBusy;$('lock-today').querySelector('span').textContent=a.lockToday+': '+name(byId(daily.game()));$('lock-today').disabled=lockBusy;$('lock-buy').querySelector('span').textContent=a.buyAll+' — '+(iap.price||'$1.99');$('lock-buy').disabled=lockBusy;$('lock-note').textContent=a.buyNote;$('lock-restore').textContent=a.restore;$('lock-restore').disabled=lockBusy}
async function lockWatch(){
 if(lockBusy||!lockId)return;const id=lockId;lockBusy=true;lockRender();
 // Tarayıcıda (test) gerçek reklam yok: ?testads=1 ile simülasyon, yoksa hemen açılır. Uygulamada ödül yalnız SDK "kazanıldı" + kapanışla verilir.
 let ok=!broker.native&&!broker.test?true:await Promise.resolve(showAd('rewarded')).catch(()=>false);
 lockBusy=false;if(!ok){clubAudio.ui('error');lockRender(u().adFailed);return}
 daily.unlock(id);clubAudio.ui('daily');$('lock').close();paintLocks();openGame(id)
}
$('lock-watch').onclick=lockWatch;$('lock-close').onclick=()=>{if(!lockBusy){clubAudio.ui('back');$('lock').close()}};$('lock-today').onclick=()=>{if(lockBusy)return;$('lock').close();clubAudio.ui('open');openGame(daily.game())};
$('lock').addEventListener('cancel',e=>{if(lockBusy)e.preventDefault()});$('lock').addEventListener('close',()=>{lockId=null;if(view==='catalog'){banner('catalog');setTimeout(maybeReveal,200)}});
async function lockBuy(restore=false){
 if(lockBusy)return;const a=words();lockBusy=true;lockRender(a.waiting);const r=restore?await iap.restore(false):await iap.buy();lockBusy=false;
 if(r==='ok'){clubAudio.ui('daily');const id=lockId;lockRender(a.bought);setTimeout(()=>{if($('lock').open)$('lock').close();if(id&&view==='catalog')openGame(id)},1100);return}
 clubAudio.ui('error');lockRender(r==='web'?a.buyWeb:r==='none'?a.buyNone:a.buyFail)
}
$('lock-buy').onclick=()=>lockBuy(false);$('lock-restore').onclick=()=>lockBuy(true);
iap.onChange(()=>{banner(null);if(view==='catalog')paintLocks()});iap.start().then(()=>{if(view==='catalog')paintLocks()});
let revealing=false,revealSkip=false;
async function maybeReveal(){
 if(revealing||iap.owned||view!=='catalog'||anyDialog()||!daily.needsReveal())return;revealing=true;revealSkip=false;
 const a=words(),target=daily.game(),grid=$('reveal-grid'),cells=CATALOG.map(g=>{const c=document.createElement('div');c.className='reveal-cell';c.dataset.game=g.id;const img=document.createElement('img');img.src='assets/icons/'+g.id+'.webp';img.alt='';img.draggable=false;c.append(img);return c});
 grid.replaceChildren(...cells);$('reveal-title').textContent=a.revealTitle;$('reveal-sub').textContent=a.revealSub;$('reveal-result').hidden=true;$('reveal-sub').hidden=false;banner(null);$('reveal').showModal();
 const n=cells.length,ti=CATALOG.findIndex(g=>g.id===target),start=Math.floor(Math.random()*n),steps=n+((ti-start+n)%n);
 for(let k=0;k<=steps;k++){if(revealSkip)break;cells.forEach(c=>c.classList.remove('lit'));cells[(start+k)%n].classList.add('lit');clubAudio.ui('soft',.35);const x=k/steps;await new Promise(r=>setTimeout(r,50+330*x*x*x))}
 cells.forEach(c=>c.classList.remove('lit'));cells[ti].classList.add('lit','won');daily.markSeen();clubAudio.ui('daily');
 $('reveal-sub').hidden=true;$('reveal-name').textContent=name(byId(target));$('reveal-note').textContent=a.revealNote;$('reveal-play').querySelector('span').textContent=a.play;$('reveal-close').querySelector('span').textContent=a.close;$('reveal-result').hidden=false;revealing=false;paintLocks()
}
$('reveal').addEventListener('click',()=>{if(revealing)revealSkip=true});$('reveal').addEventListener('cancel',e=>{if(revealing){e.preventDefault();revealSkip=true}});$('reveal').addEventListener('close',()=>{if(view==='catalog')banner('catalog')});
$('reveal-play').onclick=()=>{const id=daily.game();$('reveal').close();clubAudio.ui('open');openGame(id)};$('reveal-close').onclick=()=>{clubAudio.ui('back');$('reveal').close()};
setInterval(()=>{const changed=daily.refresh();if(view==='catalog'&&!revealing){paintLocks();if(changed)maybeReveal()}if(lockId&&$('lock').open&&!lockBusy)lockRender()},30000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&view==='catalog'){daily.refresh();paintLocks();maybeReveal()}});
async function boot(){render();let finished=0;const urls=['assets/splash.webp','assets/loading.webp','assets/icon.webp',...CATALOG.map(g=>'assets/icons/'+g.id+'.webp'),...['home','pause','play','music','effects','mute','coin','wardrobe','palette','ad','gift','close'].map(n=>'assets/ui/'+n+'.webp')];const progress=()=>{const p=Math.round(finished/urls.length*100);$('bar').style.width=p+'%';$('load-color').style.clipPath='inset(0 '+(100-p)+'% 0 0)';$('pct').textContent=p+'%';$('meter').setAttribute('aria-valuenow',p)};await Promise.allSettled(urls.map(url=>new Promise(resolve=>{const img=new Image;img.onload=img.onerror=()=>{finished++;progress();resolve()};img.src=url})));progress();const linked=byId(decodeURIComponent(location.hash.slice(1)));if(linked)openGame(linked.id,{pop:true});else show('intro')}
boot();
export {openGame,exitGame,CATALOG};
