{
const {QUOTES, MED} = window.M;

/* ---------- helpers ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;"}[c]));
const pad = n => String(n).padStart(2, "0");
const dkey = d => d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
const today = () => dkey(new Date());
const uid = () => Math.random().toString(36).slice(2, 10);
const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const daysBetween = (a, b) => Math.round((new Date(b + "T00:00:00") - new Date(a + "T00:00:00")) / 86400000);
const addDays = (k, n) => { const d = new Date(k + "T00:00:00"); d.setDate(d.getDate() + n); return dkey(d); };
const niceDate = k => new Date(k + "T00:00:00").toLocaleDateString(undefined, {weekday: "short", month: "short", day: "numeric"});
function weekDates() {
  const now = new Date(), dow = (now.getDay() + 6) % 7, mon = new Date(now);
  mon.setDate(now.getDate() - dow);
  return [...Array(7)].map((_, i) => { const d = new Date(mon); d.setDate(mon.getDate() + i); return dkey(d); });
}
function rng(seedStr) { let s = 0; for (const c of seedStr) s = (s * 31 + c.charCodeAt(0)) % 2147483647; s = s || 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const pick = (arr, r) => arr[Math.floor(r() * arr.length)];
const shuffle = (arr, r) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

const IC = {
  today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  woop: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.5"/></svg>',
  habits: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="18" height="18" rx="5"/><path d="M8 12.5l2.5 2.5L16 9.5"/></svg>',
  journal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M16 3l5 5L9 20H4v-5z"/></svg>',
  identity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1.2-4 4.4-6 8-6s6.8 2 8 6"/></svg>',
  learn: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M2 5h7a3 3 0 013 3v13a2 2 0 00-2-2H2zM22 5h-7a3 3 0 00-3 3v13a2 2 0 012-2h8z"/></svg>',
  play: '<svg width="12" height="12" viewBox="0 0 12 12"><path d="M3 1.5v9l7.5-4.5z" fill="#fff"/></svg>',
  lock: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/></svg>'
};

/* ---------- state ---------- */
const EMPTY = {v: 2, start: null, lessonStart: null, identity: "", habits: [], evidence: [], journal: [], woops: [], lessonsRead: [], woop: null, sessions: [], prefs: {mode: "voice", len: 5}, seenWoopIntro: false};
let S = JSON.parse(JSON.stringify(EMPTY));
let view = "launch", sub = {};
/* One quote per day: works through the whole list in a fixed shuffled order before any repeats. */
const dailyQuote = () => { const order = shuffle(QUOTES, rng("memento-quotes")), d = daysBetween("2026-01-01", today()); return order[((d % order.length) + order.length) % order.length]; };
let quote = null;

function load() {
  try { const r = localStorage.getItem("memento"); if (r) S = Object.assign(JSON.parse(JSON.stringify(EMPTY)), JSON.parse(r)); } catch (e) {}
  if (!S.woop && S.woops.length) { const w = S.woops[S.woops.length - 1]; S.woop = {wish: w.wish, outcome: w.outcome, obstacle: w.obstacle, plan: w.plan, setOn: w.date}; }
  if (!S.lessonStart) S.lessonStart = S.start || today();
  S.v = 2; save();
}
function save() { try { localStorage.setItem("memento", JSON.stringify(S)); } catch (e) {} }
function toast(msg) { const t = document.getElementById("toast"); t.textContent = msg; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => t.hidden = true, 1800); }

/* ---------- derived ---------- */
const dayNumber = () => S.start ? daysBetween(S.start, today()) + 1 : 0;
function restLeft() {
  const t = today(); let missed = 0;
  weekDates().forEach(d => {
    if (d >= t || !S.habits.length || (S.start && d < S.start)) return;
    const any = S.habits.some(h => h.log[d] === "done"), rest = S.habits.some(h => h.log[d] === "rest");
    if (!any || rest) missed++;
  });
  return Math.max(0, 2 - missed);
}
const doneToday = () => S.habits.filter(h => h.log[today()] === "done").length;
const sessionToday = () => S.sessions.includes(today());
const weekStyle = () => Math.floor(daysBetween("2026-01-05", today()) / 7) % 3;
const votesThisMonth = () => { const m = today().slice(0, 7); return S.evidence.filter(e => e.date.startsWith(m)).length; };
const todayLine = () => (S.journal.slice().reverse().find(j => j.kind === "today" && j.date === today()) || {}).text;
const habitLine = h => `<span class="mute">If</span> ${esc(h.cue)}, <span class="mute">then</span> <b>${esc(h.action)}</b>.`;
const woopStale = () => S.woop && daysBetween(S.woop.setOn, today()) >= 14;

