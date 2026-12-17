(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const M_NACL = 58.5;

  let shell = null;
  let dots = [], pile = [];

  function vals(){
    return { V: +$("mhp-v").value, m: +$("mhp-m").value, T: +$("mhp-t").value };
  }

  function solubility(T){ return 36 + 0.045 * (T - 20); } // г NaCl бар 100 мл об

  function calc(){
    const { V, m, T } = vals();
    const max = V / 100 * solubility(T);
    const dis = Math.min(m, max);
    const ex = m - dis;
    const w = dis / (V + dis) * 100;
    const C = (dis / M_NACL) / (V / 1000);
    return { V, m, T, dis, ex, w, C, sat: m >= max };
  }

  function rebuild(){
    const r = calc();
    dots = [];
    const n = Math.min(90, Math.round(r.dis * 1.6));
    for(let i = 0; i < n; i++)
      dots.push({ x: rnd(-58, 58), y: rnd(-98, -8), ph: rnd(0, 6) });
    pile = [];
    const np = Math.min(80, Math.round(r.ex * 2));
    for(let i = 0; i < np; i++)
      pile.push({ x: rnd(-55, 55), y: rnd(-6, -1) });

    $("mhW").textContent = `ω = ${r.w.toFixed(1)}%`;
    $("mhC").textContent = `C = ${r.C.toFixed(2)} мол/л`;
    $("mhSat").textContent = r.ex > 0.5 ? "Маҳлул: сершуда" : "Маҳлул: сернашуда";
    $("mhResult").innerHTML =
      `m(ҳалшуда) = <b>${r.dis.toFixed(1)} г</b> &nbsp;|&nbsp; ω = ${r.w.toFixed(1)}% &nbsp;|&nbsp; ` +
      `n = ${(r.dis / M_NACL).toFixed(3)} мол &nbsp;|&nbsp; C = <b>${r.C.toFixed(2)} мол/л</b>` +
      (r.ex > 0.5 ? `<br><span class="warn">⚠ ${r.ex.toFixed(1)} г ҳал нашуд — ҳадди ҳалшавӣ ≈ ${solubility(r.T).toFixed(0)} г/100мл дар ${r.T}°C</span>`
                  : `<br><span class="ok">✓ Ҳама модда ҳал шуд</span>`);
    $("mhFeedback").textContent = r.ex > 0.5
      ? "Маҳлул сершуда аст! Об илова кунед ё ҳароратро баланд кунед."
      : `Маҳлули ${r.w.toFixed(1)}%-ӣ омода аст. ω = m(модда)/m(маҳлул)×100%`;
  }

  function draw(ctx, cv, t){
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 238, cv.width, 42);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 238, cv.width, 5);
    const { V, T } = vals();
    const x = 235, y = 232, w = 140;
    const h = 60 + (V - 50) / 250 * 120;
    // стакан
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2, y - 8);
    ctx.quadraticCurveTo(x - w / 2, y, x - w / 2 + 8, y);
    ctx.lineTo(x + w / 2 - 8, y);
    ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 8);
    ctx.lineTo(x + w / 2, y - h); ctx.stroke();
    // об
    const wy = y - h * 0.82;
    ctx.fillStyle = "rgba(150,215,255,.5)";
    ctx.fillRect(x - w / 2 + 3, wy, w - 6, y - wy - 3);
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 1.4;
    ctx.beginPath();
    for(let i = 0; i <= 8; i++){
      const px = x - w / 2 + 3 + (w - 6) * i / 8;
      const py = wy + Math.sin(i * 1.9 + t * 2.2) * 1.6;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
    // ионҳои ҳалшуда
    for(const d of dots){
      const dx = x + d.x + Math.sin(t + d.ph) * 3;
      const dy = wy + 12 + ((d.y + 100) / 100) * (y - wy - 20);
      ctx.fillStyle = "#e2e8f0"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(dx, dy, 2.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // қаъри ҳалнашуда
    for(const p of pile){
      ctx.fillStyle = "#f1f5f9"; ctx.strokeStyle = "#cbd5e1";
      ctx.beginPath(); ctx.arc(x + p.x, y - 4 + p.y, 2.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    }
    // тамғаҳо
    ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(`V = ${V} мл, t = ${T}°C`, x, y + 16);
    ctx.textAlign = "left";
    ctx.fillText(`${V} мл`, x + w / 2 + 12, wy + 4);
    ctx.strokeStyle = "#94a3b8";
    ctx.beginPath(); ctx.moveTo(x + w / 2 + 4, wy); ctx.lineTo(x + w / 2 + 10, wy); ctx.stroke();
  }

  const QUIZ = [
    { q: "ω — фоизи массаӣ чӣ тавр ҳисоб мешавад?", o: ["m(модда)/m(маҳлул)×100%", "m(об)/m(модда)", "V×m"], c: 0 },
    { q: "20 г намак дар 100 мл об: ω ≈ ?", o: ["16,7%", "20%", "25%"], c: 0 },
    { q: "Агар модда ҳал нашавад, маҳлул…", o: ["сершуда аст", "сернашуда аст", "холӣ аст"], c: 0 },
    { q: "C = n/V кадом воҳид дорад?", o: ["мол/л", "г/л", "мл"], c: 0 },
    { q: "Ҳароратро баланд кардан ҳалшавии NaCl-ро…", o: ["каме зиёд мекунад", "ҳеҷ тағйир намедиҳад", "хеле кам мекунад"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "mahlulho",
      title: "Маҳлулҳо ва консентратсия",
      emoji: "🧂",
      minGrade: 8, maxGrade: 11,
      onStart: () => rebuild(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    [["v", " мл"], ["m", " г"], ["t", "°C"]].forEach(([k, u]) => {
      const inp = $("mhp-" + k);
      inp.oninput = () => { $("mhv-" + k).textContent = inp.value; rebuild(); };
    });

    $("mhNoteBtn").onclick = () => {
      const r = calc();
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${r.V}</td><td>${r.m}</td><td><b>${r.w.toFixed(1)}%</b></td><td>${r.C.toFixed(2)}</td><td>${r.ex > 0.5 ? "⚠ сершуда" : "✓"}</td>`;
      $("mhTableBody").prepend(tr);
      window.OXAudio.click();
    };
    $("mhQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("mhQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("mhQuizProg"), q: $("mhQuizQ"), opts: $("mhQuizOpts"), questions: qs,
        feedback: ok => { $("mhFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("mhQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Маҳлулҳо ва консентратсия", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("mhCanvas"), ctx = cv.getContext("2d");
    rebuild();
    const sim = window.OXSim.create(dt => draw(ctx, cv, performance.now() / 1000));
    sim.start();
  });
})();
