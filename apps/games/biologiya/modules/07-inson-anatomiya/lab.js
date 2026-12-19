(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, explorer;
  let state = { mode: "organs", diff: "easy", done: 0, mistakes: 0 };

  const PARTS = {
    magz:    { name: "Мағзи сар",     role: "Маркази идора",        desc: "Ҳамаи фикр, ҳаракат ва ҳиссиётро идора мекунад. Дар косаи сар ҷойгир аст." },
    shush:   { name: "Шушҳо",         role: "Мубодилаи газҳо",      desc: "Ҷуфти узвҳои нафаскашӣ: оксигенро мегиранд ва гази карбонро мебароранд." },
    dil:     { name: "Дил",           role: "Насоси хун",           desc: "Мушаки қувватманде, ки хунро ба тамоми бадан фиристода истодааст — ҳар сония мезанад!" },
    jigar:   { name: "Ҷигар",         role: "Филтри бадан",         desc: "Моддаҳои зарароварро тоза мекунад, ғизо захира мекунад ва моддаҳои зарурӣ истеҳсол мекунад." },
    meda:    { name: "Меъда",         role: "Ҳозимаи аввалин",      desc: "Хӯрокро бо шарбати меъда мекушояд ва ба қисмҳои хурд табдил медиҳад." },
    gurda:   { name: "Гурдаҳо",       role: "Тозакунандаи хун",     desc: "Ҷуфти гурдаҳо хунро аз партов мефилтр мекунанд ва пешоб месозанд." },
    ruda:    { name: "Рӯдаҳо",        role: "Ҷабби ғизо",           desc: "Дар рӯдаҳо моддаҳои ғизоӣ ҷабб мешаванд ва ба хун мегузаранд." },
    pust:    { name: "Пӯст",          role: "Пӯшиши муҳофизӣ",      desc: "Калонтарин узви бадан: аз микробҳо ҳифз мекунад, ҳароратро танзим мекунад ва ламс ҳис мекунад." },
    kosasar: { name: "Косаи сар",     role: "Ҳифзи мағз",           desc: "Устухонҳои сахти саранд, ки мағзи сарро аз зарар ҳифз мекунанд." },
    sutun:   { name: "Сутунмӯҳра",    role: "Тахтаи бадан",         desc: "33 мӯҳра, ки баданро рост нигоҳ медорад ва майнай пояро ҳифз мекунад." },
    qafas:   { name: "Қафаси сина",   role: "Ҳифзи дил ва шуш",     desc: "Карангҳои дил ва шушҳоро пӯшида, ҳифз мекунанд ва ҳангоми нафаскашӣ ҳаракат мекунанд." },
    taz:     { name: "Устухони таз",  role: "Асоси пойҳо",          desc: "Устухонҳои васеъе, ки вазни баданро ба пойҳо мегузаронанд." },
    ustdast: { name: "Устухонҳои даст", role: "Ҳаракати дастҳо",    desc: "Аз китф то кафи даст — ҳаракатро бо мушакҳо таъмин мекунанд." },
    ustdast2:{ name: "Устухонҳои кафи даст", role: "Банди даст",     desc: "Устухончакҳои хурде, ки дастро мулоим ҳаракат медиҳанд." },
    ustpoy:  { name: "Устухонҳои пой", role: "Истодан ва рафтан",   desc: "Калонтарин устухонҳо — вазни баданро кӯтоҳ мекунанд ва ҳаракат медиҳанд." },
    msina:   { name: "Мушакҳои сина", role: "Ҳаракати дастҳо",      desc: "Дастҳоро пеш мекашанд ва ҳангоми нафаскашӣ кӯмак мекунанд." },
    mdast:   { name: "Мушакҳои даст (битсепс)", role: "Таъиноти қувва", desc: "Машҳуртарин мушакҳо — вақте шумо чизеро бар медоред, онҳо кор мекунанд!" },
    mshikam: { name: "Мушакҳои шикам", role: "Рости тана",          desc: "Танаро рост нигоҳ медоранд ва узвҳои дохилӣро ҳифз мекунанд." },
    mpoy:    { name: "Мушакҳои пой",  role: "Рафтан ва давидан",    desc: "Калонтарин мушакҳои бадан — давидан, ҷаҳидан ва истоданро таъмин мекунанд." }
  };

  const MODES = {
    organs:   { ids: ["pust", "magz", "shush", "dil", "jigar", "meda", "gurda", "ruda"], g: "vOrgans",   label: "узвҳо" },
    skeleton: { ids: ["kosasar", "sutun", "qafas", "taz", "ustdast", "ustdast2", "ustpoy"], g: "vSkeleton", label: "устухонҳо" },
    muscles:  { ids: ["msina", "mdast", "mshikam", "mpoy"], g: "vMuscles",  label: "мушакҳо" }
  };

  function feedback(txt, good){
    const f = $("anFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function setMode(mode){
    state.mode = mode;
    document.querySelectorAll("#anModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === mode));
    ["vOrgans", "vSkeleton", "vMuscles"].forEach(id => {
      $(id).style.display = MODES[mode].g === id ? "" : "none";
    });
    if(explorer) explorer.stop();
    updateFound();
    feedback(`«${MODES[mode].label}» — қисмро пахш кунед ва омӯзед.`, undefined);
  }

  function updateFound(){
    $("anFound").textContent = "Ёфтшуда: " + explorer.foundCount() + " / " + MODES[state.mode].ids.length;
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Кадом узв хунро дар бадан гардиш медиҳад?",
        opts: global.OBQuiz.optsWith("Дил", ["Шуш", "Ҷигар", "Гурда"]),
        correct: "Дил",
        expl: "Дил мисли насос кор мекунад — ҳар рӯз ~100,000 маротиба мезанад!"
      },
      {
        q: "Шушҳо чӣ кор мекунанд?",
        opts: global.OBQuiz.optsWith("Оксигенро мегиранд ва CO₂ мебароранд", ["Хӯрокро ҳозим мекунанд", "Хунро тоза мекунанд", "Ҳаракат медиҳанд"]),
        correct: "Оксигенро мегиранд ва CO₂ мебароранд",
        expl: "Дар шушҳо мубодилаи газҳо мегузарад."
      },
      {
        q: "Сутунмӯҳра чӣ вазифа дорад?",
        opts: global.OBQuiz.optsWith("Баданро рост нигоҳ медорад", ["Хӯрокро ҳозим мекунад", "Хун месозад", "Нур мегирад"]),
        correct: "Баданро рост нигоҳ медорад",
        expl: "Сутунмӯҳра тахтаи асосии скелет аст."
      },
      {
        q: "Рӯдаҳо чӣ кор мекунанд?",
        opts: global.OBQuiz.optsWith("Моддаҳои ғизоӣ ҷабб мешаванд", ["Хунро мегардонанд", "Гарда истеҳсол мекунанд", "Нур мегиранд"]),
        correct: "Моддаҳои ғизоӣ ҷабб мешаванд",
        expl: "Дар рӯдаҳо ғизо ба хун мегузарад."
      },
      {
        q: "Пӯст чӣ вазифа дорад?",
        opts: global.OBQuiz.optsWith("Ҳифз мекунад ва ҳиссиёт медиҳад", ["Хӯрок месозад", "Хунро гардиш медиҳад", "Оксиген мегирад"]),
        correct: "Ҳифз мекунад ва ҳиссиёт медиҳад",
        expl: "Пӯст калонтарин узви бадан аст."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Қафаси сина кадом узвҳоро ҳифз мекунад?",
        opts: global.OBQuiz.optsWith("Дил ва шушҳо", ["Меъда ва рӯдаҳо", "Мағз", "Гурдаҳо"]),
        correct: "Дил ва шушҳо",
        expl: "Карангҳо дил ва шушҳоро мепӯшанд."
      });
      qs.push({
        q: "Ҷигар чӣ вазифа дорад?",
        opts: global.OBQuiz.optsWith("Моддаҳои зарароварро тоза мекунад", ["Оксиген мегирад", "Ҳаракат медиҳад", "Гарда мегирад"]),
        correct: "Моддаҳои зарароварро тоза мекунад",
        expl: "Ҷигар филтри асосии бадан аст."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Гурдаҳо чӣ кор мекунанд?",
        opts: global.OBQuiz.optsWith("Хунро филтр мекунанд ва пешоб месозанд", ["Навда месозанд", "Хӯрокро ҳозим мекунанд", "Парвоз мекунанд"]),
        correct: "Хунро филтр мекунанд ва пешоб месозанд",
        expl: "Ҷуфти гурдаҳо хунро тоза мекунанд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("anQuizCard").style.display = "";
    $("anQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("anQuizProg"),
      q: $("anQuizQ"),
      opts: $("anQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const total = r.total + state.done;
        const correct = r.correct + state.done;
        const wrong = r.wrong + state.mistakes;
        const score = r.correct * 25 + explorer.foundCount() * 5 + Math.max(0, 20 - state.mistakes * 4);
        shell.finish({
          topic: "Анатомияи инсон",
          total, correct, wrong, score,
          won: correct >= Math.ceil(total / 2),
          tip: wrong > 0 ? "Узвҳоро дар расм боз тамошо кунед!" : "Офарин! Шумо анатоми ҷавон ҳастед!"
        });
      }
    });
  }

  function startFind(){
    explorer.findQuiz(MODES[state.mode].ids, {
      onStatus: txt => feedback(txt, undefined),
      onDone: r => {
        state.done += r.correct;
        state.mistakes += r.wrong;
        feedback(`🏁 «Узвро ёб» анҷом ёфт: ${r.correct} аз ${r.total} дуруст!`, r.correct >= r.wrong);
        $("anStatus").textContent = "✅ Бозии ёб анҷом ёфт";
      }
    });
  }

  function reset(diff){
    state.diff = diff;
    state.done = 0;
    state.mistakes = 0;
    explorer.reset();
    $("anQuizCard").style.display = "none";
    $("anStatus").textContent = "🧍 Омода аст";
    const exp = (global.OBStorage.getParams() || {}).exp;
    const mode = exp === "skeleton" ? "skeleton" : exp === "muscles" ? "muscles" : "organs";
    setMode(mode);
    $("anTheory").open = diff === "easy";
    if(exp === "brain") feedback("Мағзи сарро дар расм ёбед — он дар косаи сар ҷойгир аст!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    explorer = global.OBExplore.init({
      root: $("anScene"),
      parts: PARTS,
      info: { name: "anName", role: "anRole", desc: "anDesc", found: "anFoundTxt" },
      emptyText: "Узвро интихоб кунед",
      emptyDesc: "Дар расм узви баданро пахш кунед — ном, ҷойгиршавӣ ва вазифаи он ин ҷо нишон дода мешавад.",
      onSelect: updateFound
    });

    document.querySelectorAll("#anModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    $("anFindBtn").onclick = () => { global.OBAudio.click(); startFind(); };
    $("anQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "inson-anatomiya",
      title: "Бадани инсон",
      emoji: "🧍",
      minGrade: 3, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
