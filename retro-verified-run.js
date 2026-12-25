// A challenge may replace an untouched opening only. Never import guest results
// or move an in-flight proof to a different account.
window.verifiedRun = (game, install) => {
  let client, owner, token, pending, generation = 0, started = false;
  const base = {game_id: game, version: 'replay-v1'};
  async function request(body, account) {
    const { data } = await client.auth.getSession();
    if (!account || owner !== account || data.session?.user?.id !== account) return;
    const result = await client.functions.invoke('retro-rewards', {body: {...base, ...body}});
    if (result.error) throw result.error;
    if (owner === account) return result.data;
  }
  // A quick replay should not outrun a signed-in challenge. Bound network
  // waits so an unavailable service never blocks local play.
  async function bounded(request) {
    let timer;
    try {
      return await Promise.race([request, new Promise(resolve => { timer = setTimeout(resolve, 4000); })]);
    } finally { clearTimeout(timer); }
  }
  function defer(action) {
    if (!pending) return false;
    if (!pending.action) pending.action = action;
    return true;
  }
  async function prepare() {
    const current = ++generation;
    token = null;
    pending = null;
    started = false;
    if (!owner || !client?.functions) return;
    const wait = pending = {};
    try {
      const run = await bounded(request({action:'start'}, owner));
      if (!run?.attempt_id || started || generation !== current) return;
      install(run.challenge);
      token = run.attempt_id;
    } catch { /* The existing local game remains playable. */ }
    finally {
      if (pending === wait) {
        pending = null;
        wait.action?.();
      }
    }
  }
  function connect() {
    if (client || !window.retroArcadeSupabaseClient) return;
    client = window.retroArcadeSupabaseClient;
    client.auth.onAuthStateChange((event, session) => {
      const next = session?.user?.id ?? null;
      if (owner === next) return;
      owner = next;
      token = null;
      pending = null;
      generation++;
      if (!started && owner) queueMicrotask(prepare);
    });
  }
  window.addEventListener('retro-arcade-auth-ready', connect);
  connect();

  async function release(seq, aim) {
    const attempt = token;
    if (!attempt) return;
    try {
      const response = await bounded(request({action:'drop', attempt_id:attempt, seq, aim},owner));
      if (attempt === token && Number.isInteger(response?.seed)) return response.seed;
    } catch { /* Offline drops remain local. */ }
    if (attempt === token) token = null;
  }

  async function finish(proof) {
    if (!token || !owner) return;
    const account = owner;
    const body = {action:'complete', attempt_id:token, proof:structuredClone(proof)};
    token = null;
    for (let attempt=0; attempt<3 && owner===account; attempt++) {
      try {
        const result = await request(body,account);
        if (!result) return;
        if (result.status !== 'too_soon') {
          window.dispatchEvent(new Event('retro-arcade-xp-updated'));
          return result;
        }
        await new Promise(resolve => setTimeout(resolve, result.retry_ms + 100));
      } catch (error) {
        if (error.context?.status < 500 || attempt === 2) return;
        await new Promise(resolve => setTimeout(resolve, 1000));
      }
    }
  }
  return {prepare, defer, finish, release, begin() { started = true; return Boolean(token); }};
};
