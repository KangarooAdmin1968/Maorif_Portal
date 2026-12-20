
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  const ITEMS = [
    { id: "egypt", em: "🏜️", nm: "Мисри қадим", yr: "~3100–30 п.м.",
      rows: [
        ["📍 Макон", "Водии Нил, Африқои шимолӣ"],
        ["🏛️ Ёдгориҳо", "Пирамидаи Ғиза, Сфинкс, Абу-Симбел"],
        ["💡 Донистанӣ", "Мисриён навиштаҷоти ҳиерофогӣ, календар ва тиби пешрафта доштанд."]
      ] },
    { id: "meso", em: "🌊", nm: "Байнаннаҳрайн", yr: "~3500–539 п.м.",
      rows: [
        ["📍 Макон", "Байни Даҷла ва Фурот (Ироқ)"],
        ["📜 Ёдгорӣ", "Ҳуҷҷатҳои гилин, қонунҳои Ҳаммурабӣ"],
        ["💡 Донистанӣ", "Аввалин навиштаҷот (клинопис), қалъаи Бобил ва боғҳои овеза аз ин ҷост."]
      ] },
    { id: "india", em: "🕉️", nm: "Ҳиндустони қадим", yr: "~2600 п.м. —",
      rows: [
        ["📍 Макон", "Водии Инҗ ва Ганг"],
        ["🕌 Ёдгорӣ", "Мохенҷо-Даро, Точ-Маҳал (баъдтар)"],
        ["💡 Донистанӣ", "Ҳиндуён рақамҳо, шахмат ва адвияро ба ҷаҳон доданд."]
      ] },
    { id: "china", em: "🐉", nm: "Чини қадим", yr: "~1600 п.м. —",
      rows: [
        ["📍 Макон", "Водии Ҳуанҳэ ва Янсӣ"],
        ["🏯 Ёдгорӣ", "Девори бузурги Чин, лашкари сагфишӣ"],
        ["💡 Донистанӣ", "Коғаз, абрешим, компас ва баруд — ихтирооти Чинанд."]
      ] },
    { id: "greece", em: "🏛️", nm: "Юнони қадим", yr: "~800–146 п.м.",
      rows: [
        ["📍 Макон", "Нимҷазираи Балкан ва ҷазираҳо"],
        ["🏛️ Ёдгорӣ", "Акропол, Парфенон, Олимпия"],
        ["💡 Донистанӣ", "Демократияи Афина, фалсафа (Суқрот, Афлотун, Аррасту) ва Бозиҳои олимпӣ аз ин ҷост."]
      ] },
    { id: "rome", em: "🦅", nm: "Рими қадим", yr: "753 п.м. — 476 м.",
      rows: [
        ["📍 Макон", "Итолиё ва атрофи Баҳри Миёназамин"],
        ["🏛️ Ёдгорӣ", "Колизей, Пантеон, Форум"],
        ["💡 Донистанӣ", "Қонунҳои Рим асоси ҳуҷҷатҳои муосиранд; роҳҳо ва аквадуктҳо сохтанд."]
      ] },
    { id: "maya", em: "🌽", nm: "Майя ва Атцекҳо", yr: "~2000 п.м. — 1521",
      rows: [
        ["📍 Макон", "Амрикои Марказӣ ва Мексика"],
        ["🗿 Ёдгорӣ", "Чичен-Итса, Теночтитлан"],
        ["💡 Донистанӣ", "Майяҳо календари дақиқ ва навиштаҷот доштанд."]
      ] }
  ];

  const BANK = [
    { d: 0, q: "Пирамидаҳои Ғиза дар кадом кишвар ҳастанд?", a: "Миср", o: ["Рум", "Ҳиндустон", "Чин"], e: "Пирамидаҳои Ғиза дар Миср — намунаи меъмории қадим." },
    { d: 0, q: "Олимпия ва Акропол ба кадом тамаддун тааллуқ доранд?", a: "Юнон", o: ["Рим", "Миср", "Чин"], e: "Юнон ватан дар демократия ва олимпияҳо буд." },
    { d: 0, q: "Колизей дар кадом шаҳр ҷойгир аст?", a: "Рим", o: ["Афина", "Бобил", "Мемфис"], e: "Колизей дар Рим — амфитеатри бузург." },
    { d: 0, q: "Девори бузург дар кадом кишвар аст?", a: "Чин", o: ["Ҳиндустон", "Миср", "Юнон"], e: "Девори бузурги Чин — дарозтарин сохтмони ҷаҳон." },
    { d: 1, q: "Қонунҳои Ҳаммурабӣ дар кадом тамаддун навишта шудаанд?", a: "Байнаннаҳрайн", o: ["Миср", "Рим", "Чин"], e: "Ҳаммурабӣ подшоҳи Бобил буд — қонунҳояш дар лавҳаҳои сангӣ." },
    { d: 1, q: "Коғаз ва компас аз кадом тамаддун омадаанд?", a: "Чин", o: ["Рим", "Миср", "Майя"], e: "Коғаз, абрешим, компас ва баруд ихтирооти Чинанд." },
    { d: 1, q: "Демократия дар кадом шаҳри Юнон пайдо шуд?", a: "Афина", o: ["Спарта", "Рим", "Бобил"], e: "Афина маркази демократия ва фалсафа буд." },
    { d: 2, q: "Майяҳо дар куҷо зиндагӣ мекарданд?", a: "Амрикои Марказӣ", o: ["Африқо", "Аврупо", "Австралия"], e: "Майяҳо дар Мексика ва Гватемала зиндагӣ мекарданд." },
    { d: 2, q: "Тамаддуни Мохенҷо-Даро дар кадом водӣ буд?", a: "Водии Инҗ", o: ["Водии Нил", "Водии Даҷла", "Водии Ҳуанҳэ"], e: "Мохенҷо-Даро маркази тамаддуни Ҳиндустон буд." },
    { d: 2, q: "Қадимтарин навиштаҷоти ҷаҳон кадом буд?", a: "Клинописи шумерӣ", o: ["Ҳиерофог", "Алифбои юнонӣ", "Хатти чинӣ"], e: "Шумериён клинописро ихтироъ карданд." }
  ];

  function feedback(txt, good){
    const f = $("tmFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("tmGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "tm-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it);
      g.appendChild(c);
    }
  }

  function showItem(it){
    const d = $("tmDetail");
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
    $("tmExploreCard").style.display = "none";
    $("tmQuizCard").style.display = "block";
    $("tmStatus").textContent = "📝 Тест";
    $("tmScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("tmQuizProg"), q: $("tmQuizQ"), opts: $("tmQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Тамаддунҳои қадим" });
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
      $("tmQuizCard").style.display = "none";
      $("tmExploreCard").style.display = "block";
      $("tmStatus").textContent = "🌍 Шиносоӣ";
      $("tmScore").textContent = "Хол: —";
      feedback("Тамаддуни дилхоҳро пахш кунед ва таърихи онро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "tamaddunho",
    title: "Тамаддунҳои қадим",
    emoji: "🌍",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
