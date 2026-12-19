/* Invite-only beta. The server checks access on every request. */
window.createFloorSocial = (player, avatar) => {
  const panel = document.getElementById("floor-social");
  const share = panel.querySelector("input");
  const status = panel.querySelector("[role=status]");
  const details = panel.querySelector("details");
  const list = panel.querySelector("ul");
  const peers = new Map();
  const friends = window.createFloorFriends?.(peers,remove);
  let client, owner, room, retry, lastFrame, failures = 0;
  share.checked = false;

  function count() {
    document.getElementById("floor-count").textContent = peers.size + 1;
  }
  function remove(id) {
    const peer = peers.get(id);
    peer?.node.remove();
    peer?.row.remove();
    peers.delete(id);
    friends?.depart(id);
    count();
  }
  function receive(session, card) {
    if (session !== room || !card?.id || session.hidden.has(card.id)) return;
    if (card.left) return remove(card.id);
    if (!/^[a-z0-9_]{3,24}$/i.test(card.name) ||
        !Number.isInteger(card.x) || !Number.isInteger(card.y) ||
        card.x < 45 || card.x > 1285 || card.y < 120 || card.y > 1155 ||
        !["up","down","left","right"].includes(card.face)) return;
    let peer = peers.get(card.id);
    if (!peer) {
      const node = avatar.cloneNode(true);
      node.removeAttribute("id");
      node.removeAttribute("aria-label");
      node.setAttribute("aria-hidden","true");
      node.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      node.className = "floor-player";
      if (friends) {
        node.classList.add("floor-peer");
        node.removeAttribute("aria-hidden");
        node.setAttribute("role","button");
        node.tabIndex = 0;
        node.onclick = () => friends.select(card.id);
        node.onkeydown = event => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            node.click();
          }
        };
      }
      avatar.before(node);
      const row = document.createElement("li");
      const name = document.createElement(friends ? "button" : "span");
      if (friends) {
        name.type = "button";
        name.onclick = () => friends.select(card.id);
      }
      const button = document.createElement("button");
      button.type = "button";
      button.textContent = "Block";
      button.onclick = async () => {
        session.hidden.add(card.id);
        remove(card.id);
        try {
          await request(session,"block",card.id);
          if (room === session) friends?.refresh();
        } catch {
          if (room === session) stop("Could not save block. Private.");
        }
      };
      row.append(name,button);
      list.append(row);
      peer = {node,row,name,button,x:card.x,y:card.y};
      peers.set(card.id,peer);
      count();
    }
    const appearance = JSON.stringify([card.avatar,card.gear,card.name]);
    if (peer.appearance !== appearance) {
      const gear = {};
      for (const [slot,id] of Object.entries(card.gear || {})) {
        if (window.RetroGearWearables?.get(id)?.kind === slot) gear[slot] = id;
      }
      peer.node.firstElementChild.innerHTML = window.RetroHubAvatars?.render(card.avatar,{
        equippedHat:card.gear?.hat === "hat-cheese-wedge",
        equippedShirt:card.gear?.shirt === "shirt-acorn-ascent",
        gearWearables:gear
      }) || "";
      peer.name.textContent = peer.node.lastElementChild.textContent = card.name;
      if (friends) peer.node.setAttribute("aria-label","Interact with " + card.name);
      peer.button.setAttribute("aria-label","Block " + card.name);
      peer.appearance = appearance;
    }
    peer.card = card;
    peer.updated = performance.now();
    peer.node.dataset.facing = card.face;
    peer.node.classList.toggle("is-moving",card.moving);
  }

  function pose() {
    return {px:Math.round(player.x), py:Math.round(player.y),
      facing:avatar.dataset.facing || "down", walking:avatar.classList.contains("is-moving")};
  }
  async function request(session, action, blocked_id = null, position = pose()) {
    const {data,error} = await client.rpc("arcade_floor", {
      expected_user:session.owner, tab_id:session.tab, action, blocked_id, ...position
    });
    if (error) throw error;
    return data;
  }
  function stop(message = "Private", reconnect = false) {
    clearTimeout(retry);
    const old = room;
    room = null;
    friends?.clear();
    if (reconnect && ++failures > 4) {
      reconnect = false;
      message = "Private. Could not reconnect.";
    }
    share.checked = reconnect;
    status.textContent = message;
    details.hidden = true;
    details.open = false;
    document.querySelector(".floor-badge").textContent = "NEON ARCADE • SOLO PREVIEW";
    for (const id of peers.keys()) remove(id);
    if (old) {
      clearInterval(old.timer);
      if (old.started) request(old,"leave").catch(() => {});
      client.removeChannel(old.channel).catch(() => {});
    }
    if (reconnect) retry = setTimeout(connect, 1500 * failures ** 2);
  }
  async function publish(session) {
    if (room !== session || session.pending) return;
    const now = performance.now();
    // Each movement fans out to every visible peer.
    if (now < session.nextSend) return;
    const position = pose();
    const key = JSON.stringify(position);
    const sync = !session.started || now - session.sync >= 7000;
    if (!sync && session.last === key) return;
    const action = !session.started ? "join" : sync ? "sync" : "move";
    session.nextSend = now + (peers.size >= 4 ? 980 : 480);
    session.started = true;
    session.pending = true;
    // Only a fresh server snapshot may reintroduce an unblocked player.
    if (sync && session.recheckBlocks) {
      session.hidden.clear();
      session.recheckBlocks = false;
    }
    if (sync) session.queue = [];
    try {
      const snapshot = await request(session,action,null,position);
      if (room !== session) {
        if (action === "join") request(session,"leave").catch(() => {});
        return;
      }
      if (snapshot !== null) {
        failures = 0;
        session.last = key;
        session.ack = performance.now();
        if (sync) {
          session.sync = now;
          for (const id of peers.keys()) {
            if (!snapshot.some(card => card.id === id)) remove(id);
          }
          snapshot.forEach(card => receive(session,card));
          friends?.sync(client,session);
          details.hidden = false;
          status.textContent = "Sharing on this floor";
          document.querySelector(".floor-badge").textContent = "NEON ARCADE • SOCIAL";
          count();
        }
      }
      session.queue?.forEach(card => receive(session,card));
      session.queue = null;
    } catch (error) {
      if (room === session) {
        if (error?.message === "Floor unavailable") {
          stop("Private. Beta unavailable.");
          panel.hidden = true;
        } else if (failures || !navigator.onLine) stop("Reconnecting…",true);
        else stop("Private. Check your username, connection or other tabs.");
      }
    } finally {
      session.pending = false;
    }
  }
  function connect() {
    if (!owner || !share.checked || room) return;
    status.textContent = "Connecting…";
    try {
      const tab = crypto.randomUUID();
      const channel = client.channel("floor:" + owner + ":" + tab,{config:{private:true}});
      const session = room = {owner,tab,channel,hidden:new Set(),ack:performance.now()};
      session.timer = setInterval(() => {
        if (performance.now() - session.ack > 16000) return stop("Private. Connection timed out.");
        if (session.ready) void publish(session);
      },100);
      channel.on("broadcast",{event:"player"},({payload}) => {
        if (session.queue) session.queue.push(payload);
        else receive(session,payload);
      }).subscribe(state => {
        if (room !== session) return;
        if (state === "SUBSCRIBED") {
          session.ready = true;
          void publish(session);
        } else if (["CLOSED","TIMED_OUT","CHANNEL_ERROR"].includes(state)) {
          stop("Reconnecting…",true);
        }
      });
    } catch { stop("Private. Social play unavailable."); }
  }
  share.onchange = () => {
    failures = 0;
    if (share.checked) connect();
    else stop();
  };
  window.addEventListener("pagehide",() => stop());
  window.addEventListener("offline",() => { if (share.checked) stop("Offline. Reconnecting…",true); });
  window.addEventListener("online",connect);

  function identify(api,user) {
    if (!client) {
      client = api;
      client.auth.onAuthStateChange((event,session) => {
        identify(api,session?.user);
      });
    }
    const next = user && !user.is_anonymous ? user.id : null;
    if (owner === next) return;
    stop();
    owner = next;
    panel.hidden = true;
    if (!next) return;
    // Run outside Supabase's auth callback lock. Fail closed on missing SQL.
    setTimeout(async () => {
      try {
        const {data,error} = await api.rpc("arcade_floor_eligible");
        if (owner === next && !error && data === true) panel.hidden = false;
      } catch { /* Solo stays available. */ }
    },0);
  }
  function frame(now) {
    if (!room) return;
    const fraction = 1 - Math.exp(-(now - (lastFrame || now))/(peers.size >= 4 ? 300 : 160));
    lastFrame = now;
    for (const [id,peer] of peers) {
      if (now - peer.updated > 21000) { remove(id); continue; }
      peer.x += (peer.card.x-peer.x)*fraction;
      peer.y += (peer.card.y-peer.y)*fraction;
      peer.node.style.transform = 'translate3d('+(peer.x-45)+'px,'+(peer.y-116)+'px,0)';
    }
  }
  return {identify,frame};
};
