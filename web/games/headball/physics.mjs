// Head football uses the original Volley fixed-step arcade model:
// circular head impacts, substeps, velocity limits, jumping and gravity.
// Changed: free pitch, two goals, crossbar collisions, kicks, score and timed matches.
export const G={WALL:550,GOAL_H:215,GOAL_DEPTH:87,BALL_R:26,GRAV:1180,CEIL:620,P_HEAD:133,P_R:55,P_HALF:39,SPEED:420,JUMP:935,P_GRAV:2650,MAX_BALL:1280,STEP:1/120};
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
const sign=x=>x<0?-1:1;
export function player(side){return{side,x:side*280,y:0,vx:0,vy:0,face:-side,ground:true,hitT:0,kickT:0,kickDelay:0,shot:false}}
export function stageRules(level){return{duration:Math.max(42,65-Math.floor((level-1)/4)*2),speed:Math.min(1.12,.72+level*.022),skill:Math.min(.87,.32+level*.035),goalLimit:Math.min(7,3+Math.floor((level-1)/4)),jump:Math.min(1.04,.79+level*.012)}}
export function newWorld(level=1){let r=stageRules(level);let w={level,rules:r,t:0,score:[0,0],players:[player(-1),player(1)],ball:{x:0,y:320,vx:0,vy:0,ang:0,spin:0,fire:false},remaining:r.duration,phase:'kickoff',phaseT:0,winner:null,lastGoal:null,extra:false,boost:0,goals:0};resetKickoff(w);return w}
export function resetKickoff(w){for(const p of w.players)Object.assign(p,player(p.side));Object.assign(w.ball,{x:0,y:320,vx:0,vy:0,ang:0,spin:0,fire:false});w.phase='kickoff';w.phaseT=.85;w.stall=0;}
function result(w){if(w.score[0]===w.score[1]){w.extra=true;w.remaining=15;w.phase='kickoff';resetKickoff(w);return}w.winner=w.score[0]>w.score[1]?0:1;w.phase='over';w.phaseT=0;}
export function extend(w){if(w.winner!==1||w.extended)return false;w.extended=true;w.rules.goalLimit=Math.max(w.rules.goalLimit,w.score[1]+2);w.remaining=18;w.winner=null;w.extra=false;resetKickoff(w);return true}
export function scoreGoal(w,i,ev=()=>{}){if(w.phase!=='play')return false;w.score[i]++;w.goals++;w.lastGoal=i;w.phase='goal';w.phaseT=1.2;w.ball.vx*=.15;w.ball.vy=50;ev('goal',i);return true}
function move(p,input,dt){const m=clamp(input.move||0,-1,1);p.vx=m*G.SPEED*(input.speed||1);if(Math.abs(p.vx)>5)p.face=sign(p.vx);
 if(input.jump&&p.ground){p.ground=false;p.vy=G.JUMP*(input.jumpPow||1)}
 if(!p.ground)p.vy-=G.P_GRAV*dt;
 p.x=clamp(p.x+p.vx*dt,-G.WALL+G.P_HALF,G.WALL-G.P_HALF);p.y+=p.vy*dt;if(p.y<=0){p.y=0;p.vy=0;p.ground=true}
 p.hitT=Math.max(0,p.hitT-dt);p.kickDelay=Math.max(0,p.kickDelay-dt);p.kickT=Math.max(0,p.kickT-dt);
 if(input.kick&&!p.kickDelay){p.kickT=.22;p.kickDelay=.45;p.shot=false}
}
function separate(a,b){if(Math.abs(a.y-b.y)>105)return;let d=b.x-a.x;if(Math.abs(d)>=G.P_HALF*1.55)return;let n=d>=0?1:-1,amt=(G.P_HALF*1.55-Math.abs(d))/2;a.x=clamp(a.x-n*amt,-G.WALL+G.P_HALF,G.WALL-G.P_HALF);b.x=clamp(b.x+n*amt,-G.WALL+G.P_HALF,G.WALL-G.P_HALF)}
function collision(w,p,b,cx,cy,r,kick,ev){let dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy),m=r+G.BALL_R;if(d>=m||p.hitT>0)return;
 let nx=d>.001?dx/d:p.face,ny=d>.001?dy/d:.3;
 b.x=cx+nx*(m+.8);b.y=Math.max(G.BALL_R,cy+ny*(m+.8));
 let vn=(b.vx-p.vx)*nx+(b.vy-p.vy)*ny;if(vn>=0&&!kick)return;
 if(kick){let toward=p.face;let power=p.side===-1&&w.boost>0?1.25:1;b.vx=(920*toward+p.vx*.22)*power;b.vy=clamp(265+dy*4,165,500)*power;p.shot=true;b.fire=power>1;p.hitT=.14;ev('kick',p.side)}
 else {let k=Math.max(450,-vn*1.2);b.vx=nx*k+p.vx*.35;b.vy=Math.max(220,ny*k+p.vy*.34);p.hitT=.13;b.fire=false;ev('head',p.side)}
 b.spin=-b.vx*.024;
}
function barCollision(b,x){const cx=x,cy=G.GOAL_H,dx=b.x-cx,dy=b.y-cy,d=Math.hypot(dx,dy),m=G.BALL_R+7;if(d<m){let nx=d>.001?dx/d:-sign(x),ny=d>.001?dy/d:1;b.x=cx+nx*(m+.5);b.y=cy+ny*(m+.5);let vn=b.vx*nx+b.vy*ny;if(vn<0){b.vx-=1.72*vn*nx;b.vy-=1.72*vn*ny}}}
function ballStep(w,h,ev){let b=w.ball,R=G.BALL_R;b.vy-=G.GRAV*h;b.x+=b.vx*h;b.y+=b.vy*h;b.ang+=b.spin*h;
 if(b.y<R){b.y=R;b.vy=Math.abs(b.vy)*.61;b.vx*=.985;if(Math.abs(b.vy)<45)b.vy=0}
 if(b.y>G.CEIL-R){b.y=G.CEIL-R;b.vy=-Math.abs(b.vy)*.7}
 for(const p of w.players){if(p.kickT>0&&!p.shot)collision(w,p,b,p.x+p.face*64,p.y+48,52,true,ev);collision(w,p,b,p.x,p.y+G.P_HEAD,G.P_R,false,ev);collision(w,p,b,p.x,p.y+47,38,false,ev)}
 for(const x of [-G.WALL,G.WALL])barCollision(b,x);
 if(Math.abs(b.x)>G.WALL-R&&b.y+R>G.GOAL_H){b.x=sign(b.x)*(G.WALL-R);b.vx=-sign(b.x)*Math.abs(b.vx)*.75}
 if(Math.abs(b.x)>G.WALL+R&&b.y+R<G.GOAL_H){scoreGoal(w,b.x>0?0:1,ev);return}
 let sp=Math.hypot(b.vx,b.vy);if(sp>G.MAX_BALL){b.vx*=G.MAX_BALL/sp;b.vy*=G.MAX_BALL/sp}
}
export function ai(w){const p=w.players[1],b=w.ball,r=w.rules,anticipate=clamp((b.y-90)/430,0,.8)*r.skill;
 let target=clamp(b.x+b.vx*anticipate+(b.x<p.x?48:22),-G.WALL+70,G.WALL-64);
 // Guard the right goal for incoming fast shots instead of chasing beyond the ball.
 if(b.vx>250&&b.x>0&&b.y<350)target=clamp(Math.max(target,b.x+72),15,G.WALL-60);
 const delta=target-p.x,move=Math.abs(delta)<15?0:clamp(delta/55,-1,1);let dx=b.x-p.x;
 return{move,jump:p.ground&&Math.abs(dx+b.vx*.13)<118&&b.y>158&&b.y<430,kick:Math.abs(dx)<115&&b.y<p.y+103&&dx*p.face>-20,speed:r.speed,jumpPow:r.jump}}
