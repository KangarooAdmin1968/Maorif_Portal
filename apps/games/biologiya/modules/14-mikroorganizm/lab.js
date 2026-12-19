(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, explorer, sim, ctx;
  let state = null;
  let germs = [];

  const PARTS = {
    bacteria: { name: "Бактерия",   role: "Ҳуҷайраи якҳуҷайравӣ",   desc: "Чӯбчашакл, хеле хурд. Баъзе фоиданоканд (ҳозима, хамиртурӯш), баъзе зараровар (бемориҳо)." },
    virus:    { name: "Вирус",      role: "Ҳатто ҳуҷайра нест",     desc: "Хурдтарин — танҳо дар ҳуҷайраи зинда зиёд мешавад. Зуком ва дигар бемориҳо." },
    fungus:   { name: "Занбӯруғ",   role: "Хамир ва мӯйсарк",       desc: "Хӯроки хуб (хамир) ва зараровар (мӯйсарки ҳасби) — ҳарду!" },
    amoeba:   { name: "Амёба",      role: "Простейшая",             desc: "Ҳуҷайраи зиндаи шаклмуддатӣ — дар об зиндагӣ мекунад." }
  };

  function feedback(txt, good){
    const f = $("moFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function spawnGerms(n){
    for(let i = 0; i < n; i++){
      germs.push({
        x: 120 + Math.random() * 200,
        y: 90 + Math.random() * 160,
        r: 3 + Math.random() * 4,
        col: ["#ef4444", "#f97316", "#a78bfa", "#0ea5e9"][Math.floor(Math.random() * 4)],
        vx: (Math.random() - 0.5) * 0.4,
        vy: (Math.random() - 0.5) * 0.4
      });
    }
    $("moGerms").textContent = "Микробҳо: " + germs.length;
  }

  function render(t){
    const g = ctx;
    g.clearRect(0, 0, 440, 330);

    // даст — шакли умумӣ
    g.fillStyle = "#fcd9b8";
    g.strokeStyle = "#d4a373"; g.lineWidth = 3;
    g.beginPath();
    g.roundRect(140, 60, 160, 230, [70, 70, 30, 30]);
    g.fill(); g.stroke();
    // ангуштон
    for(let i = 0; i < 4; i++){
      g.fillStyle = "#fcd9b8";
      g.beginPath();
      g.roundRect(150 + i * 36, 30, 26, 60, 13);
      g.fill(); g.stroke();
    }
    // ангушти калон
    g.beginPath();
    g.ellipse(305, 165, 24, 16, 0.5, 0, Math.PI * 2);
    g.fill(); g.stroke();

    // микробҳо — движение ва таксир
    germs.forEach(gm => {
      gm.x += gm.vx; gm.y += gm.vy;
      if(gm.x < 150 || gm.x > 290) gm.vx *= -1;
      if(gm.y < 40 || gm.y > 285) gm.vy *= -1;
      // тақсимшавӣ — баъзан
      if(Math.random() < 0.004 && germs.length < 200){
        germs.push({ x: gm.x + 4, y: gm.y + 4, r: gm.r, col: gm.col,
                     vx: (Math.random() - 0.5) * 0.6, vy: (Math.random() - 0.5) * 0.6 });
      }
      g.fillStyle = gm.col;
      g.beginPath();
      g.arc(gm.x, gm.y, gm.r, 0, Math.PI * 2);
      g.fill();
      // нуқтаи сафед — мисли микроскоп
      g.fillStyle = "rgba(255,255,255,.5)";
      g.beginPath(); g.arc(gm.x - gm.r * 0.3, gm.y - gm.r * 0.3, gm.r * 0.4, 0, Math.PI * 2); g.fill();
    });
    $("moGerms").textContent = "Микробҳо: " + germs.length;
  }

  function tick(dt, t){ if(state.mode === "spread") render(t); }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll("#moModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === m));
    $("moLearnCard").style.display = m === "learn" ? "" : "none";
    $("moSpreadCard").style.display = m === "spread" ? "" : "none";
    if(m === "spread"){
      germs = [];
      feedback("Тугмаи «Дастро касиф кун»-ро пахш кунед, сипас бо об ё собун бишӯед!");
    } else {
      feedback("Микробҳоро пахш кунед ва шаклҳоро омӯзед!");
    }
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Вирус чӣ гуна зиёд мешавад?",
        opts: global.OBQuiz.optsWith("Танҳо дар ҳуҷайраи зинда", ["Дар об", "Дар ҳаво", "Дар замин"]),
        correct: "Танҳо дар ҳуҷайраи зинда",
        expl: "Вирус ҳуҷайра нест — он механизми ҳуҷайраро истифода мебарад."
      },
      {
        q: "Барои пешгирии бемориҳо чӣ муҳим аст?",
        opts: global.OBQuiz.optsWith("Дастро бо собун шустан", ["Ҳар рӯз об нӯшидан", "Танҳо варзиш", "Хоби зиёд"]),
        correct: "Дастро бо собун шустан",
        expl: "Собун 95–99% микробҳоро тоза мекунад!"
      },
      {
        q: "Бактерияҳо ҳама зарароваранд?",
        opts: global.OBQuiz.optsWith("Не, бисёре фоиданоканд", ["Ҳа, ҳама", "Танҳо дар об", "Ҳеҷ кадом"]),
        correct: "Не, бисёре фоиданоканд",
        expl: "Бактерияҳои рӯда ҳозимаро кӯмак мекунанд!"
      },
      {
        q: "Занбӯруғ ба кадом навъ мансуб аст?",
        opts: global.OBQuiz.optsWith("Хамир ва мӯйсарк", ["Танҳо зараровар", "Вирус", "Бактерия"]),
        correct: "Хамир ва мӯйсарк",
        expl: "Занбӯруғ гурӯҳи калон — аз хамир то мӯйсарк."
      },
      {
        q: "Амёба чист?",
        opts: global.OBQuiz.optsWith("Ҳуҷайраи простейшая", ["Бактерия", "Вирус", "Растанӣ"]),
        correct: "Ҳуҷайраи простейшая",
        expl: "Амёба якҳуҷайравӣ мебошад."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Собун чӣ кадор микробҳоро тоза мекунад?",
        opts: global.OBQuiz.optsWith("95–99%", ["Танҳо 10%", "Ҳеҷ чиз", "50%"]),
        correct: "95–99%",
        expl: "Собун микробҳоро мехушонад ва берун мебарад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Бактерияҳо дар куҷо ҳастанд?",
        opts: global.OBQuiz.optsWith("Ҳамараса — замин, об, ҳаво, бадан", ["Танҳо дар бадан", "Танҳо дар об", "Ҳеҷ ҷо"]),
        correct: "Ҳамараса — замин, об, ҳаво, бадан",
        expl: "Бактерияҳо ҳамаҷо ҳастанд!"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("moQuizCard").style.display = "";
    $("moQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("moQuizProg"),
      q: $("moQuizQ"),
      opts: $("moQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        shell.finish({
          topic: "Микроорганизмҳо",
          total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 25 + 20,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Таҷрибаи шустанро боз бинед — собун чӣ мекунад?" : "Шумо микробиологи ҷавон ҳастед! 🦠"
        });
      }
    });
  }

  function reset(diff){
    const exp = (global.OBStorage.getParams() || {}).exp;
    state = { diff, mode: exp === "spread" ? "spread" : "learn" };
    germs = [];
    explorer.reset();
    $("moQuizCard").style.display = "none";
    $("moStatus").textContent = "🦠 Кор мекунад";
    $("moTheory").open = diff === "easy";
    setMode(state.mode);
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("moCanvas").getContext("2d");
    sim = global.OBSim.create(tick);
    sim.start();

    explorer = global.OBExplore.init({
      root: $("moScene"),
      parts: PARTS,
      info: { name: "moName", role: "moRole", desc: "moDesc", found: "moFoundTxt" },
      emptyText: "Микробро интихоб кунед",
      emptyDesc: "Бактерия, вирус, занбӯруғ ё амёбаро пахш кунед."
    });

    document.querySelectorAll("#moModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    $("moDirtyBtn").onclick = () => { spawnGerms(25); feedback("🤚 Даст касиф шуд — микробҳо пайдо шуданд!", true); };
    $("moWaterBtn").onclick = () => {
      germs = germs.slice(0, Math.floor(germs.length * 0.35));
      $("moGerms").textContent = "Микробҳо: " + germs.length;
      feedback("💦 Об каме кӯмак кард — аммо собун беҳтар аст!", germs.length < 20);
    };
    $("moSoapBtn").onclick = () => {
      germs = germs.slice(0, Math.floor(germs.length * 0.02));
      $("moGerms").textContent = "Микробҳо: " + germs.length;
      feedback("🧼 Собун 98% микробҳоро тоза кард! Ин муҳимтарин роҳи пешгирӣ!", true);
      global.OBAudio.win();
    };
    $("moQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "mikroorganizm",
      title: "Микроорганизмҳо",
      emoji: "🦠",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
