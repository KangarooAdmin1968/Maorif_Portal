(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 240;

  let shell, sim, ctx, state;

  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a){ return a[rnd(0, a.length - 1)]; }
  function shuffle(a){ for(let i = a.length - 1; i > 0; i--){ const j = rnd(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function opts(c, w){ return shuffle([{ t: c, ok: true }].concat(w.map(x => ({ t: x, ok: false })))); }

  // ---------- Саҳнаҳо ----------
  function drawWater(g, obj){
    g.fillStyle = "rgba(56,189,248,.45)";
    g.fillRect(70, 90, 300, 120);
    g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(70, 50); g.lineTo(70, 210); g.lineTo(370, 210); g.lineTo(370, 50); g.stroke();
    g.fillStyle = "rgba(56,189,248,.9)"; g.font = "11px Segoe UI";
    g.fillText("об", 80, 104);
    g.fillStyle = obj.color;
    g.beginPath(); g.arc(220, 40, 18, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#fff"; g.font = "bold 12px Segoe UI";
    g.fillText(obj.label, 204, 44);
  }

  function drawFall(g, objs){
    g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(30, 200); g.lineTo(410, 200); g.stroke();
    objs.forEach((o, i) => {
      const x = 160 + i * 120;
      g.fillStyle = o.color;
      g.beginPath(); g.arc(x, 60, o.r, 0, Math.PI * 2); g.fill();
      g.setLineDash([4, 4]); g.strokeStyle = "rgba(148,163,184,.6)"; g.lineWidth = 1.5;
      g.beginPath(); g.moveTo(x, 60 + o.r); g.lineTo(x, 196); g.stroke();
      g.setLineDash([]);
      g.fillStyle = "var(--gs-text)"; g.font = "12px Segoe UI";
      g.fillText(o.label, x - 24, 230);
    });
  }

  function drawMagnets(g){
    // S-N | N-S : ҳамномҳо рӯ ба рӯ
    const y = 120;
    g.fillStyle = "#3b82f6"; g.fillRect(80, y - 14, 50, 28);
    g.fillStyle = "#dc2626"; g.fillRect(130, y - 14, 50, 28);
    g.strokeStyle = "#333"; g.strokeRect(80, y - 14, 100, 28);
    g.fillStyle = "#dc2626"; g.fillRect(260, y - 14, 50, 28);
    g.fillStyle = "#3b82f6"; g.fillRect(310, y - 14, 50, 28);
    g.strokeRect(260, y - 14, 100, 28);
    g.fillStyle = "#fff"; g.font = "bold 13px Segoe UI";
    g.fillText("S", 92, y + 5); g.fillText("N", 162, y + 5);
    g.fillText("N", 272, y + 5); g.fillText("S", 342, y + 5);
    g.fillStyle = "#fde047"; g.font = "16px Segoe UI";
    g.fillText("→", 200, y + 6); g.fillText("←", 235, y + 6);
  }

  function drawCircuit(g, open){
    g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
    g.strokeRect(90, 60, 260, 120);
    // батарея
    g.fillStyle = "#fde047"; g.font = "20px Segoe UI";
    g.fillText("🔋", 76, 128);
    // лампа
    g.strokeStyle = "#fde047"; g.lineWidth = 2;
    g.beginPath(); g.arc(340, 120, 14, 0, Math.PI * 2); g.stroke();
    g.fillText("💡", 332, 127);
    // калид
    g.strokeStyle = "#f97316"; g.lineWidth = 3;
    if(open){
      g.beginPath(); g.moveTo(180, 60); g.lineTo(240, 40); g.stroke();
      g.fillStyle = "#f97316"; g.font = "11px Segoe UI";
      g.fillText("калид КУШОД", 180, 30);
    } else {
      g.beginPath(); g.moveTo(180, 60); g.lineTo(240, 60); g.stroke();
      g.fillText("калид ПӮШИДА", 180, 30);
    }
  }

  function drawCar(g){
    g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(20, 190); g.lineTo(420, 190); g.stroke();
    g.fillStyle = "#3b82f6";
    g.beginPath(); g.roundRect ? g.roundRect(170, 140, 110, 36, 8) : g.rect(170, 140, 110, 36); g.fill();
    g.fillStyle = "#0f172a";
    g.beginPath(); g.arc(195, 180, 11, 0, Math.PI * 2); g.arc(255, 180, 11, 0, Math.PI * 2); g.fill();
    // сарнагун
    g.fillStyle = "#f97316";
    g.beginPath(); g.arc(225, 130, 10, 0, Math.PI * 2); g.fill();
    g.fillRect(218, 138, 14, 18);
    g.fillStyle = "#fde047"; g.font = "bold 13px Segoe UI";
    g.fillText("🛑 Мошин ногаҳон манъ шуд!", 130, 30);
  }

  function drawMix(g){
    [[140, "#ef4444", "гарм 80°"], [300, "#38bdf8", "хунук 20°"]].forEach(b => {
      g.strokeStyle = "#94a3b8"; g.lineWidth = 2.5;
      g.beginPath(); g.moveTo(b[0] - 35, 100); g.lineTo(b[0] - 35, 190); g.lineTo(b[0] + 35, 190); g.lineTo(b[0] + 35, 100); g.stroke();
      g.fillStyle = b[1]; g.globalAlpha = .55;
      g.fillRect(b[0] - 32, 120, 64, 68); g.globalAlpha = 1;
      g.fillStyle = "var(--gs-text)"; g.font = "12px Segoe UI";
      g.fillText(b[2], b[0] - 30, 208);
    });
    g.fillStyle = "#fde047"; g.font = "18px Segoe UI";
    g.fillText("+", 215, 155); g.fillText("→ ?", 215, 185);
  }

  // ---------- Сценарийҳо ----------
  const SCENARIOS = [
    {
      q: "Тӯби ҳезумӣ (ρ = 700 кг/м³)-ро ба об (ρ = 1000 кг/м³) партоем. Чӣ мешавад?",
      draw: g => drawWater(g, { color: "#b45309", label: "ҳезум" }),
      o: opts("Шино мемонад — қисми он дар болои об", ["Пурра ғарқ мешавад", "Дар миёна овезон мемонад"]),
      expl: "ρ ҳезум < ρ об → шино"
    },
    {
      q: "Ҳамон тӯбро аз оҳан (ρ = 7800 кг/м³) бисозем ва ба об партоем?",
      draw: g => drawWater(g, { color: "#64748b", label: "оҳан" }),
      o: opts("Ғарқ мешавад", ["Шино мемонад", "Овезон мемонад"]),
      expl: "ρ оҳан > ρ об → ғарқ"
    },
    {
      q: "Тӯби калон ва тӯби хурд якҷо аз як баландӣ озод мешаванд (бе ҳаво). Кадомашон аввал мезанад?",
      draw: g => drawFall(g, [
        { color: "#3b82f6", r: 20, label: "калон" },
        { color: "#f97316", r: 10, label: "хурд" }
      ]),
      o: opts("Ҳарду якҷоя — a = g ба масса вобаста нест", ["Калон", "Хурд"]),
      expl: "Галилей: t = √(2h/g)"
    },
    {
      q: "Ду магнитро бо қутбҳои ҳамном (N ба N) наздик мекунем. Чӣ мешавад?",
      draw: drawMagnets,
      o: opts("Якдигарро ронд мекунанд", ["Ҷалб мешаванд", "Таъсир намерасонанд"]),
      expl: "Ҳамном → ронд"
    },
    {
      q: "Калид КУШОД аст. Оё лампа месӯзад?",
      draw: g => drawCircuit(g, true),
      o: opts("Не — занҷир бурида аст, ҷараён намегузарад", ["Бале", "Кам-кам месӯзад"]),
      expl: "Занҷири кушод → I = 0"
    },
    {
      q: "Мошин ногаҳон тормоз зад. Сарнагуни он куҷо майл мекунад?",
      draw: drawCar,
      o: opts("Ба пеш — аз инерсия ҳаракатро идома медиҳад", ["Ба қафо", "Ҳеҷ куҷо"]),
      expl: "Қонуни I-и Нютон (инерсия)"
    },
    {
      q: "Оби гарми 80 °C ва оби хунуки 20 °C-ро (ба ҳамон миқдор) омехта мекунем. Ҳарорати охирин тақрибан?",
      draw: drawMix,
      o: opts("≈ 50 °C", ["≈ 80 °C", "≈ 20 °C", "≈ 100 °C"]),
      expl: "Ҳароратҳо миёна мешаванд: (80+20)/2 = 50"
    },
    {
      q: "Оё садо дар халъе (вакуум) паҳн мешавад?",
      draw: g => {
        g.fillStyle = "var(--gs-muted)"; g.font = "48px Segoe UI";
        g.fillText("🔕", 190, 130);
        g.font = "14px Segoe UI"; g.fillText("ҳаво нест — муҳити холӣ", 150, 180);
      },
      o: opts("Не — садо ба муҳит (модда) ниёз дорад", ["Бале, зоҳиран", "Танҳо қисман"]),
      expl: "Садо = мавҷи механикӣ → модда лозим"
    },
    {
      q: "Дар занҷири барқӣ муқовиматро зиёд кунем (U ҳамон). Ҷараён чӣ мешавад?",
      draw: g => drawCircuit(g, false),
      o: opts("Кам мешавад — I = U/R", ["Зиёд мешавад", "Тағйир намекунад"]),
      expl: "I = U/R → R ↑ = I ↓"
    },
    {
      q: "Нур ба оина бо кунҷи 30° афтад ва инъикос меёбад. Агар оинаро кап кунем, чӣ мешавад?",
      draw: g => {
        g.strokeStyle = "#94a3b8"; g.lineWidth = 4;
        g.beginPath(); g.moveTo(100, 180); g.lineTo(340, 180); g.stroke();
        g.strokeStyle = "#fde047"; g.lineWidth = 3;
        g.beginPath(); g.moveTo(140, 60); g.lineTo(240, 180); g.stroke();
        g.beginPath(); g.moveTo(240, 180); g.lineTo(340, 60); g.stroke();
        g.setLineDash([4,4]); g.strokeStyle = "#64748b"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(240, 40); g.lineTo(240, 180); g.stroke(); g.setLineDash([]);
      },
      o: opts("Кунҷи инъикос ҳамон қадар боқӣ мемонад — қонун вобаста ба мавқеъи оинаст", ["Кунҷ тағйир меёбад", "Инъикос қатъ мешавад"]),
      expl: "∠α = ∠β ҳамеша"
    }
  ];

  function feedback(txt, good){
    const f = $("fkFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function updateHud(){
    $("fkRound").textContent = "Сценарий: " + Math.min(state.round + 1, state.total) + " / " + state.total;
    $("fkScore").textContent = "Хол: " + state.score;
  }

  function render(){
    ctx.clearRect(0, 0, CW, CH);
    if(state.cur) state.cur.draw(ctx);
  }

  function tick(){ render(); }

  function next(){
    if(state.round >= state.pool.length){ finish(); return; }
    state.cur = state.pool[state.round];
    state.answered = false;
    $("fkQ").textContent = state.cur.q;
    const box = $("fkOpts");
    box.innerHTML = "";
    state.cur.o.forEach(o => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = o.t;
      b.onclick = () => answer(b, o);
      box.appendChild(b);
    });
    $("fkStatus").textContent = "🔬 Пешгӯӣ кунед…";
    updateHud();
    render();
  }

  function answer(btn, o){
    if(state.answered) return;
    state.answered = true;
    state.round++;
    const correct = state.cur.o.find(x => x.ok);
    Array.from($("fkOpts").children).forEach(b => {
      b.disabled = true;
      if(b.textContent === correct.t) b.classList.add("good");
    });
    if(o.ok){
      state.correct++;
      state.score += 15;
      global.OFAudio.pop(4);
      btn.classList.add("good");
      feedback("✅ Дуруст! " + state.cur.expl, true);
    } else {
      state.wrong++;
      global.OFAudio.pop(1);
      btn.classList.add("bad");
      feedback("❌ " + state.cur.expl, false);
    }
    updateHud();
    setTimeout(next, 1800);
  }

  function finish(){
    $("fkStatus").textContent = "🏁 Анҷом";
    $("fkQ").textContent = `Анҷом! ${state.correct} пешгӯии дуруст аз ${state.total}.`;
    $("fkOpts").innerHTML = "";
    shell.finish({
      topic: "Физикаро кашф кун (пешгӯии натиҷа)",
      total: state.total, correct: state.correct, wrong: state.wrong, score: state.score,
      won: state.correct >= Math.ceil(state.total / 2),
      tip: state.wrong > 0 ? "Сценарийҳоро дар лабораторияҳои мувофиқ такрор кунед!" : "Офарин! Шумо мисли физик пешгӯӣ мекунед."
    });
    $("fkStartBtn").textContent = "🔄 Аз нав";
    $("fkStartBtn").disabled = false;
  }

  function reset(diff){
    state = {
      diff,
      pool: shuffle(SCENARIOS.slice()).slice(0, diff === "easy" ? 6 : 8),
      round: 0, correct: 0, wrong: 0, score: 0,
      answered: false, cur: null
    };
    state.total = state.pool.length;
    $("fkQ").textContent = "«▶ Оғоз»-ро пахш кунед — " + state.total + " сценарий!";
    $("fkOpts").innerHTML = "";
    $("fkStartBtn").textContent = "▶ Оғоз";
    $("fkStartBtn").disabled = false;
    $("fkStatus").textContent = "🔬 Омода аст";
    $("fkTheory").open = diff === "easy";
    feedback("Сценарияҳоро бинед ва натиҷаро пешгӯӣ кунед — физика дар ҳама ҷо аст!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("fkCanvas").getContext("2d");
    sim = global.OFSim.create(tick);
    $("fkStartBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.round >= state.total) reset(state.diff);
      $("fkStartBtn").disabled = true;
      state.round = 0;
      next();
    };
    shell = global.OFLabShell.init({
      gameId: "fizikaro-kashf-kun",
      title: "Физикаро кашф кун",
      emoji: "🔬",
      minGrade: 1, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
