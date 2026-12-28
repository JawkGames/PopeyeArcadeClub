/* Shared, real Three.js presentation for the collection's original 2D simulations.
   Coordinates / timers / hit detection remain owned by each original game. */
import * as T from 'three';
import { Hero } from './rig/view/hero.js';
import { loadModels } from './rig/view/models.js';
import { uni } from './rig/view/clay.js';
import {decorateHarbor} from './club-decor.js';
import {kickStep,kickHero,kickFacing} from './kick.js';
import {Athlete} from './athlete.js';
export { T };
let rig;
export function loadRig(){if(!rig){uni.uFogD.value.set(1e5,2e5,0);rig=loadModels(new URL('../games/billiards/assets/',import.meta.url).href)}return rig}
const Z=1.11803398875, PI=Math.PI;
const mat=(color,roughness=.55,metalness=0,extra={})=>new T.MeshStandardMaterial({color,roughness,metalness,...extra});
/* Subtle tactile surface maps, no screen-space saturation filter. The palette is
   nautical lacquer, honey cedar, turquoise sea, emerald lawn and warm brass. */
const surfaceCache=new Map();
function surface(kind){
 if(surfaceCache.has(kind))return surfaceCache.get(kind);
 const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d');
 const im=ctx.createImageData(128,128);let seed=651;
 for(let y=0;y<128;y++)for(let x=0;x<128;x++){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;const noise=(seed/4294967296-.5)*13;
  let v=kind==='wood'?235+Math.sin(x*.27+Math.sin(y*.07)*1.7)*12+Math.sin(x*.8+y*.03)*5:kind==='sea'?230+Math.sin(x*.09+Math.sin(y*.14)*2)*12+Math.sin(y*.17+x*.015)*8:kind==='grass'?239+(Math.floor(x/32)%2?10:-5)+Math.sin(x*.19)*2:239;
  v=Math.max(185,Math.min(255,v+noise));let i=(y*128+x)*4;im.data[i]=im.data[i+1]=im.data[i+2]=v;im.data[i+3]=255;
 }
 ctx.putImageData(im,0,0);const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.anisotropy=4;surfaceCache.set(kind,tex);return tex;
}
const M={wood:mat('#cd8242',.7,0,{map:surface('wood')}),edge:mat('#76401f',.61),navy:mat('#13527d',.42),brass:mat('#f7ba2e',.29,.28),sand:mat('#ffd273',.8,0,{map:surface('sand')}),sea:mat('#04b6cb',.37,.10,{map:surface('sea')}),deep:mat('#0973b0',.4,.02),grass:mat('#38b94e',.78,0,{map:surface('grass')}),red:mat('#ed453a',.36),white:mat('#fff9e2',.55),dark:mat('#1b304d',.52),green:mat('#19b65a'),steel:mat('#80a6bd',.28,.36),cream:mat('#ffedac',.61),teal:mat('#05a8a1',.38),coral:mat('#ff7354',.43)};
const boxG=new T.BoxGeometry(1,1,1),ballG=new T.SphereGeometry(1,20,14),cylG=new T.CylinderGeometry(1,1,1,24);
function mesh(parent,g,m,x=0,y=0,z=0){const n=new T.Mesh(g,m);n.position.set(x,y,z);n.castShadow=true;n.receiveShadow=true;parent.add(n);return n}
function box(parent,x,y,z,w,h,d,m){let n=mesh(parent,boxG,m,x,y,z);n.scale.set(w,h,d);return n}
function ball(parent,x,y,z,r,m){let n=mesh(parent,ballG,m,x,y,z);n.scale.setScalar(r);return n}
function cylinder(parent,x,y,z,r,h,m){let n=mesh(parent,cylG,m,x,y,z);n.scale.set(r,h,r);return n}
function group(parent,x=0,y=0,z=0){let n=new T.Group;n.position.set(x,y,z);parent.add(n);return n}
function torus(parent,x,y,z,r,t,m){let n=mesh(parent,new T.TorusGeometry(r,t,10,28),m,x,y,z);n.rotation.x=PI/2;return n}
function beam(parent,a,b,width,m){let n=box(parent,0,0,0,width,width,1,m);updateBeam(n,a,b,width);return n}
function updateBeam(n,a,b,w){let v=new T.Vector3(...b).sub(new T.Vector3(...a));n.position.set((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);n.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),v.clone().normalize());n.scale.set(w,w,v.length())}
const pt=(x,y,h=0)=>[x,h,y*Z];
function clear(g){for(const c of [...g.children]){c.traverse(o=>{if(o.userData.clubDecor)o.dispose?.()});g.remove(c)}}
function createHero(parent,size){const h=new Hero('sailor');h.root.scale.setScalar(size/2.1);parent.add(h.root);return h}
function heroAt(h,x,y,z,pose='idle',dir=1,dt=.016,power=0){h.root.position.set(x,y,z);h.update(dt,{dir,vs:pose==='run'?4:0,vy:0,punch:pose==='punch'?.12:0,combo:1,golden:power,inv:0,hurt:0,yaw:.25},pose)}
const barrelG=new T.LatheGeometry([new T.Vector2(.83,0),new T.Vector2(.91,.08),new T.Vector2(1,.37),new T.Vector2(1,.63),new T.Vector2(.91,.92),new T.Vector2(.83,1)],32);
const barrelStave=mat('#a35025',.65);
const barrelInterior=mat('#3a201a',.94);
const endWood=mat('#e5ac65',.75,0,{map:surface('wood')});
function barrel(parent,r,h,{open=false,accent=M.navy}={}){
 const o=group(parent);let body=mesh(o,barrelG,M.wood);body.scale.set(r,h,r);
 cylinder(o,0,.5,0,r*.83,1,barrelInterior);
 cylinder(o,0,open?h*.66:h*.985,0,r*.815,2,open?barrelInterior:endWood);
 for(let k of [.12,.82]){
  torus(o,0,h*k,0,r*.943,Math.max(.9,r*.047),accent);
  torus(o,0,h*k+h*.025,0,r*.948,Math.max(.6,r*.015),M.brass);
 }
 torus(o,0,h*.99,0,r*.842,Math.max(1,r*.075),M.brass);
 const staves=new T.InstancedMesh(boxG,barrelStave,24),tmp=new T.Object3D();let cursor=0;
 for(let i=0;i<12;i++){
  const a=i/12*PI*2,ss=Math.sin(a),cc=Math.cos(a),w=Math.max(.5,r*.019);
  const A=[ss*r*.91,h*.14,cc*r*.91],B=[ss*r*1.005,h*.47,cc*r*1.005],C=[ss*r*.91,h*.84,cc*r*.91];
  for(const [u,v] of [[A,B],[B,C]]){updateBeam(tmp,u,v,w);tmp.updateMatrix();staves.setMatrixAt(cursor++,tmp.matrix)}
 }
 staves.userData.clubDecor=true;staves.castShadow=false;staves.receiveShadow=true;o.add(staves);
 if(open){for(let i=0;i<4;i++){let a=i*PI/2;ball(o,Math.cos(a)*r*.96,h*.83,Math.sin(a)*r*.96,r*.044,M.brass)}}
 return o;
}
function crate(parent,size){let o=group(parent);box(o,0,size*.39,0,size,size*.78,size,M.wood);for(const k of [-1,1]){for(const y of [size*.11,size*.67])box(o,0,y,k*size*.505,size*1.03,size*.10,size*.052,M.edge);for(const x of [-size*.43,size*.43])box(o,x,size*.39,k*size*.512,size*.10,size*.76,size*.052,M.edge)}for(let x of [-size*.36,size*.36])for(let z of [-size*.36,size*.36])ball(o,x,size*.795,z,size*.028,M.brass);return o}
function can(parent,r,h,color=M.green){let o=group(parent);cylinder(o,0,h/2,0,r,h,color);cylinder(o,0,h+.3,0,r*1.02,2,M.brass);cylinder(o,0,1,0,r*1.02,2,M.steel);cylinder(o,0,h*.50,0,r*1.007,h*.36,M.cream);for(let j=0;j<2;j++){const lf=ball(o,(j?-.17:.17)*r,h*.49,r*.94,r*.22,M.green);lf.scale.y=r*.32;lf.scale.z=r*.08;lf.rotation.z=(j?1:-1)*.45}return o}
function coin(parent,r){let o=group(parent);let d=cylinder(o,0,r,0,r,3,M.brass);d.rotation.x=PI/2;return o}
function buoy(parent,r){let o=group(parent);ball(o,0,r*.5,0,r,M.red).scale.y=r*.6;torus(o,0,r*.5,0,r*.88,r*.17,M.white);return o}
function rival(parent,size,color='#c93b47',kind='pirate'){
 const o=group(parent);const skin=mat('#f2ad78',.65),shirt=mat(color,.55),hair=mat('#482524',.72);
 const torso=ball(o,0,size*.42,0,size*.30,shirt);torso.scale.y*=1.19;torso.scale.z*=.74;
 box(o,0,size*.25,size*.04,size*.49,size*.10,size*.35,M.navy);box(o,0,size*.25,size*.235,size*.16,size*.10,size*.04,M.brass);
 const h=group(o,0,size*.84,0);let face=ball(h,0,0,0,size*.30,skin);face.scale.z*=.80;face.scale.y*=1.03;
 for(const k of [-1,1]){
   ball(h,k*size*.27,0,0,size*.075,skin);
   let eye=ball(h,k*size*.105,size*.047,size*.232,size*.091,M.white);eye.scale.z*=.37;
   let pupil=ball(h,k*size*.105,size*.047,size*.266,size*.035,M.dark);pupil.scale.z*=.58;
   let brow=ball(h,k*size*.112,size*.148,size*.208,size*.09,hair);brow.scale.y*=.22;brow.rotation.z=k*.16;
   let beard=ball(h,k*size*.104,-size*.123,size*.194,size*.113,hair);beard.scale.y*=.38;beard.rotation.z=k*.12;
   ball(o,k*size*.34,size*.48,size*.04,size*.125,skin);
   let sleeve=ball(o,k*size*.28,size*.52,0,size*.13,shirt);sleeve.scale.y*=.9;
   box(o,k*size*.12,size*.14,0,size*.17,size*.25,size*.19,M.navy);
   let boot=ball(o,k*size*.12,size*.04,size*.06,size*.12,M.edge);boot.scale.y*=.48;boot.scale.z*=1.35;
 }
 ball(h,0,-size*.021,size*.258,size*.087,skin);box(h,0,-size*.167,size*.216,size*.14,size*.028,size*.025,hair);
 if(kind==='helmet'){
   const helmet=ball(h,0,size*.152,0,size*.32,M.steel);helmet.scale.y*=.57;
   torus(h,0,size*.065,0,size*.287,size*.032,M.dark);box(h,0,size*.216,size*.266,size*.10,size*.08,size*.025,M.brass);
 }else if(kind==='captain'){
   cylinder(h,0,size*.295,0,size*.29,size*.14,M.navy);const visor=ball(h,0,size*.19,size*.24,size*.25,M.navy);visor.scale.y*=.13;visor.scale.z*=.61;
   cylinder(h,0,size*.23,0,size*.295,size*.045,M.brass);box(h,0,size*.295,size*.288,size*.105,size*.08,size*.025,M.brass);
 }else{
   const band=ball(h,0,size*.23,0,size*.303,M.red);band.scale.y*=.34;
   const knot=ball(h,size*.28,size*.19,0,size*.08,M.red);knot.scale.y*=.8;
   ball(h,size*.28,-size*.048,size*.012,size*.065,M.brass);
 }
 return o;
}
function gull(parent,r){let o=group(parent);ball(o,0,r*.3,0,r*.55,M.white);let w=ball(o,r*.5,r*.25,0,r*.7,M.white);w.scale.y*=.25;w.scale.z*=.5;const v=ball(o,-r*.5,r*.25,0,r*.7,M.white);v.scale.y*=.25;v.scale.z*=.5;ball(o,0,r*.55,r*.5,r*.32,M.white);let b=mesh(o,new T.ConeGeometry(r*.2,r*.6,8),M.brass,0,r*.5,r*.92);b.rotation.x=PI/2;return o}
function bomb(parent,r){let o=group(parent);ball(o,0,r,0,r,M.dark);cylinder(o,0,r*1.96,0,r*.22,r*.32,M.steel);ball(o,r*.15,r*2.25,0,r*.19,M.brass);return o}
class Scene3D{
 constructor(w,h,{alpha=false,side=false}={}){this.w=w;this.h=h;this.scene=new T.Scene;this.scene.background=alpha?null:new T.Color('#79d5f7');this.camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,20000);this.cam= this.camera;this.r=new T.WebGLRenderer({antialias:true,alpha,preserveDrawingBuffer:true,powerPreference:'high-performance'});this.r.setPixelRatio(1);this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.NeutralToneMapping;this.r.toneMappingExposure=1.02;this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;this.resize(w,h);const hemi=new T.HemisphereLight('#fff5df','#3694a6',1.25);this.scene.add(hemi);this.sun=new T.DirectionalLight('#fff0d2',2.25);this.sun.position.set(-650,1100,550);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-1000;this.sun.shadow.camera.right=1000;this.sun.shadow.camera.top=1000;this.sun.shadow.camera.bottom=-1000;this.sun.shadow.camera.near=5;this.sun.shadow.camera.far=4000;this.sun.shadow.bias=-.0005;this.scene.add(this.sun,this.sun.target);this.fixed=group(this.scene);this.dynamic=group(this.scene);}
 resize(w,h){this.w=w;this.h=h;const scale=Math.min(1,1150/Math.max(w,h));this.r.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),false)}
 ground(x,y,zoom=1){const w=this.w/zoom,h=this.h/zoom;Object.assign(this.cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});this.cam.updateProjectionMatrix();this.cam.position.set(x,1000,y*Z+500);this.cam.lookAt(x,0,y*Z);this.sun.target.position.set(x,0,y*Z);this.sun.position.set(x-650,1100,y*Z+550);}
 front(x,y,K=1){const w=this.w/K,h=this.h/K;Object.assign(this.cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});this.cam.updateProjectionMatrix();this.cam.position.set(x,y+205,1100);this.cam.lookAt(x,y,0);}
 render(ctx){this.r.render(this.scene,this.cam);if(ctx){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.w,this.h);ctx.drawImage(this.r.domElement,0,0,this.w,this.h);ctx.restore();}}
}
export function harborWater(g,x,y,z,w,d,seed=1){
 const sea=box(g,x,y,z,w,9,d,M.sea);sea.receiveShadow=true;
 const foamG=new T.BoxGeometry(1,1,1);
 const foams=new T.InstancedMesh(foamG,M.white,30),dmy=new T.Object3D();
 let q=seed>>>0;const random=()=>((q=Math.imul(q,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<30;i++){dmy.position.set(x+(random()-.5)*w*.96,y+4.6,z+(random()-.5)*d*.96);dmy.rotation.y=(random()-.5)*.6;dmy.scale.set(14+random()*38,.18,1.5+random()*2.8);dmy.updateMatrix();foams.setMatrixAt(i,dmy.matrix)}
 foams.userData.clubDecor=true;foams.instanceMatrix.needsUpdate=true;g.add(foams);return sea;
}
function decoPier(g,w,h,cx=w/2,cy=h/2,{wood=M.wood,seed=1,board=false}={}){
 const z=cy*Z,depth=h*Z;
 harborWater(g,cx,-14,z,Math.max(w+500,1900),depth+550,seed);
 box(g,cx,-14,z,w+18,22,depth+18,M.navy);box(g,cx,-5,z,w,10,depth,wood);
 for(let x=cx-w/2+20;x<cx+w/2;x+=50)box(g,x,.1,z,1.7,.25,depth,M.edge);
 for(const k of [-1,1]){box(g,cx,.65,z+k*depth*.5,w+10,1.3,9,M.edge);box(g,cx,1.2,z+k*depth*.5,w+13,.6,3.5,M.brass);box(g,cx+k*w*.5,.75,z,9,1.5,depth,M.edge)}
 // Bollards on the wider framed edge, not inside the collision rectangle.
 for(let z0=z-depth*.45;z0<z+depth*.46;z0+=112)for(let x of [cx-w/2-7,cx+w/2+7]){cylinder(g,x,5,z0,5.5,16,M.navy);cylinder(g,x,14,z0,7,3,M.brass)}
 const spots=[];
 for(const sign of [-1,1]){
   let x=cx+sign*(w*.5+35),zz=z-depth*.35;
   spots.push({type:'buoy',x,y:-8,z:zz,scale:22},{type:'buoy',x,y:-8,z:z+depth*.37,scale:19});
   if(!board)spots.push({type:'barrel',x:cx+sign*(w*.5-12),y:0,z:z-depth*.49,scale:13});
 }
 decorateHarbor(T,g,{positions:spots,seed});
}
function shapeMesh(parent,pts,height,material,level=0){let s=new T.Shape;pts.forEach(([x,z],i)=>i?s.lineTo(x,-z*Z):s.moveTo(x,-z*Z));s.closePath();let geom=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:1,steps:1});const uv=geom.attributes.uv;for(let i=0;i<uv.count;i++)uv.setXY(i,uv.getX(i)/180,uv.getY(i)/180);let n=mesh(parent,geom,material,0,level,0);n.rotation.x=-PI/2;return n}
function shapePoints(s){if(s[0]==='r')return [[s[1],s[2]],[s[1]+s[3],s[2]],[s[1]+s[3],s[2]+s[4]],[s[1],s[2]+s[4]]];if(s[0]==='c')return Array.from({length:32},(_,i)=>[s[1]+s[3]*Math.cos(i*PI/16),s[2]+s[3]*Math.sin(i*PI/16)]);return s[1]}
function ping(Tm,period,phase=0){const t=((Tm/period+phase)%1+1)%1,u=t<.5?t*2:2-t*2;return u*u*(3-2*u)}
function posMover(m,t){if(m.t==='arm')return{a:(m.phase||0)+m.speed*t};if(m.t==='gate')return{a:m.a0+(m.a1-m.a0)*ping(t,m.period,m.phase||0)};const q=ping(t,m.period||3,m.phase||0);return{x:m.x1+(m.x2-m.x1)*q,y:m.y1+(m.y2-m.y1)*q,up:q}}
export class Golf3D extends Scene3D{
 constructor(w,h,physics){super(w,h);this.physics=physics;this.level=null;this.kk={};this.player=createHero(this.dynamic,110);this.player.root.rotation.x=-.48;this.ball=ball(this.dynamic,0,9,0,9,M.white);this.movers=[]}
 build(H){clear(this.fixed);this.level=H;this.kk={};const g=this.fixed,d=H.def;
   harborWater(g,H.w/2,-13,H.h*Z/2,H.w+1000,(H.h+1200)*Z,Math.round(H.h));
   shapeMesh(g,d.fair,7,M.edge,-8);shapeMesh(g,d.fair,1,M.grass,-.8);
   // Raised golf fringe, flag and lush landscape on separate non-playable islands.
   const spots=[],xs=d.fair.map(p=>p[0]),low=Math.min(...xs),high=Math.max(...xs);
   for(const side of [-1,1])for(let i=0;i<4;i++){
     const y=H.h*(i+.35+(side===1?.11:-.04))/4,near=d.fair.filter(p=>Math.abs(p[1]-y)<180).map(p=>p[0]),edge=near.length?(side<0?Math.min(...near):Math.max(...near)):(side<0?low:high);
     const x=edge+side*65,z=y*Z;
     const rad=36+((i*7+(side+1)*3)%13);
     let island=cylinder(g,x,-5,z,rad,12,M.sand);island.scale.z=rad*(1.10+(i%2)*.12);island.rotation.y=(i*.4+side*.6);
     let patch=cylinder(g,x,1,z,rad*.78,2,M.grass);patch.scale.z=rad*(.87+(i%2)*.1);patch.rotation.y=island.rotation.y;
     spots.push({type:i%3===0?'palm':'tree',x,y:2,z,scale:19+((i+1)%2)*3},{type:'shrub',x:x+side*18,y:2,z:z+20,scale:12},{type:'flowers',x:x-side*18,y:2,z:z-17,scale:7});
   }
   decorateHarbor(T,g,{positions:spots,seed:H.h});
   this.waves=[];for(const zn of H.zones||[]){const material=zn.t==='water'?M.sea:zn.t==='sand'?M.sand:zn.t==='ice'?mat('#a5deeb'):zn.t==='belt'?M.steel:zn.t==='launch'?M.brass:zn.t==='bump'?M.red:zn.t==='slope'?mat('#9dc76c'):zn.t==='deck'?M.wood:M.grass;if(zn.wave){let o=box(g,0,1.2,0,1,1,1,M.sea);this.waves.push({zn,o})}else shapeMesh(g,shapePoints(zn.s),.5,material,zn.t==='water'?1:.2);for(const e of zn.except||[])shapeMesh(g,shapePoints(e),1,M.grass,2);if(zn.t==='launch'||zn.t==='belt'){let b=zn.box;for(let y=b[1]+12;y<b[3];y+=25){box(g,(b[0]+b[2])/2,3,y*Z,Math.max(5,b[2]-b[0]-8),1,4,M.brass)}}}
   for(const s of H.segs){beam(g,pt(s.ax,s.ay,6),pt(s.bx,s.by,6),Math.max(5,s.rad*1.8),s.m==='stone'?M.steel:s.m==='rail'?M.brass:M.edge)}
   for(const a of H.circles){if(a.bump){torus(g,a.x,8,a.y*Z,a.r*.7,a.r*.27,M.red);cylinder(g,a.x,3,a.y*Z,a.r*.66,4,M.white)}else{let k=barrel(g,a.r,Math.max(12,a.r*1.3));k.position.set(a.x,0,a.y*Z)}}
   for(const b of d.blocks||[]){const[x,y,w,h]=b;box(g,x+w/2,10,(y+h/2)*Z,w,20,h*Z,b[4]==='stone'?M.steel:M.wood)}
   let[x,y]=H.cup;torus(g,x,.4,y*Z,27,1.5,M.white);cylinder(g,x,1,y*Z,17,2,M.dark);torus(g,x,2,y*Z,15,2,M.white);cylinder(g,x,41,y*Z,1.7,80,M.white);box(g,x+16,75,y*Z,30,19,2,M.red);
   let tee=H.tee;cylinder(g,tee[0],1,tee[1]*Z,14,2,M.white);
   for(const t of H.tunnels||[]){for(const xy of [t.a,t.b]){if(Array.isArray(xy)&&Number.isFinite(xy[0])&&Number.isFinite(xy[1])){cylinder(g,xy[0],2,xy[1]*Z,14,3,M.dark);torus(g,xy[0],4,xy[1]*Z,16,3,M.brass)}}}
   if(H.spinach){this.spinach=can(g,13,28);this.spinach.position.set(H.spinach[0],0,H.spinach[1]*Z)}else this.spinach=null;
   if(H.anchor){this.anchor=coin(g,13);this.anchor.position.set(H.anchor[0],0,H.anchor[1]*Z)}else this.anchor=null;
   this.movers=H.movers.map(m=>{if(m.t==='arm'||m.t==='gate'){return {m,o:group(g),arms:Array.from({length:m.n||m.arms||1},()=>box(g,0,11,0,Math.max(4,m.w||12),10,80,m.kind==='crane'?M.brass:M.red))}}if(m.t==='slide'||m.t==='boat'){let o=group(g);box(o,0,9,0,m.w||75,18,(m.h||48)*Z,m.t==='boat'?M.red:M.wood);return{m,o}}if(m.t==='bridge'){let o=group(g),[x,y,w,h]=m.r;box(o,0,4,0,w,8,h*Z,M.wood);o.position.set(x+w/2,0,(y+h/2)*Z);return{m,o}}if(m.t==='gull')return{m,o:gull(g,14)};return{m,o:group(g)}});
 }
 draw(game,cam,clock,ctx){if(this.level!==game.H)this.build(game.H);this.ground(cam.x,cam.y,cam.z);const b=game.ball;this.ball.position.set(b.x,9+(b.z||0),b.y*Z);this.ball.visible=(b.sunk||0)<.99;this.ball.scale.setScalar(9*(1-(b.sunk||0)*.65));if(this.spinach)this.spinach.visible=!b.gotSpinach&&!game.spinachUsed;if(this.anchor){this.anchor.visible=!b.gotAnchor&&!game.anchorHad;this.anchor.rotation.y=clock*2.5}
 for(const z of this.waves){const [_,x,y,w,h]=this.physics.zoneShape(game.H,z.zn,game.T);z.o.position.set(x+w/2,1.7,(y+h/2)*Z);z.o.scale.set(w,.7,h*Z)}for(const a of this.movers){const m=a.m,p=this.physics.pose(m,game.T);if(a.arms){let arms=this.physics.moverGeom(m,game.T).arms;a.arms.forEach((obj,i)=>{const[x0,y0,x1,y1]=arms[i];updateBeam(obj,pt(x0,y0,10),pt(x1,y1,10),m.w||10)})}else if(m.t==='bridge'){a.o.rotation.x=(p.up||0)*.8}else if(Number.isFinite(p.x))a.o.position.set(p.x,m.t==='gull'&&p.fly?45:0,p.y*Z);}
 // Popeye kicks the ball: walks to it, stands behind the shot, watches it roll (shared kick.js).
 const ang=game.aim?game.aim.angle:game.kick?game.kick.angle:Math.atan2(game.H.cup[1]-b.y,game.H.cup[0]-b.x),dt=Math.min(.05,Math.max(0,clock-(this.lastClock??clock)));this.lastClock=clock;
 kickStep(this.kk,dt,{S:110/2.1,bx:b.x,bz:b.y*Z,br:9,aim:kickFacing(Math.cos(ang),Math.sin(ang)*Z),ready:game.phase==='aim'||!!game.kick?.wait,holding:!!game.aim||!!game.kick?.wait,charge:game.aim?.power??game.kick?.power??0,strike:game.phase==='kick'&&game.kick&&!game.kick.wait?1-game.kick.t/game.kick.d:null,busy:game.phase!=='aim'&&game.phase!=='kick',win:!!b.sunk,floor:()=>1});
 game.kickReady=this.kk.ready;kickHero(this.player,this.kk,dt,b.super?1:0);this.player.root.visible=true;this.render(ctx)}
}
export class Volley3D extends Scene3D{
 constructor(w,h){super(w,h);this.K=.95;this.GY=612;this.front(0,(this.GY-h/2)/this.K,this.K);this.player=createHero(this.dynamic,200);this.opponent=new Athlete({kit:'volley'});this.dynamic.add(this.opponent.root);this.lastClock=0;this.ball=ball(this.dynamic,0,300,0,27,M.white);this.theme=-1;this.coast=new T.TextureLoader().load(new URL('../games/volley/assets/coast.webp',import.meta.url).href);this.coast.colorSpace=T.SRGBColorSpace;this.coastMaterial=new T.MeshBasicMaterial({map:this.coast,transparent:true,depthWrite:false});this.fireMaterial=mat('#ffb433');this.stripes=[];for(const a of [0,PI/2,PI]){const t=mesh(this.ball,new T.TorusGeometry(1,.04,10,32),a===0?M.red:M.navy);t.rotation.set(a,PI/3,0);this.stripes.push(t)}this.ball.scale.setScalar(27)}
 build(theme){this.theme=theme;clear(this.fixed);let g=this.fixed;this.scene.background=new T.Color(['#68cbfa','#66dce8','#ffba77','#93cafa','#71b8f4','#75ded4'][theme%6]);box(g,0,-12,10,1560,24,830,M.sand);harborWater(g,0,-20,-540,2500,820,theme+41);box(g,0,.2,0,1200,.4,340,M.cream);box(g,0,1,-165,1200,2,5,M.navy);box(g,0,1,165,1200,2,5,M.navy);
 // Actual net and court lines follow the original plane.
 const net=group(g);net.rotation.y=.33;for(let z of [-85,85])cylinder(net,0,111,z,7,222,M.navy);for(let y=18;y<222;y+=15)beam(net,[0,y,-85],[0,y,85],1.8,M.white);for(let z=-80;z<=80;z+=12)beam(net,[0,0,z],[0,222,z],1.5,M.white);beam(net,[0,222,-90],[0,222,90],6,M.red);
 for(let k of [-1,1]){box(g,k*598,2,0,7,4,350,M.white);for(let i=0;i<7;i++){let x=k*(330+i*45);cylinder(g,x,32,-225,5,65,M.wood);if(i<6)box(g,x+22,35,-225,45,3,4,M.white)}}
 // Sunny marina scenery, separate in depth.
 const coast=mesh(g,new T.PlaneGeometry(2100,1180),this.coastMaterial,0,420,-790);coast.castShadow=false;coast.receiveShadow=false;
 const positions=[];
 for(const side of [-1,1]){
  const x=side*560;positions.push({type:'palm',x,y:0,z:-300,scale:42},{type:'shrub',x:x+side*55,y:0,z:-286,scale:23},{type:'flowers',x:x-side*36,y:0,z:-275,scale:17},{type:'rock',x:x+side*72,y:0,z:-310,scale:26},{type:'crate',x:side*700,y:0,z:-227,scale:23});
 }
 for(let i=0;i<3;i++)positions.push({type:'cloud',x:-610+i*580,y:352+(i%2)*44,z:-570,scale:35+(i%2)*8});
 decorateHarbor(T,g,{positions,seed:theme+1});
 }
 draw(g,clock,ctx){if(this.theme!==g.theme)this.build(g.theme);const w=g.w;let a=w.players[0],b=w.players[1];heroAt(this.player,a.x,a.y*1.018,0,a.ground?(Math.abs(a.vx)>40?'run':'idle'):'jump',Math.sign(a.face)||1,.016,a.superArmed?1:0);const dt=Math.min(.05,Math.max(0,clock-this.lastClock));this.lastClock=clock;const pt=w.phase==='point'||w.phase==='over';this.opponent.root.position.set(b.x,b.y*1.018,0);this.opponent.update(dt,{vx:b.vx,vy:b.vy,ground:b.ground,face:b.face,hit:b.hitT||0,spike:!b.ground,cheer:pt&&w.pointTo===1,sad:pt&&w.pointTo===0});this.ball.position.set(w.ball.x,w.ball.y*1.018,0);this.ball.rotation.z=w.ball.ang||0;this.ball.material=w.ball.fire?this.fireMaterial:M.white;this.render(ctx)}
}
class Board3D extends Scene3D{
 constructor(scene,container){super(scene.scale.width,720);this.origin=scene;this.container=container;this.r.domElement.className='club-world3d';container.append(this.r.domElement);this.lastW=scene.scale.width;this.marks=group(this.dynamic);this.hero=createHero(this.dynamic,75);this.hero.root.rotation.x=-.48;window.addEventListener('pagehide',()=>this.r.dispose(),{once:true});}
 sync(){let w=this.origin.scale.width;if(w!==this.lastW){this.lastW=w;this.resize(w,720);this.level=null}this.ground(w/2,360,1)}
}
export class Snake3D extends Board3D{
 constructor(s,c){super(s,c);this.level=null;this.barrels=[];this.links=[];this.items={};this.tileA=mat('#e5a25c',.67,0,{map:surface('wood')});this.tileB=mat('#c98142',.67,0,{map:surface('wood')});this.ballPool=[];this.gullPool=[];this.piratePool=[];}
 build(s){this.level=s.spec;clear(this.fixed);for(const old of Object.values(this.items))old.removeFromParent();let w=s.scale.width;const first=s.at(0,0),last=s.at(21,13),cell=last.x!==first.x?(last.x-first.x)/21:40;let cols=s.spec?.cols||22,rows=s.spec?.rows||14; // original 22x14 occupancy, no change
 const boardW=cols*cell,boardH=rows*cell;decoPier(this.fixed,boardW+20,boardH+20,s.ox+boardW/2,s.oy+boardH/2,{seed:s.stage,board:true});
 // Grid tile bevels / track markings.
 const dmy=new T.Object3D();
 for(let parity=0;parity<2;parity++){
 const cells=new T.InstancedMesh(boxG,parity?this.tileA:this.tileB,Math.ceil(rows*cols/2));let cursor=0;
 for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++){if((ix+iy)%2!==parity)continue;const p=s.at(ix,iy);dmy.position.set(p.x,.4,p.y*Z);dmy.scale.set(cell-1.6,.9,(cell-1.6)*Z);dmy.updateMatrix();cells.setMatrixAt(cursor++,dmy.matrix)}
 cells.count=cursor;cells.castShadow=false;cells.receiveShadow=true;cells.userData.clubDecor=true;this.fixed.add(cells);
 }
 for(const key of s.crates.keys()){const[x,y]=key.split(',').map(Number),p=s.at(x,y),o=crate(this.fixed,cell*.85);o.position.set(p.x,1,p.y*Z)}
 const spots=[];
 for(const sign of [-1,1]){
  const x=s.ox+boardW/2+sign*(boardW/2+98),z=(s.oy+boardH*.28)*Z;
  if(x>55&&x<w-55){
   const island=cylinder(this.fixed,x,-7,z,43,9,M.sand);island.scale.z=55;
   const turf=cylinder(this.fixed,x,-1.5,z,35,3,M.grass);turf.scale.z=46;
   spots.push({type:'palm',x,y:.5,z,scale:20},{type:'rock',x:x+sign*24,y:-1,z:z+21,scale:13},{type:'flowers',x:x-sign*18,y:.5,z:z-21,scale:9});
   spots.push({type:'buoy',x,y:-7,z:(s.oy+boardH*.74)*Z,scale:24});
  }
 }
 decorateHarbor(T,this.fixed,{positions:spots,seed:s.stage+123});
 this.items.spinach=can(this.dynamic,11,25);this.items.coin=coin(this.dynamic,13);this.items.buoy=buoy(this.dynamic,14);
 }
 pool(arr,i,create){while(arr.length<=i)arr.push(create());return arr[i]}
 // Head faces the movement direction. Model forward is +z; DIRS: 0 right(+x), 1 down(+z), 2 left(-x), 3 up(-z).
 // The rig's inner turn group adds its own run yaw (hero.yaw), so the root cancels it; short-arc smoothing on turns.
 faceTo(dir,dt){const want=[PI/2,0,-PI/2,PI][dir]??0;if(this.face==null)this.face=want;let d=want-this.face;d=Math.atan2(Math.sin(d),Math.cos(d));this.face+=d*Math.min(1,dt*20);this.hero.root.rotation.y=this.face-this.hero.yaw}
 draw(dt){let s=this.origin;if(!s.spec)return;this.sync();if(this.level!==s.spec){this.build(s);this.face=null}let a=s.state==='play'?Math.min(1,s.stepT/s.spec.step):1,pts=s.snake.map(k=>s.lerpPos(k,a));if(pts.length){let p=pts[0];heroAt(this.hero,p.x,2,p.y*Z,'run',1,dt,s.power);this.faceTo(s.dir,dt)}
 this.barrels.forEach(o=>o.visible=false);this.links.forEach(o=>o.visible=false);
 for(let i=1;i<pts.length;i++){let p=pts[i],q=pts[i-1],o=this.pool(this.barrels,i-1,()=>barrel(this.dynamic,16,25));o.visible=true;o.position.set(p.x,1,p.y*Z);o.rotation.y=(Math.abs(p.x-q.x)<Math.abs(p.y-q.y)?PI/2:0);let l=this.pool(this.links,i-1,()=>box(this.dynamic,0,0,0,3,3,1,M.brass));l.visible=true;updateBeam(l,pt(p.x,p.y,12),pt(q.x,q.y,12),3)}
 for(const kind of ['spinach','coin','buoy']){const data=kind==='spinach'?s.food:s[kind],o=this.items[kind];o.visible=!!data;if(data){let p=s.at(data.x,data.y);o.position.set(p.x,1,p.y*Z);if(kind==='coin')o.rotation.y+=dt*4}}
 this.ballPool.forEach(o=>o.visible=false);s.balls.forEach((b,i)=>{let o=this.pool(this.ballPool,i,()=>bomb(this.dynamic,12));let p=s.ballPos(b);o.visible=true;o.position.set(p.x,1,p.y*Z);o.scale.setScalar(b.warn>0?.55+.3*Math.sin(performance.now()*.02):1);})
 this.gullPool.forEach(o=>o.visible=false);s.gulls.forEach((b,i)=>{let o=this.pool(this.gullPool,i,()=>gull(this.dynamic,15));o.visible=true;o.position.set(b.x,b.state==='sit'?1:20,b.y*Z)});
 this.piratePool.forEach(o=>o.visible=false);s.pirates.forEach((b,i)=>{let o=this.pool(this.piratePool,i,()=>rival(this.dynamic,56));let p=s.at(b.x,b.y);o.position.set(p.x,0,p.y*Z);o.visible=!b.down});
 this.render()}
}
export class Mole3D extends Board3D{
 constructor(s,c){super(s,c);this.level=null;this.holes=[];this.targets=[];this.hero.root.scale.setScalar(72);this.hero.root.visible=true}
 build(s){
   this.level=s.info;clear(this.fixed);clear(this.marks);this.targets=[];this.holes=[];
   const w=s.scale.width,theme=(s.stage-1)%4;
   const deckColors=['#df9b51','#c77a40','#dcaa69','#ba8158'];
   const deck=mat(deckColors[theme],.67,0,{map:surface('wood')});
   decoPier(this.fixed,w-92,620,w/2,395,{wood:deck,seed:s.stage});
   // The open area above the barrels is a bright ship rail, harbor furniture and island decor.
   box(this.fixed,w/2,2,222*Z,w-116,4,44,M.navy);
   box(this.fixed,w/2,4,222*Z,w-121,1.4,3,M.brass);
   for(let i=0;i<4;i++){
     let x=(i+.5)*w/4;
     cylinder(this.fixed,x,11,216*Z,5,23,M.brass);
     box(this.fixed,x,19,216*Z,5,4,48,M.cream);
   }
   const decor=[];
   const step=Math.min(135,w/8);
   for(let side of [-1,1]){
     const x=w*.5+side*(w*.40);
     decor.push({type:'crate',x,y:0,z:160*Z,scale:28},{type:'barrel',x:x-side*step*.48,y:0,z:172*Z,scale:25},{type:'buoy',x:x+side*18,y:-7,z:96*Z,scale:25});
   }
   for(let i=0;i<3;i++)decor.push({type:i===1?'barrel':'crate',x:w*.5+(i-1)*w*.18,y:0,z:164*Z,scale:24});
   decorateHarbor(T,this.fixed,{positions:decor,seed:s.stage});
   for(const h of s.H){
     const r=h.bw*.405,o=group(this.fixed,h.x,-h.bw*.30,h.y*Z);
     const accent=theme===1?M.red:theme===3?M.teal:M.navy;
     barrel(o,r,h.bw*.65,{open:true,accent});
     // Colored berth stripe grounds each individual well without shifting its hitbox.
     torus(this.fixed,h.x,.85,h.y*Z,r*1.08,2.3,M.brass);
     this.holes.push(o);
     const base=group(this.marks,h.x,0,h.y*Z),shapes={};
     for(const k of ['pirate','helmet','captain','gull','coin','spinach','bomb']){
       const t=k==='gull'?gull(base,r*.8):k==='coin'?coin(base,r*.64):k==='spinach'?can(base,r*.49,r):k==='bomb'?bomb(base,r*.59):rival(base,r*1.62,k==='helmet'?'#e8a737':k==='captain'?'#16549c':'#eb4a49',k);
       t.visible=false;shapes[k]=t;
     }
     const cue=torus(base,0,h.bw*.36,0,r*.93,Math.max(2,r*.07),M.gold||M.brass);cue.visible=false;
     this.targets.push({base,shapes,cue});
   }
 }
 draw(dt){let s=this.origin;this.sync();if(this.level!==s.info||this.holes.length!==s.H.length)this.build(s);s.H.forEach((h,i)=>{const b=this.targets[i];if(!b)return;Object.values(b.shapes).forEach(t=>t.visible=false);b.cue.visible=false;let t=h.t;if(!t)return;const k=t.kind;const key=k==='bomb'?'bomb':k==='gull'?'gull':k==='coin'||k==='gold'?'coin':k==='spinach'||k==='can'||k==='spin'?'spinach':k==='captain'?'captain':k==='helmet'||k==='pot'||k==='tough'?'helmet':'pirate';const o=b.shapes[key];o.visible=t.p>.12;o.position.y=(Math.max(0,t.p)*h.bw*.48)-h.bw*.19;o.scale.setScalar(Math.max(.05,Math.min(1,t.p*1.3)));o.rotation.x=['pirate','helmet','captain'].includes(key)?-.46:0;o.rotation.y=Math.sin(performance.now()*.003+i)*.13;o.rotation.z=t.phase==='hit'?Math.sin(performance.now()*.03)*.3:0;b.cue.visible=t.p>.25;b.cue.material=key==='bomb'?M.red:key==='coin'||key==='spinach'?M.green:M.brass;b.cue.scale.setScalar(1+.018*Math.sin(performance.now()*.008+i));});
 let p=s.p;heroAt(this.hero,Math.max(62,Math.min(s.scale.width-62,p.x)),0,Math.min(675,p.y-25)*Z,p.mode==='punch'?'punch':p.mode==='win'?'win':p.mode==='stand'?'idle':p.mode==='eat'?'load':'run',p.side===-1?1:-1,dt,s.power);this.hero.root.visible=!!s.H.length;
 this.render()}
}
