// Tek seferlik satın alma: "tum_oyunlar" (Google Play, tüketilmeyen ürün) bütün oyunları kalıcı açar ve banner/geçiş reklamlarını kaldırır.
import {Capacitor} from '@capacitor/core';
import {NativePurchases} from '@capgo/native-purchases';
export const PRODUCT='tum_oyunlar';
const KEY='arcadeclub:all:v1';
const native=Capacitor.isNativePlatform()&&Capacitor.getPlatform()==='android';
const valid=p=>p&&p.productIdentifier===PRODUCT&&(p.purchaseState===undefined||String(p.purchaseState)==='1');
let owned=false;try{owned=localStorage.getItem(KEY)==='1'}catch{}
const listeners=new Set();
function own(){if(owned)return;owned=true;try{localStorage.setItem(KEY,'1')}catch{}for(const f of listeners)try{f()}catch{}}
export const iap={
 native,price:'',busy:false,
 get owned(){return owned},
 onChange(f){listeners.add(f)},
 async start(){if(!native)return;try{const r=await NativePurchases.getProducts({productIdentifiers:[PRODUCT],productType:'inapp'});const p=r?.products?.[0];if(p?.priceString)this.price=p.priceString}catch{}await this.restore(true)},
 // 'ok' açıldı · 'none' satın alma yok · 'fail' tamamlanmadı · 'web' tarayıcı/desteklenmiyor
 async restore(silent=false){if(!native)return 'web';try{if(!silent)try{await NativePurchases.restorePurchases()}catch{}const r=await NativePurchases.getPurchases({productType:'inapp'});if(r?.purchases?.some(valid)){own();return 'ok'}return 'none'}catch{return 'none'}},
 async buy(){if(!native)return 'web';if(this.busy)return 'fail';this.busy=true;try{const tx=await NativePurchases.purchaseProduct({productIdentifier:PRODUCT,productType:'inapp',isConsumable:false});if(valid(tx)){own();return 'ok'}return 'fail'}catch{return 'fail'}finally{this.busy=false}}
};
