/* OMLessonGen — seeded, adaptive exercise generator for generated lessons
   (Phase 11). Only lessons opted-in via supports() are generated; classic
   lessons keep their authored static steps.
   - mulberry32 PRNG: same (seed, salt) → same stream → attempts are
     reproducible and continue-restorable.
   - buildPlan(id, seed, diff) materializes the fixed scaffold and leaves
     adaptive practice steps as {t:"gen", g:<kind>} placeholders.
   - materialize(st, seed, salt, diff, used) turns a gen placeholder into a
     concrete step; params are persisted in attempt.stepState for exact resume.
   - Difficulty 1..3 bounds numbers (sums ≤5 / ≤8 / ≤10); subtraction never
     goes negative; one attempt never repeats the same math example. */
(function(global){
  "use strict";

  function mulberry32(a){
    return function(){
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }
  function hstr(s){ let x = 0; const t = String(s); for(let i = 0; i < t.length; i++) x = (x * 31 + t.charCodeAt(i)) | 0; return x >>> 0; }
  const rng  = (seed, salt) => mulberry32(((seed >>> 0) ^ hstr(salt || "")) >>> 0);
  const ri   = (r, a, b) => a + Math.floor(r() * (b - a + 1));
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  function shuffle(r, arr){
    const a = arr.slice();
    for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); const t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  /* Difficulty ladder — grade-1 bounds only, subtraction never negative. */
  const RANGE = {
    1: { maxSum: 5,  maxMin: 5,  extra: 1 },
    2: { maxSum: 8,  maxMin: 8,  extra: 2 },
    3: { maxSum: 10, maxMin: 10, extra: 3 }
  };
  const rngOf = d => RANGE[Math.min(3, Math.max(1, d || 1))];

  /* Object + word pairs (Tajik nouns stay singular after numerals). */
  const ITEMS = [
    { e:"🍎", w:"себ" }, { e:"🍐", w:"нок" }, { e:"🍓", w:"тутфарангӣ" },
    { e:"🍊", w:"апелсин" }, { e:"🍒", w:"гилас" }, { e:"🍋", w:"лимӯ" },
    { e:"🎈", w:"болон" }, { e:"⚽", w:"тӯб" }, { e:"🧸", w:"бозича" },
    { e:"🍬", w:"конфет" }, { e:"🥕", w:"сабзӣ" }, { e:"⭐", w:"ситора" },
    { e:"🐤", w:"ҷӯҷа" }, { e:"🌸", w:"гул" }
  ];
  const BASKETS = [
    { deco:"🧺", label:"Сабад", w:"сабад" },
    { deco:"🍽️", label:"Табақ", w:"табақ" },
    { deco:"📦", label:"Қуттӣ", w:"қуттӣ" },
    { deco:"🎪", label:"Саҳна", w:"саҳна" }
  ];
  const SRCS = ["Майдон", "Боғ", "Қуттии бозича", "Боғча"];

  const rep = (e, n, extra) => { const a = []; for(let i = 0; i < n; i++) a.push(Object.assign({ e }, extra)); return a; };
  const addKey = ex => "+" + Math.min(ex.a, ex.b) + "+" + Math.max(ex.a, ex.b);
  const has = (used, k) => used.indexOf(k) >= 0;

  /* Addition: a + b = s, b ≥ 1, s ≤ maxSum. Order-normalized dedupe —
     2+3 and 3+2 count as the same example. */
  function addEx(r, d, used){
    const R = rngOf(d);
    for(let t = 0; t < 90; t++){
      const s = ri(r, 3, R.maxSum), a = ri(r, 1, s - 1), b = s - a;
      const k = "+" + Math.min(a, b) + "+" + Math.max(a, b);
      if(has(used, k)) continue;
      used.push(k);
      return { a, b, s };
    }
    return { a: 2, b: 2, s: 4 };
  }
  /* Subtraction: t − n = s with n ∈ [1, t−1] → s ≥ 1, never negative. */
  function subEx(r, d, used){
    const R = rngOf(d);
    for(let t = 0; t < 90; t++){
      const T = ri(r, 3, R.maxMin), n = ri(r, 1, T - 1);
      const k = "-" + T + "-" + n;
      if(has(used, k)) continue;
      used.push(k);
      return { t: T, n, s: T - n };
    }
    return { t: 5, n: 2, s: 3 };
  }
  /* Four unique options around the answer, clamped to [lo,hi]. */
  function opts4(r, ans, lo, hi){
    const set = new Set([ans]);
    for(let t = 0; set.size < 4 && t < 80; t++){
      let v = ans + pick(r, [-2, -1, 1, 2]);
      if(v < lo || v > hi || set.has(v)) v = ri(r, lo, hi);
      set.add(v);
    }
    const a = shuffle(r, [...set]);
    return { opts: a.map(String), ans: a.indexOf(ans) };
  }

  /* ---- concrete step builders (each returns a full step tagged with g) ---- */

  function mAdd(r, d, used, guided){
    const ex = addEx(r, guided ? Math.max(1, d - 1) : d, used);
    const it = pick(r, ITEMS), bk = pick(r, BASKETS), sr = pick(r, SRCS);
    const pool = Math.min(10, ex.b + rngOf(d).extra);
    return {
      t: "manip", g: "manipAdd", op: "add", e: it.e, sig: addKey(ex),
      start: ex.a, pool, target: ex.s,
      basket: { deco: bk.deco, label: bk.label }, srcLbl: sr,
      prompt: guided
        ? `Дар ${bk.w} ${ex.a} ${it.w} аст. Аз ${sr.toLowerCase()} боз ${ex.b} гузор — то ${ex.s} шавад!`
        : `Дар ${bk.w} ${ex.a} ${it.w} аст — то ${ex.s} пур кун!`,
      say: guided
        ? "Ашёро кашида дар сабад гузор, ё пахш кун ва баъд сабадро пахш кун. Бино, чӣ тавр адад калон мешавад!"
        : `Чанд ${it.w} илова кардан лозим, то ${ex.s} шавад? Ба рақамҳо нигоҳ кун!`,
      hint: `${ex.a} + ${ex.b} = ${ex.s} — фақат ${ex.b} ${it.w} лозим аст!`
    };
  }
  function mAdd0(r, d, used){
    const ex = addEx(r, d, used);
    const it = pick(r, ITEMS), bk = pick(r, BASKETS), sr = pick(r, SRCS);
    const pool = Math.min(10, Math.max(ex.s, ex.s + rngOf(d).extra));
    return {
      t: "manip", g: "manipAdd0", op: "add", e: it.e, sig: addKey(ex),
      start: 0, pool, target: ex.s,
      basket: { deco: bk.deco, label: bk.label }, srcLbl: sr,
      prompt: `Ҳеҷ чиз нест — ${ex.s} ${it.w}-ро ба ${bk.w} барор!`,
      say: `Аз сифр оғоз мекунем: ${ex.s} ${it.w} гузор ва шуморашро бино!`,
      hint: `${ex.s} ${it.w} лозим аст — ҳангоми гузоштан ҳисоб кун!`
    };
  }
  function mSub(r, d, used, guided){
    const ex = subEx(r, guided ? Math.max(1, d - 1) : d, used);
    const it = pick(r, ITEMS), bk = pick(r, BASKETS);
    return {
      t: "manip", g: "manipSub", op: "sub", e: it.e, sig: "-" + ex.t + "-" + ex.n,
      pool: ex.t, target: ex.s,
      basket: { deco: bk.deco, label: bk.label }, srcLbl: "Майдон",
      prompt: guided
        ? `Дар ${bk.w} ${ex.t} ${it.w} аст. ${ex.n}-тосашро ба майдон барор — то ${ex.s} монад!`
        : `Масъала: дар ${bk.w} ${ex.t} ${it.w} буд. ${ex.n}-тосашро гирифтем. Чанд монд?`,
      say: guided
        ? "Ашёро аз сабад кашида ба майдон гузор. Бино, чӣ тавр адад хурд мешавад!"
        : `Ҳоло худад ҳал кун — ${ex.n} ${it.w}-ро ба майдон баргардон!`,
      hint: `${ex.t} − ${ex.n} = ? — фақат ${ex.n} ${it.w}-ро барор!`
    };
  }
  function mSplit(r, d, used){
    for(let t = 0; t < 60; t++){
      const k = pick(r, [2, 3, 4]), T = 2 * k;
      const key = "split:" + T;
      if(has(used, key)) continue;
      used.push(key);
      const it = pick(r, ITEMS);
      return {
        t: "drop", g: "split", sig: key,
        prompt: `${T} ${it.w}-ро ба 2 табақ БАРОБАР ҷой кун — дар ҳар яке ${k}!`,
        items: rep(it.e, k, { zone: 0 }).concat(rep(it.e, k, { zone: 1 })),
        zones: [ { label: "Табақи 1", deco: "🍽️" }, { label: "Табақи 2", deco: "🍽️" } ],
        hint: `${T} = ${k} + ${k} — ду гурӯҳи баробар!`
      };
    }
    return mAdd(r, d, used, false);
  }
  function mCount(r, d, used){
    const n = ri(r, 3, rngOf(d).maxMin);
    const it = pick(r, ITEMS);
    const key = "count:" + n; used.push(key);
    return {
      t: "count", g: "countNum", sig: key,
      prompt: `${it.w}ҳоро бишмор! Ҳар якро пахш кун, пас шумораро навис.`,
      items: rep(it.e, n), ans: n,
      hint: "Ҳар якро як бор пахш кун ва баланд бишмор: як, ду, се..."
    };
  }
  function mTap(r, d, used){
    let q, ans;
    if(r() < 0.5){
      const ex = addEx(r, d, used);
      q = `${ex.a} + ${ex.b} = ?`; ans = ex.s;
    } else {
      const ex = subEx(r, d, used);
      q = `${ex.t} − ${ex.n} = ?`; ans = ex.s;
    }
    const o = opts4(r, ans, 0, 10);
    return {
      t: "tap", g: "tapCheck", sig: "tap:" + q,
      prompt: "Ҳисоб кун: " + q,
      items: o.opts.map(x => ({ e: x, s: 44 })),
      ok: [o.ans],
      hint: "Аввал ададро ҳисоб кун, пас ҷавобро пахш кун!"
    };
  }
  function mGame(r, d, used){
    const total = ri(r, 4, 5), rounds = [];
    for(let i = 0; i < total; i++){
      let q, ans;
      const k = r();
      if(k < 0.45){
        const ex = addEx(r, d, used);
        q = `${ex.a} + ${ex.b} = ?`; ans = ex.s;
      } else if(k < 0.9){
        const ex = subEx(r, d, used);
        q = `${ex.t} − ${ex.n} = ?`; ans = ex.s;
      } else {
        const ex = addEx(r, d, used);
        q = `Кадом ҷавоби ${ex.a} + ${ex.b} аст?`; ans = ex.s;
      }
      const o = opts4(r, ans, 0, 10);
      rounds.push({ say: q, items: o.opts.map(x => ({ e: x, s: 44 })), ok: o.ans });
    }
    return {
      t: "game", kind: "rounds", g: "gameMix", sig: "game:" + rounds.map(x => x.say).join(","),
      say: "Бозӣ! Ман мегӯям — ту зуд ҷавоб медиҳӣ!",
      rounds
    };
  }
  function mMastery(r, d, used){
    const items = [];
    const a1 = addEx(r, d, used), i1 = pick(r, ITEMS), o1 = opts4(r, a1.s, 0, 10);
    items.push({ q: `${a1.a} ${i1.w} + ${a1.b} ${i1.w} = ?`, opts: o1.opts, ans: o1.ans });
    const s1 = subEx(r, d, used), i2 = pick(r, ITEMS), o2 = opts4(r, s1.s, 0, 10);
    items.push({ q: `Аз ${s1.t} ${i2.w} ${s1.n}-тосашро хӯрдем. Чанд монд?`, opts: o2.opts, ans: o2.ans });
    if(d >= 2){
      const a3 = addEx(r, d, used), o3 = opts4(r, a3.b, 1, 9);
      items.push({ q: `${a3.a} + ? = ${a3.s}`, opts: o3.opts, ans: o3.ans });
    } else {
      const a3 = addEx(r, d, used), o3 = opts4(r, a3.s, 0, 10);
      items.push({ q: `${a3.a} + ${a3.b} = ?`, opts: o3.opts, ans: o3.ans });
    }
    return {
      t: "mastery", g: "mastery", sig: "mas:" + items.map(x => x.q).join("|"),
      say: "Санҷиши хурд — нишон бидеҳ, ки ёд гирифтӣ!",
      items
    };
  }

  const BUILDERS = {
    manipAdd:  (r, d, u) => mAdd(r, d, u, false),
    manipAdd0: (r, d, u) => mAdd0(r, d, u),
    manipSub:  (r, d, u) => mSub(r, d, u, false),
    split:     (r, d, u) => mSplit(r, d, u),
    countNum:  (r, d, u) => mCount(r, d, u),
    tapCheck:  (r, d, u) => mTap(r, d, u),
    gameMix:   (r, d, u) => mGame(r, d, u),
    mastery:   (r, d, u) => mMastery(r, d, u)
  };

  const GLBL = {
    manipAdd:"🧺", manipAdd0:"🎈", manipSub:"➖", split:"🍽️", countNum:"🔢",
    tapCheck:"❓", gameMix:"🎮", mastery:"🧩", eqAdd:"📖", eqSub:"📖"
  };
  const GNAM = {
    manipAdd:"Ҷамъ дар сабад", manipAdd0:"Аз сифр пур кун", manipSub:"Баровардан — тафриқ",
    split:"Ҷой баробар", countNum:"Шуморидан", tapCheck:"Ҷавоби зуд",
    gameMix:"Бозии ҳисоб", mastery:"Санҷиши хурд", eqAdd:"Шарҳи ҷамъ", eqSub:"Шарҳи тафриқ"
  };
  const TICO = { intro:"🎬", explain:"📖", tap:"👆", pairs:"🃏", drop:"🧺", order:"🔢", manip:"🧺", count:"🔢", game:"🎮", mastery:"🧩" };
  const TNAM = { intro:"Оғоз", explain:"Шарҳ", tap:"Пайдо кун", pairs:"Ҷуфтҳо", drop:"Ҷойгуз кардан", order:"Ба тартиб", manip:"Манипулятсия", count:"Шуморидан", game:"Бозӣ", mastery:"Санҷиши хурд" };

  const INTERACTIVE = { tap:1, pairs:1, drop:1, order:1, manip:1, count:1, game:1, mastery:1, explain:1, gen:1 };
  const isInteractive = st => !!st && !!INTERACTIVE[st.t];

  function stepLabel(st){
    if(!st) return { icon:"📘", name:"Машқ", sub:"" };
    const sub = (st.prompt || st.say || "").slice(0, 46);
    if(st.g && GNAM[st.g]) return { icon: GLBL[st.g] || "📘", name: GNAM[st.g], sub };
    if(st.t === "gen") return { icon: GLBL[st.g] || "📘", name: GNAM[st.g] || "Машқ", sub };
    return { icon: TICO[st.t] || "📘", name: TNAM[st.t] || "Машқ", sub };
  }

  /* Lazily materialize a {t:"gen"} placeholder. used[] accumulates dedupe
     keys across the whole attempt so no math example repeats. */
  function materialize(st, seed, salt, diff, used){
    const b = BUILDERS[st.g];
    if(!b) return null;
    return b(rng(seed, salt + ":" + st.g), diff, used || []);
  }

  /* Fresh practice variant: same activity kind, newly generated numbers. */
  function practiceStep(st, pseed, diff){
    const g = st.g;
    if(g && BUILDERS[g]) return BUILDERS[g](rng(pseed, "practice"), diff, []);
    return JSON.parse(JSON.stringify(st));
  }

  function planSig(steps){
    return steps.map(s => s.sig || s.g || s.t).join("|");
  }

  /* Full lesson plan for g1prep-add-sub:
     fixed scaffold (intro → explains → guided manips → game) +
     3 shuffled flexible practice steps (gen placeholders, adaptive at
     render) + adaptive mastery. Order of flexible formats is part of the
     plan → preserved exactly on continue. */
  function buildAddSub(seed, diff){
    const r = rng(seed, "plan");
    const used = [];
    const guided = Math.max(1, diff - 1);
    const steps = [];

    steps.push({
      t: "intro",
      say: "Салом, дӯстам! Имрӯз мо ҶАМЪ (+) ва ТАФРИҚ (−)-ро бо ашёи воқеӣ меомӯзем. Ту худат мебардорӣ ва мегузорӣ — омодаӣ?"
    });

    const e1 = addEx(r, 1, used);
    steps.push({
      t: "explain", g: "eqAdd", sig: addKey(e1),
      say: `Ҷамъ — ЯКҶОЯ кардан аст. Инҷо ${e1.a} себ ва ${e1.b} себ якҷоя шуданд — ҳамагӣ ${e1.s} себ!`,
      items: rep("🍎", e1.a).concat([{ e: "➕", s: 44 }], rep("🍏", e1.b)),
      sub: `${e1.a} + ${e1.b} = ${e1.s} — якҷоя шуданд!`
    });

    steps.push(mAdd(r, guided, used, true));
    steps.push({ t: "gen", g: "manipAdd" });

    const e2 = subEx(r, 1, used);
    steps.push({
      t: "explain", g: "eqSub", sig: "-" + e2.t + "-" + e2.n,
      say: `Тафриқ — ГИРИФТАН аст. Аз ${e2.t} себ ${e2.n}-тосашро гирифтем — ${e2.s} себ монд!`,
      items: rep("🍎", e2.s).concat([{ e: "⬅️", s: 40 }], rep("🍎", e2.n, { s: 30 })),
      sub: `${e2.t} − ${e2.n} = ${e2.s} — ${e2.n} рафт, ${e2.s} монд!`
    });

    steps.push(mSub(r, guided, used, true));

    /* Flexible block: one guaranteed manip + two other distinct formats,
       order shuffled — randomized combination of game formats per attempt. */
    const must = pick(r, ["manipAdd0", "manipSub", "manipAdd"]);
    const rest = shuffle(r, ["manipAdd0", "manipSub", "split", "countNum", "tapCheck", "manipAdd"].filter(k => k !== must)).slice(0, 2);
    shuffle(r, [must].concat(rest)).forEach(k => steps.push({ t: "gen", g: k }));

    steps.push(mGame(r, diff, used));
    steps.push({ t: "gen", g: "mastery" });
    steps.push({ t: "outro" });

    return { steps, used, sig: planSig(steps) };
  }

  const PLANS = { "g1prep-add-sub": buildAddSub };
  const supports = id => !!PLANS[id];
  function buildPlan(id, seed, diff){
    return PLANS[id] ? PLANS[id](seed, diff) : null;
  }

  const canGen = g => !!BUILDERS[g];

  global.OMLessonGen = { supports, buildPlan, materialize, practiceStep, stepLabel, isInteractive, planSig, mulberry32, canGen };
})(window);
