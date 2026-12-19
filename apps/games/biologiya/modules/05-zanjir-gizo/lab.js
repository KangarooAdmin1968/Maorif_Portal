(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell;
  let state = null;

  const ECOS = [
    {
      id: "log", name: "🌾 Лоғ", 
      chain: [
        { e: "🌿", n: "Алаф",      r: "Истеҳсолкунанда" },
        { e: "🐛", n: "Кирм",      r: "Истеъмолкунандаи 1" },
        { e: "🐦", n: "Булбул",    r: "Истеъмолкунандаи 2" },
        { e: "🦅", n: "Уқоб",      r: "Истеъмолкунандаи 3" }
      ]
    },
    {
      id: "kul", name: "💧 Кӯл",
      chain: [
        { e: "🌱", n: "Растании обӣ", r: "Истеҳсолкунанда" },
        { e: "🦐", n: "Обонок",      r: "Истеъмолкунандаи 1" },
        { e: "🐟", n: "Моҳӣ",        r: "Истеъмолкунандаи 2" },
        { e: "🦅", n: "Моҳихӯр",     r: "Истеъмолкунандаи 3" }
      ]
    },
    {
      id: "jangi", name: "🌲 Ҷангал",
      chain: [
        { e: "🌳", n: "Дарахт",     r: "Истеҳсолкунанда" },
        { e: "🐛", n: "Кирм",       r: "Истеъмолкунандаи 1" },
        { e: "🐦", n: "Парранда",   r: "Истеъмолкунандаи 2" },
        { e: "🦉", n: "Уғлӣ",       r: "Истеъмолкунандаи 3" }
      ]
    },
    {
      id: "kuh", name: "⛰️ Кӯҳ",
      chain: [
        { e: "🌿", n: "Алафи кӯҳӣ", r: "Истеҳсолкунанда" },
        { e: "🐰", n: "Харгӯш",    r: "Истеъмолкунандаи 1" },
        { e: "🦊", n: "Рӯбоҳ",     r: "Истеъмолкунандаи 2" },
        { e: "🐆", n: "Бебр",      r: "Истеъмолкунандаи 3" }
      ]
    }
  ];

  function feedback(txt, good){
    const f = $("zgFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderEcos(){
    const box = $("zgEcos");
    box.innerHTML = "";
    ECOS.forEach((eco, i) => {
      const done = state.done.includes(i);
      const b = document.createElement("button");
      b.className = "lb-mode-btn" + (state.eco === i ? " active" : "");
      b.textContent = eco.name + (done ? " ✓" : "");
      b.onclick = () => { global.OBAudio.click(); pickEco(i); };
      box.appendChild(b);
    });
    $("zgChains").textContent = `Занҷирҳо: ${state.done.length} / ${ECOS.length}`;
    $("zgMistakes").textContent = `Хатоҳо: ${state.mistakes}`;
  }

  function pickEco(i){
    state.eco = i;
    state.picked = [];
    renderEcos();
    renderPool();
    renderChain();
    feedback(`Экосистемаи «${ECOS[i].name}»: аввал растаниро пахш кунед!`);
  }

  function renderPool(){
    const eco = ECOS[state.eco];
    const box = $("zgPool");
    box.innerHTML = "";
    state.shuffled.forEach((item, idx) => {
      const used = state.picked.includes(item.n);
      const b = document.createElement("button");
      b.className = "zg-item" + (used ? " used" : "");
      b.innerHTML = `<div class="em">${item.e}</div><div class="nm">${item.n}</div>`;
      b.onclick = () => clickItem(item, b);
      box.appendChild(b);
    });
  }

  function renderChain(){
    const box = $("zgChain");
    if(!state.picked.length){
      box.innerHTML = `<span style="color:var(--obs-muted);font-size:13px;">Ҳанӯз холӣ аст…</span>`;
      return;
    }
    const eco = ECOS[state.eco];
    box.innerHTML = "";
    state.picked.forEach((nm, i) => {
      const item = eco.chain.find(x => x.n === nm);
      const node = document.createElement("div");
      node.className = "zg-node";
      node.innerHTML = `<div class="em">${item.e}</div><div class="nm">${item.n}</div><div class="rl">${item.r}</div>`;
      box.appendChild(node);
      if(i < state.picked.length - 1){
        const ar = document.createElement("div");
        ar.className = "zg-arrow";
        ar.textContent = "→";
        box.appendChild(ar);
      }
    });
  }

  function clickItem(item, el){
    const eco = ECOS[state.eco];
    const expected = eco.chain[state.picked.length];
    if(item.n === expected.n){
      state.picked.push(item.n);
      global.OBAudio.pop(state.picked.length);
      renderPool();
      renderChain();
      if(state.picked.length === eco.chain.length){
        state.done.push(state.eco);
        feedback(`🎉 Занҷири «${eco.name}» дуруст сохта шуд! ${eco.name === "🌾 Лоғ" ? "Алаф кирмро, кирм булбулро… уқоб ҳамаҳоро мегирад." : "Олочӣ!"}`, true);
        renderEcos();
        if(state.done.length === ECOS.length){
          $("zgStatus").textContent = "🏆 Ҳамаи занҷирҳо сохта шуданд!";
          feedback("🏆 Баробар! Ҳамаи 4 занҷир сохта шуданд. Акнун саволҳоро ҳал кунед!", true);
        }
      } else {
        const next = eco.chain[state.picked.length];
        feedback(`✅ ${item.n} дуруст! Акнун кӣ «${item.n}»-ро мехӯрад?`, true);
      }
    } else {
      state.mistakes++;
      el.classList.add("wrong");
      setTimeout(() => el.classList.remove("wrong"), 450);
      global.OBAudio.wrong();
      const why = hintFor(item, expected);
      feedback(`❌ ${item.n} дар ин ҷой нест. ${why}`, false);
      $("zgMistakes").textContent = `Хатоҳо: ${state.mistakes}`;
    }
  }

  function hintFor(item, expected){
    if(expected.r === "Истеҳсолкунанда") return `Аввал бояд «${expected.n}» (растанӣ) бошад — он ғизоро аз нур месозад.`;
    return `Ҳоло бояд организме, ки қаблиро мехӯрад — «${expected.n}».`;
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Занҷири ғизо аз кадом организм оғоз мешавад?",
        opts: global.OBQuiz.optsWith("Растанӣ (истеҳсолкунанда)", ["Ҳайвони шикорӣ", "Бактерия", "Инсон"]),
        correct: "Растанӣ (истеҳсолкунанда)",
        expl: "Растаниҳо ғизоро аз нури офтоб месозанд — асоси ҳар занҷир."
      },
      {
        q: "Кирм дар занҷири «Алаф → кирм → булбул → уқоб» чӣ нақш дорад?",
        opts: global.OBQuiz.optsWith("Истеъмолкунандаи 1-дараҷа", ["Истеҳсолкунанда", "Таҳлилгар", "Шикорӣ"]),
        correct: "Истеъмолкунандаи 1-дараҷа",
        expl: "Кирм растанӣ мехӯрад — истеъмолкунандаи аввал."
      },
      {
        q: "Таҳлилгарон кист?",
        opts: global.OBQuiz.optsWith("Бактерия ва занбӯруғҳо", ["Шер ва гург", "Растаниҳо", "Моҳӣ"]),
        correct: "Бактерия ва занбӯруғҳо",
        expl: "Онҳо моддаҳои мурдаро таҳлил мекунанд ва хокро сер мекунанд."
      },
      {
        q: "Агар дар занҷири «растанӣ → кирм → парранда» паррандаҳо нест шаванд, чӣ мешавад?",
        opts: global.OBQuiz.optsWith("Кирмҳо зиёд мешаванд", ["Растаниҳо беҳтар мерӯянд", "Ҳеҷ тағйир намешавад"]),
        correct: "Кирмҳо зиёд мешаванд",
        expl: "Бе шикорӣ шумораи кирмҳо меафзояд ва растаниҳоро мехӯранд."
      },
      {
        q: "Чаро занҷири ғизо дар экосистема муҳим аст?",
        opts: global.OBQuiz.optsWith("Тавозуни организмҳоро нигоҳ медорад", ["Танҳо барои зебоӣ аст", "Об мегирад"]),
        correct: "Тавозуни организмҳоро нигоҳ медорад",
        expl: "Ҳар ҳалқаи занҷир шумораи дигаронро танзим мекунад."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Энергия дар занҷири ғизо чӣ гуна мегузарад?",
        opts: global.OBQuiz.optsWith("Аз растанӣ ба ҳайвонот — камшаванда", ["Аз ҳайвон ба растанӣ", "Ҳамеша баробар"]),
        correct: "Аз растанӣ ба ҳайвонот — камшаванда",
        expl: "Дар ҳар ҳалқа танҳо ~10% энергия мегузарад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Рӯбоҳ дар занҷири кӯҳӣ чӣ гуна истеъмолкунанда аст?",
        opts: global.OBQuiz.optsWith("Истеъмолкунандаи 2-дараҷа (харгӯшхӯр)", ["Истеҳсолкунанда", "Истеъмолкунандаи 1-дараҷа", "Таҳлилгар"]),
        correct: "Истеъмолкунандаи 2-дараҷа (харгӯшхӯр)",
        expl: "Рӯбоҳ харгӯшро мехӯрад — истеъмолкунандаи гӯштхӯр."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("zgQuizCard").style.display = "";
    $("zgQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("zgQuizProg"),
      q: $("zgQuizQ"),
      opts: $("zgQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const total = r.total;
        const score = r.correct * 25 + state.done.length * 15 + Math.max(0, 25 - state.mistakes * 3);
        shell.finish({
          topic: "Занҷири ғизо",
          total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(total / 2) && state.done.length >= 2,
          tip: r.wrong > 0 ? "Нақши истеҳсолкунанда ва истеъмолкунанда дар ҳар занҷирро ёд гиред!" : "Офарин! Шумо экологи воқеӣ ҳастед!"
        });
      }
    });
  }

  function reset(diff){
    state = {
      diff,
      eco: 0,
      picked: [],
      done: [],
      mistakes: 0,
      shuffled: global.OBQuiz.shuffle(ECOS[0].chain.slice())
    };
    $("zgStatus").textContent = "🔗 Омода аст";
    $("zgQuizCard").style.display = "none";
    $("zgTheory").open = diff === "easy";
    renderEcos();
    renderPool();
    renderChain();
    feedback("Экосистемаро интихоб кунед ва занҷирро оғоз намоед!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("zgQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "zanjir-gizo",
      title: "Занҷири ғизо",
      emoji: "🔗",
      minGrade: 2, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
