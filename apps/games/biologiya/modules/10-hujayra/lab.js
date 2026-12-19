(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, explorer;
  let state = { mode: "plant", diff: "easy", found: 0 };

  const PARTS = {
    devor:      { name: "Девори ҳуҷайравӣ",  role: "Ҳифзи берунӣ",    desc: "Лати сахт аз целлюлоза — танҳо дар ҳуҷайраи растанӣ! Ба ҳуҷайра шакл медиҳад." },
    membrana:   { name: "Мембрана",          role: "Дарвозабон",      desc: "Ҳамаи ҳуҷайраҳо доранд — мегузорад, ки чӣ ворид шавад ва чӣ берун равад." },
    membranaA:  { name: "Мембрана",          role: "Дарвозабон",      desc: "Ҳамаи ҳуҷайраҳо доранд — мегузорад, ки чӣ ворид шавад ва чӣ берун равад." },
    yadro:      { name: "Ядро",              role: "Маркази идора",   desc: "Дар он ДНК — «дафтари дастур»-и ҳуҷайра мебошад. Ҳамаи корҳоро идора мекунад." },
    yadroA:     { name: "Ядро",              role: "Маркази идора",   desc: "Дар он ДНК — «дафтари дастур»-и ҳуҷайра мебошад. Ҳамаи корҳоро идора мекунад." },
    xloroplast: { name: "Хлоропласт",        role: "Электростансияи сабз", desc: "Дар он фотосинтез мегузарад — рӯшноӣ ба шакар табдил меёбад. Танҳо дар растанӣ!" },
    mitoxondr:  { name: "Митохондрия",       role: "Электростансия",  desc: "Энергия (АТФ) месозад — «мотор»-и ҳуҷайра. Ҳам дар растанӣ, ҳам дар ҳайвонот." },
    mitoxondrA: { name: "Митохондрия",       role: "Электростансия",  desc: "Энергия (АТФ) месозад — «мотор»-и ҳуҷайра." },
    vakuol:     { name: "Вакуол",            role: "Анбори об",       desc: "Дар ҳуҷайраи растанӣ калон — об ва моддаҳоро захира мекунад." },
    sitoplazma: { name: "Ситоплазма",        role: "Майдони кор",     desc: "Моеъе, ки ҳамаи органоидҳо дар он шиноваранд." },
    sitoplazmaA:{ name: "Ситоплазма",        role: "Майдони кор",     desc: "Моеъе, ки ҳамаи органоидҳо дар он шиноваранд." },
    ribosomA:   { name: "Рибосома",          role: "Корхонаи сафеда", desc: "Сафедаҳоро месозад — хурдтарин, вале муҳимтарин органоидҳо." }
  };

  const MODES = {
    plant:  { ids: ["devor", "membrana", "yadro", "xloroplast", "mitoxondr", "vakuol", "sitoplazma"], g: "vPlant",  label: "растанӣ" },
    animal: { ids: ["membranaA", "yadroA", "mitoxondrA", "ribosomA", "sitoplazmaA"], g: "vAnimal", label: "ҳайвонот" }
  };

  function feedback(txt, good){
    const f = $("hjFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function setMode(mode){
    state.mode = mode;
    document.querySelectorAll("#hjModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === mode));
    $("vPlant").style.display = mode === "plant" ? "" : "none";
    $("vAnimal").style.display = mode === "animal" ? "" : "none";
    if(explorer) explorer.stop();
    $("hjFound").textContent = "Ёфтшуда: 0";
    explorer.reset();
    feedback(`Ҳуҷайраи ${MODES[mode].label}: органоидҳоро пахш кунед ва омӯзед!`);
  }

  function buildCell(){
    explorer.findQuiz(MODES[state.mode].ids, {
      prompt: "Органоидро ёбед",
      onStatus: txt => feedback(txt, undefined),
      onDone: r => {
        state.found = r.correct;
        $("hjFound").textContent = "Ёфтшуда: " + r.correct;
        feedback(`🧩 «Ҳуҷайраро ҷамъ кун» анҷом ёфт: ${r.correct} аз ${r.total}!`, r.correct >= r.wrong);
        $("hjStatus").textContent = "✅ Бозии ҷамъкунӣ анҷом ёфт";
      }
    });
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Кадом органоид танҳо дар ҳуҷайраи растанӣ мавҷуд аст?",
        opts: global.OBQuiz.optsWith("Хлоропласт", ["Ядро", "Мембрана", "Митохондрия"]),
        correct: "Хлоропласт",
        expl: "Хлоропласт фотосинтез мекунад — танҳо растаниҳо доранд."
      },
      {
        q: "Ядро чӣ вазифа дорад?",
        opts: global.OBQuiz.optsWith("Ҳуҷайраро идора мекунад ва ДНК дорад", ["Ғизо месозад", "Об мегирад", "Ҳаракат медиҳад"]),
        correct: "Ҳуҷайраро идора мекунад ва ДНК дорад",
        expl: "Ядро «мағзи» ҳуҷайра аст."
      },
      {
        q: "Митохондрия чӣ месозад?",
        opts: global.OBQuiz.optsWith("Энергия (АТФ)", ["Шакар", "Об", "Ҳаво"]),
        correct: "Энергия (АТФ)",
        expl: "Митохондрия «электростансия»-и ҳуҷайра аст."
      },
      {
        q: "Мембрана чӣ кор мекунад?",
        opts: global.OBQuiz.optsWith("Мегузорад, ки чӣ ворид шавад", ["Ҳаракат медиҳад", "Нур мегирад", "Ғизо месозад"]),
        correct: "Мегузорад, ки чӣ ворид шавад",
        expl: "Мембрана дарвозабони ҳуҷайра аст."
      },
      {
        q: "Ҳуҷайраи ҳайвонот кадом чизро надорад?",
        opts: global.OBQuiz.optsWith("Девори ҳуҷайравӣ ва хлоропласт", ["Ядро", "Мембрана", "Ситоплазма"]),
        correct: "Девори ҳуҷайравӣ ва хлоропласт",
        expl: "Ҳайвонот фотосинтез намекунанд ва девор надоранд."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Вакуол дар кадом ҳуҷайра калон аст?",
        opts: global.OBQuiz.optsWith("Растанӣ", ["Ҳайвонот", "Ҳарду", "Ҳеҷ кадом"]),
        correct: "Растанӣ",
        expl: "Вакуол дар ҳуҷайраи растанӣ об захира мекунад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Рибосома чӣ месозад?",
        opts: global.OBQuiz.optsWith("Сафеда", ["Энергия", "Об", "Ҳаво"]),
        correct: "Сафеда",
        expl: "Рибосомаҳо «корхонаи сафеда» ҳастанд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("hjQuizCard").style.display = "";
    $("hjQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("hjQuizProg"),
      q: $("hjQuizQ"),
      opts: $("hjQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + state.found * 5;
        shell.finish({
          topic: "Ҳуҷайра",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Органоидҳоро дар модел боз пахш кунед!" : "Офарин! Шумо ҳуҷайраро хуб фаҳмидед!"
        });
      }
    });
  }

  function reset(diff){
    state.diff = diff;
    state.found = 0;
    const exp = (global.OBStorage.getParams() || {}).exp;
    const mode = exp === "animal" ? "animal" : "plant";
    $("hjQuizCard").style.display = "none";
    $("hjStatus").textContent = "🔬 Омода аст";
    $("hjTheory").open = diff === "easy";
    setMode(mode);
  }

  document.addEventListener("DOMContentLoaded", () => {
    explorer = global.OBExplore.init({
      root: $("hjScene"),
      parts: PARTS,
      info: { name: "hjName", role: "hjRole", desc: "hjDesc", found: "hjFoundTxt" },
      emptyText: "Органоидро интихоб кунед",
      emptyDesc: "Қисми ҳуҷайраро пахш кунед — ном ва вазифаи он ин ҷо нишон дода мешавад.",
      onSelect: () => {
        const f = explorer.foundCount();
        $("hjFound").textContent = "Ёфтшуда: " + f;
        state.found = f;
      }
    });

    document.querySelectorAll("#hjModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    $("hjBuildBtn").onclick = () => { global.OBAudio.click(); buildCell(); };
    $("hjQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "hujayra",
      title: "Ҳуҷайра",
      emoji: "🔬",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
