(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const G = 9.8;

  let shell, sim, ctx, state;

  const GROUND_Y = 262;
  const TOP_Y = 40;
  const RUN_M = 30;              // м — паҳнои майдонча
  const PX_PER_M_Y = (GROUND_Y - TOP_Y) / 30; // miqyosi максимум 30 м
  const X0 = 60, X1 = 380;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  // Майдонча: h(u) = h0·(1−u²) — аз боло бо талвоса поён меравад
  function hAt(u){ return state.h0 * (1 - u * u); }
  function dsdu(u){
    const dx = RUN_M, dhdu = -2 * state.h0 * u;
    return Math.sqrt(dx * dx + dhdu * dhdu);
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // Майдонча (қисми қум)
    g.fillStyle = "#fde68a";
    g.beginPath();
    g.moveTo(X0, GROUND_Y);
    for(let u = 0; u <= 1; u += 0.05){
      g.lineTo(X0 + u * (X1 - X0), GROUND_Y - hAt(u) * PX_PER_M_Y);
    }
    g.lineTo(X1, GROUND_Y);
    g.closePath(); g.fill();
    g.strokeStyle = "#b45309"; g.lineWidth = 2.5;
    g.beginPath();
    for(let u = 0; u <= 1; u += 0.05){
      const x = X0 + u * (X1 - X0), y = GROUND_Y - hAt(u) * PX_PER_M_Y;
      if(u === 0) g.moveTo(x, y); else g.lineTo(x, y);
    }
    g.stroke();

    // Замин
    g.fillStyle = "#4b5563";
    g.fillRect(0, GROUND_Y, 440, 38);

    // нишонаи h0
    g.strokeStyle = "#2563eb"; g.setLineDash([4,4]); g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(X0, GROUND_Y - state.h0 * PX_PER_M_Y); g.lineTo(X0 + 34, GROUND_Y - state.h0 * PX_PER_M_Y); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#2563eb"; g.font = "bold 11px Segoe UI";
    g.fillText("h = " + fmt(state.h0,0) + " м", X0 - 42, GROUND_Y - state.h0 * PX_PER_M_Y + 4);

    // Тӯб
    const bx = X0 + state.u * (X1 - X0);
    const by = GROUND_Y - hAt(state.u) * PX_PER_M_Y - 11;
    const grad = g.createRadialGradient(bx - 4, by - 4, 3, bx, by, 13);
    grad.addColorStop(0, "#93c5fd");
    grad.addColorStop(1, "#1d4ed8");
    g.fillStyle = grad;
    g.beginPath(); g.arc(bx, by, 12, 0, Math.PI * 2); g.fill();
    if(state.running && state.v > 1){
      g.strokeStyle = "rgba(30,100,220,.5)"; g.lineWidth = 2;
      for(let i = 1; i <= 3; i++){
        g.beginPath(); g.moveTo(bx - 14 - i * 9, by); g.lineTo(bx - 22 - i * 9, by); g.stroke();
      }
    }

    // ---------- Диаграммаи энергия ----------
    const ex = 352, ey = 30, ew = 24, eh = 140;
    const E0 = state.m * G * state.h0;
    const Ep = state.m * G * hAt(state.u);
    const Ek = Math.max(0, E0 - Ep);
    g.font = "bold 11px Segoe UI"; g.fillStyle = "var(--gs-muted)";
    g.fillText("Eп", ex - 4, ey - 6);
    g.fillText("Eк", ex + 40, ey - 6);
    [[ex - 8, "#f59e0b", Ep / (E0 || 1)], [ex + 36, "#10b981", Ek / (E0 || 1)]].forEach(([x, c, fr]) => {
      g.fillStyle = "rgba(120,140,160,.15)";
      g.fillRect(x, ey, ew, eh);
      g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 1; g.strokeRect(x, ey, ew, eh);
      g.fillStyle = c;
      g.fillRect(x, ey + eh * (1 - fr), ew, eh * fr);
    });
    g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
    g.fillText(fmt(Ep,0) + " Ҷ", ex - 14, ey + eh + 13);
    g.fillText(fmt(Ek,0) + " Ҷ", ex + 30, ey + eh + 13);
    // ҷамъ
    g.font = "bold 11px Segoe UI";
    g.fillText("Eп+Eк = " + fmt(E0,0) + " Ҷ = доимӣ", ex - 30, ey + eh + 28);
  }

  function updateHud(){
    const Ep = state.m * G * hAt(state.u);
    const Ek = Math.max(0, state.m * G * (state.h0 - hAt(state.u)));
    $("ekEp").textContent = "Eп = " + fmt(Ep, 0) + " Ҷ";
    $("ekEk").textContent = "Eк = " + fmt(Ek, 0) + " Ҷ";
    $("ekV").textContent = "v = " + fmt(state.v, 1) + " м/с";
    $("ekHVal").textContent = fmt(state.h0,0) + " м";
    $("ekMVal").textContent = fmt(state.m,0) + " кг";
  }

  function feedback(txt, good){
    const f = $("ekFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    if(!state.running) return;
    const hCur = hAt(state.u);
    state.v = Math.sqrt(2 * G * Math.max(0, state.h0 - hCur));
    const dsduVal = dsdu(state.u);
    state.u += (state.v * dt) / dsduVal;
    if(state.u >= 1){
      state.u = 1;
      state.running = false;
      state.v = Math.sqrt(2 * G * state.h0);
      $("ekStatus").textContent = "🏁 Ба поён расид!";
      $("ekGoBtn").textContent = "🔄 Аз нав";
      global.OFAudio.pop(3);
      feedback(`Eп пурра ба Eк табдил ёфт: v = √(2·g·h) = ${fmt(state.v,1)} м/с. Диққат: v аз масса вобаста нест!`, true);
    }
    updateHud();
    render();
  }

  function record(){
    if(state.u < 1){ feedback("Аввал тӯбро то поён расонед!", false); return; }
    const n = $("ekMeasureBody").rows.length + 1;
    const Ep = state.m * G * state.h0;
    const v = Math.sqrt(2 * G * state.h0);
    $("ekMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${state.m}</td><td>${state.h0}</td><td>${fmt(Ep,0)}</td><td>${fmt(v,1)}</td></tr>`);
    global.OFAudio.click();
    feedback("Сабт шуд. Тавзеҳ: v поён аз m вобаста нест — санҷед!", true);
  }

  function buildQuiz(diff){
    const m = [2, 4, 5][rnd(0, 2)];
    const h = [5, 10, 20][rnd(0, 2)];
    const Ep = m * 10 * h;
    const qs = [
      {
        q: "Энергияи потенсиалии ҷисм бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("Eп = m·g·h", ["Eп = m·v²/2", "Eп = F·s"]),
        correct: "Eп = m·g·h"
      },
      {
        q: `Ҷисми массаи ${m} кг дар баландии ${h} м аст (g ≈ 10 м/с²). Eп чанд аст?`,
        opts: global.OFQuiz.optsWith(Ep + " Ҷ", [(Ep / 2) + " Ҷ", (Ep * 2) + " Ҷ", (m * h) + " Ҷ"]),
        correct: Ep + " Ҷ",
        expl: `Eп = m·g·h = ${m}·10·${h} = ${Ep} Ҷ`
      },
      {
        q: "Ҳангоми афтидани ҷисм аз баландӣ чӣ мушоҳида мешавад?",
        opts: global.OFQuiz.optsWith(
          "Eп кам ва Eк зиёд мешавад, ҷамъашон доимӣ",
          ["Ҳарду кам мешаванд", "Ҳарду зиёд мешаванд"]),
        correct: "Eп кам ва Eк зиёд мешавад, ҷамъашон доимӣ",
        expl: "Ин — қонуни бақои энергия."
      },
      {
        q: "Энергияи кинетикӣ бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("Eк = m·v²/2", ["Eк = m·g·h", "Eк = F/m"]),
        correct: "Eк = m·v²/2"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: `Ҷисм аз баландии 20 м меафтад (g ≈ 10 м/с²). Суръати он дар поён чанд аст?`,
        opts: global.OFQuiz.optsWith("20 м/с", ["10 м/с", "40 м/с", "200 м/с"]),
        correct: "20 м/с",
        expl: "v = √(2·g·h) = √(2·10·20) = √400 = 20 м/с"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Кори механикӣ бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("A = F·s", ["A = m·v", "A = F/t"]),
        correct: "A = F·s",
        expl: "A = F·s — кор дар Ҷоул чен мешавад."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("ekQuizCard").style.display = "";
    $("ekQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("ekQuizProg"), q: $("ekQuizQ"), opts: $("ekQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("ekMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Энергия ва кор (Eп = mgh, Eк = mv²/2)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Ҷамъи Eп+Eк доимӣ мемонад — инро дар диаграмма бинед." : "Офарин! Қонуни бақои энергияро мустаҳкам фаҳмидед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("ekQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "ekQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("ekControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      h0: Number($("ekH").value),
      m: Number($("ekM").value),
      u: 0, v: 0,
      running: false
    };
    $("ekGoBtn").textContent = "⬇️ Партофтан";
    $("ekRecordBtn").style.display = "";
    $("ekMeasureCard").style.display = "";
    $("ekMeasureBody").innerHTML = "";
    $("ekQuizCard").style.display = "none";
    const qb = $("ekQuizBtn"); if(qb) qb.remove();
    $("ekTheory").open = diff === "easy";
    $("ekStatus").textContent = "🎢 Омода аст";
    feedback("Баландӣ ва массаро интихоб кунед, пас тӯбро партофта, тағйирёбии энергияро бинед!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("ekCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("ekGoBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      sim.start();
      if(state.u >= 1){ reset(state.diff); return; }
      if(!state.running){
        // Қулла ҳамвор аст — тӯбро аз нуқтаи беҳаракатӣ каме пеш мебароем
        if(state.u < 0.03) state.u = 0.03;
        state.running = true;
        $("ekStatus").textContent = "🎢 Ҳаракат…";
        addQuizButton();
      }
    };
    $("ekH").oninput = e => { if(!state.running){ state.h0 = Number(e.target.value); updateHud(); render(); } };
    $("ekM").oninput = e => { if(!state.running){ state.m = Number(e.target.value); updateHud(); render(); } };
    $("ekRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "energiya-kor",
      title: "Энергия ва кор",
      emoji: "🎢",
      minGrade: 5, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p){ state && (state._wasRunning = state.running, state.running = false); } else if(state && state._wasRunning){ state.running = true; } }
    });
    shell.restart();
  });
})(window);
