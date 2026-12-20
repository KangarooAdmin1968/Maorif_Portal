
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "ibtido", em: "🔥", nm: "Ҷомеаи ибтидоӣ", pr: "аз ~2 млн. сол пеш то ~5000 п.м.",
      rows: [
        ["📍 Макон", "Осипо ва Осиёи Марказӣ"],
        ["🦴 Воситаҳо", "Асбобҳои сангӣ, оташ, шикор ва моҳигирӣ"],
        ["💡 Донистанӣ", "Одамон дар ҷамъаҳои хурд зиндагӣ мекарданд ва аз табиат ғизо мегирифтанд."]
      ] },
    { id: "sang", em: "🪨", nm: "Давраи санг", pr: "Ҳазорсолаи VII–IV п.м.",
      rows: [
        ["📍 Макон", "Помир, Вахш, Ҳисор"],
        ["🌾 Пешаҳо", "Кишткунӣ ва чорводории аввалин"],
        ["💡 Донистанӣ", "Одамон осиёбҳои дастӣ сохтанд ва деҳаҳои аввалинро барпо карданд."]
      ] },
    { id: "sarazm", em: "🏺", nm: "Саразм", pr: "~3500–2000 п.м.",
      rows: [
        ["📍 Макон", "Назди Панҷакент, водии Зарафшон"],
        ["🏙️ Аҳамият", "Яке аз кӯҳнатарин шаҳрҳои Осиёи Марказӣ — 5500 сол!"],
        ["💡 Донистанӣ", "Дар Саразм колхозӣ, ҳунармандӣ ва савдо рушд карда буд. Соли 2010 ба феҳристи ЮНЕСКО ворид шуд."]
      ] },
    { id: "sughd", em: "🌄", nm: "Суғд", pr: "асрҳои VIII п.м. — VIII м.",
      rows: [
        ["📍 Макон", "Водии Зарафшон ва Кашкадарё"],
        ["🐪 Нақш", "Маркази Роҳи Абрешим — савдогарони машҳур"],
        ["💡 Донистанӣ", "Суғдиён савдогарони моҳир буданд; забони суғдӣ забони тиҷоратии роҳ буд."]
      ] },
    { id: "bactria", em: "🐎", nm: "Бохтар", pr: "асрҳои VI п.м. — IV м.",
      rows: [
        ["📍 Макон", "Ҷануби Тоҷикистон ва шимоли Афғонистон"],
        ["🏛️ Пойтахт", "Балх — яке аз қадимтарин шаҳрҳои ҷаҳон"],
        ["💡 Донистанӣ", "Бохтар маркази дини зардуштӣ ва тиҷорати бузург буд."]
      ] },
    { id: "khuttal", em: "🌾", nm: "Хуталон", pr: "асрҳои II п.м. — VIII м.",
      rows: [
        ["📍 Макон", "Водии Вахш (Кӯлоб, Қурғонтеппа)"],
        ["📘 Маълум", "Бо филҳои ҷангӣ ва савдои дандони пил машҳур"],
        ["💡 Донистанӣ", "Дар Ҳулбук шаҳри бузурги ҳукуматӣ буд — пойтахти Хутталон."]
      ] },
    { id: "towns", em: "🏘️", nm: "Шаҳрҳои аввалин", pr: "ҳазорсолаи IV–III п.м.",
      rows: [
        ["🏙️ Намунаҳо", "Саразм, Мундигак, Шаҳри Сухта"],
        ["🔨 Фаъолият", "Ҳунармандӣ, истеҳсоли мис ва биринҷӣ"],
        ["💡 Донистанӣ", "Шаҳрҳо ҳангоми ҷудошавии ҳунар аз кишоварзӣ пайдо шуданд."]
      ] },
    { id: "farmer", em: "🧺", nm: "Кишоварзӣ ва ҳунар", pr: "аз ~6000 п.м.",
      rows: [
        ["🌾 Кишт", "Гандум, ҷав, ток, пахта"],
        ["🏺 Ҳунар", "Созандагӣ, ранногӣ, бофандагӣ"],
        ["💡 Донистанӣ", "Инкишофи ҳунар бо пайдоиши фазои иловагӣ шаҳрҳо ва савдоро ба вуҷуд овард."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Саразм тақрибан чанд сол таърих дорад?", a: "5500 сол", o: ["500 сол", "2000 сол", "100 сол"], e: "Саразм яке аз кӯҳнатарин шаҳрҳо аст — 5500 сол." },
    { d: 0, q: "Саразм назди кадом шаҳр ҷойгир аст?", a: "Панҷакент", o: ["Душанбе", "Хуҷанд", "Бухоро"], e: "Саразм дар водии Зарафшон, назди Панҷакент ҷойгир аст." },
    { d: 0, q: "Суғд дар кадом водӣ буд?", a: "Зарафшон", o: ["Вахш", "Пяндж", "Сирдарё"], e: "Суғд дар водии Зарафшон ва Кашкадарё буд." },
    { d: 0, q: "Кӯҳнатарин шаҳри Бохтар кадом аст?", a: "Балх", o: ["Бухоро", "Самарқанд", "Хуҷанд"], e: "Балх пойтахти Бохтар буд." },
    { d: 1, q: "Суғдиён дар таърих бештар бо чӣ машҳуранд?", a: "Савдогарӣ дар Роҳи Абрешим", o: ["Ҷанговарӣ", "Моҳигирӣ", "Ҳайкалтарошӣ"], e: "Суғдиён савдогарони моҳири Роҳи Абрешим буданд." },
    { d: 1, q: "Дини кадом дар Бохтар паҳн шуда буд?", a: "Зардуштӣ", o: ["Ислом", "Насронӣ", "Буддоӣ"], e: "Бохтар маркази дини зардуштӣ буд." },
    { d: 1, q: "Хуталон дар кадом водӣ ҷойгир буд?", a: "Водии Вахш", o: ["Водии Зарафшон", "Водии Фарғона", "Водии Мургоб"], e: "Хуталон дар водии Вахш — ҷануби Тоҷикистон буд." },
    { d: 2, q: "Саразм соли 2010 ба кадом феҳрист ворид шуд?", a: "Мероси ҷаҳонии ЮНЕСКО", o: ["Китоби рекордҳо", "Феҳристи ООН", "Феҳристи исломӣ"], e: "Саразм мероси ҷаҳонии ЮНЕСКО аст." },
    { d: 2, q: "Забони суғдӣ дар Роҳи Абрешим чӣ нақш дошт?", a: "Забони тиҷоратӣ", o: ["Забони илм", "Забони давлатӣ", "Забони динӣ"], e: "Забони суғдӣ забони асосии тиҷорат дар роҳ буд." },
    { d: 2, q: "Шаҳрҳои аввалин кай пайдо шуданд?", a: "Ҳазорсолаи IV–III п.м.", o: ["Ҳазорсолаи I м.", "Асри X м.", "Ҳазорсолаи II м."], e: "Шаҳрҳои аввалин ҳазорсолаи IV–III п.м. пайдо шуданд." }
  ];

  function feedback(txt, good){
    const f = $("dqFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("dqGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "dq-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="pr">${it.pr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("dqDetail");
    let rows = it.rows.map(r => `<div style="margin-top:6px;"><strong>${r[0]}</strong> ${r[1]}</div>`).join("");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:56px;">${it.em}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${it.nm}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ots-muted);">${it.pr}</div>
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
    $("dqExploreCard").style.display = "none";
    $("dqQuizCard").style.display = "block";
    $("dqStatus").textContent = "📝 Тест";
    $("dqScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("dqQuizProg"), q: $("dqQuizQ"), opts: $("dqQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Давраҳои қадим" });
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
      $("dqQuizCard").style.display = "none";
      $("dqExploreCard").style.display = "block";
      $("dqStatus").textContent = "🏺 Шиносоӣ";
      $("dqScore").textContent = "Хол: —";
      feedback("Корти дилхоҳро пахш кунед ва таърихи қадимро омӯзед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "davraho-qadim",
    title: "Давраҳои қадим",
    emoji: "🏺",
    minGrade: 4, maxGrade: 9,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
