import '../../../retro-run-random.js';
import '../../../minigame/freecell/rules.js';
import '../../../minigame/solitaire/rules.js';
import '../../../minigame/snowbound/slope.js';
import '../../../minigame/plinko/physics.js';

export const replayGames = ['solitaire','freecell','plinko','snowbound','neon-dispatch'];

export function issue(game) {
  if (game === 'solitaire') return { opening: Klondike.deal() };
  if (game === 'freecell') return { opening: FreeCell.deal() };
  if (game === 'plinko') return { seeds: Array.from(crypto.getRandomValues(new Uint32Array(5))) };
  return { seed: crypto.getRandomValues(new Uint32Array(1))[0] };
}

function check(valid) {
  if (!valid) throw Error('Invalid run');
}
const integer = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;

function cards(game, challenge, proof) {
  const free = game === 'freecell';
  const state = structuredClone(challenge.opening);
  const piles = free ? state : state.piles;
  const rules = free ? FreeCell : Klondike;
  let won = false;
  for (const action of proof) {
    check(!won);
    if (!free && action === 'draw') {
      check(piles[0].length || piles[1].length);
      Klondike.draw(state);
    } else {
      check(Array.isArray(action) && action.length === 3);
      const [from,index,to] = action;
      check(integer(from,piles.length-1) && integer(to,piles.length-1) && integer(index,51));
      check(rules.move(state,from,index,to));
    }
    won = free ? FreeCell.finished(piles) : piles.slice(2,6).every(p => p.length === 13);
  }
  check(won);
  return 0;
}

function drops({ seeds, aims }, proof) {
  check(proof.length === 5 && aims?.length === 5);
  let frames = 0;
  for (const [i, entry] of proof.entries()) {
    check(Array.isArray(entry) && entry.length === 2);
    const [aim, bin] = entry;
    check(aims[i] === aim && integer(aim,339) && aim >= 11 && integer(bin,6));
    const random = retroRunRandom(seeds[i]);
    const ball = PlinkoPhysics.launch(aim,random);
    while (ball.y < 344) {
      check(++frames <= 120*60);
      PlinkoPhysics.advance(ball,random,()=>{});
    }
    check(Math.floor(ball.x/50) === bin);
  }
  return Math.floor(frames * 1000 / 120);
}

function dispatch({ seed }, proof) {
  const random = retroRunRandom(seed);
  let lives = 3, delivered = 0, active = 0, symbol = 0;
  for (const entry of proof) {
    check(lives && Array.isArray(entry) && entry.length === 3 && entry[2] === symbol);
    const [station, ms] = entry;
    const deadline = 3000 * .85 ** Math.min(9,Math.floor(delivered/5));
    check(Number.isFinite(ms) && ms >= 0 && ms <= deadline);
    check(station === -1 ? ms === deadline : integer(station,2) && ms < deadline);
    if (symbol === station) delivered++;
    else lives--;
    active += ms + 350;
    symbol = Math.floor(random()*3);
  }
  check(!lives && delivered > 0);
  return Math.floor(active);
}

function ski({ seed }, proof) {
  const slope = new Slope(retroRunRandom(seed));
  let frames = 0;
  for (const entry of proof) {
    check(Array.isArray(entry) && entry.length === 2);
    const [input, count] = entry;
    check((input === -1 || input === -2 || integer(input,3600)) && integer(count,108000) && count);
    check(frames + count <= 108000);
    for (let i=0; i<count; i++) {
      check(!slope.over);
      if (input >= 0) slope.target = input/10;
      slope.step(1/60, input === -1 ? -1 : input === -2 ? 1 : 0);
    }
    frames += count;
  }
  check(slope.over);
  return Math.floor(frames * 1000 / 60);
}

// Only return replay-derived active milliseconds. SQL owns eligibility and amounts.
export function verify(game, challenge, proof) {
  check(Array.isArray(proof) && proof.length && proof.length <= 12000);
  if (game === 'plinko') return drops(challenge,proof);
  if (game === 'neon-dispatch') return dispatch(challenge,proof);
  if (game === 'snowbound') return ski(challenge,proof);
  check(game === 'freecell' || game === 'solitaire');
  return cards(game,challenge,proof);
}

export async function handleReplay(admin, owner, body, createChallenge = issue) {
   if (!replayGames.includes(body.game_id)) return [400,{error:"Unsupported game"}];
   const game=body.game_id;
   if(body.version!=="replay-v1")return [400,{error:"Unsupported version"}];
   if(body.action==="start"){
     const challenge=createChallenge(game);
     const {data,error}=await admin.rpc("start_arcade_replay",{
       p_user:owner,p_game:game,p_challenge:challenge
     });
     if(error||!data)return [409,{error:"Challenge unavailable"}];
     return [200,{attempt_id:data,challenge:game==="plinko" ? {} : challenge}];
   }
   if(typeof body.attempt_id!=="string"||
      !/^[0-9a-f-]{36}$/i.test(body.attempt_id))
     return [400,{error:"Invalid run"}];
   if (body.action==="drop" && game==="plinko" && integer(body.seq,4) && integer(body.aim,339)) {
     const {data,error}=await admin.rpc("lock_plinko_drop",{
       p_user:owner,p_attempt:body.attempt_id,p_seq:body.seq,p_aim:body.aim
     });
     return error ? [409,{error:"Invalid release"}] : [200,data];
   }
   if (body.action!=="complete") return [400,{error:"Unsupported action"}];
   const {data:attempt,error:readError}=await admin.from("reward_attempts")
     .select("replay_challenge,redeemed_at,expires_at")
     .eq("user_id",owner).eq("game_id",game).eq("id",body.attempt_id)
     .eq("game_version","replay-v1").maybeSingle();
   if(readError||!attempt||Date.parse(attempt.expires_at)<=Date.now())
     return [409,{error:"Challenge unavailable"}];
   if(attempt.redeemed_at)return [200,{status:"already_claimed",awarded_xp:0}];
   let active;
   try{active=verify(game,attempt.replay_challenge,body.proof);}
   catch{return [400,{error:"Run could not be verified"}];}
   const {data,error}=await admin.rpc("claim_arcade_replay",{
     p_user:owner,p_game:game,p_attempt:body.attempt_id,p_active_ms:active
   });
   if(error)return [409,{error:"Claim unavailable"}];
   return [200,data];
}
