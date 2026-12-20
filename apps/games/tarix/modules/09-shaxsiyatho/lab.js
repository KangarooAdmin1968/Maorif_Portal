
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore", grp: "all" };

  const GROUPS = [
    { id: "all", nm: "Ҳама" },
    { id: "hokim", nm: "Ҳокимон" },
    { id: "olim", nm: "Олимон" },
    { id: "shoir", nm: "Шоирон" }
  ];

  const ITEMS = [
    { id: "ismoiil", grp: "hokim", em: "👑", nm: "Исмоили Сомонӣ", yr: "849–907", 
      rows: [["🏛️ Фаъолият","Асосгузори давлати Сомониён"],["💡 Донистанӣ","Давлати мустақил сохт, Бухороро пойтахт кард — мавзолеяш дар Бухоро ҳануз ҳаст."]] },
    { id: "rudaki", grp: "shoir", em: "📜", nm: "Рӯдакӣ", yr: "~858–941",
      rows: [["🏛️ Фаъолият","Поэзияи форсӣ-тоҷикӣ"],["💡 Донистанӣ","«Падаири шоирӣ» — асосгузори адабиёти классикии тоҷик; дар дарбори Насри II эҷод кард."]] },
    { id: "firdavsi", grp: "shoir", em: "⚔️", nm: "Фирдавсӣ", yr: "~934–1020",
      rows: [["🏛️ Фаъолият","«Шоҳнома» — эпоси бузург"],["💡 Донистанӣ","35 сол «Шоҳнома» навишт — таърихи мардумро бо шеър ҳифз кард."]] },
    { id: "ibnsino", grp: "olim", em: "⚕️", nm: "Ибни Сино (Ависенна)", yr: "980–1037",
      rows: [["🏛️ Фаъолият","Тиб, фалсафа, илм"],["💡 Донистанӣ","«Қонуни тиб» 600 сол дар Аврупо дарсӣ буд — «шиҳроҳи ҳакимон»."]] },
    { id: "beruni", grp: "olim", em: "🌐", nm: "Абӯрайҳони Берунӣ", yr: "973–1048",
      rows: [["🏛️ Фаъолият","Ҷуғрофия, нуҷум, таърих"],["💡 Донистанӣ","Ҳолати заминро ҳисоб кард ва дар бораи кишварҳои гуногун навишт."]] },
    { id: "nosir", grp: "shoir", em: "🕊️", nm: "Носири Хисрав", yr: "1004–1088",
      rows: [["🏛️ Фаъолият","Шоир, мутафаккир, саёҳ"],["💡 Донистанӣ","Аз Кӯбодиёни Бадахшон — «Сафарнома» ва шеърҳои ҳикматомӯз навиштааст."]] },
    { id: "temur", grp: "hokim", em: "🗡️", nm: "Амир Темур", yr: "1336–1405",
      rows: [["🏛️ Фаъолият","Асосгузори давлати Темуриён"],["💡 Донистанӣ","Самарқандро пойтахт кард — 35 сол ҳукмронӣ кард; лакаш аҷаб дошт."]] },
    { id: "ulug", grp: "olim", em: "🔭", nm: "Мирзо Улуғбек", yr: "1394–1449",
      rows: [["🏛️ Фаъолият","Нуҷумшинос ва ҳоким"],["💡 Донистанӣ","Расадхонаи Самарқанд сохт — ҷадвали ситораҳо маъруф аст."]] },
    { id: "jomi", grp: "shoir", em: "✒️", nm: "Абдурраҳмони Ҷомӣ", yr: "1414–1492",
      rows: [["🏛️ Фаъолият","Шоир ва олим"],["💡 Донистанӣ","«Ҳафт Авранг» — ҳафт асари машҳур; адабиёти классикиро ҷамъбаст кард."]] },
    { id: "ayni", grp: "shoir", em: "📚", nm: "Садриддин Айнӣ", yr: "1878–1954",
      rows: [["🏛️ Фаъолият","Нависанда ва таърихшинос"],["💡 Донистанӣ","«Ёддоштҳо» ва «Бӯҳоро» — асосгузори адабиёти муосири тоҷик."]] }
  ];

  const BANK = [
    { d: 0, q: "Исмоили Сомонӣ кӣ буд?", a: "Асосгузори давлати Сомониён", o: ["Шоир", "Сарлашкар", "Сайёҳ"], e: "Исмоили Сомонӣ давлатро бо пойтахт Бухоро асос гузошт." },
    { d: 0, q: "Рӯдакӣ чӣ буд?", a: "Шоири бузург — «падаири шоирӣ»", o: ["Ҳоким", "Ҳаким", "Сарлашкар"], e: "Рӯдакӣ асосгузори адабиёти классикии тоҷик аст." },
    { d: 0, q: "«Шоҳнома»-ро кӣ навиштааст?", a: "Фирдавсӣ", o: ["Рӯдакӣ", "Ҷомӣ", "Айнӣ"], e: "Фирдавсӣ 35 сол «Шоҳнома» навишт." },
    { d: 0, q: "Ибни Сино дар кадом илм машҳур аст?", a: "Тиб", o: ["Меъморӣ", "Ҷанг", "Тиҷорат"], e: "«Қонуни тиб»-и Ибни Сино дар ҷаҳон машҳур аст." },
    { d: 1, q: "Улуғбек чӣ сохт?", a: "Расадхона дар Самарқанд", o: ["Девор", "Қаср", "Мадраса"], e: "Улуғбек нуҷумшинос буд — расадхона сохт." },
    { d: 1, q: "Берунӣ дар бораи чӣ навиштааст?", a: "Ҷуғрофия ва кишварҳо", o: ["Танҳо шеър", "Танҳо ҷанг", "Танҳо тиб"], e: "Берунӣ ҷуғрофияшинос ва таърихшиноси бузург буд." },
    { d: 1, q: "Айнӣ кадом асари машҳур дорад?", a: "«Ёддоштҳо»", o: ["«Шоҳнома»", "«Қонуни тиб»", "«Сафарнома»"], e: "«Ёддоштҳо»-и Айнӣ таърихи адабиётро омӯзад." },
    { d: 2, q: "Носири Хисрав аз куҷо буд?", a: "Кӯбодиёни Бадахшон", o: ["Бухоро", "Самарқанд", "Ҳирот"], e: "Носири Хисрав аз Бадахшон — «Сафарнома» навишт." },
    { d: 2, q: "Темур пойтахташро куҷо гузошт?", a: "Самарқанд", o: ["Бухоро", "Ҳирот", "Бағдод"], e: "Амир Темур Самарқандро пойтахт кард." },
    { d: 2, q: "Ҷомӣ кадом асари калон навиштааст?", a: "«Ҳафт Авранг»", o: ["«Шоҳнома»", "«Ёддоштҳо»", "«Қонун»"], e: "«Ҳафт Авранг» ҳафт асари Ҷомӣ аст." }
  ];

  function feedback(txt, good){
    const f = $("spFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderChips(){
    const box = $("spChips");
    box.innerHTML = "";
    for(const g of GROUPS){
      const b = document.createElement("button");
      b.className = "lb-mode-btn" + (state.grp === g.id ? " active" : "");
      b.textContent = g.nm;
      b.onclick = () => { state.grp = g.id; renderChips(); renderGrid(); global.OTAudio.click(); };
      box.appendChild(b);
    }
  }

  function renderGrid(){
    const g = $("spGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      if(state.grp !== "all" && it.grp !== state.grp) continue;
      const c = document.createElement("div");
      c.className = "sp-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div><div class="rl">${GROUPS.find(x=>x.id===it.grp).nm}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("spDetail");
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
    $("spExploreCard").style.display = "none";
    $("spQuizCard").style.display = "block";
    $("spStatus").textContent = "📝 Тест";
    $("spScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("spQuizProg"), q: $("spQuizQ"), opts: $("spQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Шахсиятҳои таърихӣ" });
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
      $("spQuizCard").style.display = "none";
      $("spExploreCard").style.display = "block";
      $("spStatus").textContent = "👤 Шиносоӣ";
      $("spScore").textContent = "Хол: —";
      feedback("Шахсияти дилхоҳро пахш кунед ва дар бораи ӯ бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "shaxsiyatho",
    title: "Шахсиятҳои таърихӣ",
    emoji: "👤",
    minGrade: 4, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderChips();
  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
