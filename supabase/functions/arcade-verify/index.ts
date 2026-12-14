import pg from "npm:pg@8.23.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { handler } from "./http.mjs";
import { validateTarget } from "./config.mjs";

function verifier(){
  const env=Deno.env;
  const url=env.get("VERIFY_POOL_URL");
  const project=env.get("SUPABASE_URL");
  const key=env.get("VERIFY_BINDING_KEY");
  const origin=env.get("VERIFY_REVIEW_ORIGIN");
  if(!url || !project || !key || !/^[0-9a-f]{64}$/.test(key) ||
     !origin || !origin.startsWith("http://")) throw Error("Missing review configuration");
  validateTarget(env.get("VERIFY_PROJECT_REF"),project,url);
  const pool=new pg.Pool({connectionString:url,ssl:{rejectUnauthorized:true},max:1,
    idleTimeoutMillis:10000,connectionTimeoutMillis:3000,query_timeout:5000});
  // Do not log connection errors or their embedded parameters.
  pool.on("error",()=>console.error("Verifier pool unavailable"));
  const auth=createClient(project,env.get("SUPABASE_ANON_KEY")!,
    {auth:{persistSession:false,autoRefreshToken:false}}).auth;
  return handler(auth,pool,origin,key);
}

if(Deno.env.get("VERIFY_ENABLED")==="true") Deno.serve(verifier());
else Deno.serve(()=>new Response(null,{status:503}));
