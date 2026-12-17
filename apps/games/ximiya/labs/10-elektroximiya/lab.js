(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);
  const BX = 235, BY = 250, BW = 300, BH = 150; // стакан
  const CAT = BX - 90, AN = BX + 90; // электродҳо

  const MODES = {
    cucl2: {
      name: "CuCl₂",
      cat: "Cu²⁺", an: "Cl⁻",
      catColor: "#ef4444", anColor: "#4ade80",
      catProd: "cu", anProd: "gas",
      catLabel: "Cu фаро мешинад", anLabel: "Cl₂ ҳосил мешавад",
      solColor: "rgba(100,170,235,.45)", battery: true
    },
    nacl: {
      name: "NaCl (маҳлул)",
      cat: "H⁺", an: "Cl⁻",
      catColor: "#38bdf8", anColor: "#4ade80",
      catProd: "gas", anProd: "gas",
      catLabel: "H₂ ҳосил мешавад", anLabel: "Cl₂ ҳосил мешавад",
      solColor: "rgba(190,225,255,.5)", battery: true
    },
    galv: {
      name: "Zn–Cu гальваникӣ",
      cat: "Cu²⁺", an: "SO₄²⁻",
      catColor: "#ef4444", anColor: "#a78bfa",
      catProd: "cu", anProd: "none",
      catLabel: "Cu меҷӯшад", anLabel: "Zn ҳал мешавад",
      solColor: "rgba(120,180,255,.45)", battery: false
    }
  };

  let shell = null;
  let mode = "cucl2";
  let ions = [], bubbles = [], depo = 0, dissol = 0, t = 0, electrons = [];

  function reset(){
    ions = []; bubbles = []; depo = 0; dissol = 0; electrons = [];
    const m = MODES[mode];
    for(let i = 0; i < 14; i++)
      ions.push({ s: 1, x: BX + rnd(-120, 120), y: BY - rnd(30, 120), c: m.catColor });
    for(let i = 0; i < 14; i++)
      ions.push({ s: -1, x: BX + rnd(-120, 120), y: BY - rnd(30, 120), c: m.anColor });
  }

  function drawElectrode(ctx, x, label, neg){
    // сими боло то электрод
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(x, 44); ctx.lineTo(x, BY - BH - 30); ctx.stroke();
    ctx.fillStyle = mode === "galv" ? (neg ? "#b4b9c2" : "#d98d4a") : "#9aa3ad";
    ctx.fillRect(x - 6, BY - BH - 28, 12, BH - 40);
    ctx.fillStyle = "#334155"; ctx.font = "900 13px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(neg ? "−" : "+", x, 38);
    ctx.fillStyle = "#475569"; ctx.font = "800 10.5px sans-serif";
    ctx.fillText(neg ? label + " (катод)" : label + " (анод)", x, BY + 18);
  }

  function draw(ctx, cv, tt){
    ctx.clearRect(0, 0, cv.width, cv.height);
    const m = MODES[mode];
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 252, cv.width, 48);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 252, cv.width, 5);

    // сими боло
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(CAT, 44); ctx.lineTo(AN, 44); ctx.stroke();
    if(m.battery){
      // батарея дар миёна
      ctx.fillStyle = "#1e293b"; ctx.fillRect(BX - 16, 34, 32, 20);
      ctx.fillStyle = "#f8fafc"; ctx.fillRect(BX - 4, 34, 4, 20);
      ctx.fillStyle = "#f8fafc"; ctx.font = "900 10px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("− | +", BX, 30);
      ctx.fillText("Батарея", BX, 70);
    } else {
      // вольтметр
      ctx.fillStyle = "#fef3c7"; ctx.strokeStyle = "#b45309"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(BX, 44, 14, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#92400e"; ctx.font = "900 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("V", BX, 48);
      ctx.fillStyle = "#475569"; ctx.font = "800 10px sans-serif";
      ctx.fillText("1,1 В", BX, 72);
    }
    // электронҳо дар сим (гальваникӣ)
    if(!m.battery){
      for(const e of electrons){
        ctx.fillStyle = "#fde047";
        ctx.beginPath(); ctx.arc(e.x, 41 + Math.sin(e.x / 8) * 1.5, 2.6, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = "#64748b"; ctx.font = "800 9.5px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("e⁻ →", BX + 60, 34);
    }

    // стакан
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(BX - BW / 2, BY - BH); ctx.lineTo(BX - BW / 2, BY - 8);
    ctx.quadraticCurveTo(BX - BW / 2, BY, BX - BW / 2 + 8, BY);
    ctx.lineTo(BX + BW / 2 - 8, BY);
    ctx.quadraticCurveTo(BX + BW / 2, BY, BX + BW / 2, BY - 8);
    ctx.lineTo(BX + BW / 2, BY - BH); ctx.stroke();
    ctx.fillStyle = m.solColor;
    ctx.fillRect(BX - BW / 2 + 3, BY - BH + 18, BW - 6, BH - 21);

    const galv = !m.battery;
    drawElectrode(ctx, CAT, galv ? "Cu" : "Катод", true);
    drawElectrode(ctx, AN, galv ? "Zn" : "Анод", false);

    // қабати Cu дар катод
    if(depo > 0){
      ctx.fillStyle = "#c2691e";
      const h = Math.min(BH - 45, depo * 3);
      ctx.fillRect(CAT - 7, BY - 16 - h, 14, h);
    }
    // дар гальваникӣ Zn кам мешавад (dissol) — бориктар
    if(galv && dissol > 0){
      ctx.fillStyle = "#b4b9c2";
      const w = Math.max(3, 12 - dissol * 0.15);
      ctx.fillRect(AN - w / 2, BY - BH - 28, w, BH - 40);
    }

    // ионҳо
    ctx.font = "800 7.5px sans-serif"; ctx.textAlign = "center";
    for(const i of ions){
      ctx.fillStyle = i.c;
      ctx.beginPath(); ctx.arc(i.x, i.y, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#fff";
      ctx.fillText(i.s > 0 ? "+" : "−", i.x, i.y + 2.5);
    }
    // ҳубобчаҳо
    for(const b of bubbles){
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
    }

    // тамғаҳои маҳсулот
    ctx.fillStyle = "#475569"; ctx.font = "800 10.5px sans-serif"; ctx.textAlign = "center";
    ctx.fillText(m.catLabel, CAT, BY - BH - 36);
    ctx.fillText(m.anLabel, AN, BY - BH - 36);
  }

  function tick(dt){
    t += dt;
    const m = MODES[mode];
    const on = mode === "galv" || $("elPower").checked;
    const minY = BY - BH + 22, maxY = BY - 16;
    for(const i of ions){
      const target = i.s > 0 ? CAT : AN;
      if(on){
        i.x += (target - i.x) * dt * 0.35;
        i.y += Math.sin(t * 2 + i.x) * dt * 14;
      } else {
        i.x += rnd(-1, 1) * 24 * dt; i.y += rnd(-1, 1) * 20 * dt;
      }
      i.x = Math.max(BX - BW / 2 + 10, Math.min(BX + BW / 2 - 10, i.x));
      i.y = Math.max(minY, Math.min(maxY, i.y));
      // расид ба электрод → аз нав
      if(on && Math.abs(i.x - target) < 10){
        if(i.s > 0 && m.catProd === "cu") depo += 0.12;
        if(i.s > 0 && m.catProd === "gas") bubbles.push({ x: CAT + rnd(-5, 5), y: BY - 30, r: rnd(2, 3.5), vy: rnd(30, 60) });
        if(i.s < 0 && m.anProd === "gas") bubbles.push({ x: AN + rnd(-5, 5), y: BY - 30, r: rnd(2, 3.5), vy: rnd(30, 60) });
        if(mode === "galv" && i.s < 0) dissol += 0.2;
        i.x = BX + rnd(-120, 120); i.y = BY - rnd(30, 120);
      }
    }
    for(const b of bubbles) b.y -= b.vy * dt;
    bubbles = bubbles.filter(b => b.y > BY - BH + 20);
    if(mode === "galv"){
      if(Math.random() < dt * 14) electrons.push({ x: AN });
      for(const e of electrons) e.x -= 130 * dt; // Zn(+)→Cu(−): e аз анод ба катод
      electrons = electrons.filter(e => e.x > CAT);
    }
    $("elTime").textContent = `⏱ ${Math.round(t)} с`;
  }

  const QUIZ = [
    { q: "Катионҳо ба куҷо ҳаракат мекунанд?", o: ["Ба катод (−)", "Ба анод (+)", "Боло мепаранд"], c: 0 },
    { q: "Дар электролизи CuCl₂ дар катод чӣ ҳосил мешавад?", o: ["Мис (Cu)", "Хлор", "Водород"], c: 0 },
    { q: "Дар ячейкаи гальваникӣ Zn–Cu электронҳо мераванд:", o: ["Zn → Cu", "Cu → Zn", "Ҳаракат намекунанд"], c: 0 },
    { q: "Анод кадом шаҳодат дорад?", o: ["Мусбат (+)", "Манфӣ (−)", "Бетараф"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "elektroximiya",
      title: "Электрохимия ва электролиз",
      emoji: "🔋",
      minGrade: 9, maxGrade: 11,
      onStart: () => reset(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    document.querySelectorAll(".el-mode").forEach(b => {
      b.onclick = () => {
        mode = b.dataset.m; t = 0; reset();
        document.querySelectorAll(".el-mode").forEach(x => x.classList.toggle("active", x === b));
        $("elMode").textContent = `Реҷа: ${MODES[mode].name}`;
        $("elPower").parentElement.style.display = MODES[mode].battery ? "" : "none";
        $("elPower").parentElement.nextElementSibling.style.display = MODES[mode].battery ? "" : "none";
        window.OXAudio.click();
      };
    });
    $("elMode").textContent = `Реҷа: ${MODES[mode].name}`;

    $("elQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("elQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("elQuizProg"), q: $("elQuizQ"), opts: $("elQuizOpts"), questions: qs,
        feedback: ok => { $("elFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("elQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Электрохимия", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("elCanvas"), ctx = cv.getContext("2d");
    reset();
    const sim = window.OXSim.create(dt => { tick(dt); draw(ctx, cv, performance.now() / 1000); });
    sim.start();
  });
})();
