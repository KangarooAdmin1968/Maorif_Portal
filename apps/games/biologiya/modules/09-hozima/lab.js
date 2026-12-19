(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, explorer, sim;
  let state = null;

  const PARTS = {
    dahon:    { name: "Даҳон",         role: "Оғози роҳ",       desc: "Дандонҳо хӯрокро мекушоянд ва шираи даҳон (слюна) крахмалро таҳлил мекунад." },
    halqum:   { name: "Ҳалқум (қулпча)", role: "Нақлиёти хӯрок", desc: "Найчае, ки хӯрокро бо ҳаракатҳои мушакӣ ба меъда мефиристад." },
    meda:     { name: "Меъда",         role: "Коркарди асосӣ",  desc: "Шарбати меъда (кислотаи хлорид + фермент) сафедаҳоро таҳлил мекунад ва микробҳоро мекушонад." },
    jigar:    { name: "Ҷигар",         role: "Ғадуди калон",    desc: "Шарбати ҷигар (желчь) месозад — ёғро ба қисмҳои хурд табдил медиҳад." },
    pankreas: { name: "Панкреас",      role: "Ғадуди ферментӣ", desc: "Ферментҳое месозад, ки сафеда, ёғ ва шакарро таҳлил мекунанд." },
    rudaborik:{ name: "Рӯдаи борик",   role: "Ҷабби ғизо",      desc: "Дарозиаш ~5-6 метр! Моддаҳои ғизоӣ (витамин, глюкоза, кислотаҳо) ба хун мегузаранд." },
    rudakalin:{ name: "Рӯдаи калин",   role: "Боқимонда",       desc: "Обро бармегардонад ва боқимондаро ташкил мекунад." }
  };

  // Роҳи хӯрок: даҳон → ҳалқум → меъда → рӯдаи борик → рӯдаи калин
  const JOURNEY = [
    { id: "dahon",    x: 200, y: 38,  t: 2.5, msg: "Даҳон: хӯрок жӯида ва бо шира омехта мешавад." },
    { id: "halqum",   x: 200, y: 70,  t: 2.0, msg: "Ҳалқум: хӯрок ба меъда фиристода мешавад." },
    { id: "halqum2",  x: 200, y: 130, t: 0,   msg: "" },
    { id: "meda",     x: 196, y: 170, t: 3.5, msg: "Меъда: шарбати меъда хӯрокро мекушояд (2–4 соат!)." },
    { id: "rudaborik",x: 200, y: 255, t: 4.0, msg: "Рӯдаи борик: моддаҳои ғизоӣ ба хун ҷабб мешаванд." },
    { id: "rudaborik2",x: 210, y: 285, t: 2.0, msg: "Витаминҳо ва энергия ба ҳуҷайраҳо мерасанд!" },
    { id: "rudakalin",x: 160, y: 320, t: 3.0, msg: "Рӯдаи калин: об бармегардад, боқимонда мебарояд." },
    { id: "end",      x: 160, y: 356, t: 1.0, msg: "Сафар анҷом ёфт! Хӯрок ба қисмҳои зарурӣ табдил ёфт. 🎉" }
  ];

  function feedback(txt, good){
    const f = $("hzFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function setDot(x, y, show){
    const g = $("hzFood");
    g.style.display = show ? "" : "none";
    if(show){
      const d = $("hzFoodDot");
      d.setAttribute("cx", x);
      d.setAttribute("cy", y);
    }
  }

  function tick(dt){
    if(!state.run) return;
    state.t += dt;
    const j = state.journey[state.idx];
    if(state.t >= j.t){
      state.t = 0;
      state.idx++;
      if(state.idx >= state.journey.length){
        state.run = false;
        setDot(0, 0, false);
        $("hzStatus").textContent = "✅ Сафар анҷом ёфт";
        $("hzStage").textContent = "Марҳила: анҷом";
        feedback("🎉 Хӯрок ба тамоми роҳ гузашт! Энергия ва моддаҳои зарурӣ ба бадан расиданд.", true);
        global.OBAudio.win();
        return;
      }
      const nj = state.journey[state.idx];
      if(nj.msg) {
        feedback(nj.msg, true);
        const p = PARTS[nj.id.replace("2", "")];
        if(p){ explorer && (function(){})(); }
        $("hzStage").textContent = "Марҳила: " + (p ? p.name : nj.id);
        global.OBAudio.pop(3);
      }
    }
    // ҳаракати мулоим байни нуқтаҳо
    const cur = state.journey[state.idx];
    const prev = state.journey[Math.max(0, state.idx - 1)];
    const pr = Math.min(1, state.t / Math.max(0.3, cur.t));
    const x = prev.x + (cur.x - prev.x) * pr;
    const y = prev.y + (cur.y - prev.y) * pr;
    setDot(x, y, true);
  }

  function startJourney(){
    state.run = true;
    state.idx = 0;
    state.t = 0;
    state.journey = JOURNEY.map(j => ({ ...j }));
    $("hzStatus").textContent = "🍎 Хӯрок дар роҳ аст…";
    $("hzStage").textContent = "Марҳила: даҳон";
    setDot(JOURNEY[0].x, JOURNEY[0].y, true);
    feedback(JOURNEY[0].msg, true);
    global.OBAudio.click();
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Ҳозимаи хӯрок аз куҷо оғоз мешавад?",
        opts: global.OBQuiz.optsWith("Даҳон", ["Меъда", "Рӯда", "Ҳалқум"]),
        correct: "Даҳон",
        expl: "Дандонҳо хӯрокро мекушоянд ва шира крахмалро таҳлил мекунад."
      },
      {
        q: "Моддаҳои ғизоӣ асосан дар куҷо ҷабб мешаванд?",
        opts: global.OBQuiz.optsWith("Рӯдаи борик", ["Меъда", "Рӯдаи калин", "Ҳалқум"]),
        correct: "Рӯдаи борик",
        expl: "Дар рӯдаи борик ғизо ба хун мегузарад."
      },
      {
        q: "Ҷигар кадом моддаро истеҳсол мекунад?",
        opts: global.OBQuiz.optsWith("Шарбати ҷигар (желчь)", ["Асал", "Гарда", "Оксиген"]),
        correct: "Шарбати ҷигар (желчь)",
        expl: "Желчь ёғро ба қисмҳои хурд табдил медиҳад."
      },
      {
        q: "Ҳалқум чӣ кор мекунад?",
        opts: global.OBQuiz.optsWith("Хӯрокро ба меъда мебарад", ["Хӯрокро ҳозим мекунад", "Об мегирад", "Ҳаво мегирад"]),
        correct: "Хӯрокро ба меъда мебарад",
        expl: "Ҳалқум танҳо нақлиёт аст — ҳозима дар он нест."
      },
      {
        q: "Рӯдаи калин чӣ кор мекунад?",
        opts: global.OBQuiz.optsWith("Обро бармегардонад ва боқимондаро мебарорад", ["Ҳамаи ғизоро ҷабб мекунад", "Хӯрокро месозад", "Ҳаворо мегирад"]),
        correct: "Обро бармегардонад ва боқимондаро мебарорад",
        expl: "Рӯдаи калин кори ниҳоиро анҷом медиҳад."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Шарбати меъда чӣ дорад?",
        opts: global.OBQuiz.optsWith("Кислотаи хлорид ва фермент", ["Об ва намак", "Асал", "Ҳавои тоза"]),
        correct: "Кислотаи хлорид ва фермент",
        expl: "Кислота микробҳоро мекушонад ва фермент хӯрокро таҳлил мекунад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Панкреас кадом ферментҳоро месозад?",
        opts: global.OBQuiz.optsWith("Ферментҳои сафеда, ёғ ва шакар", ["Танҳо кислота", "Танҳо об", "Ҳеҷ фермент"]),
        correct: "Ферментҳои сафеда, ёғ ва шакар",
        expl: "Панкреас ба ҳозима ферментҳои муҳим месозад."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("hzQuizCard").style.display = "";
    $("hzQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("hzQuizProg"),
      q: $("hzQuizQ"),
      opts: $("hzQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + 20;
        shell.finish({
          topic: "Системаи ҳозима",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Сафари хӯрокро боз тамошо кунед — ҳар узв вазифаи худро дорад!" : "Офарин! Шумо роҳи хӯрокро хуб фаҳмидед!"
        });
      }
    });
  }

  function reset(diff){
    state = { diff, run: false, idx: 0, t: 0, journey: [] };
    explorer.reset();
    setDot(0, 0, false);
    $("hzQuizCard").style.display = "none";
    $("hzStatus").textContent = "🍎 Омода аст";
    $("hzStage").textContent = "Марҳила: —";
    $("hzTheory").open = diff === "easy";
    feedback("Узвҳоро пахш кунед ё «▶ Сафари хӯрок»-ро оғоз намоед!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    sim = global.OBSim.create(tick);
    sim.start();

    explorer = global.OBExplore.init({
      root: $("hzScene"),
      parts: PARTS,
      info: { name: "hzName", role: "hzRole", desc: "hzDesc", found: "hzFoundTxt" },
      emptyText: "Узвро интихоб кунед",
      emptyDesc: "Ҳар узвро пахш кунед ва шарҳи кори онро хонед."
    });

    $("hzGoBtn").onclick = startJourney;
    $("hzQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "hozima",
      title: "Системаи ҳозима",
      emoji: "🍎",
      minGrade: 6, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(state){ state._was = state.run; if(p) state.run = false; else state.run = state._was; } }
    });
    shell.restart();
  });
})(window);
