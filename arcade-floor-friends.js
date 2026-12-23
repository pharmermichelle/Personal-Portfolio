/* Active only during a consenting floor session. Handles and link tokens are opaque. */
window.createFloorFriends = (peers,removePeer) => {
  const launch = document.getElementById("floor-friends");
  const sheet = document.getElementById("friends-sheet");
  const title = sheet.querySelector("h2");
  const content = sheet.querySelector("#friends-content");
  const notice = sheet.querySelector("[role=status]");
  const tabs = [...sheet.querySelectorAll('[role="tab"]')];
  let session, api, selected, tab = 0, links = [], revision = 0, saving = false;

  const safety = window.createFloorSafety?.(() => ({api,session}),notice);
  function clear() {
    safety?.clear();
    revision++;
    session = api = selected = null;
    links = [];
    saving = false;
    tab = 0;
    sheet.close();
    content.replaceChildren();
    content.removeAttribute("aria-busy");
    title.textContent = "Friends";
    notice.textContent = "";
    launch.hidden = true;
    counts();
  }
  function counts() {
    const incoming = links.filter(item => item.state === "received").length;
    const badge = document.getElementById("pending");
    badge.hidden = !incoming;
    badge.textContent = incoming;
    tabs[1].textContent = "Requests (" + incoming + ")";
    launch.textContent = "Friends · " + tabs[1].textContent;
  }
  function action(row,label,operation,token,handle) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = label;
    button.className = operation;
    button.onclick = () => update(operation,token,handle);
    row.append(button);
  }
  function entry(item) {
    const row = document.createElement("section");
    const name = document.createElement("strong");
    name.textContent = item.name;
    const state = document.createElement("span");
    const labels = {friend:"Friends",received:"Received",sent:"Sent"};
    const status = item.handle && peers.has(item.handle) ? "In arcade" : "Not sharing here";
    state.textContent = [labels[item.state],status].filter(Boolean).join(" · ");
    if (selected && peers.has(item.handle)) {
      const art = peers.get(item.handle).node.firstElementChild.cloneNode(true);
      art.className = "friend-avatar";
      art.querySelectorAll("[id]").forEach(el => el.removeAttribute("id"));
      row.append(art);
    }
    row.append(name,state);
    if (item.state === "received") {
      action(row,"Accept","accept",item.token);
      action(row,"Decline","decline",item.token);
    } else if (item.state === "sent") {
      action(row,"Cancel request","cancel",item.token);
    } else if (item.state === "friend") {
      action(row,"Remove friend","remove",item.token);
    } else {
      action(row,"Send friend request","send",item.handle);
    }
    action(row,"Block","block",item.token,item.handle);
    safety?.addReport(row,item,notice);
    content.append(row);
  }
  function render() {
    counts();
    if (!sheet.open) return;
    const refocus = content.contains(document.activeElement);
    content.replaceChildren();
    tabs.forEach((button,index) => {
      button.setAttribute("aria-selected",String(index === tab));
      button.tabIndex = index === tab ? 0 : -1;
    });
    content.setAttribute("role",selected ? "group" : "tabpanel");
    content.setAttribute("aria-labelledby",selected ? title.id : tabs[tab].id);
    title.textContent = selected ? "Player" : tabs[tab].textContent.split(" ")[0];
    if (selected) {
      const player = peers.get(selected);
      if (!player) content.textContent = "This player left the floor.";
      else entry(links.find(item => item.handle === selected) ||
        {name:player.card.name,handle:selected});
    } else {
      const items = links.filter(item => (item.state === "friend") === (tab === 0));
      if (!items.length) content.textContent = tab ? "No pending requests." : "Tap a player on the floor to send a request.";
      items.forEach(entry);
    }
    if (refocus) content.focus({preventScroll:true});
  }
  async function update(operation = "list", target_token = null, handle = null) {
    if (!session || saving) return;
    const current = session;
    const ticket = ++revision;
    saving = operation !== "list";
    if (saving) {
      notice.textContent = "Saving…";
      content.setAttribute("aria-busy","true");
    }
    try {
      // New contacts are blocked through the same Phase 1 control as the roster.
      if (operation === "block" && !target_token) {
        peers.get(handle)?.button.click();
        sheet.close();
        return;
      }
      const {data,error} = await api.rpc("arcade_friends",{
        tab_id:current.tab,operation,target_token
      });
      if (ticket !== revision) return;
      if (error || !Array.isArray(data)) throw error;
      const changed = JSON.stringify(links) !== JSON.stringify(data);
      links = data;
      launch.hidden = false;
      if (operation === "block") {
        if (handle) {
          current.hidden.add(handle);
          removePeer(handle);
        }
        selected = null;
      }
      if (saving) notice.textContent = ({
        send:"Request sent.",cancel:"Request canceled.",accept:"Friend added.",
        decline:"Request declined.",remove:"Friend removed.",block:"Player blocked."
      })[operation];
      if (changed || saving) render();
    } catch (error) {
      if (ticket !== revision) return;
      if (operation === "list") {
        clear();
        return;
      }
      notice.textContent = error?.message === "Request limit"
        ? "Five requests per 10 minutes. Try again later."
        : "Could not save. This connection may have changed.";
    } finally {
      if (ticket === revision) {
        saving = false;
        content.removeAttribute("aria-busy");
      }
    }
  }
  function show(index,handle = null) {
    selected = handle;
    tab = index;
    notice.textContent = "";
    if (!sheet.open) sheet.showModal();
    render();
    void update();
  }
  launch.onclick = () => show(0);
  sheet.querySelector("header button").onclick = () => sheet.close();
  tabs.forEach((button,index) => {
    button.onclick = () => show(index);
    button.onkeydown = event => {
      const next = {ArrowRight:1-index,ArrowLeft:1-index,Home:0,End:1}[event.key];
      if (next === undefined) return;
      event.preventDefault();
      show(next);
      tabs[next].focus();
    };
  });
  return {
    clear,
    refresh:() => update(),
    select:handle => { if (session) show(0,handle); },
    depart:handle => { if (sheet.open && handle) render(); },
    sync(client,room) {
      api = client;
      session = room;
      void update();
    }
  };
};
