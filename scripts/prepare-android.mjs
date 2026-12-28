// Android kaynak hazırlığı (AAB/APK üretmez; derleme .github/workflows/android.yml'de). npm ci'den sonra çalışır.
// Paylaşılan AdMob kimliği, tam ekran, geri tuşu, sürüm, imza, R8 ve zorunlu olmayan donanım beyanları burada ayarlanır.
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import units from '../src/ads/units.json' with {type:'json'};
import pkg from '../package.json' with {type:'json'};
import cap from '../capacitor.config.json' with {type:'json'};
const exec=(args)=>execFileSync('npx',args,{stdio:'inherit'});
execFileSync('npm',['run','build:ads'],{stdio:'inherit'});
if(!fs.existsSync('android/app/src/main/AndroidManifest.xml'))exec(['cap','add','android']);
exec(['cap','sync','android']);
const app='android/app',PAKET=cap.appId;

// Manifest: AdMob kimliği, AD_ID, donanım özellikleri hep required=false (Play "zorunlu donanım beyanı" uyarısı çıkmasın)
const manifest=app+'/src/main/AndroidManifest.xml';let xml=fs.readFileSync(manifest,'utf8');
xml=xml.replace(/<meta-data\b[^>]*android:name="com.google.android.gms.ads.APPLICATION_ID"[^>]*\/\s*>/g,'');
xml=xml.replace(/<application\b[^>]*>/,tag=>tag+'\n        <meta-data android:name="com.google.android.gms.ads.APPLICATION_ID" android:value="'+units.app+'" />');
if(!xml.includes('android.permission.AD_ID'))xml=xml.replace('<application','<uses-permission android:name="com.google.android.gms.permission.AD_ID" />\n    <application');
if(!xml.includes('hardware.screen.landscape'))xml=xml.replace('<application','<uses-feature android:name="android.hardware.screen.landscape" android:required="false" />\n    <uses-feature android:name="android.hardware.screen.portrait" android:required="false" />\n    <uses-feature android:name="android.hardware.touchscreen" android:required="false" />\n    <application');
xml=xml.replace(/<uses-feature\b[^>]*>/g,t=>t.includes('android:required')?t.replace(/android:required="[^"]*"/,'android:required="false"'):t.replace('<uses-feature','<uses-feature android:required="false"'));
if(!xml.includes(units.app))throw Error('Missing shared AdMob application ID');
fs.writeFileSync(manifest,xml);

// MainActivity: gerçek tam ekran (immersive, çentikte boşluk yok), ekran açık kalır, geri tuşu koleksiyona sorulur.
const akt=path.join(app,'src/main/java',...PAKET.split('.'),'MainActivity.java');fs.mkdirSync(path.dirname(akt),{recursive:true});
fs.writeFileSync(akt,`package ${PAKET};

import android.os.Build;
import android.os.Bundle;
import android.view.WindowManager;
import androidx.activity.OnBackPressedCallback;
import androidx.core.view.WindowCompat;
import androidx.core.view.WindowInsetsCompat;
import androidx.core.view.WindowInsetsControllerCompat;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override public void handleOnBackPressed() {
                // window.clubBack(): true = koleksiyon işledi (pencere/oyun kapandı), false = giriş ekranında, uygulama arka plana alınır
                getBridge().getWebView().evaluateJavascript("(window.clubBack?window.clubBack():false)", v -> { if (!"true".equals(v)) moveTaskToBack(true); });
            }
        });
        tamEkran();
    }
    @Override public void onResume() { super.onResume(); tamEkran(); }
    @Override public void onWindowFocusChanged(boolean odak) { super.onWindowFocusChanged(odak); if (odak) tamEkran(); }
    private void tamEkran() {
        WindowCompat.setDecorFitsSystemWindows(getWindow(), false);
        if (Build.VERSION.SDK_INT >= 28) {
            WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.layoutInDisplayCutoutMode = Build.VERSION.SDK_INT >= 30 ? WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS : WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES;
            getWindow().setAttributes(lp);
        }
        WindowInsetsControllerCompat c = WindowCompat.getInsetsController(getWindow(), getWindow().getDecorView());
        c.hide(WindowInsetsCompat.Type.systemBars());
        c.setSystemBarsBehavior(WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
    }
}
`);

// Sürüm (versionName = package.json), sürüm kodu her derlemede artar; imza; R8 kod + kaynak küçültme
const gradle=app+'/build.gradle';let g=fs.readFileSync(gradle,'utf8');
const code=process.env.VERSION_CODE||process.env.GITHUB_RUN_NUMBER||'1';
g=g.replace(/versionCode \d+/,'versionCode '+code).replace(/versionName "[^"]*"/,'versionName "'+pkg.version+'"');
if(process.env.KEYSTORE_PATH&&!g.includes('signingConfigs'))g=g.replace('    buildTypes {',`    signingConfigs {
        release {
            storeFile file(System.getenv("KEYSTORE_PATH"))
            storePassword System.getenv("KEYSTORE_PASSWORD")
            keyAlias System.getenv("KEY_ALIAS")
            keyPassword System.getenv("KEY_PASSWORD")
        }
    }
    buildTypes {`).replace('minifyEnabled false','minifyEnabled false\n            signingConfig signingConfigs.release');
g=g.replace(/(release\s*\{[^}]*?)minifyEnabled false/,'$1minifyEnabled true\n            shrinkResources true').replace("proguard-android.txt","proguard-android-optimize.txt");
if(!/minifyEnabled true/.test(g))throw Error('R8 not enabled');
// Play Console: yerel kod hata ayıklama sembolleri AAB'ye eklenir (eksik sembol uyarısı çıkmaz)
if (!g.includes('debugSymbolLevel'))
  g = g.replace(/defaultConfig\s*\{/, "$&\n        ndk { debugSymbolLevel 'FULL' }");
fs.writeFileSync(gradle,g);
const rules=app+'/proguard-rules.pro';const r=fs.existsSync(rules)?fs.readFileSync(rules,'utf8'):'';
if(!r.includes('com.getcapacitor'))fs.writeFileSync(rules,r+`
# Capacitor ve eklentiler (JS köprüsü yansıma kullanır, isimler korunmalı)
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin public class * { *; }
-keepclassmembers class * { @com.getcapacitor.PluginMethod public <methods>; }
-keepclassmembers class * { @android.webkit.JavascriptInterface <methods>; }
-keep class com.getcapacitor.community.admob.** { *; }
-keep class com.google.android.gms.ads.** { *; }
-keep class com.google.android.ump.** { *; }
-keep class ee.forgr.nativepurchases.** { *; }
-keep class com.android.billingclient.** { *; }
-keep class ${PAKET}.** { *; }
-dontwarn com.google.android.gms.**
`);
console.log('Android hazır:',PAKET,pkg.version,'('+code+')',units.app);
