(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const G = 9.8;

  let shell, sim, ctx, state;

  const GROUND_Y = 268;   // px
  const TOP_Y = 30;       // px — болои бино
  const M_MAX = 80;       // м — ҳадди бештари баландӣ
  const PX_PER_M = (GROUND_Y - TOP_Y) / M_MAX;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  function yOf(h){ return GROUND_Y - h * PX_PER_M; }

  function drawBall(g, x, y, r, color){
    const grad = g.createRadialGradient(x - r/3, y - r/3, r/6, x, y, r);
    grad.addColorStop(0, "#fca5a5");
    grad.addColorStop(1, color);
    g.fillStyle = grad;
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // Бино
    g.fillStyle = "#94a3b8";
    g.fillRect(30, TOP_Y, 70, GROUND_Y - TOP_Y);
    g.fillStyle = "#64748b";
    g.fillRect(24, TOP_Y - 6, 82, 8);
    for(let y = TOP_Y + 14; y < GROUND_Y - 14; y += 26){
      for(let x = 40; x < 88; x += 22){
        g.fillStyle = "#cbd5e1";
        g.fillRect(x, y, 14, 16);
      }
    }
    // Замин
    g.fillStyle = "#4b5563";
    g.fillRect(0, GROUND_Y, 440, 32);

    // Меъёри баландӣ
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(120, TOP_Y); g.lineTo(120, GROUND_Y); g.stroke();
    for(let m = 0; m <= M_MAX; m += 20){
      const y = yOf(m);
      g.beginPath(); g.moveTo(114, y); g.lineTo(126, y); g.stroke();
      g.fillStyle = "var(--gs-muted)"; g.font = "10.5px Segoe UI";
      g.fillText(m + " м", 130, y + 3.5);
    }
    // хати h
    const hy = yOf(state.h);
    g.strokeStyle = "#2563eb"; g.setLineDash([5, 4]);
    g.beginPath(); g.moveTo(120, hy); g.lineTo(400, hy); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "#2563eb"; g.font = "bold 12px Segoe UI";
    g.fillText("h = " + fmt(state.h, 0) + " м", 330, hy - 6);

    // Болои бино — ҷойи партофтан
    const bx = 82, by = yOf(state.curH);
    g.fillStyle = "rgba(0,0,0,.25)";
    g.beginPath(); g.ellipse(bx, GROUND_Y + 6, 16, 4, 0, 0, Math.PI * 2); g.fill();

    // Тӯб
    if(!state.landed){
      drawBall(g, bx, by, 12, "#dc2626");
      g.strokeStyle = "rgba(37,99,235,.5)"; g.lineWidth = 1.5;
      // суръат-вектор
      if(state.falling && state.v > 0.5){
        const vl = Math.min(60, state.v * 1.5);
        g.strokeStyle = "#2563eb"; g.lineWidth = 3;
        g.beginPath(); g.moveTo(bx + 18, by); g.lineTo(bx + 18, by + vl); g.stroke();
        g.beginPath(); g.moveTo(bx + 18, by + vl); g.lineTo(bx + 13, by + vl - 7); g.lineTo(bx + 23, by + vl - 7); g.closePath();
        g.fillStyle = "#2563eb"; g.fill();
        g.fillStyle = "#2563eb"; g.font = "bold 11px Segoe UI";
        g.fillText("v = " + fmt(state.v, 1), bx + 28, by + vl - 4);
      }
    } else {
      g.fillStyle = "#dc2626";
      g.beginPath(); g.ellipse(bx, GROUND_Y - 4, 16, 7, 0, 0, Math.PI * 2); g.fill();
    }

    // ---------- Диаграммаи энергия ----------
    const ex = 300, ey = 60, ew = 26, eh = 150;
    g.fillStyle = "var(--gs-muted)"; g.font = "bold 11px Segoe UI";
    g.fillText("Eп", ex - 2, ey - 8);
    g.fillText("Eк", ex + 46, ey - 8);
    const eTotal = 1;
    const epFrac = state.curH / state.h;
    const ekFrac = 1 - epFrac;
    g.fillStyle = "rgba(120,140,160,.15)";
    g.fillRect(ex - 6, ey, ew, eh);
    g.fillRect(ex + 40, ey, ew, eh);
    g.strokeStyle = "var(--gs-muted)"; g.strokeRect(ex - 6, ey, ew, eh); g.strokeRect(ex + 40, ey, ew, eh);
    g.fillStyle = "#f59e0b";
    g.fillRect(ex - 6, ey + eh * (1 - epFrac), ew, eh * epFrac);
    g.fillStyle = "#10b981";
    g.fillRect(ex + 40, ey + eh * (1 - ekFrac), ew, eh * ekFrac);
    g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
    g.fillText(fmt(epFrac * 100, 0) + "%", ex - 8, ey + eh + 13);
    g.fillText(fmt(ekFrac * 100, 0) + "%", ex + 38, ey + eh + 13);
  }

  function updateHud(){
    $("afT").textContent = "t = " + fmt(state.t, 2) + " с";
    $("afV").textContent = "v = " + fmt(state.v, 1) + " м/с";
    $("afH").textContent = "h = " + fmt(state.curH, 1) + " м";
    $("afHVal").textContent = fmt(state.h, 0) + " м";
  }

  function feedback(txt, good){
    const f = $("afFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    if(!state.falling) return;
    state.t += dt;
    state.v = G * state.t;
    state.curH = Math.max(0, state.h - G * state.t * state.t / 2);
    if(state.curH <= 0){
      state.falling = false;
      state.landed = true;
      state.v = Math.sqrt(2 * G * state.h);
      const tTeor = Math.sqrt(2 * state.h / G);
      $("afStatus").textContent = "💥 Фуруд омад!";
      $("afDropBtn").textContent = "🔄 Аз нав";
      global.OFAudio.pop(3);
      feedback(`Афтидан анҷом! t = √(2h/g) = ${fmt(tTeor,2)} с, v ниҳоӣ = ${fmt(state.v,1)} м/с. Санҷед: h-ро дигар кунед ва муқоиса намоед!`, true);
    }
    updateHud();
    render();
  }

  function record(){
    if(!state.landed){ feedback("Аввал тӯбро партофта, фурудро интизор шавед!", false); return; }
    const n = $("afMeasureBody").rows.length + 1;
    const tTeor = Math.sqrt(2 * state.h / G);
    $("afMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(state.h,0)}</td><td>${fmt(tTeor,2)}</td><td>${fmt(Math.sqrt(2*G*state.h),1)}</td><td>${fmt(tTeor,2)}</td></tr>`);
    global.OFAudio.click();
    feedback("Сабт шуд. Ҳоло h-ро ду баробар кунед — бинед, вақт ҳам ду баробар мешавад ё не!", true);
  }

  function buildQuiz(diff){
    const h = [20, 45][rnd(0, 1)];
    const t = Math.sqrt(2 * h / G);
    const qs = [
      {
        q: "Вақти афтиши ҷисм аз чӣ вобаста аст?",
        opts: global.OFQuiz.optsWith("Танҳо аз баландӣ", ["Танҳо аз масса", "Аз ҳар ду"]),
        correct: "Танҳо аз баландӣ",
        expl: "t = √(2h/g) — масса дар формула вуҷуд надорад!"
      },
      {
        q: `Ҷисм аз баландии ${h} м меафтад (g ≈ 10 м/с²). Вақти афтидан тақрибан чанд аст?`,
        opts: global.OFQuiz.optsWith(fmt(t, 1) + " с", [fmt(t * 2, 1) + " с", fmt(h / 10, 1) + " с", fmt(h / 2, 1) + " с"]),
        correct: fmt(t, 1) + " с",
        expl: `t = √(2·${h}/10) = √${2*h/10} ≈ ${fmt(t,1)} с`
      },
      {
        q: "Дар фазои холӣ (бе ҳаво) тӯби оҳанӣ ва мӯъ якҷо партофта шаванд. Кадомаш пештар меафтад?",
        opts: global.OFQuiz.optsWith("Ҳарду якхел", ["Тӯби оҳанӣ", "Мӯъ"]),
        correct: "Ҳарду якхел",
        expl: "Ҳамаи ҷисмҳо бо g ≈ 9,8 м/с² меафтанд — ба масса вобаста нест (таҷрибаи Галилей)."
      },
      {
        q: "Ҳангоми афтидан энергияи потенсиалӣ ба чӣ табдил меёбад?",
        opts: global.OFQuiz.optsWith("Ба энергияи кинетикӣ", ["Ба энергияи гармӣ", "Нопадид мешавад"]),
        correct: "Ба энергияи кинетикӣ",
        expl: "Eп = m·g·h тадриҷан ба Eк = m·v²/2 мегузарад — қонуни бақои энергия."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Агар баландӣ 4 баробар зиёд шавад, вақти афтидан чӣ мешавад?",
        opts: global.OFQuiz.optsWith("2 баробар зиёд", ["4 баробар зиёд", "2 баробар кам"]),
        correct: "2 баробар зиёд",
        expl: "t ∝ √h — √4 = 2."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: `Ҷисм аз баландии 45 м меафтад (g ≈ 10 м/с²). Суръати ниҳоӣ чанд аст?`,
        opts: global.OFQuiz.optsWith("30 м/с", ["15 м/с", "45 м/с", "90 м/с"]),
        correct: "30 м/с",
        expl: "v = √(2·g·h) = √(2·10·45) = √900 = 30 м/с"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("afQuizCard").style.display = "";
    $("afQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("afQuizProg"),
      q: $("afQuizQ"),
      opts: $("afQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("afMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Афтиши озод (t = √(2h/g))",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Вақти афтидан танҳо аз баландӣ вобаста аст — дар ҷадвал бинед!" : "Офарин! Баландиҳои гуногунро муқоиса кунед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("afQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "afQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("afControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      h: Number($("afHSlider").value),
      curH: Number($("afHSlider").value),
      t: 0, v: 0,
      falling: false, landed: false
    };
    $("afDropBtn").textContent = "⬇️ Партофтан";
    $("afRecordBtn").style.display = "";
    $("afMeasureCard").style.display = "";
    $("afMeasureBody").innerHTML = "";
    $("afQuizCard").style.display = "none";
    const qb = $("afQuizBtn"); if(qb) qb.remove();
    $("afTheory").open = diff === "easy";
    $("afStatus").textContent = "🏢 Омода аст";
    feedback("Баландиро интихоб кунед ва «⬇️ Партофтан»-ро пахш намоед!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("afCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("afDropBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.landed){
        reset(state.diff);
        return;
      }
      if(!state.falling){
        state.falling = true;
        $("afStatus").textContent = "⬇️ Афтиш идома дорад…";
        addQuizButton();
      }
    };
    $("afHSlider").oninput = e => {
      if(state.falling) return;
      state.h = Number(e.target.value);
      state.curH = state.h;
      updateHud();
      render();
    };
    $("afRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "aftishi-ozod",
      title: "Озмоишгоҳи афтиши озод",
      emoji: "⬇️",
      minGrade: 5, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p){ state && (state._wasFalling = state.falling, state.falling = false); } else if(state && state._wasFalling){ state.falling = true; } }
    });
    shell.restart();
  });
})(window);
