(() => {
  "use strict";

  const STORAGE_KEY = "rambling.entries.v1";
  const SETTINGS_KEY = "rambling.settings.v1";

  const prompts = [
    "Write about something you almost said but kept to yourself.",
    "Describe a room as though it remembers everyone who has entered it.",
    "Begin with: “I found it where the tide had left it.”",
    "Write a list of things you are ready to stop carrying.",
    "Describe today without using the words good, bad, busy, or tired.",
    "Write from the point of view of an object you have owned for years.",
    "What would your younger self misunderstand about your life now?",
    "Turn a small annoyance into a dramatic legend.",
    "Write five lines that each begin with “Maybe.”",
    "Describe a memory using only sounds, textures, and temperatures.",
    "Write about a door you did not open.",
    "Give a name to the feeling that arrives just before you fall asleep.",
    "Write a love letter to a place rather than a person.",
    "What truth would be easier to tell as a fictional story?",
    "Begin with: “No one noticed the sky had changed.”",
    "Write about a promise you made only to yourself.",
    "Describe a stranger who feels strangely familiar.",
    "Begin with: “The message arrived three years too late.”",
    "Write about something ordinary that suddenly feels sacred.",
    "Describe the last place you would expect to find comfort.",
    "Write a conversation between who you are and who you thought you would become.",
    "Imagine your shadow has been keeping a secret from you.",
    "Write about a photograph that shows something no one remembers happening.",
    "Describe a storm without mentioning rain, thunder, lightning, or wind.",
    "Write six lines that each begin with “I remember.”",
    "Tell the story of an apology that was never spoken.",
    "Write about a day that felt like it belonged to someone else.",
    "Begin with: “By morning, everything had been returned except one thing.”",
    "Describe a familiar place after everyone has gone home.",
    "Write instructions for finding your way back to yourself."
  ];

  const journalTemplates = {
    mindfulness: {
      icon: "◌",
      title: "Mindfulness Daily",
      description: "Pause, notice what is present, and record the small things shaping your day.",
      tags: ["mindfulness", "daily"],
      fields: [
        { id: "feel", label: "Today I choose to feel", type: "textarea" },
        { id: "focus", label: "Today's focus", type: "textarea" },
        { id: "inspired", label: "Today I feel inspired by", type: "textarea" },
        { id: "habits", label: "Today's good habits", type: "textarea" },
        { id: "todo", label: "Three gentle priorities", type: "textarea" },
        { id: "selfcare", label: "Self care", type: "textarea" },
        { id: "grateful", label: "Today I'm grateful for", type: "textarea" },
        { id: "victories", label: "Small or great victories", type: "textarea" },
        { id: "learned", label: "Today I learned", type: "textarea" },
        { id: "notes", label: "Notes", type: "textarea" }
      ]
    },
    selfcare: {
      icon: "♡",
      title: "Self-Care Check-In",
      description: "A compassionate check-in for your body, mood, needs, and tomorrow.",
      tags: ["self-care", "wellbeing"],
      fields: [
        { id: "grateful", label: "Today I'm grateful for", type: "textarea" },
        { id: "water", label: "Water intake", type: "water", count: 8 },
        { id: "mood", label: "Mood", type: "mood", options: ["😣", "😴", "😔", "🙂", "🤩"] },
        { id: "affirmation", label: "Today's affirmation", type: "textarea" },
        { id: "notes", label: "Notes or reminder", type: "textarea" },
        { id: "tomorrow", label: "For tomorrow", type: "textarea" }
      ]
    },
    prayer: {
      icon: "✦",
      title: "Prayer Journal",
      description: "A private place for prayer, requests, gratitude, and verses meaningful to you.",
      tags: ["prayer", "faith"],
      fields: [
        { id: "dayPrayer", label: "Prayer for the day", type: "textarea" },
        { id: "others", label: "Prayer for others", type: "textarea" },
        { id: "requests", label: "Requests or goals", type: "textarea" },
        { id: "myself", label: "Prayer for myself", type: "textarea" },
        { id: "verse", label: "Favorite Bible verse", type: "textarea" },
        { id: "gratitude", label: "Gratitude", type: "textarea" }
      ]
    },
    recovery: {
      icon: "↟",
      title: "Recovery Check-In",
      description: "Reflect honestly on sobriety, cravings, triggers, coping, and daily victories.",
      tags: ["recovery", "reflection"],
      fields: [
        { id: "days", label: "Days sober or in recovery", type: "text" },
        { id: "mood", label: "Mood", type: "rating", min: 1, max: 10 },
        { id: "cravings", label: "Cravings intensity", type: "rating", min: 1, max: 10 },
        { id: "energy", label: "Energy level", type: "rating", min: 1, max: 10 },
        { id: "sleep", label: "Sleep quality", type: "rating", min: 1, max: 10 },
        { id: "stress", label: "Stress level", type: "rating", min: 1, max: 10 },
        { id: "reflection", label: "Sobriety or recovery reflection", help: "What was hard? What helped you stay strong?", type: "textarea" },
        { id: "triggers", label: "Triggers", help: "Events, people, feelings, or thoughts.", type: "textarea" },
        { id: "coping", label: "Coping strategy", type: "textarea" },
        { id: "victories", label: "Daily victories", help: "Name at least one win.", type: "textarea" }
      ]
    }
  };

  const sketchColors = [
    { name: "Graphite", value: "#414044" },
    { name: "Black", value: "#161616" },
    { name: "Brown", value: "#7B4B32" },
    { name: "Red", value: "#D93C3C" },
    { name: "Orange", value: "#E98032" },
    { name: "Yellow", value: "#E5B92F" },
    { name: "Green", value: "#3E985A" },
    { name: "Blue", value: "#3978C6" },
    { name: "Violet", value: "#7653A6" }
  ];

  const $ = (id) => document.getElementById(id);

  const els = {
    bottomNav: $("bottomNav"),
    entryList: $("entryList"),
    emptyState: $("emptyState"),
    entryCount: $("entryCount"),
    searchInput: $("searchInput"),
    filterPanel: $("filterPanel"),
    typeFilter: $("typeFilter"),
    statusFilter: $("statusFilter"),
    sortFilter: $("sortFilter"),
    titleInput: $("titleInput"),
    bodyInput: $("bodyInput"),
    entryType: $("entryType"),
    entryStatus: $("entryStatus"),
    tagsInput: $("tagsInput"),
    wordCount: $("wordCount"),
    charCount: $("charCount"),
    lineCount: $("lineCount"),
    favoriteBtn: $("favoriteBtn"),
    saveState: $("saveState"),
    moreMenu: $("editorMoreMenu"),
    promptText: $("promptText"),
    darkModeToggle: $("darkModeToggle"),
    fontSizeSelect: $("fontSizeSelect"),
    importDialog: $("importDialog"),
    importText: $("importText"),
    toast: $("toast"),
    templateGrid: $("templateGrid"),
    guidedForm: $("guidedForm"),
    guidedTitle: $("guidedTitle"),
    guidedDescription: $("guidedDescription"),
    guidedSaveState: $("guidedSaveState"),
    guidedFavoriteBtn: $("guidedFavoriteBtn"),
    sketchCanvas: $("sketchCanvas"),
    sketchTitle: $("sketchTitle"),
sketchSaveState: $("sketchSaveState"),
sketchFavoriteBtn: $("sketchFavoriteBtn"),
colorPalette: $("colorPalette"),

confirmDialog: $("confirmDialog"),
confirmTitle: $("confirmTitle"),
confirmMessage: $("confirmMessage"),
confirmAcceptBtn: $("confirmAcceptBtn"),
confirmCancelBtn: $("confirmCancelBtn")
  };

  let lastStored;
  let blocked = false;
  let sketchReady = false;
  let imageRevision = 0;
  let entries = loadEntries();
  let settings = loadSettings();
  let currentId = null;
  let autoSaveTimer = null;
  let currentPrompt = "";
  let previousView = "libraryView";

  let sketchContext = null;
  let sketchDrawing = false;
  let sketchPencil = "hard";
  let sketchColor = sketchColors[0].value;
  let sketchHistory = [];
  let sketchSaveTimer = null;

  function uid() {
    return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
  }

  function loadEntries() {
    try {
      lastStored = localStorage.getItem(STORAGE_KEY);
      return lastStored === null ? [] : validateEntries(JSON.parse(lastStored));
    } catch {
      blocked = true;
      if (lastStored) {
        $("storageError").querySelector("p").textContent = "The stored journal could not be read. It has not been changed. Download the original file before trying recovery.";
        $("rescue").textContent = "Download original data";
      }
      $("storageError").hidden = false;
      return [];
    }
  }

  // Accept the original v2 records. Never turn a malformed file into an empty journal.
  function validateEntries(rows) {
    if (!Array.isArray(rows)) throw Error("Invalid collection");
    const ids = new Set();
    const kinds = new Set([...els.entryType.options].map(o => o.value));
    kinds.add("Sketch");
    kinds.add("Guided Journal");
    for (const entry of rows) {
      if (!entry || typeof entry.id !== "string" || !entry.id || ids.has(entry.id) ||
          !kinds.has(entry.type) || typeof entry.title !== "string" || typeof entry.body !== "string" ||
          !Array.isArray(entry.tags) || entry.tags.some(t=>typeof t !== "string") ||
          !["finished","unfinished"].includes(entry.status) || typeof entry.favorite !== "boolean" ||
          ![entry.createdAt,entry.updatedAt].every(date=>typeof date==="string" && Number.isFinite(Date.parse(date)))) throw Error("Invalid record");
      ids.add(entry.id);
      if (entry.type === "Guided Journal" && (!Object.hasOwn(journalTemplates,entry.templateId) ||
          !entry.templateData || typeof entry.templateData!=="object" || Array.isArray(entry.templateData) ||
          Object.values(entry.templateData).some(value=>typeof value!=="string"))) throw Error("Invalid journal");
      if (entry.sketchData && (typeof entry.sketchData !== "string" ||
          !/^data:image\/(png|webp|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(entry.sketchData))) throw Error("Invalid sketch");
    }
    return rows;
  }

  function loadSettings() {
    try {
      return { darkMode: false, editorSize: "17", ...JSON.parse(localStorage.getItem(SETTINGS_KEY) || "{}") };
    } catch {
      return { darkMode: false, editorSize: "17" };
    }
  }

  function saveEntries() {
    try {
      if (blocked || localStorage.getItem(STORAGE_KEY) !== lastStored) throw Error("Journal changed");
      const serialized = JSON.stringify(entries);
      localStorage.setItem(STORAGE_KEY, serialized);
      lastStored = serialized;
      $("storageError").hidden = true;
      return true;
    } catch (error) {
      $("storageError").hidden = false;
      showToast("Not saved. Download a backup before leaving.");
      return false;
    }
  }

  function saveSettings() {
    try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings)); }
    catch { showToast("Settings could not be saved."); }
  }

