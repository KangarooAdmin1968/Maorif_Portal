(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const T = global.OGTjk, M = global.OGTjkMap;
  const REG = T.REG, REGC = T.REGC, DIST = T.DIST, FACTS = T.FACTS;
  const REG_SHORT = { su:"Суғд", kh:"Хатлон", gb:"ВМКБ", dr:"НТҶ", du:"Душанбе" };
  const ZAF = "zafarobod";

  const state = {
    mode: "explore", level: "adm1", quiz: false,
    order: [], cur: 0, correct: 0, wrong: 0, score: 0, streak: 0,
    waiting: false, sel: null   // sel = {lvl, k}
  };
  let shell = null;
  let paths = {};               // key -> [pathEl,...]
  let factIdx = 0;

  // ---------- Харита ----------
  function buildSvg(){
    let inner = "";
    if(state.level === "adm1"){
      M.adm1.forEach(function(f){
        inner += "<path id=\"a1-" + f.k + "\" class=\"reg\" fill=\"" + REGC[f.k] +
                 "\" d=\"" + f.d + "\"/>";
      });
      M.adm1.forEach(function(f){
        inner += "<text class=\"rlbl\" x=\"" + f.lx + "\" y=\"" + f.ly + "\">" +
                 REG_SHORT[f.k] + "</text>";
      });
    } else {
      M.adm2.forEach(function(f){
        const r = DIST[f.k].r;
        inner += "<path id=\"a2-" + f.k + "\" class=\"reg\" fill=\"" + REGC[r] +
                 "\" d=\"" + f.d + "\"/>";
      });
      M.adm2.forEach(function(f){
        if(f.k === ZAF){
          inner += "<text class=\"tj-star\" x=\"" + f.lx + "\" y=\"" + (f.ly - 4) + "\">⭐</text>";
        }
        inner += "<text class=\"dlbl\" x=\"" + f.lx + "\" y=\"" + (f.ly + 10) + "\">" +
                 DIST[f.k].n + "</text>";
      });
    }
    return "<svg viewBox=\"" + M.viewBox + "\" xmlns=\"http://www.w3.org/2000/svg\" " +
           "role=\"img\" aria-label=\"Харитаи Тоҷикистон\">" + inner + "</svg>";
  }

  function render(){
    $("tjMap").innerHTML = buildSvg();
    paths = {};
    $("tjMap").querySelectorAll("path.reg").forEach(function(p){
      const key = p.id.slice(3);
      paths[key] = p;
      p.addEventListener("click", function(){ onMapClick(key); });
    });
    $("tjChips").style.display = state.level === "adm2" ? "" : "none";
    buildLegend();
  }

  function buildLegend(){
    const lg = $("tjLegend");
    lg.innerHTML = "";
    ["su","kh","gb","dr","du"].forEach(function(k){
      const s = document.createElement("span");
      s.innerHTML = "<i style=\"background:" + REGC[k] + "\"></i>" + REG[k].n;
      lg.appendChild(s);
    });
  }

  function clearMarks(){
    Object.keys(paths).forEach(function(k){
      paths[k].classList.remove("msel","qgood","qbad","qtarget","dim");
    });
  }

  function dimExcept(set){
    Object.keys(paths).forEach(function(k){
      paths[k].classList.toggle("dim", set !== null && !set.has(k));
    });
  }

  function onMapClick(k){
    if(state.waiting) return;
    const st = shell && shell.getState();
    if(st && st.paused) return;
    if(state.level === "adm1"){
      if(!(k in REG)) return;
    } else if(!(k in DIST)) return;
    if(state.mode === "quiz" && state.quiz){
      answerQuiz(k);
    } else {
      select(k);
    }
  }

  function select(k, level){
    if(level) setLevel(level, true);
    clearMarks();
    state.sel = { lvl: state.level, k: k };
    if(paths[k]) paths[k].classList.add("msel");
    showCard(state.level, k);
  }

  // ---------- Корти маълумотӣ ----------
  function showCard(lvl, k){
    const em = $("tjEm"), nm = $("tjName"), sub = $("tjSub"), mt = $("tjMeta");
    if(lvl === "adm1"){
      const r = REG[k];
      em.textContent = "🏛️";
      nm.textContent = r.n;
      sub.textContent = "марказ: " + r.center;
      mt.innerHTML = "Масоҳат: <b>≈ " + r.area + " ҳаз. км²</b> · Аҳолӣ: <b>≈ " + r.pop +
        " млн</b><br><span style=\"font-size:.78rem;color:#94a3b8\">Сарҳадҳо: geoBoundaries, соли 2017 · қиматҳо тақрибӣ</span>";
    } else {
      const d = DIST[k], r = REG[d.r];
      em.textContent = k === ZAF ? "⭐" : "📍";
      nm.textContent = "ноҳияи " + d.n;
      sub.textContent = r.n;
      mt.innerHTML = "Мансуб: <b>" + r.n + "</b>" +
        (k === ZAF ? "<br><b style=\"color:#92400e\">Ватани мо — Зафаробод!</b> Дар соҳили дарёи Сир воқеъ аст." : "") +
        "<br><span style=\"font-size:.78rem;color:#94a3b8\">Сарҳадҳо: geoBoundaries, соли 2017 (ҳамагӣ ноҳияҳо; шаҳрҳои ҳамсоба ҷудо нестанд)</span>";
    }
    const f = $("tjFact");
    f.textContent = "💡 " + FACTS[factIdx % FACTS.length];
    factIdx++;
    $("tjCard").style.display = "block";
    $("tjCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- Ҷустуҷӯ ва филтр ----------
  function applySearch(){
    const q = $("tjQ").value.trim().toLowerCase();
    if(!q){ dimExcept(null); return; }
    const hits1 = [], hits2 = [];
    Object.keys(REG).forEach(function(k){
      if(REG[k].n.toLowerCase().indexOf(q) !== -1 || REG_SHORT[k].toLowerCase().indexOf(q) !== -1)
        hits1.push(k);
    });
    Object.keys(DIST).forEach(function(k){
      if(DIST[k].n.toLowerCase().indexOf(q) !== -1) hits2.push(k);
    });
    const total = hits1.length + hits2.length;
    if(total === 1){
      if(hits1.length) select(hits1[0], "adm1");
      else select(hits2[0], "adm2");
    } else {
      const vis = new Set(state.level === "adm1" ? hits1 : hits2);
      dimExcept(vis);
      feedback(total ? "Ёфт шуд: " + total + " манотиқ." : "Ҳеҷ чиз ёфт нашуд.");
    }
  }

  function buildChips(){
    const chips = $("tjChips");
    chips.innerHTML = "";
    [{k:"all",n:"Ҳама"},{k:"su",n:"Суғд"},{k:"kh",n:"Хатлон"},{k:"gb",n:"ВМКБ"},{k:"dr",n:"НТҶ"}]
    .forEach(function(c){
      const b = document.createElement("button");
      b.textContent = c.n;
      if(c.k === "all") b.classList.add("active");
      b.addEventListener("click", function(){
        chips.querySelectorAll("button").forEach(function(x){ x.classList.remove("active"); });
        b.classList.add("active");
        global.OGAudio.click();
        if(c.k === "all"){ dimExcept(null); return; }
        const vis = new Set();
        M.adm2.forEach(function(f){ if(DIST[f.k].r === c.k) vis.add(f.k); });
        dimExcept(vis);
      });
      chips.appendChild(b);
    });
  }

  // ---------- Реҷаи санҷиш ----------
  function poolForDiff(diff){
    if(state.level === "adm1") return Object.keys(REG);
    const pool = [];
    M.adm2.forEach(function(f){
      const r = DIST[f.k].r;
      if(diff === "easy" && r !== "su") return;
      if(diff === "med" && r === "kh" && Math.random() < 0.5 && f.k !== ZAF) return;
      pool.push(f.k);
    });
    return pool;
  }

  function startQuiz(){
    const st = shell.getState();
    const pool = poolForDiff(st.diff).slice();
    for(let i = pool.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    const rounds = state.level === "adm1" ? 5 : 10;
    state.order = pool.slice(0, rounds);
    state.cur = 0; state.correct = 0; state.wrong = 0;
    state.score = 0; state.streak = 0;
    state.quiz = true; state.waiting = false;
    $("tjCard").style.display = "none";
    $("tjControls").style.display = "none";
    clearMarks(); dimExcept(null);
    nextQuestion();
  }

  function nameOf(k){
    return state.level === "adm1" ? REG[k].n : "ноҳияи " + DIST[k].n;
  }

  function nextQuestion(){
    if(state.cur >= state.order.length){ endQuiz(); return; }
    const k = state.order[state.cur];
    $("tjQuestion").innerHTML = "Саволи " + (state.cur + 1) + "/" + state.order.length +
      " — дар харита ёбед: <em>" + nameOf(k) + "</em>";
    $("tjQuestion").style.display = "block";
    $("tjRound").textContent = "Савол: " + (state.cur + 1) + " / " + state.order.length;
    $("tjStatus").textContent = "🎯 Дар куҷост?";
    state.waiting = false;
  }

  function answerQuiz(k){
    const target = state.order[state.cur];
    state.waiting = true;
    if(k === target){
      state.correct++; state.streak++;
      state.score += 10 + Math.min(5, state.streak);
      if(paths[k]) paths[k].classList.add("qgood");
      global.OGAudio.success ? global.OGAudio.success() : global.OGAudio.click();
      feedback("Дуруст! " + nameOf(k) + ".");
    } else {
      state.wrong++; state.streak = 0;
      if(paths[k]) paths[k].classList.add("qbad");
      if(paths[target]) paths[target].classList.add("qtarget");
      global.OGAudio.click();
      feedback("Нодуруст — ин " + nameOf(k) + " буд. " + nameOf(target) +
        " бо ранги зард нишон дода шуд.");
    }
    $("tjScore").textContent = "Хол: " + state.score;
    $("tjStreak").textContent = "🔥 " + state.streak;
    state.cur++;
    setTimeout(function(){
      Object.keys(paths).forEach(function(x){
        paths[x].classList.remove("qgood","qbad","qtarget");
      });
      if(state.quiz) nextQuestion();
    }, 1400);
  }

  function endQuiz(){
    state.quiz = false;
    $("tjQuestion").style.display = "none";
    $("tjQuestion").innerHTML = "";
    $("tjStatus").textContent = "⛰️ Омӯзиш";
    $("tjRound").textContent = "Реҷа: санҷиш";
    dimExcept(null);
    shell.finish({
      topic: state.level === "adm1" ? "Вилоятҳои Тоҷикистон" : "Ноҳияҳои Тоҷикистон",
      total: state.order.length,
      correct: state.correct,
      wrong: state.wrong,
      score: state.score,
      won: state.correct >= Math.ceil(state.order.length * 0.6)
    });
    $("tjControls").style.display = "";
    $("tjStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  // ---------- Реҷаҳо ----------
  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    clearMarks(); dimExcept(null);
    $("tjModeExplore").classList.toggle("active", mode === "explore");
    $("tjModeQuiz").classList.toggle("active", mode === "quiz");
    $("tjQuestion").style.display = "none";
    $("tjControls").style.display = mode === "quiz" ? "" : "none";
    $("tjCard").style.display = "none";
    $("tjStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "⛰️ Омӯзиш";
    $("tjRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — манотиқро дар харита пайдо мешавед."
      : "Вилоят ё ноҳияро пахш кунед — корти маълумотӣ кушода мешавад.");
  }

  function setLevel(lvl, silent){
    if(state.level === lvl) return;
    state.level = lvl;
    state.quiz = false;
    $("tjLvlAdm1").classList.toggle("active", lvl === "adm1");
    $("tjLvlAdm2").classList.toggle("active", lvl === "adm2");
    $("tjCard").style.display = "none";
    $("tjQuestion").style.display = "none";
    $("tjControls").style.display = state.mode === "quiz" ? "" : "none";
    $("tjStartBtn").textContent = "▶ Оғози санҷиш";
    render();
    if(!silent) global.OGAudio.click();
    if(state.mode === "quiz"){
      feedback("«Оғози санҷиш»-ро пахш кунед — " +
        (lvl === "adm1" ? "5 воҳиди маъмурӣ" : "то 10 ноҳия") + " дар харита.");
    }
  }

  function feedback(msg){ $("tjFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    buildChips();
    render();

    $("tjQ").addEventListener("input", applySearch);
    $("tjClose").addEventListener("click", function(){
      $("tjCard").style.display = "none";
      clearMarks();
    });
    $("tjModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
    $("tjModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
    $("tjLvlAdm1").addEventListener("click", function(){ setLevel("adm1"); });
    $("tjLvlAdm2").addEventListener("click", function(){ setLevel("adm2"); });
    $("tjStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });
    $("tjZafBtn").addEventListener("click", function(){
      select(ZAF, "adm2");
      feedback("Ин аст Зафаробод — ноҳияи мо дар вилояти Суғд!");
    });

    shell = global.OGLabShell.init({
      gameId: "tojikiston",
      title: "Тоҷикистон, Суғд ва Зафаробод",
      emoji: "⛰️",
      minGrade: 1, maxGrade: 11,
      onStart: function(){
        if(state.mode === "quiz") startQuiz();
      },
      onPause: function(paused){
        feedback(paused ? "Машқ боздошта шуд." : "Идома!");
      }
    });

    setMode("explore");
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
