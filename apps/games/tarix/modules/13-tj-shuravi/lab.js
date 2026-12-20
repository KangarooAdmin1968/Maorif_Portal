
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "line" };

  const EVENTS = [
    { y: 1924, t: "ҶМШС Тоҷикистон ташкил ёфт", d: "27 октябр — Ҷумҳурии Мухтори Шӯравии Сотсиалистии Тоҷикистон дар ҳайати Ӯзбекистон." },
    { y: 1925, t: "Маориф оғоз шуд", d: "Мактабҳои аввалин кушода шуданд — саводнокии оммавӣ." },
    { y: 1929, t: "ҶШС Тоҷикистон", d: "16 октябр — Ҷумҳурии Шӯравии Сотсиалистии Тоҷикистон мустақил шуд." },
    { y: 1930, t: "Саноат оғоз шуд", d: "Заводҳо, ҳамкорӣ ва сохтмонҳои бузург оғоз ёфтанд." },
    { y: 1932, t: "Дарёҳои обёркунӣ", d: "Канали Вахш ва дигар наҳрҳои калон сохта шуданд." },
    { y: 1941, t: "Ҷанги Бузурги Ватанӣ", d: "1941–1945 — ~300,000 нафар аз Тоҷикистон ба ҷанг рафтанд; 100,000 барнагардиданд." },
    { y: 1945, t: "Ғалаба", d: "9 май — Ҷанги Бузурги Ватанӣ бо ғалабаи Иттиҳоди Шӯравӣ анҷом ёфт." },
    { y: 1950, t: "Рушди маориф", d: "Донишгоҳҳо ва мактабҳои нав кушода шуданд — Айнӣ, Ҷабборов." },
    { y: 1961, t: "Сарбанди Норак", d: "Норак — яке аз калонтарин нерӯгоҳҳои обии ҷаҳон сохта шуд." },
    { y: 1970, t: "Саноати вазнин", d: "Заводҳои алюминий, химия ва машинасозӣ рушд карданд." },
    { y: 1985, t: "Бозсозӣ", d: "«Перестройка» оғоз ёфт — тағйироти сиёсӣ ва иҷтимоӣ." },
    { y: 1991, t: "Истиқлолият", d: "9 сентябр — Тоҷикистон давлати соҳибистиқлол шуд." }
  ];

  const BANK = [
    { d: 0, q: "ҶМШС Тоҷикистон кай ташкил ёфт?", a: "1924", o: ["1929", "1936", "1991"], e: "27 октябри 1924 ҶМШСТ ташкил шуд." },
    { d: 0, q: "ҶШС Тоҷикистон кай соҳибистиқлол шуд?", a: "1929", o: ["1924", "1945", "1991"], e: "16 октябри 1929 ҶШС Тоҷикистон ташкил ёфт." },
    { d: 0, q: "Ҷанги Бузурги Ватанӣ кай оғоз шуд?", a: "1941", o: ["1939", "1945", "1950"], e: "22 июни 1941 ҶБВ оғоз ёфт." },
    { d: 0, q: "Тоҷикистон кай истиқлол шуд?", a: "1991", o: ["1985", "1994", "2000"], e: "9 сентябри 1991 — Истиқлолият." },
    { d: 1, q: "Сарбанди Норак кай сохта шуд?", a: "1961", o: ["1945", "1975", "1985"], e: "Норак соли 1961 кушода шуд — нерӯгоҳи обӣ." },
    { d: 1, q: "ҶМШС Тоҷикистон дар ҳайати кадом ҷумҳурӣ буд?", a: "ҶШС Ӯзбекистон", o: ["ҶШС Русия", "ҶШС Туркманистон", "ҶШС Қирғизистон"], e: "ҶМШСТ ҷузъи Ӯзбекистон буд то 1929." },
    { d: 1, q: "Дар ҶБВ аз Тоҷикистон чанд нафар рафтанд?", a: "Тақрибан 300,000", o: ["50,000", "1,000,000", "10,000"], e: "~300,000 нафар; 100,000 нағаштанд." },
    { d: 2, q: "Канали Вахш кай сохта шуд?", a: "Асри 1930", o: ["Асри 1950", "Асри 1920", "Асри 1970"], e: "Обёркунии Вахш дар солҳои 1930 оғоз шуд." },
    { d: 2, q: "Айнӣ дар давраи Шӯравӣ чӣ кард?", a: "Асарҳо навишт ва адабиётро асос гузошт", o: ["Ҳоким шуд", "Ҷанг кард", "Ҳеҷ чиз"], e: "Айнӣ асосгузори адабиёти муосири тоҷик аст." },
    { d: 2, q: "Конститутсияи нави ҶТ кай қабул шуд?", a: "1994", o: ["1991", "1999", "2003"], e: "6 ноябри 1994 Конститутсия қабул шуд." }
  ];

  function feedback(txt, good){
    const f = $("svFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderLine(){
    const box = $("svLine");
    box.innerHTML = "";
    const sorted = EVENTS.slice().sort((a,b)=>a.y-b.y);
    for(const ev of sorted){
      const el = document.createElement("div");
      el.className = "sv-event";
      el.innerHTML = `<div class="sv-ev-year">${ev.y}</div>
        <div class="sv-ev-t">${ev.t}</div>
        <div class="sv-ev-d">💡 ${ev.d}</div>`;
      el.onclick = () => { el.classList.toggle("open"); global.OTAudio.pop(2); };
      box.appendChild(el);
    }
  }

  function pickQs(){
    const maxD = state.diff === "hard" ? 2 : state.diff === "med" ? 1 : 0;
    let pool = BANK.filter(x => x.d <= maxD);
    return global.OTQuiz.shuffle(pool.slice()).slice(0, 8).map(x => ({
      q: x.q, opts: global.OTQuiz.optsWith(x.a, x.o), correct: x.a, expl: x.e
    }));
  }

  function startQuiz(){
    state.mode = "quiz";
    $("svLineCard").style.display = "none";
    $("svQuizCard").style.display = "block";
    $("svStatus").textContent = "📝 Тест";
    $("svScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("svQuizProg"), q: $("svQuizQ"), opts: $("svQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Тоҷикистони Шӯравӣ" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else {
      state.mode = "line";
      $("svQuizCard").style.display = "none";
      $("svLineCard").style.display = "block";
      $("svStatus").textContent = "🚩 Хати замон";
      $("svScore").textContent = "Хол: —";
      feedback("Воқеаҳоро пахш кунед ва шарҳашонро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "tj-shuravi",
    title: "Тоҷикистони Шӯравӣ",
    emoji: "🚩",
    minGrade: 8, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderLine();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
