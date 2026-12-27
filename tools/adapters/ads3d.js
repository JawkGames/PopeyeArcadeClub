import {AD_RULES} from './config.js';
import {audioDuck} from './audio.js';
const common=()=>window.Club?.ads;let pending=false;
export async function initAds(){return common()?.init()}
export const available=kind=>!!common()?.available(kind);
export const privacy=()=>common()?.privacy();
export const privacyAvailable=()=>false; // Single privacy control in collection catalog.
export const busy=()=>pending||!!common()?.busy();
export const warm=kind=>common()?.warm(kind);
export function show(kind,cb){if(busy()||!common())return cb(false);pending=true;audioDuck(true);Promise.resolve(common().show(kind,{gap:AD_RULES.gap,quiet:AD_RULES.quiet})).catch(()=>false).then(ok=>{pending=false;audioDuck(false);cb(ok===true)})}
export function between(cleared,cb){if(cleared<AD_RULES.freeStages)return cb();show('interstitial',()=>cb())}
