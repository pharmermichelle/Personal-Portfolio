import { randomInt } from 'node:crypto';

// Only the opening board is unconditional. Never infer access to later levels
// from a browser checkpoint. Each input is a bounded list of pointer centres,
// one per 1/120 s simulation step, ending on loss of a life or a clear.
const W=700,H=500,PY=455,PR=57,BALL=8,PADDLE_TOP=PY-11,PADDLE_HEIGHT=16,PADDLE_GRACE=2;
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
function paddleContact(prevX,prevY,nextX,nextY,oldPaddleX,newPaddleX){
 // Sweep the entire circle against the entire drawn paddle (top, ends and corners).
 // Comparing positions only when the ball crosses the top lets glancing edge
 // contacts slip through on later frames; relative motion handles moving paddles.
 if(nextY<=prevY || prevY-BALL>PADDLE_TOP+PADDLE_HEIGHT)return null;
 const dx=(nextX-prevX)-(newPaddleX-oldPaddleX),dy=nextY-prevY;
 const limits=[
   [prevX-oldPaddleX,dx,-PR-BALL-PADDLE_GRACE,PR+BALL+PADDLE_GRACE],
   [prevY,dy,PADDLE_TOP-BALL-PADDLE_GRACE,PADDLE_TOP+PADDLE_HEIGHT+BALL]
 ];
 let enter=0,exit=1;
 for(const [position,delta,min,max] of limits){
   if(Math.abs(delta)<1e-9){if(position<min||position>max)return null;continue;}
   const a=(min-position)/delta,b=(max-position)/delta;
   enter=Math.max(enter,Math.min(a,b));
   exit=Math.min(exit,Math.max(a,b));
   if(enter>exit)return null;
 }
 if(enter<0||enter>1)return null;
 return {time:enter,paddleCenter:oldPaddleX+(newPaddleX-oldPaddleX)*enter};
}

function serve(s){
  const angle=-.35+randomInt(2**32)/2**32*.7;
  const vx=(Math.sign(angle)||1)*Math.max(70,Math.abs(280*Math.sin(angle)));
  s.ball={x:350,y:PY-26,vx,vy:-Math.sqrt(280**2-vx**2)};
  s.delay=.6;
  s.paddle=350;
}

function tick(s,x){
  const dt=1/120, ball=s.ball, oldPaddleX=s.paddle;
  s.paddle=x;
  if(s.delay>0){s.delay-=dt;return;}
 const prevX=ball.x,prevY=ball.y;
 ball.x+=ball.vx*dt;ball.y+=ball.vy*dt;
 if(ball.x<BALL){ball.x=BALL;ball.vx=Math.abs(ball.vx);}
 if(ball.x>W-BALL){ball.x=W-BALL;ball.vx=-Math.abs(ball.vx);}
 if(ball.y<BALL){ball.y=BALL;ball.vy=Math.abs(ball.vy);}
 const hit=paddleContact(prevX,prevY,ball.x,ball.y,oldPaddleX,s.paddle);
 if(hit){
   const landingX=prevX+(ball.x-prevX)*hit.time;
   ball.x=clamp(landingX,BALL,W-BALL);
   ball.y=PADDLE_TOP-BALL-PADDLE_GRACE;
   const speed=Math.min(590,Math.hypot(ball.vx,ball.vy)*1.012);
   ball.vx=clamp((landingX-hit.paddleCenter)/PR,-.88,.88)*speed;
   ball.vy=-Math.sqrt(Math.max(1,speed*speed-ball.vx*ball.vx));

 }
  for(let i=0;i<36;i++){
    const left=30+i%9*72, top=65+Math.floor(i/9)*31;
    if(!s.active[i] || ball.x+BALL<left || ball.x-BALL>left+64 ||
       ball.y+BALL<top || ball.y-BALL>top+23) continue;
    s.active[i]=false;
    s.score+=10;
    if(prevY+BALL<=top || prevY-BALL>=top+23) ball.vy*=-1;
    else if(prevX+BALL<=left || prevX-BALL>=left+64) ball.vx*=-1;
    else ball.vy*=-1;
    if(s.score===360) s.result={category:'opening-board',cleared:true,lives:s.lives};
    break;
  }
  if(ball.y>H+BALL && !s.result){
    if(--s.lives===0) s.result={category:'opening-board',cleared:false,lives:0};
    else serve(s);
  }
}

export function bricks(s,input,elapsed){
  if(input===undefined){
    s.ticks=0;s.lives=3;s.active=Array(36).fill(true);
    serve(s);
  }else{
    if(!Array.isArray(input) || !input.length || input.length>120 ||
        (s.ticks+input.length)*1000>elapsed*120) throw new RangeError();
    const lives=s.lives;
    for(const x of input){
      if(s.lives!==lives || s.result || !Number.isFinite(x) || x<70 || x>630)
        throw new RangeError();
      tick(s,x);
      s.ticks++;
    }
  }
  return {level:1,ball:s.ball,delay:s.delay,lives:s.lives,active:s.active,
    paddle:s.paddle,ticks:s.ticks,score:s.score};
}
