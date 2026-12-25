const fs=require('node:fs');
const {PGlite}=require('@electric-sql/pglite');
const {pgcrypto}=require('@electric-sql/pglite/contrib/pgcrypto');
const root='supabase/migrations/';
const migrations=fs.readdirSync(root).filter(f=>f.endsWith('.sql')).sort();
const owner='00000000-0000-4000-8000-000000000001';

// Isolated platform interfaces only. Realtime delivery and cron execution
// require separate staging checks. Never accept a connection string here.
async function install(t){
  const db=new PGlite({extensions:{pgcrypto}});
  t?.after(()=>db.close());
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create function public.rls_auto_enable() returns void language sql as $$select null::void$$;
    create schema auth; create schema extensions; create extension pgcrypto schema extensions;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql as $$select '${owner}'::uuid$$;
    create function auth.jwt() returns jsonb language sql as $$select '{}'::jsonb$$;
    grant usage on schema auth to authenticated,anon;
    create schema realtime;
    create table realtime.messages(topic text,extension text);
    alter table realtime.messages enable row level security;
    create function realtime.topic() returns text language sql as $$select ''::text$$;
    create function realtime.send(jsonb,text,text,boolean) returns void language sql as $$select null::void$$;
    create schema cron;
    create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$;
  `);
  const apply=async list=>{
    for(const file of list){
      try{await db.exec(fs.readFileSync(root+file,'utf8'));}
      catch(e){throw Error(file+' '+e.message);}
    }
  };
  const rows=async sql=>(await db.query(sql)).rows;
  return {db,apply,rows};
}
module.exports={install,migrations,owner};