function askForConfirmation({
  title = "Are you sure?",
  message = "",
  confirmText = "Confirm",
  cancelText = "Cancel",
  dangerous = false
} = {}) {
  return new Promise((resolve) => {
    els.confirmTitle.textContent = title;
    els.confirmMessage.textContent = message;
    els.confirmAcceptBtn.textContent = confirmText;
    els.confirmCancelBtn.textContent = cancelText;

    els.confirmAcceptBtn.classList.toggle(
      "danger-btn",
      dangerous
    );

    const finish = (accepted) => {
      els.confirmDialog.removeEventListener(
        "close",
        handleClose
      );

      resolve(accepted);
    };

    const handleClose = () => {
      finish(
        els.confirmDialog.returnValue === "default"
      );
    };

    els.confirmDialog.addEventListener(
      "close",
      handleClose,
      { once: true }
    );

    els.confirmDialog.showModal();
  });
}

  function showToast(message) {
    els.toast.textContent = message;
    els.toast.classList.add("show");
    setTimeout(() => els.toast.classList.remove("show"), 1900);
  }

  function formatDate(iso) {
    return new Intl.DateTimeFormat(undefined, {
      month: "short", day: "numeric", year: "numeric"
    }).format(new Date(iso));
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;")
      .replaceAll("'", "&#039;");
  }

  function entrySearchText(entry) {
    const structured = entry.templateData
      ? Object.values(entry.templateData).join(" ")
      : "";
    return [
      entry.title, entry.body, entry.type, entry.templateId,
      structured, ...(entry.tags || [])
    ].join(" ").toLowerCase();
  }

  function preview(entry) {
    if (entry.type === "Sketch") return "A private pencil sketch.";
    if (entry.type === "Guided Journal") {
      const values = Object.values(entry.templateData || {})
        .filter(value => typeof value === "string" && value.trim());
      return values.length ? values[0].slice(0, 145) : "A guided journal entry.";
    }
    const cleaned = (entry.body || "").replace(/\s+/g, " ").trim();
    return cleaned ? cleaned.slice(0, 145) + (cleaned.length > 145 ? "…" : "") : "No words yet.";
  }

  function filteredEntries() {
    const query = els.searchInput.value.trim().toLowerCase();
    const result = entries.filter(entry => {
      const queryMatch = !query || entrySearchText(entry).includes(query);
      const typeMatch = els.typeFilter.value === "all" || entry.type === els.typeFilter.value;
      let statusMatch = true;
      if (els.statusFilter.value === "finished") statusMatch = entry.status === "finished";
      if (els.statusFilter.value === "unfinished") statusMatch = entry.status !== "finished";
      if (els.statusFilter.value === "favorites") statusMatch = !!entry.favorite;
      return queryMatch && typeMatch && statusMatch;
    });

    result.sort((a, b) => {
      if (els.sortFilter.value === "created-desc") return new Date(b.createdAt) - new Date(a.createdAt);
      if (els.sortFilter.value === "created-asc") return new Date(a.createdAt) - new Date(b.createdAt);
      if (els.sortFilter.value === "title-asc") return (a.title || "Untitled").localeCompare(b.title || "Untitled");
      return new Date(b.updatedAt) - new Date(a.updatedAt);
    });
    return result;
  }

  function entryCard(entry) {
    const card = document.createElement("button");
    card.className = "entry-card";
    const tags = (entry.tags || []).slice(0, 3)
      .map(tag => `<span class="chip">#${escapeHtml(tag)}</span>`).join("");

    let visual = "";
    if (entry.type === "Sketch" && entry.sketchData) {
      visual = `<img class="entry-preview-image" src="${escapeHtml(entry.sketchData)}" alt="Preview of ${escapeHtml(entry.title || "sketch")}">`;
    }

    const template = entry.templateId ? journalTemplates[entry.templateId] : null;
    const typeLabel = template ? template.title : entry.type || "Rambling";

    card.innerHTML = `
      <div class="entry-card-top">
        <h3>${escapeHtml(entry.title || "Untitled")}</h3>
        <div>
          ${entry.favorite ? `<span class="favorite">♥</span>` : ""}
          <span class="card-date">${formatDate(entry.updatedAt)}</span>
        </div>
      </div>
      ${visual}
      <p>${escapeHtml(preview(entry))}</p>
      <div class="chips">
        <span class="chip">${escapeHtml(typeLabel)}</span>
        <span class="chip">${entry.status === "finished" ? "Finished" : "Unfinished"}</span>
        ${tags}
      </div>
    `;

    card.addEventListener("click", () => openEntry(entry.id));
    return card;
  }

  function renderLibrary() {
    const shown = filteredEntries();
    els.entryList.innerHTML = "";
    shown.forEach(entry => els.entryList.appendChild(entryCard(entry)));
    els.entryCount.textContent = `${shown.length} ${shown.length === 1 ? "entry" : "entries"}`;

    const noEntries = entries.length === 0;
    const noMatches = entries.length > 0 && shown.length === 0;
    els.emptyState.style.display = noEntries || noMatches ? "block" : "none";
    els.entryList.style.display = shown.length ? "grid" : "none";

    if (noMatches) {
      els.emptyState.querySelector("h3").textContent = "No entries match that search.";
      els.emptyState.querySelector("p").textContent = "Try another word or clear your filters.";
      els.emptyState.querySelector("button").style.display = "none";
    } else {
      els.emptyState.querySelector("h3").textContent = "Your first rambling is waiting.";
      els.emptyState.querySelector("p").textContent = "Write freely, choose a guided journal, or make a private sketch.";
      els.emptyState.querySelector("button").style.display = "inline-block";
    }
  }

  function showView(viewId) {
    closeCustomPicker();
    document.querySelectorAll(".view").forEach(view => view.classList.remove("active"));
    $(viewId).classList.add("active");
    const isEditor = ["editorView", "guidedEditorView", "sketchView"].includes(viewId);
    els.bottomNav.style.display = isEditor ? "none" : "grid";
    if (isEditor && !history.state?.ramblingEditor) history.pushState({ramblingEditor:true}, "");
    if (!isEditor && history.state?.ramblingEditor) history.back();
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.view === viewId);
    });
    if (!isEditor) previousView = viewId;
    window.scrollTo({ top: 0, behavior: "instant" });
  }

  function makeBaseEntry(prefill = {}) {
    const now = new Date().toISOString();
    return {
      id: uid(),
      title: prefill.title || "",
      body: prefill.body || "",
      type: prefill.type || "Rambling",
      status: prefill.status || "unfinished",
      tags: prefill.tags || [],
      favorite: false,
      createdAt: now,
      updatedAt: now,
      ...prefill
    };
  }

  function createEntry(prefill = {}) {
    const entry = makeBaseEntry(prefill);
    entries.unshift(entry);
    if (!saveEntries()) { entries.shift(); return; }
    openEditor(entry.id);
  }

  function openEntry(id) {
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    if (entry.type === "Guided Journal") openGuidedEditor(id);
    else if (entry.type === "Sketch") openSketchEditor(id);
    else openEditor(id);
  }

  function openEditor(id) {
    currentId = id;
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    els.titleInput.value = entry.title || "";
    els.bodyInput.value = entry.body || "";
    els.entryType.value = entry.type || "Rambling";
    els.entryStatus.value = entry.status || "unfinished";
    els.tagsInput.value = (entry.tags || []).join(", ");
    syncCustomSelects();
    updateFavoriteButton(els.favoriteBtn, entry.favorite);
    updateStats();
    els.saveState.textContent = "Saved";
    els.moreMenu.classList.add("hidden");
    showView("editorView");
    setTimeout(() => els.bodyInput.focus(), 100);
  }

  function saveCurrentWriting() {
    const entry = entries.find(item => item.id === currentId);
    if (!entry || entry.type === "Guided Journal" || entry.type === "Sketch") return;
    entry.title = els.titleInput.value.trim();
    entry.body = els.bodyInput.value;
    entry.type = els.entryType.value;
    entry.status = els.entryStatus.value;
    entry.tags = els.tagsInput.value.split(",").map(tag => tag.trim()).filter(Boolean).slice(0, 12);
    entry.updatedAt = new Date().toISOString();
    els.saveState.textContent = saveEntries() ? "Saved" : "Not saved";
    renderLibrary();
  }

  function scheduleWritingSave() {
    els.saveState.textContent = "Saving…";
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(saveCurrentWriting, 500);
    updateStats();
  }

  function updateStats() {
    const body = els.bodyInput.value;
    const words = body.trim() ? body.trim().split(/\s+/).length : 0;
    const chars = body.length;
    const lines = body ? body.split(/\r?\n/).length : 0;
    els.wordCount.textContent = `${words} ${words === 1 ? "word" : "words"}`;
    els.charCount.textContent = `${chars} ${chars === 1 ? "character" : "characters"}`;
    els.lineCount.textContent = `${lines} ${lines === 1 ? "line" : "lines"}`;
  }

  function updateFavoriteButton(button, active) {
    button.setAttribute("aria-pressed", String(active));
    button.textContent = active ? "♥" : "♡";
    button.style.color = active ? "#b16778" : "";
  }

  function flushEditor() {
    clearTimeout(autoSaveTimer);
    clearTimeout(sketchSaveTimer);
    const currentView = document.querySelector(".view.active")?.id;
    if (currentView === "editorView") saveCurrentWriting();
    if (currentView === "guidedEditorView") saveGuidedCurrent();
    if (currentView === "sketchView") saveSketchCurrent();
  }

  function closeCurrentEditor() {
    flushEditor();
    currentId = null;
    imageRevision++;
    showView(previousView || "libraryView");
  }

  function deleteCurrent() {
    const entry = entries.find(item => item.id === currentId);
    if (!entry) return;
    if (!confirm(`Delete “${entry.title || "Untitled"}”? This cannot be undone.`)) return;
    const original = entries;
    entries = entries.filter(item => item.id !== currentId);
    if (!saveEntries()) { entries = original; return; }
    clearTimeout(autoSaveTimer);
    clearTimeout(sketchSaveTimer);
    imageRevision++;
    $("lookBackResult").replaceChildren();
    currentId = null;
    renderLibrary();
    showView("libraryView");
    showToast("Entry deleted");
  }

  function duplicateCurrent() {
    saveCurrentWriting();
    const original = entries.find(item => item.id === currentId);
    if (!original) return;
    const now = new Date().toISOString();
    const copy = JSON.parse(JSON.stringify(original));
    copy.id = uid();
    copy.title = `${original.title || "Untitled"} (copy)`;
    copy.favorite = false;
    copy.createdAt = now;
    copy.updatedAt = now;
    entries.unshift(copy);
    if (!saveEntries()) { entries.shift(); return; }
    openEntry(copy.id);
    showToast("Copy created");
  }

  function shareCurrent() {
    saveCurrentWriting();
    const entry = entries.find(item => item.id === currentId);
    if (!entry) return;
    const title = entry.title || "Untitled";
    const text = entry.type === "Guided Journal"
      ? guidedEntryAsText(entry)
      : `${title}\n\n${entry.body || ""}`;
    shareText(title, text);
  }

  async function shareText(title, text) {
    if (navigator.share) {
      try { await navigator.share({title,text}); return; }
      catch (error) { if (error.name === "AbortError") return; }
    }
    if (!confirm("Copy this text to the system clipboard?")) return;
    try { await navigator.clipboard.writeText(text); showToast("Copied"); }
    catch { showToast("Copy unavailable. Select the text manually."); }
  }

  /* Guided journals */
  function renderTemplateGrid() {
    els.templateGrid.innerHTML = "";
    Object.entries(journalTemplates).forEach(([id, template]) => {
      const card = document.createElement("button");
      card.className = "template-card";
      card.innerHTML = `
        <span class="template-icon">${template.icon}</span>
        <strong>${escapeHtml(template.title)}</strong>
        <small>${escapeHtml(template.description)}</small>
      `;
      card.addEventListener("click", () => createGuidedEntry(id));
      els.templateGrid.appendChild(card);
    });

    const sketch = document.createElement("button");
    sketch.className = "template-card";
    sketch.innerHTML = `
      <span class="template-icon">✎</span>
      <strong>Private Sketchbook</strong>
      <small>Draw with hard or soft pencil edges using graphite and eight classic colors.</small>
    `;
    sketch.addEventListener("click", createSketchEntry);
    els.templateGrid.appendChild(sketch);

    const blank = document.createElement("button");
    blank.className = "template-card wide";
    blank.innerHTML = `
      <span class="template-icon">＋</span>
      <strong>Blank journal entry</strong>
      <small>Start with an open page and no prompts.</small>
    `;
    blank.addEventListener("click", () => createEntry({ type: "Journal" }));
    els.templateGrid.appendChild(blank);
  }

  function createGuidedEntry(templateId) {
    const template = journalTemplates[templateId];
    const entry = makeBaseEntry({
      title: `${template.title} — ${formatDate(new Date().toISOString())}`,
      type: "Guided Journal",
      tags: [...template.tags],
      templateId,
      templateData: {}
    });
    entries.unshift(entry);
    if (!saveEntries()) { entries.shift(); return; }
    openGuidedEditor(entry.id);
  }

  function renderGuidedField(field, value) {
    const wrapper = document.createElement("div");
    wrapper.className = "journal-field";
    wrapper.dataset.fieldId = field.id;

    const label = document.createElement("div");
    label.className = "field-label";
    label.textContent = field.label;
    wrapper.appendChild(label);

    if (field.help) {
      const help = document.createElement("small");
      help.textContent = field.help;
      wrapper.appendChild(help);
    }

    if (field.type === "textarea") {
      const input = document.createElement("textarea");
      input.value = value || "";
      input.setAttribute("aria-label", field.label);
      input.dataset.templateInput = field.id;
      wrapper.appendChild(input);
    } else if (field.type === "text") {
      const input = document.createElement("input");
      input.type = "text";
      input.value = value || "";
      input.setAttribute("aria-label", field.label);
      input.dataset.templateInput = field.id;
      wrapper.appendChild(input);
    } else if (field.type === "rating") {
      const row = document.createElement("div");
      row.className = "rating-row";
      for (let number = field.min; number <= field.max; number++) {
        const choice = document.createElement("label");
        choice.className = "rating-choice";
        choice.innerHTML = `
          <input type="radio" name="${field.id}" value="${number}"
            data-template-input="${field.id}" ${String(value) === String(number) ? "checked" : ""}>
          <span>${number}</span>
        `;
        row.appendChild(choice);
      }
      wrapper.appendChild(row);
    } else if (field.type === "mood") {
      const row = document.createElement("div");
      row.className = "mood-row";
      field.options.forEach(option => {
        const choice = document.createElement("label");
        choice.className = "mood-choice";
        choice.innerHTML = `
          <input type="radio" name="${field.id}" value="${option}"
            data-template-input="${field.id}" ${value === option ? "checked" : ""}>
          <span>${option}</span>
        `;
        row.appendChild(choice);
      });
      wrapper.appendChild(row);
    } else if (field.type === "water") {
      const row = document.createElement("div");
      row.className = "water-row";
      for (let number = 1; number <= field.count; number++) {
        const choice = document.createElement("label");
        choice.className = "water-choice";
        choice.innerHTML = `
          <input type="radio" name="${field.id}" value="${number}"
            data-template-input="${field.id}" ${String(value) === String(number) ? "checked" : ""}>
          <span>💧</span>
        `;
        row.appendChild(choice);
      }
      wrapper.appendChild(row);
    }

    return wrapper;
  }

  function openGuidedEditor(id) {
    currentId = id;
    const entry = entries.find(item => item.id === id);
    const template = journalTemplates[entry?.templateId];
    if (!entry || !template) return;

    els.guidedTitle.textContent = entry.title || template.title;
    els.guidedDescription.textContent = template.description;
    $("guidedBadge").textContent = template.title.toUpperCase();
    updateFavoriteButton(els.guidedFavoriteBtn, entry.favorite);
    els.guidedForm.innerHTML = "";

    template.fields.forEach(field => {
      els.guidedForm.appendChild(
        renderGuidedField(field, entry.templateData?.[field.id])
      );
    });

    els.guidedForm.querySelectorAll("[data-template-input]").forEach(input => {
      input.addEventListener("input", scheduleGuidedSave);
      input.addEventListener("change", scheduleGuidedSave);
    });

    els.guidedSaveState.textContent = "Saved";
    showView("guidedEditorView");
  }

  function collectGuidedData() {
    const data = {};
    els.guidedForm.querySelectorAll("[data-template-input]").forEach(input => {
      if (input.type === "radio") {
        if (input.checked) data[input.dataset.templateInput] = input.value;
      } else {
        data[input.dataset.templateInput] = input.value;
      }
    });
    return data;
  }

  function scheduleGuidedSave() {
    els.guidedSaveState.textContent = "Saving…";
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(saveGuidedCurrent, 450);
  }

  function saveGuidedCurrent() {
    const entry = entries.find(item => item.id === currentId);
    if (!entry || entry.type !== "Guided Journal") return;
    entry.templateData = collectGuidedData();
    entry.updatedAt = new Date().toISOString();
    els.guidedSaveState.textContent = saveEntries() ? "Saved" : "Not saved";
    renderLibrary();
  }

  function guidedEntryAsText(entry) {
    const template = journalTemplates[entry.templateId];
    const lines = [entry.title || template.title, ""];
    template.fields.forEach(field => {
      const value = entry.templateData?.[field.id];
      if (value) lines.push(`${field.label}\n${value}\n`);
    });
    return lines.join("\n");
  }

  /* Sketchbook */
  function renderPalette() {
    els.colorPalette.innerHTML = "";
    sketchColors.forEach(color => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "color-swatch";
      button.title = color.name;
      button.setAttribute("aria-label", color.name);
      button.style.background = color.value;
      button.classList.toggle("active", color.value === sketchColor);
      button.addEventListener("click", () => {
        sketchColor = color.value;
        renderPalette();
      });
      els.colorPalette.appendChild(button);
    });
  }

  function createSketchEntry() {
    const entry = makeBaseEntry({
      title: "",
      type: "Sketch",
      tags: ["sketch"],
      sketchData: ""
    });
    entries.unshift(entry);
    if (!saveEntries()) { entries.shift(); return; }
    openSketchEditor(entry.id);
  }

  function setupSketchCanvas(dataUrl = "") {
    const canvas = els.sketchCanvas;
    const stage = canvas.parentElement;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const width = Math.max(1, Math.floor(stage.clientWidth));
    const height = Math.floor(width * 1.25);
    canvas.width = Math.floor(width * ratio);
    canvas.height = Math.floor(height * ratio);
    canvas.dataset.width = width;
    canvas.dataset.height = height;
    sketchContext = canvas.getContext("2d");
    sketchContext.setTransform(ratio, 0, 0, ratio, 0, 0);
    sketchContext.fillStyle = "#fffdf8";
    sketchContext.fillRect(0, 0, width, height);
    sketchContext.lineCap = "round";
    sketchContext.lineJoin = "round";
    sketchHistory = [];

    if (dataUrl) {
      const revision = ++imageRevision;
      const image = new Image();
      image.onerror = () => { if (revision === imageRevision) showToast("Sketch could not load. Original preserved."); };
      image.onload = () => {
        if (revision !== imageRevision) return;
        sketchReady = true;
        sketchContext.drawImage(image, 0, 0, width, height);
        sketchHistory.push(dataUrl);
      };
      image.src = dataUrl;
    } else {
      sketchReady = true;
      pushSketchHistory();
    }
  }

  function openSketchEditor(id) {
    currentId = id;
    const entry = entries.find(item => item.id === id);
    if (!entry) return;
    els.sketchTitle.value = entry.title || "";
    updateFavoriteButton(els.sketchFavoriteBtn, entry.favorite);
    els.sketchSaveState.textContent = "Saved";
    renderPalette();
    showView("sketchView");
    sketchReady = false;
    sketchDrawing = false;
    setupSketchCanvas(entry.sketchData || "");
  }

  function canvasPoint(event) {
    const rect = els.sketchCanvas.getBoundingClientRect();
    const point = event.touches?.[0] || event;
    return {
      x: (point.clientX - rect.left) * els.sketchCanvas.dataset.width / rect.width,
      y: (point.clientY - rect.top) * els.sketchCanvas.dataset.height / rect.height
    };
  }

  function startSketch(event) {
    if (!event.isPrimary || !sketchReady) return;
    els.sketchCanvas.setPointerCapture(event.pointerId);
    event.preventDefault();
    sketchDrawing = true;
    const point = canvasPoint(event);
    sketchContext.beginPath();
    sketchContext.moveTo(point.x, point.y);
    drawSketch(event);
  }

  function drawSketch(event) {
    if (!sketchDrawing || !event.isPrimary) return;
    event.preventDefault();
    const point = canvasPoint(event);
    sketchContext.strokeStyle = sketchColor;
    sketchContext.lineWidth = sketchPencil === "soft" ? 7 : 2.2;
    sketchContext.globalAlpha = sketchPencil === "soft" ? .42 : .9;
    sketchContext.shadowColor = sketchPencil === "soft" ? sketchColor : "transparent";
    sketchContext.shadowBlur = sketchPencil === "soft" ? 4 : 0;
    sketchContext.lineTo(point.x, point.y);
    sketchContext.stroke();
    sketchContext.globalAlpha = 1;
    sketchContext.shadowBlur = 0;
    els.sketchSaveState.textContent = "Drawing…";
  }

  function endSketch(event) {
    if (!sketchDrawing || !event.isPrimary) return;
    event?.preventDefault();
    sketchDrawing = false;
    sketchContext.closePath();
    pushSketchHistory();
    scheduleSketchSave();
  }

  function pushSketchHistory() {
    sketchHistory.push(els.sketchCanvas.toDataURL("image/webp", .78));
    if (sketchHistory.length > 18) sketchHistory.shift();
  }

  function restoreSketch(dataUrl) {
    const revision = ++imageRevision;
    sketchReady = false;
    const image = new Image();
    image.onload = () => {
      if (revision !== imageRevision) return;
      sketchReady = true;
      const canvas = els.sketchCanvas;
      const rect = canvas.dataset;
      sketchContext.fillStyle = "#fffdf8";
      sketchContext.fillRect(0, 0, rect.width, rect.height);
      sketchContext.drawImage(image, 0, 0, rect.width, rect.height);
    };
    image.src = dataUrl;
  }

  function scheduleSketchSave() {
    clearTimeout(sketchSaveTimer);
    els.sketchSaveState.textContent = "Saving…";
    sketchSaveTimer = setTimeout(saveSketchCurrent, 700);
  }

  function saveSketchCurrent() {
    const entry = entries.find(item => item.id === currentId);
    if (!entry || entry.type !== "Sketch") return;
    entry.title = els.sketchTitle.value.trim();
    if (sketchDrawing) pushSketchHistory();
    if (sketchHistory.length) entry.sketchData = sketchHistory.at(-1);
    entry.updatedAt = new Date().toISOString();
    els.sketchSaveState.textContent = saveEntries() ? "Saved" : "Not saved";
    renderLibrary();
  }

  /* Prompt + Look Back + settings */
  function choosePrompt() {
    let next;
    do next = prompts[Math.floor(Math.random() * prompts.length)];
    while (next === currentPrompt && prompts.length > 1);
    currentPrompt = next;
    els.promptText.textContent = next;
  }

  function renderLookBack(kind) {
    let pool = [...entries];
    const now = new Date();
    if (kind === "unfinished") pool = pool.filter(entry => entry.status !== "finished");
    if (kind === "favorite") pool = pool.filter(entry => entry.favorite);
    if (kind === "onthisday") {
      pool = pool.filter(entry => {
        const date = new Date(entry.createdAt);
        return date.getMonth() === now.getMonth() &&
          date.getDate() === now.getDate() &&
          date.getFullYear() !== now.getFullYear();
      });
    }
    if (!pool.length) {
      $("lookBackResult").innerHTML = `<div class="empty-state"><p>Nothing to show here yet.</p></div>`;
      return;
    }
    const entry = pool[Math.floor(Math.random() * pool.length)];
    $("lookBackResult").innerHTML = "";
    $("lookBackResult").appendChild(entryCard(entry));
  }

  function applySettings() {
    document.body.classList.toggle("dark", settings.darkMode);
    els.darkModeToggle.checked = settings.darkMode;
    els.fontSizeSelect.value = settings.editorSize;
    document.documentElement.style.setProperty("--editor-size", `${settings.editorSize}px`);
    $("themeBtn").textContent = settings.darkMode ? "☀" : "☾";
    syncCustomSelects();
  }

  function exportBackup() {
    const payload = blocked && lastStored ? lastStored : JSON.stringify({
      app: "Rambling",
      version: 2,
      exportedAt: new Date().toISOString(),
      entries
    }, null, 2);
    const url = URL.createObjectURL(new Blob([payload], {type:"application/json"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "rambling-" + new Date().toISOString().slice(0,10) + ".json";
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(()=>URL.revokeObjectURL(url), 60000);
  }

  async function importBackup() {
    const file = $("backupFile").files[0];
    try {
      if (file?.size > 16000000) throw Error("Too large");
      const parsed = JSON.parse(file ? await file.text() : els.importText.value);
      if (parsed.app !== "Rambling" || parsed.version !== 2) throw Error("Unknown backup");
      const replacement = validateEntries(parsed.entries);
      for (const item of replacement) {
        if (!item.sketchData) continue;
        const image = new Image();
        image.src = item.sketchData;
        await image.decode();
      }
      if (!els.importDialog.open || !confirm("Replace " + entries.length + " entries with " + replacement.length + " from this backup?")) return;
      const original = entries;
      entries = replacement;
      if (!saveEntries()) {
        entries = original;
        alert("Restore failed. Your existing journal is unchanged.");
        return;
      }
      $("lookBackResult").replaceChildren();
      els.searchInput.value = "";
      els.typeFilter.value = els.statusFilter.value = "all";
      syncCustomSelects();
      renderLibrary();
      els.importDialog.close();
      showToast("Backup restored");
    } catch {
      alert("Choose a valid Rambling v2 backup with readable sketches.");
    }
  }



  /* Custom selects */
  const customSelectControls = [];

  function getSelectTitle(select) {
    const titles = {
      typeFilter: "Choose a writing type",
      statusFilter: "Choose a status",
      sortFilter: "Sort your entries",
      entryType: "What kind of writing is this?",
      entryStatus: "Choose its status",
      fontSizeSelect: "Choose editor text size"
    };
    return titles[select.id] || "Choose an option";
  }

  function closeCustomPicker() {
    document.querySelector(".rambling-picker-overlay")?.remove();
    document.body.classList.remove("rambling-picker-open");
    customSelectControls.forEach(({ button }) => button.setAttribute("aria-expanded", "false"));
  }

  function openCustomPicker(select, triggerButton) {
    closeCustomPicker();
    triggerButton.setAttribute("aria-expanded", "true");
    document.body.classList.add("rambling-picker-open");

    const overlay = document.createElement("div");
    overlay.className = "rambling-picker-overlay";
    const picker = document.createElement("section");
    picker.className = "rambling-picker";
    picker.setAttribute("role", "dialog");
    picker.setAttribute("aria-modal", "true");

    const header = document.createElement("div");
    header.className = "rambling-picker-header";
    header.innerHTML = `<h3>${escapeHtml(getSelectTitle(select))}</h3>`;
    const close = document.createElement("button");
    close.type = "button";
    close.className = "rambling-picker-close";
    close.textContent = "×";
    close.addEventListener("click", closeCustomPicker);
    header.appendChild(close);

    const options = document.createElement("div");
    options.className = "rambling-picker-options";

    Array.from(select.options).forEach(option => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "rambling-picker-option";
      const selected = option.value === select.value;
      if (selected) button.classList.add("selected");
      button.innerHTML = `<span>${escapeHtml(option.textContent)}</span><span class="rambling-picker-check">✓</span>`;
      button.addEventListener("click", () => {
        select.value = option.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
        syncCustomSelects();
        closeCustomPicker();
        triggerButton.focus();
      });
      options.appendChild(button);
    });

    overlay.addEventListener("click", event => {
      if (event.target === overlay) closeCustomPicker();
    });
    picker.append(header, options);
    overlay.appendChild(picker);
    document.body.appendChild(overlay);
  }

  function createCustomSelect(select) {
    if (!select || select.dataset.customized === "true") return;
    select.dataset.customized = "true";
    const wrapper = document.createElement("div");
    wrapper.className = "rambling-select";
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);
    const button = document.createElement("button");
    button.type = "button";
    button.className = "rambling-select-button";
    button.setAttribute("aria-expanded", "false");
    button.setAttribute("aria-label", getSelectTitle(select));
    wrapper.appendChild(button);
    customSelectControls.push({ select, button });
    button.addEventListener("click", () => openCustomPicker(select, button));
    select.addEventListener("change", syncCustomSelects);
  }

  function syncCustomSelects() {
    customSelectControls.forEach(({ select, button }) => {
      button.textContent = select.options[select.selectedIndex]?.textContent || "Choose";
      button.setAttribute("aria-label", getSelectTitle(select) + " · " + button.textContent);
    });
  }

  function initializeCustomSelects() {
    document.querySelectorAll("select").forEach(createCustomSelect);
    syncCustomSelects();
  }

  /* Listeners */
  document.querySelectorAll(".nav-btn").forEach(btn => {
    btn.addEventListener("click", () => showView(btn.dataset.view));
  });

  $("newEntryBtn").addEventListener("click", () => createEntry());
  $("emptyNewBtn").addEventListener("click", () => createEntry());
  $("templatesBtn").addEventListener("click", () => showView("templatesView"));
  $("newSketchBtn").addEventListener("click", createSketchEntry);
  $("backBtn").addEventListener("click", closeCurrentEditor);
  $("guidedBackBtn").addEventListener("click", closeCurrentEditor);
  $("guidedDoneBtn").addEventListener("click", closeCurrentEditor);
  $("sketchBackBtn").addEventListener("click", closeCurrentEditor);
  $("sketchDoneBtn").addEventListener("click", closeCurrentEditor);

  $("filterBtn").addEventListener("click", () => els.filterPanel.classList.toggle("hidden"));
  [els.searchInput, els.typeFilter, els.statusFilter, els.sortFilter].forEach(element => {
    element.addEventListener(element.tagName === "INPUT" ? "input" : "change", renderLibrary);
  });

  [els.titleInput, els.bodyInput, els.tagsInput].forEach(element => {
    element.addEventListener("input", scheduleWritingSave);
  });
  [els.entryType, els.entryStatus].forEach(element => element.addEventListener("change", scheduleWritingSave));

  els.favoriteBtn.addEventListener("click", event => {
    const entry = entries.find(item => item.id === currentId);
    if (!entry) return;
    entry.favorite = !entry.favorite;
    updateFavoriteButton(els.favoriteBtn, entry.favorite);
    entry.updatedAt = new Date().toISOString();
    if (!saveEntries()) {
      entry.favorite = !entry.favorite;
      updateFavoriteButton(event.currentTarget, entry.favorite);
      return;
    }
    renderLibrary();
  });

  els.guidedFavoriteBtn.addEventListener("click", event => {
    const entry = entries.find(item => item.id === currentId);
    if (!entry) return;
    entry.favorite = !entry.favorite;
    updateFavoriteButton(els.guidedFavoriteBtn, entry.favorite);
    if (!saveEntries()) {
      entry.favorite = !entry.favorite;
      updateFavoriteButton(event.currentTarget, entry.favorite);
      return;
    }
    renderLibrary();
  });

  els.sketchFavoriteBtn.addEventListener("click", event => {
    const entry = entries.find(item => item.id === currentId);
    if (!entry) return;
    entry.favorite = !entry.favorite;
    updateFavoriteButton(els.sketchFavoriteBtn, entry.favorite);
    if (!saveEntries()) {
      entry.favorite = !entry.favorite;
      updateFavoriteButton(event.currentTarget, entry.favorite);
      return;
    }
    renderLibrary();
  });

  $("moreBtn").addEventListener("click", () => els.moreMenu.classList.toggle("hidden"));
  $("deleteBtn").addEventListener("click", deleteCurrent);
  $("guidedDeleteBtn").addEventListener("click", deleteCurrent);
  $("duplicateBtn").addEventListener("click", duplicateCurrent);
  $("shareBtn").addEventListener("click", shareCurrent);

  document.querySelectorAll("[data-look]").forEach(btn => {
    btn.addEventListener("click", () => renderLookBack(btn.dataset.look));
  });

  $("anotherPromptBtn").addEventListener("click", choosePrompt);
  $("writePromptBtn").addEventListener("click", () => createEntry({
    body: `${currentPrompt}\n\n`,
    type: "Rambling"
  }));

  $("themeBtn").addEventListener("click", () => {
    settings.darkMode = !settings.darkMode;
    saveSettings();
    applySettings();
  });
  els.darkModeToggle.addEventListener("change", () => {
    settings.darkMode = els.darkModeToggle.checked;
    saveSettings();
    applySettings();
  });
  els.fontSizeSelect.addEventListener("change", () => {
    settings.editorSize = els.fontSizeSelect.value;
    saveSettings();
    applySettings();
  });

  $("feedbackBtn").onclick = () => location.href = "mailto:michelle@michellew.io?subject=Rambling%20feedback";
  $("deleteSketch").onclick = deleteCurrent;
  $("rescue").onclick = () => {
    if (currentId) flushEditor();
    exportBackup();
  };
  $("exportBtn").addEventListener("click", exportBackup);
  $("backupFile").onchange = () => { els.importText.value = ""; };
  els.importText.oninput = () => { $("backupFile").value = ""; };
  $("importBtn").addEventListener("click", () => {
    $("backupFile").value = "";
    els.importText.value = "";
    els.importDialog.showModal();
  });
  $("confirmImportBtn").addEventListener("click", event => {
    event.preventDefault();
    importBackup();
  });

  document.querySelectorAll(".pencil-btn").forEach(btn => {
    btn.addEventListener("click", () => {
      sketchPencil = btn.dataset.pencil;
      document.querySelectorAll(".pencil-btn").forEach(item => {
        item.classList.toggle("active", item === btn);
      });
    });
  });

  els.sketchCanvas.addEventListener("pointerdown", startSketch);
  els.sketchCanvas.addEventListener("pointermove", drawSketch);
  els.sketchCanvas.addEventListener("pointerup", endSketch);
  els.sketchCanvas.addEventListener("pointercancel", endSketch);
  els.sketchCanvas.addEventListener("pointerleave", endSketch);
  els.sketchTitle.addEventListener("input", scheduleSketchSave);

  $("sketchUndoBtn").addEventListener("click", () => {
    if (sketchHistory.length <= 1) return;
    sketchHistory.pop();
    restoreSketch(sketchHistory[sketchHistory.length - 1]);
    scheduleSketchSave();
  });

$("sketchClearBtn").addEventListener(
  "click",
  async () => {
    const shouldClear = await askForConfirmation({
      title: "Clear this sketch?",
      message:
        "Every pencil mark on this page will be removed. This cannot be undone after leaving the sketch.",
      confirmText: "Clear sketch",
      cancelText: "Keep drawing",
      dangerous: true
    });

    if (!shouldClear || !sketchReady) return;

    const rect = els.sketchCanvas.dataset;

    sketchContext.fillStyle = "#fffdf8";

    sketchContext.fillRect(
      0,
      0,
      rect.width,
      rect.height
    );

    sketchHistory = [];
    pushSketchHistory();
    scheduleSketchSave();

    showToast("Sketch cleared");
  }
);

  document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeCustomPicker();
  });

  window.addEventListener("popstate", () => {
    if (currentId) closeCurrentEditor();
    else history.replaceState(null, "");
  });
  history.replaceState(null, "");
  window.addEventListener("pagehide", () => { if(currentId) flushEditor(); });
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && currentId) flushEditor();
  });
  window.addEventListener("beforeunload", event => {
    if (!$("storageError").hidden) { event.preventDefault(); event.returnValue = true; }
  });
  window.addEventListener("beforeinstallprompt", event => {
    event.preventDefault();
    $("install").hidden = false;
    $("install").onclick = async () => {
      $("install").hidden = true;
      await event.prompt();
    };
  });
  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("./sw.js", {scope:"/rambling/",updateViaCache:"none"})
      .then(()=>navigator.serviceWorker.ready)
      .then(()=>{ $("offline").textContent="Ready to open offline on this device."; })
      .catch(()=>{ $("offline").textContent="Offline setup failed. Reopen online to retry."; });
  } else $("offline").textContent = "Offline access is unavailable in this browser.";

  choosePrompt();
  renderTemplateGrid();
  renderPalette();
  applySettings();
  initializeCustomSelects();
  renderLibrary();
})();
