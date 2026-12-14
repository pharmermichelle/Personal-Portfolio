import { randomUUID, createHmac } from 'node:crypto';
import { games, requireValid } from './rules.mjs';

export function parse(body) {
  requireValid(body && Object.hasOwn(games,body.game) && typeof body.game==='string');
  const {game,challenge,sequence,input}=body;
  if(Object.keys(body).length===2 && typeof body.restart==='string' &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(body.restart))
    return {game,restart:body.restart};
  if (Object.keys(body).length===1) return {game};
  requireValid(Object.keys(body).length===4 && typeof challenge==='string' &&
    /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(challenge) &&
    Number.isInteger(sequence) && sequence>=1 && sequence<=4096 &&
    (game==='brick-blitz' ? Array.isArray(input) && input.length>0 && input.length<=120 : Number.isSafeInteger(input) || (typeof input==='string' && (game==='grass-snake'?/^[URDL]{1,256}$/:/^[A-Z]{1,20}$/).test(input))));
  return {game,challenge,sequence,input};
}

// Owner comes exclusively from the authenticated gateway. Serialize before
// drawing randomness so concurrent retries cannot sample alternative outcomes.
export async function play(db,owner,body,key) {
  if(typeof key!=='string' || !/^[a-f0-9]{64}$/.test(key))throw Error('Verifier unavailable');
  const request=parse(body);
  const {game,challenge,sequence,input}=request;
  const params=[owner,game];
  await db.query('BEGIN');
  let charged=false;
  try {
    await db.query(`SET LOCAL search_path=pg_catalog;
      SET LOCAL ROLE arcade_verify_worker;
      SET LOCAL idle_in_transaction_session_timeout='5s';
      SET LOCAL lock_timeout='2s';
      SET LOCAL statement_timeout='3s'`);
    const {rows:[{xid}]}=await db.query(
      'SELECT pg_current_xact_id()::text AS xid,pg_advisory_xact_lock(hashtextextended($1,71))',[owner]);
    const proof=createHmac('sha256',key).update('v1:'+owner+':'+xid).digest('hex');
    await db.query("SELECT set_config('arcade_verify.owner',$1,true),set_config('arcade_verify.proof',$2,true)",[owner,proof]);
    const {rows:[active]}=await db.query(`
      SELECT *,floor(extract(epoch from clock_timestamp()-started)*1000) AS elapsed,
             request=$3::jsonb AS retry
      FROM arcade_verify.active WHERE owner=$1 AND game=$2`,[...params,request]);
    const live=active && Number(active.elapsed)<3600000;
    if (live && (active.retry || (!challenge && !request.restart && !active.response.completed))) {
      await db.query('COMMIT');
      return active.response;
    }
    if (request.restart) requireValid(live && active.challenge===request.restart);
    if (challenge) requireValid(live && active.challenge===challenge &&
      !active.response.completed && sequence===active.sequence+1);
    const budget=await db.query(`
      INSERT INTO arcade_verify.budget AS b VALUES($1,clock_timestamp(),$2,1)
      ON CONFLICT(owner) DO UPDATE SET
        since=CASE WHEN b.since<=now()-interval '1 hour' THEN clock_timestamp() ELSE b.since END,
        starts=CASE WHEN b.since<=now()-interval '1 hour' THEN $2 ELSE b.starts+$2 END,
        actions=CASE WHEN b.since<=now()-interval '1 hour' THEN 1 ELSE b.actions+1 END
      RETURNING starts,actions`,[owner,challenge?0:1]);
    requireValid(budget.rows[0].starts<=60 && budget.rows[0].actions<=4096);
    const id=challenge||randomUUID();
    const state=challenge?active.state:{score:0};
    // Charge rejected simulations too. Only the request budget has changed
    // until the complete game transition has passed validation.
    charged=true;
    const view=games[game](state,input,Number(active?.elapsed||0));
    charged=false;
    const response={game,challenge:id,sequence:sequence||0,view,completed:!!state.result};
    if (state.result) {
      const {category,...outcome}=state.result;
      const {rows:[best]}=await db.query(
        'SELECT max(score) AS score FROM arcade_verify.results WHERE owner=$1 AND game=$2',params);
      const {rows:[receipt]}=await db.query(`
        INSERT INTO arcade_verify.results(owner,game,id,category,score,outcome)
        VALUES($1,$2,$3,$4,$5,$6) RETURNING id,category,score,outcome,verified_at`,
        [...params,id,category,state.score,outcome]);
      response.receipt={...receipt,personalBest:best.score===null || state.score>best.score};
    }
    await db.query(`
      INSERT INTO arcade_verify.active AS a VALUES($1,$2,$3,clock_timestamp(),$4,$5,$6,$7)
      ON CONFLICT(owner,game) DO UPDATE SET challenge=$3,sequence=$4,state=$5,request=$6,response=$7,
        started=CASE WHEN $4=0 THEN excluded.started ELSE a.started END`,
      [...params,id,sequence||0,state,request,response]);
    await db.query('COMMIT');
    return JSON.parse(JSON.stringify(response));
  } catch(error) {
    await db.query(charged && error instanceof RangeError?'COMMIT':'ROLLBACK');
    throw error;
  }
}
