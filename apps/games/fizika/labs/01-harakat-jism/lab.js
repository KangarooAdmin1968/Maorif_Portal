(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  const FINISH = 50;       // метр — фишанги роҳ
  const PX_PER_M = 7;      // миқёс: 1 м = 7 пиксел
  const X0 = 25;           // нуқтаи оғоз (px)
  const T_MAX = 15;        // с — барои график

  let shell, sim, ctx;
  let state = null;

  // Полифилл барои браузерҳои кӯҳна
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

  // ---------- Расм ----------
  function drawCar(g, x, y, color, moving){
    g.fillStyle = color;
    g.beginPath();
    g.roundRect(x, y - 18, 40, 16, 5);
    g.fill();
    g.fillStyle = "rgba(255,255,255,.75)";
    g.beginPath();
    g.roundRect(x + 8, y - 26, 22, 12, 4);
    g.fill();
    g.fillStyle = "#1f2937";
    [x + 10, x + 30].forEach(cx => {
      g.beginPath(); g.arc(cx, y - 2, 6, 0, Math.PI * 2); g.fill();
    });
    g.fillStyle = "#9ca3af";
    [x + 10, x + 30].forEach(cx => {
      g.beginPath(); g.arc(cx, y - 2, 2.5, 0, Math.PI * 2); g.fill();
    });
    if(moving){
      g.strokeStyle = "rgba(120,120,120,.5)";
      g.lineWidth = 2;
      for(let i = 0; i < 3; i++){
        const lx = x - 10 - i * 11;
        g.beginPath(); g.moveTo(lx, y - 14 + i * 4); g.lineTo(lx - 8, y - 14 + i * 4); g.stroke();
      }
    }
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, 440, 300);

    // ---------- Графики s(t) ----------
    const gx0 = 34, gx1 = 430, gy0 = 12, gy1 = 92;
    g.fillStyle = "rgba(120,140,160,.07)";
    g.fillRect(gx0, gy0, gx1 - gx0, gy1 - gy0);
    g.strokeStyle = "var(--gs-muted)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(gx0, gy0); g.lineTo(gx0, gy1); g.lineTo(gx1, gy1); g.stroke();
    g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
    g.fillText("s, м", gx0 - 4, gy0 - 2);
    g.fillText("t, с", gx1 - 16, gy1 + 11);
    g.fillText(String(FINISH), gx0 - 22, gy0 + 8);
    // хати FINISH
    const fy = gy1 - (FINISH / 50) * (gy1 - gy0);
    g.strokeStyle = "rgba(239,68,68,.4)"; g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(gx0, fy); g.lineTo(gx1, fy); g.stroke();
    g.setLineDash([]);

    // ---------- Роҳ ----------
    const roadY = state.two ? 215 : 235;
    g.fillStyle = "#4b5563";
    g.fillRect(20, roadY, 400, 4);
    // чӯбчақаҳо ҳар 10 м
    for(let m = 0; m <= FINISH; m += 10){
      const x = X0 + m * PX_PER_M;
      g.fillStyle = "#6b7280";
      g.fillRect(x - 1, roadY - 7, 2, 7);
      g.fillStyle = "#94a3b8"; g.font = "10px Segoe UI";
      g.fillText(m + " м", x - 8, roadY + 16);
    }
    // хати фишанг
    g.strokeStyle = "#ef4444"; g.lineWidth = 3;
    const fx = X0 + FINISH * PX_PER_M;
    g.beginPath(); g.moveTo(fx, roadY - 24); g.lineTo(fx, roadY + 4); g.stroke();
    g.fillStyle = "#ef4444"; g.font = "bold 11px Segoe UI";
    g.fillText("ФИШАНГ", fx - 22, roadY - 27);

    // ---------- Мошинҳо ----------
    const laneY = state.two ? [roadY - 26, roadY - 2 - 0] : [roadY - 4];
    // лаьнаи дуюм каме пасттар — мошин 2 болои роҳ кишида мешавад
    const lanes = state.two ? [roadY - 28, roadY] : [roadY - 4];
    state.cars.forEach((c, i) => {
      const x = X0 + c.s * PX_PER_M;
      drawCar(g, x, lanes[i], i === 0 ? "#3b82f6" : "#f59e0b", state.running && c.s < FINISH);
      g.fillStyle = "var(--gs-text)"; g.font = "bold 11px Segoe UI";
      g.fillText(state.two ? "v" + (i + 1) : "v", x + 14, lanes[i] - 30);
    });

    // ---------- Графикҳои s(t) ----------
    state.cars.forEach((c, i) => {
      g.strokeStyle = i === 0 ? "#2563eb" : "#d97706";
      g.lineWidth = 2.4;
      g.beginPath();
      let started = false;
      c.track.forEach(p => {
        const px = gx0 + Math.min(1, p.t / T_MAX) * (gx1 - gx0);
        const py = gy1 - Math.min(1, p.s / FINISH) * (gy1 - gy0);
        if(!started){ g.moveTo(px, py); started = true; } else g.lineTo(px, py);
      });
      g.stroke();
    });
  }

  function updateHud(){
    $("hjT").textContent = "t = " + fmt(state.t, 1) + " с";
    if(state.two){
      $("hjS").textContent = "s₁ = " + fmt(state.cars[0].s, 0) + " м";
      $("hjV").textContent = "s₂ = " + fmt(state.cars[1].s, 0) + " м";
    } else {
      $("hjS").textContent = "s = " + fmt(state.cars[0].s, 0) + " м";
      $("hjV").textContent = "v = " + fmt(state.cars[0].v, 0) + " м/с";
    }
  }

  function feedback(txt, good){
    const f = $("hjFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ---------- Ҳалқа ----------
  function tick(dt){
    if(!state.running) return;
    state.t += dt;
    let allDone = true;
    state.cars.forEach(c => {
      if(c.s < FINISH){
        c.s = Math.min(FINISH, c.s + c.v * dt);
        c.track.push({ t: state.t, s: c.s });
        if(c.s >= FINISH && !c.tFin) c.tFin = state.t;
        allDone = false;
      }
    });
    updateHud();
    render();
    if(allDone){
      state.running = false;
      $("hjGoBtn").textContent = "🔄 Аз нав";
      if(state.two){
        const w = state.cars[0].s >= FINISH && state.cars[0].tFin <= state.cars[1].tFin ? "Мошини 1" : "Мошини 2";
        feedback(`🏁 ${w} пештар ба фишанг расид! Графикҳоро муқоиса кунед — кадом суръати бузургтар дошт?`, true);
      } else {
        feedback(`🏁 Мошин ба фишанг расид: s = ${FINISH} м, t = ${fmt(state.t,1)} с. Санҷед: v = s/t = ${fmt(FINISH/state.t,1)} м/с — бо суръати интихобшуда баробар аст!`, true);
      }
    }
  }

  function record(){
    if(!state.t){ feedback("Аввал мошинро ҳаракат диҳед!", false); return; }
    state.cars.forEach((c, i) => {
      const n = $("hjMeasureBody").rows.length + 1;
      const name = state.two ? `м${i + 1}: ` : "";
      $("hjMeasureBody").insertAdjacentHTML("beforeend",
        `<tr><td>${n}</td><td>${name}${fmt(c.v,0)}</td><td>${fmt(state.t,1)}</td><td>${fmt(c.s,0)}</td><td>${fmt(c.s/state.t,1)}</td></tr>`);
    });
    global.OFAudio.click();
    feedback("Ченкунӣ сабт шуд. Диққат: s/t ҳамеша ба v баробар мебарояд — ин қонуни ҳаракати якнавохт аст!", true);
  }

  // ---------- Саволҳо ----------
  function buildQuiz(diff){
    const v = [4, 5, 6, 8][rnd(0, 3)];
    const t = [3, 4, 5][rnd(0, 2)];
    const s = v * t;
    const s2 = [30, 60, 80][rnd(0, 2)];
    const v2 = [2, 4, 10][rnd(0, 2)];
    const t2 = s2 / v2;
    const qs = [
      {
        q: `Мошин бо суръати ${v} м/с давоми ${t} с ҳаракат кард. Масофаи тайшуда чанд аст?`,
        opts: global.OFQuiz.optsWith(s + " м", [(s + v) + " м", (v * (t + 1)) + " м", (s - t) + " м"]),
        correct: s + " м",
        expl: `s = v·t = ${v}·${t} = ${s} м`
      },
      {
        q: `Ҷисм ${s2} м-ро бо суръати ${v2} м/с тай кард. Вақти ҳаракат чанд аст?`,
        opts: global.OFQuiz.optsWith(fmt(t2, 0) + " с", [fmt(t2 + 2, 0) + " с", fmt(t2 / 2, 0) + " с", fmt(s2 + v2, 0) + " с"]),
        correct: fmt(t2, 0) + " с",
        expl: `t = s/v = ${s2}/${v2} = ${fmt(t2,0)} с`
      },
      {
        q: "Ҳаракати якнавохт чист?",
        opts: global.OFQuiz.optsWith("Ҳаракат бо суръати доимӣ", ["Ҳаракат бо суръати афзоянда", "Ҳаракат бо таваққуфҳои такрорӣ"]),
        correct: "Ҳаракат бо суръати доимӣ"
      },
      {
        q: "Графики s(t) барои ҳаракати якнавохт чӣ шакл дорад?",
        opts: global.OFQuiz.optsWith("Хати рости майлдор", ["Хати уфуқӣ", "Парабола"]),
        correct: "Хати рости майлдор",
        expl: "Ҳар қадар суръат калонтар — майли хат тезтар."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "72 км/соат ба м/с чанд мешавад?",
        opts: global.OFQuiz.optsWith("20 м/с", ["7,2 м/с", "36 м/с", "200 м/с"]),
        correct: "20 м/с",
        expl: "72 / 3,6 = 20 м/с (км/соат ÷ 3,6 = м/с)"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Ду мошин ҳамзамон оғоз карданд: v₁ = 15 м/с, v₂ = 10 м/с. Пас аз 6 с масофаи байни онҳо чанд аст?",
        opts: global.OFQuiz.optsWith("30 м", ["5 м", "25 м", "60 м"]),
        correct: "30 м",
        expl: "Δs = (v₁ − v₂)·t = (15−10)·6 = 30 м"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("hjQuizCard").style.display = "";
    $("hjQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("hjQuizProg"),
      q: $("hjQuizQ"),
      opts: $("hjQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("hjMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Ҳаракати якнавохт (s = v·t)",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Формулаи s = v·t ва v = s/t-ро дар ҷадвали ченкуниҳо боз санҷед." : "Офарин! Ҳоло ду мошинро муқоиса кунед (дараҷаи душвор)."
        });
      }
    });
  }

  function addQuizButton(){
    if($("hjQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "hjQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("hjControls").appendChild(b);
  }

  // ---------- reset ----------
  function reset(diff){
    state = {
      diff,
      two: diff === "hard",
      t: 0,
      running: false,
      cars: [{ v: Number($("hjV1").value), s: 0, track: [{t:0,s:0}], tFin: 0 }]
    };
    if(state.two){
      state.cars.push({ v: Number($("hjV2").value), s: 0, track: [{t:0,s:0}], tFin: 0 });
    }
    $("hjGoBtn").textContent = "▶ Оғоз";
    $("hjRecordBtn").style.display = "";
    $("hjMeasureCard").style.display = "";
    $("hjMeasureBody").innerHTML = "";
    $("hjQuizCard").style.display = "none";
    $("hjV2Lbl").style.display = state.two ? "" : "none";
    $("hjV2").style.display = state.two ? "" : "none";
    $("hjV2Val").style.display = state.two ? "" : "none";
    const qb = $("hjQuizBtn"); if(qb) qb.remove();
    $("hjTheory").open = diff === "easy";
    $("hjStatus").textContent = "🚗 Омода аст";
    feedback(state.two
      ? "Ду мошин! Суръатҳоро интихоб кунед ва бинед, кадомаш пештар мерасад."
      : "Суръатро интихоб кунед ва «▶ Оғоз»-ро пахш намоед!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("hjCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("hjGoBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(!state.running && state.cars.every(c => c.s >= FINISH)){
        reset(state.diff);
      }
      if(!state.running){
        state.running = true;
        state.cars.forEach(c => { c.v = Number($(state.two && c === state.cars[1] ? "hjV2" : "hjV1").value); });
        $("hjGoBtn").textContent = "⏸ Таваққуф";
        $("hjStatus").textContent = "🚗 Ҳаракат идома дорад…";
        addQuizButton();
      } else {
        state.running = false;
        $("hjGoBtn").textContent = "▶ Идома";
        $("hjStatus").textContent = "⏸ Боздошта шуд";
      }
    };
    $("hjV1").oninput = e => {
      $("hjV1Val").textContent = e.target.value + " м/с";
      if(!state.running) state.cars[0].v = Number(e.target.value);
      updateHud();
    };
    $("hjV2").oninput = e => {
      $("hjV2Val").textContent = e.target.value + " м/с";
      if(state.two && !state.running) state.cars[1].v = Number(e.target.value);
      updateHud();
    };
    $("hjRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "harakat-jism",
      title: "Ҳаракати ҷисмҳо",
      emoji: "🚗",
      minGrade: 4, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p){ state && (state._wasRunning = state.running, state.running = false); } else if(state && state._wasRunning){ state.running = true; } }
    });
    shell.restart();
  });
})(window);
