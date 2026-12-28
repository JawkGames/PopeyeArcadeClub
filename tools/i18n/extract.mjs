// Oyunların (web/games/<id>/main.js) en/tr sözlüklerini çıkarır. Kullanım: node extract.mjs <oyun klasörleri> (çalışma klasörü web/games).
import fs from 'node:fs';
const EV=x=>Function("return "+x)();
const games=process.argv.slice(2);const out={};
function matchBrace(s,i){let d=0,q=null;for(let j=i;j<s.length;j++){const c=s[j];if(q){if(c==='\\'){j++;continue}if(c===q)q=null;continue}if(c==='"'||c==="'"||c==='`'){q=c;continue}if(c==='{'||c==='[')d++;else if(c==='}'||c===']'){d--;if(d===0)return j}}return -1}
for(const g of games){const s=fs.readFileSync(g+'/main.js','utf8');
 const m=/([\w$]+)=\{en:\{/.exec(s);if(!m){console.error('nodict',g);continue}const v=m[1];const st=m.index+v.length+1;const end=matchBrace(s,st);
 const base=Function('return '+s.slice(st,end+1))();
 const ov={en:{},tr:{}};const re=new RegExp('Object\\.assign\\('+v.replace('$','\\$')+'\\.(en|tr),\\{','g');let r;const assigns=[];
 while(r=re.exec(s)){const b=r.index+r[0].length-1;const e=matchBrace(s,b);Object.assign(ov[r[1]],Function('return '+s.slice(b,e+1))());assigns.push(e+2)}
 const en={...base.en,...ov.en},tr={...base.tr,...ov.tr};
 const tern=[...s.matchAll(/language===?"tr"\?("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")/g)].map(x=>[EV(x[2]),EV(x[1])]);
 const tern2=[...s.matchAll(/language===?"en"\?("(?:[^"\\]|\\.)*")\s*:\s*("(?:[^"\\]|\\.)*")/g)].map(x=>[EV(x[1]),EV(x[2])]);
 const objs=[...s.matchAll(/\{en:("(?:[^"\\]|\\.)*"),tr:("(?:[^"\\]|\\.)*")\}/g)].map(x=>[EV(x[1]),EV(x[2])]);
 const otherLang=[...s.matchAll(/language==?="(?:tr|en)"/g)].length;
 out[g]={v,en,tr,tern,tern2,objs,otherLang,lastAssign:Math.max(...assigns,end+1)};
}
process.stdout.write(JSON.stringify(out));

