(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "tanga", em: "🪙", nm: "Танга (асъор)", prim: true,
      desc: "Сиккаи мис ё нуқра бо тасвири ҳоким ва сана — аз танга давлат ва ҳокимро муайян мекунанд." },
    { id: "katiba", em: "🪨", nm: "Катиба", prim: true,
      desc: "Навиштаи сангӣ ё деворӣ — масалан, катибаи Бехистун бо се забон." },
    { id: "hujjat", em: "📜", nm: "Ҳуҷҷати расмӣ", prim: true,
      desc: "Фармон, шартнома ё мактуби давлатӣ — ҳуҷҷати ҳамон давра." },
    { id: "safar", em: "🧳", nm: "Ёддошти сайёҳ", prim: true,
      desc: "Мисли «Сафарнома»-и Носири Хисрав — чизҳое, ки муаллиф худ дидааст." },
    { id: "bosiy", em: "🏺", nm: "Асари бостоншиносӣ", prim: true,
      desc: "Софа, санги корӣ ё харобаи шаҳр — осори моддии гузашта." },
    { id: "kitob", em: "📚", nm: "Китоби таърих", prim: false,
      desc: "Таҳқиқоти олим дар бораи гузашта — сарчашмаи дуюмдараҷа." },
    { id: "maqola", em: "📰", nm: "Мақолаи илмӣ", prim: false,
      desc: "Мақолаи таърихшинос, ки сарчашмаҳои аввалияро таҳлил мекунад." },
    { id: "darsik", em: "📖", nm: "Китоби дарсӣ", prim: false,
      desc: "Китоби мактаб — маълумоти ҷамъбастшуда барои омӯзиш." }
  ];

  const BANK = [
    { d: 0, q: "Сарчашмаи аввалия кадом аст?", a: "Мактуби шахсии ҳамон давра", o: ["Китоби дарсии имрӯза", "Мақолаи олим", "Филми муосир"], e: "Асари ҳамон давра — сарчашмаи аввалия аст." },
    { d: 0, q: "Танга чӣ маълумот медиҳад?", a: "Ҳоким, давлат ва сана", o: ["Ҳаво", "Мусиқӣ", "Ранг"], e: "Аз танга ҳоким ва давраро мешиносанд." },
    { d: 0, q: "Катиба чист?", a: "Навиштаи сангӣ", o: ["Китоби чопӣ", "Мактуб", "Радио"], e: "Катиба навиштаест, ки дар санг коцида шудааст." },
    { d: 1, q: "«Сафарнома»-и Носири Хисрав кадом сарчашма аст?", a: "Аввалия", o: ["Дуюмдараҷа", "Сеюмдараҷа", "Ҳеҷ кадом"], e: "Ёддошти шахсии ҳамон давра — сарчашмаи аввалия." },
    { d: 1, q: "Китоби таърихи олим чӣ сарчашма аст?", a: "Дуюмдараҷа", o: ["Аввалия", "Асари бостоншиносӣ", "Ҳуҷҷати расмӣ"], e: "Таҳқиқоти баъдӣ — сарчашмаи дуюмдараҷа." },
    { d: 1, q: "Муҳаққиқ чӣ мепурсад аз ҳар сарчашма?", a: "Кай, кӣ навиштааст ва чӣ мақсад дошт", o: ["Танҳо номи муаллиф", "Танҳо соли чоп", "Ҳеҷ чиз"], e: "Се савол: кай, кӣ, чаро — асоси таҳлил." },
    { d: 2, q: "Фарқи аввалия аз дуюмдараҷа чист?", a: "Аввалия — ҳамон давра, дуюмдараҷа — баъдӣ навишта шуда", o: ["Ҳеҷ фарқе нест", "Аввалия ҳамеша расмӣ", "Дуюмдараҷа қадимтар"], e: "Сарчашмаи аввалия аз ҳамон давра боқӣ мемонад." },
    { d: 2, q: "Катибаи Бехистун бо чӣ машҳур аст?", a: "Се забон — калиди хондани клинопис", o: ["Танҳо бо форсӣ", "Бо лотинӣ", "Бо ҳиерофог"], e: "Розетта барои ҳиерофог, Бехистун барои клинопис." },
    { d: 2, q: "Чаро сарчашмаи аввалия муҳимтар аст?", a: "Бевосита аз ҳамон давра маълумот медиҳад", o: ["Ҳамеша дуруст", "Зеботар аст", "Арзонтар аст"], e: "Аввалия аз ҳамон давраст — наздиктар ба ҳақиқат." },
    { d: 2, q: "Асари бостоншиносӣ чист?", a: "Осори моддии гузашта — софа, санг, хароба", o: ["Китоби чопӣ", "Мактуб", "Расм"], e: "Асари моддӣ — он, ки аз замин ёфт мешавад." }
  ];

  let sortIdx = 0, sortScore = 0, sortN = 0;
  const SORTLIST = ITEMS.slice();

  function feedback(txt, good){
    const f = $("scFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("scGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "sc-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.prim ? "Аввалия" : "Дуюмдараҷа"}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("scDetail");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:56px;">${it.em}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${it.nm}</div>
          <div style="font-size:13px;font-weight:800;color:${it.prim ? "#65a30d" : "#d97706"};">
            ${it.prim ? "🥇 Сарчашмаи аввалия" : "🥈 Сарчашмаи дуюмдараҷа"}
          </div>
        </div>
      </div>
      <div style="margin-top:8px;">💡 ${it.desc}</div>
    `;
    d.style.display = "block";
    global.OTAudio.pop(3);
  }

  function startSort(){
    state.mode = "sort";
    sortIdx = 0; sortScore = 0; sortN = 0;
    $("scExploreCard").style.display = "none";
    $("scSortCard").style.display = "block";
    $("scStatus").textContent = "🗂️ Ҷудо кун";
    feedback("Ҳар сарчашмаро бинед ва муайян кунед: аввалия ё дуюмдараҷа?", null);
    nextSort();
  }

  function nextSort(){
    if(sortIdx >= SORTLIST.length){
      const acc = Math.round(sortScore / SORTLIST.length * 100);
      shell.finish({ total: SORTLIST.length, correct: sortScore, wrong: SORTLIST.length - sortScore,
        score: sortScore * 12 + (acc >= 90 ? 25 : 0), won: sortScore >= SORTLIST.length / 2,
        topic: "Сарчашмаҳо" });
      return;
    }
    const it = SORTLIST[sortIdx];
    $("scSortProg").textContent = `Сарчашма: ${sortIdx + 1} / ${SORTLIST.length}`;
    $("scSortEm").textContent = it.em;
    $("scSortName").textContent = it.nm;
    $("scSortDesc").textContent = it.desc;
    const box = $("scSortOpts");
    box.innerHTML = "";
    [["Аввалия", true], ["Дуюмдараҷа", false]].forEach(([lbl, val]) => {
      const b = document.createElement("button");
      b.className = "ots-opt";
      b.textContent = lbl;
      b.onclick = () => {
        box.querySelectorAll(".ots-opt").forEach(x => x.disabled = true);
        const ok = val === it.prim;
        b.classList.add(ok ? "ok" : "no");
        if(!ok){
          box.querySelectorAll(".ots-opt").forEach(x => {
            if((x.textContent === "Аввалия") === it.prim) x.classList.add("ok");
          });
        }
        if(ok){ sortScore++; global.OTAudio.good(); feedback(`✅ Дуруст! «${it.nm}» — сарчашмаи ${it.prim ? "аввалия" : "дуюмдараҷа"}.`, true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! «${it.nm}» — сарчашмаи ${it.prim ? "аввалия" : "дуюмдараҷа"} аст.`, false); }
        sortIdx++;
        setTimeout(nextSort, 1700);
      };
      box.appendChild(b);
    });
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
    $("scExploreCard").style.display = "none";
    $("scSortCard").style.display = "none";
    $("scQuizCard").style.display = "block";
    $("scStatus").textContent = "📝 Тест";
    $("scScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("scQuizProg"), q: $("scQuizQ"), opts: $("scQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Сарчашмаҳо" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else if(m === "sort") startSort();
    else {
      state.mode = "explore";
      $("scQuizCard").style.display = "none";
      $("scSortCard").style.display = "none";
      $("scExploreCard").style.display = "block";
      $("scStatus").textContent = "📜 Шиносоӣ";
      $("scScore").textContent = "Хол: —";
      feedback("Сарчашмаи дилхоҳро пахш кунед ва бифаҳмед, ки аз гузашта чӣ мегӯяд!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "sarchashma",
    title: "Сарчашмаҳои таърихӣ",
    emoji: "📜",
    minGrade: 6, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "sort") startSort(); else if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "sort" || _q === "doc") setMode("sort");
  else if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
