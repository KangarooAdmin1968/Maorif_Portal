/* РЕПЕТИТОР — SPA (статикӣ, бе сервер)
 * Маълумот: data/catalog.json -> <subject>/manifest.json -> vNN.json
 * Пешрафт ва литсензия: localStorage (сервер лозим нест)
 * Қулфи вариантҳо: v1..v3 ройгон (кушоиши пайдарпа), v4+ бо рамзи фаъолсозӣ.
 * Рамз = sha256(subject:deviceId:SECRET)[0:12] — ҳамон фикраи key_gen.
 * ҲИЁҲ: ин санҷиш тарафи клиент аст (барои фазаи 1). Дар фазаи пардохтии
 * автоматикӣ (webhook-и банк) токен аз сервер имзо мегирад.
 */
"use strict";

const DATA = "data/";
const SECRET = "REPETITOR_2026_SECRET"; // пеш аз продакшн иваз шавад
const PAY = {
  card: "0000 0000 0000 0000",        // рақами корт барои интизорӣ
  price: "15 сомонӣ",
  phone: "+992 00 000 00 00",         // тел./WhatsApp админ
};

const $app = document.getElementById("app");
const $back = document.getElementById("btnBack");

/* иконка + ранг барои ҳар фан */
const SUBJ_META = {
  "zaboni-tojiki":  ["📖", "#6366f1"], "zaboni-modari": ["📖", "#6366f1"],
  "matematika":     ["📐", "#0ea5e9"], "khimiya":       ["⚗️", "#10b981"],
  "fizika":         ["⚡", "#f59e0b"], "geografiya":    ["🌍", "#22c55e"],
  "tarikh":         ["🏛️", "#b45309"], "adabiyot":      ["✒️", "#8b5cf6"],
  "zaboni-rus":     ["🇷🇺", "#3b82f6"], "hukuk":        ["⚖️", "#64748b"],
  "biologiya":      ["🌿", "#84cc16"], "zaboni-anglisi":["🇬🇧", "#ec4899"],
};
const smeta = (id) => SUBJ_META[id] || ["📚", "#4f46e5"];

const S = {
  catalog: null, subject: null, manifest: null,
  view: "subjects", test: null,
};

/* ---------- ёдар ------------- */
const store = {
  key: (k) => "rep1:" + k,
  get(k, d) { try { return JSON.parse(localStorage.getItem(this.key(k))) ?? d; } catch { return d; } },
  set(k, v) { localStorage.setItem(this.key(k), JSON.stringify(v)); },
};
function deviceId() {
  let id = store.get("device");
  if (!id) {
    id = Array.from(crypto.getRandomValues(new Uint8Array(6)))
      .map(b => b.toString(16).padStart(2, "0")).join("").toUpperCase();
    store.set("device", id);
  }
  return id;
}
function progress(subj) { return store.get("p:" + subj, { done: {}, license: null }); }
function saveProgress(subj, p) { store.set("p:" + subj, p); }

async function shaKey(subj, dev) {
  const buf = await crypto.subtle.digest("SHA-256",
    new TextEncoder().encode(`${subj}:${dev}:${SECRET}`));
  return Array.from(new Uint8Array(buf))
    .map(b => b.toString(16).padStart(2, "0")).join("").slice(0, 12).toUpperCase();
}

