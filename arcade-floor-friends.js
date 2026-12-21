/* Active only during a consenting floor session. Handles and link tokens are opaque. */
window.createFloorFriends = (peers,removePeer,games) => {
  const launch = document.getElementById("floor-friends");
  const sheet = document.getElementById("friends-sheet");
  const title = sheet.querySelector("h2");
  const content = sheet.querySelector("#friends-content");
  const notice = sheet.querySelector("[role=status]");
  const tabs = [...sheet.querySelectorAll('[role="tab"]')];
  let session, api, selected, tab = 0, links = [], revision = 0, saving = false;

  const picker=document.getElementById("invite-sheet");
  const choice=document.getElementById("invite-game");
  const alert=document.getElementById("invite-alert");
  const catalog=window.RetroGameCatalog||[];
  let supported=false,expiry,recipient,serverOffset=0;
  function gameCard(game,label){
    const card=document.createElement("div");
    card.className="invite-card";
    const caption=document.createElement("div"),title=document.createElement("strong");
    title.textContent=game.title;
    caption.append(label,title);
    card.append(games.artwork(game),caption);
    return card;
  }
  function closePicker(){
    picker.close();
    recipient=null;
    document.getElementById("invite-to").textContent="";
    document.getElementById("invite-preview").replaceChildren();
  }
  function showPicker(item){
    recipient=item.token;
    document.getElementById("invite-to").textContent="For "+item.name;
    choice.replaceChildren();
    for(const game of [...catalog].sort((a,b)=>a.title.localeCompare(b.title))){
      choice.add(new Option(game.title,game.id));
    }
    choice.onchange=()=>{
      const game=catalog.find(g=>g.id===choice.value);
      document.getElementById("invite-preview").replaceChildren(gameCard(game,"Your pick"));
    };
    choice.onchange();
    picker.showModal();
  }
  document.getElementById("invite-send").onclick=()=>{
    if(!recipient||saving)return;
    const token=recipient;
    closePicker();
    void update("send",token,null,choice.value);
  };
  picker.addEventListener("close",()=>{recipient=null;});
  function expire(){
    let next=Infinity;
    for(const item of links){
      if(!item.invite)continue;
      const left=Date.parse(item.invite.expires)-Date.now()-serverOffset;
      if(left>0)next=Math.min(next,left);
      else item.invite=null;
    }
    clearTimeout(expiry);
    if(Number.isFinite(next))expiry=setTimeout(()=>{expire();render();},next+10);
  }
  const safety = window.createFloorSafety?.(() => ({api,session}),notice);
  function clear() {
    safety?.clear();
    closePicker();
    clearTimeout(expiry);
    supported=false;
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
    const pending=links.filter(item=>item.invite?.incoming);
    const message=pending.map(item=>item.name+" suggested "+catalog.find(g=>g.id===item.invite.game)?.title).join(". ");
    if(alert.textContent!==message)alert.textContent=message;
    badge.hidden = !(incoming+pending.length);
    badge.textContent = incoming+pending.length;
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
    const interactive=!selected&&item.state==="friend"&&item.handle&&peers.has(item.handle);
    const name = document.createElement(interactive?"button":"strong");
    if(interactive)name.onclick=()=>show(0,item.handle);
    name.textContent = item.name;
    const state = document.createElement("span");
    const labels = {friend:"Friends",received:"Received",sent:"Sent"};
    const here=item.handle && peers.has(item.handle);
    const status = here ? (item.state==="friend"&&supported?"Available":"In arcade") :
      item.playing?"Currently playing":"Not sharing here";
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
      const offer=item.invite;
      const game=catalog.find(g=>g.id===offer?.game);
      if(here&&game){
        row.append(gameCard(game,offer.incoming?item.name+" invited you":"Invitation sent"));
        const note=document.createElement("small");
        note.textContent="Game suggestion only · Play separately";
        row.append(note);
        const replies=document.createElement("div");
        replies.className="invite-actions";
        row.append(replies);
        for(const op of offer.incoming?["accept","decline"]:["cancel"]){
          const button=document.createElement("button");
          button.type="button";
          button.className=op;
          button.textContent=op[0].toUpperCase()+op.slice(1);
          button.onclick=()=>update(op,offer.ticket,null,null);
          replies.append(button);
        }
      }else if(here&&supported&&!offer){
        const invite=document.createElement("button");
        invite.type="button";
        invite.className="send";
        invite.textContent="Invite to Game";
        invite.onclick=()=>showPicker(item);
        row.append(invite);
      }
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
      items.sort((a,b)=>Number(!!b.invite?.incoming)-Number(!!a.invite?.incoming)).forEach(entry);
    }
    if (refocus) content.focus({preventScroll:true});
  }
  async function update(operation = "list", target_token = null, handle = null, gameKey = undefined) {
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
      const invite=gameKey!==undefined;
      const args={tab_id:current.tab,operation,target_token};
      let response;
      if(invite||(operation==="list"&&catalog.length&&games)){
        response=await api.rpc("arcade_game_invites",{...args,game_key:gameKey??null});
        if(ticket!==revision)return;
        if(!invite&&response.error?.code==="PGRST202")response=null;
      }
      if(!response)response=await api.rpc("arcade_friends",args);
      if(ticket!==revision)return;
      const data=response.data?.friends||response.data;
      if(response.error||!Array.isArray(data))throw response.error;
      if(operation==="list")supported=!!response.data?.friends;
      const changed = JSON.stringify(links) !== JSON.stringify(data);
      if(response.data?.stamp)serverOffset=Date.parse(response.data.stamp)-Date.now();
      links = data;
      expire();
      if(recipient&&!links.some(item=>item.token===recipient&&item.handle&&!item.invite))closePicker();
      if(invite){
        notice.textContent=({send:"Invitation sent.",decline:"Invitation declined.",cancel:"Invitation canceled."})[operation]||"";
        render();
        const game=catalog.find(g=>g.id===response.data.accepted);
        if(operation==="accept"&&game){
          sheet.close();
          games.choose(game);
        }
        return;
      }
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
      if(gameKey!==undefined){
        notice.textContent=error?.message==="Invite limit"
          ?"Wait 10 seconds between invitations. Limit of five in 10 minutes."
          :"Invitation unavailable or expired.";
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
    enabled:()=>supported,
    refresh:() => update(),
    select:handle => { if (session) show(0,handle); },
    depart:handle => {
      const item=links.find(link=>link.handle===handle);
      if(item){
        item.invite=null;
        if(recipient===item.token)closePicker();
      }
      render();
    },
    sync(client,room) {
      api = client;
      session = room;
      void update();
    }
  };
};
