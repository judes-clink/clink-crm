/* Connects crm/index.html to this site's database.
   Inside Claude the page gets its storage from window.claude; here this script provides the same few calls. */
(() => {
  const EVERY = 30000; // how often to look for teammates' changes while the page is open
  const IDLE = 600000; // after 10 minutes without a tap or key, stop looking until someone is back
  const subs = {};
  let docs = null, last = "", writes = 0, busy = null, offline = false;

  const snapshot = (c) => ({
    docs: Object.entries(docs[c] || {}).map(([id, v]) => ({ id, exists: true, data: () => v })),
    metadata: { fromCache: false },
  });
  const emit = (c) => (subs[c] || []).forEach((s) => s.next(snapshot(c)));
  const call = async (method, body) => {
    const r = await fetch("/api/docs", { method, cache: "no-store", headers: body ? { "content-type": "application/json" } : {}, body: body && JSON.stringify(body) });
    if (r.status === 401) { location.href = "/login"; throw new Error("signed_out"); }
    const out = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(out.error || "failed"), { status: r.status });
    return out;
  };
  const note = (msg) => { const b = document.getElementById("banner"); if (b) { b.textContent = msg; b.hidden = !msg; } };

  function load() {
    return busy ||= (async () => {
      const before = writes;
      try {
        const out = await call("GET");
        if (offline) { offline = false; note(""); }
        if (before !== writes) return; // something was saved meanwhile, so this copy is already old
        const text = JSON.stringify(out.docs);
        if (text === last) return;
        const old = docs || {};
        docs = out.docs; last = text;
        Object.keys(subs).forEach((c) => { if (JSON.stringify(old[c]) !== JSON.stringify(docs[c])) emit(c); });
      } catch (e) {
        if (e.message === "signed_out") return;
        offline = true;
        note(e.status === 403 ? "This account isn't on the Clink team list yet. Ask Judy or Nathan to add it." : "Can't reach the saved data. Trying again shortly.");
      } finally { busy = null; }
    })();
  }

  const write = async (method, c, id, data) => {
    writes++;
    try {
      await call(method, { collection: c, id, data });
      docs ||= {};
      const next = { ...docs[c] };
      if (method === "PUT") next[id] = JSON.parse(JSON.stringify(data)); else delete next[id];
      docs = { ...docs, [c]: next }; last = "";
      emit(c);
    } finally { writes++; }
  };
  const newId = () => crypto.randomUUID().replaceAll("-", "").slice(0, 20);
  const db = {
    collection: (c) => ({
      doc: (id = newId()) => ({ id, set: (data) => write("PUT", c, id, data), delete: () => write("DELETE", c, id) }),
      onSnapshot(next) { (subs[c] ||= []).push({ next }); if (docs) next(snapshot(c)); else load(); },
    }),
  };
  window.claude = { use: async (name) => (name === "db" ? db : name === "user" ? { can: async () => true } : null) };

  let active = Date.now();
  const back = () => { const away = Date.now() - active > IDLE; active = Date.now(); if (away) load(); };
  ["pointerdown", "pointermove", "keydown", "scroll"].forEach((e) => addEventListener(e, back, { passive: true, capture: true }));
  setInterval(() => { if (!document.hidden && Date.now() - active < IDLE) load(); }, EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  addEventListener("DOMContentLoaded", () => {
    const foot = document.querySelector(".side-foot"), settings = document.querySelector("#v-settings .setgrid");
    const button = () => {
      const f = document.createElement("form"); f.method = "post"; f.action = "/auth/signout";
      f.innerHTML = '<button class="btn sm ghost" style="margin-top:10px">Log out</button>'; return f;
    };
    if (foot) { foot.textContent = "Shared with the Clink team."; foot.append(button()); foot.querySelector("button").style.color = "inherit"; }
    if (settings) settings.append(button()); // phones don't show the sidebar
  });
})();
