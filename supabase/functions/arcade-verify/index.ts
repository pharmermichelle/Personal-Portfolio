// Use only a dedicated, TLS-verified pool login with arcade_verify_worker privileges.
import pg from "npm:pg@8.23.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { play, parse } from "./gateway.mjs";

const url = Deno.env.get("VERIFY_POOL_URL");
if (!url || new URL(url).search) throw Error("A dedicated verifier pool is required");
const pool = new pg.Pool({connectionString:url,ssl:{rejectUnauthorized:true},max:2,connectionTimeoutMillis:3000});
const auth = createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,
  {auth:{persistSession:false,autoRefreshToken:false}}).auth;
Deno.serve(async request=>{
  const headers={"Access-Control-Allow-Origin":"https://michellew.io",
    "Access-Control-Allow-Headers":"authorization, apikey, content-type, x-client-info",
    "Access-Control-Allow-Methods":"POST","Cache-Control":"no-store"};
  const reject=(status:number)=>new Response(null,{status,headers});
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
    try{return Response.json(await play(db,user.id,body),{headers});}
    finally{db.release();}
  }catch(error){
    return reject(error instanceof RangeError || error instanceof SyntaxError ? 400 : 503);
  }
});
