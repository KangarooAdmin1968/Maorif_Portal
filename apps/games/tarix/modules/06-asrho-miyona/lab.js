
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "viz", em: "⛪", nm: "Византия", yr: "330–1453",
      rows: [
        ["📍 Макон", "Қисми шарқии империяи Рим — Константинопол"],
        ["💡 Донистанӣ", "Византия 1000 сол мероси Римро нигоҳ дошт; соли 1453 ба дасти усмонӣ афтод."]
      ] },
    { id: "xilofat", em: "🌙", nm: "Хилофатҳои исломӣ", yr: "632–1258",
      rows: [
        ["📍 Макон", "Арабистон, Эрон, Осиёи Марказӣ, Испания"],
        ["💡 Донистанӣ", "Хилофатҳои Умавӣ ва Аббосӣ илм, тиб ва тарҷумаро рушд доданд — «аҳди тиллоии ислом»."]
      ] },
    { id: "mughul", em: "🐎", nm: "Муғулҳо", yr: "1206–1368",
      rows: [
        ["👑 Асосгузор", "Чингизхон"],
        ["💡 Донистанӣ", "Бузургтарин империяи хушкӣ дар таърих — аз Осиё то Аврупо. Осиёи Марказӣ ҳам ғасб шуд."]
      ] },
    { id: "temur", em: "🗡️", nm: "Темур ва Темуриён", yr: "1370–1507",
      rows: [
        ["📍 Макон", "Мовароуннаҳр, Эрон, Ҳиндустон"],
        ["💡 Донистанӣ", "Амир Темур Самарқандро пойтахт кард; Улуғбек расадхона ва илми нуҷумро рушд дод."]
      ] },
    { id: "ehyo", em: "🎨", nm: "Эҳё (Ренессанс)", yr: "XIV–XVII",
      rows: [
        ["📍 Макон", "Итолиё ва сипас тамоми Аврупо"],
        ["💡 Донистанӣ", "Бозгашти илм ва санъат — Леонардо да Винчи, Микеланҷело; китобчапӣ маълумотро демократӣ кард."]
      ] },
    { id: "kashf", em: "🧭", nm: "Кашфиётҳои ҷуғрофӣ", yr: "XV–XVII",
      rows: [
        ["📍 Макон", "Аврупо → Амрико, Осиё, Африқо"],
        ["💡 Донистанӣ", "Колумб Амрико (1492), Магелан гирди замин гашт — ҷаҳон «хурд» шуд."]
      ] },
    { id: "inqilob", em: "⚙️", nm: "Инқилоби саноатӣ", yr: "XVIII–XIX",
      rows: [
        ["📍 Макон", "Англия → Аврупо ва Амрико"],
        ["💡 Донистанӣ", "Мошини буғ, корхонаҳо ва роҳи оҳан зиндагӣ ва иқтисодро тағйир доданд."]
      ] },
    { id: "xx", em: "🌐", nm: "Асри XX", yr: "1900–2000",
      rows: [
        ["📍 Макон", "Тамоми ҷаҳон"],
        ["💡 Донистанӣ", "Ду ҷанги ҷаҳон, СММ, ҷанги сард ва рушди илм — суръати таърих бисёр зиёд шуд."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Константинопол пойтахти кадом империя буд?", a: "Византия", o: ["Рим", "Усмонӣ", "Муғул"], e: "Византия империяи шарқии Рим буд." },
    { d: 0, q: "Эҳё кай ва аз куҷо оғоз шуд?", a: "Асри XIV дар Итолиё", o: ["Асри XX дар Амрико", "Асри V дар Чин", "Асри X дар Эрон"], e: "Эҳё аз Итолиё оғоз шуд — бозгашти илм ва санъат." },
    { d: 0, q: "Чингизхон кӣ буд?", a: "Асосгузори империяи Муғул", o: ["Шоҳи Эрон", "Подшоҳи Русия", "Амири Бухоро"], e: "Чингизхон империяи бузурги муғулро сохт." },
    { d: 0, q: "Мошини буғ кадом инқилобро ба вуҷуд овард?", a: "Саноатӣ", o: ["Сиёсӣ", "Илмӣ", "Кишоварзӣ"], e: "Мошини буғ инқилоби саноатии асри XVIII–XIX-ро суръат дод." },
    { d: 1, q: "Хилофати Аббосӣ маркази илми куҷо буд?", a: "Бағдод", o: ["Мадина", "Бухоро", "Константинопол"], e: "Бағдод маркази «аҳди тиллоии ислом» буд." },
    { d: 1, q: "Улуғбек чӣ сохт?", a: "Расадхона дар Самарқанд", o: ["Девори Чин", "Пирамида", "Колизей"], e: "Улуғбек расадхона сохт — илми нуҷумро рушд дод." },
    { d: 1, q: "Кашфи Амрико кай рӯй дод?", a: "1492 — Колумб", o: ["1453", "1219", "1776"], e: "Колумб соли 1492 ба Амрико расид." },
    { d: 2, q: "Византия кай нопадид шуд?", a: "1453", o: ["1206", "1492", "1917"], e: "Соли 1453 Константинополро усмониён гирифтанд." },
    { d: 2, q: "Инқилоби саноатӣ аз кадом кишвар оғоз шуд?", a: "Англия", o: ["Фаронса", "Чин", "Русия"], e: "Англия мошинҳои буғ ва корхонаҳоро нахуст истифода бурд." },
    { d: 2, q: "Темуриён дар куҷо ҳукмронӣ мекарданд?", a: "Мовароуннаҳр ва Осиёи Марказӣ", o: ["Африқо", "Амрико", "Аврупо"], e: "Темуриён маркази Самарқанд доштанд." }
  ];

  function feedback(txt, good){
    const f = $("amFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("amGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "am-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("amDetail");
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
    $("amExploreCard").style.display = "none";
    $("amQuizCard").style.display = "block";
    $("amStatus").textContent = "📝 Тест";
    $("amScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("amQuizProg"), q: $("amQuizQ"), opts: $("amQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Асрҳои миёна ва давраи нав" });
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
      $("amQuizCard").style.display = "none";
      $("amExploreCard").style.display = "block";
      $("amStatus").textContent = "⚔️ Шиносоӣ";
      $("amScore").textContent = "Хол: —";
      feedback("Воқеа ё давраеро пахш кунед ва таърихи онро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "asrho-miyona",
    title: "Асрҳои миёна ва давраи нав",
    emoji: "⚔️",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