const ring = (frac, size, stroke, color) => {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  return `<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="#ECE8E1" stroke-width="${stroke}"/>
    <circle class="ring-fg" cx="${size / 2}" cy="${size / 2}" r="${r}" fill="none" stroke="${color}" stroke-width="${stroke}" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - Math.min(1, frac))).toFixed(1)}"/></svg>`;
};

/* ---------- views ---------- */
function vLaunch() {
  return `<div class="launch">
    <div style="display:flex;justify-content:center"><div class="sunmark"></div></div>
    <div style="flex:1;display:flex;flex-direction:column;justify-content:center;gap:18px">
      <p class="quote">${esc(quote[0])}</p>
      <p style="margin:0;font-weight:600;color:var(--sun)">${esc(quote[1])}</p>
    </div>
    <button class="btn" data-go="today">Begin</button>
  </div>`;
}

function vToday() {
  const n = dayNumber(), d = new Date(), hr = d.getHours(), t = today();
  const greet = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
  const line = todayLine();
  const q = dailyQuote();
  return `<div class="stack" style="gap:22px">
    <div><div class="sub">${esc(d.toLocaleDateString(undefined, {weekday: "long", month: "long", day: "numeric"}))}</div><h1>${greet}, Chris</h1></div>
    <button class="hero press" data-go="woop">
      <div class="orb"></div>
      <div class="label" style="color:rgba(255,255,255,.75);position:relative">Morning session</div>
      <h2 style="margin-top:6px">${sessionToday() ? "Done for today" : S.woop ? "Close your eyes and visualise" : "Set up your WOOP"}</h2>
      <div class="meta">${line ? "Today: " + esc(line) : S.woop ? `${S.prefs.len} min · ${S.prefs.mode === "voice" ? "Guided voice" : "Silent timer"}` : "Two minutes to write, then guided each morning"}</div>
      <span class="play"><i>${IC.play}</i>${sessionToday() ? "Go again" : "Begin"}</span>
    </button>
    <div class="card stack" style="gap:14px">
      <div style="display:flex;align-items:center;gap:16px">
        <div class="ringwrap">${ring(n / 66, 64, 7, "var(--sun)")}<div class="rv">${n || "–"}</div></div>
        <div style="flex:1">${S.habits.length
          ? `<div style="font-weight:700">Day ${n} of about 66</div><div class="sub">${doneToday()} of ${S.habits.length} done today</div>`
          : `<div style="font-weight:700">Start your 66 days</div><div class="sub">Add your first if-then habit</div>`}</div>
        <button class="link sun" data-go="habits" style="padding:10px 0">${S.habits.length ? "Open" : "Add"}</button>
      </div>
      ${S.habits.map(h => { const st = h.log[t] || "";
        return `<div style="display:flex;align-items:center;gap:12px;border-top:1px solid var(--line);padding-top:12px">
          <div style="flex:1">${habitLine(h)}</div>
          <button class="dot ${st} today" data-tog="${h.id}" data-d="${t}" aria-label="Today: ${st || "not done"}"><i></i>${st === "rest" ? "Rest" : st ? "Done" : "Tap"}</button></div>`; }).join("")}
    </div>
    <div style="padding:4px 4px 0;border-left:3px solid var(--sun);padding-left:14px">
      <div class="label sun">Today's quote</div>
      <p style="margin:6px 0 4px;font-family:'Fraunces',Georgia,serif;font-size:19px;line-height:1.35">${esc(q[0])}</p>
      <div class="sub">${esc(q[1])}</div>
    </div>
  </div>`;
}

const WOOP_FIELDS = [
  ["W", "wish", "Wish", "Something you want that's challenging but possible in the next few weeks.", "Train three times a week"],
  ["O", "outcome", "Outcome", "The best thing about getting it. How would it feel?", "Strong, clear-headed and proud of keeping my word"],
  ["O", "obstacle", "Obstacle", "What inside you is most likely to stop you? A feeling, habit or excuse.", "Feeling flat after work and telling myself I'll go tomorrow"],
  ["P", "plan", "Plan", "If that obstacle shows up, what will you do?", "If I feel flat after work, then I'll put my gym clothes on straight away"]
];

