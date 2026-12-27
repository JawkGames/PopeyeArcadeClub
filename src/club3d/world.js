/* Shared, real Three.js presentation for the collection's original 2D simulations.
   Coordinates / timers / hit detection remain owned by each original game. */
import * as T from 'three';
import { Hero } from './rig/view/hero.js';
import { loadModels } from './rig/view/models.js';
import { uni } from './rig/view/clay.js';
export { T };
let rig;
export function loadRig(){if(!rig){uni.uFogD.value.set(1e5,2e5,0);rig=loadModels(new URL('../games/billiards/assets/',import.meta.url).href)}return rig}
const Z=1.11803398875, PI=Math.PI;
const mat=(color,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const M={wood:mat('#bc7741'),edge:mat('#81502d'),navy:mat('#22536b'),brass:mat('#e7b94a',.34,.28),sand:mat('#edcf91'),sea:mat('#1598bc',.45,.12),grass:mat('#57b95e'),red:mat('#e64737'),white:mat('#fff6dd'),dark:mat('#253447'),green:mat('#51a95c'),steel:mat('#68869b',.37,.35)};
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
function clear(g){for(const c of [...g.children])g.remove(c)}
function createHero(parent,size){const h=new Hero('sailor');h.root.scale.setScalar(size/2.1);parent.add(h.root);return h}
function heroAt(h,x,y,z,pose='idle',dir=1,dt=.016,power=0){h.root.position.set(x,y,z);h.update(dt,{dir,vs:pose==='run'?4:0,vy:0,punch:pose==='punch'?.12:0,combo:1,golden:power,inv:0,hurt:0,yaw:.25},pose)}
function barrel(parent,r,h){const o=group(parent);let main=cylinder(o,0,h*.49,0,r,h,M.wood);main.scale.z*=1.02;for(let i=0;i<10;i++){const a=i/10*PI*2;let s=box(o,Math.sin(a)*r*.985,h*.49,Math.cos(a)*r*.985,.8,h*.88,1.2,M.edge);s.rotation.y=a}for(let k of [.12,.78])torus(o,0,h*k,0,r*1.015,Math.max(1,r*.055),M.steel);return o}
function crate(parent,size){let o=group(parent);box(o,0,size*.38,0,size,size*.76,size,M.wood);for(let y of [size*.1,size*.66])box(o,0,y,size*.51,size,3,3,M.edge);for(let x of [-size*.42,size*.42])box(o,x,size*.38,size*.51,3,size*.75,3,M.edge);return o}
function can(parent,r,h,color=M.green){let o=group(parent);cylinder(o,0,h/2,0,r,h,color);cylinder(o,0,h+.3,0,r*1.02,2,M.brass);cylinder(o,0,1,0,r*1.02,2,M.steel);return o}
function coin(parent,r){let o=group(parent);let d=cylinder(o,0,r,0,r,3,M.brass);d.rotation.x=PI/2;return o}
function buoy(parent,r){let o=group(parent);ball(o,0,r*.5,0,r,M.red).scale.y=r*.6;torus(o,0,r*.5,0,r*.88,r*.17,M.white);return o}
function rival(parent,size,color='#8a3746',kind='pirate'){const o=group(parent);let skin=mat('#eab380'),shirt=mat(color),hair=mat('#382922');ball(o,0,size*.48,0,size*.30,shirt);const head=ball(o,0,size*.90,0,size*.29,skin);head.scale.y*=1.08;ball(o,0,size*.80,size*.14,size*.23,hair).scale.y*=.54;let hat=cylinder(o,0,size*1.12,0,size*.32,size*.09,M.navy);ball(o,size*.15,size*.94,size*.24,size*.045,M.white);ball(o,-size*.15,size*.94,size*.24,size*.045,M.white);ball(o,size*.15,size*.94,size*.27,size*.021,M.dark);ball(o,-size*.15,size*.94,size*.27,size*.021,M.dark);for(const sign of [-1,1]){ball(o,sign*size*.32,size*.52,0,size*.13,skin);box(o,sign*size*.13,size*.13,0,size*.17,size*.27,size*.2,M.dark);ball(o,sign*size*.13,size*.02,size*.08,size*.12,M.edge).scale.y*=.45;}if(kind==='captain'){cylinder(o,0,size*1.19,0,size*.30,size*.13,M.brass)}return o}
function gull(parent,r){let o=group(parent);ball(o,0,r*.3,0,r*.55,M.white);let w=ball(o,r*.5,r*.25,0,r*.7,M.white);w.scale.y*=.25;w.scale.z*=.5;const v=ball(o,-r*.5,r*.25,0,r*.7,M.white);v.scale.y*=.25;v.scale.z*=.5;ball(o,0,r*.55,r*.5,r*.32,M.white);let b=mesh(o,new T.ConeGeometry(r*.2,r*.6,8),M.brass,0,r*.5,r*.92);b.rotation.x=PI/2;return o}
function bomb(parent,r){let o=group(parent);ball(o,0,r,0,r,M.dark);cylinder(o,0,r*1.96,0,r*.22,r*.32,M.steel);ball(o,r*.15,r*2.25,0,r*.19,M.brass);return o}
class Scene3D{
 constructor(w,h,{alpha=false,side=false}={}){this.w=w;this.h=h;this.scene=new T.Scene;this.scene.background=alpha?null:new T.Color('#92dcec');this.camera=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,1,20000);this.cam= this.camera;this.r=new T.WebGLRenderer({antialias:true,alpha,preserveDrawingBuffer:true,powerPreference:'high-performance'});this.r.setPixelRatio(1);this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.ACESFilmicToneMapping;this.r.toneMappingExposure=1.18;this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;this.resize(w,h);const hemi=new T.HemisphereLight('#fff2d0','#478b91',2.15);this.scene.add(hemi);this.sun=new T.DirectionalLight('#fff1d9',2.6);this.sun.position.set(-650,1100,550);this.sun.castShadow=true;this.sun.shadow.mapSize.set(1024,1024);this.sun.shadow.camera.left=-1000;this.sun.shadow.camera.right=1000;this.sun.shadow.camera.top=1000;this.sun.shadow.camera.bottom=-1000;this.sun.shadow.camera.near=5;this.sun.shadow.camera.far=4000;this.sun.shadow.bias=-.0005;this.scene.add(this.sun,this.sun.target);this.fixed=group(this.scene);this.dynamic=group(this.scene);}
 resize(w,h){this.w=w;this.h=h;const scale=Math.min(1,1150/Math.max(w,h));this.r.setSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),false)}
 ground(x,y,zoom=1){const w=this.w/zoom,h=this.h/zoom;Object.assign(this.cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});this.cam.updateProjectionMatrix();this.cam.position.set(x,1000,y*Z+500);this.cam.lookAt(x,0,y*Z);this.sun.target.position.set(x,0,y*Z);this.sun.position.set(x-650,1100,y*Z+550);}
 front(x,y,K=1){const w=this.w/K,h=this.h/K;Object.assign(this.cam,{left:-w/2,right:w/2,top:h/2,bottom:-h/2});this.cam.updateProjectionMatrix();this.cam.position.set(x,y+205,1100);this.cam.lookAt(x,y,0);}
 render(ctx){this.r.render(this.scene,this.cam);if(ctx){ctx.save();ctx.setTransform(1,0,0,1,0,0);ctx.clearRect(0,0,this.w,this.h);ctx.drawImage(this.r.domElement,0,0,this.w,this.h);ctx.restore();}}
}
function decoPier(g,w,h,cx=w/2,cy=h/2){box(g,cx,-16,cy*Z,w+100,30,(h+120)*Z,M.sea);box(g,cx,-5,cy*Z,w,10,h*Z,M.wood);for(let x=cx-w/2+20;x<cx+w/2;x+=50)box(g,x,.1,cy*Z,1.5,.3,h*Z,M.edge);for(let k=0;k<18;k++){const x=cx-w*.65+(k%2)*w*1.3,y=cy-h*.65+(k*61)%(h*1.3);box(g,x,-1,y*Z,22+(k%4)*5,.5,3,M.white)}for(let z=cy-h/2+35;z<cy+h/2;z+=100)for(let x of [cx-w/2+13,cx+w/2-13]){cylinder(g,x,0,z*Z,7,30,M.navy);cylinder(g,x,17,z*Z,8,5,M.brass)}}
function shapeMesh(parent,pts,height,material,level=0){let s=new T.Shape;pts.forEach(([x,z],i)=>i?s.lineTo(x,-z*Z):s.moveTo(x,-z*Z));s.closePath();let geom=new T.ExtrudeGeometry(s,{depth:height,bevelEnabled:true,bevelThickness:.8,bevelSize:.8,bevelSegments:1,steps:1});let n=mesh(parent,geom,material,0,level,0);n.rotation.x=-PI/2;return n}
function shapePoints(s){if(s[0]==='r')return [[s[1],s[2]],[s[1]+s[3],s[2]],[s[1]+s[3],s[2]+s[4]],[s[1],s[2]+s[4]]];if(s[0]==='c')return Array.from({length:32},(_,i)=>[s[1]+s[3]*Math.cos(i*PI/16),s[2]+s[3]*Math.sin(i*PI/16)]);return s[1]}
function ping(Tm,period,phase=0){const t=((Tm/period+phase)%1+1)%1,u=t<.5?t*2:2-t*2;return u*u*(3-2*u)}
function posMover(m,t){if(m.t==='arm')return{a:(m.phase||0)+m.speed*t};if(m.t==='gate')return{a:m.a0+(m.a1-m.a0)*ping(t,m.period,m.phase||0)};const q=ping(t,m.period||3,m.phase||0);return{x:m.x1+(m.x2-m.x1)*q,y:m.y1+(m.y2-m.y1)*q,up:q}}
export class Golf3D extends Scene3D{
 constructor(w,h,physics){super(w,h);this.physics=physics;this.level=null;this.player=createHero(this.dynamic,72);this.ball=ball(this.dynamic,0,9,0,9,M.white);this.movers=[]}
 build(H){clear(this.fixed);this.level=H;const g=this.fixed,d=H.def;box(g,H.w/2,-24,H.h*Z/2,H.w+1050,38,(H.h+1300)*Z,M.sea);shapeMesh(g,d.fair,7,M.edge,-8);shapeMesh(g,d.fair,1,M.grass,-.8);
   this.waves=[];for(const zn of H.zones||[]){const material=zn.t==='water'?M.sea:zn.t==='sand'?M.sand:zn.t==='ice'?mat('#a5deeb'):zn.t==='belt'?M.steel:zn.t==='launch'?M.brass:zn.t==='bump'?M.red:zn.t==='slope'?mat('#9dc76c'):zn.t==='deck'?M.wood:M.grass;if(zn.wave){let o=box(g,0,1.2,0,1,1,1,M.sea);this.waves.push({zn,o})}else shapeMesh(g,shapePoints(zn.s),.5,material,zn.t==='water'?1:.2);for(const e of zn.except||[])shapeMesh(g,shapePoints(e),1,M.grass,2);if(zn.t==='launch'||zn.t==='belt'){let b=zn.box;for(let y=b[1]+12;y<b[3];y+=25){box(g,(b[0]+b[2])/2,3,y*Z,Math.max(5,b[2]-b[0]-8),1,4,M.brass)}}}
   for(const s of H.segs){beam(g,pt(s.ax,s.ay,6),pt(s.bx,s.by,6),Math.max(5,s.rad*1.8),s.m==='stone'?M.steel:s.m==='rail'?M.brass:M.edge)}
   for(const a of H.circles){if(a.bump){torus(g,a.x,8,a.y*Z,a.r*.7,a.r*.27,M.red);cylinder(g,a.x,3,a.y*Z,a.r*.66,4,M.white)}else{let k=barrel(g,a.r,Math.max(12,a.r*1.3));k.position.set(a.x,0,a.y*Z)}}
   for(const b of d.blocks||[]){const[x,y,w,h]=b;box(g,x+w/2,10,(y+h/2)*Z,w,20,h*Z,b[4]==='stone'?M.steel:M.wood)}
   let[x,y]=H.cup;cylinder(g,x,1,y*Z,17,2,M.dark);torus(g,x,2,y*Z,15,2,M.white);cylinder(g,x,41,y*Z,1.7,80,M.white);box(g,x+16,75,y*Z,30,19,2,M.red);
   let tee=H.tee;cylinder(g,tee[0],1,tee[1]*Z,14,2,M.white);
   for(const t of H.tunnels||[]){for(const xy of [t.a,t.b]){if(Array.isArray(xy)&&Number.isFinite(xy[0])&&Number.isFinite(xy[1])){cylinder(g,xy[0],2,xy[1]*Z,14,3,M.dark);torus(g,xy[0],4,xy[1]*Z,16,3,M.brass)}}}
   if(H.spinach){this.spinach=can(g,13,28);this.spinach.position.set(H.spinach[0],0,H.spinach[1]*Z)}else this.spinach=null;
   if(H.anchor){this.anchor=coin(g,13);this.anchor.position.set(H.anchor[0],0,H.anchor[1]*Z)}else this.anchor=null;
   this.movers=H.movers.map(m=>{if(m.t==='arm'||m.t==='gate'){return {m,o:group(g),arms:Array.from({length:m.n||m.arms||1},()=>box(g,0,11,0,Math.max(4,m.w||12),10,80,m.kind==='crane'?M.brass:M.red))}}if(m.t==='slide'||m.t==='boat'){let o=group(g);box(o,0,9,0,m.w||75,18,(m.h||48)*Z,m.t==='boat'?M.red:M.wood);return{m,o}}if(m.t==='bridge'){let o=group(g),[x,y,w,h]=m.r;box(o,0,4,0,w,8,h*Z,M.wood);o.position.set(x+w/2,0,(y+h/2)*Z);return{m,o}}if(m.t==='gull')return{m,o:gull(g,14)};return{m,o:group(g)}});
 }
 draw(game,cam,clock,ctx){if(this.level!==game.H)this.build(game.H);this.ground(cam.x,cam.y,cam.z);const b=game.ball;this.ball.position.set(b.x,9+(b.z||0),b.y*Z);this.ball.visible=(b.sunk||0)<.99;this.ball.scale.setScalar(9*(1-(b.sunk||0)*.65));if(this.spinach)this.spinach.visible=!b.gotSpinach&&!game.spinachUsed;if(this.anchor){this.anchor.visible=!b.gotAnchor&&!game.anchorHad;this.anchor.rotation.y=clock*2.5}
 for(const z of this.waves){const [_,x,y,w,h]=this.physics.zoneShape(game.H,z.zn,game.T);z.o.position.set(x+w/2,1.7,(y+h/2)*Z);z.o.scale.set(w,.7,h*Z)}for(const a of this.movers){const m=a.m,p=this.physics.pose(m,game.T);if(a.arms){let arms=this.physics.moverGeom(m,game.T).arms;a.arms.forEach((obj,i)=>{const[x0,y0,x1,y1]=arms[i];updateBeam(obj,pt(x0,y0,10),pt(x1,y1,10),m.w||10)})}else if(m.t==='bridge'){a.o.rotation.x=(p.up||0)*.8}else if(Number.isFinite(p.x))a.o.position.set(p.x,m.t==='gull'&&p.fly?45:0,p.y*Z);}
 // Caddy at the tee, outside the ball's collision path.
 heroAt(this.player,b.x-35,0,(b.y+32)*Z,b.moving?'run':'idle',1,.016,b.super?1:0);this.player.root.visible=Math.abs(b.x-game.H.tee[0])<200&&Math.abs(b.y-game.H.tee[1])<180;this.render(ctx)}
}
export class Volley3D extends Scene3D{
 constructor(w,h){super(w,h);this.K=.95;this.GY=612;this.front(0,(this.GY-h/2)/this.K,this.K);this.player=createHero(this.dynamic,200);this.opponent=rival(this.dynamic,155,'#913a4a');this.ball=ball(this.dynamic,0,300,0,27,M.white);this.theme=-1;this.coast=new T.TextureLoader().load(new URL('../games/volley/assets/coast.webp',import.meta.url).href);this.coast.colorSpace=T.SRGBColorSpace;this.coastMaterial=new T.MeshBasicMaterial({map:this.coast,transparent:true,depthWrite:false});this.fireMaterial=mat('#ffb433');this.stripes=[];for(const a of [0,PI/2,PI]){const t=mesh(this.ball,new T.TorusGeometry(1,.04,10,32),a===0?M.red:M.navy);t.rotation.set(a,PI/3,0);this.stripes.push(t)}this.ball.scale.setScalar(27)}
 build(theme){this.theme=theme;clear(this.fixed);let g=this.fixed;this.scene.background=new T.Color(['#7fd6f4','#8dddeb','#f5bd81','#a9cce7','#77aacb','#99d7d4'][theme%6]);box(g,0,-12,10,1560,24,830,M.sand);box(g,0,-18,-480,2200,24,800,M.sea);box(g,0,1,-165,1200,2,5,M.white);box(g,0,1,165,1200,2,5,M.white);
 // Actual net and court lines follow the original plane.
 const net=group(g);net.rotation.y=.33;for(let z of [-85,85])cylinder(net,0,111,z,7,222,M.navy);for(let y=18;y<222;y+=15)beam(net,[0,y,-85],[0,y,85],1.8,M.white);for(let z=-80;z<=80;z+=12)beam(net,[0,0,z],[0,222,z],1.5,M.white);beam(net,[0,222,-90],[0,222,90],6,M.red);
 for(let k of [-1,1]){box(g,k*598,2,0,7,4,350,M.white);for(let i=0;i<7;i++){let x=k*(330+i*45);cylinder(g,x,32,-225,5,65,M.wood);if(i<6)box(g,x+22,35,-225,45,3,4,M.white)}}
 // Sunny marina scenery, separate in depth.
 const coast=mesh(g,new T.PlaneGeometry(2100,1180),this.coastMaterial,0,420,-790);coast.castShadow=false;coast.receiveShadow=false;
 for(let i=0;i<0;i++){const x=-860+i*230,y=-490;let m=i%2?M.red:M.navy;box(g,x,30,y,110,60,58,i%2?M.white:M.sand);let roof=mesh(g,new T.ConeGeometry(85,55,4),m,x,85,y);roof.rotation.y=PI/4;box(g,x,24,y+31,26,48,3,M.navy)}
 for(let x of [-490,490]){cylinder(g,x,64,-330,6,128,M.wood);for(let a=0;a<6;a++){let n=ball(g,x+Math.cos(a)*36,132,-330+Math.sin(a)*30,36,M.green);n.scale.y*=.22;}}
 }
 draw(g,clock,ctx){if(this.theme!==g.theme)this.build(g.theme);const w=g.w;let a=w.players[0],b=w.players[1];heroAt(this.player,a.x,a.y*1.018,0,a.ground?(Math.abs(a.vx)>40?'run':'idle'):'jump',Math.sign(a.face)||1,.016,a.superArmed?1:0);this.opponent.position.set(b.x,b.y*1.018,0);this.opponent.rotation.y=b.face*.45;this.opponent.rotation.z=b.ground?Math.sin(clock*9)*Math.min(.13,Math.abs(b.vx)/1600):-.06;this.ball.position.set(w.ball.x,w.ball.y*1.018,0);this.ball.rotation.z=w.ball.ang||0;this.ball.material=w.ball.fire?this.fireMaterial:M.white;this.render(ctx)}
}
class Board3D extends Scene3D{
 constructor(scene,container){super(scene.scale.width,720);this.origin=scene;this.container=container;this.r.domElement.className='club-world3d';container.append(this.r.domElement);this.lastW=scene.scale.width;this.marks=group(this.dynamic);this.hero=createHero(this.dynamic,75);window.addEventListener('pagehide',()=>this.r.dispose(),{once:true});}
 sync(){let w=this.origin.scale.width;if(w!==this.lastW){this.lastW=w;this.resize(w,720);this.level=null}this.ground(w/2,360,1)}
}
export class Snake3D extends Board3D{
 constructor(s,c){super(s,c);this.level=null;this.barrels=[];this.links=[];this.items={};this.tileA=mat('#c2864b');this.tileB=mat('#ba7941');this.ballPool=[];this.gullPool=[];this.piratePool=[];}
 build(s){this.level=s.spec;clear(this.fixed);for(const old of Object.values(this.items))old.removeFromParent();let w=s.scale.width;box(this.fixed,w/2,-20,360*Z,w+100,26,820*Z,M.sea);const first=s.at(0,0),last=s.at(21,13),cell=last.x!==first.x?(last.x-first.x)/21:40;let cols=s.spec?.cols||22,rows=s.spec?.rows||14; // original 22x14 occupancy, no change
 const boardW=cols*cell,boardH=rows*cell;decoPier(this.fixed,boardW+20,boardH+20,s.ox+boardW/2,s.oy+boardH/2);
 // Grid tile bevels / track markings.
 for(let iy=0;iy<rows;iy++)for(let ix=0;ix<cols;ix++){const p=s.at(ix,iy);box(this.fixed,p.x,.4,p.y*Z,cell-.8,.9,(cell-.8)*Z,(ix+iy)%2?this.tileA:this.tileB)}
 for(const key of s.crates.keys()){const[x,y]=key.split(',').map(Number),p=s.at(x,y),o=crate(this.fixed,cell*.85);o.position.set(p.x,1,p.y*Z)}
 this.items.spinach=can(this.dynamic,11,25);this.items.coin=coin(this.dynamic,13);this.items.buoy=buoy(this.dynamic,14);
 }
 pool(arr,i,create){while(arr.length<=i)arr.push(create());return arr[i]}
 draw(dt){let s=this.origin;if(!s.spec)return;this.sync();if(this.level!==s.spec)this.build(s);let a=s.state==='play'?Math.min(1,s.stepT/s.spec.step):1,pts=s.snake.map(k=>s.lerpPos(k,a));if(pts.length){let p=pts[0];heroAt(this.hero,p.x,2,p.y*Z,'run',s.dir===2?-1:1,dt,s.power);this.hero.root.rotation.y=[PI/2,PI, -PI/2,0][s.dir]-.3}
 this.barrels.forEach(o=>o.visible=false);this.links.forEach(o=>o.visible=false);
 for(let i=1;i<pts.length;i++){let p=pts[i],q=pts[i-1],o=this.pool(this.barrels,i-1,()=>barrel(this.dynamic,16,25));o.visible=true;o.position.set(p.x,1,p.y*Z);o.rotation.y=(Math.abs(p.x-q.x)<Math.abs(p.y-q.y)?PI/2:0);let l=this.pool(this.links,i-1,()=>box(this.dynamic,0,0,0,3,3,1,M.brass));l.visible=true;updateBeam(l,pt(p.x,p.y,12),pt(q.x,q.y,12),3)}
 for(const kind of ['spinach','coin','buoy']){const data=kind==='spinach'?s.food:s[kind],o=this.items[kind];o.visible=!!data;if(data){let p=s.at(data.x,data.y);o.position.set(p.x,1,p.y*Z);if(kind==='coin')o.rotation.y+=dt*4}}
 this.ballPool.forEach(o=>o.visible=false);s.balls.forEach((b,i)=>{let o=this.pool(this.ballPool,i,()=>bomb(this.dynamic,12));let p=s.ballPos(b);o.visible=true;o.position.set(p.x,1,p.y*Z);o.scale.setScalar(b.warn>0?.55+.3*Math.sin(performance.now()*.02):1);})
 this.gullPool.forEach(o=>o.visible=false);s.gulls.forEach((b,i)=>{let o=this.pool(this.gullPool,i,()=>gull(this.dynamic,15));o.visible=true;o.position.set(b.x,b.state==='sit'?1:20,b.y*Z)});
 this.piratePool.forEach(o=>o.visible=false);s.pirates.forEach((b,i)=>{let o=this.pool(this.piratePool,i,()=>rival(this.dynamic,56));let p=s.at(b.x,b.y);o.position.set(p.x,0,p.y*Z);o.visible=!b.down});
 this.render()}
}
export class Mole3D extends Board3D{
 constructor(s,c){super(s,c);this.level=null;this.holes=[];this.targets=[];this.hero.root.scale.setScalar(70);this.hero.root.visible=true}
 build(s){this.level=s.info;clear(this.fixed);clear(this.marks);this.targets=[];this.holes=[];decoPier(this.fixed,s.scale.width-40,610,s.scale.width/2,380);for(const h of s.H){const r=h.bw*.40,o=group(this.fixed,h.x,-h.bw*.30,h.y*Z);barrel(o,r,h.bw*.64);cylinder(o,0,h.bw*.65,0,r*.82,2,M.dark);torus(o,0,h.bw*.66,0,r*.9,Math.max(3,r*.09),M.brass);this.holes.push(o);
  const base=group(this.marks,h.x,0,h.y*Z);const shapes={};for(const k of ['pirate','helmet','captain','gull','coin','spinach','bomb']){let t=k==='gull'?gull(base,r*.8):k==='coin'?coin(base,r*.6):k==='spinach'?can(base,r*.45,r):k==='bomb'?bomb(base,r*.59):rival(base,r*1.55,k==='helmet'?'#ad7832':k==='captain'?'#213b78':'#943e4c',k);t.visible=false;shapes[k]=t}this.targets.push({base,shapes})}}
 draw(dt){let s=this.origin;this.sync();if(this.level!==s.info||this.holes.length!==s.H.length)this.build(s);s.H.forEach((h,i)=>{const b=this.targets[i];if(!b)return;Object.values(b.shapes).forEach(t=>t.visible=false);let t=h.t;if(!t)return;const k=t.kind;const key=k==='bomb'?'bomb':k==='gull'?'gull':k==='coin'||k==='gold'?'coin':k==='spinach'||k==='can'||k==='spin'?'spinach':k==='captain'?'captain':k==='helmet'||k==='pot'||k==='tough'?'helmet':'pirate';const o=b.shapes[key];o.visible=t.p>.12;o.position.y=(Math.max(0,t.p)*h.bw*.48)-h.bw*.19;o.scale.setScalar(Math.max(.05,Math.min(1,t.p*1.3)));o.rotation.y=Math.sin(performance.now()*.003+i)*.15;if(t.phase==='hit')o.rotation.z=Math.sin(performance.now()*.03)*.4;});
 let p=s.p;heroAt(this.hero,p.x,0,p.y*Z,p.mode==='punch'?'punch':p.mode==='stand'?'idle':'run',p.side===-1?1:-1,dt,s.power);this.hero.root.visible=!!s.H.length;
 this.render()}
}
