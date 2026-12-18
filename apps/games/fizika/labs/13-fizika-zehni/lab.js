(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, state;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(a){ return a[rnd(0, a.length - 1)]; }
  function shuffle(a){ for(let i = a.length - 1; i > 0; i--){ const j = rnd(0, i); const t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function opts(c, w){ return shuffle([{ t: c, ok: true }].concat(w.map(x => ({ t: x, ok: false })))); }

  // ---------- Генераторҳои савол (ҳар кадом {topic,q,opts,ans}) ----------
  const GENS = [
    // Механика
    () => {
      const v = rnd(2, 10), t = rnd(2, 8);
      return { topic: "🚗 Механика", q: `Мошин бо суръати ${v} м/с дар ${t} сония чанд метр мегузарад?`,
        o: opts(v * t + " м", [(v + t) + " м", Math.round(v / t) + " м", (v * t * 2) + " м"]), expl: `s = v·t = ${v}·${t}` };
    },
    () => {
      const m = rnd(2, 9), a = rnd(1, 6);
      return { topic: "🏋️ Динамика", q: `Ҷисми ${m} кг бо шитоби ${a} м/с² ҳаракат мекунад. Қувваи таъсиркунанда?`,
        o: opts(m * a + " Н", [(m + a) + " Н", Math.round(m / a * 10) / 10 + " Н", (m * a + 10) + " Н"]), expl: "F = m·a" };
    },
    () => {
      const km = pick([36, 54, 72, 90]);
      return { topic: "🚗 Механика", q: `${km} км/соат ба м/с табдил диҳед.`,
        o: opts(fmt(km / 3.6) + " м/с", [fmt(km * 3.6, 0) + " м/с", fmt(km / 60) + " м/с", km + " м/с"]),
        expl: `${km} / 3,6 = ${fmt(km / 3.6)}` };
    },
    // Энергия
    () => {
      const m = rnd(1, 6), h = rnd(2, 15);
      return { topic: "⚡ Энергия", q: `Ҷисми ${m} кг дар баландии ${h} м. Энергияи потенсиалӣ? (g ≈ 10)`,
        o: opts(m * h * 10 + " Ҷ", [m * h + " Ҷ", (m + h) * 10 + " Ҷ", m * h * 100 + " Ҷ"]), expl: "Eп = m·g·h" };
    },
    () => {
      return { topic: "⚡ Энергия", q: "Ҳангоми афтидан энергияи потенсиалӣ ба чӣ табдил мешавад?",
        o: opts("Ба энергияи кинетикӣ", ["Ба гармӣ", "Ба барқ", "Нападид мешавад"]), expl: "Eп → Eк" };
    },
    // Фишор
    () => {
      const rho = pick([400, 700, 900, 1200]);
      return { topic: "🌊 Фишор", q: `Ҷисми бо зичии ${rho} кг/м³ дар об (ρ = 1000 кг/м³):`,
        o: opts(rho < 1000 ? "Шино мекунад" : "Ғарқ мешавад",
          [rho < 1000 ? "Ғарқ мешавад" : "Шино мекунад", "Овезон мемонад", "Ҳал мешавад"]), expl: "ρ < ρоб → шино" };
    },
    () => {
      const h = pick([1, 2, 5, 10]);
      return { topic: "🌊 Фишор", q: `Фишори об дар амиқии ${h} м? (ρ = 1000 кг/м³, g ≈ 10)`,
        o: opts(h * 10000 + " Па", [h * 1000 + " Па", h * 100 + " Па", h * 100000 + " Па"]), expl: `p = ρgh = 1000·10·${h}` };
    },
    // Гармӣ
    () => {
      return { topic: "🌡️ Гармӣ", q: "Ҳарорати ҷӯшиши об чанд аст?",
        o: opts("100 °C", ["90 °C", "80 °C", "120 °C"]), expl: "tҷӯшиш = 100 °C" };
    },
    () => {
      return { topic: "🌡️ Гармӣ", q: "Интиқоли гармӣ аз ҷисми гарм ба хунук то кай идома дорад?",
        o: opts("То ҳамвор шудани ҳароратҳо", ["Ҳамеша", "То даме ки ҳарду ях мешаванд"]), expl: "Тавозуни гармоӣ" };
    },
    // Барқ
    () => {
      const U = pick([6, 12, 24, 36]), R = pick([2, 3, 4, 6, 12]);
      return { topic: "💡 Барқ", q: `Шиддат ${U} В, муқовимат ${R} Ом. Ҷараён чанд аст?`,
        o: opts(fmt(U / R) + " А", [fmt(U * R) + " А", fmt(R / U) + " А", fmt(U + R) + " А"]), expl: "I = U / R" };
    },
    () => {
      return { topic: "💡 Барқ", q: "Дар занҷири пайдарпай чӣ барои ҳамаи асбобҳо яксон аст?",
        o: opts("Ҷараён (I)", ["Шиддат (U)", "Муқовимат (R)", "Қудрат (P)"]), expl: "I яксон — I = I₁ = I₂" };
    },
    () => {
      return { topic: "💡 Барқ", q: "Амперметр дар занҷир чӣ тавр пайваст мешавад?",
        o: opts("Пайдарпай", ["Параллелӣ", "Ҳар роҳе ки бошад"]), expl: "Амперметр — пайдарпай; Вольтметр — параллелӣ" };
    },
    // Магнетизм
    () => {
      return { topic: "🧲 Магнетизм", q: "Қутбҳои ҳамноми ду магнит чӣ мекунанд?",
        o: opts("Ронд мекунанд", ["Ҷалб мекунанд", "Ором мемонанд"]), expl: "N–N, S–S → ронд" };
    },
    // Оптика
    () => {
      const a = pick([20, 30, 45, 60]);
      return { topic: "🔦 Оптика", q: `Нур бо кунҷи ${a}° ба оина афтад. Кунҷи инъикос?`,
        o: opts(a + "°", [(a + 10) + "°", (a * 2) + "°", (90 - a) + "°"]), expl: "∠α = ∠β" };
    },
    () => {
      return { topic: "🔦 Оптика", q: "Нур аз ҳаво ба об ворид мешавад. Чӣ мешавад?",
        o: opts("Ба нормал наздик мешикаст", ["Аз нормал дур мешикаст", "Тағйир намекунад"]), expl: "n₂ > n₁ → γ < α" };
    },
    // Мавҷ
    () => {
      const nu = pick([2, 4, 5]), lam = pick([10, 20, 40]);
      return { topic: "🔊 Мавҷ", q: `Агар λ = ${lam} м ва ν = ${nu} Гс, суръати мавҷ?`,
        o: opts(lam * nu + " м/с", [Math.round(lam / nu) + " м/с", (lam + nu) + " м/с", lam * nu * 2 + " м/с"]), expl: "v = λ·ν" };
    },
    // Воҳидҳо / мафҳумҳо
    () => {
      return { topic: "📏 Воҳидҳо", q: "Воҳиди SI барои қувва кадом аст?",
        o: opts("Нютон (Н)", ["Ҷоул (Ҷ)", "Ватт (Вт)", "Паскал (Па)"]), expl: "F → Н" };
    },
    () => {
      return { topic: "📏 Воҳидҳо", q: "Воҳиди SI барои энергия ва кор кадом аст?",
        o: opts("Ҷоул (Ҷ)", ["Нютон (Н)", "Ампер (А)", "Ом (Ω)"]), expl: "A, E → Ҷ" };
    },
    () => {
      return { topic: "🧪 Таҷриба", q: "Чаро интихоби нодурустро ҳангоми ҷамъи занҷир шарҳ додан муҳим аст?",
        o: opts("Чунки хатоҳо аз ҳад зиёд таълим медиҳанд", ["Барои зеб мондан", "Барои сарфаи вақт"]), expl: "Хато = қисми таҷриба" };
    },
    // Табиат (осон)
    () => {
      return { topic: "🌱 Табиат", q: "Барқ (чахчах) ва ҳапрӣ (раъд): кадомашон аввал мешудад?",
        o: opts("Чахчах — суръати нур аз садо зиёдтар аст", ["Ҳапрӣ", "Ҳамзамон мешудад"]), expl: "vнур = 300000 км/с" };
    }
  ];

  function feedback(txt, good){
    const f = $("fzFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function updateHud(){
    $("fzRound").textContent = "Савол: " + Math.min(state.round + 1, state.total) + " / " + state.total;
    $("fzScore").textContent = "Хол: " + state.score;
    $("fzStreak").textContent = "🔥 " + state.streak;
  }

  function next(){
    if(state.round >= state.total){ finish(); return; }
    const gen = pick(GENS);
    const q = gen();
    state.cur = q;
    state.answered = false;
    $("fzTopic").textContent = q.topic;
    $("fzQ").textContent = q.q;
    const box = $("fzOpts");
    box.innerHTML = "";
    q.o.forEach(o => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = o.t;
      b.onclick = () => answer(b, o, q);
      box.appendChild(b);
    });
    updateHud();
  }

  function answer(btn, o, q){
    if(state.answered) return;
    state.answered = true;
    state.round++;
    Array.from($("fzOpts").children).forEach(b => {
      b.disabled = true;
      if(b.textContent === q.o.find(x => x.ok).t) b.classList.add("good");
    });
    if(o.ok){
      state.correct++;
      state.streak++;
      const bonus = state.streak >= 3 ? 15 : 10;
      state.score += bonus;
      global.OFAudio.pop(4);
      btn.classList.add("good");
      feedback(`✅ Дуруст! ${q.expl || ""} (+${bonus} хол)`, true);
      $("fzMeasureBody").insertAdjacentHTML("beforeend",
        `<tr><td>${state.round}</td><td>${q.topic}</td><td>✅ ${q.o.find(x=>x.ok).t}</td></tr>`);
    } else {
      state.wrong++;
      state.streak = 0;
      global.OFAudio.pop(1);
      btn.classList.add("bad");
      feedback(`❌ Нодуруст. Ҷавоб: «${q.o.find(x=>x.ok).t}». ${q.expl || ""}`, false);
      $("fzMeasureBody").insertAdjacentHTML("beforeend",
        `<tr><td>${state.round}</td><td>${q.topic}</td><td>❌ ${o.t} → ${q.o.find(x=>x.ok).t}</td></tr>`);
    }
    updateHud();
    setTimeout(next, 1500);
  }

  function finish(){
    $("fzStatus").textContent = "🏁 Анҷом";
    $("fzQ").textContent = `Санҷиш анҷом ёфт! ${state.correct} дуруст аз ${state.total}.`;
    $("fzOpts").innerHTML = "";
    $("fzTopic").textContent = "Натиҷа";
    shell.finish({
      topic: "Физикаи зеҳнӣ (саволҳои омехта)",
      total: state.total, correct: state.correct, wrong: state.wrong, score: state.score,
      won: state.correct >= Math.ceil(state.total / 2),
      tip: state.wrong > 0 ? "Саволҳои мавзӯъҳои гуногунро дар лабораторияҳо такрор кунед!" : "Офарин! Зеҳни физикӣ қавӣ аст."
    });
    $("fzStartBtn").textContent = "🔄 Аз нав";
    $("fzStartBtn").disabled = false;
  }

  function reset(diff){
    state = { diff, round: 0, total: diff === "easy" ? 8 : 10, correct: 0, wrong: 0, score: 0, streak: 0, answered: false, cur: null };
    $("fzMeasureCard").style.display = "";
    $("fzMeasureBody").innerHTML = "";
    $("fzQ").textContent = "«▶ Оғоз»-ро пахш кунед — " + state.total + " саволи физикӣ!";
    $("fzTopic").textContent = "Омода";
    $("fzOpts").innerHTML = "";
    $("fzStartBtn").textContent = "▶ Оғоз";
    $("fzStartBtn").disabled = false;
    $("fzStatus").textContent = "🧠 Омода аст";
    feedback("Санҷиши зеҳнӣ: саволҳои гуногуни физика — механика, барқ, оптика, гармӣ. Ҳар ҷавоби дуруст = хол!");
    updateHud();
    sim.start();
  }

  function tick(){}

  document.addEventListener("DOMContentLoaded", () => {
    sim = global.OFSim.create(tick);
    $("fzStartBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.round >= state.total){ reset(state.diff); }
      $("fzStartBtn").disabled = true;
      $("fzStatus").textContent = "🧠 Санҷиш…";
      state.round = 0;
      next();
    };
    shell = global.OFLabShell.init({
      gameId: "fizika-zehni",
      title: "Физикаи зеҳнӣ",
      emoji: "🧠",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
