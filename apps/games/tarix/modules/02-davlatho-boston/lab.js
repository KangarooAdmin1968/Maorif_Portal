
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "hax", em: "🦅", nm: "Ҳахоманишиён", yr: "550–330 п.м.",
      rows: [
        ["👑 Асосгузор", "Куруши Кабир"],
        ["🏛️ Пойтахт", "Персепол (Экбатана)"],
        ["💡 Донистанӣ", "Бузургтарин империяи ҷаҳони қадим — Суғд, Бохтар ва Хоразмро дар бар мегирифт."]
      ] },
    { id: "greco", em: "⚔️", nm: "Юнону Бохтар", yr: "асрҳои III–II п.м.",
      rows: [
        ["👑 Асосгузор", "Диодот"],
        ["🏛️ Пойтахт", "Балх"],
        ["💡 Донистанӣ", "Пас аз Сикандари Мақдунӣ ташкил шуд — фарҳанги юнонӣ бо маҳаллӣ омехта гардид."]
      ] },
    { id: "kush", em: "🐎", nm: "Кӯшониён", yr: "I–IV м.",
      rows: [
        ["👑 Ҳокими машҳур", "Канишка"],
        ["🏛️ Пойтахт", "Пешовар"],
        ["💡 Донистанӣ", "Дар замони Канишка тиҷорат ва дини буддоӣ рушд кард — ин «аҳди тиллоии Кӯшон» аст."]
      ] },
    { id: "soson", em: "🔥", nm: "Сосониён", yr: "224–651 м.",
      rows: [
        ["👑 Асосгузор", "Ардашир"],
        ["🏛️ Пойтахт", "Мадоин (Тайсафун)"],
        ["💡 Донистанӣ", "Давлати зардуштии Эрон — ҳамсоя ва рақиби Суғдиён."]
      ] },
    { id: "tohir", em: "🕌", nm: "Тоҳириён", yr: "821–873",
      rows: [
        ["👑 Асосгузор", "Тоҳири ибни Ҳусайн"],
        ["🏛️ Пойтахт", "Нишопур"],
        ["💡 Донистанӣ", "Аввалин давлати мустақили исломӣ дар Осиёи Марказӣ."]
      ] },
    { id: "saffor", em: "⚒️", nm: "Саффориён", yr: "867–903",
      rows: [
        ["👑 Асосгузор", "Яъқуби ибни Лайс"],
        ["🏛️ Пойтахт", "Заранҷ"],
        ["💡 Донистанӣ", "Яъқуб аз оҳангар то амир расид — раҳбари қудрати маҳаллӣ."]
      ] },
    { id: "somoni", em: "👑", nm: "Сомониён", yr: "819–999",
      rows: [
        ["👑 Асосгузор", "Исмоили Сомонӣ"],
        ["🏛️ Пойтахт", "Бухоро"],
        ["💡 Донистанӣ", "Аҳди тиллоии илм ва адаб — Рӯдакӣ, Фирдавсӣ, Ибни Сино инҳоро дар ҳамон замон эҷод карданд. Забони форсӣ (тоҷикӣ) давлатӣ буд."]
      ] },
    { id: "temur", em: "🗡️", nm: "Темуриён", yr: "1370–1507",
      rows: [
        ["👑 Асосгузор", "Амир Темур"],
        ["🏛️ Пойтахт", "Самарқанд"],
        ["💡 Донистанӣ", "Самарқанд маркази илм ва меъморӣ шуд — Улуғбек расадхона сохт."]
      ] },
    { id: "buxoro", em: "🏰", nm: "Аморати Бухоро", yr: "1500–1920",
      rows: [
        ["👑 Асосгузор", "Шайбонихон"],
        ["🏛️ Пойтахт", "Бухоро"],
        ["💡 Донистанӣ", "Дар асри XVI–XIX Бухоро маркази динӣ ва тиҷоратии минтақа буд."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Сомониён кай ҳукмронӣ карданд?", a: "819–999", o: ["550–330 п.м.", "1370–1507", "1500–1920"], e: "Сомониён солҳои 819–999 ҳукмронӣ карданд." },
    { d: 0, q: "Пойтахти Сомониён кадом шаҳр буд?", a: "Бухоро", o: ["Самарқанд", "Хуҷанд", "Душанбе"], e: "Бухоро пойтахти давлати Сомониён буд." },
    { d: 0, q: "Кадом давлат аввалин империяи бузурги порсӣ буд?", a: "Ҳахоманишиён", o: ["Сомониён", "Темуриён", "Аморати Бухоро"], e: "Ҳахоманишиён бузургтарин давлати ҷаҳони қадим буд." },
    { d: 0, q: "Темуриёнро кӣ асос гузошт?", a: "Амир Темур", o: ["Исмоили Сомонӣ", "Куруш", "Канишка"], e: "Амир Темур давлати Темуриёнро асос гузошт." },
    { d: 1, q: "Ҳокими машҳури Кӯшониён кӣ буд?", a: "Канишка", o: ["Куруш", "Амир Темур", "Исмоил"], e: "Канишка ҳокими бузурги Кӯшониён буд." },
    { d: 1, q: "Аввалин давлати мустақили исломӣ дар Осиёи Марказӣ кадом буд?", a: "Тоҳириён", o: ["Сомониён", "Саффориён", "Ҳахоманишиён"], e: "Тоҳириён (821) аввалин давлати мустақили исломӣ буданд." },
    { d: 1, q: "Пойтахти Темуриён кадом шаҳр буд?", a: "Самарқанд", o: ["Бухоро", "Балх", "Нишопур"], e: "Самарқанд пойтахти Амир Темур буд." },
    { d: 2, q: "Кадом давлат «аҳди тиллоии илм ва адаб» ном гирифт?", a: "Сомониён", o: ["Ҳахоманишиён", "Темуриён", "Кӯшониён"], e: "Дар замони Сомониён Рӯдакӣ, Фирдавсӣ ва Ибни Сино эҷод карданд." },
    { d: 2, q: "Ҳахоманишиёнро кӣ асос гузошт?", a: "Куруши Кабир", o: ["Ардашир", "Тоҳир", "Шайбонихон"], e: "Куруши Кабир давлати Ҳахоманишиёнро бунёд кард." },
    { d: 2, q: "Юнону Бохтар пас аз кадом подшоҳ ташкил шуд?", a: "Сикандари Мақдунӣ", o: ["Куруши Кабир", "Амир Темур", "Канишка"], e: "Пас аз ҳуҷуми Сикандар фарҳанги юнонӣ бо маҳаллӣ омехта гардид." }
  ];

  function feedback(txt, good){
    const f = $("dsFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("dsGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "ds-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("dsDetail");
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
    $("dsExploreCard").style.display = "none";
    $("dsQuizCard").style.display = "block";
    $("dsStatus").textContent = "📝 Тест";
    $("dsScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("dsQuizProg"), q: $("dsQuizQ"), opts: $("dsQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Давлатҳои бостон" });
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
      $("dsQuizCard").style.display = "none";
      $("dsExploreCard").style.display = "block";
      $("dsStatus").textContent = "👑 Шиносоӣ";
      $("dsScore").textContent = "Хол: —";
      feedback("Корти давлатро пахш кунед ва таърихи онро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "davlatho-boston",
    title: "Давлатҳои бостон",
    emoji: "👑",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
