// Collection copy: all ads go through the root Android SDK, never a child SDK or child IDs.
import {AD_CONFIG} from './config.js';
const common=()=>window.Club?.ads;
class AdsManager{
 constructor(){this.busy=false;this.audio=null;this.initialized=false;this.ready=new Proxy({}, {get:(_,kind)=>!!common()?.available(kind)});this.webTest=false}
 async init(audio){this.audio=audio;this.initialized=true;this.webTest=common()?.test()===true;return common()?.init()}
 async _show(kind){if(this.busy||!common())return false;this.busy=true;const ctx=this.audio?.ctx;
 try{this.audio?.block?.('ad',true);await ctx?.suspend?.();return await common().show(kind,{gap:AD_CONFIG.interstitialCooldown,quiet:AD_CONFIG.afterRewardQuiet})===true}catch{return false}finally{this.busy=false;this.audio?.block?.('ad',false);if(!document.hidden)try{await ctx?.resume?.()}catch{}}}
 maybeInterstitial(){return this._show('interstitial')}
 showRewarded(){return this._show('rewarded')}
 showRewardedInterstitial(){return this._show('rewardedInterstitial')}
 privacy(){return common()?.privacy()}
 get allowed(){return !!common()?.available('rewarded')}
 get privacyRequired(){return false}
}
export const ads=new AdsManager();
