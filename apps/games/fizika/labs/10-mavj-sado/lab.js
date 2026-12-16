(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 300, MID = 150;
  const V_WAVE = 200; // суръати мавҷ (м/с, шартӣ)

  let shell, sim, ctx, state;
  let osc = null, audioCtx = null;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  function lambda(){ return V_WAVE / state.nu; }
  function period(){ return 1 / state.nu; }
  // λ дар экран: 200 м ↔ 220 px
  function lambdaPx(){ return lambda() * 1.1; }
  function waveY(x, t){
    const k = 2 * Math.PI / lambdaPx();
    const w = 2 * Math.PI * state.nu;
    return MID - state.A * Math.sin(k * x - w * t);
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, CW, CH);

    // Меҳвари миёна
    g.strokeStyle = "rgba(148,163,184,.4)"; g.lineWidth = 1;
    g.setLineDash([4, 4]);
    g.beginPath(); g.moveTo(10, MID); g.lineTo(CW - 10, MID); g.stroke();
    g.setLineDash([]);

    // Мавҷ
    g.strokeStyle = "#5eead4"; g.lineWidth = 3;
    g.beginPath();
    for(let x = 10; x <= CW - 10; x += 3){
      const y = waveY(x, state.animT);
      x === 10 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();

    // Нуқтаҳои зарф — танҳо боло-поён (ҳаракати интиқолӣ нест!)
    g.fillStyle = "#4ade80";
    for(let x = 40; x <= CW - 40; x += 55){
      const y = waveY(x, state.animT);
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }

    // λ нишонгузорӣ: аз як қулла то қуллаи дигар
    const k = lambdaPx();
    const x0 = (state.animT * state.nu * lambdaPx()) % k; // ҷойи қуллаи ҷорӣ
    const xc = 10 + ((x0 - 10) % k + k) % k;
    const xc2 = xc + k;
    if(xc2 <= CW - 10){
      g.strokeStyle = "#fde047"; g.lineWidth = 1.5;
      g.setLineDash([3, 3]);
      [xc, xc2].forEach(x => {
        g.beginPath(); g.moveTo(x, MID - state.A - 12); g.lineTo(x, MID - state.A - 40); g.stroke();
      });
      g.setLineDash([]);
      g.beginPath(); g.moveTo(xc, MID - state.A - 34); g.lineTo(xc2, MID - state.A - 34); g.stroke();
      g.fillStyle = "#fde047"; g.font = "bold 13px Segoe UI";
      g.fillText("λ = " + fmt(lambda(), 0) + " м", xc + k / 2 - 30, MID - state.A - 44);
    }

    // A нишонгузорӣ
    g.strokeStyle = "#f97316"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(18, MID); g.lineTo(18, MID - state.A); g.stroke();
    g.fillStyle = "#f97316"; g.font = "12px Segoe UI";
    g.fillText("A", 22, MID - state.A / 2);

    // Манбаъ (динамик)
    g.fillStyle = "#14b8a6"; g.font = "22px Segoe UI";
    g.fillText("🔊", 4, 40);
    if(state.running){
      g.font = "11px Segoe UI"; g.fillStyle = "var(--gs-muted)";
      g.fillText("манбаъ", 6, 52);
    }
  }

  function updateHud(){
    $("msNu").textContent = "ν = " + fmt(state.nu, 1) + " Гс";
    $("msLambda").textContent = "λ = " + fmt(lambda(), 0) + " м";
    $("msT").textContent = "T = " + fmt(period(), 2) + " с";
    $("msNuVal").textContent = fmt(state.nu, 1) + " Гс";
    $("msAVal").textContent = String(state.A);
  }

  function feedback(txt, good){
    const f = $("msFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    if(state.running) state.animT += dt;
    updateHud();
    render();
  }

  function record(){
    const n = $("msMeasureBody").rows.length + 1;
    $("msMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(state.nu,1)}</td><td>${state.A}</td><td>${fmt(lambda(),0)}</td><td>${fmt(period(),2)}</td><td>${fmt(lambda()*state.nu,0)}</td></tr>`);
    global.OFAudio.click();
    feedback("Сабт шуд: v = λ·ν ҳамеша " + V_WAVE + " м/с мемонад — басомад зиёд → λ хурд!", true);
  }

  function playSound(){
    global.OFAudio.unlock();
    try{
      if(!audioCtx) audioCtx = new (global.AudioContext || global.webkitAudioContext)();
      if(osc){ osc.stop(); osc.disconnect(); osc = null; }
      if(state.soundOn){
        state.soundOn = false;
        $("msSoundBtn").style.opacity = ".55";
        return;
      }
      osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      gain.gain.value = 0.08;
      osc.type = "sine";
      osc.frequency.value = 150 + state.nu * 60; // шоҳроҳи шунавоӣ
      osc.connect(gain); gain.connect(audioCtx.destination);
      osc.start();
      state.soundOn = true;
      $("msSoundBtn").style.opacity = "1";
      feedback("Садо: ҳар чӣ ν бештар, товус бартар (туноктар). Муқоиса кунед!", true);
    }catch(e){
      feedback("Садо дар ин браузер дастрас нест.", false);
    }
  }

  function buildQuiz(diff){
    const nu = [1, 2, 4][rnd(0, 2)];
    const lam = Math.round(V_WAVE / nu);
    const qs = [
      {
        q: "Суръати мавҷ бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("v = λ·ν", ["v = λ/ν", "v = A·ν", "v = λ·T"]),
        correct: "v = λ·ν"
      },
      {
        q: `Агар ν = ${nu} Гс ва λ = ${lam} м бошад, суръати мавҷ чанд аст?`,
        opts: global.OFQuiz.optsWith(lam * nu + " м/с", [(lam + nu) + " м/с", Math.round(lam / nu) + " м/с", lam * nu * 2 + " м/с"]),
        correct: lam * nu + " м/с",
        expl: `v = λ·ν = ${lam}·${nu} = ${lam * nu} м/с`
      },
      {
        q: "Даври мавҷ (T) чист?",
        opts: global.OFQuiz.optsWith("Вақти як ларзиши пурра (T = 1/ν)", ["Дарозии мавҷ", "Баландии мавҷ"]),
        correct: "Вақти як ларзиши пурра (T = 1/ν)"
      },
      {
        q: "Нуқтаҳои мавҷи афтида (сабз) чӣ тавр ҳаракат мекунанд?",
        opts: global.OFQuiz.optsWith("Танҳо боло-поён, дар ҷояшон", ["Бо мавҷ пеш мераванд", "Доир мезананд"]),
        correct: "Танҳо боло-поён, дар ҷояшон"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Басомади баланди садо (товуси тунок) чӣ маъно дорад?",
        opts: global.OFQuiz.optsWith("ν калон — ларзишҳо зуд-зуд", ["ν хурд", "A калон"]),
        correct: "ν калон — ларзишҳо зуд-зуд"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Агар суръати садо 340 м/с ва λ = 1,7 м бошад, ν чанд аст?",
        opts: global.OFQuiz.optsWith("200 Гс", ["170 Гс", "340 Гс", "0,005 Гс"]),
        correct: "200 Гс",
        expl: "ν = v/λ = 340/1,7 = 200 Гс"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("msQuizCard").style.display = "";
    $("msQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("msQuizProg"), q: $("msQuizQ"), opts: $("msQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("msMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Мавҷ ва садо (v = λν)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "v = λ·ν — басомад зиёд → λ хурд!" : "Офарин! Амплитуда ва басомад мустақиланд."
        });
      }
    });
  }

  function addQuizButton(){
    if($("msQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "msQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("msControls").appendChild(b);
  }

  function reset(diff){
    if(osc){ try{ osc.stop(); osc.disconnect(); }catch(e){} osc = null; }
    state = {
      diff,
      nu: Number($("msNuSlider").value),
      A: Number($("msA").value),
      running: false,
      soundOn: false,
      animT: 0
    };
    $("msRunBtn").textContent = "▶ Оғоз";
    $("msSoundBtn").style.opacity = ".55";
    $("msRecordBtn").style.display = "";
    $("msMeasureCard").style.display = "";
    $("msMeasureBody").innerHTML = "";
    $("msQuizCard").style.display = "none";
    const qb = $("msQuizBtn"); if(qb) qb.remove();
    $("msTheory").open = diff === "easy";
    $("msStatus").textContent = "🔊 Омода аст";
    feedback("«▶ Оғоз»-ро пахш кунед — мавҷ ҳаракат мекунад! Басомад ва амплитударо тағйир диҳед. Тугмаи 🔊 садои мувофиқро месозад.");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("msCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("msRunBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      state.running = !state.running;
      $("msRunBtn").textContent = state.running ? "⏸ Таваққуф" : "▶ Оғоз";
      $("msStatus").textContent = state.running ? "🌊 Мавҷ меравад…" : "⏸ Ором аст";
      if(state.running) addQuizButton();
    };
    $("msSoundBtn").onclick = playSound;
    $("msNuSlider").oninput = e => {
      state.nu = Number(e.target.value);
      if(osc) osc.frequency.value = 150 + state.nu * 60;
      updateHud(); render();
    };
    $("msA").oninput = e => { state.A = Number(e.target.value); updateHud(); render(); };
    $("msRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "mavj-sado",
      title: "Мавҷ ва садо",
      emoji: "🔊",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(osc && p){ osc.stop(); osc.disconnect(); osc = null; state.soundOn = false; $("msSoundBtn").style.opacity = ".55"; } }
    });
    shell.restart();
  });
})(window);
