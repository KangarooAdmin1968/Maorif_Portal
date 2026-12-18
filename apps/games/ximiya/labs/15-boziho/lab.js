(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const sh = a => { const x = a.slice(); for(let i = x.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [x[i], x[j]] = [x[j], x[i]]; } return x; };
  const pick = a => a[Math.floor(Math.random() * a.length)];

  const ELS = ["H","He","Li","Be","B","C","N","O","F","Ne","Na","Mg","Al","Si","P","S","Cl","Ar","K","Ca","Fe","Ni","Cu","Zn","Ag","Sn","I","Au","Hg","Pb"];

  const FORMS = [
    { f: "H₂O", n: "Об" }, { f: "CO₂", n: "Гази карбонӣ" }, { f: "O₂", n: "Оксиген" },
    { f: "H₂", n: "Водород" }, { f: "NaCl", n: "Намаки ошӣ" }, { f: "HCl", n: "Кислотаи хлорӣ" },
    { f: "H₂SO₄", n: "Кислотаи сулфат" }, { f: "NH₃", n: "Аммиак" }, { f: "CH₄", n: "Метан" },
    { f: "NaOH", n: "Ишқори каустикӣ" }, { f: "CaCO₃", n: "Санги аҳак" }, { f: "Fe₂O₃", n: "Занги оҳан" },
    { f: "C₂H₅OH", n: "Этанол" }, { f: "HNO₃", n: "Кислотаи нитрат" }, { f: "KOH", n: "Ишқори калий" },
    { f: "CuSO₄", n: "Купороси кабуд" }
  ];

  const EQS = [
    { q: "__Fe + 3Cl₂ → 2FeCl₃", a: 2, opts: [2, 3, 4, 1] },
    { q: "2H₂ + __O₂ → 2H₂O", a: 1, opts: [1, 2, 3, 4] },
    { q: "__Al + 3O₂ → 2Al₂O₃", a: 4, opts: [4, 2, 3, 6] },
    { q: "N₂ + __H₂ → 2NH₃", a: 3, opts: [3, 2, 4, 1] },
    { q: "2K + __H₂O → 2KOH + H₂", a: 2, opts: [2, 1, 3, 4] },
    { q: "CH₄ + __O₂ → CO₂ + 2H₂O", a: 2, opts: [2, 1, 3, 4] },
    { q: "__Zn + 2HCl → ZnCl₂ + H₂", a: 1, opts: [1, 2, 3, 4] },
    { q: "4P + __O₂ → 2P₂O₅", a: 5, opts: [5, 4, 3, 2] },
    { q: "2KClO₃ → 2KCl + __O₂", a: 3, opts: [3, 2, 4, 1] },
    { q: "Fe₂O₃ + __CO → 2Fe + 3CO₂", a: 3, opts: [3, 2, 4, 1] }
  ];

  const TOOLS = [
    { i: "🧪", n: "Пробирка" }, { i: "⚗️", n: "Колбаи дистиллятсионӣ" }, { i: "🍶", n: "Колба" },
    { i: "🌡️", n: "Термометр" }, { i: "🔥", n: "Сӯзонанда (спиртовка)" }, { i: "⚖️", n: "Тарозу" },
    { i: "🧫", n: "Зарфи Петрӣ" }, { i: "💧", n: "Пипетка" }, { i: "🔬", n: "Микроскоп" },
    { i: "🧲", n: "Магнит" }, { i: "🥼", n: "Халати лабораторӣ" }, { i: "🧴", n: "Шишаи реактив" }
  ];
  const TOOL_WRONG = ["Пробирка", "Колба", "Термометр", "Тарозу", "Пипетка", "Микроскоп", "Халати лабораторӣ", "Зарфи Петрӣ", "Магнит", "Бюретка", "Воронка", "Штатив"];

  let shell = null;
  let game = null, round = 0, score = 0, lives = 3, locked = false;

  function genQ(){
    if(game === "elem"){
      const el = pick(ELS);
      const e = window.OXElements.bySym[el];
      const dir = Math.random() < 0.5;
      const wrong = sh(ELS.filter(s => s !== el)).slice(0, 3).map(s => window.OXElements.bySym[s]);
      if(dir) return { q: `Кадом элемент ин рамз аст? <span class="sym">${el}</span>`, a: e.n, opts: sh([e, ...wrong]).map(x => x.n) };
      return { q: `Рамзи «${e.n}» кадом аст?`, a: e.s, opts: sh([e, ...wrong]).map(x => x.s) };
    }
    if(game === "form"){
      const s = pick(FORMS);
      const wrong = sh(FORMS.filter(x => x !== s)).slice(0, 3);
      if(Math.random() < 0.5)
        return { q: `«<span class="sym">${s.f}</span>» — ин чист?`, a: s.n, opts: sh([s, ...wrong]).map(x => x.n) };
      return { q: `Формулаи «${s.n}»?`, a: s.f, opts: sh([s, ...wrong]).map(x => x.f) };
    }
    if(game === "eq"){
      const e = pick(EQS);
      return { q: `Коэффитсиенти нодида: <span class="sym" style="font-size:19px;">${e.q}</span>`, a: String(e.a), opts: sh(e.opts.map(String)) };
    }
    // tool
    const t = pick(TOOLS);
    const wrong = sh(TOOL_WRONG.filter(n => n !== t.n)).slice(0, 3);
    return { q: `Ин асбоб чӣ ном дорад? <span class="sym">${t.i}</span>`, a: t.n, opts: sh([t.n, ...wrong]) };
  }

  function hud(){
    $("bzScore").textContent = `Хол: ${score}`;
    $("bzRound").textContent = `Раунд: ${round}/10`;
    $("bzLives").textContent = "❤️".repeat(lives) + "🖤".repeat(3 - lives);
  }

  function ask(){
    if(round >= 10 || lives <= 0){ finish(); return; }
    locked = false;
    const q = genQ();
    $("bzQ").innerHTML = q.q;
    const box = $("bzOpts");
    box.innerHTML = "";
    q.opts.forEach(o => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = o;
      b.onclick = () => {
        if(locked) return;
        locked = true;
        const ok = o === q.a;
        b.classList.add(ok ? "good" : "bad");
        [...box.children].forEach(x => { if(x.textContent === q.a) x.classList.add("good"); });
        if(ok){ score += 10; window.OXAudio.good && window.OXAudio.good(); }
        else { lives--; window.OXAudio.bad && window.OXAudio.bad(); }
        hud();
        round++;
        setTimeout(ask, ok ? 600 : 1100);
      };
      box.appendChild(b);
    });
    hud();
  }

  function finish(){
    $("bzQ").innerHTML = `🏁 Анҷом!<br><span class="sym">${score} хол</span>`;
    $("bzOpts").innerHTML = "";
    const names = { elem: "Элементро ёб", form: "Формула ё ном", eq: "Муодила", tool: "Асбобро шинос" };
    shell.finish({ topic: "Санҷиши химия — " + names[game], total: round, correct: score / 10, wrong: round - score / 10, score, won: score >= 50 });
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "boziho",
      title: "Санҷишҳои химия",
      emoji: "🎮",
      minGrade: 5, maxGrade: 11,
      onStart: () => {},
      onPause: () => {}
    });

    document.querySelectorAll(".bz-game").forEach(b => {
      b.onclick = () => {
        game = b.dataset.g; round = 0; score = 0; lives = 3;
        $("bzMenu").classList.add("pt-hidden");
        $("bzPlay").classList.remove("pt-hidden");
        window.OXAudio.click();
        ask();
      };
    });
    $("bzBack").onclick = () => {
      $("bzMenu").classList.remove("pt-hidden");
      $("bzPlay").classList.add("pt-hidden");
      window.OXAudio.click();
    };
  });
})();
