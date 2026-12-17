(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const W = 470, H = 270;

  let shell = null, sim = null;
  let parts = [], t = 0, running = false;
  let collisions = 0, products = 0, history = [];

  function params(){
    return {
      temp: +$("srp-temp").value,
      conc: +$("srp-conc").value,
      cat: $("srp-cat").checked
    };
  }

  function reset(){
    const p = params();
    parts = [];
    const nA = Math.round(p.conc / 2), nB = p.conc - nA;
    for(let i = 0; i < nA; i++) parts.push(spawn("A"));
    for(let i = 0; i < nB; i++) parts.push(spawn("B"));
    t = 0; collisions = 0; products = 0; history = [[0, 0]];
    updateHUD();
    drawGraph();
  }

  function spawn(type){
    return { type, x: rnd(8, W - 8), y: rnd(8, H - 8),
             vx: rnd(-1, 1), vy: rnd(-1, 1), r: type === "C" ? 7 : 5 };
  }

  function speedBase(){
    const p = params();
    return 40 + p.temp * 1.6; // px/s
  }

  function updateHUD(){
    $("srColl").textContent = `💥 Бархӯрдҳо: ${collisions}`;
    $("srProd").textContent = `🟢 Маҳсулот: ${products}`;
    $("srTime").textContent = `⏱ ${Math.round(t)} с`;
  }

  function tick(dt){
    if(!running) return;
    t += dt;
    const p = params();
    const spd = speedBase();
    const prob = p.cat ? 0.38 : 0.07;
    for(const a of parts){
      a.x += a.vx * spd * dt; a.y += a.vy * spd * dt;
      if(a.x < a.r){ a.x = a.r; a.vx = Math.abs(a.vx); }
      if(a.x > W - a.r){ a.x = W - a.r; a.vx = -Math.abs(a.vx); }
      if(a.y < a.r){ a.y = a.r; a.vy = Math.abs(a.vy); }
      if(a.y > H - a.r){ a.y = H - a.r; a.vy = -Math.abs(a.vy); }
    }
    // бархӯрдҳо A+B
    for(let i = 0; i < parts.length; i++){
      const a = parts[i];
      if(a.type !== "A") continue;
      for(let j = 0; j < parts.length; j++){
        const b = parts[j];
        if(b.type !== "B") continue;
        const dx = a.x - b.x, dy = a.y - b.y;
        if(dx * dx + dy * dy < (a.r + b.r) * (a.r + b.r)){
          collisions++;
          // акс
          const m = (dx * dx + dy * dy) || 1;
          a.vx = dx / Math.sqrt(m); a.vy = dy / Math.sqrt(m);
          b.vx = -dx / Math.sqrt(m); b.vy = -dy / Math.sqrt(m);
          if(Math.random() < prob){
            a.type = "C"; a.r = 7; a.vx *= 0.4; a.vy *= 0.4;
            b.type = "C"; b.r = 7; b.vx *= 0.4; b.vy *= 0.4;
            products += 2;
            window.OXAudio.tone && window.OXAudio.tone(700, 0.05);
          }
          break;
        }
      }
    }
    if(history[history.length - 1][0] < Math.floor(t))
      history.push([Math.floor(t), products]);
    updateHUD();
    drawGraph();
  }

  const COLORS = { A: "#ef4444", B: "#38bdf8", C: "#4ade80" };

  function draw(ctx){
    for(const a of parts){
      ctx.fillStyle = COLORS[a.type];
      ctx.beginPath(); ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath(); ctx.arc(a.x - a.r * 0.3, a.y - a.r * 0.3, a.r * 0.35, 0, Math.PI * 2); ctx.fill();
    }
    if(!parts.some(p => p.type === "A" || p.type === "B") && parts.length){
      ctx.fillStyle = "rgba(255,255,255,.9)"; ctx.font = "900 17px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Реаксия ба анҷом расид!", W / 2, H / 2);
    }
  }

  function drawGraph(){
    const g = $("srGraph"), c = g.getContext("2d");
    c.clearRect(0, 0, g.width, g.height);
    const maxT = Math.max(30, history[history.length - 1] ? history[history.length - 1][0] : 30);
    const maxP = Math.max(params().conc, 10);
    // чаҳорчӯба
    c.strokeStyle = "#cbd5e1"; c.lineWidth = 1;
    c.beginPath(); c.moveTo(36, 8); c.lineTo(36, 108); c.lineTo(458, 108); c.stroke();
    c.fillStyle = "#64748b"; c.font = "9.5px sans-serif"; c.textAlign = "right";
    for(let v = 0; v <= maxP; v += Math.ceil(maxP / 4)){
      const y = 108 - v / maxP * 96;
      c.fillText(v, 30, y + 3);
      c.strokeStyle = "#eef2f7"; c.beginPath(); c.moveTo(36, y); c.lineTo(458, y); c.stroke();
    }
    c.textAlign = "center";
    c.fillText("с", 452, 122);
    c.fillText(Math.round(maxT), 442, 118);
    // хат
    c.strokeStyle = "#16a34a"; c.lineWidth = 2.5; c.beginPath();
    history.forEach(([tt, pp], i) => {
      const x = 36 + tt / maxT * 420, y = 108 - pp / maxP * 96;
      i ? c.lineTo(x, y) : c.moveTo(x, y);
    });
    c.stroke();
  }

  const QUIZ = [
    { q: "Баланд кардани ҳарорат реаксияро…", o: ["тез мекунад", "суст мекунад", "ташвиш надорад"], c: 0 },
    { q: "Катализатор чӣ кор мекунад?", o: ["Энергияи фаъолшавӣро кам мекунад", "Реагентҳоро зиёд мекунад", "Маҳсулотро мехӯрад"], c: 0 },
    { q: "Консентратсияи баланд маънои чӣ дорад?", o: ["Зарраҳои бештар дар ҳамин ҳаҷм", "Об бештар", "Ҳарорат баландтар"], c: 0 },
    { q: "Барои реаксия зарраҳо бояд…", o: ["бархӯрд кунанд", "хомӯш бимонанд", "ях кунанд"], c: 0 },
    { q: "Нони хамир дар гармӣ тезтар… чаро?", o: ["Ҳарорат ферментҳоро фаъол мекунад", "Ҳаво гарм аст", "Шакар зиёд мешавад"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "sureat-reaksiya",
      title: "Суръати реаксия",
      emoji: "⚡",
      minGrade: 8, maxGrade: 11,
      onStart: () => reset(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    [["temp", "°C"], ["conc", " зарра"]].forEach(([k, u]) => {
      const inp = $("srp-" + k);
      inp.oninput = () => { $("srv-" + k).textContent = inp.value; if(!running) reset(); };
    });
    $("srp-cat").onchange = () => { if(!running) reset(); };

    $("srStartBtn").onclick = () => {
      running = !running;
      $("srStartBtn").textContent = running ? "⏸ Таваққуф" : "▶ Идома";
      window.OXAudio.click();
    };
    $("srResetBtn").onclick = () => { running = false; $("srStartBtn").textContent = "▶ Оғоз"; reset(); window.OXAudio.click(); };
    $("srQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("srQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("srQuizProg"), q: $("srQuizQ"), opts: $("srQuizOpts"), questions: qs,
        feedback: ok => { $("srFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("srQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Суръати реаксия", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("srCanvas"), ctx = cv.getContext("2d");
    reset();
    sim = window.OXSim.create(dt => { tick(dt); draw(ctx); });
    sim.start();
  });
})();
