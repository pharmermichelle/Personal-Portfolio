// Phase 3 is isolated hosting only. A production change requires separate review.
export function validateTarget(ref,authURL,connection){
  const invalid=()=>{throw new Error('Isolated verifier configuration required');};
  if(!/^[a-z0-9]{20}$/.test(ref) || ref==='dxemotgroklcjsbunspg' ||
     authURL!=='https://'+ref+'.supabase.co') invalid();
  let pool;
  try{pool=new URL(connection);}catch{invalid();}
  if(pool.protocol!=='postgresql:' || !/^[a-z0-9-]+\.pooler\.supabase\.com$/.test(pool.hostname) ||
     pool.port!=='6543' || pool.username!=='arcade_verify_login.'+ref ||
     !pool.password || pool.pathname!=='/postgres' || pool.search || pool.hash) invalid();
}
