/* 3D tile deck for Doku. The original puzzle solver, artwork, animations,
   hit-testing, tutorial, score, goals and ads remain in the user's HTML. */
import * as T from 'three';
const Club=window.Club;if(!Club?.enabled)throw new Error('Collection bridge missing');
const grid=document.getElementById('grid'), wrap=grid.closest('.board-wrap');
const canvas=document.createElement('canvas');canvas.className='club-doku3d';canvas.setAttribute('aria-hidden','true');wrap.append(canvas);
const renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance'});renderer.outputColorSpace=T.SRGBColorSpace;renderer.setPixelRatio(Math.min(1.4,devicePixelRatio||1));
const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,1,5000);let models=[],textures=new Map(),layout='',ready=false,dirty=true,previous=0,wasHidden=false;
const topZ=1.12;const side=new T.MeshStandardMaterial({color:'#9a6032',roughness:.65});const bottom=new T.MeshStandardMaterial({color:'#644026'});const brim=new T.MeshStandardMaterial({color:'#d4a05d',roughness:.7});
scene.add(new T.HemisphereLight('#fff4d4','#a6c1d2',2.2));let l=new T.DirectionalLight('#fff5d1',2.2);l.position.set(-400,700,350);scene.add(l);
const loader=new T.TextureLoader();
function material(src){if(textures.has(src))return textures.get(src);const tex=loader.load(src,()=>{dirty=true},undefined,()=>Club.error('Doku texture unavailable'));tex.colorSpace=T.SRGBColorSpace;let m=new T.MeshBasicMaterial({map:tex,transparent:true,alphaTest:.01});textures.set(src,m);return m}
function refresh(){
 const cells=[...grid.querySelectorAll('.cell')],gr=grid.getBoundingClientRect(),wr=wrap.getBoundingClientRect();if(!cells.length||gr.width<10)return;
 const sig=cells.length+':'+Math.round(gr.width)+':'+Math.round(gr.height);canvas.style.left=(gr.left-wr.left)+'px';canvas.style.top=(gr.top-wr.top)+'px';canvas.style.width=gr.width+'px';canvas.style.height=gr.height+'px';
 if(sig!==layout){layout=sig;models.forEach(m=>{scene.remove(m.root);m.geometry.dispose()});models=[];renderer.setSize(gr.width,gr.height,false);
 Object.assign(camera,{left:-gr.width/2,right:gr.width/2,top:gr.height/2,bottom:-gr.height/2});camera.updateProjectionMatrix();camera.position.set(0,1100,550);camera.lookAt(0,0,0);
 for(let i=0;i<cells.length;i++){let e=cells[i],r=e.getBoundingClientRect(),d=r.width*.91,h=Math.max(4,Math.min(12,d*.15)),g=new T.BoxGeometry(d,h,d*topZ),m=new T.Mesh(g,[side,side,material(e.querySelector('.tile').src),bottom,brim,side]);m.position.set(r.left-gr.left+r.width/2-gr.width/2,h*.32,(r.top-gr.top+r.height/2-gr.height/2)*topZ);scene.add(m);models.push({root:m,geometry:g,cell:e,src:'',h})}
 }
 for(let i=0;i<cells.length;i++){const e=cells[i],m=models[i],img=e.querySelector('.tile');if(!img||!m)continue;if(m.src!==img.src){m.src=img.src;m.root.material=[side,side,material(img.src),bottom,brim,side];dirty=true}
 const bad=img.classList.contains('bad');m.root.material[2].color.set(bad?'#a8a8a8':'#ffffff');const active=img.classList.contains('pop')||img.classList.contains('shake');m.root.position.y=active?m.h*.5+Math.sin(performance.now()*.022)*2:m.h*.32;m.root.rotation.y=active?Math.sin(performance.now()*.02)*.025:0;
 }
 if(!ready&&[...textures.values()].every(m=>m.map.image&&m.map.image.width)){ready=true;wrap.classList.add('doku3d-active');Club.ready()}
 renderer.render(scene,camera);
}
const shown=new Set();const nativePlay=HTMLMediaElement.prototype.play;HTMLMediaElement.prototype.play=function(...a){shown.add(this);if(!window.P?.sfx&&this!==window.Music?.el)return Promise.resolve();return nativePlay.apply(this,a)};
Club.bind({sound:m=>{if(!window.P)return;window.P.music=m===0;window.P.sfx=m!==2;window.Music?.sync();if(m===2)for(const a of shown)if(a!==window.Music?.el)a.pause();window.save?.()},status:()=>({sound:window.P?.sfx?(window.P?.music?0:1):2,state:window.MODE,three:ready}),unlock:()=>{if(window.Music){window.Music.unlocked=true;window.Music.sync();}},stop:()=>{for(const a of shown)a.pause();window.Music?.hold(true)}});
if(window.setLang){window.setLang(Club.settings.language==='tr'?'tr':'en');window.applyTexts?.()}
const observer=new MutationObserver(()=>dirty=true);observer.observe(grid,{childList:true,subtree:true,attributes:true,attributeFilter:['src','class']});
new ResizeObserver(()=>{layout='';dirty=true}).observe(grid);
function loop(now){if(!document.hidden&&now-previous>33){previous=now;refresh()}requestAnimationFrame(loop)}requestAnimationFrame(loop);
document.addEventListener('visibilitychange',()=>{if(document.hidden)for(const a of shown)a.pause();else window.Music?.sync()});
window.addEventListener('pagehide',()=>{renderer.dispose();observer.disconnect()},{once:true});
