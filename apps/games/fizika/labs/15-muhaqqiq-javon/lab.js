(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 300;

  let shell, sim, ctx, state;

  function fmt(n, d){
    if(d === undefined) d = 2;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function noise(v, pct){ return v * (1 + (Math.random() * 2 - 1) * pct); } // хатои ченкунӣ ±pct

  // ---------- Таҷрибаҳо ----------
  const EXPS = [
    {
      id: "ohm", emoji: "💡", name: "Қонуни Ом", formula: "I = U / R",
      hint: "Шиддат U-ро тағйир диҳед, ҷараён I-ро чен кунед (R = 20 Ом ҳамеша).",
      pLabel: "Шиддат U (В):", pMin: 2, pMax: 24, pUnit: "В",
      fixed: "R = 20 Ом",
      f: U => U / 20,                       // I = U/R
      cols: ["U (В)", "I (А)"],
      graph: { x: "U (В)", y: "I (А)" },
      concl: [
        { t: "I аз U вобастагии мустақим дорад — I = U/R (қонуни Ом)", ok: true },
        { t: "I аз U вобастагӣ надорад", ok: false },
        { t: "I бо афзоиши U кам мешавад", ok: false }
      ],
      expl: "График хатти рост тавассути нуқтаи (0,0) аст → I ∝ U → I = U/R."
    },
    {
      id: "speed", emoji: "🚗", name: "Ҳаракати якнавохт", formula: "s = v · t",
      hint: "Вақти ҳаракат t-ро тағйир диҳед, масофаи гузашташуда s-ро чен кунед (v = 10 м/с ҳамеша).",
      pLabel: "Вақт t (с):", pMin: 1, pMax: 10, pUnit: "с",
      fixed: "v = 10 м/с",
      f: t => 10 * t,                        // s = v·t
      cols: ["t (с)", "s (м)"],
      graph: { x: "t (с)", y: "s (м)" },
      concl: [
        { t: "s аз t вобастагии мустақим дорад — s = v·t", ok: true },
        { t: "s аз t вобастагӣ надорад", ok: false },
        { t: "s аз квадрати t вобаста аст — s = t²", ok: false }
      ],
      expl: "График хатти рост аст → s ∝ t → s = v·t."
    },
    {
      id: "fall", emoji: "⬇️", name: "Афтиши озод", formula: "t = √(2h/g)",
      hint: "Баландӣ h-ро тағйир диҳед, вақти афтидан t-ро чен кунед (g = 9,8 м/с²).",
      pLabel: "Баландӣ h (м):", pMin: 1, pMax: 45, pUnit: "м",
      fixed: "g = 9,8 м/с²",
      f: h => Math.sqrt(2 * h / 9.8),         // t = √(2h/g)
      cols: ["h (м)", "t (с)"],
      graph: { x: "h (м)", y: "t (с)" },
      concl: [
        { t: "t аз √h вобаста аст — t = √(2h/g) (график хам)", ok: true },
        { t: "t аз h вобастагии мустақим дорад — t = h", ok: false },
        { t: "t аз h вобастагӣ надорад", ok: false }
      ],
      expl: "График хам аст (на хатти рост) → t ~ √h → t = √(2h/g)."
    }
  ];

  function feedback(txt, good){
    const f = $("mjFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function updateHud(){
    $("mjStep").textContent = "Қадами " + state.step + " аз 4";
    $("mjRows").textContent = "Ченкунӣ: " + state.rows.length;
  }

  function goStep(n){
    state.step = n;
    [1, 2, 3, 4].forEach(i => { $("mjStep" + i).style.display = i === n ? "" : "none"; });
    const names = { 1: "🧪 Интихоб", 2: "📏 Ченкунӣ", 3: "📈 График", 4: "💡 Хулоса" };
    $("mjStatus").textContent = names[n];
    updateHud();
    if(n === 3) drawGraph();
  }

  // ---------- Қадами 1 ----------
  function renderExpGrid(){
    const grid = $("mjExpGrid");
    grid.innerHTML = "";
    EXPS.forEach(e => {
      const b = document.createElement("button");
      b.className = "mj-exp";
      b.innerHTML = `<div class="em">${e.emoji}</div><div class="tt">${e.name}</div><div class="fm">${e.formula}</div>`;
      b.onclick = () => { global.OFAudio.click(); selectExp(e); };
      grid.appendChild(b);
    });
  }

  function selectExp(e){
    state.exp = e;
    $("mjExpName").textContent = e.name + "  (" + e.formula + ")";
    $("mjExpHint").textContent = e.hint + "  " + e.fixed + ". Ҳадди ақал 5 ченкунӣ гиред.";
    $("mjParamLbl").textContent = e.pLabel;
    $("mjParam").min = e.pMin; $("mjParam").max = e.pMax;
    $("mjParam").value = Math.round((e.pMin + e.pMax) / 2);
    $("mjParamVal").textContent = $("mjParam").value + " " + e.pUnit;
    $("mjTableHead").innerHTML = "<th>№</th>" + e.cols.map(c => "<th>" + c + "</th>").join("");
    $("mjTableBody").innerHTML = "";
    state.rows = [];
    $("mjToGraph").disabled = true;
    goStep(2);
    feedback("Параметрро бо слайдер тағйир диҳед ва «📏 Чен кун»-ро пахш намоед. 5 ё зиёдтар ченкунӣ ҷамъ кунед!");
  }

  // ---------- Қадами 2 ----------
  function measure(){
    const e = state.exp;
    const x = Number($("mjParam").value);
    const yTrue = e.f(x);
    const yMeas = noise(yTrue, 0.03); // хатои асбоб ±3%
    state.rows.push({ x, y: yMeas });
    const n = state.rows.length;
    $("mjTableBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(x, e.id === "fall" ? 0 : 1)}</td><td>${fmt(yMeas)}</td></tr>`);
    global.OFAudio.click();
    if(n >= 5){
      $("mjToGraph").disabled = false;
      feedback(`${n} ченкунӣ ҷамъ шуд — кофӣ! «3️⃣ График каш →»-ро пахш кунед ё боз чен кунед.`, true);
    } else {
      feedback(`Ченкунии ${n}: ${e.cols[0]} = ${fmt(x,1)}, ${e.cols[1]} = ${fmt(yMeas)}. Боқӣ ${5 - n} ченкунӣ.`);
    }
    updateHud();
  }

  // ---------- Қадами 3 ----------
  function drawGraph(){
    const g = ctx;
    const e = state.exp;
    g.clearRect(0, 0, CW, CH);
    const L = 50, R = 20, T = 30, B = 45;
    const pw = CW - L - R, ph = CH - T - B;
    const xMax = e.pMax * 1.05;
    const yMax = Math.max(...state.rows.map(r => r.y), e.f(e.pMax)) * 1.1;
    const X = x => L + (x / xMax) * pw;
    const Y = y => T + ph - (y / yMax) * ph;

    // Меҳварҳо
    g.strokeStyle = "#94a3b8"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(L, T); g.lineTo(L, T + ph); g.lineTo(L + pw, T + ph); g.stroke();
    // Шабака
    g.strokeStyle = "rgba(148,163,184,.2)"; g.lineWidth = 1;
    g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
    for(let i = 1; i <= 5; i++){
      const xv = xMax * i / 5, yv = yMax * i / 5;
      g.beginPath(); g.moveTo(X(xv), T); g.lineTo(X(xv), T + ph); g.stroke();
      g.beginPath(); g.moveTo(L, Y(yv)); g.lineTo(L + pw, Y(yv)); g.stroke();
      g.fillText(fmt(xv, 0), X(xv) - 8, T + ph + 14);
      g.fillText(fmt(yv, 1), 12, Y(yv) + 3);
    }
    g.font = "bold 12px Segoe UI"; g.fillStyle = "var(--gs-text)";
    g.fillText(e.graph.x, L + pw - 40, T + ph + 32);
    g.save(); g.translate(16, T + ph / 2); g.rotate(-Math.PI / 2);
    g.fillText(e.graph.y, -20, 0); g.restore();

    // Хатти назариявӣ
    g.strokeStyle = "rgba(34,211,238,.6)"; g.lineWidth = 2.5;
    g.setLineDash([6, 4]);
    g.beginPath();
    for(let x = 0; x <= xMax; x += xMax / 100){
      const y = e.f(x);
      x === 0 ? g.moveTo(X(x), Y(y)) : g.lineTo(X(x), Y(y));
    }
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#22d3ee"; g.font = "11px Segoe UI";
    g.fillText("назария: " + e.formula, L + 10, T + 14);

    // Нуқтаҳои ченкунӣ
    g.fillStyle = "#fde047"; g.strokeStyle = "#b45309"; g.lineWidth = 1.5;
    state.rows.forEach(r => {
      g.beginPath(); g.arc(X(r.x), Y(r.y), 5, 0, Math.PI * 2); g.fill(); g.stroke();
    });
  }

  // ---------- Қадами 4 ----------
  function renderConclusions(){
    const box = $("mjConcOpts");
    box.innerHTML = "";
    const opts = state.exp.concl.slice().sort(() => Math.random() - 0.5);
    opts.forEach(o => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = o.t;
      b.onclick = () => conclude(b, o);
      box.appendChild(b);
    });
    feedback("Нуқтаҳо ба хатти назариявӣ наздиканд? Хулосаи дурустро интихоб кунед!");
  }

  function conclude(btn, o){
    if(state.done) return;
    state.done = true;
    Array.from($("mjConcOpts").children).forEach(b => {
      b.disabled = true;
      if(b.textContent === state.exp.concl.find(x => x.ok).t) b.classList.add("good");
    });
    const ok = o.ok;
    if(ok){ global.OFAudio.pop(4); btn.classList.add("good"); }
    else { global.OFAudio.pop(1); btn.classList.add("bad"); }
    const score = (ok ? 60 : 25) + Math.min(30, state.rows.length * 4) + 10;
    feedback((ok ? "✅ " : "❌ ") + state.exp.expl, ok);
    setTimeout(() => {
      shell.finish({
        topic: "Муҳаққиқи ҷавон: " + state.exp.name,
        total: 1, correct: ok ? 1 : 0, wrong: ok ? 0 : 1, score,
        won: ok,
        tip: `Таҷриба: ${state.exp.formula}. Ченкуниҳо: ${state.rows.length}. ${state.exp.expl}`
      });
    }, 1600);
  }

  function tick(){}

  function reset(diff){
    state = {
      diff,
      step: 1, exp: null,
      rows: [], done: false
    };
    renderExpGrid();
    $("mjStatus").textContent = "🧑‍🔬 Омода аст";
    $("mjTheory").open = true;
    feedback("Таҷрибаеро интихоб кунед ва кори муҳаққиқро оғоз намоед!");
    goStep(1);
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("mjCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("mjParam").oninput = e => { $("mjParamVal").textContent = e.target.value + " " + (state.exp ? state.exp.pUnit : ""); };
    $("mjMeasureBtn").onclick = () => { global.OFAudio.unlock(); measure(); };
    $("mjToGraph").onclick = () => { global.OFAudio.click(); goStep(3); };
    $("mjToConc").onclick = () => { global.OFAudio.click(); renderConclusions(); goStep(4); };

    shell = global.OFLabShell.init({
      gameId: "muhaqqiq-javon",
      title: "Муҳаққиқи ҷавон",
      emoji: "🧑‍🔬",
      minGrade: 7, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
