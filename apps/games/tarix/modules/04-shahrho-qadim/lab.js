
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "sarazm", em: "🏺", nm: "Саразм", yr: "~3500–2000 п.м. • 5500 сол",
      rows: [
        ["📍 Макон", "Назди Панҷакент, водии Зарафшон"],
        ["🌟 Аҳамият", "Кӯҳнатарин шаҳри Осиёи Марказӣ — мероси ЮНЕСКО"],
        ["💡 Донистанӣ", "Дар Саразм ҳунармандӣ, мисгузорӣ ва савдо рушд карда буд. Асарҳои он имрӯзҳо низ кофта мешаванд."]
      ] },
    { id: "panj", em: "🏛️", nm: "Панҷакенти қадим", yr: "асрҳои V–VIII м.",
      rows: [
        ["📍 Макон", "Водии Зарафшон, 60 км аз Самарқанд"],
        ["🎨 Маълум", "Навиштаҷоти девории суғдӣ — «ҳикояҳои рангӣ»"],
        ["💡 Донистанӣ", "Шаҳри суғдиёни боюзғун — аз осорҳои он расми зиндагии суғдиёнро мебинем."]
      ] },
    { id: "buxoro", em: "🕌", nm: "Бухоро", yr: "аз асри VI п.м. • 2750+ сол",
      rows: [
        ["📍 Макон", "Ҷануби вилояти Бухорои имрӯза"],
        ["👑 Аҳамият", "Пойтахти Сомониён ва Аморати Бухоро"],
        ["💡 Донистанӣ", "Бухорои шариф маркази ислом, илм ва тиҷорат буд — Арки Бухоро имрӯз низ ҳаст."]
      ] },
    { id: "sam", em: "⭐", nm: "Самарқанд (Мараканда)", yr: "асри VIII п.м. • 2750+ сол",
      rows: [
        ["📍 Макон", "Водии Зарафшон"],
        ["👑 Аҳамият", "Пойтахти Темур — маркази Роҳи Абрешим"],
        ["💡 Донистанӣ", "Регистон, Гӯри Амир ва расадхонаи Улуғбек машҳуранд."]
      ] },
    { id: "khuj", em: "🛡️", nm: "Хуҷанд (Искандария)", yr: "асри VI п.м. • 2500+ сол",
      rows: [
        ["📍 Макон", "Дар соҳили Сирдарё"],
        ["👑 Аҳамият", "Дарвозаи Фарғона — Сикандар асос гузошт"],
        ["💡 Донистанӣ", "Яке аз кӯҳнатарин шаҳрҳои Осиёи Марказӣ — калъаи Хуҷанд имрӯз ҳаст."]
      ] },
    { id: "istra", em: "🏔️", nm: "Истаравшан (Киропол)", yr: "асри VI п.м. • 2500+ сол",
      rows: [
        ["📍 Макон", "Ҳазорсолаи шимолии Тоҷикистон"],
        ["👑 Аҳамият", "Шаҳри Куруши Кабир — «шаҳри Куруш»"],
        ["💡 Донистанӣ", "Муғтеппа — харобаи қасри кӯҳна дар назди шаҳр."]
      ] },
    { id: "hulbuk", em: "🏰", nm: "Ҳулбук", yr: "асрҳои IX–XII",
      rows: [
        ["📍 Макон", "Водии Вахш, назди Кӯлоб"],
        ["👑 Аҳамият", "Пойтахти Хутталон"],
        ["💡 Донистанӣ", "Қасри Ҳулбук бузургтарин қасри асрҳои миёнаи Тоҷикистон буд."]
      ] },
    { id: "kuhon", em: "🧱", nm: "Кӯҳандеҷ", yr: "асрҳои VIII п.м. — XVIII",
      rows: [
        ["📍 Макон", "Дар соҳили Амударё"],
        ["👑 Аҳамият", "Маркази тиҷоратӣ ва фарҳангӣ"],
        ["💡 Донистанӣ", "Аз Кӯҳандеҷ осори бостоншиносӣ зиёд ёфт шуд."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Кӯҳнатарин шаҳри Тоҷикистон кадом аст?", a: "Саразм", o: ["Душанбе", "Хуҷанд", "Бохтар"], e: "Саразм 5500 сол таърих дорад." },
    { d: 0, q: "Самарқанд пойтахти кадом ҳоким шуд?", a: "Амир Темур", o: ["Исмоили Сомонӣ", "Куруш", "Канишка"], e: "Амир Темур Самарқандро пойтахт кард." },
    { d: 0, q: "Бухоро пойтахти кадом давлат буд?", a: "Сомониён", o: ["Ҳахоманишиён", "Кӯшониён", "Рим"], e: "Бухоро пойтахти Сомониён ва Аморати Бухоро буд." },
    { d: 0, q: "Хуҷандаро кӣ асос гузошт?", a: "Сикандари Мақдунӣ", o: ["Темур", "Исмоил", "Куруш"], e: "Хуҷандро Сикандар бунёд кард — Искандария." },
    { d: 1, q: "Панҷакенти қадим бо чӣ машҳур аст?", a: "Навиштаҷоти девории суғдӣ", o: ["Масҷидҳои бузург", "Расадхона", "Парахор"], e: "Деворҳои Панҷакент расмҳои суғдӣ дорад." },
    { d: 1, q: "Ҳулбук пойтахти кадом минтақа буд?", a: "Хутталон", o: ["Суғд", "Бохтар", "Хоразм"], e: "Ҳулбук маркази Хутталон дар водии Вахш буд." },
    { d: 1, q: "Истаравшан бо кадом номи дигар маълум аст?", a: "Киропол — «шаҳри Куруш»", o: ["Мараканда", "Искандария", "Балх"], e: "Истаравшанро Куруши Кабир бунёд кард." },
    { d: 2, q: "Саразм кай ба ЮНЕСКО ворид шуд?", a: "2010", o: ["1991", "2000", "2020"], e: "Саразм соли 2010 мероси ҷаҳонии ЮНЕСКО шуд." },
    { d: 2, q: "Кадом шаҳр «дарвозаи Фарғона» ном дорад?", a: "Хуҷанд", o: ["Панҷакент", "Бухоро", "Мерв"], e: "Хуҷанд дарвозаи шимолӣ ба водии Фарғона аст." },
    { d: 2, q: "Кӯҳандеҷ дар кадом дарё ҷойгир буд?", a: "Амударё", o: ["Сирдарё", "Зарафшон", "Вахш"], e: "Кӯҳандеҷ дар соҳили Амударё буд." }
  ];

  function feedback(txt, good){
    const f = $("shFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("shGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "sh-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("shDetail");
    let rows = it.rows.map(r => `<div style="margin-top:6px;"><strong>${r[0]}</strong> ${r[1]}</div>`).join("");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:56px;">${it.em}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${it.nm}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ots-muted);">${it.yr}</div>
        </div>
      </div>
      ${rows}
    `;
    d.style.display = "block";
    global.OTAudio.pop(3);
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
    $("shExploreCard").style.display = "none";
    $("shQuizCard").style.display = "block";
    $("shStatus").textContent = "📝 Тест";
    $("shScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("shQuizProg"), q: $("shQuizQ"), opts: $("shQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Шаҳрҳои қадим" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else {
      state.mode = "explore";
      $("shQuizCard").style.display = "none";
      $("shExploreCard").style.display = "block";
      $("shStatus").textContent = "🏙️ Шиносоӣ";
      $("shScore").textContent = "Хол: —";
      feedback("Шаҳри дилхоҳро пахш кунед ва таърихи онро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "shahrho-qadim",
    title: "Шаҳрҳои қадим",
    emoji: "🏙️",
    minGrade: 4, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
