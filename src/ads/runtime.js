import {Capacitor} from '@capacitor/core';
import {AdMob} from '@capacitor-community/admob';
import {ClubAdsBroker} from './broker.js';
const native=Capacitor.isNativePlatform()&&Capacitor.getPlatform()==='android';
const test=!Capacitor.isNativePlatform()&&new URLSearchParams(location.search).get('testads')==='1';
function preview(kind){return new Promise(resolve=>{
 const d=document.createElement('dialog');d.className='club-ad-preview';d.innerHTML='<h2>WEB TEST · NO REAL AD</h2><p>'+ (kind==='interstitial'?'Interstitial test':'Reward test')+'</p><progress max="1" value="0"></progress><button type="button">İptal / Cancel</button>';document.body.append(d);d.showModal();
 let complete=false,timer;const finish=b=>{if(complete)return;complete=true;clearTimeout(timer);d.close();d.remove();resolve(b)};d.querySelector('button').onclick=()=>finish(false);d.oncancel=e=>{e.preventDefault();finish(false)};requestAnimationFrame(()=>d.querySelector('progress').value=1);timer=setTimeout(()=>finish(true),1200)
})}
export const broker=new ClubAdsBroker(AdMob,{native,test,preview,onBanner:h=>document.documentElement.style.setProperty('--club-banner-height',h+'px'),onPrivacy:required=>{const b=document.getElementById('club-privacy');if(b)b.hidden=!required}});
export const isAndroid=native;
export {iap,PRODUCT} from './purchase.js';
