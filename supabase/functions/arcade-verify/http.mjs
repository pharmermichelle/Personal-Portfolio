import { play, parse } from './gateway.mjs';
export function handler(auth,pool){
  return async request=>{
  const headers={"Access-Control-Allow-Origin":"https://michellew.io",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST","Cache-Control":"no-store"};
  const reject=(status)=>new Response(null,{status,headers});
  if(request.method==="OPTIONS") return reject(204);
  if(request.method!=="POST") return reject(405);
  const token=request.headers.get("authorization")?.match(/^Bearer (\S+)$/i)?.[1];
  if(!token) return reject(401);
  try {
    const {data:{user},error}=await auth.getUser(token);
    if(error || !user || user.is_anonymous || user.role!=="authenticated") return reject(401);
    const reader=request.body?.getReader();
    if(!reader) return reject(400);
    const bytes=new Uint8Array(1024);
    let n=0;
    while(true){
      const {done,value}=await reader.read();
      if(done) break;
      if(n+value.length>bytes.length){await reader.cancel();return reject(413);}
      bytes.set(value,n);n+=value.length;
    }
    const body=parse(JSON.parse(new TextDecoder().decode(bytes.subarray(0,n))));
    const db=await pool.connect();
    let discard=false;
    try{
      const {rows:[login]}=await db.query(`SELECT rolname,rolsuper,rolbypassrls,rolcreaterole,
        rolcreatedb,rolreplication FROM pg_catalog.pg_roles WHERE rolname=session_user`);
      if(login?.rolname!=="arcade_verify_login" || login.rolsuper || login.rolbypassrls ||
          login.rolcreaterole || login.rolcreatedb || login.rolreplication) return reject(503);
      return Response.json(await play(db,user.id,body),{headers});
    }catch(error){
      discard=!(error instanceof RangeError);
      throw error;
    }finally{db.release(discard);}
  }catch(error){
    return reject(error instanceof RangeError || error instanceof SyntaxError ? 400 : 503);
  }
  };
}
