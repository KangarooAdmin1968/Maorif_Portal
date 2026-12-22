(function(){
  "use strict";

  const MONTHS = ["Январ","Феврал","Март","Апрел","Май","Июн","Июл","Август","Сентябр","Октябр","Ноябр","Декабр"];

  // {m: моҳ (0-11), d: рӯз, y: сол/матн, t: сарлавҳа, desc}
  const EVENTS = [
    { m:1, d:9,  y:"1441", t:"Таваллуди Алишер Навоӣ", d2:"Шоири бузурги Ҳирот — муаллифи «Хамса»." },
    { m:1, d:8,  y:"1828", t:"Таваллуди Жюл Верн", d2:"Падари илмӣ-фантастикӣ — «20 000 льё дар зери об»." },
    { m:2, d:21, y:"—", t:"Наврӯз", d2:"Ҷашни бостонии баҳор — бо адабиёт ва сурудҳои халқӣ алоқаманд." },
    { m:3, d:23, y:"—", t:"Рӯзи байналмилалии китоб", d2:"ЮНЕСКО — рӯзи китоб ва ҳуқуқи муаллиф. Ҳам рӯзи таваллуди анъанавии Шекспир аст." },
    { m:3, d:23, y:"1564", t:"Таваллуди Уилям Шекспир", d2:"Драматурги бузургтарини ҷаҳон (санаи анъанавӣ)." },
    { m:3, d:27, y:"1878", t:"Таваллуди Садриддин Айнӣ", d2:"Асосгузори адабиёти муосири тоҷик — муаллифи «Ёддоштҳо»." },
    { m:4, d:2,  y:"1911", t:"Таваллуди Мирзо Турсунзода", d2:"Шоири халқии Тоҷикистон — «Ҳасани аробакаш»." },
    { m:4, d:7,  y:"1861", t:"Таваллуди Рабиндранат Тагор", d2:"Шоири Ҳиндустон — ҷоизадори Нобел (1913)." },
    { m:4, d:20, y:"2000", t:"Вафоти Лоиқ Шералӣ", d2:"Шоири халқии Тоҷикистон — «Одаму хок»." },
    { m:5, d:6,  y:"1799", t:"Таваллуди Александр Пушкин", d2:"Асосгузори адабиёти муосири рус." },
    { m:6, d:7,  y:"1954", t:"Вафоти Садриддин Айнӣ", d2:"Айнӣ 76-сола дар Душанбе вафот кард." },
    { m:7, d:1,  y:"1932", t:"Таваллуди Мӯъмин Қаноат", d2:"Шоири халқӣ ва муаллифи достони «Сомонӣ»." },
    { m:8, d:9,  y:"1828", t:"Таваллуди Лев Толстой", d2:"Муаллифи «Ҷанг ва сулҳ» ва «Анна Каренина»." },
    { m:8, d:24, y:"1977", t:"Вафоти Мирзо Турсунзода", d2:"Шоири халқии Тоҷикистон 66-сола вафот кард." },
    { m:9, d:5,  y:"—", t:"Рӯзи байналмилалии омӯзгор", d2:"Эҳтиром ба омӯзгорон — паҳравони дониш ва адаб." },
    { m:9, d:16, y:"1887", t:"Таваллуди Абулқосим Лоҳутӣ", d2:"Шоири инқилобӣ ва асосгузори адабиёти шӯравии тоҷик." },
    { m:10, d:7, y:"1414", t:"Таваллуди Абдураҳмони Ҷомӣ", d2:"«Хотим-уш-шуаро» — охирин устоди адабиёти классикӣ." },
    { m:11, d:11, y:"1821", t:"Таваллуди Фёдор Достоевский", d2:"Муаллифи «Ҷиноят ва ҷазо»." }
  ];

  const QUIZ = [
    { q:"Рӯзи байналмилалии китоб кай аст?", correct:"23 апрел", wrong:["1 май","21 март","5 октябр"], expl:"23 апрел — рӯзи ЮНЕСКО барои китоб ва ҳуқуқи муаллиф." },
    { q:"Садриддин Айнӣ кай таваллуд шудааст?", correct:"27 апрел 1878", wrong:["2 май 1911","9 феврал 1441","6 июн 1799"], expl:"Айнӣ соли 1878 дар деҳаи Соктар зода шуд." },
    { q:"Мирзо Турсунзода кай вафот кардааст?", correct:"24 сентябр 1977", wrong:["7 июл 1954","20 май 2000","23 апрел 1616"], expl:"Шоири халқӣ соли 1977 вафот кард." },
    { q:"Кӣ соли 1913 ҷоизаи Нобел гирифт?", correct:"Рабиндранат Тагор", wrong:["Толстой","Ҳюго","Пушкин"], expl:"Тагор барои «Гитанҷалӣ» Нобел гирифт." },
    { q:"Лоиқ Шералӣ кай вафот кардааст?", correct:"Майи 2000", wrong:["Сентябри 1977","Июли 1954","Декабри 2020"], expl:"Лоиқ 20 майи 2000 вафот кард." },
    { q:"Алишер Навоӣ дар кадом аср зиндагӣ мекард?", correct:"Асри XV", wrong:["Асри X","Асри XIX","Асри VII"], expl:"Навоӣ 1441–1501 зиндагӣ кард." }
  ];

  const shell = OALabShell.init({
    title: "Тақвими адабӣ", emoji: "📅",
    gameId: "taqvim",
    minGrade: 4, maxGrade: 11
  });

  let month = "all";

  function renderMonths(){
    const box = document.getElementById("tcMonths");
    box.innerHTML = "";
    const all = document.createElement("button");
    all.className = "tc-m" + (month === "all" ? " active" : "");
    all.textContent = "Ҳама";
    all.onclick = () => { month = "all"; renderMonths(); renderList(); };
    box.appendChild(all);
    MONTHS.forEach((mn, i) => {
      const b = document.createElement("button");
      b.className = "tc-m" + (month === i ? " active" : "");
      b.textContent = mn;
      b.onclick = () => { OAAudio.click(); month = i; renderMonths(); renderList(); };
      box.appendChild(b);
    });
  }

  function renderList(){
    const box = document.getElementById("tcList");
    box.innerHTML = "";
    const list = EVENTS.filter(e => month === "all" || e.m === month)
      .sort((a,b) => a.m - b.m || a.d - b.d);
    if(!list.length){
      box.innerHTML = `<div style="padding:16px;text-align:center;color:var(--oas-muted);">Дар ин моҳ чорабинӣ нест</div>`;
      return;
    }
    list.forEach(e => {
      const el = document.createElement("div");
      el.className = "tc-ev";
      el.innerHTML = `
        <div class="tc-date"><span class="d">${e.d}</span>${MONTHS[e.m].slice(0,3)}</div>
        <div class="tc-body">
          <div class="tc-t">${e.t}</div>
          <div class="tc-yr">${e.y}</div>
          <div class="tc-d">${e.d2}</div>
        </div>`;
      box.appendChild(el);
    });
    document.getElementById("tcStatus").textContent = `📅 ${list.length} чорабинӣ`;
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
      const m = b.dataset.mode;
      document.getElementById("tcCalCard").style.display = m === "cal" ? "" : "none";
      document.getElementById("tcQuizCard").style.display = m === "quiz" ? "" : "none";
      if(m === "quiz") startQuiz();
    };
  });

  function startQuiz(){
    const qs = OAQuiz.shuffle(QUIZ.slice()).map(q => ({
      q:q.q, correct:q.correct, expl:q.expl, opts:OAQuiz.optsWith(q.correct,q.wrong)
    }));
    OAQuiz.create({
      questions: qs,
      prog: document.getElementById("tcQuizProg"),
      q: document.getElementById("tcQuizQ"),
      opts: document.getElementById("tcQuizOpts"),
      feedback: (ok, expl) => {
        const f = document.getElementById("tcFeedback");
        f.className = "oas-feedback " + (ok ? "good" : "bad");
        f.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || "");
      },
      onDone: r => shell.finish({ total:r.total, correct:r.correct, wrong:r.wrong, score:r.correct*10, topic:"taqvim" })
    });
  }

  renderMonths();
  renderList();
})();
