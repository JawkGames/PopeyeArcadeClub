// Shared renderer entry: real 3-D rig and Three.js (bundled alongside world.js).
import * as T from 'three';
import {Hero} from './rig/view/hero.js';
import {loadRig,harborWater} from './world.js';
import {decorateHarbor} from './club-decor.js';
const PI=Math.PI;
const mat=(color,roughness=.55,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
const M={grass:mat('#20ac51',.67),lightGrass:mat('#40c763',.74),white:mat('#fffbe9'),net:mat('#e5f4ef'),wood:mat('#c78445',.64),edge:mat('#1e7b66'),navy:mat('#13527d'),blue:mat('#03b7dd'),red:mat('#f34b43'),gold:mat('#ffd162',.31,.30),sea:mat('#05b2ce'),skin:mat('#f2af75'),hair:mat('#443026'),black:mat('#1e2a38'),ball:mat('#fffdf1',.36),darkball:mat('#172e42'),iron:mat('#90b6ce',.38,.3)};
const boxG=new T.BoxGeometry(1,1,1),sphereG=new T.SphereGeometry(1,24,16),cylG=new T.CylinderGeometry(1,1,1,18);
function group(parent,x=0,y=0,z=0){const n=new T.Group();parent.add(n);n.position.set(x,y,z);return n}
function mesh(parent,g,m,x=0,y=0,z=0){const n=new T.Mesh(g,m);parent.add(n);n.position.set(x,y,z);n.castShadow=true;n.receiveShadow=true;return n}
function box(p,x,y,z,w,h,d,m){const n=mesh(p,boxG,m,x,y,z);n.scale.set(w,h,d);return n}
function sph(p,x,y,z,r,m,sx=1,sy=1,sz=1){const n=mesh(p,sphereG,m,x,y,z);n.scale.set(r*sx,r*sy,r*sz);return n}
function cyl(p,x,y,z,r,h,m){const n=mesh(p,cylG,m,x,y,z);n.scale.set(r,h,r);return n}
function beam(p,a,b,r,m){const v=new T.Vector3(...b).sub(new T.Vector3(...a)),n=cyl(p,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,v.length(),m);n.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),v.normalize());return n}
function rival(parent){const p=group(parent);const torso=group(p,0,65,0);sph(torso,0,0,0,42,M.red,1.03,1.16,.67);box(torso,0,-24,2,69,18,47,M.navy);box(torso,0,-24,28,20,14,5,M.gold);
 const skull=group(p,0,133,0);sph(skull,0,0,0,57,M.skin,.94,1,.78);sph(skull,0,-27,29,24,M.skin,1.8,.60,.65);for(const x of [-35,35])sph(skull,x,0,0,18,M.skin,.75,1,1);
 // Big expressive head, captain's cap, red jersey and short boots.
 cyl(skull,0,42,0,48,22,M.navy);sph(skull,0,29,39,35,M.navy,1.27,.14,.70);box(skull,0,44,46,25,14,4,M.gold);
 for(const x of [-20,20]){sph(skull,x,4,40,14,M.white,.88,1.0,.36);sph(skull,x+2,4,45,6,M.black,.78,1,.7);const brow=sph(skull,x,22,36,17,M.hair,1.1,.21,.4);brow.rotation.z=x>0?.13:-.13;}
 sph(skull,0,-4,45,13,M.skin,1.1,.84,.9);for(const x of [-15,15]){let s=sph(skull,x,-19,42,18,M.hair,1,.31,.43);s.rotation.z=x/50}box(skull,0,-29,41,27,5,5,M.hair);
 let legs=[],arms=[];for(const x of [-1,1]){let a=group(p,x*37,84,0);sph(a,0,-15,0,22,M.red,.73,1.2,.8);sph(a,x*6,-35,2,22,M.skin,.72,.88,.65);arms.push(a);let l=group(p,x*20,38,0);sph(l,0,-13,0,19,M.navy,.8,1.05,.77);sph(l,0,-31,8,17,M.wood,1.1,.53,1.2);legs.push(l)}
 return{root:p,skull,legs,arms};
}
function football(groupParent){const b=group(groupParent);sph(b,0,0,0,26,M.ball);let phi=(1+Math.sqrt(5))/2,verts=[];for(const a of [-1,1])for(const c of [-1,1])verts.push([0,a,c*phi],[a,c*phi,0],[a*phi,0,c]);for(const v of verts){let n=new T.Vector3(...v).normalize();let tangent=new T.Vector3(0,1,0);if(Math.abs(n.dot(tangent))>.9)tangent.set(1,0,0);tangent.cross(n).normalize();let bitangent=new T.Vector3().crossVectors(n,tangent).normalize();const pts=[...n.clone().multiplyScalar(27.15).toArray()];for(let i=0;i<5;i++){let a=2*PI*i/5;let dir=n.clone().multiplyScalar(.94).addScaledVector(tangent,Math.cos(a)*.33).addScaledVector(bitangent,Math.sin(a)*.33).normalize().multiplyScalar(27.30);pts.push(...dir.toArray())}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pts,3));let ids=[];for(let j=1;j<=5;j++)ids.push(0,j,j===5?1:j+1);geo.setIndex(ids);geo.computeVertexNormals();const p=mesh(b,geo,M.darkball);p.material.side=T.DoubleSide;p.castShadow=false;p.receiveShadow=false;
 }return b}
