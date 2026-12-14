// Use only a dedicated, TLS-verified pool login with arcade_verify_worker privileges.
import pg from "npm:pg@8.23.1";
import { createClient } from "npm:@supabase/supabase-js@2.57.4";
import { handler } from "./http.mjs";

const url = Deno.env.get("VERIFY_POOL_URL");
if (!url || new URL(url).search) throw Error("A dedicated verifier pool is required");
const pool = new pg.Pool({connectionString:url,ssl:{rejectUnauthorized:true},max:1,idleTimeoutMillis:10000,connectionTimeoutMillis:3000,query_timeout:5000});
const auth = createClient(Deno.env.get("SUPABASE_URL")!,Deno.env.get("SUPABASE_ANON_KEY")!,
  {auth:{persistSession:false,autoRefreshToken:false}}).auth;
Deno.serve(handler(auth,pool,Deno.env.get("VERIFY_REVIEW_ORIGIN")));
