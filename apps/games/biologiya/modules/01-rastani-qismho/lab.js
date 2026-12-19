(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, explorer;
  let state = { mode: "plant", diff: "easy", done: 0, mistakes: 0 };

  const PARTS = {
    resha:    { name: "Реша",      role: "Узви зери заминӣ",  desc: "Реша растаниро дар хок мустаҳкам медорад ва аз хок об бо моддаҳои маъданӣ (намакҳо)-ро мегирад." },
    poya:     { name: "Поя",       role: "Узви болои заминӣ", desc: "Поя растаниро рост нигоҳ медорад ва об бо ғизоро аз реша ба баргҳо ва гулҳо мебарад." },
    barg:     { name: "Барг",      role: "Узви ғизосоз",      desc: "Дар барг фотосинтез мегузарад: растанӣ бо нури офтоб аз об ва гази карбон ғизо (глюкоза) месозад ва оксиген мебарорад." },
    gul:      { name: "Гул",       role: "Узви ҳосилкунанда", desc: "Гул зебоӣ надорад, балки кори муҳим дорад: пас аз гардолудшавӣ аз он мева ва тухм ҳосил мешавад." },
    meva:     { name: "Мева",      role: "Ҳофили тухм",       desc: "Мева тухмҳоро ҳифз мекунад ва ба паҳншавии онҳо кӯмак мерасонад." },
    tuxm:     { name: "Тухм",      role: "Оғози ҳаёти нав",   desc: "Дар тухм ҷиниҳ (растании кӯдак) ва захираи ғизо ҳаст. Дар об ва гармии кофӣ он месабзад." },
    kosabarg: { name: "Косабаргҳо",role: "Муҳофизаткунанда",  desc: "Косабаргҳои сабз гулраро ҳангоми баста буданаш аз осеб ҳифз мекунанд." },
    gulbarg:  { name: "Гулбаргҳо", role: "Ҷалбкунанда",       desc: "Гулбаргҳои рангин ҳашаротҳоро (занбӯр, шапалак) ҷалб мекунанд — онҳо гардолудшавиро таъмин мекунанд." },
    parcham:  { name: "Парчам",    role: "Қисми наринии гул", desc: "Парчам гарда истеҳсол мекунад. Гарда барои гардолудшавӣ зарур аст." },
    mayug:    { name: "Маюғ",      role: "Қисми модинаи гул", desc: "Маюғ аз боло (аломатча), сутунак ва тухмдон иборат аст. Гарда ба болои маюғ мечаспад." },
    tuxmdon:  { name: "Тухмдон",   role: "Ҷои ҳосилшавии тухм", desc: "Дар тухмдон туҳҷарҳо ҳастанд; пас аз гардолудшавӣ аз онҳо тухм ва аз худи тухмдон мева ҳосил мешавад." },
    damgul:   { name: "Дамбарг",   role: "Дорандаи барг",     desc: "Дамбарг баргро ба поя мепайвандад ва онро ба самти нур мегардонад." },
    lavha:    { name: "Лавҳаи барг", role: "Қисми васеъ",     desc: "Лавҳаи васеи барг нури бештари офтобро мегирад — ин ҷо фотосинтез асосан ҷараён дорад." },
    ragho:    { name: "Рагҳои барг", role: "Роҳҳои об ва ғизо", desc: "Аз рагҳо об ва моддаҳои ғизоӣ мегузаранд — мисли нақлиёти растанӣ." },
    nafasgoh: { name: "Нафасгоҳҳо (стомаҳо)", role: "Мубодилаи газҳо", desc: "Сӯрохчаҳои хурди зери барганд; аз онҳо растанӣ нафас мекашад ва буғи об мебарорад." }
  };

  const MODES = {
    plant:  { ids: ["resha", "poya", "barg", "gul", "meva", "tuxm"], g: "vPlant"  },
    flower: { ids: ["kosabarg", "gulbarg", "parcham", "mayug", "tuxmdon"], g: "vFlower" },
    leaf:   { ids: ["damgul", "lavha", "ragho", "nafasgoh"], g: "vLeaf" }
  };

  function feedback(txt, good){
    const f = $("rqFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function setMode(mode){
    state.mode = mode;
    document.querySelectorAll("#rqModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === mode));
    ["vPlant", "vFlower", "vLeaf"].forEach(id => {
      $(id).style.display = MODES[mode].g === id ? "" : "none";
    });
    if(explorer){ explorer.stop(); }
    feedback("Қисмҳои «" + ({plant:"растанӣ",flower:"гул",leaf:"барг"})[mode] + "»-ро пахш кунед ва омӯзед.", undefined);
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Кадом қисми растанӣ аз хок об ва моддаҳои маъданӣ мегирад?",
        opts: global.OBQuiz.optsWith("Реша", ["Поя", "Барг", "Гул"]),
        correct: "Реша",
        expl: "Реша аз хок об ва намакҳои маъданӣ мегирад."
      },
      {
        q: "Фотосинтез дар кадом узви растанӣ асосан ҷараён дорад?",
        opts: global.OBQuiz.optsWith("Барг", ["Реша", "Мева", "Тухм"]),
        correct: "Барг",
        expl: "Барг бо хлорофилл нури офтобро мегирад ва ғизо месозад."
      },
      {
        q: "Гарда кадом қисми гул истеҳсол мекунад?",
        opts: global.OBQuiz.optsWith("Парчам", ["Маюғ", "Косабарг", "Гулбарг"]),
        correct: "Парчам",
        expl: "Парчам — қисми наринаи гул аст; дар он гарда ҳосил мешавад."
      },
      {
        q: "Тухм дар куҷои гул ҳосил мешавад?",
        opts: global.OBQuiz.optsWith("Тухмдон", ["Гулбарг", "Парчам", "Поя"]),
        correct: "Тухмдон",
        expl: "Тухмдон дар поёни маюғ ҷойгир аст."
      },
      {
        q: "Нафасгоҳҳо (стомаҳо) дар куҷо ҷойгиранд?",
        opts: global.OBQuiz.optsWith("Дар зери барг", ["Дар реша", "Дар гулбарг", "Дар дохили мева"]),
        correct: "Дар зери барг",
        expl: "Стомаҳо аз зери барг газҳоро ва буғи обро мубодила мекунанд."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Мева аз кадом қисми гул ҳосил мешавад?",
        opts: global.OBQuiz.optsWith("Аз тухмдон", ["Аз гулбарг", "Аз парчам", "Аз косабарг"]),
        correct: "Аз тухмдон",
        expl: "Пас аз гардолудшавӣ тухмдон ба мева мегузарад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Чаро гулбаргҳои гул рангинанд?",
        opts: global.OBQuiz.optsWith("Ҳашаротҳоро барои гардолудшавӣ ҷалб мекунанд", ["Барои зебоӣ танҳо", "Обро аз борон нигоҳ медоранд"]),
        correct: "Ҳашаротҳоро барои гардолудшавӣ ҷалб мекунанд",
        expl: "Ранг ва бӯй ҳашаротҳоро ҷалб мекунанд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("rqQuizCard").style.display = "";
    $("rqQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("rqQuizProg"),
      q: $("rqQuizQ"),
      opts: $("rqQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const total = r.total + state.done;
        const correct = r.correct + state.done;
        const wrong = r.wrong + state.mistakes;
        const score = r.correct * 25 + explorer.foundCount() * 5 + Math.max(0, 20 - state.mistakes * 5);
        shell.finish({
          topic: "Сохти растанӣ",
          total, correct, wrong, score,
          won: correct >= Math.ceil(total / 2),
          tip: wrong > 0 ? "Қисмҳоро дар расм боз мушоҳида кунед — ҳар кадом вазифаи махсус дорад." : "Офарин! Ҳоло гул ва баргро низ кушоед!"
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
        feedback(`🏁 Бозӣ анҷом ёфт: ${r.correct} аз ${r.total} дуруст! Акнун «Саволҳои назоратӣ»-ро ҳал кунед.`, r.correct >= r.wrong);
        $("rqStatus").textContent = "✅ Бозии ёб анҷом ёфт";
      }
    });
    feedback("Қисмҳои номбаршударо дар расм ёбед!", undefined);
  }

  function reset(diff){
    state.diff = diff;
    state.done = 0;
    state.mistakes = 0;
    explorer.reset();
    $("rqQuizCard").style.display = "none";
    $("rqStatus").textContent = "🌻 Омода аст";
    const exp = (global.OBStorage.getParams() || {}).exp;
    setMode(exp === "flower" ? "flower" : exp === "leaf" ? "leaf" : "plant");
    $("rqTheory").open = diff === "easy";
    updateFound();
  }

  function updateFound(){
    $("rqFound").textContent = "Ёфтшуда: " + explorer.foundCount() + " / " + MODES[state.mode].ids.length;
  }

  document.addEventListener("DOMContentLoaded", () => {
    explorer = global.OBExplore.init({
      root: $("rqScene"),
      parts: PARTS,
      info: { name: "rqName", role: "rqRole", desc: "rqDesc", found: "rqFoundTxt" },
      emptyText: "Қисмро интихоб кунед",
      emptyDesc: "Дар расм қисми растанӣ (ё гул, ё барг)-ро пахш кунед — ном, вазифа ва шарҳи он ин ҷо нишон дода мешавад.",
      onSelect: updateFound
    });

    document.querySelectorAll("#rqModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    $("rqFindBtn").onclick = () => { global.OBAudio.click(); startFind(); };
    $("rqQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "rastani-qismho",
      title: "Сохти растанӣ",
      emoji: "🌻",
      minGrade: 1, maxGrade: 7,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