function goal(parent,side){const g=group(parent),x=side*550,back=x+side*90,H=215,zz=80,col=side<0?M.blue:M.red;
 for(const z of [-zz,zz]){beam(g,[x,0,z],[x,H,z],7,M.white);beam(g,[x,H,z],[back,H,z],5,M.white);beam(g,[back,0,z],[back,H,z],5,col);beam(g,[x,1,z],[back,1,z],5,col)}
 beam(g,[x,H,-zz],[x,H,zz],7,M.white);beam(g,[back,H,-zz],[back,H,zz],4,M.white);beam(g,[back,3,-zz],[back,3,zz],4,col);
 // Nets are genuine 3D line geometry, never a center volleyball net.
 const pos=[],line=(a,b)=>pos.push(...a,...b);for(let y=12;y<H;y+=17){line([back,y,-zz],[back,y,zz]);for(let z of [-zz,zz])line([x,y,z],[back,y,z])}
 for(let z=-zz;z<=zz;z+=16){line([back,0,z],[back,H,z]);line([x,H,z],[back,H,z])}
 for(let k=1;k<6;k++){let px=x+(back-x)*k/6;for(let z of [-zz,zz])line([px,0,z],[px,H,z]);line([px,H,-zz],[px,H,zz])}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.add(new T.LineSegments(geo,new T.LineBasicMaterial({color:'#e8faf5',opacity:.7,transparent:true})));return g;
}
export class HeadballView{
 static async create(host){await loadRig();return new HeadballView(host)}
 constructor(host){this.host=host;this.scene=new T.Scene();this.scene.background=new T.Color('#92dcef');this.camera=new T.OrthographicCamera(-690,690,388,-388,1,5000);this.camera.position.set(0,425,1460);this.camera.lookAt(0,270,0);
 this.r=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:true});this.r.setPixelRatio(Math.min(1.6,devicePixelRatio||1));this.r.setSize(1280,720,false);this.r.outputColorSpace=T.SRGBColorSpace;this.r.toneMapping=T.NeutralToneMapping;this.r.toneMappingExposure=1.02;this.r.shadowMap.enabled=true;this.r.shadowMap.type=T.PCFSoftShadowMap;host.append(this.r.domElement);
 this.scene.add(new T.HemisphereLight('#fff6dc','#3694a6',1.25));let sun=new T.DirectionalLight('#fff0d2',2.25);sun.position.set(-450,950,600);sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-770,right:770,top:680,bottom:-680,near:1,far:2500});sun.shadow.normalBias=.7;this.scene.add(sun);
 this.bg=group(this.scene);this.fx=group(this.scene);this.hero=new Hero('sailor');this.hero.root.scale.setScalar(200/2.1);this.scene.add(this.hero.root);this.rival=rival(this.scene);this.ball=football(this.scene);this.confetti=[];this.last=-1;
 this.coast=new T.TextureLoader().load(new URL('../games/volley/assets/coast.webp',import.meta.url).href);this.coast.colorSpace=T.SRGBColorSpace;this.build(1);window.addEventListener('pagehide',()=>this.dispose(),{once:true});
 }
 build(level){this.last=level;for(const c of [...this.bg.children]){c.traverse(o=>{if(o.userData.clubDecor)o.dispose?.()});this.bg.remove(c)}let p=this.bg;box(p,0,-22,0,1390,42,555,M.edge);box(p,0,-5,0,1365,10,545,M.grass);
 for(let i=0;i<12;i++)box(p,-550+(i+.5)*1100/12,.25,0,1100/12,.5,400,i%2?M.lightGrass:M.grass);
 for(const z of [-198,198])box(p,0,1,z,1100,2,4,M.white);for(const x of [-550,0,550])box(p,x,1,0,4,2,396,M.white);
 const ring=mesh(p,new T.TorusGeometry(98,2,8,48),M.white,0,2,0);ring.rotation.x=PI/2;cyl(p,0,2,0,4,2,M.white);
 for(const s of [-1,1]){for(let z of [-130,130])box(p,s*465,1.5,z,170,2,4,M.white);box(p,s*380,1.5,0,4,2,260,M.white);goal(p,s)}
 harborWater(p,0,-29,-140,2400,1400,level+91);
 const coast=mesh(p,new T.PlaneGeometry(2160,1240),new T.MeshBasicMaterial({map:this.coast,transparent:true,depthWrite:false}),0,410,-720);coast.castShadow=false;coast.receiveShadow=false;
 // Maritime rail, colored pennants and timing-board frame behind pitch.
 for(let x=-640;x<=640;x+=80){cyl(p,x,23,-260,5,46,M.wood);cyl(p,x,47,-260,7,5,M.gold);if(x<640)beam(p,[x,39,-260],[x+80,39,-260],3,M.white)}
 for(const s of [-1,1]){let x=s*655;cyl(p,x,163,-225,5,326,M.iron);const f=box(p,x+s*37,300,-225,74,45,4,s===-1?M.blue:M.red);f.rotation.y=s*.13}
 const decor=[];
 for(const side of [-1,1]){
  const x=side*565;
  decor.push({type:'palm',x,y:0,z:-310,scale:39},{type:'shrub',x:x+side*54,y:0,z:-293,scale:21},{type:'flowers',x:x-side*41,y:0,z:-276,scale:13});
  decor.push({type:'crate',x:side*660,y:0,z:-239,scale:22},{type:'barrel',x:side*690,y:0,z:-272,scale:19});
 }
 for(let i=0;i<3;i++)decor.push({type:'cloud',x:-610+i*580,y:365+(i%2)*42,z:-570,scale:38+(i%2)*9});
 decorateHarbor(T,p,{positions:decor,seed:level});
 this.scene.background.set(['#6ed1fa','#70dce8','#ffc080','#99d0fa','#77c7f0','#7ee0d8'][(level-1)%6]);
 }
 celebrate(side){for(const c of this.confetti)c.obj.removeFromParent();this.confetti=[];let colors=[M.gold,M.blue,M.white,M.red,M.lightGrass];for(let i=0;i<26;i++){const o=box(this.fx,side*490,210,0,7,6,4,colors[i%5]);this.confetti.push({obj:o,vx:(Math.random()-.5)*380,vy:160+Math.random()*220,vz:(Math.random()-.5)*190,t:1.3})}}
 draw(w,dt){if(this.disposed)return;if(w.level!==this.last)this.build(w.level);const a=w.players[0],b=w.players[1],ball=w.ball;let pose=w.phase==='goal'&&w.lastGoal===0?'win':a.kickT>0?'jump':!a.ground?(a.vy>0?'jump':'fall'):Math.abs(a.vx)>10?'run':'idle';this.hero.root.position.set(a.x,a.y,0);this.hero.update(dt,{dir:a.face,vs:Math.abs(a.vx)/100,vy:a.vy/100,golden:w.boost,inv:0,hurt:0,yaw:.6},pose);
 const r=this.rival;r.root.position.set(b.x,b.y,0);r.root.rotation.y=b.face*.65;r.root.rotation.z=b.ground?Math.sin(w.t*15)*Math.min(.05,Math.abs(b.vx)/7000):-.08*b.face;for(let i=0;i<2;i++){let k=i?1:-1;r.legs[i].rotation.x=b.ground?Math.sin(w.t*15)*k*Math.min(.75,Math.abs(b.vx)/550):.8*k;r.arms[i].rotation.x=b.ground?-Math.sin(w.t*15)*k*Math.min(.5,Math.abs(b.vx)/700):-.6}r.skull.rotation.z=w.phase==='goal'&&w.lastGoal===1?Math.sin(w.t*12)*.15:0;
 this.ball.position.set(ball.x,ball.y,0);this.ball.rotation.z=ball.ang;this.ball.rotation.x=ball.ang*.3;
 for(const c of this.confetti){c.t-=dt;c.vy-=350*dt;c.obj.position.x+=c.vx*dt;c.obj.position.y+=c.vy*dt;c.obj.position.z+=c.vz*dt;c.obj.rotation.x+=dt*6;c.obj.rotation.y+=dt*4;c.obj.visible=c.t>0}
 this.r.render(this.scene,this.camera);
 }
 dispose(){if(this.disposed)return;this.disposed=true;this.r.dispose();this.r.forceContextLoss();this.r.domElement.remove()}
}
