import units from './units.json' with {type:'json'};
export {units};
const K={
 interstitial:{prepare:'prepareInterstitial',show:'showInterstitial',dismiss:'interstitialAdDismissed',fail:'interstitialAdFailedToShow'},
 rewarded:{prepare:'prepareRewardVideoAd',show:'showRewardVideoAd',dismiss:'onRewardedVideoAdDismissed',fail:'onRewardedVideoAdFailedToShow',earn:'onRewardedVideoAdReward'},
 rewardedInterstitial:{prepare:'prepareRewardInterstitialAd',show:'showRewardInterstitialAd',dismiss:'onRewardedInterstitialAdDismissed',fail:'onRewardedInterstitialAdFailedToShow',earn:'onRewardedInterstitialAdReward'}
};
const now=()=>Date.now();
export class ClubAdsBroker{
 constructor(plugin,{native=false,test=false,preview=async()=>false,onBanner=()=>{},onPrivacy=()=>{},timeout=150000}={}){
  Object.assign(this,{plugin,native,test,preview,onBanner,onPrivacy,timeout,allowed:false,initialized:false,initPromise:null,pending:null,ready:{},loading:{},quarantine:new Set(),lastShown:now(),lastReward:0,bannerOwner:null,bannerShown:false,bannerQueue:Promise.resolve(),bannerSuspend:false});
 }
 async init(){if(!this.native)return false;if(this.initPromise)return this.initPromise;this.initPromise=(async()=>{
  try{let info=await this.plugin.requestConsentInfo();if(info?.isConsentFormAvailable&&info.status==='REQUIRED')info=await this.plugin.showConsentForm();this.allowed=info?.canRequestAds===true;this.onPrivacy(info?.privacyOptionsRequirementStatus==='REQUIRED');if(!this.allowed)return false;
   await this.plugin.initialize({initializeForTesting:false});this.initialized=true;
   await this.plugin.addListener('bannerAdSizeChanged',v=>{if(this.bannerShown&&this.bannerOwner&&!this.bannerSuspend)this.onBanner(Math.max(0,Number(v?.height)||0))});
   await this.plugin.addListener('bannerAdFailedToLoad',()=>{this.bannerShown=false;this.onBanner(0)});
   for(const [kind,k] of Object.entries(K)){
    await this.plugin.addListener(k.dismiss,()=>this.finish(kind,true));
    await this.plugin.addListener(k.fail,()=>this.finish(kind,false,true));
    if(k.earn)await this.plugin.addListener(k.earn,()=>{if(this.pending?.kind===kind&&this.pending.resolve&&!this.pending.done)this.pending.earned=true});
   }
   for(const kind of Object.keys(K))this.warm(kind);
   return true;
  }catch{this.allowed=false;this.initialized=false;return false}
 })();return this.initPromise}
 available(kind){return !!K[kind]&&!this.quarantine.has(kind)&&(this.native?this.allowed&&this.initialized&&!!this.ready[kind]:this.test)}
 busy(){return !!this.pending}
 async warm(kind){if(!K[kind]||!this.native||!this.allowed||!this.initialized||this.ready[kind]||this.quarantine.has(kind))return;if(this.loading[kind])return this.loading[kind];const p=(async()=>{try{await this.plugin[K[kind].prepare]({adId:units[kind],isTesting:false,npa:true});this.ready[kind]=true}catch{this.ready[kind]=false}finally{delete this.loading[kind]}})();this.loading[kind]=p;return p}
 finish(kind,dismiss,failed=false){const p=this.pending;if(!p||p.kind!==kind||p.done||!p.resolve)return;p.done=true;clearTimeout(p.timer);const ok=dismiss&&(!K[kind].earn||p.earned);if(dismiss){this.lastShown=now();if(K[kind].earn)this.lastReward=now()}if(failed)this.quarantine.add(kind);p.resolve(ok)}
 async show(kind,policy={}){
  if(!K[kind]||this.pending||this.quarantine.has(kind))return false;
  if(kind==='interstitial'&&(now()-this.lastShown<Math.max(100,Number(policy?.gap)||0)*1000||now()-this.lastReward<Math.max(60,Number(policy?.quiet)||0)*1000))return false;
  if(!this.native){if(!this.test)return false;const p={kind};this.pending=p;try{return await this.preview(kind)}finally{this.pending=null}}
  const p={kind,earned:false,done:false};this.pending=p;
  try{if(!await this.init())return false;if(!this.ready[kind])await this.warm(kind);if(!this.ready[kind])return false;this.ready[kind]=false;
   this.bannerSuspend=true;await this.syncBanner();
   const result=new Promise(resolve=>{p.resolve=resolve;p.timer=setTimeout(()=>{this.quarantine.add(kind);this.finish(kind,false)},this.timeout)});
   try{Promise.resolve(this.plugin[K[kind].show]()).catch(()=>{if(this.pending===p)this.finish(kind,false,true)})}catch{this.finish(kind,false,true)}
   return await result;
  }finally{clearTimeout(p.timer);if(this.pending===p)this.pending=null;this.bannerSuspend=false;this.syncBanner();if(!this.quarantine.has(kind))this.warm(kind)}
 }
 async privacy(){if(!this.native||this.pending)return false;try{await this.init();await this.plugin.showPrivacyOptionsForm();const c=await this.plugin.requestConsentInfo();this.allowed=c?.canRequestAds===true;this.onPrivacy(c?.privacyOptionsRequirementStatus==='REQUIRED');if(!this.allowed){this.ready={};this.bannerOwner=null;await this.syncBanner()}else if(!this.initialized){this.initPromise=null;await this.init()}else for(const k of Object.keys(K))this.warm(k);return true}catch{return false}}
 banner(owner){this.bannerOwner=owner||null;return this.syncBanner()}
 syncBanner(){this.bannerQueue=this.bannerQueue.catch(()=>{}).then(async()=>{
   const want=this.native&&this.bannerOwner&&!this.bannerSuspend&&await this.init();if(want&&this.bannerOwner&&!this.bannerSuspend){if(!this.bannerShown){this.bannerShown=true;try{await this.plugin.showBanner({adId:units.banner,adSize:'ADAPTIVE_BANNER',position:'BOTTOM_CENTER',margin:0,isTesting:false,npa:true})}catch{this.bannerShown=false;this.onBanner(0)}}}
   else{if(this.bannerShown){this.bannerShown=false;try{await this.plugin.removeBanner()}catch{}}this.onBanner(0)}
  });return this.bannerQueue}
}
