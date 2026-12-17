(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const CX1 = 150, CX2 = 320, CBOT = 250; // силиндр

  let shell = null;
  let parts = [];

  function vals(){
    return {
      T: +$("gzp-t").value,
      vpos: +$("gzp-v").value,           // 30..100
      n: +$("gzp-n").value
    };
  }

  function pistonY(){ const { vpos } = vals(); return 60 + (vpos - 30) / 70 * 140; }
  function Vlit(){ return +($("gzp-v").value / 60).toFixed(2); }
  function pressure(){
    const { T, n } = vals();
    return Math.round(101 * (n / 20) * (T / 300) / Vlit());
  }

  function rebuild(){
    const { n } = vals();
    const py = pistonY() + 26;
    while(parts.length < n) parts.push({ x: rnd(CX1 + 8, CX2 - 8), y: rnd(py + 6, CBOT - 8), vx: rnd(-1, 1), vy: rnd(-1, 1) });
    parts = parts.slice(0, n);
    updateHUD();
  }

  function updateHUD(){
    const { T } = vals();
    const P = pressure(), V = Vlit();
    $("gzP").textContent = `P = ${P} кПа`;
    $("gzV").textContent = `V = ${V.toFixed(1)} л`;
    $("gzT").textContent = `T = ${T} К`;
    $("gzLaw").innerHTML =
      `PV = nRT &nbsp;→&nbsp; P·V = ${(P * V / 100).toFixed(1)}·10² &nbsp;|&nbsp; ` +
      `V/T = ${(V / T * 1000).toFixed(2)}·10⁻³ &nbsp;|&nbsp; P/T = ${(P / T).toFixed(2)}`;
  }

  function draw(ctx, cv, tt){
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 252, cv.width, 48);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 252, cv.width, 5);
    const { T } = vals();
    const py = pistonY();

    // силиндр
    ctx.fillStyle = "rgba(190,225,255,.35)";
    ctx.fillRect(CX1, py + 22, CX2 - CX1, CBOT - py - 22);
    ctx.strokeStyle = "#8fa6bb"; ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(CX1, 40); ctx.lineTo(CX1, CBOT); ctx.lineTo(CX2, CBOT); ctx.lineTo(CX2, 40);
    ctx.stroke();
    // поршень
    ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2;
    ctx.fillRect(CX1 + 2, py, CX2 - CX1 - 4, 20);
    ctx.strokeRect(CX1 + 2, py, CX2 - CX1 - 4, 20);
    ctx.fillRect(BX(), py - 26, 14, 26);
    function BX(){ return (CX1 + CX2) / 2 - 7; }

    // градусник
    ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(`T = ${T} К`, 340, 70);
    const th = (T - 150) / 450;
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 4; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(336, 180); ctx.lineTo(336, 80); ctx.stroke();
    ctx.strokeStyle = "#ef4444"; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(336, 180); ctx.lineTo(336, 180 - th * 96); ctx.stroke();
    ctx.fillStyle = "#ef4444"; ctx.beginPath(); ctx.arc(336, 186, 7, 0, Math.PI * 2); ctx.fill();

    // манометр
    ctx.fillStyle = "#fef3c7"; ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(90, 110, 30, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    const P = pressure();
    const ang = Math.PI * 0.75 + Math.min(1, P / 300) * Math.PI * 1.5;
    ctx.strokeStyle = "#dc2626"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(90, 110); ctx.lineTo(90 + Math.cos(ang) * 22, 110 + Math.sin(ang) * 22); ctx.stroke();
    ctx.fillStyle = "#92400e"; ctx.font = "900 12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`${P} кПа`, 90, 155);
    ctx.fillText("P", 90, 122);

    // зарраҳо
    for(const a of parts){
      ctx.fillStyle = "#38bdf8";
      ctx.beginPath(); ctx.arc(a.x, a.y, 4, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,.4)";
      ctx.beginPath(); ctx.arc(a.x - 1.2, a.y - 1.2, 1.4, 0, Math.PI * 2); ctx.fill();
    }
    // тамғаи ҳаҷм
    ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`V = ${Vlit().toFixed(1)} л`, (CX1 + CX2) / 2, CBOT + 16);
  }

  function tick(dt){
    const { T } = vals();
    const spd = 30 + T * 0.45;
    const top = pistonY() + 24;
    for(const a of parts){
      a.x += a.vx * spd * dt; a.y += a.vy * spd * dt;
      if(a.x < CX1 + 6){ a.x = CX1 + 6; a.vx = Math.abs(a.vx); }
      if(a.x > CX2 - 6){ a.x = CX2 - 6; a.vx = -Math.abs(a.vx); }
      if(a.y < top + 4){ a.y = top + 4; a.vy = Math.abs(a.vy); }
      if(a.y > CBOT - 6){ a.y = CBOT - 6; a.vy = -Math.abs(a.vy); }
    }
  }

  const QUIZ = [
    { q: "Агар V кам шавад (T=const), P чӣ мешавад?", o: ["Афзоиш меёбад", "Кам мешавад", "Тағйир намеёбад"], c: 0 },
    { q: "P·V = const кадом қонун аст?", o: ["Бойл-Мариотт", "Гей-Люссак", "Шарл"], c: 0 },
    { q: "Агар T афзоиш ёбад, зарраҳо…", o: ["тезтар ҳаракат мекунанд", "суст мешаванд", "ях мекунанд"], c: 0 },
    { q: "PV = nRT-и «n» чист?", o: ["Миқдори модда (мол)", "Шумораи атомҳо", "Ҳаҷм"], c: 0 },
    { q: "Дар V=const агар T дукарата шавад, P…", o: ["дукарата мешавад", "нисф мешавад", "ҳамон мемонад"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "gazlar",
      title: "Газҳо ва қонунҳои газ",
      emoji: "💨",
      minGrade: 8, maxGrade: 11,
      onStart: () => rebuild(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    [["t", " К", "gzv-t"], ["v", "", "gzv-v"], ["n", "", "gzv-n"]].forEach(([k, u, o]) => {
      const inp = $("gzp-" + k);
      inp.oninput = () => {
        if(k === "v") $(o).textContent = (+inp.value / 60).toFixed(1);
        else $(o).textContent = inp.value;
        rebuild();
      };
    });

    $("gzQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("gzQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("gzQuizProg"), q: $("gzQuizQ"), opts: $("gzQuizOpts"), questions: qs,
        feedback: ok => { $("gzFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("gzQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Қонунҳои газ", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("gzCanvas"), ctx = cv.getContext("2d");
    rebuild();
    const sim = window.OXSim.create(dt => { tick(dt); updateHUD(); draw(ctx, cv, 0); });
    sim.start();
  });
})();
