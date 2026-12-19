(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell;
  let state = null;

  // ---------- Маълумоти бозиҳо ----------
  const ANIMALS = [
    { e: "🦁", n: "Шер" }, { e: "🐘", n: "Фил" }, { e: "🐸", n: "Қурбоқа" },
    { e: "🦅", n: "Уқоб" }, { e: "🐬", n: "Делфин" }, { e: "🦋", n: "Шапалак" },
    { e: "🐢", n: "Санганпӯшт" }, { e: "🦒", n: "Жирафа" }, { e: "🐍", n: "Мор" },
    { e: "🦉", n: "Бӯҳт" }, { e: "🐺", n: "Гург" }, { e: "🦊", n: "Рӯбоҳ" },
    { e: "🐝", n: "Занбӯри асал" }, { e: "🦈", n: "Шарк" }, { e: "🐧", n: "Пингвин" },
    { e: "🦎", n: "Калтакалос" }, { e: "🐎", n: "Асп" }, { e: "🦌", n: "Оҳу" }
  ];
  const HABITATS = [
    { e: "🐪", n: "Шутур", h: "Биёбон" }, { e: "🐧", n: "Пингвин", h: "Қутб" },
    { e: "🐠", n: "Моҳии рангин", h: "Баҳр" }, { e: "🐻", n: "Хирс", h: "Ҷангал" },
    { e: "🦁", n: "Шер", h: "Саванна" }, { e: "🐸", n: "Қурбоқа", h: "Кӯл" },
    { e: "🦅", n: "Уқоб", h: "Кӯҳ" }, { e: "🐒", n: "Маймун", h: "Ҷангал" },
    { e: "🐬", n: "Делфин", h: "Баҳр" }, { e: "🦂", n: "Каждум", h: "Биёбон" },
    { e: "🐺", n: "Гург", h: "Ҷангал" }, { e: "🦆", n: "Ӯрдак", h: "Кӯл" }
  ];
  const HABITAT_OPTS = ["Биёбон", "Қутб", "Баҳр", "Ҷангал", "Саванна", "Кӯл", "Кӯҳ"];
  const PLANTS = [
    { e: "🌹", n: "Садбarg" }, { e: "🌻", n: "Афтобпарварда" }, { e: "🌵", n: "Кактус" },
    { e: "🌲", n: "Санавбар" }, { e: "🍎", n: "Себ" }, { e: "🍇", n: "Ангур" },
    { e: "🌷", n: "Лола" }, { e: "🍉", n: "Тарбӯз" }, { e: "🌳", n: "Дарахти мевадор" },
    { e: "🥕", n: "Сабзӣ" }, { e: "🌾", n: "Гандум" }, { e: "🍋", n: "Лимӯ" },
    { e: "🍑", n: "Шафтолу" }, { e: "🌿", n: "Навъи сабзавот" }, { e: "🍓", n: "Тӯтфарангӣ" }
  ];

  const GAMES = {
    animal: {
      title: "Ҳайвонро ёб",
      pool: ANIMALS,
      q: a => `${a.e} — ин кадом ҳайвон аст?`,
      opts: a => {
        const others = ANIMALS.filter(x => x.n !== a.n).sort(() => Math.random() - .5).slice(0, 3).map(x => x.n);
        return global.OBQuiz.optsWith(a.n, others);
      },
      correct: a => a.n,
      expl: a => `${a.e} — ${a.n}. Ҳайвонот гурӯҳҳои гуногун доранд!`
    },
    habitat: {
      title: "Куҷо зиндагӣ?",
      pool: HABITATS,
      q: a => `${a.e} ${a.n} дар куҷо зиндагӣ мекунад?`,
      opts: a => {
        const others = HABITAT_OPTS.filter(x => x !== a.h).sort(() => Math.random() - .5).slice(0, 3);
        return global.OBQuiz.optsWith(a.h, others);
      },
      correct: a => a.h,
      expl: a => `${a.n} дар ${a.h} зиндагӣ мекунад.`
    },
    plant: {
      title: "Растаниро шинос",
      pool: PLANTS,
      q: a => `${a.e} — ин кадом растанӣ аст?`,
      opts: a => {
        const others = PLANTS.filter(x => x.n !== a.n).sort(() => Math.random() - .5).slice(0, 3).map(x => x.n);
        return global.OBQuiz.optsWith(a.n, others);
      },
      correct: a => a.n,
      expl: a => `${a.e} — ${a.n}.`
    }
  };

  const ROUNDS = 8;

  function feedback(txt, good){
    const f = $("bzFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function nextRound(){
    if(state.round >= ROUNDS){ endGame(); return; }
    state.round++;
    const game = GAMES[state.game];
    const a = state.pool[state.round - 1];
    state.cur = a;
    $("bzQ").textContent = game.q(a);
    $("bzEmoji").textContent = a.e;
    $("bzRound").textContent = `Давр: ${state.round}/${ROUNDS}`;
    const box = $("bzOpts");
    box.innerHTML = "";
    game.opts(a).forEach(o => {
      const b = document.createElement("button");
      b.className = "obs-opt";
      b.textContent = o;
      b.onclick = () => {
        const ok = o === game.correct(a);
        b.classList.add(ok ? "correct" : "wrong");
        if(ok){ state.score++; global.OBAudio.good(); }
        else {
          global.OBAudio.bad();
          box.querySelectorAll(".obs-opt").forEach(x => {
            if(x.textContent === game.correct(a)) x.classList.add("correct");
          });
        }
        $("bzScore").textContent = `Ҳол: ${state.score}/${state.round}`;
        feedback((ok ? "✅ " : "❌ ") + game.expl(a), ok);
        setTimeout(nextRound, 1400);
      };
      box.appendChild(b);
    });
  }

  function endGame(){
    $("bzPlayCard").style.display = "none";
    $("bzEndCard").style.display = "";
    const pct = Math.round(state.score / ROUNDS * 100);
    $("bzEndEmoji").textContent = pct >= 75 ? "🏆" : pct >= 50 ? "🎖️" : "💪";
    $("bzEndTxt").textContent = `Натиҷа: ${state.score}/${ROUNDS} (${pct}%)`;
    $("bzStatus").textContent = "🎮 Бозӣ анҷом ёфт";
    shell.finish({
      topic: GAMES[state.game].title,
      total: ROUNDS, correct: state.score, wrong: ROUNDS - state.score,
      score: state.score * 30,
      won: state.score >= ROUNDS / 2,
      tip: pct >= 75 ? "Офарин — бозии олӣ!" : "Боз бозӣ кунед — омӯзиш бо бозӣ осонтар аст!"
    });
  }

  function startGame(g){
    state.game = g;
    state.score = 0;
    state.round = 0;
    state.pool = GAMES[g].pool.slice().sort(() => Math.random() - .5).slice(0, ROUNDS);
    $("bzEndCard").style.display = "none";
    $("bzPlayCard").style.display = "";
    $("bzStatus").textContent = `🎮 ${GAMES[g].title}`;
    $("bzScore").textContent = "Ҳол: 0/0";
    nextRound();
  }

  function reset(diff){
    state = { diff, game: "animal", score: 0, round: 0, pool: [] };
    document.querySelectorAll("#bzGames .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.g === "animal"));
    $("bzTheory").open = true;
    startGame("animal");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("#bzGames .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); startGame(b.dataset.g); };
    });
    $("bzAgainBtn").onclick = () => { global.OBAudio.click(); startGame(state.game); };

    shell = global.OBLabShell.init({
      gameId: "boziho",
      title: "Бозиҳои биологӣ",
      emoji: "🎮",
      minGrade: 1, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
