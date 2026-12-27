import assert from 'node:assert/strict';
import {G,newWorld,step,scoreGoal,extend,stageRules} from '../web/games/headball/physics.mjs';
function live(w){w.phase='play';return w}
function tick(w,n=1,input={}){for(let i=0;i<n;i++)step(w,G.STEP,input)}
let w=live(newWorld(1));w.ball.x=G.WALL+G.BALL_R-3;w.ball.y=65;w.ball.vx=900;tick(w);assert.equal(w.score[0],1);assert.equal(w.score[1],0);assert.equal(w.phase,'goal');assert.equal(scoreGoal(w,0),false);
w=live(newWorld(1));w.ball.x=-G.WALL-G.BALL_R+3;w.ball.y=65;w.ball.vx=-900;tick(w);assert.equal(w.score[1],1);
w=live(newWorld(1));w.ball.x=G.WALL-G.BALL_R-1;w.ball.y=300;w.ball.vx=900;tick(w);assert.equal(w.score[0],0);assert.ok(w.ball.vx<0);
w=live(newWorld(1));let a=w.players[0];w.ball.x=a.x+54;w.ball.y=47;w.ball.vx=0;tick(w,2,{kick:true});assert.ok(w.ball.vx>500,'kick generates horizontal power');
w=live(newWorld(1));let x=w.players[0].x;tick(w,15,{move:1,jump:true});assert.ok(w.players[0].x>x+30);assert.ok(w.players[0].y>50);tick(w,120);assert.ok(w.players[0].ground);
w=live(newWorld(1));w.remaining=0.001;w.score=[1,0];tick(w);assert.equal(w.winner,0);assert.equal(w.phase,'over');
w=live(newWorld(1));w.remaining=.001;tick(w);assert.equal(w.extra,true);assert.equal(w.phase,'kickoff');
w=live(newWorld(1));w.score=[0,2];w.remaining=.001;tick(w);assert.equal(w.winner,1);assert.equal(extend(w),true);assert.equal(w.remaining,18);assert.equal(extend(w),false);
for(let level of [1,5,20,10000]){w=newWorld(level);for(let i=0;i<120*100;i++){let p=w.players[0],b=w.ball;step(w,G.STEP,{move:Math.sign(b.x-p.x),jump:b.y>170&&Math.abs(b.x-p.x)<120,kick:b.y<110&&Math.abs(b.x-p.x)<115});assert.ok(Number.isFinite(w.ball.x)&&Math.abs(w.ball.x)<750);assert.ok(Number.isFinite(w.ball.y)&&w.ball.y>=0&&w.ball.y<700);if(w.phase==='over')break}assert.ok(w.score.every(Number.isSafeInteger))}
assert.ok(stageRules(9).speed>stageRules(1).speed);assert.ok(stageRules(9).goalLimit>stageRules(1).goalLimit);
console.log('PASS: left/right goals, above-crossbar rebound, kick, jump/move, win, tie overtime, rewarded extension, 4 long-run AI simulations, increasing stages.');
