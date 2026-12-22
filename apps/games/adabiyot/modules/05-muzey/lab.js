(function(){
  "use strict";

  const EXHIBITS = [
    { id:"ayni-m", emoji:"🏠", name:"Осорхонаи адабии Садриддин Айнӣ", place:"Душанбе", cat:"house",
      desc:"Осорхона дар хонаи қадимии Айнӣ ҷойгир аст ва асарҳо, дастнависҳо ва ашёи шахсии асосгузори адабиёти муосири тоҷикро намоиш медиҳад.",
      note:"Маълумот аз маълумотномаҳои расмии осорхона." },
    { id:"rudaki-m", emoji:"🛖", name:"Хона-музейи Рӯдакӣ", place:"Панҷрӯд, Панҷакент", cat:"house",
      desc:"Дар зодгоҳи Рӯдакӣ — деҳаи Панҷрӯд — хона-музей ва мақбараи ӯ ҷойгир аст. Ҳар сол ҷашни Рӯдакӣ дар ин ҷо мегузарад.",
      note:"Манбаъ: маълумотномаҳои расмӣ." },
    { id:"kmt", emoji:"📚", name:"Китобхонаи миллии Тоҷикистон", place:"Душанбе", cat:"library",
      desc:"Бузургтарин китобхонаи кишвар (сохт. 2012) — миллионҳо китоб, дастнависҳои нодир ва фонди мероси адабии тоҷик.",
      note:"kmt.tj — сайти расмӣ." },
    { id:"shohnoma-ms", emoji:"📜", name:"Дастнависҳои «Шоҳнома»", place:"Китобхонаи миллӣ", cat:"manuscript",
      desc:"Нусхаҳои дастнависи «Шоҳнома»-и Фирдавсӣ аз ганҷинаи бебаҳои китобӣ ҳисоб мешаванд. Кӯҳантарин нусхаҳо асрҳои XIV–XV-ро дар бар мегиранд.",
      note:"Дар китобхонаҳои ҷаҳон нусхаҳои зиёди «Шоҳнома» мавҷуданд." },
    { id:"tursunzoda-m", emoji:"🏠", name:"Хона-музейи Мирзо Турсунзода", place:"Душанбе", cat:"house",
      desc:"Хонаи шахсии шоири халқии Тоҷикистон — бо китобхонаи шахсӣ, дастнависҳо ва мукофотҳои ӯ.",
      note:"Манбаъ: маълумотномаҳои осорхона." },
    { id:"nosir-m", emoji:"⛰️", name:"Мадақ ва хона-музейи Носири Хусрав", place:"Ямг, Бадахшон", cat:"house",
      desc:"Дар кӯҳҳои Бадахшон, деҳаи Ямг, мақбара ва хонаи Носири Хусрав ҷойгир аст — ҷои зиёрати мухлисони адабиёти классикӣ.",
      note:"Манбаъ: таърихи адабиёти тоҷик." },
    { id:"sino-m", emoji:"🌌", name:"Осорхонаи Абӯалӣ ибни Сино", place:"Афшона (назди Бухоро)", cat:"house",
      desc:"Дар зодгоҳи Ибни Сино осорхонаи ӯ воқеъ аст — китобҳо, таҷҳизоти тиббӣ ва маълумот дар бораи «Шайх-ур-раис».",
      note:"Афшона дар ҳудуди имрӯзаи Ӯзбекистон ҷойгир аст." },
    { id:"jomi-m", emoji:"🏛️", name:"Мақбараи Ҷомӣ", place:"Ҳирот, Афғонистон", cat:"mausoleum",
      desc:"Мақбараи Абдураҳмони Ҷомӣ — охирин устоди адабиёти классикӣ — дар Ҳирот воқеъ аст ва ҳоло ҳам ҷои зиёрат аст.",
      note:"Манбаъ: таърихи адабиёти форсу-тоҷикӣ." },
    { id:"luqmon", emoji:"🗿", name:"Осорхонаи Луқмони Ҳаким", place:"Ҳулбук, Хатлон", cat:"mausoleum",
      desc:"Мақбараи Луқмони Ҳаким — ҳаким ва ҳикматнависи машҳур — дар Ҳулбук ҷойгир аст. Ҳикматҳои Луқмон дар масалҳову афсонаҳо ҷой гирифтаанд.",
      note:"Манбаъ: осори таърихии Хатлон." },
    { id:"guliston-old", emoji:"📕", name:"Нусхаҳои кӯҳнаи «Гулистон»", place:"Китобхонаҳои ҷаҳон", cat:"manuscript",
      desc:"«Гулистон»-и Саъдӣ (1258) ҳазорон нусхаи дастнавис дорад ва яке аз китобҳои тарҷумашудатарини таърих аст.",
      note:"«Гулистон» ба даҳҳо забон тарҷума шудааст." }
  ];

  const CATS = [
    { id:"all",        label:"Ҳама" },
    { id:"house",      label:"🏠 Хона-музейҳо" },
    { id:"library",    label:"📚 Китобхонаҳо" },
    { id:"manuscript", label:"📜 Дастнависҳо" },
    { id:"mausoleum",  label:"🗿 Мақбараҳо" }
  ];

  const QUIZ = [
    { q:"Хона-музейи Рӯдакӣ куҷо ҷойгир аст?", correct:"Панҷрӯд (Панҷакент)", wrong:["Душанбе","Хуҷанд","Кӯлоб"], expl:"Рӯдакӣ дар Панҷрӯд таваллуд шудааст." },
    { q:"Бузургтарин китобхонаи Тоҷикистон кадом аст?", correct:"Китобхонаи миллии Тоҷикистон", wrong:["Китобхонаи шаҳрӣ","Китобхонаи Айнӣ","Китобхонаи Панҷакент"], expl:"КМТ дар Душанбе соли 2012 кушода шуд." },
    { q:"Мақбараи Носири Хусрав дар кадом минтақа аст?", correct:"Ямг, Бадахшон", wrong:["Панҷакент","Истаравшан","Ҳисор"], expl:"Носири Хусрав умри охирро дар кӯҳҳои Бадахшон гузаронд." },
    { q:"«Гулистон»-и Саъдӣ кай навишта шудааст?", correct:"Соли 1258", wrong:["Соли 941","Соли 1414","Соли 1878"], expl:"«Гулистон» соли 1258 чоп шуд — аз кӯҳантарин асарҳои насрӣ." },
    { q:"Хона-музейи Мирзо Турсунзода дар куҷо аст?", correct:"Душанбе", wrong:["Панҷакент","Хуҷанд","Балх"], expl:"Хонаи шоир дар Душанбе ҷойгир аст." },
    { q:"Осорхонаи Ибни Сино дар кадом шаҳр воқеъ аст?", correct:"Афшона (назди Бухоро)", wrong:["Душанбе","Тӯс","Шероз"], expl:"Ибни Сино дар Афшона таваллуд шудааст." }
  ];

  const shell = OALabShell.init({
    title: "Музейи адабӣ", emoji: "🏛️",
    gameId: "muzey",
    minGrade: 3, maxGrade: 11
  });

  let cat = "all";

  function renderChips(){
    const box = document.getElementById("mzChips");
    box.innerHTML = "";
    CATS.forEach(c => {
      const b = document.createElement("button");
      b.className = "mz-chip" + (cat === c.id ? " active" : "");
      b.textContent = c.label;
      b.onclick = () => { OAAudio.click(); cat = c.id; renderChips(); renderGrid(); };
      box.appendChild(b);
    });
  }

  function renderGrid(){
    const box = document.getElementById("mzGrid");
    box.innerHTML = "";
    const list = EXHIBITS.filter(e => cat === "all" || e.cat === cat);
    list.forEach(e => {
      const el = document.createElement("div");
      el.className = "mz-card";
      el.innerHTML = `<div class="mz-em">${e.emoji}</div><div class="mz-nm">${e.name}</div><div class="mz-pl">📍 ${e.place}</div>`;
      el.onclick = () => { OAAudio.pop(2); showDetail(e); };
      box.appendChild(el);
    });
    document.getElementById("mzStatus").textContent = `🏛️ ${list.length} экспонат`;
  }

  function showDetail(e){
    const d = document.getElementById("mzDetail");
    d.style.display = "block";
    d.innerHTML = `
      <h3>${e.emoji} ${e.name}</h3>
      <div style="font-weight:800;color:var(--oas-muted);font-size:13px;margin:4px 0;">📍 ${e.place}</div>
      <p style="font-size:14px;line-height:1.55;margin:8px 0;">${e.desc}</p>
      <div class="mz-note">ℹ️ ${e.note} — ин намоиш бозсозии таълимӣ аст.</div>
    `;
    d.scrollIntoView({behavior:"smooth", block:"nearest"});
    document.getElementById("mzFeedback").textContent = `${e.name} — маълумотро хонед!`;
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
      const m = b.dataset.mode;
      document.getElementById("mzExploreCard").style.display = m === "explore" ? "" : "none";
      document.getElementById("mzQuizCard").style.display = m === "quiz" ? "" : "none";
      document.getElementById("inTheory") && (document.getElementById("inTheory").style.display = "none");
      if(m === "quiz") startQuiz();
    };
  });

  function startQuiz(){
    const qs = OAQuiz.shuffle(QUIZ.slice()).map(q => ({
      q:q.q, correct:q.correct, expl:q.expl, opts:OAQuiz.optsWith(q.correct,q.wrong)
    }));
    OAQuiz.create({
      questions: qs,
      prog: document.getElementById("mzQuizProg"),
      q: document.getElementById("mzQuizQ"),
      opts: document.getElementById("mzQuizOpts"),
      feedback: (ok, expl) => {
        const f = document.getElementById("mzFeedback");
        f.className = "oas-feedback " + (ok ? "good" : "bad");
        f.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || "");
      },
      onDone: r => shell.finish({ total:r.total, correct:r.correct, wrong:r.wrong, score:r.correct*10, topic:"muzey" })
    });
  }

  renderChips();
  renderGrid();
})();
