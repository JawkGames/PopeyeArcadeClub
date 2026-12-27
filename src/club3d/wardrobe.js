import * as T from 'three';
import { Hero } from './rig/view/hero.js';
import { loadRig } from './world.js';
// Shared actual rig; no separate static character design.
let instance=null,request=0;
export async function showWardrobe(container,style){
 const ticket=++request;
 if(instance?.container===container){instance.style=style;instance.hero.wear(style);return}
 if(instance)disposeWardrobe();
 await loadRig();if(ticket!==request||!container.isConnected||container.closest('dialog')&&!container.closest('dialog').open)return;
 const scene=new T.Scene();scene.background=new T.Color('#b3e8ed');const cam=new T.PerspectiveCamera(35,1,0.1,35);cam.position.set(2.15,1.5,3.65);cam.lookAt(0,1.05,0);
 const r=new T.WebGLRenderer({antialias:true,alpha:false});r.setPixelRatio(Math.min(1.5,devicePixelRatio));r.outputColorSpace=T.SRGBColorSpace;r.toneMapping=T.NeutralToneMapping;r.toneMappingExposure=1.0;
 const sun=new T.DirectionalLight('#fff4dd',2.1);sun.position.set(3,5,5);scene.add(sun,new T.HemisphereLight('#eaffff','#36a1c1',1.7));const rim=new T.DirectionalLight('#ffe28f',1.5);rim.position.set(-4,3,-4);scene.add(rim);
 const pedestal=new T.Mesh(new T.CylinderGeometry(1.1,1.2,.18,48),new T.MeshStandardMaterial({color:'#1767a2',metalness:.25,roughness:.3}));pedestal.position.y=-.11;scene.add(pedestal);const ring=new T.Mesh(new T.TorusGeometry(1.04,.055,12,48),new T.MeshStandardMaterial({color:'#ffd052',metalness:.55,roughness:.24}));ring.rotation.x=Math.PI/2;ring.position.y=-.005;scene.add(ring);
 const hero=new Hero(style);scene.add(hero.root);hero.wear(style);container.replaceChildren(r.domElement);let a={container,hero,r,style,raf:0};instance=a;let last=performance.now(),t=0;
 function resize(){const w=Math.max(1,container.clientWidth),h=Math.max(1,container.clientHeight);r.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()}
 const observer=new ResizeObserver(resize);observer.observe(container);a.observer=observer;resize();
 function frame(now){if(instance!==a)return;let dt=Math.min(.05,(now-last)/1000);last=now;t+=dt;hero.update(dt,{dir:1,vs:0,yaw:.35+Math.sin(t*.65)*.34,inv:0,golden:0,hurt:0},'idle');r.render(scene,cam);a.raf=requestAnimationFrame(frame)}a.raf=requestAnimationFrame(frame);
}
function disposeWardrobe(){let a=instance;if(!a)return;instance=null;cancelAnimationFrame(a.raf);a.observer?.disconnect();a.r.dispose();a.container.replaceChildren()}
export function closeWardrobe(){request++;disposeWardrobe()}
