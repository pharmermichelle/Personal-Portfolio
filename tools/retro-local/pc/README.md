# v1.11.0 • one PC, two disposable accounts

Use the reviewed #220 commit in a clean checkout. Use Windows PowerShell 7.4+, Git, tar, Node 24, Docker Desktop (Linux containers), Supabase CLI v2 and Caddy 2.11+. No phone, certificates, inbound firewall exceptions or hosted project. Use a trusted PC with inbound connections blocked, no cloud credentials and no linked project. The local web server and API proxy bind to 127.0.0.1. Keep Docker ports inaccessible from the LAN.

From the checkout root with Docker running, use the following commands. Stop on any error. Setup is once per reviewed commit and refuses an existing workspace. Never delete a workspace containing needed data.

~~~powershell
git rev-parse HEAD
.\tools\retro-local\pc\Retro.ps1 Setup
.\tools\retro-local\pc\Retro.ps1 Start
~~~

1. Visit http://127.0.0.1:54323 in a private browser. Under Authentication → Users, create confirmed retro-a@example.invalid and retro-b@example.invalid with separate disposable passwords. No mail or OAuth.
2. Open http://127.0.0.1:8443/gamehub/ and check the LOCAL TEST label. Verify browser network traffic stays on loopback. Sign in as A. Finish one eligible run, check its XP and record, then reload. Check My Closet, Wear and Remove if an item was earned. Confirm the original bookmark shows the same progress.
3. Sign out and sign in as fresh B. Require an empty account ledger, no A inventory or private records. Device-only bests may remain. Sign out. In a second PowerShell from the checkout run

~~~powershell
$probe = Resolve-Path .\tools\retro-local\pc\auth.mjs
Push-Location "$env:LOCALAPPDATA\Retro111-PC"
try {
  $s = supabase status -o json | ConvertFrom-Json
  if ($s.API_URL -notin @('http://127.0.0.1:54321','http://localhost:54321')) { throw 'Unexpected API' }
  $env:LOCAL_ANON=$s.ANON_KEY
  $env:LOCAL_A=Read-Host 'Synthetic A password' -MaskInput
  $env:LOCAL_B=Read-Host 'Synthetic B password' -MaskInput
  node $probe
  if ($LASTEXITCODE) { throw 'Stop release' }
} finally {
  $s=$null
  Remove-Item Env:LOCAL_A,Env:LOCAL_B,Env:LOCAL_ANON -ErrorAction SilentlyContinue
  Pop-Location
}
~~~

Require two distinct identities, isolated ledgers and four explicit Realtime denials. Close the private window and press Ctrl+C in the first shell. Run the Stop command if needed.

## Release gate

Reuse the isolated migration, rollback, duplicate claim and 38-path evidence for unchanged database code. Require passing hosted checks and [read-only parity](SCHEMA.md), a recoverable backup, and explicit approval of the seven additions before any production change. Deploy compatible backend changes before dependent UI. Stop on mismatches or duplicate awards. Restore the prior frontend and compatible service if needed, preserve the ledger and saves and review database recovery separately. Never blindly drop tables or roll back player writes.

Defer manual replay of the catalog, device matrix, physical TalkBack, installed PWA and ad-network checks. Use synthetic ads only. Check both Survive URLs in AdSense Auto ads exclusions before relying on placement, including anchors and vignettes. No live settings are changed by this kit.

### Recover the failed cbdfccad startup

With Docker Desktop running, open PowerShell at the corrected #220 checkout and run
`./tools/retro-local/pc/Retro.ps1 Start`. Skip Setup. Start recognizes the original
reviewed marker, restores the gateway imports from that commit, and supplies the
hosted RLS helper only in the disposable copy of migration 20261117161311.
The original REVOKE still runs. No database reset, volume deletion or tool
reinstallation is required. Leave any manually extracted files in place.
