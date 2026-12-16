(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 300;
  const N_AIR = 1.00, N_WATER = 1.33;

  let shell, sim, ctx, state;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function rad(d){ return d * Math.PI / 180; }
  function deg(r){ return r * 180 / Math.PI; }

  // Нуқтаи тамос дар марказ (220,150)
  const PX = 220, PY = 150;

  function drawNormal(){
    const g = ctx;
    g.setLineDash([5, 5]);
    g.strokeStyle = "rgba(148,163,184,.7)"; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(PX, 30); g.lineTo(PX, 270); g.stroke();
    g.setLineDash([]);
    g.fillStyle = "var(--gs-muted)"; g.font = "10px Segoe UI";
    g.fillText("нормал", PX + 6, 42);
  }

  function drawMirror(){
    const g = ctx;
    // Оинаи уфуқӣ дар y = PY
    g.strokeStyle = "#94a3b8"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(60, PY); g.lineTo(380, PY); g.stroke();
    // Хашхаш (қафои оина)
    g.strokeStyle = "rgba(148,163,184,.5)"; g.lineWidth = 1.2;
    for(let x = 70; x < 380; x += 14){
      g.beginPath(); g.moveTo(x, PY + 2); g.lineTo(x - 6, PY + 12); g.stroke();
    }
    g.fillStyle = "var(--gs-muted)"; g.font = "11px Segoe UI";
    g.fillText("оина", 390, PY + 14);

    const a = rad(state.alpha);
    // Нури афтоданда: аз чап-боло ба нуқта
    const ix = PX - 160 * Math.sin(a), iy = PY - 160 * Math.cos(a);
    g.strokeStyle = "#fde047"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(ix, iy); g.lineTo(PX, PY); g.stroke();
    arrowHead(g, ix, iy, PX, PY, "#fde047");
    // Нури инъикосёфта: ба рост-боло
    const rx = PX + 160 * Math.sin(a), ry = PY - 160 * Math.cos(a);
    g.strokeStyle = "#fbbf24"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(PX, PY); g.lineTo(rx, ry); g.stroke();
    arrowHead(g, PX, PY, rx, ry, "#fbbf24");
    // Кунҷҳо
    angleArc(g, PY - 60, PY, a, "α");
    // Ҳамоҳангсози α нисбати нормал
    g.strokeStyle = "#38bdf8"; g.lineWidth = 1.6;
    g.beginPath(); g.arc(PX, PY, 42, -Math.PI / 2 - a, -Math.PI / 2); g.stroke();
    g.fillStyle = "#38bdf8"; g.font = "bold 13px Segoe UI";
    g.fillText("α = " + state.alpha + "°", PX - 50 - Math.sin(a) * 30, PY - 55 - Math.cos(a) * 10);
    g.strokeStyle = "#34d399";
    g.beginPath(); g.arc(PX, PY, 42, -Math.PI / 2, -Math.PI / 2 + a); g.stroke();
    g.fillStyle = "#34d399";
    g.fillText("β = " + state.alpha + "°", PX + 40 + Math.sin(a) * 30, PY - 55 - Math.cos(a) * 10);
  }

  function drawRefraction(){
    const g = ctx;
    // Муҳити боло: ҳаво; поён: об
    g.fillStyle = "rgba(56,189,248,.25)";
    g.fillRect(40, PY, 360, 110);
    g.strokeStyle = "#38bdf8"; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(40, PY); g.lineTo(400, PY); g.stroke();
    g.fillStyle = "var(--gs-muted)"; g.font = "11px Segoe UI";
    g.fillText("ҳаво  n₁ = 1,00", 48, PY - 8);
    g.fillText("об    n₂ = 1,33", 48, PY + 16);

    const a = rad(state.alpha);
    // Нури афтоданда
    const ix = PX - 140 * Math.sin(a), iy = PY - 140 * Math.cos(a);
    g.strokeStyle = "#fde047"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(ix, iy); g.lineTo(PX, PY); g.stroke();
    arrowHead(g, ix, iy, PX, PY, "#fde047");

    // Шикаст: sinγ = n1·sinα / n2
    const sinG = N_AIR * Math.sin(a) / N_WATER;
    const gAngle = Math.asin(Math.min(1, sinG));
    const rx = PX + 120 * Math.sin(gAngle), ry = PY + 120 * Math.cos(gAngle);
    g.strokeStyle = "#fb923c"; g.lineWidth = 3;
    g.beginPath(); g.moveTo(PX, PY); g.lineTo(rx, ry); g.stroke();
    arrowHead(g, PX, PY, rx, ry, "#fb923c");

    // Пешгӯии самти идома (ҳаво) — хатти ношаёт
    g.setLineDash([3, 4]);
    g.strokeStyle = "rgba(253,224,71,.4)"; g.lineWidth = 1.5;
    g.beginPath(); g.moveTo(PX, PY); g.lineTo(PX + 120 * Math.sin(a), PY + 120 * Math.cos(a)); g.stroke();
    g.setLineDash([]);

    g.fillStyle = "#38bdf8"; g.font = "bold 13px Segoe UI";
    g.fillText("α = " + state.alpha + "°", PX - 60 - Math.sin(a) * 30, PY - 55);
    g.fillStyle = "#fb923c";
    g.fillText("γ = " + fmt(deg(gAngle), 0) + "°", PX + 45 + Math.sin(gAngle) * 25, PY + 70);
  }

  function drawLens(){
    const g = ctx;
    const lx = PX, ly = PY, lh = 180;
    const F = 90; // фокуси воқеъ (px)
    // Линза (эллипс)
    g.strokeStyle = "#a78bfa"; g.lineWidth = 3;
    g.beginPath(); g.ellipse(lx, ly, 14, lh / 2, 0, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(167,139,250,.18)";
    g.beginPath(); g.ellipse(lx, ly, 14, lh / 2, 0, 0, Math.PI * 2); g.fill();
    // Меҳвари оптикӣ
    g.setLineDash([4, 4]);
    g.strokeStyle = "rgba(148,163,184,.6)"; g.lineWidth = 1;
    g.beginPath(); g.moveTo(20, ly); g.lineTo(420, ly); g.stroke();
    g.setLineDash([]);
    // Нуқтаҳои фокус
    g.fillStyle = "#fde047"; g.font = "bold 12px Segoe UI";
    [lx - F, lx + F].forEach(fx => {
      g.beginPath(); g.arc(fx, ly, 3.5, 0, Math.PI * 2); g.fill();
      g.fillText("F", fx - 4, ly + 18);
    });
    // Нурҳои мувазӣ: баландиҳояшон аз слайдер (ҳамчун «кушодагии нурҳо»)
    const h = state.alpha; // 10..80 → баландии нурҳо
    g.strokeStyle = "#fde047"; g.lineWidth = 2.5;
    [ly - h, ly, ly + h].forEach(y0 => {
      // То линза — уфуқӣ
      g.beginPath(); g.moveTo(40, y0); g.lineTo(lx - 14, y0); g.stroke();
      // Пас аз линза — ба самти F
      const k = (lx + F - lx + 14);
      const dy = (ly - y0);
      const ex = lx + F + 70;
      const ey = y0 + (dy / (F - 14)) * (ex - lx + 14);
      g.beginPath(); g.moveTo(lx + 14, y0); g.lineTo(ex, ey); g.stroke();
      arrowHead(g, lx + 14, y0, ex, ey, "#fde047");
    });
    g.fillStyle = "var(--gs-muted)"; g.font = "11px Segoe UI";
    g.fillText("Линзаи ҷамъкунанда — нурҳо дар F ҷамъ мешаванд", 70, 285);
  }

  function arrowHead(g, x0, y0, x1, y1, color){
    const a = Math.atan2(y1 - y0, x1 - x0);
    const mx = x0 + (x1 - x0) * 0.62, my = y0 + (y1 - y0) * 0.62;
    g.fillStyle = color;
    g.save(); g.translate(mx, my); g.rotate(a);
    g.beginPath(); g.moveTo(0, 0); g.lineTo(-9, -4); g.lineTo(-9, 4); g.closePath(); g.fill();
    g.restore();
  }

  function angleArc(){ /* reserve */ }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, CW, CH);
    drawNormal();
    if(state.mode === "mirror") drawMirror();
    else if(state.mode === "refr") drawRefraction();
    else drawLens();
  }

  function refrAngle(){
    return deg(Math.asin(Math.min(1, N_AIR * Math.sin(rad(state.alpha)) / N_WATER)));
  }

  function updateHud(){
    $("opAlpha").textContent = "α = " + state.alpha + "°";
    let beta;
    if(state.mode === "mirror") beta = "β = " + state.alpha + "°";
    else if(state.mode === "refr") beta = "γ = " + fmt(refrAngle(), 1) + "°";
    else beta = "F ≈ 90 px";
    $("opBeta").textContent = beta;
    $("opAngVal").textContent = state.alpha + "°";
    $("opAngLbl").textContent = state.mode === "lens" ? "Кушодагии нурҳо:" : "Кунҷи афтодан α:";
  }

  function feedback(txt, good){
    const f = $("opFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    state.animT += dt;
    updateHud();
    render();
  }

  function record(){
    const n = $("opMeasureBody").rows.length + 1;
    let mode, b;
    if(state.mode === "mirror"){ mode = "Инъикос"; b = state.alpha + "°"; }
    else if(state.mode === "refr"){ mode = "Шикаст"; b = fmt(refrAngle(), 1) + "°"; }
    else { mode = "Линза"; b = "F"; }
    $("opMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${mode}</td><td>${state.alpha}°</td><td>${b}</td></tr>`);
    global.OFAudio.click();
    if(state.mode === "mirror") feedback("Сабт шуд: ∠α = ∠β ҳамеша баробар! Кунҷҳоро тағйир дода санҷед.", true);
    else if(state.mode === "refr") feedback("Сабт шуд: γ < α — нур дар об ба нормал наздик мешавад (n₂ > n₁).", true);
    else feedback("Сабт шуд: ҳама нурҳои мувазӣ пас аз линза аз фокус мегузаранд.", true);
  }

  function setMode(m){
    state.mode = m;
    const names = { mirror: "🪞 Оина", refr: "💧 Шикаст", lens: "🔍 Линза" };
    $("opStatus").textContent = names[m];
    ["opModeMirror", "opModeRefr", "opModeLens"].forEach(id => { $(id).style.opacity = ".55"; });
    $(m === "mirror" ? "opModeMirror" : m === "refr" ? "opModeRefr" : "opModeLens").style.opacity = "1";
    $("opRecordBtn").style.display = "";
    if(m === "mirror") feedback("Оина: кунҷи инъикос β ҳамеша баробари α аст — слайдерро ҳаракат диҳед!");
    else if(m === "refr") feedback("Шикаст: нур аз ҳаво ба об мегузарад — γ-ро бо α муқоиса кунед (n₁sinα = n₂sinγ).");
    else feedback("Линза: нурҳои мувазӣ дар нуқтаи фокус F ҷамъ мешаванд — кушодагии нурҳоро тағйир диҳед.");
    addQuizButton();
    updateHud();
    render();
  }

  function buildQuiz(diff){
    const a = [20, 30, 45, 60][rnd(0, 3)];
    const qs = [
      {
        q: "Қонуни инъикоси нур чӣ мегӯяд?",
        opts: global.OFQuiz.optsWith("Кунҷи инъикос баробари кунҷи афтодан аст (∠α = ∠β)",
          ["Кунҷи инъикос калонтар аз кунҷи афтодан аст", "Кунҷҳо вобастагӣ надоранд"]),
        correct: "Кунҷи инъикос баробари кунҷи афтодан аст (∠α = ∠β)"
      },
      {
        q: `Агар нур бо кунҷи α = ${a}° ба оина афтад, кунҷи инъикос β чанд аст?`,
        opts: global.OFQuiz.optsWith(a + "°", [(a + 10) + "°", (a * 2) + "°", "0°"]),
        correct: a + "°"
      },
      {
        q: "Нур аз ҳаво (n₁ = 1,00) ба об (n₂ = 1,33) ворид мешавад. Чӣ мешавад?",
        opts: global.OFQuiz.optsWith("Ба самти нормал мейхамад (γ < α)",
          ["Аз нормал дур мешавад (γ > α)", "Самташ тағйир намеёбад"]),
        correct: "Ба самти нормал мейхамад (γ < α)"
      },
      {
        q: "Линзаи ҷамъкунанда нурҳои мувазиро куҷо ҷамъ мекунад?",
        opts: global.OFQuiz.optsWith("Дар нуқтаи фокус F", ["Дар маркази линза", "Дар беруни линза"]),
        correct: "Дар нуқтаи фокус F"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Формулаи Снелл (қонуни шикаст) кадом аст?",
        opts: global.OFQuiz.optsWith("n₁·sin α = n₂·sin γ", ["α = γ", "n₁·α = n₂·γ"]),
        correct: "n₁·sin α = n₂·sin γ"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Чаро қадамчаи дар об ғарқшуда аз боло «шикаста» менамояд?",
        opts: global.OFQuiz.optsWith(
          "Нур ҳангоми баромадан аз об ба ҳаво мешикаст",
          ["Об нурро ҷазъ мекунад", "Чашм хато мекунад"]),
        correct: "Нур ҳангоми баромадан аз об ба ҳаво мешикаст"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("opQuizCard").style.display = "";
    $("opQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("opQuizProg"), q: $("opQuizQ"), opts: $("opQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("opMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Оптика: инъикос, шикаст, линза",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "∠α = ∠β дар оина; n₁sinα = n₂sinγ дар шикаст." : "Офарин! Муҳити гуногунро муқоиса кунед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("opQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "opQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("opControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      mode: "mirror",
      alpha: Number($("opAng").value),
      animT: 0
    };
    $("opStatus").textContent = "🪞 Оина";
    $("opModeMirror").style.opacity = "1";
    $("opModeRefr").style.opacity = ".55";
    $("opModeLens").style.opacity = ".55";
    // Осон: танҳо оина; Миёна: + шикаст; Душвор: ҳама
    $("opModeRefr").style.display = diff === "easy" ? "none" : "";
    $("opModeLens").style.display = diff === "hard" ? "" : (diff === "easy" ? "none" : "");
    if(diff !== "hard") $("opModeLens").style.display = "none";
    $("opRecordBtn").style.display = "";
    $("opMeasureCard").style.display = "";
    $("opMeasureBody").innerHTML = "";
    $("opQuizCard").style.display = "none";
    const qb = $("opQuizBtn"); if(qb) qb.remove();
    $("opTheory").open = diff === "easy";
    feedback("Реҷимро интихоб кунед ва кунҷи афтоданро бо слайдер тағйир диҳед — нур чӣ мешавад?");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("opCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("opModeMirror").onclick = () => { global.OFAudio.unlock(); global.OFAudio.click(); setMode("mirror"); };
    $("opModeRefr").onclick = () => { global.OFAudio.unlock(); global.OFAudio.click(); setMode("refr"); };
    $("opModeLens").onclick = () => { global.OFAudio.unlock(); global.OFAudio.click(); setMode("lens"); };
    $("opAng").oninput = e => { state.alpha = Number(e.target.value); updateHud(); render(); };
    $("opRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "optika",
      title: "Оптика ва рӯшноӣ",
      emoji: "🔦",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