export function step(w,dt,user={},ev=()=>{}){if(w.phase==='over'||w.phase==='pause')return;w.t+=dt;w.boost=Math.max(0,w.boost-dt);
 if(w.phase==='goal'){w.phaseT-=dt;if(w.phaseT<=0){if(w.score.some(s=>s>=w.rules.goalLimit)||(w.extra&&w.score[0]!==w.score[1])||w.remaining<=0)result(w);else resetKickoff(w)}return}
 if(w.phase==='kickoff'){w.phaseT-=dt;if(w.phaseT<=0)w.phase='play';else return;}
 move(w.players[0],{...user,speed:w.boost>0?1.08:1},dt);move(w.players[1],ai(w),dt);separate(...w.players);
 for(let i=0;i<3&&w.phase==='play';i++)ballStep(w,dt/3,ev);
 if(w.phase!=='play')return;
 w.remaining=Math.max(0,w.remaining-dt);if(w.remaining<=0)result(w);
 // No motionless ball traps: tiny bounce after 2.2 s of stationary midfield play.
 if(Math.abs(w.ball.vx)<25&&Math.abs(w.ball.vy)<25&&w.ball.y<=G.BALL_R+2){w.stall+=dt;if(w.stall>2.2){w.ball.vy=360;w.ball.vx=w.ball.x>0?-130:130;w.stall=0}}else w.stall=0;
}
