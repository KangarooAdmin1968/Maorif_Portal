(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, state;

  function fmt(n, d){
    if(d === undefined) d = 2;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function num(id){ return parseFloat(String($(id).value).replace(",", ".")) || NaN; }

  // Ҳар формула: vars[] + calc(unknownKey, vals) → {val, steps[]}
  const LIB = [
    {
      name: "Суръати ҳаракат", topic: "Механика", formula: "v = s / t",
      vars: [
        { k: "v", label: "v — суръат", unit: "м/с" },
        { k: "s", label: "s — масофа", unit: "м" },
        { k: "t", label: "t — вақт", unit: "с" }
      ],
      calc(k, v){ return k === "v" ? { val: v.s / v.t, steps: [`v = s / t = ${fmt(v.s)} / ${fmt(v.t)}`] }
        : k === "s" ? { val: v.v * v.t, steps: [`s = v · t = ${fmt(v.v)} · ${fmt(v.t)}`] }
        : { val: v.s / v.v, steps: [`t = s / v = ${fmt(v.s)} / ${fmt(v.v)}`] }; }
    },
    {
      name: "Қонуни дуюми Нютон", topic: "Динамика", formula: "F = m · a",
      vars: [
        { k: "F", label: "F — қувва", unit: "Н" },
        { k: "m", label: "m — масса", unit: "кг" },
        { k: "a", label: "a — шитоб", unit: "м/с²" }
      ],
      calc(k, v){ return k === "F" ? { val: v.m * v.a, steps: [`F = m · a = ${fmt(v.m)} · ${fmt(v.a)}`] }
        : k === "m" ? { val: v.F / v.a, steps: [`m = F / a = ${fmt(v.F)} / ${fmt(v.a)}`] }
        : { val: v.F / v.m, steps: [`a = F / m = ${fmt(v.F)} / ${fmt(v.m)}`] }; }
    },
    {
      name: "Энергияи кинетикӣ", topic: "Энергия", formula: "Eк = m·v² / 2",
      vars: [
        { k: "E", label: "Eк — энергия", unit: "Ҷ" },
        { k: "m", label: "m — масса", unit: "кг" },
        { k: "v", label: "v — суръат", unit: "м/с" }
      ],
      calc(k, v){ return k === "E" ? { val: v.m * v.v * v.v / 2, steps: [`Eк = m·v² / 2 = ${fmt(v.m)} · ${fmt(v.v)}² / 2`] }
        : k === "m" ? { val: 2 * v.E / (v.v * v.v), steps: [`m = 2·Eк / v² = 2·${fmt(v.E)} / ${fmt(v.v)}²`] }
        : { val: Math.sqrt(2 * v.E / v.m), steps: [`v = √(2·Eк / m) = √(2·${fmt(v.E)} / ${fmt(v.m)})`] }; }
    },
    {
      name: "Энергияи потенсиалӣ", topic: "Энергия", formula: "Eп = m·g·h",
      vars: [
        { k: "E", label: "Eп — энергия", unit: "Ҷ" },
        { k: "m", label: "m — масса", unit: "кг" },
        { k: "h", label: "h — баландӣ", unit: "м" }
      ],
      calc(k, v){ const g = 9.8;
        return k === "E" ? { val: v.m * g * v.h, steps: [`Eп = m·g·h = ${fmt(v.m)} · 9,8 · ${fmt(v.h)}`] }
        : k === "m" ? { val: v.E / (g * v.h), steps: [`m = Eп / (g·h) = ${fmt(v.E)} / (9,8 · ${fmt(v.h)})`] }
        : { val: v.E / (v.m * g), steps: [`h = Eп / (m·g) = ${fmt(v.E)} / (${fmt(v.m)} · 9,8)`] }; }
    },
    {
      name: "Кори механикӣ", topic: "Энергия", formula: "A = F · s",
      vars: [
        { k: "A", label: "A — кор", unit: "Ҷ" },
        { k: "F", label: "F — қувва", unit: "Н" },
        { k: "s", label: "s — масофа", unit: "м" }
      ],
      calc(k, v){ return k === "A" ? { val: v.F * v.s, steps: [`A = F · s = ${fmt(v.F)} · ${fmt(v.s)}`] }
        : k === "F" ? { val: v.A / v.s, steps: [`F = A / s = ${fmt(v.A)} / ${fmt(v.s)}`] }
        : { val: v.A / v.F, steps: [`s = A / F = ${fmt(v.A)} / ${fmt(v.F)}`] }; }
    },
    {
      name: "Фишор", topic: "Фишор", formula: "p = F / S",
      vars: [
        { k: "p", label: "p — фишор", unit: "Па" },
        { k: "F", label: "F — қувва", unit: "Н" },
        { k: "S", label: "S — масоҳат", unit: "м²" }
      ],
      calc(k, v){ return k === "p" ? { val: v.F / v.S, steps: [`p = F / S = ${fmt(v.F)} / ${fmt(v.S)}`] }
        : k === "F" ? { val: v.p * v.S, steps: [`F = p · S = ${fmt(v.p)} · ${fmt(v.S)}`] }
        : { val: v.F / v.p, steps: [`S = F / p = ${fmt(v.F)} / ${fmt(v.p)}`] }; }
    },
    {
      name: "Қувваи Архимед", topic: "Фишор", formula: "Fₐ = ρ·g·V",
      vars: [
        { k: "F", label: "Fₐ — қувва", unit: "Н" },
        { k: "r", label: "ρ — зичии моеъ", unit: "кг/м³", def: 1000 },
        { k: "V", label: "V — ҳаҷм", unit: "м³", def: 0.005 }
      ],
      calc(k, v){ const g = 9.8;
        return k === "F" ? { val: v.r * g * v.V, steps: [`Fₐ = ρ·g·V = ${fmt(v.r,0)} · 9,8 · ${fmt(v.V,3)}`] }
        : k === "r" ? { val: v.F / (g * v.V), steps: [`ρ = Fₐ / (g·V) = ${fmt(v.F)} / (9,8 · ${fmt(v.V,3)})`] }
        : { val: v.F / (v.r * g), steps: [`V = Fₐ / (ρ·g) = ${fmt(v.F)} / (${fmt(v.r,0)} · 9,8)`] }; }
    },
    {
      name: "Миқдори гармӣ", topic: "Гармӣ", formula: "Q = c·m·Δt",
      vars: [
        { k: "Q", label: "Q — гармӣ", unit: "Ҷ" },
        { k: "c", label: "c — гармғунҷоиш", unit: "Ҷ/(кг·°C)", def: 4200 },
        { k: "m", label: "m — масса", unit: "кг" },
        { k: "d", label: "Δt — тағйири ҳарорат", unit: "°C" }
      ],
      calc(k, v){ return k === "Q" ? { val: v.c * v.m * v.d, steps: [`Q = c·m·Δt = ${fmt(v.c,0)} · ${fmt(v.m)} · ${fmt(v.d)}`] }
        : k === "c" ? { val: v.Q / (v.m * v.d), steps: [`c = Q / (m·Δt) = ${fmt(v.Q)} / (${fmt(v.m)} · ${fmt(v.d)})`] }
        : k === "m" ? { val: v.Q / (v.c * v.d), steps: [`m = Q / (c·Δt) = ${fmt(v.Q)} / (${fmt(v.c,0)} · ${fmt(v.d)})`] }
        : { val: v.Q / (v.c * v.m), steps: [`Δt = Q / (c·m) = ${fmt(v.Q)} / (${fmt(v.c,0)} · ${fmt(v.m)})`] }; }
    },
    {
      name: "Қонуни Ом", topic: "Барқ", formula: "I = U / R",
      vars: [
        { k: "I", label: "I — ҷараён", unit: "А" },
        { k: "U", label: "U — шиддат", unit: "В" },
        { k: "R", label: "R — муқовимат", unit: "Ом" }
      ],
      calc(k, v){ return k === "I" ? { val: v.U / v.R, steps: [`I = U / R = ${fmt(v.U)} / ${fmt(v.R)}`] }
        : k === "U" ? { val: v.I * v.R, steps: [`U = I · R = ${fmt(v.I)} · ${fmt(v.R)}`] }
        : { val: v.U / v.I, steps: [`R = U / I = ${fmt(v.U)} / ${fmt(v.I)}`] }; }
    },
    {
      name: "Қудрати ҷараён", topic: "Барқ", formula: "P = U · I",
      vars: [
        { k: "P", label: "P — қудрат", unit: "Вт" },
        { k: "U", label: "U — шиддат", unit: "В" },
        { k: "I", label: "I — ҷараён", unit: "А" }
      ],
      calc(k, v){ return k === "P" ? { val: v.U * v.I, steps: [`P = U · I = ${fmt(v.U)} · ${fmt(v.I)}`] }
        : k === "U" ? { val: v.P / v.I, steps: [`U = P / I = ${fmt(v.P)} / ${fmt(v.I)}`] }
        : { val: v.P / v.U, steps: [`I = P / U = ${fmt(v.P)} / ${fmt(v.U)}`] }; }
    },
    {
      name: "Суръати мавҷ", topic: "Мавҷ", formula: "v = λ · ν",
      vars: [
        { k: "v", label: "v — суръат", unit: "м/с" },
        { k: "l", label: "λ — дарозии мавҷ", unit: "м" },
        { k: "n", label: "ν — басомад", unit: "Гс" }
      ],
      calc(k, v){ return k === "v" ? { val: v.l * v.n, steps: [`v = λ·ν = ${fmt(v.l)} · ${fmt(v.n)}`] }
        : k === "l" ? { val: v.v / v.n, steps: [`λ = v / ν = ${fmt(v.v)} / ${fmt(v.n)}`] }
        : { val: v.v / v.l, steps: [`ν = v / λ = ${fmt(v.v)} / ${fmt(v.l)}`] }; }
    }
  ];

  function cur(){ return LIB[state.fi]; }

  function feedback(txt, good){
    const f = $("frFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderFormula(){
    const F = cur();
    $("frFormula").textContent = F.formula;
    $("frVars").textContent = F.vars.map(x => x.label + " (" + x.unit + ")").join("   •   ");
    // Номаълум
    const u = $("frUnknown");
    u.innerHTML = "";
    F.vars.forEach(x => {
      const o = document.createElement("option");
      o.value = x.k; o.textContent = x.label.split(" ")[0];
      u.appendChild(o);
    });
    u.value = F.vars[0].k;
    renderInputs();
  }

  function renderInputs(){
    const F = cur();
    const unknown = $("frUnknown").value;
    const box = $("frInputs");
    box.innerHTML = "";
    F.vars.filter(x => x.k !== unknown).forEach(x => {
      const s = document.createElement("span");
      s.className = "lb-lbl";
      s.textContent = x.label.split(" — ")[0] + " =";
      const inp = document.createElement("input");
      inp.className = "ab-input";
      inp.id = "fr_in_" + x.k;
      inp.inputMode = "decimal";
      inp.value = x.def !== undefined ? String(x.def).replace(".", ",") : "";
      inp.placeholder = "?";
      inp.style.width = "90px";
      const un = document.createElement("span");
      un.className = "lb-val";
      un.textContent = x.unit;
      box.appendChild(s); box.appendChild(inp); box.appendChild(un);
    });
    $("frResultCard").style.display = "none";
  }

  function calc(){
    const F = cur();
    const unknown = $("frUnknown").value;
    const vals = {};
    for(const x of F.vars){
      if(x.k === unknown) continue;
      vals[x.k] = num("fr_in_" + x.k);
      if(isNaN(vals[x.k])){
        feedback("Қимати «" + x.label + "»-ро ворид кунед!", false);
        return;
      }
    }
    const r = F.calc(unknown, vals);
    if(!isFinite(r.val)){ feedback("Ҳисоб имконпазир аст (тақсим ба 0 ё решаи манфӣ)!", false); return; }
    const unit = F.vars.find(x => x.k === unknown).unit;
    $("frResult").innerHTML =
      r.steps.map(s => "<div>" + s + "</div>").join("") +
      `<div class="hi">${unknown === "r" ? "ρ" : unknown} ≈ ${fmt(r.val)} ${unit}</div>`;
    $("frResultCard").style.display = "";
    state.count++;
    $("frCount").textContent = "Ҳисобҳо: " + state.count;
    const n = $("frMeasureBody").rows.length + 1;
    $("frMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${F.formula}</td><td>${unknown}</td><td>${fmt(r.val)} ${unit}</td></tr>`);
    global.OFAudio.pop(3);
    feedback("Ҳисоб шуд! Формулаи дигар ё номаълуми дигарро озмоед.", true);
    addQuizButton();
  }

  function buildQuiz(diff){
    const s = rnd(30, 90), t = rnd(2, 6);
    const U = pickFrom([6, 12, 24, 220]), R = pickFrom([2, 4, 10, 20]);
    const m = rnd(2, 8), a = rnd(1, 5);
    const qs = [
      {
        q: "Формулаи қонуни Ом кадом аст?",
        opts: global.OFQuiz.optsWith("I = U / R", ["I = U · R", "I = R / U", "I = U + R"]),
        correct: "I = U / R"
      },
      {
        q: `Агар s = ${s} м ва t = ${t} с, пас v = ?`,
        opts: global.OFQuiz.optsWith(fmt(s / t) + " м/с", [fmt(s * t) + " м/с", fmt(t / s) + " м/с", fmt(s + t) + " м/с"]),
        correct: fmt(s / t) + " м/с",
        expl: `v = s / t = ${s} / ${t} = ${fmt(s / t)} м/с`
      },
      {
        q: "Аз формулаи F = m·a масса чӣ тавр ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("m = F / a", ["m = F · a", "m = a / F"]),
        correct: "m = F / a"
      },
      {
        q: `Агар U = ${U} В ва R = ${R} Ом, пас I = ?`,
        opts: global.OFQuiz.optsWith(fmt(U / R) + " А", [fmt(U * R) + " А", fmt(R / U) + " А", fmt(U + R) + " А"]),
        correct: fmt(U / R) + " А",
        expl: `I = U / R = ${U} / ${R} = ${fmt(U / R)} А`
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: `Агар m = ${m} кг ва a = ${a} м/с², пас F = ?`,
        opts: global.OFQuiz.optsWith(fmt(m * a) + " Н", [fmt(m / a) + " Н", fmt(m + a) + " Н", fmt(m * a * 2) + " Н"]),
        correct: fmt(m * a) + " Н",
        expl: `F = m·a = ${m}·${a} = ${m * a} Н`
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Воҳиди SI барои фишор кадом аст?",
        opts: global.OFQuiz.optsWith("Па (Н/м²)", ["Ҷ (Ҷоул)", "Вт (Ватт)", "А (Ампер)"]),
        correct: "Па (Н/м²)"
      });
    }
    return qs;
  }

  function pickFrom(arr){ return arr[rnd(0, arr.length - 1)]; }

  function startQuiz(){
    $("frQuizCard").style.display = "";
    $("frQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("frQuizProg"), q: $("frQuizQ"), opts: $("frQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, state.count * 5) + 20;
        shell.finish({
          topic: "Формулаҳои физика (ҳисобкунак)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Формуларо дар хотир гиред — ҳисобкунак кӯмак мекунад!" : "Офарин! Ҳар формула се ҷониб дорад — ҳар сеяшро санҷед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("frQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "frQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("frCalcRow").appendChild(b);
  }

  function reset(diff){
    state = { diff, fi: 0, count: 0 };
    $("frPick").innerHTML = "";
    LIB.forEach((F, i) => {
      const o = document.createElement("option");
      o.value = i;
      o.textContent = F.topic + " · " + F.name;
      $("frPick").appendChild(o);
    });
    $("frPick").value = "0";
    $("frMeasureCard").style.display = "";
    $("frMeasureBody").innerHTML = "";
    $("frQuizCard").style.display = "none";
    $("frCount").textContent = "Ҳисобҳо: 0";
    const qb = $("frQuizBtn"); if(qb) qb.remove();
    $("frTheory").open = diff === "easy";
    $("frStatus").textContent = "📐 Омода аст";
    feedback("Формуларо интихоб кунед ва ҳисобро оғоз намоед!");
    renderFormula();
    sim.start();
  }

  function tick(){ /* ҳисобкунак аниматсия намехоҳад */ }

  document.addEventListener("DOMContentLoaded", () => {
    sim = global.OFSim.create(tick);
    $("frPick").onchange = e => { state.fi = Number(e.target.value); renderFormula(); global.OFAudio.click(); };
    $("frUnknown").onchange = renderInputs;
    $("frCalcBtn").onclick = () => { global.OFAudio.unlock(); global.OFAudio.click(); calc(); };

    shell = global.OFLabShell.init({
      gameId: "formulaho",
      title: "Формулаҳои физика",
      emoji: "📐",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
