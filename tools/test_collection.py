#!/usr/bin/env python3
"""Tests the collection through its real browser entry, including every child game."""
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
import threading, json, os, time, sys
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[1]
GAMES=json.loads((ROOT/'sources.json').read_text())
class Handler(SimpleHTTPRequestHandler):
    def __init__(self,*a,**kw):super().__init__(*a,directory=str(ROOT/'web'),**kw)
    def log_message(self,*a):pass
    def copyfile(self,source,outputfile):
        try:super().copyfile(source,outputfile)
        except (BrokenPipeError,ConnectionResetError):pass
def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),Handler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    url=f'http://127.0.0.1:{server.server_port}/'
    results=[]
    with sync_playwright() as pw:
        kw=dict(headless=True,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if os.environ.get('CHROME_PATH'):kw['executable_path']=os.environ['CHROME_PATH']
        browser=pw.chromium.launch(**kw)
        context=browser.new_context(viewport={'width':390,'height':844},device_scale_factor=1,has_touch=True,locale='tr-TR')
        page=context.new_page()
        problems=[];failed=[]
        page.on('pageerror',lambda e:problems.append(str(e)))
        page.on('response',lambda r:failed.append(f'{r.status} {r.url}') if r.status>=400 and r.url.startswith(url) else None)
        # The assembled product is not allowed to retrieve assets from source repositories or the Internet.
        context.route('**/*',lambda r:r.continue_() if r.request.url.startswith((url,'data:','blob:')) else r.abort())
        page.goto(url,wait_until='domcontentloaded');page.locator('#intro').wait_for(state='visible',timeout=30000)
        assert page.locator('#meter').get_attribute('aria-valuenow')=='100'
        page.locator('#enter').click();assert page.locator('.game-card').count()==20
        # Günün oyunu ışık turu açılışta bir kez gösterilir; bitince kapat.
        page.locator('#reveal-close').wait_for(state='visible',timeout=15000);page.locator('#reveal-close').click()
        assert page.locator('.game-card.daily-pick').count()==1 and page.locator('.game-card.locked').count()==19
        page.locator('#gift-open').click();page.locator('#daily-free').click();assert page.locator('#gold-count').inner_text()=='120';assert page.locator('#daily-free').is_disabled();page.locator('#daily-close').click()
        page.locator('#shop-open').click();page.locator('#wardrobe-preview canvas').wait_for(state='visible',timeout=30000)
        assert page.locator('#shop-grid .shop-card').count()==4
        page.locator('#tab-dyes').click();assert page.locator('#shop-grid .shop-card').count()==8
        page.locator('#shop-close').click()
        print('PASS common daily gift and actual live 3D wardrobe',flush=True)
        assert page.locator('.game-card .badge').evaluate_all("x=>x.every(b=>b.textContent.startsWith('3D'))")
        for category,count in [('sport',11),('arcade',5),('puzzle',4),('all',20)]:
            page.locator(f'[data-cat={category}]').click();assert page.locator('.game-card').count()==count,(category,count)
        page.locator('#lang').click();page.locator('[data-lang=en]').click();assert page.locator('#choose').inner_text()=='Choose your game'
        page.locator('#lang').click();page.locator('[data-lang=tr]').click()
        assert page.locator('#choose').inner_text()=='Oyununu seç'
        page.wait_for_function("[...document.querySelectorAll('.game-card img')].every(i=>i.complete&&i.naturalWidth>0)",timeout=15000)
        print('PASS entry, actual image preload, 20 cards, category filters, language',flush=True)
        for g in GAMES:
            id=g['id'];row={'game':id,'mode':'3d','source_mode':g['mode'],'ok':False};problems.clear();failed.clear();page.evaluate("localStorage.removeItem('club-test')")
            try:
                if g['orientation']=='landscape':page.set_viewport_size({'width':844,'height':390})
                else: page.set_viewport_size({'width':390,'height':844})
                page.locator(f'[data-game={id}]').click()
                # Kilitli oyun: tarayıcıda reklam yok, 'Reklam izle' hemen açar.
                if page.locator('#lock').is_visible():page.locator('#lock-watch').click()
                assert page.locator('#game-intro').is_hidden(),'game must open directly'
                page.locator('#game-loading').wait_for(state='hidden',timeout=30000)
                f=page.frame_locator('iframe')
                # Original 3D/Phaser builds render a canvas; Doku is a DOM board.
                if id=='doku':
                    f.locator('#stage').wait_for(state='visible',timeout=20000)
                    f.locator('.board-wrap').wait_for(state='visible',timeout=20000)
                else:
                    f.locator('canvas').first.wait_for(state='visible',timeout=20000)
                    f.locator('canvas').first.evaluate('(c)=>{if(c.width<16||c.height<16)throw Error("Canvas zero size")}')
                fr=page.frames[-1]
                assert fr.evaluate("window.Club?.started===true"),'collection direct start not confirmed'
                info=fr.evaluate("window.Club.api?.status?.()")
                assert info is not None,(id,'game did not register shared adapter')
                if id!='doku':assert info['state'] in ('play','playing','intro','dying','pause'),(id,info)
                if g['mode']=='2d' or id=='headball':assert info.get('three') is True,(id,'real 3D layer missing')
                # Shared sound button cycles and changes the actual child's audio manager.
                for _ in range(3):
                    page.locator('#play-sound').click()
                    expected=int(page.locator('#play-sound').get_attribute('data-mode'))
                    fr.wait_for_function("""m=>{const v=window.Club.api?.status?.()?.sound;return (typeof v==='object'?v.mode:v)===m}""",arg=expected,timeout=5000)
                row['shared_sound']=True;row['direct_play']=True
                assert fr.evaluate("typeof window.Club.ads.show==='function'"),'shared ad gateway missing'
                assert fr.evaluate("window.Club.ads.native()") is False
                assert fr.evaluate("window.Club.ads.show('rewarded')") is False,'ordinary web must not grant fake reward'
                row['shared_ads']=True
                assert fr.evaluate("typeof Club.wallet.adjust==='function' && typeof Club.cosmetics.current==='function'"),'shared gold/wardrobe missing'
                assert fr.evaluate("Club.cosmetics.current().signature") is not None
                prior=fr.evaluate("Club.wallet.balance()")
                assert fr.evaluate("Club.wallet.adjust(25,'browser-qa')") is True
                assert fr.evaluate("Club.wallet.balance()")==prior+25
                row['shared_wallet']=True;row['intro']=True
                # The common pause button uses each game's real simulation callback.
                fr.wait_for_function("['play','playing','intro','pause','paused','dying'].includes(Club.api.status().state)",timeout=12000)
                assert fr.evaluate("typeof Club.api.pause==='function' && typeof Club.api.resume==='function'"),'pause adapter absent'
                page.locator('#club-pause').click();page.locator('#pause-overlay').wait_for(state='visible',timeout=3000)
                page.locator('#game-resume').click();page.locator('#pause-overlay').wait_for(state='hidden',timeout=3000)
                row['shared_pause']=True
                # Validate actual namespaced persistence, not the games' original unscoped keys.
                fr.evaluate("localStorage.setItem('club-test','ok')")
                assert fr.evaluate("localStorage.getItem('club-test')")=='ok','child localStorage failed'
                assert page.evaluate("(id)=>localStorage.getItem('arcadeclub:game:'+id+':club-test')",id)=='ok','save namespace missing'
                assert page.evaluate("localStorage.getItem('club-test')") is None,'unscoped key leaked'
                # Actual source assets have loaded; any failed local asset or unhandled exception fails this game.
                page.wait_for_timeout(450)
                if problems or failed:raise RuntimeError(str({'errors':problems,'http':failed}))
                page.locator('#back').click();page.locator('#exit-confirm').wait_for(state='visible',timeout=3000)
                page.locator('#exit-no').click();page.locator('#exit-confirm').wait_for(state='hidden',timeout=3000)
                assert page.locator('#player').is_visible(),'No must stay in game'
                page.locator('#back').click();page.locator('#exit-yes').click();page.locator('#catalog').wait_for(state='visible')
                assert page.locator('iframe').count()==0
                row['ok']=True
                print('PASS',id,flush=True)
            except Exception as e:
                row['error']=str(e)[:1500]
                print('FAIL',id,row['error'],flush=True)
                if page.locator('#back').is_visible():
                    page.locator('#back').click()
                    if page.locator('#exit-confirm').is_visible():page.locator('#exit-yes').click()
                else:page.goto(url);page.locator('#enter').click()
            results.append(row)
        page.set_viewport_size({'width':320,'height':568})
        assert page.locator('#games').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        page.set_viewport_size({'width':1280,'height':720})
        assert page.locator('#games').evaluate('(e)=>e.scrollWidth<=e.clientWidth+1')
        print('PASS small phone and desktop layouts',flush=True)
        # Test the common parent's real preview overlay from an actual child game.
        # Shared gold from 20 separate children buys one outfit everywhere.
        assert int(page.locator('#gold-count').inner_text().replace('.','').replace(',',''))>=620
        page.locator('#shop-open').click();page.locator('[data-item=keeper]').click();page.locator('#buy-gold').click();assert page.locator('#equip-item').is_disabled()
        page.locator('#tab-dyes').click();page.locator('[data-item=ocean]').click();assert page.locator('#buy-gold').is_disabled();page.locator('#shop-close').click()
        page.goto(url+'?testads=1#billiards')
        page.locator('#game-loading').wait_for(state='hidden',timeout=30000)
        page.wait_for_function("document.querySelector('iframe')?.contentWindow?.Club?.started===true",timeout=30000)
        fr=page.frames[-1]
        assert fr.evaluate("window.Club.ads.test()") is True
        assert fr.evaluate("Club.cosmetics.current().id")=='keeper'
        assert fr.evaluate("Club.cosmetics.current().signature")=='keeper:original'
        assert fr.evaluate("Club.wallet.balance()")==170
        assert fr.evaluate("window.Club.ads.show('rewarded')") is True
        fr.evaluate("window.__short=window.Club.ads.show('rewardedInterstitial');true")
        page.locator('.club-ad-preview button').click()
        assert fr.evaluate("window.__short") is False
        assert fr.evaluate("window.Club.ads.show('rewardedInterstitial')") is True
        page.locator('#back').click();page.locator('#exit-yes').click()
        assert page.locator('iframe').count()==0
        # Opt-in ad unlock test and actual subsequent game costume selection.
        page.locator('#shop-open').click();page.locator('#tab-dyes').click();page.locator('[data-item=ocean]').click();page.locator('#buy-ad').click();page.locator('.club-ad-preview button').click();assert page.locator('#buy-ad').is_visible()
        page.locator('#buy-ad').click();page.locator('#equip-item').wait_for(state='visible',timeout=8000);assert page.locator('#equip-item').is_disabled();page.locator('#shop-close').click()
        page.locator('[data-game=volley]').click();page.locator('#game-loading').wait_for(state='hidden',timeout=30000)
        assert page.frames[-1].evaluate("Club.cosmetics.current().signature")=='keeper:ocean'
        print('PASS shared wallet, live wardrobe, common controls, two ad types and cancelable cosmetic unlock',flush=True)
        browser.close()
    server.shutdown()
    ok=sum(r['ok'] for r in results);report={'passed':ok,'total':len(results),'results':results,'entry_filter_language':True,'small_and_desktop':True,'common_ads_preview':True,'common_wallet_wardrobe':True}
    (ROOT/'test-results.json').write_text(json.dumps(report,indent=2)+'\n')
    print(f'{ok}/{len(results)} game entries passed',flush=True)
    return 0 if ok==len(results) else 1
if __name__=='__main__':sys.exit(main())