function vWoop() {
  if (sub.complete) {
    return `<div class="stack" style="text-align:center;align-items:center;padding-top:30px">
      <div class="sunmark"></div><div class="label sun">Session complete</div>
      <h1>Your plan for today</h1><p style="margin:0;font-size:19px">${esc(S.woop.plan)}</p>
      <div class="field" style="width:100%;text-align:left;margin-top:8px"><label for="tdIn">One thing I'll do today <span class="mute" style="font-weight:400">(optional)</span></label>
        <input type="text" id="tdIn" value="${esc(todayLine() || "")}" placeholder="Gym straight after work"></div>
      <button class="btn" id="tdSave" style="margin-top:4px">Done</button></div>`;
  }
  if (!S.woop || sub.editWoop) {
    const w = S.woop || {};
    return `<div class="stack">
      ${S.woop ? `<button class="link" id="wCancel" style="align-self:flex-start">Cancel</button>` : ""}
      <div class="label sun">Your WOOP</div>
      <h1>Wish, Outcome, Obstacle, Plan</h1>
      <p class="mute" style="margin:0">A few words each. Keep the same wish until it's done or stops mattering. Each morning, the session helps you picture it with your eyes closed.</p>
      ${WOOP_FIELDS.map(([L, k, name, hint, ph], i) => `<div class="woopl"><div class="L ${i === 2 ? "ind" : ""}">${L}</div>
        <div class="field" style="flex:1"><label for="w_${k}">${name}</label><div class="sub" style="margin-top:-4px">${hint}</div>
        <textarea id="w_${k}" rows="2" placeholder="${esc(ph)}">${esc(w[k] || "")}</textarea></div></div>`).join("")}
      <button class="btn sun" id="wSave">Save</button>
    </div>`;
  }
  const w = S.woop, P = S.prefs, nv = narrator() && NARR.voices.find(v => v.id === narrator());
  if (sub.settings) return `<div class="stack">
    <button class="link" id="setDone" style="align-self:flex-start">‹ Back</button>
    <h1>Session settings</h1>
    <div class="field"><label>How to guide you</label><div class="chips">
      <button class="chip" data-pref="mode:voice" aria-pressed="${P.mode === "voice"}">Guided voice</button>
      <button class="chip" data-pref="mode:silent" aria-pressed="${P.mode === "silent"}">Silent timer</button></div></div>
    <div class="field"><label>Length</label><div class="chips">
      <button class="chip" data-pref="len:5" aria-pressed="${P.len === 5}">5 min</button>
      <button class="chip" data-pref="len:10" aria-pressed="${P.len === 10}">10 min</button></div></div>
    ${P.mode === "voice" ? `<div class="field"><label>Narrator</label><div class="chips">
      ${(NARR ? NARR.voices : []).map(v => `<button class="chip" data-pref="narrator:${v.id}" aria-pressed="${narrator() === v.id}">${esc(v.label)}</button>`).join("")}
      <button class="chip" data-pref="narrator:device" aria-pressed="${!narrator()}">iPhone voice</button>
      ${narrator() ? `<button class="chip" id="voiceTest">Test</button>` : ""}</div>
      <div class="sub">${NARR ? "Free natural voices. Your own four lines use your recordings below, or the iPhone voice if you skip them." : "Natural voices are still being prepared. Using the iPhone voice for now."}</div></div>` : ""}
    ${P.mode === "voice" && !narrator() && window.speechSynthesis ? (() => { const en = speechSynthesis.getVoices().filter(v => /^en/i.test(v.lang));
      return en.length ? `<div class="field"><label for="voiceSel">Voice</label><div style="display:flex;gap:8px">
        <select id="voiceSel" style="flex:1;height:44px;border-radius:12px;border:1.5px solid var(--line);background:#fff;padding:0 10px;font-size:16px">${en.map(v => `<option ${voice && v.name === voice.name ? "selected" : ""}>${esc(v.name)}</option>`).join("")}</select>
        <button class="chip" id="voiceTest">Test</button></div><div class="sub">Premium and Enhanced voices sound best. Download them in Settings, Accessibility, Spoken Content, Voices.</div></div>` : ""; })() : ""}
    <div class="field"><label>Your own voice <span class="mute" style="font-weight:400">(optional)</span></label>
      <div class="sub" style="margin-top:-4px">Read each line aloud once and the session plays it back in your voice.</div></div>
    <div class="card stack" style="gap:12px">
      ${WOOP_FIELDS.map(([L, k, name], i) => `<div class="woopl"><div class="L ${i === 2 ? "ind" : ""}" style="width:32px;height:32px;font-size:16px">${L}</div><div style="flex:1"><div class="sub">${name}</div><div>${esc(w[k])}</div>
        <div style="display:flex;gap:8px;margin-top:6px">
          <button class="chip ${sub.recording === k ? "rec" : ""}" data-rec="${k}" ${sub.recording && sub.recording !== k ? "disabled" : ""}>${sub.recording === k ? "■ Stop" : RECS[k] ? "Re-record" : "● Record your voice"}</button>
          ${RECS[k] && sub.recording !== k ? `<button class="chip" data-playrec="${k}">▶ Play</button>` : ""}</div></div></div>`).join("")}
    </div>
  </div>`;
  return `<div class="stack">
    <div class="label ind">Morning session</div>
    <h1>Your WOOP</h1>
    <div class="card stack" style="gap:12px">
      ${WOOP_FIELDS.map(([L, k, name], i) => `<div class="woopl"><div class="L ${i === 2 ? "ind" : ""}" style="width:32px;height:32px;font-size:16px">${L}</div><div style="flex:1"><div class="sub">${name}</div><div>${esc(w[k])}</div></div></div>`).join("")}
      <div style="display:flex;justify-content:space-between;align-items:center"><span class="sub">${woopStale() ? "Still the right wish?" : "Set " + niceDate(w.setOn)}</span><button class="link sun" id="wEdit">Edit</button></div>
    </div>
    <button class="btn ind" id="medStart">${IC.play}&nbsp; Begin session</button>
    <button class="link" id="setOpen" style="align-self:center;color:var(--mute)">${P.len} min · ${P.mode === "voice" ? (nv ? esc(nv.label) : "iPhone voice") : "Silent timer"} · Settings ›</button>
    <a href="https://claude.ai/artifact/F1cpNLnJeaDABzRyWmoHH3" class="sub" style="text-align:center;color:var(--mute)">How WOOP works: the research ›</a>
  </div>`;
}

