(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell;
  let state = null;

  const HABS = [
    { id: "jangal", n: "Ҷангал", e: "🌲" },
    { id: "sahro",  n: "Саҳро",  e: "🏜️" },
    { id: "ob",     n: "Об (кӯл, дарё)", e: "💧" },
    { id: "kuh",    n: "Кӯҳ",    e: "⛰️" },
    { id: "xona",   n: "Хона/хоҷагӣ", e: "🏠" }
  ];

  const ANIMALS = [
    { n: "Шер",       e: "🦁", h: "jangal", why: "Шер дар саванна ва ҷангал шикор мекунад." },
    { n: "Уштур",     e: "🐪", h: "sahro",  why: "Уштур ба гармӣ ва камобӣ мутобиқ шудааст — кӯҳурчаки саҳро!" },
    { n: "Моҳӣ",      e: "🐟", h: "ob",     why: "Моҳӣ бо аласто нафас мекашад — дар об." },
    { n: "Бебр",      e: "🐆", h: "kuh",    why: "Бебр дар кӯҳҳои баланди Помир зиндагӣ мекунад." },
    { n: "Гов",       e: "🐄", h: "xona",   why: "Гов ҳайвони хонагӣ аст — одам онро мепарварад." },
    { n: "Ғозмоҳӣ",   e: "🐬", h: "ob",     why: "Дельфин дар об зиндагӣ мекунад, гарчанде ширхӯр аст." },
    { n: "Мор",       e: "🐍", h: "sahro",  why: "Мор гармиро дӯст медорад ва дар саҳро рост мешавад." },
    { n: "Харгӯш",    e: "🐰", h: "jangal", why: "Харгӯш дар ҷангал ва лоғ зиндагӣ мекунад." },
    { n: "Уқоб",      e: "🦅", h: "kuh",    why: "Уқоб дар кӯҳҳо ором мегирад ва шикор мекунад." },
    { n: "Қурбоқа",   e: "🐸", h: "ob",     why: "Қурбоқа дар соҳили об тухм мегузорад — обхокӣ аст." },
    { n: "Мурғ",      e: "🐔", h: "xona",   why: "Мурғ паррандаи хонагӣ аст." },
    { n: "Гург",      e: "🐺", h: "jangal", why: "Гург дар ҷангал ва кӯҳистон шикор мекунад." },
    { n: "Калтакалос",e: "🦎", h: "sahro",  why: "Калтакалос гармиро дӯст медорад — дар биёбон умаро мекунад." },
    { n: "Занбӯр",    e: "🐝", h: "jangal", why: "Занбӯр дар боғҳо ва лоғҳо гул мепардад." }
  ];

  function feedback(txt, good){
    const f = $("mzFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function habName(id){ const h = HABS.find(x => x.id === id); return h ? h.n : id; }

  function ask(){
    const a = state.list[state.i];
    $("mzProg").textContent = `Ҳайвон: ${state.i + 1} / ${state.list.length}`;
    $("mzAnimal").textContent = a.e;
    $("mzAnimalName").textContent = a.n;
    const box = $("mzHabs");
    box.innerHTML = "";
    HABS.forEach(h => {
      const b = document.createElement("button");
      b.className = "mz-hab";
      b.innerHTML = `<div class="em">${h.e}</div><div class="nm">${h.n}</div>`;
      b.onclick = () => {
        box.querySelectorAll(".mz-hab").forEach(x => x.disabled = true);
        if(h.id === a.h){
          b.classList.add("ok");
          state.c++;
          global.OBAudio.good();
          feedback(`✅ Дуруст! ${a.why}`);
        } else {
          b.classList.add("no");
          box.querySelectorAll(".mz-hab").forEach(x => {
            if(x.querySelector(".nm").textContent === habName(a.h)) x.classList.add("ok");
          });
          state.w++;
          global.OBAudio.wrong();
          feedback(`❌ Нодуруст — ${a.n} дар «${habName(a.h)}» зиндагӣ мекунад. ${a.why}`, false);
        }
        $("mzScore").textContent = `✅ ${state.c}  ❌ ${state.w}`;
        setTimeout(() => {
          state.i++;
          if(state.i < state.list.length) ask();
          else finishGame();
        }, 1600);
      };
      box.appendChild(b);
    });
  }

  function finishGame(){
    const total = state.c + state.w;
    const score = state.c * 20 + Math.max(0, 20 - state.w * 4);
    shell.finish({
      topic: "Муҳити зисти ҳайвонот",
      total, correct: state.c, wrong: state.w, score,
      won: state.c >= Math.ceil(total / 2),
      tip: state.w > 0 ? "Ҳар ҳайвон ба муҳити худ мутобиқ аст — фактҳоро боз хонед!" : "Офарин! Шумо ҳар ҳайвонро ба ҷояш дуруст ёфтед!"
    });
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Муҳити зист чист?",
        opts: global.OBQuiz.optsWith("Ҷое, ки организм дар он зиндагӣ мекунад", ["Танҳо об", "Танҳо хок", "Танҳо ҳаво"]),
        correct: "Ҷое, ки организм дар он зиндагӣ мекунад",
        expl: "Муҳити зист об, хок, ҳаво ва дигар организмҳоро дар бар мегирад."
      },
      {
        q: "Моҳӣ чаро дар хушкӣ зиндагӣ наметавонад?",
        opts: global.OBQuiz.optsWith("Аластои он барои об сохта шудааст", ["Он ширхӯр аст", "Он бол надорад"]),
        correct: "Аластои он барои об сохта шудааст",
        expl: "Аласто оксигенро аз об мегирад, на аз ҳаво."
      },
      {
        q: "Кадом ҳайвон ба саҳро мутобиқ шудааст?",
        opts: global.OBQuiz.optsWith("Уштур", ["Моҳӣ", "Қурбоқа", "Мурғ"]),
        correct: "Уштур",
        expl: "Уштур кам об менӯшад ва гармиро тахминан хуб таҳаммул мекунад."
      },
      {
        q: "Чаро ҳифзи муҳити зист муҳим аст?",
        opts: global.OBQuiz.optsWith("Ҳар организм ҷои худро ва занҷири ғизоро нигоҳ медорад", ["Танҳо барои зебоӣ", "Ҳеҷ важ надорад"]),
        correct: "Ҳар организм ҷои худро ва занҷири ғизоро нигоҳ медорад",
        expl: "Агар муҳит нест шавад, организмҳо ҳам нест мешаванд."
      },
      {
        q: "Бебр кадом муҳитро дӯст медорад?",
        opts: global.OBQuiz.optsWith("Кӯҳҳои баланд", ["Об", "Хона", "Саҳро"]),
        correct: "Кӯҳҳои баланд",
        expl: "Бебр дар кӯҳҳои Помир зиндагӣ мекунад — ба сардӣ одат кардааст."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Обхокиҳо дар кадом муҳитҳо зиндагӣ мекунанд?",
        opts: global.OBQuiz.optsWith("Ҳам об, ҳам хушкӣ", ["Танҳо об", "Танҳо хушкӣ", "Танҳо ҳаво"]),
        correct: "Ҳам об, ҳам хушкӣ",
        expl: "Қурбоқа ҳам дар об, ҳам дар хушкӣ умр мебинад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Агар оби кӯл ифлос шавад, аввал кӣ зарар мебинад?",
        opts: global.OBQuiz.optsWith("Организмҳои обӣ — моҳӣ, обонок", ["Шер", "Мурғ", "Дарахтҳо"]),
        correct: "Организмҳои обӣ — моҳӣ, обонок",
        expl: "Ифлосшавии об муҳити зисти обиёнро вайрон мекунад."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("mzQuizCard").style.display = "";
    $("mzQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("mzQuizProg"),
      q: $("mzQuizQ"),
      opts: $("mzQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const total = r.total;
        const score = r.correct * 25 + state.c * 5 + Math.max(0, 15 - state.w * 3);
        shell.finish({
          topic: "Муҳити зист",
          total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(total / 2),
          tip: r.wrong > 0 ? "Муҳити зисти ҳар ҳайвонро бо далелҳояш омӯзед!" : "Офарин! Шумо экологи ҷавон ҳастед!"
        });
      }
    });
  }

  function reset(diff){
    const count = diff === "easy" ? 6 : diff === "med" ? 8 : 10;
    state = {
      diff,
      i: 0, c: 0, w: 0,
      list: global.OBQuiz.shuffle(ANIMALS.slice()).slice(0, count)
    };
    $("mzStatus").textContent = "🏞️ Бозӣ";
    $("mzQuizCard").style.display = "none";
    $("mzLearnCard").style.display = "none";
    $("mzGameCard").style.display = "";
    $("mzTheory").open = diff === "easy";
    $("mzScore").textContent = "✅ 0  ❌ 0";
    ask();
    feedback("Ҳайвонро ба муҳити зисташ ҷойгир кунед!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-mode]").forEach(b => {
      b.onclick = () => {
        global.OBAudio.click();
        const m = b.dataset.mode;
        document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("active", x === b));
        if(m === "learn"){
          $("mzGameCard").style.display = "none";
          $("mzLearnCard").style.display = "";
          $("mzStatus").textContent = "📚 Омӯзиш";
        } else {
          $("mzLearnCard").style.display = "none";
          $("mzGameCard").style.display = "";
          $("mzStatus").textContent = "🏞️ Бозӣ";
          reset(state ? state.diff : "easy");
        }
      };
    });
    $("mzQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "muhit-zist",
      title: "Муҳити зист",
      emoji: "🏞️",
      minGrade: 2, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
