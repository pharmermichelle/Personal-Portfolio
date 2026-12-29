/* Private player controls. Moderation is restricted to the database owner. */
window.createFloorSafety = (context,friendNotice) => {
  const blocked = document.getElementById("blocked-sheet");
  const list = document.getElementById("blocked-content");
  const message = blocked.querySelector("[role=status]");
  const close = blocked.querySelector("button");
  const report = document.getElementById("report-sheet");
  const form = report.querySelector("form");
  const reason = form.querySelector("select");
  const send = form.querySelector("[type=submit]");
  const feedback = form.querySelector("[role=status]");
  let submission, version = 0;

  function resetReport() {
    submission = null;
    form.reset();
    form.querySelector("strong").textContent = "";
    feedback.textContent = "";
    send.disabled = false;
  }
  function addReport(row,item,notice) {
    const button = document.createElement("button");
    button.type = "button";
    button.textContent = "Report player";
    button.onclick = () => {
      resetReport();
      notice.textContent = "";
      submission = {token:item.token || item.handle,notice};
      form.querySelector("strong").textContent = item.name;
      report.showModal();
    };
    row.append(button);
  }
  async function request(operation,target_token=null,reason_code=null) {
    const {api,session} = context();
    const {data,error} = await api.rpc("arcade_safety",{
      tab_id:session.tab,operation,target_token,reason_code
    });
    if (error) throw error;
    return data;
  }
  form.onsubmit = async event => {
    event.preventDefault();
    if (!submission || send.disabled) return;
    const current = submission;
    send.disabled = true;
    feedback.textContent = "Sending…";
    try {
      await request("report",current.token,reason.value);
      if (submission !== current) return;
      report.close();
      current.notice.textContent = "Report sent privately.";
    } catch (error) {
      if (submission !== current) return;
      feedback.textContent = error?.message === "Report limit"
        ? "Limit reached. Send up to three reports per hour, once per player and reason."
        : "Could not send this report. Check your connection or reopen the player panel.";
      send.disabled = false;
    }
  };
  form.querySelector('[type=button]').onclick = () => report.close();
  report.onclose = () => { if (!report.open) resetReport(); };

  async function loadBlocks(token=null) {
    const ticket = ++version;
    const {session} = context();
    message.textContent = token ? "Unblocking…" : "Loading…";
    list.replaceChildren();
    try {
      const items = await request(token ? "unblock" : "blocked",token);
      if (session !== context().session) return;
      if (token) session.recheckBlocks = true;
      if (ticket !== version || !blocked.open) return;
      message.textContent = token ? "Player unblocked." : "";
      if (!items.length) list.textContent = "No blocked players.";
      for (const item of items) {
        const row = document.createElement("section");
        const name = document.createElement("strong");
        name.textContent = item.name;
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = "Unblock";
        button.onclick = () => {
          close.focus();
          void loadBlocks(item.token);
        };
        row.append(name,button);
        addReport(row,item,message);
        list.append(row);
      }
    } catch {
      if (ticket === version) message.textContent = "Could not update blocked players. Reopen to retry.";
    }
  }
  const open = document.getElementById("blocked-open");
  open.hidden = false;
  open.onclick = () => {
    friendNotice.textContent = "";
    blocked.showModal();
    void loadBlocks();
  };
  close.onclick = () => blocked.close();
  blocked.onclose = () => {
    if (!blocked.open) list.replaceChildren();
  };
  return {
    addReport,
    clear() {
      version++;
      report.close();
      blocked.close();
      resetReport();
      message.textContent = "";
      list.replaceChildren();
    }
  };
};
