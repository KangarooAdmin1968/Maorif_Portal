
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "istiqlol", em: "🇹🇯", nm: "Истиқлолият", yr: "9 сентябри 1991",
      rows: [
        ["📅 Сана", "9 сентябри 1991"],
        ["💡 Донистанӣ", "Тоҷикистон соҳибистиқлол шуд — рамзи муборакати миллат. Ҳар сол 9 сентябр ҷашн гирифта мешавад."]
      ] },
    { id: "konst", em: "📜", nm: "Конститутсия", yr: "6 ноябри 1994",
      rows: [
        ["📅 Сана", "6 ноябри 1994"],
        ["💡 Донистанӣ", "Қонуни асосии ҶТ — ҳуқуқ, озодӣ ва давлатдорӣро муайян мекунад."]
      ] },
    { id: "ramz", em: "🏛️", nm: "Рамзҳои давлатӣ", yr: "1992–1994",
      rows: [
        ["🚩 Парчам", "Сурх-сабз-сафед бо тоҷ ва ҳафт ситора"],
        ["🏵️ Нишон", "Тоҷ, ситора, гулдастаи гандум"],
        ["🎵 Суруд", "«Суруди миллӣ» — шеъри Гулназар Келдӣ"],
        ["💡 Донистанӣ", "Рамзҳо нишонаи соҳибистиқлолӣ ва ифтихори миллатанд."]
      ] },
    { id: "rahmon", em: "👤", img: "../../assets/img/rahmon.jpg", nm: "Эмомалӣ Раҳмон", yr: "президент аз 1994",
      rows: [
        ["📅 Сана", "16 ноябри 1994 — аввалин интихоб"],
        ["💡 Донистанӣ", "Пешвои миллат — раҳбари давраи истиқлолият; сулҳ, ваҳдат ва рушдро таъмин кард."],
        ["📷 Сурат", "Wikimedia Commons — kremlin.ru, CC BY 4.0"]
      ] },
    { id: "norak", em: "⚡", nm: "Норак ва Роғун", yr: "1961 — ҳоло",
      rows: [
        ["🏗️ Норак", "1961 — нерӯгоҳи обии бузург"],
        ["🏗️ Роғун", "Сохтмони стратегӣ — барқи миллӣ"],
        ["💡 Донистанӣ", "Нерӯгоҳҳои обӣ барқи кишварро таъмин ва обёркуниро рушд медиҳанд."]
      ] },
    { id: "maorif", em: "📚", nm: "Рушди маориф", yr: "1991 — ҳоло",
      rows: [
        ["🏫 Донишгоҳҳо", "Донишгоҳи миллӣ, техникӣ, тиббӣ, кишоварзӣ"],
        ["📖 Мактабҳо", "Барномаи нави таълимӣ — забони тоҷикӣ"],
        ["💡 Донистанӣ", "Истиқлол имкон дод, ки маориф бо забони миллӣ рушд кунад."]
      ] },
    { id: "sulh", em: "🕊️", nm: "Сулҳ ва ваҳдат", yr: "1997",
      rows: [
        ["📅 Сана", "27 июни 1997 — Сулҳнома"],
        ["💡 Донистанӣ", "Ҷанги шаҳрвандӣ анҷом ёфт — сулҳ барои рушд шарт аст."]
      ] },
    { id: "jahon", em: "🌐", nm: "Ҳамкории ҷаҳонӣ", yr: "1992 — ҳоло",
      rows: [
        ["🏛️ Узвият", "СММ, СҲШ, ИОК, ШҲС ва дигар созмонҳо"],
        ["💡 Донистанӣ", "Тоҷикистон узви фаъоли ҷомеаи ҷаҳонӣ аст — дипломатия ва ҳамкорӣ."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Тоҷикистон кай истиқлол шуд?", a: "9 сентябри 1991", o: ["16 октябри 1929","6 ноябри 1994","27 июни 1997"], e: "9 сентябр — Иди Истиқлол." },
    { d: 0, q: "Конститутсияи ҶТ кай қабул шуд?", a: "6 ноябри 1994", o: ["9 сентябри 1991","16 ноябри 1994","27 июни 1997"], e: "6 ноябри 1994 — Конститутсияи нав." },
    { d: 0, q: "Президенти аввалини ҶТ кӣ аст?", a: "Эмомалӣ Раҳмон", o: ["Исмоили Сомонӣ","Айнӣ","Темур"], e: "Эмомалӣ Раҳмон пешвои миллат аст." },
    { d: 0, q: "Парчами Тоҷикистон чӣ ранг аст?", a: "Сурх-сафед-сабз бо тоҷ", o: ["Сурх-кабуд","Сабз-зард","Кабуд-сафед"], e: "Парчам: сурх, сафед, сабз — бо тоҷ ва ҳафт ситора." },
    { d: 1, q: "Сулҳнома кай имзо шуд?", a: "27 июни 1997", o: ["9 сентябри 1991","6 ноябри 1994","1992"], e: "27 июни 1997 дар Маскав Сулҳнома имзо шуд." },
    { d: 1, q: "Норак чист?", a: "Нерӯгоҳи обии бузург", o: ["Шаҳр","Кӯҳ","Дарё"], e: "Норак нерӯгоҳи обӣ аст — барқ медиҳад." },
    { d: 1, q: "Нишони давлатии Тоҷикистон чӣ дорад?", a: "Тоҷ, ситора ва гулдастаи гандум", o: ["Танҳо ситора","Танҳо тоҷ","Танҳо парчам"], e: "Нишон: тоҷ, ҳафт ситора, гандум." },
    { d: 2, q: "Роғун чӣ навъ сохтмон аст?", a: "Нерӯгоҳи обӣ (ГЭС)", o: ["Роҳ","Қалъа","Фурудгоҳ"], e: "Роғун — сохтмони стратегии нерӯгоҳӣ." },
    { d: 2, q: "Тоҷикистон ба кадом созмонҳо узв аст?", a: "СММ, СҲШ, ИОК, ШҲС", o: ["Танҳо СММ","Танҳо НАТО","Ҳеҷ кадом"], e: "Тоҷикистон узви созмонҳои байналмилалӣ аст." },
    { d: 2, q: "Иди Истиқлол кай ҷашн гирифта мешавад?", a: "9 сентябр", o: ["16 октябр","6 ноябр","21 март"], e: "9 сентябр — рӯзи истиқлолият." }
  ];

  function feedback(txt, good){
    const f = $("inFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("inGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "in-card";
      const icon = it.img
        ? `<img src="${it.img}" alt="${it.nm}" loading="lazy" style="width:52px;height:66px;object-fit:cover;border-radius:8px;">`
        : `<div class="em">${it.em}</div>`;
      c.innerHTML = `${icon}<div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("inDetail");
    let rows = it.rows.map(r => `<div style="margin-top:6px;"><strong>${r[0]}</strong> ${r[1]}</div>`).join("");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        ${it.img
          ? `<img src="${it.img}" alt="${it.nm}" style="width:84px;height:106px;object-fit:cover;border-radius:12px;box-shadow:0 2px 8px rgba(0,0,0,.18);">`
          : `<div style="font-size:56px;">${it.em}</div>`}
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
    $("inExploreCard").style.display = "none";
    $("inQuizCard").style.display = "block";
    $("inStatus").textContent = "📝 Тест";
    $("inScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("inQuizProg"), q: $("inQuizQ"), opts: $("inQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Тоҷикистони Истиқлол" });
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
      $("inQuizCard").style.display = "none";
      $("inExploreCard").style.display = "block";
      $("inStatus").textContent = "🇹🇯 Шиносоӣ";
      $("inScore").textContent = "Хол: —";
      feedback("Мавзӯи дилхоҳро пахш кунед ва дар бораи дастовардҳо бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "tj-istiqlol",
    title: "Тоҷикистони Истиқлол",
    emoji: "🇹🇯",
    minGrade: 8, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
