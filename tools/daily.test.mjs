import test from 'node:test';import assert from 'node:assert/strict';
import {DailyGames,DAY_MS} from '../web/daily-game.js';
const mem=()=>{const m=new Map;return{getItem:k=>m.has(k)?m.get(k):null,setItem:(k,v)=>m.set(k,String(v))}};
const ids=['a','b','c','d'];
test('gün ilk açılıştan başlar, 24 saatte değişir, art arda aynı oyun gelmez',()=>{let t=1e12;const s=mem();const d=new DailyGames(s,ids,{now:()=>t});const first=d.game();assert.ok(ids.includes(first));
 t+=DAY_MS-1;assert.equal(d.game(),first);for(let i=0;i<30;i++){const prev=d.game();t+=DAY_MS;assert.notEqual(d.game(),prev)}});
test('reklamla açılan oyun dönem sonuna kadar açık, sonra kilitli',()=>{let t=1e12;const s=mem();const d=new DailyGames(s,ids,{now:()=>t});const other=ids.find(x=>x!==d.game());
 assert.equal(d.isOpen(other),false);d.unlock(other);assert.equal(d.isOpen(other),true);t+=DAY_MS/2;assert.equal(new DailyGames(s,ids,{now:()=>t}).isOpen(other),true);t+=DAY_MS/2;const e=new DailyGames(s,ids,{now:()=>t});assert.equal(e.isOpen(other),e.game()===other)});
test('ışık turu her dönemde bir kez',()=>{let t=1e12;const d=new DailyGames(mem(),ids,{now:()=>t});assert.ok(d.needsReveal());d.markSeen();assert.ok(!d.needsReveal());t+=DAY_MS;assert.ok(d.needsReveal())});
