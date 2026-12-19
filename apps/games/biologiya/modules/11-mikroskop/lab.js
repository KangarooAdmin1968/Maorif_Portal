(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, ctx;
  let state = null;
  const off = document.createElement("canvas"); // намӯна оффскрин
  off.width = 440; off.height = 330;
  const og = off.getContext("2d");

  function feedback(txt, good){
    const f = $("mkFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ---------- Намӯнаҳо (расмкорӣ) ----------
  function drawPiyoz(g){
    g.fillStyle = "#fde68a";
    g.fillRect(0, 0, 440, 330);
    g.strokeStyle = "#b45309"; g.lineWidth = 1.6;
    // шабакаи ҳуҷайраҳои пиёз — росткунҷаҳои дароз
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for(let y = 10; y < 330; y += 46){
      for(let x = 8; x < 440; x += 62){
        const w = 52 + rnd() * 10, h = 36 + rnd() * 8;
        g.strokeRect(x + rnd() * 8, y + rnd() * 6, w, h);
        // ядро
        g.fillStyle = "#92400e";
        g.beginPath(); g.ellipse(x + w / 2 + rnd() * 10 - 5, y + h / 2, 5, 4, 0, 0, Math.PI * 2); g.fill();
        g.fillStyle = "#fde68a";
      }
    }
  }
  function drawBarg(g){
    g.fillStyle = "#dcfce7"; g.fillRect(0, 0, 440, 330);
    let seed = 11;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // ҳуҷайраҳои сабз бо хлоропласт
    g.strokeStyle = "#15803d"; g.lineWidth = 1.5;
    for(let y = 8; y < 330; y += 40){
      for(let x = 8; x < 440; x += 50){
        const w = 40 + rnd() * 12, h = 30 + rnd() * 8;
        g.strokeRect(x + rnd() * 8, y + rnd() * 5, w, h);
        // хлоропластҳо — нуқтаҳои сабз
        for(let i = 0; i < 5; i++){
          g.fillStyle = "#16a34a";
          g.beginPath();
          g.ellipse(x + 8 + rnd() * w * 0.7, y + 6 + rnd() * h * 0.7, 3.5, 2.5, rnd() * 3, 0, Math.PI * 2);
          g.fill();
        }
      }
    }
    // устьитса (роъза)
    g.fillStyle = "#a7f3d0"; g.strokeStyle = "#065f46"; g.lineWidth = 2;
    g.beginPath(); g.ellipse(220, 170, 26, 10, 0.4, 0, Math.PI * 2); g.fill(); g.stroke();
  }
  function drawXun(g){
    g.fillStyle = "#fecdd3"; g.fillRect(0, 0, 440, 330);
    let seed = 5;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // эритроситҳо — дискҳои сурх бо маркази равшан
    for(let i = 0; i < 90; i++){
      const x = 15 + rnd() * 410, y = 15 + rnd() * 300, r = 12 + rnd() * 8;
      g.fillStyle = "#ef4444";
      g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#fca5a5";
      g.beginPath(); g.arc(x, y, r * 0.45, 0, Math.PI * 2); g.fill();
    }
    // лейкосит — калонтар, бинфиш
    g.fillStyle = "#a78bfa";
    g.beginPath(); g.arc(200, 160, 22, 0, Math.PI * 2); g.fill();
    g.fillStyle = "#6d28d9";
    g.beginPath(); g.arc(200, 160, 10, 0, Math.PI * 2); g.fill();
  }
  function drawMikrob(g){
    g.fillStyle = "#cffafe"; g.fillRect(0, 0, 440, 330);
    let seed = 3;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // бактерияҳо — чӯбчаҳо ва кирмаҳо
    for(let i = 0; i < 45; i++){
      const x = 20 + rnd() * 400, y = 20 + rnd() * 290;
      const len = 18 + rnd() * 22, rot = rnd() * Math.PI;
      g.strokeStyle = ["#0ea5e9", "#8b5cf6", "#059669"][i % 3];
      g.lineWidth = 6; g.lineCap = "round";
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(rot) * len, y + Math.sin(rot) * len);
      g.stroke();
      // доъираҳои хурд (коккҳо)
      if(rnd() > 0.6){
        g.fillStyle = "#f59e0b";
        g.beginPath(); g.arc(x + 20, y - 15, 5, 0, Math.PI * 2); g.fill();
      }
    }
  }

  const SAMPLES = {
    piyoz:  { label: "пиёз",   draw: drawPiyoz,  hint: "Ҳуҷайраҳои росткунҷа бо ядроҳои торик — ин эпителии пиёз!" },
    barg:   { label: "барг",   draw: drawBarg,   hint: "Нуқтаҳои сабз — хлоропластҳо! Калонкуниро зиёд кунед." },
    xun:    { label: "хун",    draw: drawXun,    hint: "Дискҳои сурх — эритроситҳо; калонаш бинфиш — лейкосит." },
    mikrob: { label: "микробҳо", draw: drawMikrob, hint: "Чӯбчаҳо — бактерияҳо; нуқтаҳо — коккҳо." }
  };

  function render(){
    const g = ctx;
    const zoom = Number($("mkZoomR").value);
    const focus = Number($("mkFocus").value);   // 0-100, 50 = дуруст
    const light = Number($("mkLight").value);

    g.clearRect(0, 0, 440, 330);
    // давраи окуляр
    g.save();
    g.beginPath();
    g.arc(220, 165, 150, 0, Math.PI * 2);
    g.clip();

    // фокус → blur (муҳимтарин дар 50)
    const blurPx = Math.abs(focus - 50) / 50 * 9; // 0..9px
    const scale = zoom / 40;
    try {
      g.filter = `blur(${blurPx.toFixed(1)}px) brightness(${light}%)`;
    } catch(e){ g.filter = "none"; }

    // намуна бо калонкунӣ аз марказ
    g.drawImage(off, 220 - 220 * scale, 165 - 165 * scale, 440 * scale, 330 * scale);
    g.filter = "none";
    g.restore();

    // чорчӯбаи окуляр
    g.strokeStyle = "#1f2937";
    g.lineWidth = 10;
    g.beginPath(); g.arc(220, 165, 152, 0, Math.PI * 2); g.stroke();
    g.strokeStyle = "#374151"; g.lineWidth = 3;
    g.beginPath(); g.arc(220, 165, 158, 0, Math.PI * 2); g.stroke();

    // матн
    g.fillStyle = "rgba(255,255,255,.9)";
    g.font = "bold 13px Segoe UI";
    g.fillText(zoom + "×", 18, 320);

    $("mkZoom").textContent = zoom + "×";
    const sharp = blurPx < 1.6;
    if(sharp && !state.hintShown){
      state.hintShown = true;
      feedback("🔍 Тасвир равшан! " + SAMPLES[state.sample].hint, true);
      global.OBAudio.good();
    } else if(!sharp){
      state.hintShown = false;
    }
  }

  function tick(){ render(); }

  function setSample(s){
    state.sample = s;
    state.hintShown = false;
    document.querySelectorAll("#mkSamples .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.s === s));
    og.clearRect(0, 0, 440, 330);
    SAMPLES[s].draw(og);
    $("mkSample").textContent = "Намуна: " + SAMPLES[s].label;
    feedback(`Намунаи «${SAMPLES[s].label}» тағйир ёфт — фокусро танзим кунед!`);
  }

  function task(){
    const tasks = {
      piyoz:  "Вазифа: калонкуниро ба 100× бароред, фокусро танзим кунед ва ядроҳоро шуморед!",
      barg:   "Вазифа: дар 400× хлоропластҳои сабзро ёбед — чандто дар як ҳуҷайра?",
      xun:    "Вазифа: лейкосити калон (бинфиш)-ро дар тасвир ёбед!",
      mikrob: "Вазифа: бактерияҳои чӯбчашаклро аз коккҳои мудаввар фарқ кунед!"
    };
    feedback("🔎 " + tasks[state.sample]);
    global.OBAudio.click();
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Калонкунии умумии микроскоп чӣ гуна ҳисоб мешавад?",
        opts: global.OBQuiz.optsWith("Окуляр × объектив", ["Окуляр + объектив", "Танҳо объектив", "Танҳо окуляр"]),
        correct: "Окуляр × объектив",
        expl: "Агар окуляр 10× ва объектив 40× бошад — 400× мешавад."
      },
      {
        q: "Ҳуҷайраҳои пиёз чӣ шакл доранд?",
        opts: global.OBQuiz.optsWith("Росткунҷаҳои дароз", ["Мудаввар", "Ситора", "Се кунҷа"]),
        correct: "Росткунҷаҳои дароз",
        expl: "Ҳуҷайраҳои растанӣ девор доранд ва шакли муътадил."
      },
      {
        q: "Нуқтаҳои сабз дар ҳуҷайраи барг чист?",
        opts: global.OBQuiz.optsWith("Хлоропластҳо", ["Ядро", "Вакуол", "Митохондрия"]),
        correct: "Хлоропластҳо",
        expl: "Хлоропластҳо фотосинтез мекунанд."
      },
      {
        q: "Дар хун кадом ҳуҷайраҳо сурханд?",
        opts: global.OBQuiz.optsWith("Эритроситҳо", ["Лейкоситҳо", "Нейронҳо", "Бактерияҳо"]),
        correct: "Эритроситҳо",
        expl: "Эритроситҳо оксиген мебаранд."
      },
      {
        q: "Агар тасвир тира бошад, чӣ кунем?",
        opts: global.OBQuiz.optsWith("Равшанӣ/нижомдиҳандаи рӯшноӣро зиёд кунем", ["Микроскопро шикастем", "Чашмонро пӯшем", "Намунаро гирем"]),
        correct: "Равшанӣ/нижомдиҳандаи рӯшноӣро зиёд кунем",
        expl: "Рӯшноии кофӣ барои дидани намуна зарур аст."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Бактерияҳои чӯбчашакл чӣ ном доранд?",
        opts: global.OBQuiz.optsWith("Бациллаҳо", ["Коккҳо", "Спириллаҳо", "Вирусҳо"]),
        correct: "Бациллаҳо",
        expl: "Бациллаҳо чӯбчашакл, коккҳо мудавваранд."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Лейкоситҳо чӣ вазифа доранд?",
        opts: global.OBQuiz.optsWith("Аз микробҳо мудофиа мекунанд", ["Оксиген мебаранд", "Ҳаракат медиҳанд", "Ғизо месозанд"]),
        correct: "Аз микробҳо мудофиа мекунанд",
        expl: "Лейкоситҳо ҳуҷайраҳои иммунӣ ҳастанд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("mkQuizCard").style.display = "";
    $("mkQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("mkQuizProg"),
      q: $("mkQuizQ"),
      opts: $("mkQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        shell.finish({
          topic: "Микроскопи виртуалӣ",
          total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 25 + 20,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Намунаҳои гуногунро боз тамошо кунед!" : "Шумо микроскопшиноси воқеӣ шудед! 🔬"
        });
      }
    });
  }

  function reset(diff){
    const exp = (global.OBStorage.getParams() || {}).exp;
    state = { diff, sample: SAMPLES[exp] ? exp : "piyoz", hintShown: false };
    $("mkZoomR").value = 40; $("mkZoomVal").textContent = "40×";
    $("mkFocus").value = 20; $("mkFocusVal").textContent = "20%";
    $("mkLight").value = 80; $("mkLightVal").textContent = "80%";
    $("mkQuizCard").style.display = "none";
    $("mkStatus").textContent = "🔬 Кор мекунад";
    $("mkTheory").open = diff === "easy";
    setSample(state.sample);
    sim.start();
    feedback("Фокусро танзим кунед — тасвир аввал нӯранд аст!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("mkCanvas").getContext("2d");
    sim = global.OBSim.create(() => render());

    document.querySelectorAll("#mkSamples .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setSample(b.dataset.s); };
    });
    $("mkZoomR").oninput = e => $("mkZoomVal").textContent = e.target.value + "×";
    $("mkFocus").oninput = e => $("mkFocusVal").textContent = e.target.value + "%";
    $("mkLight").oninput = e => $("mkLightVal").textContent = e.target.value + "%";
    $("mkTaskBtn").onclick = task;
    $("mkQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "mikroskop",
      title: "Микроскопи виртуалӣ",
      emoji: "🔬",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
