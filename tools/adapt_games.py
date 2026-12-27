"""Small source adaptations for the standalone collection. Original repos are never modified."""
from pathlib import Path
import subprocess,os,shutil,tempfile,re
ROOT=Path(__file__).resolve().parents[1]
def replace(s,a,b):
    if a not in s:raise RuntimeError('Expected source anchor missing: '+a[:120])
    return s.replace(a,b,1)
def build_old_3d(src,dst,g):
    # The 15 original 3D games keep their full simulation, levels and models.
    with tempfile.TemporaryDirectory() as tmp:
        p=Path(tmp)/'src';shutil.copytree(src/'src',p)
        shutil.copy2(ROOT/'tools/adapters/ads3d.js',p/'ads.js')
        cfg=p/'config.js';cs=cfg.read_text();cs=re.sub(r'export const ADS\s*=.*?;(?=\s*\n)', 'export const ADS={};',cs,count=1);cfg.write_text(cs)
        f=p/('app.js' if g['id'] in ('mirror','switch') else 'main.js')
        s=f.read_text()
        s='import {audioStatus as clubAudioStatus} from "./audio.js";\n'+s
        s=replace(s,'function home(){','function home(){if(window.Club?.enabled&&window.Club.started){window.Club.exit();return;}')
        anchor='await loadingDone();home();'
        s=replace(s,anchor,'''await loadingDone();if(window.Club?.enabled){
          SAVE.language=window.Club.settings.language==='tr'?'tr':'en';document.documentElement.lang=SAVE.language;
          window.Club.bind({sound:m=>{SAVE.audio=m;audioMode(m);save()},unlock:audioStart,status:()=>({sound:clubAudioStatus(),state,stage:run?.index})});
          window.Club.ready();start(SAVE.open);
        }else home();''')
        s=s.replace('held.clear();down.clear();if(state==="playing")pause()', 'held.clear();down.clear();if(state==="playing"&&(!window.Club?.enabled||!window.parent.document.hasFocus()))pause()')
        # Keep game loading under the unified loader, including the initial sound setting.
        f.write_text(s)
        env={**os.environ,'NODE_PATH':str(ROOT/'node_modules')}
        subprocess.run([str(ROOT/'node_modules/.bin/esbuild'),str(p/'main.js'),'--bundle','--minify','--format=iife','--target=es2020','--outfile='+str(dst/'main.js')],env=env,check=True,stdout=subprocess.DEVNULL)
def adapt_2d(dst,g):
    id=g['id'];p=dst/'js/main.js';s=p.read_text()
    shutil.copy2(ROOT/'tools/adapters/ads2d.js',dst/'js/ads.js')
    config=dst/'js/config.js';cfg=config.read_text();cfg=re.sub(r"ca-app-pub-[0-9]+[~/][0-9]+","",cfg);config.write_text(cfg)
    plat=dst/'js/platform.js';plat.write_text(plat.read_text().replace('isNativeApp() {','isNativeApp() {\n    if(window.Club?.enabled)return !!window.Club.ads.native();',1))
    if id in ('golf','volley'):
        cname='Golf3D' if id=='golf' else 'Volley3D'
        s='import { '+cname+', loadRig } from "../../../club3d/world.js";\n'+s
        s=s.replace("function change(m) {","function change(m) {\n  if(m==='menu'&&window.Club?.enabled&&window.Club.started){window.Club.exit();return;}")
        # Old per-game sound / fullscreen controls are replaced by parent sound.
        s=re.sub(r'function toolbar\(y\) \{',r'function toolbar(y) {if(window.Club?.enabled)return;',s,count=1)
        if id=='golf':
            s="import {pose as moverPose,moverGeom,zoneShape} from './physics.js';\n"+s
            s=replace(s,'v.world(game, clock);','''if(window.Club?.enabled&&v.club3d){v.club3d.draw(game,cam,clock,v.c);v.c.save();v.c.setTransform(cam.z,0,0,cam.z,v.ox,v.oy);if(game.aim)v.aimLine(game);v.effects(0);v.c.restore();}else v.world(game, clock);''')
            s=replace(s,'bind();\n    ads.init(audio);','''bind();
    if(window.Club?.enabled){
      window.Club.bind({sound:m=>{audio.mode=m;save('sound',m);if(audio.music)audio.music.gain.value=m?0:.22;if(audio.fx)audio.fx.gain.value=m===2?0:1;},unlock:()=>audio.init(),status:()=>({sound:audio.mode,state:mode,three:!!v.club3d})});
      select(window.Club.settings.language==='tr'?'tr':'en');
      loadRig().then(()=>{v.club3d=new Golf3D(W,Hs,{pose:moverPose,moverGeom,zoneShape});startCourse(Math.max(0,Math.min(3,unlocked-1)));window.Club.ready()}).catch(e=>window.Club.error(e));
    }
    ads.init(audio);''')
        else:
            s=replace(s,'function drawGame(g) {','function drawGame(g) {\n  if(window.Club?.enabled&&v.club3d){v.club3d.draw(g,clock,v.c);return;}')
            s=replace(s,'bind();\n    ads.init(audio);','''bind();
    if(window.Club?.enabled){window.Club.bind({sound:m=>{audio.mode=m;save('sound',m);audio.sync();},unlock:()=>audio.init(),status:()=>({sound:audio.mode,state:mode,three:!!v.club3d})});select(window.Club.settings.language==='tr'?'tr':'en');loadRig().then(()=>{v.club3d=new Volley3D(W,H);startGame('tour',beaten);window.Club.ready()}).catch(e=>window.Club.error(e));}
    ads.init(audio);''')
        p.write_text(s)
    elif id in ('mole','snake'):
        cname='Mole3D' if id=='mole' else 'Snake3D'
        s=f'import {{ {cname}, loadRig }} from "../../../club3d/world.js";\n'+s
        s=replace(s,'function display(state) {','function display(state) {\n  if(state===\'menu\'&&window.Club?.enabled&&window.Club.started){window.Club.exit();return;}')
        s=replace(s,"display('menu');\n        ads.init(audio);",f"""if(window.Club?.enabled){{
          window.Club.bind({{sound:m=>{{save.settings.musicOff=m>=1;save.settings.muted=m===2;audio.applyVolumes();save.touch();}},unlock:()=>audio.unlock(),status:()=>({{sound:audio.soundState,state:s.state,three:!!s.club3d}})}});save.settings.lang=window.Club.settings.language==='tr'?'tr':'en';
          loadRig().then(async()=>{{await loc.setLanguage(save.settings.lang);words();const three=new {cname}(s,document.getElementById('board'));s.club3d=three;s.start({ "save.unlocked" if id=="mole" else ""});window.Club.ready();}}).catch(e=>window.Club.error(e));
        }}else display('menu');
        ads.init(audio);""")
        p.write_text(s)
        game=dst/'js/game.js';s=game.read_text()
        # Real simulation continues, while the collection world renders the same state instead of old sprites.
        if id=='snake':s=replace(s,'this.draw(dt);','this.draw(dt);if(this.club3d)this.club3d.draw(dt);')
        else:
            # Mole uses a separate draw/update helper; insert after all simulation updates (only draw when 3D is active).
            s=replace(s,"update(_, delta) {","update(_, delta) {")
            # render once per Phaser scene update; the original render calls retain target positions for hit logic.
            s=replace(s,'if (this.info) this.draw(dt);','if (this.info) {this.draw(dt);if(this.club3d)this.club3d.draw(dt);}')
        game.write_text(s)
