-- Disposable PostgreSQL fixture: never run against production.
CREATE ROLE anon NOLOGIN;
CREATE ROLE authenticated NOLOGIN;
CREATE SCHEMA auth;
CREATE TABLE auth.users (id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE AS $$
 SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid;
$$;
CREATE FUNCTION auth.jwt() RETURNS jsonb LANGUAGE sql STABLE AS $$
 SELECT COALESCE(nullif(current_setting('request.jwt.claims',true),'')::jsonb,'{}'::jsonb);
$$;
CREATE TABLE public.game_xp_rules (
 game_id text PRIMARY KEY, enabled boolean NOT NULL DEFAULT false,
 verification_tier text NOT NULL DEFAULT 'pending_verifier',
 base_xp integer NOT NULL DEFAULT 0, cap_xp integer NOT NULL DEFAULT 0
);
CREATE TABLE public.xp_ledger (
 id uuid DEFAULT gen_random_uuid(), user_id uuid NOT NULL,
 game_id text NOT NULL, source_key text NOT NULL, source_ref text NOT NULL,
 amount integer NOT NULL, rule_version integer NOT NULL,
 created_at timestamptz DEFAULT now(),
 UNIQUE(user_id,source_key,source_ref)
);
INSERT INTO auth.users(id) VALUES
 ('11111111-1111-4111-8111-111111111111'),
 ('22222222-2222-4222-8222-222222222222');
INSERT INTO public.game_xp_rules(game_id) VALUES ('whack-a-bug');
