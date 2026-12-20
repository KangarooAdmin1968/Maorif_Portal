(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "sarazm", em: "🏺", nm: "Саразм", loc: "Панҷакент, Тоҷикистон",
      rows: [
        ["🗓️ Давра", "~3500–2000 п.м. — 5500 сол"],
        ["🌟 Мақом", "Мероси ҷаҳонии ЮНЕСКО (2010)"],
        ["💡 Донистанӣ", "Харобаи шаҳри кӯҳна бо қасрҳо, меҳрабҳо ва маҳаллаҳо — «Помпеи Осиёи Марказӣ»."]
      ] },
    { id: "hisor", em: "🏰", nm: "Қалъаи Ҳисор", loc: "Ҳисор, Тоҷикистон",
      rows: [
        ["🗓️ Давра", "асрҳои XVII–XIX (қалъаи кӯҳна — IX–XII)"],
        ["🌟 Мақом", "Ёдгории таърихӣ"],
        ["💡 Донистанӣ", "Қалъаи амири Ҳисор — дарвоза, девор ва меҳмонхона имрӯз ҳаст."]
      ] },
    { id: "mugh", em: "🧱", nm: "Қалъаи Муғ", loc: "Помир, Тоҷикистон",
      rows: [
        ["🗓️ Давра", "асрҳои VII–VIII"],
        ["🌟 Мақом", "Харобаи қалъаи суғдӣ"],
        ["💡 Донистанӣ", "Соли 1932 ҳуҷҷатҳои суғдии «Муғ» ёфт шуданд — мактубҳои охирини суғдиён."]
      ] },
    { id: "ismav", em: "🕌", nm: "Мавзолеи Исмоили Сомонӣ", loc: "Бухоро, Ӯзбекистон",
      rows: [
        ["🗓️ Давра", "асрҳои IX–X"],
        ["🌟 Мақом", "Ёдгории меъмории Сомониён"],
        ["💡 Донистанӣ", "Қадимтарин бинои исломии Хуросон — аз хишти сафед ва оҷурӣ сохта шудааст."]
      ] },
    { id: "regist", em: "⭐", nm: "Регистон", loc: "Самарқанд, Ӯзбекистон",
      rows: [
        ["🗓️ Давра", "асрҳои XV–XVII"],
        ["🌟 Мақом", "Меъмории Темуриён"],
        ["💡 Донистанӣ", "Се мадрасаи боҳашамат: Улуғбек, Шердор ва Тиллакорӣ."]
      ] },
    { id: "hulbuk", em: "🏯", nm: "Қасри Ҳулбук", loc: "Кӯлоб, Тоҷикистон",
      rows: [
        ["🗓️ Давра", "асрҳои IX–XII"],
        ["🌟 Мақом", "Маркази Хутталон"],
        ["💡 Донистанӣ", "Бузургтарин қасри асрҳои миёнаи Тоҷикистон — кошӣ ва ҳовузи бузург."]
      ] },
    { id: "pyram", em: "🔺", nm: "Пирамидаҳои Ғиза", loc: "Ғиза, Миср",
      rows: [
        ["🗓️ Давра", "~2560 п.м."],
        ["🌟 Мақом", "Яке аз ҳафт мӯъҷизаи ҷаҳони қадим"],
        ["💡 Донистанӣ", "Пирамидаи Хуфу 147 м баландӣ дошт — 3800 сол баландтарин бино буд."]
      ] },
    { id: "acrop", em: "🏛️", nm: "Акропол", loc: "Афина, Юнон",
      rows: [
        ["🗓️ Давра", "асри V п.м."],
        ["🌟 Мақом", "Мероси ҷаҳонии ЮНЕСКО"],
        ["💡 Донистанӣ", "Парфенон — ибодатгоҳи бонуфузи Афина; нимнамои демократия."]
      ] },
    { id: "coliz", em: "🏟️", nm: "Колизей", loc: "Рим, Итолиё",
      rows: [
        ["🗓️ Давра", "80 м."],
        ["🌟 Мақом", "Намояндаи империяи Рим"],
        ["💡 Донистанӣ", "Амфитеатри бузург — 50,000 тамошобин; гладиаторҳо инҷо меҷангидаанд."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Саразм дар куҷо ҷойгир аст?", a: "Назди Панҷакент", o: ["Назди Душанбе", "Назди Бухоро", "Назди Хуҷанд"], e: "Саразм назди Панҷакент — 5500 сол." },
    { d: 0, q: "Қалъаи Ҳисор дар кадом шаҳр аст?", a: "Ҳисор", o: ["Кӯлоб", "Хуҷанд", "Истаравшан"], e: "Қалъаи Ҳисор дар шаҳри Ҳисор." },
    { d: 0, q: "Регистон дар кадом шаҳр аст?", a: "Самарқанд", o: ["Бухоро", "Хива", "Тошканд"], e: "Регистон майдони бузурги Самарқанд аст." },
    { d: 0, q: "Колизей дар кадом шаҳр аст?", a: "Рим", o: ["Афина", "Ғиза", "Бағдод"], e: "Колизей дар Рим — амфитеатри бузург." },
    { d: 1, q: "Ҳуҷҷатҳои «Муғ» аз кадом қалъа ёфт шуданд?", a: "Қалъаи Муғ дар Помир", o: ["Ҳисор", "Ҳулбук", "Кӯҳандеҷ"], e: "Қалъаи Муғ — мактубҳои суғдии асри VIII." },
    { d: 1, q: "Мавзолеи Исмоили Сомонӣ дар куҷост?", a: "Бухоро", o: ["Самарқанд", "Душанбе", "Хива"], e: "Мавзолеи Исмоил дар Бухоро — меъмории Сомониён." },
    { d: 1, q: "Қасри Ҳулбук маркази кадом минтақа буд?", a: "Хутталон", o: ["Суғд", "Хоразм", "Бохтар"], e: "Ҳулбук пойтахти Хутталон буд." },
    { d: 2, q: "Пирамидаи Хуфу чанд метр баландӣ дошт?", a: "147 м", o: ["50 м", "100 м", "200 м"], e: "147 м — баландтарин бинои ҷаҳон 3800 сол." },
    { d: 2, q: "Акропол дар кадом шаҳр аст?", a: "Афина", o: ["Рим", "Миср", "Византия"], e: "Акропол дар Афина — Парфенон." },
    { d: 2, q: "Саразмро кай ЮНЕСКО эътироф кард?", a: "2010", o: ["1991", "2001", "2015"], e: "Саразм соли 2010 мероси ҷаҳонӣ шуд." }
  ];

  function feedback(txt, good){
    const f = $("mzFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("mzGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "mz-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="loc">${it.loc}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("mzDetail");
    let rows = it.rows.map(r => `<div style="margin-top:6px;"><strong>${r[0]}</strong> ${r[1]}</div>`).join("");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:56px;">${it.em}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${it.nm}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ots-muted);">📍 ${it.loc}</div>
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
    $("mzExploreCard").style.display = "none";
    $("mzQuizCard").style.display = "block";
    $("mzStatus").textContent = "📝 Тест";
    $("mzScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("mzQuizProg"), q: $("mzQuizQ"), opts: $("mzQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Осорхонаи виртуалӣ" });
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
      $("mzQuizCard").style.display = "none";
      $("mzExploreCard").style.display = "block";
      $("mzStatus").textContent = "🏛️ Осорхона";
      $("mzScore").textContent = "Хол: —";
      feedback("Ёдгории дилхоҳро пахш кунед ва саёҳати виртуалиро оғоз намоед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "osorxona",
    title: "Осорхонаи виртуалӣ",
    emoji: "🏛️",
    minGrade: 4, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
  else {
    const imap = { sarazm: "sarazm", panjikent: "panj", hisor: "hisor", pyramid: "pyram" };
    const target = imap[_q] && ITEMS.find(i => i.id === imap[_q]);
    if(target) showItem(target);
  }
})(window);