function vMed() {
  const R = MEDRUN;
  const frac = R ? R.elapsed / (R.total * 1000) : 0, c = 2 * Math.PI * 140;
  return `<div class="med ${R && R.paused ? "paused" : ""}">
    <div class="top"><button class="link" id="medStop">End</button><span class="sub" id="medLeft" style="color:rgba(255,255,255,.7)">${R ? Math.ceil((R.total * 1000 - R.elapsed) / 60000) + " min left" : ""}</span></div>
    <div class="breath"><div class="glow"></div>
      <svg viewBox="0 0 300 300"><circle cx="150" cy="150" r="140" fill="none" stroke="rgba(255,255,255,.15)" stroke-width="3"/>
      <circle id="medRing" cx="150" cy="150" r="140" fill="none" stroke="#FFB089" stroke-width="3" stroke-linecap="round" stroke-dasharray="${c.toFixed(1)}" stroke-dashoffset="${(c * (1 - frac)).toFixed(1)}"/></svg>
      <div class="ph"><b id="medPhase">${R ? esc(R.phaseName) : ""}</b><span id="medBreath" style="opacity:.75;font-size:15px">breathe in</span></div></div>
    <p class="medtext" id="medText">${R ? esc(R.line) : ""}</p>
    <button class="btn light" id="medPause" style="max-width:220px">${R && R.paused ? "Resume" : "Pause"}</button>
  </div>`;
}

function vHabits() {
  const wk = weekDates(), t = today();
  const form = sub.edit !== undefined ? (() => {
    const h = S.habits.find(x => x.id === sub.edit) || {cue: "", action: ""};
    return `<div class="card stack" style="gap:14px">
      <div class="label sun">${sub.edit ? "Edit plan" : "New if-then plan"}</div>
      <div class="field"><label for="hCue">If…</label><input type="text" id="hCue" value="${esc(h.cue)}" placeholder="it's 7:00 and my coffee is poured"></div>
      <div class="field"><label for="hAct">Then I will…</label><input type="text" id="hAct" value="${esc(h.action)}" placeholder="do my morning session"></div>
      <div style="display:flex;gap:10px">${sub.edit ? `<button class="btn ghost" id="hDel" style="flex:1">Delete</button>` : `<button class="btn ghost" id="hCancel" style="flex:1">Cancel</button>`}<button class="btn sun" id="hSave" style="flex:2">Save</button></div>
    </div>`;
  })() : "";
  const votes = votesThisMonth();
  return `<div class="stack">
    <h1>Habits</h1>
    <div class="card stack" style="gap:10px;background:var(--ind);color:#fff">
      <div class="label" style="color:rgba(255,255,255,.75)">Who I'm becoming</div>
      ${sub.editId || !S.identity
        ? `<div class="field"><label for="idIn" style="color:#fff">I'm becoming someone who…</label><textarea id="idIn" rows="2" placeholder="trains three times a week and keeps their word">${esc(S.identity)}</textarea></div>
           <button class="btn sun" id="idSave">Save</button>`
        : `<h2 style="margin:0">Someone who ${esc(S.identity)}</h2>
           <div style="display:flex;justify-content:space-between;align-items:center"><span style="opacity:.8;font-size:15px">${votes} vote${votes === 1 ? "" : "s"} for this person this month</span><button class="link" id="idEdit" style="color:#FFB089;padding:0">Edit</button></div>`}
    </div>
    <p class="mute" style="margin:0">Each tick is a vote for who you're becoming. Tap again for a rest day. A missed day doesn't reset anything.</p>
    ${S.habits.map(h => `<div class="card stack" style="gap:12px">
      <div style="display:flex;justify-content:space-between;gap:10px"><div>${habitLine(h)}</div><button class="link sun" data-edit="${h.id}" style="padding:0;align-self:flex-start">Edit</button></div>
      <div class="dots">${wk.map((d, i) => { const s = h.log[d] || "", fut = d > t;
        return `<button class="dot ${s} ${d === t ? "today" : ""}" ${fut ? "disabled" : ""} data-tog="${h.id}" data-d="${d}" aria-label="${DAYS[i]}: ${s || "not done"}"><i></i>${DAYS[i][0]}</button>`; }).join("")}</div>
      ${(n => `<div class="sub">${n} day${n === 1 ? "" : "s"} done so far</div>`)(Object.values(h.log).filter(v => v === "done").length)}
    </div>`).join("")}
    ${!S.habits.length && sub.edit === undefined ? `<div class="card"><p class="mute" style="margin:0">No habits yet. Link a new action to something you already do every day.</p></div>` : ""}
    ${form}
    ${sub.edit === undefined ? `<button class="btn ghost" id="hNew">+ New if-then plan</button>` : ""}
  </div>`;
}

