(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const G = 9.8;
  const RHO_W = 1000; // кг/м³ — зичии об

  let shell, sim, ctx, state;

  // Зарф: x 60..330, поён y=280, сатҳи об y≈100
  const TANK_X = 60, TANK_W = 270, TANK_BOTTOM = 278, WATER_Y = 104;
  const OBJ_X = TANK_X + TANK_W / 2;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  function objSize(){ return 14 + state.V * 1.6; }        // радиуси ҷисм (px)
  function objMass(){ return state.rho * state.V / 1000; } // кг (V дар литр = дм³)
  function weight(){ return objMass() * G; }
  function archimedesFull(){ return RHO_W * G * state.V / 1000; }
  function floats(){ return state.rho < RHO_W; }
  function submergedFrac(){ return Math.min(1, state.rho / RHO_W); }
  function faNow(){
    if(state.phase !== "in" && state.phase !== "done") return 0;
    if(floats()) return archimedesFull() * submergedFrac();
    return archimedesFull();
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // Зарф
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(TANK_X, 40); g.lineTo(TANK_X, TANK_BOTTOM);
    g.lineTo(TANK_X + TANK_W, TANK_BOTTOM); g.lineTo(TANK_X + TANK_W, 40);
    g.stroke();

    // Об
    const wave = Math.sin(state.animT * 2) * 2;
    g.fillStyle = "rgba(56,189,248,.45)";
    g.beginPath();
    g.moveTo(TANK_X, WATER_Y);
    for(let x = TANK_X; x <= TANK_X + TANK_W; x += 10){
      g.lineTo(x, WATER_Y + Math.sin(x / 30 + state.animT * 2) * 3);
    }
    g.lineTo(TANK_X + TANK_W, TANK_BOTTOM); g.lineTo(TANK_X, TANK_BOTTOM);
    g.closePath(); g.fill();
    g.fillStyle = "rgba(56,189,248,.9)"; g.font = "11px Segoe UI";
    g.fillText("об ρ = 1000 кг/м³", TANK_X + 8, WATER_Y + 18);

    // Меъёри амиқӣ (фишори моеъ)
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(TANK_X + TANK_W + 8, WATER_Y); g.lineTo(TANK_X + TANK_W + 8, TANK_BOTTOM); g.stroke();
    const depth = (TANK_BOTTOM - WATER_Y) / 174 * 2; // ~2 м чуқурӣ барои намоиш
    const pBottom = RHO_W * G * depth;
    g.fillStyle = "var(--gs-muted)"; g.font = "10.5px Segoe UI";
    g.fillText("h ≈ " + fmt(depth, 1) + " м", TANK_X + TANK_W + 14, WATER_Y + 10);
    g.fillText("p = ρgh ≈ " + fmt(pBottom / 1000, 1) + " кПа", TANK_X + TANK_W + 14, TANK_BOTTOM - 4);

    // Ҷисм
    const r = objSize();
    const oy = state.y;
    const color = state.rho < RHO_W ? "#f59e0b" : "#64748b";
    g.fillStyle = color;
    g.beginPath(); g.roundRect ? g.roundRect(OBJ_X - r, oy - r, r * 2, r * 2, 6) : g.rect(OBJ_X - r, oy - r, r * 2, r * 2);
    g.fill();
    g.strokeStyle = "rgba(0,0,0,.35)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 10px Segoe UI";
    g.fillText(state.rho + "", OBJ_X - 16, oy + 3);

    // Векторҳо
    if(state.phase === "in" || state.phase === "done"){
      const P = weight(), Fa = faNow();
      const sc = 3.2;
      // P — поён
      g.strokeStyle = "#dc2626"; g.fillStyle = "#dc2626"; g.lineWidth = 3;
      const pLen = Math.min(60, P * sc / 10);
      g.beginPath(); g.moveTo(OBJ_X - r - 16, oy - pLen / 2); g.lineTo(OBJ_X - r - 16, oy + pLen / 2); g.stroke();
      g.beginPath(); g.moveTo(OBJ_X - r - 16, oy + pLen / 2); g.lineTo(OBJ_X - r - 21, oy + pLen / 2 - 7); g.lineTo(OBJ_X - r - 11, oy + pLen / 2 - 7); g.closePath(); g.fill();
      g.font = "bold 11px Segoe UI";
      g.fillText("P = " + fmt(P,0) + " Н", OBJ_X - r - 60, oy - pLen / 2 - 4);
      // Fₐ — боло
      g.strokeStyle = "#10b981"; g.fillStyle = "#10b981";
      const fLen = Math.min(60, Fa * sc / 10);
      g.beginPath(); g.moveTo(OBJ_X + r + 16, oy + fLen / 2); g.lineTo(OBJ_X + r + 16, oy - fLen / 2); g.stroke();
      g.beginPath(); g.moveTo(OBJ_X + r + 16, oy - fLen / 2); g.lineTo(OBJ_X + r + 11, oy - fLen / 2 + 7); g.lineTo(OBJ_X + r + 21, oy - fLen / 2 + 7); g.closePath(); g.fill();
      g.fillText("Fₐ = " + fmt(Fa,0) + " Н", OBJ_X + r + 24, oy - fLen / 2 - 4);
    }
  }

  function updateHud(){
    $("fmFa").textContent = "Fₐ = " + fmt(faNow(), 0) + " Н";
    $("fmP").textContent = "P = " + fmt(weight(), 0) + " Н";
    const st = state.phase === "done" ? (floats() ? "🛟 Шино кард" : "⚓ Ғарқ шуд")
      : state.phase === "in" ? "💦 Дар об…"
      : "—";
    $("fmState").textContent = st;
    $("fmRhoVal").textContent = state.rho + " кг/м³";
    $("fmVVal").textContent = state.V + " л";
  }

  function feedback(txt, good){
    const f = $("fmFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function targetY(){
    const r = objSize();
    if(floats()){
      const sub = submergedFrac();
      return WATER_Y + r * 2 * sub - r; // қисми ғарқшуда дар об
    }
    return TANK_BOTTOM - r - 2;
  }

  function tick(dt){
    state.animT += dt;
    if(state.phase === "drop"){
      state.vy += 400 * dt;
      state.y += state.vy * dt;
      if(state.y + objSize() >= WATER_Y + 4){
        state.phase = "in";
        state.vy = Math.max(20, state.vy * 0.25);
      }
    } else if(state.phase === "in"){
      const ty = targetY();
      state.y += (ty - state.y) * Math.min(1, dt * 2.2);
      if(Math.abs(ty - state.y) < 0.6){
        state.y = ty;
        state.phase = "done";
        global.OFAudio.pop(2);
        if(floats()){
          feedback(`Ҷисм шино кард! ρ ҷисм (${state.rho}) < ρ об (${RHO_W}). Қисми ғарқшуда ≈ ${fmt(submergedFrac()*100,0)}%.`, true);
        } else {
          feedback(`Ҷисм ғарқ шуд! ρ ҷисм (${state.rho}) > ρ об (${RHO_W}). P = ${fmt(weight(),0)} Н > Fₐ = ${fmt(faNow(),0)} Н.`, true);
        }
        $("fmStatus").textContent = floats() ? "🛟 Шино кард" : "⚓ Ғарқ шуд";
        $("fmDropBtn").textContent = "🔄 Аз нав";
      }
    }
    updateHud();
    render();
  }

  function record(){
    if(state.phase !== "done"){ feedback("Аввал ҷисмро ба об партоед ва натиҷаро интизор шавед!", false); return; }
    const n = $("fmMeasureBody").rows.length + 1;
    $("fmMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${state.rho}</td><td>${state.V}</td><td>${fmt(weight(),0)}</td><td>${fmt(faNow(),0)}</td><td>${floats() ? "шино" : "ғарқ"}</td></tr>`);
    global.OFAudio.click();
    feedback("Сабт шуд. Зичии гуногунро санҷед — кадом ҳад шиновар ва ғарқшавиро ҷудо мекунад?", true);
  }

  function buildQuiz(diff){
    const V = [2, 5, 10][rnd(0, 2)];
    const Fa = RHO_W * 10 * V / 1000;
    const rho = [400, 800, 1200][rnd(0, 2)];
    const qs = [
      {
        q: "Қувваи Архимед бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("Fₐ = ρ·g·V", ["Fₐ = m·g", "Fₐ = p·S"]),
        correct: "Fₐ = ρ·g·V"
      },
      {
        q: `Ҷисми бо ҳаҷми ${V} литр пурра дар об ғарқ шудааст. Fₐ чанд аст? (ρоб = 1000 кг/м³, g ≈ 10)`,
        opts: global.OFQuiz.optsWith(fmt(Fa, 0) + " Н", [fmt(Fa * 2, 0) + " Н", fmt(Fa / 10, 0) + " Н", fmt(Fa + 50, 0) + " Н"]),
        correct: fmt(Fa, 0) + " Н",
        expl: `Fₐ = 1000·10·0,0${V < 10 ? "0" : ""}${V} = ${fmt(Fa,0)} Н`
      },
      {
        q: `Зичии ҷисм ${rho} кг/м³ аст. Дар об (ρ = 1000 кг/м³) чӣ мешавад?`,
        opts: global.OFQuiz.optsWith(rho < 1000 ? "Шино мекунад" : "Ғарқ мешавад",
          [rho < 1000 ? "Ғарқ мешавад" : "Шино мекунад", "Дар ҳаво овезон мемонад"]),
        correct: rho < 1000 ? "Шино мекунад" : "Ғарқ мешавад"
      },
      {
        q: "Фишори моеъ дар чуқурии h бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("p = ρ·g·h", ["p = F·S", "p = m·a"]),
        correct: "p = ρ·g·h"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Бо чуқур шудан дар об фишор чӣ мешавад?",
        opts: global.OFQuiz.optsWith("Мутаносиби мустақим зиёд мешавад", ["Кам мешавад", "Тағйир намекунад"]),
        correct: "Мутаносиби мустақим зиёд мешавад"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Қонуни Паскал чӣ мегӯяд?",
        opts: global.OFQuiz.optsWith(
          "Фишор дар моеъ ба ҳамаи самтҳо якхела мерасад",
          ["Фишор танҳо ба поён мерасонад", "Фишор танҳо дар сатҳ амал мекунад"]),
        correct: "Фишор дар моеъ ба ҳамаи самтҳо якхела мерасад"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("fmQuizCard").style.display = "";
    $("fmQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("fmQuizProg"), q: $("fmQuizQ"), opts: $("fmQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("fmMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Фишор ва моеъҳо (Fₐ = ρgV)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Шиноварӣ/ғарқшавӣ аз муқоисаи зичӣ муайян мешавад." : "Офарин! Ҳадди шиноварӣ ρ = 1000 кг/м³ аст."
        });
      }
    });
  }

  function addQuizButton(){
    if($("fmQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "fmQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("fmControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      rho: Number($("fmRho").value),
      V: Number($("fmV").value),
      y: 40, vy: 0,
      phase: "idle", // idle → drop → in → done
      animT: 0
    };
    $("fmDropBtn").textContent = "⬇️ Ба об парто";
    $("fmRecordBtn").style.display = "";
    $("fmMeasureCard").style.display = "";
    $("fmMeasureBody").innerHTML = "";
    $("fmQuizCard").style.display = "none";
    const qb = $("fmQuizBtn"); if(qb) qb.remove();
    $("fmTheory").open = diff === "easy";
    $("fmStatus").textContent = "🌊 Омода аст";
    feedback("Зичӣ ва ҳаҷми ҷисмро интихоб кунед, пас онро ба об партоед — шино мешавад ё ғарқ?");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("fmCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("fmDropBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.phase === "done"){ reset(state.diff); return; }
      if(state.phase === "idle"){
        state.phase = "drop";
        $("fmStatus").textContent = "⬇️ Афтиш…";
        addQuizButton();
      }
    };
    $("fmRho").oninput = e => { if(state.phase === "idle"){ state.rho = Number(e.target.value); updateHud(); render(); } };
    $("fmV").oninput = e => { if(state.phase === "idle"){ state.V = Number(e.target.value); updateHud(); render(); } };
    $("fmRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "fishor-moe",
      title: "Озмоишгоҳи фишор ва моеъҳо",
      emoji: "🌊",
      minGrade: 5, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { /* тик идома дорад — танҳо аниматсияи эҳтиётӣ */ }
    });
    shell.restart();
  });
})(window);