const el = (tag, cls, html) => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (html != null) e.innerHTML = html;
  return e;
};
const esc = (s) => String(s).replace(/[&<>"']/g,
  c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const shuffle = (a) => a.map(v => [Math.random(), v]).sort((x, y) => x[0] - y[0]).map(p => p[1]);

/* Шарҳро зебо мекунад: касрҳо сур/махр, ^дараҷа боло, _индекс поён */
const FRACS = { "¼": "1/4", "½": "1/2", "¾": "3/4", "⅓": "1/3", "⅔": "2/3",
  "⅛": "1/8", "⅜": "3/8", "⅝": "5/8", "⅞": "7/8", "⅕": "1/5", "⅖": "2/5",
  "⅗": "3/5", "⅘": "4/5", "⅙": "1/6", "⅚": "5/6", "⅐": "1/7", "⅑": "1/9", "⅒": "1/10" };
function fmtExpl(t) {
  let s = esc(t);
  s = s.replace(/[¼½¾⅐⅑⅒⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞]/g, ch => {
    const [a, b] = FRACS[ch].split("/");
    return `<sup>${a}</sup>⁄<sub>${b}</sub>`;
  });
  s = s.replace(/(\d+(?:[.,]\d+)?)\s*\/\s*(\d+(?:[.,]\d+)?)/g,
    "<sup>$1</sup>⁄<sub>$2</sub>");
  s = s.replace(/\^\s*([0-9A-Za-zА-Яа-яЁёЎўҚқҒғҲҳІіӢӣӮӯπ()+\-−]+)/g, "<sup>$1</sup>");
  s = s.replace(/_\s*([0-9A-Za-zА-Яа-яЁёЎўҚқҒғҲҳІіӢӣӮӯ()+\-−]+)/g, "<sub>$1</sub>");
  return s;
}
async function fetchJson(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(url);
  return r.json();
}

/* ---------- экранҳо ------------- */
function setBack(fn) {
  $back.classList.toggle("hidden", !fn);
  $back.onclick = fn || null;
}
function render() {
  $app.innerHTML = "";
  ({ subjects: vSubjects, variants: vVariants, test: vTest,
     result: vResult, paywall: vPaywall })[S.view]($app);
}

async function vSubjects(root) {
  setBack(null);
  if (!S.catalog) {
    try { S.catalog = await fetchJson(DATA + "catalog.json"); }
    catch { root.append(el("div", "loading", "catalog.json ёфт нашуд.")); return; }
  }
  root.append(el("h2", "section-title", "Фанро интихоб кунед:"));
  const grid = el("div", "cards");
  for (const s of S.catalog.subjects) {
    const [ic, hue] = smeta(s.id);
    const c = el("div", "card",
      `<span class="card-ic" style="--h:${hue}">${ic}</span>` +
      (s.year ? `<span class="year">Довталаб ${s.year}</span>` : "") +
      `<h3>${esc(s.title)}</h3><p>${s.total || ""} савол</p>` +
      `<span class="badge">Оғоз &rarr;</span>`);
    c.onclick = () => openSubject(s);
    grid.append(c);
  }
  root.append(grid);
}

async function openSubject(s) {
  S.subject = s;
  try { S.manifest = await fetchJson(DATA + s.dir + "manifest.json"); }
  catch { alert("manifest.json ёфт нашуд"); return; }
  S.view = "variants";
  render();
}

function vVariants(root) {
  setBack(() => { S.view = "subjects"; render(); });
  const m = S.manifest, p = progress(S.subject.id);
  root.append(el("h2", "section-title", esc(m.title)));
  const grid = el("div", "vgrid");
  m.variants.forEach((v, i) => {
    const num = i + 1;
    const donePct = p.done[num];
    const unlocked = num === 1 || p.done[num - 1] != null;
    const licensed = !!p.license;
    const card = el("div", "vcard" + (unlocked && (v.free || licensed) ? "" : " locked"));
    let inner = `<div class="vnum">${num}</div>` +
      `<div class="vmeta">${v.count} савол</div>`;
    if (donePct != null) inner += `<div class="vpct">${donePct}% &check;</div>`;
    else if (!unlocked) inner += `<div class="vlock">&#128274;</div>`;
    else if (!v.free && !licensed) inner += `<div class="vlock">&#128274;</div>`;
    inner += v.free ? `<span class="pill free">Ройгон</span>` : `<span class="pill pay">Пулӣ</span>`;
    card.innerHTML = inner;
    card.onclick = () => {
      if (!unlocked) return flash(card, "Аввал варианти қаблиро анҷом диҳед!");
      if (!v.free && !licensed) { S.view = "paywall"; S.payTarget = num; render(); return; }
      startTest(num);
    };
    grid.append(card);
  });
  root.append(grid);
  root.append(el("div", "note",
    `Ҳар вариант пас аз анҷоми қаблӣ кушода мешавад. ` +
    `${m.variants.filter(v => v.free).length}-таи аввал ройгон.`));
}
function flash(node, msg) {
  const n = el("div", "err", msg);
  node.append(n); setTimeout(() => n.remove(), 1600);
}

/* ---------- тест ------------- */
async function startTest(vnum) {
  const file = S.manifest.variants[vnum - 1].file;
  let data;
  try { data = await fetchJson(DATA + S.subject.dir + file); }
  catch { alert("Файли вариант ёфт нашуд"); return; }
  S.test = {
    vnum, queue: shuffle(data.questions.slice()),
    mistakes: [], mistakePhase: false,
    asked: 0, correct: 0, total: data.questions.length,
  };
  S.view = "test";
  render();
}

function vTest(root) {
  const t = S.test;
  setBack(() => { if (confirm("Тестро қатъ мекунед? Пешрафт ҳифз намешавад.")) { S.view = "variants"; render(); } });
  if (!t.queue.length) {
    if (t.mistakes.length) {
      t.queue = shuffle(t.mistakes.splice(0));
      t.mistakePhase = true;
      setTimeout(() => alert("Акнун ислоҳи хатоҳо! (Балл дода намешавад)"), 50);
    } else return finishTest();
  }
  const q = t.queue[0];
  const head = el("div", "qhead");
  head.append(el("span", "", t.mistakePhase
    ? "Ислоҳи хато" : `Савол ${Math.min(t.asked + 1, t.total)}/${t.total}`));
  head.append(el("span", "", `Дуруст: ${t.correct}`));
  root.append(head);
  const bar = el("div", "progress"); const fill = el("i");
  fill.style.width = `${(t.asked / t.total) * 100}%`; bar.append(fill); root.append(bar);
  root.append(el("div", "qtext" + (q.img ? " imgq" : ""), q.img
    ? `<img src="${DATA}${S.subject.dir}${esc(q.img)}" alt="">`
    : esc(q.q)));
  const fb = el("div", "feedback"); const ans = el("div");

  /* --- Кӯмак/Шарҳ: шарҳи репетиторӣ (тоҷикӣ) --- */
  let helped = false;
  const expl = el("div", "expl hidden",
    `<b>📖 Шарҳ:</b><div class="expl-t">${fmtExpl(q.explain || "")}</div>`);
  const showExpl = () => { expl.classList.remove("hidden"); };
  const hrow = el("div", "helprow");
  if (q.explain) {
    const hb = el("button", "helpbtn", "💡 Кӯмак / Шарҳ");
    hb.type = "button";
    hb.onclick = () => {
      if (helped) return;
      helped = true; showExpl();
      hb.classList.add("used"); hb.textContent = "Шарҳ кушода шуд ↓";
      if (!t.mistakePhase) { t.asked++; t.mistakes.push(q); }
    };
    hrow.append(hb);
  }
  {
    const rb = el("button", "repbtn", "🚩");
    rb.type = "button"; rb.title = "Дар ин савол хато ҳаст — гузориш фиристед";
    rb.onclick = () => {
      const curVar = S.manifest.variants && S.manifest.variants[t.vnum - 1];
      const msg = `Хато дар Репетитор: ${S.subject.title}, ` +
        `${(curVar && curVar.title) || S.manifest.title || ""}, савол №${t.asked + 1}` +
        (q.ntc_num ? ` (саволи ${q.ntc_num})` : "");
      window.open(`https://wa.me/${PAY.phone.replace(/\D/g, "")}?text=` +
        encodeURIComponent(msg), "_blank");
    };
    hrow.append(rb);
  }
  root.append(hrow);
  root.append(expl);

  const doneQ = (ok, advance) => {
    if (!t.mistakePhase && !helped) {
      t.asked++; if (ok) t.correct++;
      if (!ok) t.mistakes.push(q);
    }
    t.queue.shift();
    if (advance) setTimeout(render, 1100); else render();
  };

  if (q.type === "choice") {
    const opts = el("div", "opts" + (q.img ? " imgopts" : ""));
    const LETTERS = ["А", "В", "С", "D"];
    const list = q.options.map((t2, i) => ({ t: t2, ok: i === q.answer }));
    // барои саволҳои расмдор тартиб мисли расм мемонад (А=А, В=В…)
    const ordered = q.img ? list : shuffle(list);
    const btns = ordered.map((o, di) => {
        const b = el("button", "opt" + (q.img ? " olet" : ""),
          q.img
            ? `<span class="oltr">${LETTERS[di] || di + 1}</span>`
            : `<span class="oltr">${LETTERS[di] || di + 1}</span>` +
              `<span class="otx">${esc(o.t)}</span>`);
        b.onclick = () => {
          if (o.ok) {
            b.classList.add("ok"); fb.className = "feedback ok"; fb.textContent = "Дуруст!";
            btns.forEach(x => x.b.disabled = true);
            doneQ(true, true);
          } else {
            b.classList.add("bad"); b.disabled = true;
            fb.className = "feedback bad";
            fb.textContent = "Хато! Ҷавоби дуруст бо сабз нишон дода шуд.";
            showExpl();
            btns.forEach(x => { if (x.ok) x.b.classList.add("ok"); x.b.disabled = true; });
            const nb = el("button", "btn ok", "Давом \u2192");
            nb.onclick = () => doneQ(false, false);
            ans.append(nb);
          }
        };
        opts.append(b);
        return { b, ok: o.ok };
      });
    ans.append(opts);
  } else if (q.type === "open") {
    const box = el("div", "openbox");
    const inp = el("input"); inp.placeholder = "Ҷавобро нависед\u2026"; inp.autocomplete = "off";
    const keys = el("div", "tgkeys");
    for (const ch of ["Ӯ", "Қ", "Ғ", "Ҳ", "Ҷ", "Ӣ", "ӯ", "қ", "ғ", "ҳ", "ҷ", "ӣ"])
      keys.append(Object.assign(el("button", "", ch), { type: "button",
        onclick: () => { inp.value += ch; inp.focus(); } }));
    const btn = el("button", "btn", "Санҷиш");
    const check = () => {
      const ok = inp.value.trim().casefold() === String(q.answer).trim().casefold();
      inp.disabled = btn.disabled = true;
      fb.className = "feedback " + (ok ? "ok" : "bad");
      fb.textContent = ok ? "Дуруст!" : `Хато! Ҷавоби дуруст: ${q.answer}`;
      if (!ok) showExpl();
      if (ok) doneQ(true, true);
      else { const nb = el("button", "btn ok", "Давом \u2192"); nb.onclick = () => doneQ(false, false); ans.append(nb); }
    };
    btn.onclick = check;
    inp.onkeydown = e => { if (e.key === "Enter") check(); };
    box.append(inp, keys, btn); ans.append(box);
    setTimeout(() => inp.focus(), 60);
  } else if (q.type === "match") {
    const defs = shuffle(q.pairs.map(p => p[1]).concat(q.distractor ? [q.distractor] : []));
    const box = el("div");
    const sels = q.pairs.map(([term]) => {
      const row = el("div", "mrow");
      row.append(el("div", "mterm", esc(term)));
      const sel = el("select");
      sel.append(el("option", "", "\u2014 интихоб \u2014")); sel.firstChild.value = "";
      defs.forEach(d => { const o = el("option", "", esc(d)); o.value = d; sel.append(o); });
      row.append(sel); box.append(row);
      return [term, sel];
    });
    const btn = el("button", "btn", "Санҷиш");
    btn.onclick = () => {
      const ok = q.pairs.every(([term, def]) =>
        sels.find(s => s[0] === term)[1].value === def);
      fb.className = "feedback " + (ok ? "ok" : "bad");
      fb.textContent = ok ? "Ҳамааш дуруст!" :
        "Хато! Дурусташ: " + q.pairs.map(p => `${p[0]} \u2192 ${p[1]}`).join("; ");
      if (!ok) showExpl();
      sels.forEach(s => s[1].disabled = true); btn.disabled = true;
      if (ok) doneQ(true, true);
      else { const nb = el("button", "btn ok", "Давом \u2192"); nb.onclick = () => doneQ(false, false); ans.append(nb); }
    };
    box.append(btn); ans.append(box);
  }
  root.append(ans, fb);
}

function finishTest() {
  const t = S.test;
  const pct = t.total ? Math.round((t.correct / t.total) * 100) : 0;
  const p = progress(S.subject.id);
  p.done[t.vnum] = Math.max(p.done[t.vnum] || 0, pct);
  saveProgress(S.subject.id, p);
  S.result = { pct, correct: t.correct, total: t.total, vnum: t.vnum };
  S.view = "result"; render();
}

function vResult(root) {
  const r = S.result, m = S.manifest;
  setBack(() => { S.view = "variants"; render(); });
  const box = el("div", "result");
  const C = 2 * Math.PI * 52, col = r.pct >= 70 ? "var(--ok)" : r.pct >= 40 ? "#f59e0b" : "var(--bad)";
  const ring = el("div", "ring",
    `<svg viewBox="0 0 120 120"><circle class="ring-bg" cx="60" cy="60" r="52"/>` +
    `<circle class="ring-fg" cx="60" cy="60" r="52" style="stroke:${col};` +
    `stroke-dasharray:${C};stroke-dashoffset:${C}"/></svg>` +
    `<div class="ring-txt" style="color:${col}">${r.pct}%</div>`);
  box.append(ring);
  requestAnimationFrame(() => requestAnimationFrame(() => {
    ring.querySelector(".ring-fg").style.strokeDashoffset = C * (1 - r.pct / 100);
  }));
  box.append(el("div", "verdict",
    r.pct >= 90 ? "Аъло! 🎉" : r.pct >= 70 ? "Хуб!" : r.pct >= 40 ? "Ҳоло ҳам мехоҳад" : "Боз машқ кунед"));
  box.append(el("div", "sub",
    `Варианти ${r.vnum} — ${r.correct} аз ${r.total} дуруст`));
  const row = el("div", "btnrow");
  const again = el("button", "btn ghost", "Аз нав");
  again.onclick = () => startTest(r.vnum);
  const back = el("button", "btn", "Ба вариантҳо");
  back.onclick = () => { S.view = "variants"; render(); };
  row.append(again, back); box.append(row);
  const next = m.variants[r.vnum]; // варианти навбатӣ
  if (next) {
    const p = progress(S.subject.id);
    const nb = el("button", "btn ok", `Варианти ${r.vnum + 1} \u2192`);
    nb.style.marginTop = "10px";
    nb.onclick = () => {
      if (!next.free && !p.license) { S.view = "paywall"; render(); }
      else startTest(r.vnum + 1);
    };
    box.append(nb);
  }
  root.append(box);
}

/* ---------- пардохт ------------- */
function vPaywall(root) {
  setBack(() => { S.view = "variants"; render(); });
  const p = progress(S.subject.id);
  const box = el("div", "paywall");
  box.append(el("h3", "", "Вариантҳои пулӣ"));
  box.append(el("div", "", `<ol class="steps">
    <li>Ба корти <b>${esc(PAY.card)}</b> — <b>${esc(PAY.price)}</b> интиқол диҳед</li>
    <li>ID-и дастгоҳатонро ба <b>${esc(PAY.phone)}</b> фиристед</li>
    <li>Рамзи гирифташударо дар поён ворид кунед — ҳама вариантҳо кушода мешаванд</li>
  </ol>`));
  const dev = el("div", "devid");
  dev.append(el("span", "", "ID-и дастгоҳ:"), el("b", "", deviceId()));
  const cp = el("button", "copy", "Нусха");
  cp.onclick = () => { navigator.clipboard.writeText(deviceId()); cp.textContent = "Нусха шуд \u2713"; };
  dev.append(cp); box.append(dev);
  const inp = el("input"); inp.placeholder = "РАМЗ-РО ВОРИД КУНЕД"; inp.maxLength = 16;
  const btn = el("button", "btn", "Фаъол кардан"); btn.style.marginTop = "12px";
  const err = el("div", "err");
  btn.onclick = async () => {
    const want = await shaKey(S.subject.id, deviceId());
    if (inp.value.trim().toUpperCase() === want) {
      p.license = inp.value.trim().toUpperCase();
      saveProgress(S.subject.id, p);
      S.view = "variants"; render();
    } else { err.textContent = "Рамз нодуруст аст. ID-и дастгоҳро санҷед."; }
  };
  box.append(inp, btn, err);
  root.append(box);
}

render();
