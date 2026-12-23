/* Connects crm/index.html to this site's database.
   Inside Claude the page gets its storage from window.claude; here this script provides the same few calls. */
(() => {
  const EVERY = 30000; // how often to look for teammates' changes while the page is open
  const IDLE = 600000; // after 10 minutes without a tap or key, stop looking until someone is back
  const subs = {};
  let docs = null, last = "", writes = 0, busy = null, offline = false;
  let access = null; // { signedIn, canEdit }, from the server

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
        access = { signedIn: out.signedIn, canEdit: out.canEdit };
        account();
        const text = JSON.stringify(out.docs);
        if (text === last) return;
        const old = docs || {};
        docs = out.docs; last = text;
        Object.keys(subs).forEach((c) => { if (JSON.stringify(old[c]) !== JSON.stringify(docs[c])) emit(c); });
      } catch (e) {
        if (e.message === "signed_out") return;
        offline = true;
        note("Can't reach the saved data. Trying again shortly.");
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
  window.claude = { use: async (name) => (name === "db" ? db : name === "user" ? { can: async () => { await load(); return access?.canEdit !== false; } } : null) };

  let active = Date.now();
  const back = () => { const away = Date.now() - active > IDLE; active = Date.now(); if (away) load(); };
  ["pointerdown", "pointermove", "keydown", "scroll"].forEach((e) => addEventListener(e, back, { passive: true, capture: true }));
  setInterval(() => { if (!document.hidden && Date.now() - active < IDLE) load(); }, EVERY);
  document.addEventListener("visibilitychange", () => { if (!document.hidden) load(); });
  // "Sign in to edit" for visitors, "Log out" for people who are signed in.
  function account() {
    if (document.readyState === "loading") return addEventListener("DOMContentLoaded", account, { once: true });
    const foot = document.querySelector(".side-foot"), settings = document.querySelector("#v-settings .setgrid");
    const state = !access.signedIn ? "out" : access.canEdit ? "team" : "other";
    if (!foot || foot.dataset.state === state) return;
    foot.dataset.state = state;
    const control = () => {
      const el = document.createElement("form");
      el.className = "crm-account";
      el.method = access.signedIn ? "post" : "get";
      el.action = access.signedIn ? "/auth/signout" : "/login";
      el.innerHTML = `<button class="btn sm ghost" style="margin-top:10px">${access.signedIn ? "Log out" : "Sign in to edit"}</button>`;
      return el;
    };
    document.querySelectorAll(".crm-account").forEach((el) => el.remove());
    foot.textContent = { out: "Viewing only.", team: "Shared with the Clink team.", other: "This account isn't on the team list, so it can only view." }[state];
    foot.append(control());
    foot.querySelector("button").style.color = "inherit";
    settings?.append(control()); // phones don't show the sidebar
  }
})();