const TABS = [["today", "Today"], ["woop", "Session"], ["habits", "Habits"]];
function render() {
  const root = document.getElementById("root");
  if (view === "launch") { root.innerHTML = vLaunch(); return; }
  if (view === "med") { root.innerHTML = vMed(); return; }
  if (!["today", "woop", "habits"].includes(view)) view = "today";
  const body = {today: vToday, woop: vWoop, habits: vHabits}[view]();
  root.innerHTML = `<div class="app"><main class="screen">${body}</main></div>
    <nav aria-label="Main"><div class="in">${TABS.map(([k, l]) => `<button data-go="${k}" ${k === view ? 'aria-current="page"' : ""}>${IC[k]}${l}</button>`).join("")}</div></nav>`;
}
function go(v, extra) { view = v; sub = extra || {}; render(); window.scrollTo(0, 0); }

/* ---------- voice recordings (IndexedDB) ---------- */
const RECS = {};
function idb() { return new Promise((res, rej) => { const r = indexedDB.open("memento", 1); r.onupgradeneeded = () => r.result.createObjectStore("recs"); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
async function idbDo(mode, fn) { const d = await idb(); return new Promise((res, rej) => { const tx = d.transaction("recs", mode), st = tx.objectStore("recs"), q = fn(st); tx.oncomplete = () => res(q && q.result); tx.onerror = () => rej(tx.error); }); }
async function loadRecs() { try { for (const k of ["wish", "outcome", "obstacle", "plan"]) { const b = await idbDo("readonly", st => st.get(k)); if (b) RECS[k] = URL.createObjectURL(b); } } catch (e) {} }
let recorder = null, recChunks = [];
async function toggleRecord(k) {
  if (recorder && recorder.state === "recording") { recorder.stop(); return; }
  let stream;
  try { stream = await navigator.mediaDevices.getUserMedia({audio: true}); } catch (e) { toast("Microphone not allowed"); return; }
  const type = ["audio/mp4", "audio/webm", "audio/ogg"].find(t => window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(t));
  recorder = new MediaRecorder(stream, type ? {mimeType: type} : undefined); recChunks = [];
  recorder.ondataavailable = e => e.data.size && recChunks.push(e.data);
  recorder.onstop = async () => {
    stream.getTracks().forEach(t => t.stop());
    const blob = new Blob(recChunks, {type: recorder.mimeType || type || "audio/mp4"}); recorder = null; sub.recording = null;
    if (blob.size < 2000) { toast("Too short, try again"); render(); return; }
    try { await idbDo("readwrite", st => st.put(blob, k)); } catch (e) {}
    if (RECS[k]) URL.revokeObjectURL(RECS[k]); RECS[k] = URL.createObjectURL(blob); render(); toast("Recording saved");
  };
  recorder.start(); sub.recording = k; render();
}
/* One shared audio element: iOS only lets an element play after a tap, so it is unlocked once at session start. */
const player = new Audio(); player.preload = "auto";
let SEQ = 0;
function playSrc(src, done) {
  let fired = false; const fin = () => { if (!fired) { fired = true; done && done(); } };
  try { player.onended = fin; player.onerror = fin; player.src = src; const p = player.play(); if (p) p.catch(fin); } catch (e) { fin(); }
}
function stopVoice() { SEQ++; if (window.speechSynthesis) speechSynthesis.cancel(); try { player.pause(); } catch (e) {} }
function playRec(k) { stopVoice(); playSrc(RECS[k]); }

/* Natural narration: lines voiced once with Kokoro (open source) and stored under audio/<voice>/ */
let NARR = null;
fetch("audio/index.json").then(r => r.ok ? r.json() : null).then(j => { NARR = j; if (j && view === "woop") render(); }).catch(() => {});
function narrator() { const v = S.prefs.narrator || "af_heart"; return NARR && NARR.voices.some(x => x.id === v) ? v : null; }
function clipUrl(t) { const v = narrator(), id = v && t && NARR.lines[t]; return id ? `audio/${v}/${id}.mp3` : null; }
const CLIPS = {};
function getClip(url) {
  return CLIPS[url] || (CLIPS[url] = fetch(url).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => URL.createObjectURL(b)).catch(() => { delete CLIPS[url]; return null; }));
}
function lineParts(e) { return e.key ? [e.pre && {t: e.pre}, {u: e.key}, e.post && {t: e.post}].filter(Boolean) : [{t: e.line}]; }

/* ---------- meditation engine ---------- */
let MEDRUN = null, audio = null, wake = null;
function chime() {
  try {
    audio = audio || new (window.AudioContext || window.webkitAudioContext)();
    const t = audio.currentTime;
    [528, 792].forEach((f, i) => {
      const o = audio.createOscillator(), g = audio.createGain();
      o.type = "sine"; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(i ? 0.05 : 0.12, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 3);
      o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 3.1);
    });
  } catch (e) {}
}
let voice = null;
function pickVoice() {
  const vs = (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  const en = vs.filter(v => /^en/i.test(v.lang));
  const pref = ["Serena", "Daniel", "Karen", "Moira", "Samantha", "Arthur", "Martha", "Google UK English Female"];
  voice = (S.prefs.voice && en.find(v => v.name === S.prefs.voice)) || en.find(v => /premium/i.test(v.name)) || en.find(v => /enhanced/i.test(v.name)) || pref.map(n => en.find(v => v.name.includes(n))).find(Boolean) || en[0] || null;
}
if (window.speechSynthesis) { pickVoice(); speechSynthesis.onvoiceschanged = () => { pickVoice(); if (view === "woop") render(); }; }
function say(text, after) {
  if (!window.speechSynthesis || S.prefs.mode !== "voice") return;
  if (!text) { after && after(); return; }
  const u = new SpeechSynthesisUtterance(text); if (voice) u.voice = voice; u.rate = 0.86; u.pitch = 1;
  if (after) u.onend = after;
  speechSynthesis.speak(u);
}
function speakLine(e) {
  if (S.prefs.mode !== "voice") return;
  stopVoice(); const my = SEQ, parts = lineParts(e);
  const next = i => {
    if (my !== SEQ || i >= parts.length) return;
    const p = parts[i], go = () => setTimeout(() => next(i + 1), 350);
    if (p.u) { if (RECS[p.u]) playSrc(RECS[p.u], go); else say(S.woop[p.u], go); return; }
    const url = clipUrl(p.t);
    if (url) getClip(url).then(src => { if (my === SEQ) src ? playSrc(src, go) : say(p.t, go); });
    else say(p.t, go);
  };
  next(0);
}

function buildScript() {
  const r = rng(today() + S.prefs.len), st = weekStyle(), k = S.prefs.len === 10 ? 2 : 1, w = S.woop;
  const fill = s => {
    const m = s.match(/\{(wish|outcome|obstacle|plan)\}/), k2 = m && m[1];
    const line = s.replace("{wish}", w.wish).replace("{outcome}", w.outcome).replace("{obstacle}", w.obstacle).replace("{plan}", w.plan);
    if (!k2) return line;
    const clean = t => t.trim().replace(/^\.\s*/, "").trim();
    return {line, key: k2, pre: clean(s.slice(0, m.index)), post: clean(s.slice(m.index + m[0].length))};
  };
  const phases = [
    {name: "Settle", dur: 60 * k, lines: shuffle(MED.settle[st], r).slice(0, 2 + k)},
    {name: "Wish", dur: 40 * k, lines: [fill(pick(MED.wish, r))].concat(k > 1 ? [MED.extra[0]] : [])},
    {name: "Outcome", dur: 80 * k, lines: [fill(pick(MED.outcome, r))].concat(shuffle(MED.outcomeVivid, r).slice(0, 2 + k))},
    {name: "Obstacle", dur: 60 * k, lines: [fill(pick(MED.obstacle, r))].concat(shuffle(MED.obstacleVivid, r).slice(0, 1 + k))},
    {name: "Plan", dur: 50 * k, lines: [fill(pick(MED.plan, r))].concat(shuffle(MED.planVivid, r).slice(0, 1 + k))},
    {name: "Return", dur: 10 * k, lines: MED.close}
  ];
  const events = []; let t = 0;
  phases.forEach(p => {
    const gap = (p.dur - 4) / p.lines.length;
    p.lines.forEach((l, i) => events.push(Object.assign({t: (t + 1 + i * gap) * 1000, phase: p.name, first: i === 0}, typeof l === "string" ? {line: l} : l)));
    t += p.dur;
  });
  return {events, total: t};
}
function startMed() {
  const sc = buildScript();
  MEDRUN = {events: sc.events, total: sc.total, idx: 0, elapsed: 0, last: performance.now(), paused: false, phaseName: "Settle", line: "Get comfortable. The session will begin in a moment."};
  stopVoice();
  if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(" "); speechSynthesis.speak(u); }
  playSrc("audio/silence.mp3");
  if (S.prefs.mode === "voice") sc.events.forEach(e => lineParts(e).forEach(p => { const u = p.t && clipUrl(p.t); if (u) getClip(u); }));
  chime();
  try { navigator.wakeLock && navigator.wakeLock.request("screen").then(l => wake = l).catch(() => {}); } catch (e) {}
  view = "med"; render();
  clearInterval(MEDRUN.tick); MEDRUN.tick = setInterval(tickMed, 250);
}
function tickMed() {
  const R = MEDRUN; if (!R) return;
  const now = performance.now();
  if (!R.paused) R.elapsed += now - R.last;
  R.last = now;
  while (R.idx < R.events.length && R.events[R.idx].t <= R.elapsed) {
    const e = R.events[R.idx++];
    if (e.first && e.phase !== R.phaseName) chime();
    R.phaseName = e.phase; R.line = S.prefs.mode === "voice" ? e.line : silentLine(e.phase);
    speakLine(e);
    const ph = document.getElementById("medPhase"), tx = document.getElementById("medText");
    if (ph) ph.textContent = R.phaseName;
    if (tx) { tx.style.opacity = 0; setTimeout(() => { tx.textContent = R.line; tx.style.opacity = 0.9; }, 300); }
  }
  const ring = document.getElementById("medRing");
  if (ring) { const c = 2 * Math.PI * 140; ring.setAttribute("stroke-dashoffset", (c * (1 - Math.min(1, R.elapsed / (R.total * 1000)))).toFixed(1)); }
  const lf = document.getElementById("medLeft");
  if (lf) lf.textContent = Math.max(1, Math.ceil((R.total * 1000 - R.elapsed) / 60000)) + " min left";
  const br = document.getElementById("medBreath");
  if (br) br.textContent = R.paused ? "paused" : (R.elapsed % 8000) < 4000 ? "breathe in" : "breathe out";
  if (R.elapsed >= R.total * 1000) finishMed(true);
}
function silentLine(phase) {
  const w = S.woop;
  return {Settle: "Breathe slowly and settle in.", Wish: w.wish, Outcome: w.outcome, Obstacle: w.obstacle, Plan: w.plan, Return: "Take a deep breath and open your eyes."}[phase] || "";
}
function finishMed(done) {
  if (!MEDRUN) return;
  clearInterval(MEDRUN.tick); MEDRUN = null;
  stopVoice();
  try { wake && wake.release(); } catch (e) {}
  if (done) {
    chime();
    if (!S.sessions.includes(today())) { S.sessions.push(today()); S.evidence.push({date: today(), text: "Morning WOOP session"}); }
    save(); go("woop", {complete: true});
  } else go("woop");
}

/* ---------- actions ---------- */
document.addEventListener("change", e => { if (e.target.id === "voiceSel") { S.prefs.voice = e.target.value; save(); pickVoice(); } });
document.addEventListener("input", e => { if (e.target.id === "jIn") sub.jdraft = e.target.value; });
document.addEventListener("click", e => {
  const b = e.target.closest("button,[data-go]"); if (!b) return;
  const val = id => (document.getElementById(id)?.value || "").trim();
  if (b.dataset.go) { go(b.dataset.go); return; }
  switch (b.id) {
    case "introOk": S.seenWoopIntro = true; save(); render(); return;
    case "setOpen": sub = {settings: true}; render(); window.scrollTo(0, 0); return;
    case "setDone": sub = {}; render(); return;
    case "wEdit": sub = {editWoop: true}; render(); return;
    case "wCancel": sub = {}; render(); return;
    case "wSave": {
      const w = {}; for (const [, k] of WOOP_FIELDS) { w[k] = val("w_" + k); if (!w[k]) { toast("Fill in all four"); return; } }
      if (S.woop) for (const [, k] of WOOP_FIELDS) if (S.woop[k] !== w[k] && RECS[k]) { URL.revokeObjectURL(RECS[k]); delete RECS[k]; idbDo("readwrite", st => st.delete(k)).catch(() => {}); }
      w.setOn = today(); S.woop = w; S.woops.push(Object.assign({date: today()}, w)); save(); sub = {}; render(); toast("Saved"); return;
    }
    case "medStart": startMed(); return;
    case "voiceTest": { stopVoice(); const url = clipUrl("Close your eyes, and breathe in slowly.");
      if (url) { getClip(url).then(src => src && playSrc(src)); return; }
      const n = document.getElementById("voiceSel").value; S.prefs.voice = n; save(); pickVoice(); speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance("Close your eyes, and breathe in slowly."); if (voice) u.voice = voice; u.rate = 0.86; speechSynthesis.speak(u); return; }
    case "medPause": {
      const R = MEDRUN; if (!R) return; R.paused = !R.paused; R.last = performance.now();
      stopVoice();
      b.textContent = R.paused ? "Resume" : "Pause"; document.querySelector(".med").classList.toggle("paused", R.paused); return;
    }
    case "medStop": finishMed(false); return;
    case "hNew": sub = {edit: ""}; render(); document.getElementById("hCue").focus(); return;
    case "hCancel": sub = {}; render(); return;
    case "hDel": S.habits = S.habits.filter(h => h.id !== sub.edit); save(); sub = {}; render(); toast("Habit removed"); return;
    case "hSave": {
      const cue = val("hCue").replace(/^if\s+/i, ""), action = val("hAct").replace(/^then\s+(i\s+will\s+)?/i, "");
      if (!cue || !action) { toast("Fill in both parts"); return; }
      const h = S.habits.find(x => x.id === sub.edit);
      if (h) { h.cue = cue; h.action = action; } else { S.habits.push({id: uid(), cue, action, log: {}}); if (!S.start) S.start = today(); }
      save(); sub = {}; render(); toast("Saved"); return;
    }
    case "idSave": { const t = val("idIn").replace(/^(i'm becoming )?someone who\s*/i, ""); if (!t) return; S.identity = t; save(); sub = {}; render(); return; }
    case "idEdit": sub = {editId: true}; render(); return;
    case "tdSave": { const t = val("tdIn");
      S.journal = S.journal.filter(j => !(j.kind === "today" && j.date === today()));
      if (t) S.journal.push({date: today(), kind: "today", text: t});
      save(); go("today"); return; }
  }
  if (b.dataset.rec) { toggleRecord(b.dataset.rec); return; }
  if (b.dataset.playrec) { playRec(b.dataset.playrec); return; }
  if (b.dataset.pref) { const [k, v] = b.dataset.pref.split(":"); S.prefs[k] = k === "len" ? +v : v; save(); render(); return; }
  if (b.dataset.edit) { sub = {edit: b.dataset.edit}; render(); return; }
  if (b.dataset.tog) {
    const h = S.habits.find(x => x.id === b.dataset.tog), d = b.dataset.d, cur = h.log[d];
    const next = !cur ? "done" : cur === "done" ? "rest" : "";
    if (next) h.log[d] = next; else delete h.log[d];
    if (next === "done") S.evidence.push({date: d, text: "Kept: " + h.action});
    if (cur === "done") { const i = S.evidence.map(x => x.text + x.date).lastIndexOf("Kept: " + h.action + d); if (i >= 0) S.evidence.splice(i, 1); }
    save(); render(); return;
  }
});
document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible" && MEDRUN && wake === null) { try { navigator.wakeLock && navigator.wakeLock.request("screen").then(l => wake = l).catch(() => {}); } catch (e) {} } });

/* ---------- boot ---------- */
load(); quote = dailyQuote(); if (S.lastQuote === today()) view = "today"; else { S.lastQuote = today(); save(); }
if (window.speechSynthesis) pickVoice(); render(); loadRecs().then(() => { if (view === "woop") render(); });
if ("serviceWorker" in navigator) window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch(() => {}));
try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) {}
}
