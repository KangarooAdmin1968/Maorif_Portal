(function(){
  "use strict";

  const AUTHORS = [
    // ─── Адабиёти қадим ───
    { id:"homer", name:"Ҳомер", years:"~асри VIII п.м.", era:"ancient", emoji:"🏺",
      role:"Шоири бостони Юнон — муаллифи «Илиада» ва «Одиссея»",
      bio:"Ҳомер шоири аъҷамии Юнони қадим дониста мешавад. Ду достони ӯ — «Илиада» (дар бораи ҷанги Троя) ва «Одиссея» (сафари Улис) — асоси адабиёти Аврупоро ташкил медиҳанд.",
      works:["Илиада","Одиссея"],
      src:"Википедияи тоҷикӣ; таърихи адабиёти ҷаҳон" },
    { id:"esop", name:"Эзоп", years:"~асри VI п.м.", era:"ancient", emoji:"🦊",
      role:"Муаллифи масалҳои машҳури ҷаҳон",
      bio:"Эзоп бандаи юнонӣ буд, ки масалҳои хурд бо ҳайвонот эҷод кард. Масалҳои ӯ — «Рӯбоҳ ва ангур», «Кумак ва каргида» ва ғайра — то имрӯз барои омӯзиши ахлоқ истифода мешаванд.",
      works:["Масалҳои Эзоп"],
      src:"Википедияи тоҷикӣ" },

    // ─── Адабиёти Шарқ ───
    { id:"tagor", name:"Рабиндранат Тагор", years:"1861–1941", era:"east", emoji:"🌸",
      role:"Шоир ва нависандаи Ҳиндустон — ҷоизадори Нобел (1913)",
      bio:"Тагор дар Калкутта зода шуд. «Гитанҷалӣ» — маҷмӯаи шеърҳои ӯ — ҷоизаи Нобели адабиётро барои ӯ овард. Ӯ шоир, нависанда, мусиқидон ва файласуф буд.",
      works:["Гитанҷалӣ","Гору","Хона ва ҷаҳон"],
      quote:"Ба ҳар кӯдак дунё мереҳад — вақте ки ӯ механдад.",
      src:"Википедияи тоҷикӣ" },
    { id:"alisher", name:"Алишер Навоӣ", years:"1441–1501", era:"east", emoji:"📜",
      role:"Шоири бузурги ӯзбеку тоҷик — муаллифи «Хамса»",
      bio:"Навоӣ дар Ҳирот зода шуд ва дар адабиёти шарқӣ ситораи асосӣ аст. «Хамса» — панҷ маснавии ӯ — қаҳрамонии ва ишқро мепарварад. Ӯ ҳамчун вазири давлати Темуриён низ хизмат кард.",
      works:["Хамса","Маҳбуб ул-қулуб","Муҳокамат ул-луғатайн"],
      src:"Википедияи тоҷикӣ" },

    // ─── Адабиёти Аврупо ───
    { id:"shakespeare", name:"Уилям Шекспир", years:"1564–1616", era:"europe", emoji:"🎭",
      role:"Драматурги бузургтарини ҷаҳон — «Ромео ва Ҷулетта»",
      bio:"Шекспир дар Стратфорд-апон-Эйвон (Англия) зода шуд. 37 пьеса ва 154 сонет навиштааст. «Ҳамлет», «Отелло», «Макбет» ва «Ромео ва Ҷулетта» дар тамоми театрҳои ҷаҳон мегузаранд.",
      works:["Ҳамлет","Отелло","Ромео ва Ҷулетта","Макбет","Сонетҳо"],
      quote:"Ҳаст ё нест — ин аст савол.",
      src:"Википедияи тоҷикӣ; «Пъесаҳои Шекспир»" },
    { id:"cervantes", name:"Мигел де Сервантес", years:"1547–1616", era:"europe", emoji:"🐴",
      role:"Муаллифи «Дон Кихот» — аввалин романи муосири ҷаҳон",
      bio:"Сервантес испанӣ нависандае буд, ки «Дон Кихот» — ҳаҷвияи аҷоиби аскари пирро — навишт. Ин асар аввалин романи ҳақиқии адабиёти Аврупо дониста мешавад.",
      works:["Дон Кихот","Ҳикояҳои таълимӣ"],
      src:"Википедияи тоҷикӣ" },
    { id:"swift", name:"Ҷонатан Свифт", years:"1667–1745", era:"europe", emoji:"🗺️",
      role:"Ҳаҷвнависи ирландӣ — муаллифи «Сафари Гулливер»",
      bio:"Свифт «Сафари Гулливер»-ро навишт — сафари ба кишвари лилипутҳо ва девҳо. Ин асар ҳам барои кӯдакон ҷолиб аст ва ҳам ҳаҷви ҷамъияти асри XVIII дорад.",
      works:["Сафари Гулливер"],
      src:"Википедияи тоҷикӣ" },
    { id:"dickens", name:"Чарлз Диккенс", years:"1812–1870", era:"europe", emoji:"🏙️",
      role:"Романнависи англисӣ — «Оливер Твист» ва «Дэвид Копперфилд»",
      bio:"Диккенс ҳаёти кӯдакони фақир ва мардони оддии Англияи асри XIX-ро тасвир кард. «Оливер Твист», «Дэвид Копперфилд» ва «Ҳикояти ду шаҳр» асарҳои машҳураш ҳастанд.",
      works:["Оливер Твист","Дэвид Копперфилд","Ҳикояти ду шаҳр"],
      src:"Википедияи тоҷикӣ" },
    { id:"hugo", name:"Виктор Ҳюго", years:"1802–1885", era:"europe", emoji:"⛪",
      role:"Романнависи фаронсавӣ — «Гӯдаки Нотр-Дам» ва «Баднасратҳо»",
      bio:"Ҳюго раҳбари равияи романтизм дар Фаронса буд. «Баднасратҳо» (Les Misérables) — романи бузурге дар бораи адолат ва раҳмдилӣ — асари асосиаш аст.",
      works:["Баднасратҳо","Гӯдаки Нотр-Дам","93-ум"],
      src:"Википедияи тоҷикӣ" },
    { id:"verne", name:"Жюл Верн", years:"1828–1905", era:"europe", emoji:"🚀",
      role:"Падари илмӣ-фантастикӣ — «80 рӯз дар атрофи олам»",
      bio:"Верн романҳои илмӣ-фантастӣ навишт, ки имрӯзҳо ҳақиқат шудаанд: сафар ба зери об, сафар ба Моҳ, гардиши ҷаҳон. «Капитан Немо»-и ӯ қаҳрамони ҷаҳон шуд.",
      works:["20 000 льё дар зери об","80 рӯз дар атрофи олам","Кӯдакҳои капитан Грант"],
      src:"Википедияи тоҷикӣ" },
    { id:"twain", name:"Марк Твен", years:"1835–1910", era:"europe", emoji:"🚢",
      role:"Ҳаҷвнависи амрикоӣ — «Саёҳати Том Сойер» ва «Ҳекльберри Финн»",
      bio:"Твен (номи аслиаш Сэмюэл Клеменс) ҳаёти кӯдакони амрикоӣ дар соҳили Миссисипиро тасвир кард. «Том Сойер» — китоби маъруфтарини кӯдакон дар ҷаҳон.",
      works:["Саёҳати Том Сойер","Ҳекльберри Финн","Шоҳ ва гадо"],
      src:"Википедияи тоҷикӣ" },
    { id:"london", name:"Ҷек Лондон", years:"1876–1916", era:"europe", emoji:"🐺",
      role:"Нависандаи амрикоӣ — «Мартин Иден» ва «Овози биёбон»",
      bio:"Лондон ҳаёти душвори гарибон ва сарнавишти инсонро тасвир кард. «Овози биёбон» (The Call of the Wild) — ҳикояи саг дар Аляска — маъруф аст.",
      works:["Овози биёбон","Мартин Иден","Сафед аз дандон"],
      src:"Википедияи тоҷикӣ" },
    { id:"exupery", name:"Антуан де Сент-Экзюпери", years:"1900–1944", era:"europe", emoji:"✈️",
      role:"Ҳавопаймо ва нависандаи фаронсавӣ — «Шоҳзодаи хурд»",
      bio:"Экзюпери ҳавопаймо буд ва дар ҷанги дуюми ҷаҳонӣ гум шуд. «Шоҳзодаи хурд» — афсонаи фалсафии ӯ — дар 300+ забон тарҷума шудааст.",
      works:["Шоҳзодаи хурд","Замини одамон","Ҳавопаймои шаб"],
      quote:"Шахс танҳо бо дил фаҳмо мешавад — чизҳои муҳимро чашм на мебинад.",
      src:"Википедияи тоҷикӣ" },

    // ─── Адабиёти Русия ───
    { id:"pushkin", name:"Александр Пушкин", years:"1799–1837", era:"russia", emoji:"🖋️",
      role:"Асосгузори адабиёти муосири рус — «Евгений Онегин»",
      bio:"Пушкиро «офтоби шеъри рус» меноманд. Ӯ шеър, роман, достон ва афсонаҳо эҷод кард. «Евгений Онегин» ва «Борис Годунов» асарҳои асосиаш ҳастанд.",
      works:["Евгений Онегин","Борис Годунов","Афсонаҳо"],
      quote:"Замон мегузарад, аммо сухан мемонад.",
      src:"Википедияи тоҷикӣ" },
    { id:"tolstoy", name:"Лев Толстой", years:"1828–1910", era:"russia", emoji:"📚",
      role:"Романнависи бузург — «Ҷанг ва сулҳ» ва «Анна Каренина»",
      bio:"Толстой графи русӣ буд, ки романҳои бузурге дар бораи ҷанг, оила ва ахлоқ навишт. «Ҷанг ва сулҳ» — яке аз бузургтарин романҳои таърих дониста мешавад.",
      works:["Ҷанг ва сулҳ","Анна Каренина","Эҳё"],
      src:"Википедияи тоҷикӣ" },
    { id:"dostoevsky", name:"Фёдор Достоевский", years:"1821–1881", era:"russia", emoji:"🔍",
      role:"Романнависи таҳлилгар — «Ҷиноят ва ҷазо»",
      bio:"Достоевский равоншиносии қаҳрамононро амиқ таҳлил мекард. «Ҷиноят ва ҷазо», «Бародарон Карамазов» ва «Маҷнун» асарҳои асосиаш ҳастанд.",
      works:["Ҷиноят ва ҷазо","Бародарон Карамазов","Идиот"],
      src:"Википедияи тоҷикӣ" }
  ];

  const ERAS = [
    { id:"all",     label:"Ҳама" },
    { id:"ancient", label:"🏺 Адабиёти қадим" },
    { id:"east",    label:"🌸 Адабиёти Шарқ" },
    { id:"europe",  label:"🎭 Адабиёти Аврупо" },
    { id:"russia",  label:"🇷🇺 Адабиёти Русия" }
  ];

  const QUIZ = [
    { q:"«Илиада» ва «Одиссея»-ро кӣ навиштааст?", correct:"Ҳомер", wrong:["Эзоп","Шекспир","Сервантес"], expl:"Ҳомер шоири Юнони қадим аст." },
    { q:"«Ромео ва Ҷулетта»-ро кӣ навиштааст?", correct:"Уилям Шекспир", wrong:["Чарлз Диккенс","Виктор Ҳюго","Жюл Верн"], expl:"Шекспир драматурги бузургтарини ҷаҳон аст." },
    { q:"«Дон Кихот»-ро кӣ эҷод кардааст?", correct:"Мигел де Сервантес", wrong:["Ҷонатан Свифт","Марк Твен","Ҷек Лондон"], expl:"«Дон Кихот» аввалин романи муосири ҷаҳон дониста мешавад." },
    { q:"«Шоҳзодаи хурд»-ро кӣ навиштааст?", correct:"Антуан де Сент-Экзюпери", wrong:["Жюл Верн","Виктор Ҳюго","Тагор"], expl:"Экзюпери ҳавопаймо ва нависандаи фаронсавӣ буд." },
    { q:"Кӣ «Ҷанг ва сулҳ»-ро навиштааст?", correct:"Лев Толстой", wrong:["Достоевский","Пушкин","Диккенс"], expl:"«Ҷанг ва сулҳ» романи бузурги таърихӣ аст." },
    { q:"«Ҷиноят ва ҷазо»-ро кӣ эҷод кардааст?", correct:"Фёдор Достоевский", wrong:["Толстой","Пушкин","Гогол"], expl:"Достоевский равоншиносии қаҳрамонро амиқ таҳлил мекард." },
    { q:"«Сафари Гулливер»-ро кӣ навиштааст?", correct:"Ҷонатан Свифт", wrong:["Диккенс","Верн","Твен"], expl:"Свифт ҳаҷвнависи ирландӣ буд." },
    { q:"Кӣ ҷоизаи Нобели адабиётро дар соли 1913 гирифт?", correct:"Рабиндранат Тагор", wrong:["Ҳюго","Толстой","Пушкин"], expl:"Тагор шоири Ҳиндустон буд ва «Гитанҷалӣ»-ро навишт." },
    { q:"«80 рӯз дар атрофи олам»-ро кӣ навиштааст?", correct:"Жюл Верн", wrong:["Свифт","Ҳюго","Тагор"], expl:"Верн падари илмӣ-фантастикӣ ҳисоб мешавад." },
    { q:"«Овози биёбон»-ро кӣ эҷод кардааст?", correct:"Ҷек Лондон", wrong:["Марк Твен","Сент-Экзюпери","Диккенс"], expl:"Лондон ҳикояи саг дар Аляскаро навишт." }
  ];

  // ──────────────────────────────────────────────
  const shell = OALabShell.init({
    title: "Адибони ҷаҳон", emoji: "🌍",
    gameId: "adibon-jahon",
    minGrade: 5, maxGrade: 11
  });

  let era = "all";
  let searchQ = "";

  function renderChips(){
    const box = document.getElementById("adChips");
    box.innerHTML = "";
    ERAS.forEach(e => {
      const b = document.createElement("button");
      b.className = "ad-chip" + (era === e.id ? " active" : "");
      b.textContent = e.label;
      b.onclick = () => { OAAudio.click(); era = e.id; renderChips(); renderGrid(); };
      box.appendChild(b);
    });
  }

  function filtered(){
    return AUTHORS.filter(a => {
      if(era !== "all" && a.era !== era) return false;
      if(searchQ){
        const q = searchQ.toLowerCase();
        return a.name.toLowerCase().includes(q) || a.role.toLowerCase().includes(q) || (a.works||[]).join(" ").toLowerCase().includes(q);
      }
      return true;
    });
  }

  function renderGrid(){
    const box = document.getElementById("inGrid");
    box.innerHTML = "";
    const list = filtered();
    if(list.length === 0){
      box.innerHTML = `<div style="padding:20px;text-align:center;color:var(--oas-muted);">Ҳеҷ адиб ёфт нашуд</div>`;
      return;
    }
    list.forEach(a => {
      const el = document.createElement("div");
      el.className = "in-card";
      el.innerHTML = `<div class="em">${a.emoji}</div><div class="nm">${a.name}</div><div class="yr">${a.years}</div>`;
      el.onclick = () => { OAAudio.pop(2); showDetail(a); };
      box.appendChild(el);
    });
  }

  function showDetail(a){
    const d = document.getElementById("inDetail");
    const eraLabel = ERAS.find(e => e.id === a.era)?.label || a.era;
    d.style.display = "block";
    d.innerHTML = `
      <h3>${a.emoji} ${a.name}</h3>
      <div class="yr" style="font-weight:800;color:var(--oas-muted);">${a.years} • ${eraLabel}</div>
      <div class="bio">${a.bio}</div>
      <div class="works"><strong>Асарҳои машҳур:</strong> ${a.works.join(" • ")}</div>
      ${a.quote ? `<div class="quote">«${a.quote}»</div>` : ""}
      <div class="src">Манбаъ: ${a.src}</div>
    `;
    d.scrollIntoView({behavior:"smooth", block:"nearest"});
    document.getElementById("inFeedback").textContent = `${a.name} — тарҷумаи ҳолашро хонед!`;
  }

  document.getElementById("adSearch").addEventListener("input", e => {
    searchQ = e.target.value; renderGrid();
  });

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
      const m = b.dataset.mode;
      document.getElementById("inExploreCard").style.display = m === "explore" ? "" : "none";
      document.getElementById("inQuizCard").style.display = m === "quiz" ? "" : "none";
      document.getElementById("inTheory").style.display = m === "explore" ? "" : "none";
      if(m === "quiz") startQuiz();
    };
  });

  function startQuiz(){
    const qs = OAQuiz.shuffle(QUIZ.slice()).map(q => ({
      q: q.q, correct: q.correct, expl: q.expl,
      opts: OAQuiz.optsWith(q.correct, q.wrong)
    }));
    OAQuiz.create({
      questions: qs,
      prog: document.getElementById("inQuizProg"),
      q: document.getElementById("inQuizQ"),
      opts: document.getElementById("inQuizOpts"),
      feedback: (ok, expl) => {
        const f = document.getElementById("inFeedback");
        f.className = "oas-feedback " + (ok ? "good" : "bad");
        f.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || "");
      },
      onDone: r => shell.finish({ total:r.total, correct:r.correct, wrong:r.wrong, score:r.correct*10, topic:"adibon-jahon" })
    });
  }

  renderChips();
  renderGrid();
})();
