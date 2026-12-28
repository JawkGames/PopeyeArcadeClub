// Source preparation only, no AAB or APK. Run after npm ci.
import fs from 'node:fs';
import {execFileSync} from 'node:child_process';
import units from '../src/ads/units.json' with {type:'json'};
const exec=(args)=>execFileSync('npx',args,{stdio:'inherit'});
execFileSync('npm',['run','build:ads'],{stdio:'inherit'});
if(!fs.existsSync('android/app/src/main/AndroidManifest.xml'))exec(['cap','add','android']);
exec(['cap','sync','android']);
const manifest='android/app/src/main/AndroidManifest.xml';let xml=fs.readFileSync(manifest,'utf8');
xml=xml.replace(/<meta-data\b[^>]*android:name="com.google.android.gms.ads.APPLICATION_ID"[^>]*\/\s*>/g,'');
xml=xml.replace(/<application\b[^>]*>/,tag=>tag+'\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="'+units.app+'" />');
if(!xml.includes('android.permission.AD_ID'))xml=xml.replace('<application','<uses-permission android:name="com.google.android.gms.permission.AD_ID" />\n    <application');
if(!xml.includes(units.app))throw Error('Missing shared AdMob application ID');
fs.writeFileSync(manifest,xml);
const rules='android/app/proguard-rules.pro';if(fs.existsSync(rules)){const r=fs.readFileSync(rules,'utf8');if(!r.includes('ee.forgr.nativepurchases'))fs.appendFileSync(rules,'\n-keep class ee.forgr.nativepurchases.** { *; }\n')}
