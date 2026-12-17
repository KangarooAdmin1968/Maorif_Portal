(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  let shell = null;
  let mode = "eq";
  let mols = [], t = 0;
  let zn = { e: [], cu: 0, fade: 0, done: false };

  function reset(){
    t = 0;
    mols = [];
    for(let i = 0; i < 30; i++)
      mols.push({ no2: i < 12, x: rnd(-60, 60), y: rnd(-70, 70), ph: rnd(0, 6), sp: rnd(0.6, 1.3) });
    zn = { e: [], cu: 0, fade: 0, done: false };
  }

  // ============ МУВОЗИНАТ ============
  function eqTick(dt){
    t += dt;
    const T = +$("mvp-t").value;
    const target = 0.12 + (T / 100) * 0.75; // ҳиссаи NO2
    const cur = mols.filter(m => m.no2).length / mols.length;
    const drive = (target - cur) * 3;
    for(const m of mols){
      m.x += Math.sin(t * m.sp + m.ph) * 14 * dt;
      m.y += Math.cos(t * m.sp * 1.2 + m.ph) * 11 * dt;
      m.x = Math.max(-64, Math.min(64, m.x));
      m.y = Math.max(-72, Math.min(72, m.y));
      if(Math.random() < Math.abs(drive) * dt * 0.25)
        m.no2 = drive > 0;
    }
    const f = mols.filter(m => m.no2).length / mols.length;
    $("mvInfo").textContent = `NO₂: ${Math.round(f * 100)}% | N₂O₄: ${Math.round((1 - f) * 100)}%`;
    $("mvEq").innerHTML = `N₂O₄ (беранг) ⇌ 2NO₂ (қаҳваранг)<br>` +
      `Ҳарорат ↑ → NO₂ зиёд | Ҳарорат ↓ → N₂O₄ зиёд (Ле Шателе)`;
  }

  function eqDraw(ctx, tt){
    // ампулаи мӯҳркашуда
    const cx = 235, cy = 150, R = 88;
    ctx.fillStyle = "rgba(230,240,250,.35)";
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for(const m of mols){
      const x = cx + m.x, y = cy + m.y;
      if(m.no2){
        ctx.fillStyle = "#8d5a2b";
        ctx.beginPath(); ctx.arc(x, y, 5, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.fillStyle = "#e8dcc8";
        ctx.beginPath(); ctx.arc(x - 4, y, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.arc(x + 4, y, 4.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Ампулаи мӯҳркашуда", cx, cy + R + 18);
    // легенда
    ctx.fillStyle = "#8d5a2b"; ctx.beginPath(); ctx.arc(150, 268, 5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#475569"; ctx.textAlign = "left"; ctx.fillText("NO₂", 160, 272);
    ctx.fillStyle = "#e8dcc8"; ctx.beginPath(); ctx.arc(210, 268, 4.5, 0, Math.PI * 2); ctx.arc(218, 268, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#475569"; ctx.fillText("N₂O₄", 226, 272);
  }

  // ============ REDOX ============
  function redoxTick(dt){
    t += dt;
    if(zn.done) return;
    if(Math.random() < dt * 6) zn.e.push({ y: 118, a: 1 });
    for(const e of zn.e){ e.y += 55 * dt; e.a -= dt * 0.4; }
    zn.e = zn.e.filter(e => e.a > 0 && e.y < 218);
    zn.cu = Math.min(30, zn.cu + dt * 0.9);
    zn.fade = Math.min(1, zn.fade + dt * 0.03);
    if(zn.cu >= 30){
      zn.done = true;
      $("mvFeedback").textContent = "Реаксия анҷом ёфт: Zn⁰ − 2e⁻ → Zn²⁺; Cu²⁺ + 2e⁻ → Cu⁰";
    }
    $("mvInfo").textContent = `Cu фароомад: ${Math.round(zn.cu)}%`;
    $("mvEq").innerHTML = `Zn⁰ + Cu²⁺SO₄²⁻ → Zn²⁺SO₄²⁻ + Cu⁰<br>` +
      `<span style="color:#dc2626;">Zn — оксид шуд (электрон дод)</span> | ` +
      `<span style="color:#2563eb;">Cu²⁺ — барқарор шуд (электрон гирифт)</span>`;
  }

  function redoxDraw(ctx){
    const x = 235, y = 250, w = 220, h = 140;
    // стакан
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2, y - 8);
    ctx.quadraticCurveTo(x - w / 2, y, x - w / 2 + 8, y);
    ctx.lineTo(x + w / 2 - 8, y);
    ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 8);
    ctx.lineTo(x + w / 2, y - h); ctx.stroke();
    // маҳлул (кабуд — кам мешавад)
    const b = Math.round(120 + (1 - zn.fade) * 120);
    ctx.fillStyle = `rgba(80,140,${b},.55)`;
    ctx.fillRect(x - w / 2 + 3, y - h * 0.72, w - 6, h * 0.72 - 3);
    // пластинаи Zn
    ctx.fillStyle = "#aab3bd";
    ctx.fillRect(x - 10, y - h - 10, 20, h * 0.85);
    ctx.fillStyle = "#475569"; ctx.font = "800 10.5px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("Zn⁰", x, y - h - 16);
    // қабати Cu
    if(zn.cu > 0){
      ctx.fillStyle = "#c2691e";
      const ch = Math.min(h * 0.8, zn.cu * 2.4);
      ctx.fillRect(x - 12, y - 10 - ch, 24, ch);
      ctx.fillStyle = "#8a4a12"; ctx.font = "800 9.5px sans-serif";
      ctx.fillText("Cu⁰", x + 26, y - 20 - ch * 0.4);
    }
    // электронҳо дар пластина
    for(const e of zn.e){
      ctx.fillStyle = `rgba(253,224,71,${e.a})`;
      ctx.beginPath(); ctx.arc(x + Math.sin(e.y / 7) * 4, e.y, 2.6, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = "#475569"; ctx.font = "800 10px sans-serif"; ctx.textAlign = "left";
    ctx.fillText("e⁻", x + 12, 130);
    ctx.textAlign = "center";
    ctx.fillText(zn.done ? "Маҳлул тақрибан беранг (ZnSO₄)" : "CuSO₄ (кабуд)", x, y + 18);
  }

  function draw(ctx, cv){
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 258, cv.width, 42);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 258, cv.width, 5);
    if(mode === "eq") eqDraw(ctx, 0); else redoxDraw(ctx);
  }

  const QUIZ = [
    { q: "Принсипи Ле Шателе мегӯяд:", o: ["Система ба таъсири беруна муқобилат мекунад", "Газҳо ҳамеша васеъ мешаванд", "Масса нигоҳ дошта мешавад"], c: 0 },
    { q: "Ҳароратро баланд кардан N₂O₄ ⇌ 2NO₂-ро…", o: ["ба NO₂ мегузаронад", "ба N₂O₄ мегузаронад", "тағйир намедиҳад"], c: 0 },
    { q: "Оксидшавӣ — ин…", o: ["довии электронҳо", "гирифтани электронҳо", "ҳалшавӣ"], c: 0 },
    { q: "Дар Zn + CuSO₄ кадом элемент оксид мешавад?", o: ["Zn", "Cu", "S"], c: 0 },
    { q: "Реаксияи баръаксшаванда маънои чӣ дорад?", o: ["Ба ҳарду тараф меравад", "Танҳо пеш", "Танҳо қафо"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "muvozinat",
      title: "Мувозинат ва оксидшавӣ",
      emoji: "⇄",
      minGrade: 10, maxGrade: 11,
      onStart: () => reset(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    document.querySelectorAll(".mv-mode").forEach(b => {
      b.onclick = () => {
        mode = b.dataset.m; reset();
        document.querySelectorAll(".mv-mode").forEach(x => x.classList.toggle("active", x === b));
        $("mvp-t").parentElement.style.display = mode === "eq" ? "" : "none";
        $("mvFeedback").textContent = mode === "eq"
          ? "Ҳароратро тағйир диҳед — ранги газ мувозинатро нишон медиҳад!"
          : "Пластинаи Zn дар маҳлули CuSO₄ — электронҳоро тамошо кунед!";
        window.OXAudio.click();
      };
    });
    $("mvp-t").oninput = () => { $("mvv-t").textContent = $("mvp-t").value; };

    $("mvQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("mvQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("mvQuizProg"), q: $("mvQuizQ"), opts: $("mvQuizOpts"), questions: qs,
        feedback: ok => { $("mvFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("mvQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Мувозинат ва оксидшавӣ", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("mvCanvas"), ctx = cv.getContext("2d");
    reset();
    const sim = window.OXSim.create(dt => {
      if(mode === "eq") eqTick(dt); else redoxTick(dt);
      draw(ctx, cv);
    });
    sim.start();
  });
})();
