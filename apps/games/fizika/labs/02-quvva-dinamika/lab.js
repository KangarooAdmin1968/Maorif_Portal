(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const G = 9.8;

  let shell, sim, ctx, state;

  if(typeof CanvasRenderingContext2D !== "undefined" && !CanvasRenderingContext2D.prototype.roundRect){
    CanvasRenderingContext2D.prototype.roundRect = function(x, y, w, h, r){
      r = Math.min(r || 0, w / 2, h / 2);
      this.moveTo(x + r, y);
      this.arcTo(x + w, y, x + w, y + h, r);
      this.arcTo(x + w, y + h, x, y + h, r);
      this.arcTo(x, y + h, x, y, r);
      this.arcTo(x, y, x + w, y, r);
      this.closePath();
      return this;
    };
  }

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  function frictionForce(){
    return state.mu * state.m * G;
  }
  function netForce(){
    const f = frictionForce();
    if(state.F <= f && state.v <= 0) return 0;
    return Math.max(0, state.F - f);
  }
  function accel(){
    return netForce() / state.m;
  }

  function arrow(g, x, y, len, color, dir, label){
    if(len < 4) return;
    const x2 = x + len * dir;
    g.strokeStyle = color; g.fillStyle = color; g.lineWidth = 3.5;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x2, y); g.stroke();
    g.beginPath();
    g.moveTo(x2, y);
    g.lineTo(x2 - 9 * dir, y - 5);
    g.lineTo(x2 - 9 * dir, y + 5);
    g.closePath(); g.fill();
    g.font = "bold 11px Segoe UI";
    g.fillText(label, dir > 0 ? x2 - 8 : x2 - label.length * 6, y - 8);
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // Замин
    const gy = 220;
    g.fillStyle = state.mu === 0 ? "#dbeafe" : (state.mu === 0.1 ? "#d1fae5" : "#fde68a");
    g.fillRect(0, gy, 440, 80);
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(0, gy); g.lineTo(440, gy); g.stroke();
    g.fillStyle = "var(--gs-muted)"; g.font = "12px Segoe UI";
    const surfName = state.mu === 0 ? "Ях — соиш нест" : (state.mu === 0.1 ? "Сатҳи ҳамвор (μ=0,1)" : "Сатҳи дағғал (μ=0,3)");
    g.fillText(surfName, 12, gy + 18);

    // Қуттӣ
    const bx = state.x;
    g.fillStyle = "#92400e";
    g.beginPath(); g.roundRect(bx, gy - 44, 56, 44, 6); g.fill();
    g.fillStyle = "#fde68a"; g.font = "bold 13px Segoe UI";
    g.fillText("m = " + state.m + " кг", bx + 4, gy - 20);

    // Векторҳои қувва
    const scale = 1.6; // px барои 1 Н
    const cy = gy - 66;
    arrow(g, bx + 56, cy, state.F * scale, "#2563eb", 1, "F = " + fmt(state.F, 0) + " Н");
    const fr = state.F > 0 || state.v > 0 ? frictionForce() : 0;
    arrow(g, bx, cy + 20, fr * scale, "#dc2626", -1, "Fсоиш = " + fmt(fr, 0) + " Н");

    // Нишонаҳои боло
    g.fillStyle = "var(--gs-muted)"; g.font = "12px Segoe UI";
    g.fillText("Fҳ = F − Fсоиш = " + fmt(netForce(), 1) + " Н", 12, 30);
    g.fillText("a = Fҳ / m = " + fmt(accel(), 2) + " м/с²", 12, 48);

    // Оғози роҳ
    g.strokeStyle = "#10b981"; g.lineWidth = 2; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(state.x0 + 56, gy - 60); g.lineTo(state.x0 + 56, gy + 4); g.stroke();
    g.setLineDash([]);
  }

  function updateHud(){
    $("qdA").textContent = "a = " + fmt(accel(), 2) + " м/с²";
    $("qdV").textContent = "v = " + fmt(state.v, 1) + " м/с";
    $("qdS").textContent = "s = " + fmt(state.s, 0) + " м";
    $("qdFVal").textContent = state.F + " Н";
    $("qdMVal").textContent = state.m + " кг";
  }

  function feedback(txt, good){
    const f = $("qdFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  const PX_PER_M = 4;
  const X_MAX = 360;

  function tick(dt){
    if(!state.pushing) return;
    const a = accel();
    if(a > 0){
      state.v += a * dt;
      state.s += state.v * dt;
      state.x = state.x0 + state.s * PX_PER_M;
      if(state.x > X_MAX){
        state.x = X_MAX;
        state.pushing = false;
        state.v = 0;
        $("qdPushBtn").textContent = "🔄 Аз нав";
        $("qdStatus").textContent = "🏁 Ба канори майдон расид";
        feedback(`Ҳаракат тамом: a = ${fmt(a,2)} м/с², масофа = ${fmt(state.s,0)} м. Тафтиш кунед: агар F-ро ду баробар кунед, a низ ду баробар мешавад!`, true);
      }
    } else {
      state.pushing = false;
      $("qdStatus").textContent = "🧱 Ҷисм ҷойи худ монд";
      feedback(`Қувваи соиш (Fсоиш = ${fmt(frictionForce(),0)} Н) аз F (${fmt(state.F,0)} Н) калонтар аст — ҷисм наҷунбид! F-ро зиёд кунед.`, false);
    }
    updateHud();
    render();
  }

  function record(){
    if(state.s <= 0 && !state.pushing){ feedback("Аввал ҷисмро ҳаракат диҳед!", false); return; }
    const n = $("qdMeasureBody").rows.length + 1;
    $("qdMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${state.F}</td><td>${state.m}</td><td>${fmt(state.mu,1)}</td><td>${fmt(accel(),2)}</td></tr>`);
    global.OFAudio.click();
    feedback(`Сабт шуд: a = Fҳ/m = ${fmt(netForce(),1)}/${state.m} = ${fmt(accel(),2)} м/с²`, true);
  }

  function buildQuiz(diff){
    const m = [2, 3, 4, 5][rnd(0, 3)];
    const a = [2, 3, 4][rnd(0, 2)];
    const F = m * a;
    const qs = [
      {
        q: `Ба ҷисми массаи ${m} кг қувваи ${F} Н таъсир мерасонад (бе соиш). Шитоб чанд аст?`,
        opts: global.OFQuiz.optsWith(a + " м/с²", [(a * 2) + " м/с²", (F - m) + " м/с²", (m / a) + " м/с²"]),
        correct: a + " м/с²",
        expl: `a = F/m = ${F}/${m} = ${a} м/с²`
      },
      {
        q: "Агар массаро ду баробар кунем (F доимӣ), шитоб чӣ мешавад?",
        opts: global.OFQuiz.optsWith("Ду баробар кам мешавад", ["Ду баробар зиёд мешавад", "Тағйир намекунад"]),
        correct: "Ду баробар кам мешавад",
        expl: "a = F/m — шитоб бо масса баръакс мутаносиб аст."
      },
      {
        q: "Қувваи соиш ба ҳаракати ҷисм чӣ таъсир мерасонад?",
        opts: global.OFQuiz.optsWith("Ҳаракатро суст ё манъ мекунад", ["Ҳаракатро тез мекунад", "Ҳеҷ таъсир надорад"]),
        correct: "Ҳаракатро суст ё манъ мекунад"
      },
      {
        q: "Қонуни аввали Нютон (қонуни инерсия) чӣ мегӯяд?",
        opts: global.OFQuiz.optsWith(
          "Ҷисм ҳолати оромӣ ё ҳаракати якнавохтро ҳифз мекунад, агар қувва таъсир накунад",
          ["Ҳар ҷисм бе қувва фавран мемонад", "Ҳар қувва шитоби якхела месозад"]),
        correct: "Ҷисм ҳолати оромӣ ё ҳаракати якнавохтро ҳифз мекунад, агар қувва таъсир накунад"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: `F = ${F + 10} Н, m = ${m} кг, Fсоиш = 10 Н. Шитоб чанд аст?`,
        opts: global.OFQuiz.optsWith(fmt((F) / m, 1) + " м/с²", [fmt((F + 10) / m, 1) + " м/с²", fmt((F - 10) / m, 1) + " м/с²"]),
        correct: fmt((F) / m, 1) + " м/с²",
        expl: `a = (F − Fсоиш)/m = ${F}/${m} = ${fmt(F/m,1)} м/с²`
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Қонуни сеюми Нютон чӣ мегӯяд?",
        opts: global.OFQuiz.optsWith(
          "Ҳар амал муқобил ва баробари муқобиламал дорад",
          ["Ҳар қувва бо масса мутаносиб аст", "Ҳар амал бе муқобиламал мемонад"]),
        correct: "Ҳар амал муқобил ва баробари муқобиламал дорад"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("qdQuizCard").style.display = "";
    $("qdQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("qdQuizProg"),
      q: $("qdQuizQ"),
      opts: $("qdQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("qdMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Қувва ва ҳаракат (F = m·a)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "a = Fҳ/m — аввал қувваи ҳосилбахшро (F − Fсоиш) ҳисоб кунед." : "Офарин! Сатҳҳои гуногунро бо соиш муқоиса кунед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("qdQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "qdQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("qdControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      F: Number($("qdF").value),
      m: Number($("qdM").value),
      mu: diff === "easy" ? 0 : Number($("qdMu").value),
      x0: 40, x: 40, s: 0, v: 0,
      pushing: false
    };
    $("qdPushBtn").textContent = "👋 Тела деҳ";
    $("qdRecordBtn").style.display = "";
    $("qdMeasureCard").style.display = "";
    $("qdMeasureBody").innerHTML = "";
    $("qdQuizCard").style.display = "none";
    $("qdMuLbl").style.display = diff === "easy" ? "none" : "";
    $("qdMu").style.display = diff === "easy" ? "none" : "";
    const qb = $("qdQuizBtn"); if(qb) qb.remove();
    $("qdTheory").open = diff === "easy";
    $("qdStatus").textContent = "🧱 Омода аст";
    feedback(diff === "easy"
      ? "Қувва ва массаро интихоб кунед, пас «👋 Тела деҳ»-ро пахш намоед!"
      : "Сатҳро низ интихоб кунед — соиш ҳаракатро душвортар мекунад!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("qdCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("qdPushBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.x >= X_MAX || (state.pushing === false && state.s > 0 && state.v === 0 && accel() === 0)){
        reset(state.diff);
        return;
      }
      state.pushing = true;
      $("qdStatus").textContent = "💨 Ҳаракат…";
      addQuizButton();
    };
    $("qdF").oninput = e => { state.F = Number(e.target.value); updateHud(); render(); };
    $("qdM").oninput = e => { state.m = Number(e.target.value); updateHud(); render(); };
    $("qdMu").onchange = e => { state.mu = Number(e.target.value); updateHud(); render(); };
    $("qdRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "quvva-dinamika",
      title: "Қувва ва ҳаракат",
      emoji: "🏋️",
      minGrade: 5, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p){ state && (state._wasPushing = state.pushing, state.pushing = false); } else if(state && state._wasPushing){ state.pushing = true; } }
    });
    shell.restart();
  });
})(window);
