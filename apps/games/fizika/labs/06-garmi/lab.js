(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const C_WATER = 4200; // Ҷ/(кг·°C)
  const T0 = 20, T_BOIL = 100;
  const TIME_ACCEL = 15;  // 1 с воқеӣ = 15 с симулятсия

  let shell, sim, ctx, state;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  function tempColor(t){
    // 20°C → кабуд, 100°C → сурх
    const f = Math.min(1, Math.max(0, (t - T0) / (T_BOIL - T0)));
    const r = Math.round(56 + f * 180);
    const b = Math.round(248 - f * 160);
    return `rgb(${r},${Math.round(140 - f * 60)},${b})`;
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // Коса
    const bx = 100, bw = 150, bb = 250, bt = 110;
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 3;
    g.beginPath();
    g.moveTo(bx, bt); g.lineTo(bx + 12, bb);
    g.lineTo(bx + bw - 12, bb); g.lineTo(bx + bw, bt);
    g.stroke();

    // Об
    const wy = bt + 24, wh = bb - wy - 8;
    g.fillStyle = tempColor(state.T);
    g.globalAlpha = 0.85;
    g.beginPath();
    g.moveTo(bx + 4, wy);
    for(let x = bx + 4; x <= bx + bw - 4; x += 10){
      g.lineTo(x, wy + Math.sin(x / 25 + state.animT * (state.heating ? 4 : 1)) * 2.5);
    }
    g.lineTo(bx + bw - 4, bb - 8); g.lineTo(bx + 4, bb - 8);
    g.closePath(); g.fill();
    g.globalAlpha = 1;

    // Ҳабобҳо ҳангоми ҷӯшиш
    if(state.T >= T_BOIL - 0.5){
      g.fillStyle = "rgba(255,255,255,.8)";
      for(let i = 0; i < 10; i++){
        const bubX = bx + 20 + ((i * 37 + state.animT * 40 * (i % 3 + 1)) % (bw - 40));
        const bubY = bb - 12 - ((state.animT * (20 + i * 7)) % (wh - 14));
        g.beginPath(); g.arc(bubX, bubY, 2 + (i % 3), 0, Math.PI * 2); g.fill();
      }
      g.fillStyle = "#dc2626"; g.font = "bold 12px Segoe UI";
      g.fillText("ҶӮШИШ — 100 °C", bx + 34, bt - 8);
    }

    // Аланга
    if(state.heating){
      for(let i = 0; i < 5; i++){
        const fx = bx + 25 + i * 24;
        const fh = 18 + Math.sin(state.animT * 9 + i * 1.7) * 6;
        g.fillStyle = i % 2 ? "#f97316" : "#fbbf24";
        g.beginPath();
        g.moveTo(fx - 8, bb + 26);
        g.quadraticCurveTo(fx, bb + 26 - fh - 14, fx + 8, bb + 26);
        g.closePath(); g.fill();
      }
      g.fillStyle = "#6b7280";
      g.fillRect(bx + 8, bb + 26, bw - 16, 10);
    } else {
      g.fillStyle = "#9ca3af";
      g.fillRect(bx + 8, bb + 26, bw - 16, 10);
    }

    // Термометр
    const tx = 330, ty0 = 60, ty1 = 250;
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 2.5;
    g.beginPath(); g.roundRect ? g.roundRect(tx - 7, ty0, 14, ty1 - ty0, 7) : g.rect(tx - 7, ty0, 14, ty1 - ty0);
    g.stroke();
    const tFrac = Math.min(1, Math.max(0, (state.T - 0) / 100));
    const mh = (ty1 - ty0 - 10) * tFrac;
    g.fillStyle = "#dc2626";
    g.fillRect(tx - 4, ty1 - 8 - mh, 8, mh);
    g.beginPath(); g.arc(tx, ty1 + 12, 11, 0, Math.PI * 2); g.fill();
    for(let t = 0; t <= 100; t += 25){
      const yy = ty1 - 8 - (ty1 - ty0 - 10) * (t / 100);
      g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 1;
      g.beginPath(); g.moveTo(tx + 9, yy); g.lineTo(tx + 15, yy); g.stroke();
      g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
      g.fillText(String(t), tx + 19, yy + 3);
    }
    g.fillStyle = "var(--gs-text)"; g.font = "bold 15px Segoe UI";
    g.fillText(fmt(state.T, 0) + " °C", tx - 24, ty0 - 12);
  }

  function updateHud(){
    $("grT").textContent = "t = " + fmt(state.T, 0) + " °C";
    $("grQ").textContent = "Q = " + fmt(state.Q / 1000, 1) + " кҶ";
    $("grTime").textContent = fmt(state.t, 0) + " с";
    $("grMVal").textContent = fmt(state.m, 1) + " кг";
    $("grPwVal").textContent = state.N + " Вт";
  }

  function feedback(txt, good){
    const f = $("grFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    state.animT += dt;
    if(state.heating && state.T < T_BOIL){
      const dts = dt * TIME_ACCEL; // вақти симулятсия
      state.t += dts;
      state.Q += state.N * dts;
      state.T = Math.min(T_BOIL, T0 + state.Q / (C_WATER * state.m));
      if(state.T >= T_BOIL){
        state.heating = false;
        $("grStatus").textContent = "♨️ Об ҷӯшид!";
        $("grHeatBtn").textContent = "🔄 Аз нав";
        global.OFAudio.pop(4);
        feedback(`Об ҷӯшид! Q = N·t = ${fmt(state.N*state.t/1000,0)} кҶ гармӣ сарф шуд (T = 100 °C — ҳарорати ҷӯшиш).`, true);
      }
    }
    updateHud();
    render();
  }

  function record(){
    if(state.t <= 0){ feedback("Аввал обро гарм кунед!", false); return; }
    const n = $("grMeasureBody").rows.length + 1;
    $("grMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(state.m,1)}</td><td>${state.N}</td><td>${fmt(state.t,0)}</td><td>${fmt(state.Q/1000,1)} кҶ</td><td>${fmt(state.T,0)}</td></tr>`);
    global.OFAudio.click();
    feedback(`Сабт шуд: ΔT = ${fmt(state.T - T0,0)} °C. Санҷед: Q = c·m·ΔT = 4200·${fmt(state.m,1)}·${fmt(state.T-T0,0)} ≈ ${fmt(C_WATER*state.m*(state.T-T0)/1000,0)} кҶ`, true);
  }

  function buildQuiz(diff){
    const m = [1, 2, 3][rnd(0, 2)];
    const dT = [10, 20, 40][rnd(0, 2)];
    const Q = C_WATER * m * dT;
    const qs = [
      {
        q: "Миқдори гармӣ бо кадом формула ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("Q = c·m·Δt", ["Q = m·g·h", "Q = I·U"]),
        correct: "Q = c·m·Δt"
      },
      {
        q: `Барои гарм кардани ${m} кг об ба ${dT} °C чанд Ҷ гармӣ лозим аст? (c = 4200 Ҷ/(кг·°C))`,
        opts: global.OFQuiz.optsWith(fmt(Q / 1000, 0) + " кҶ", [fmt(Q / 2000, 0) + " кҶ", fmt(Q / 4200, 0) + " Ҷ", fmt(Q * 2 / 1000, 0) + " кҶ"]),
        correct: fmt(Q / 1000, 0) + " кҶ",
        expl: `Q = 4200·${m}·${dT} = ${fmt(Q/1000,0)} кҶ`
      },
      {
        q: "Ҳарорати ҷӯшиши об чанд аст?",
        opts: global.OFQuiz.optsWith("100 °C", ["90 °C", "120 °C", "0 °C"]),
        correct: "100 °C"
      },
      {
        q: "Гармғунҷоиши махсус (c) чиро нишон медиҳад?",
        opts: global.OFQuiz.optsWith(
          "Гармие, ки барои гарм кардани 1 кг модда ба 1 °C лозим аст",
          ["Гармии умумии ҷисм", "Суръати гармшавӣ"]),
        correct: "Гармие, ки барои гарм кардани 1 кг модда ба 1 °C лозим аст"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Агар массаи об ду баробар шавад, барои ҳамон ΔT гармӣ чӣ мешавад?",
        opts: global.OFQuiz.optsWith("Ду баробар бештар лозим мешавад", ["Ду баробар камтар", "Тағйир намекунад"]),
        correct: "Ду баробар бештар лозим мешавад"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Интиқоли гармӣ аз ҷисми гарм ба ҷисми хунук то кай идома дорад?",
        opts: global.OFQuiz.optsWith(
          "То ҳамвор шудани ҳароратҳояшон",
          ["Ҳамеша идома дорад", "То даме ки ҷисми гарм хунук шавад"]),
        correct: "То ҳамвор шудани ҳароратҳояшон"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("grQuizCard").style.display = "";
    $("grQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("grQuizProg"), q: $("grQuizQ"), opts: $("grQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("grMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Гармӣ (Q = c·m·Δt)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Q = c·m·Δt — барои об c = 4200 Ҷ/(кг·°C)." : "Офарин! Массаро тағйир дода, муқоиса кунед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("grQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "grQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("grControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      m: Number($("grM").value),
      N: diff === "easy" ? 1000 : Number($("grPw").value),
      T: T0, t: 0, Q: 0,
      heating: false,
      animT: 0
    };
    $("grHeatBtn").textContent = "🔥 Гарм кун";
    $("grRecordBtn").style.display = "";
    $("grMeasureCard").style.display = "";
    $("grMeasureBody").innerHTML = "";
    $("grQuizCard").style.display = "none";
    $("grPwLbl").style.display = diff === "easy" ? "none" : "";
    $("grPw").style.display = diff === "easy" ? "none" : "";
    $("grPwVal").style.display = diff === "easy" ? "none" : "";
    const qb = $("grQuizBtn"); if(qb) qb.remove();
    $("grTheory").open = diff === "easy";
    $("grStatus").textContent = "🌡️ Омода аст";
    feedback("Массаи обро интихоб кунед ва «🔥 Гарм кун»-ро пахш намоед — термометрро бинед!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("grCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("grHeatBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.T >= T_BOIL){ reset(state.diff); return; }
      state.heating = !state.heating;
      $("grHeatBtn").textContent = state.heating ? "⏸ Манъ кун" : "🔥 Гарм кун";
      $("grStatus").textContent = state.heating ? "🔥 Гармшавӣ…" : "⏸ Ором аст";
      if(state.heating) addQuizButton();
    };
    $("grM").oninput = e => { if(!state.heating && state.Q === 0){ state.m = Number(e.target.value); updateHud(); render(); } };
    $("grPw").oninput = e => { if(!state.heating){ state.N = Number(e.target.value); updateHud(); render(); } };
    $("grRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "garmi",
      title: "Озмоишгоҳи гармӣ",
      emoji: "🌡️",
      minGrade: 5, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p){ state && (state._wasHeating = state.heating, state.heating = false); } else if(state && state._wasHeating){ state.heating = true; } }
    });
    shell.restart();
  });
})(window);
