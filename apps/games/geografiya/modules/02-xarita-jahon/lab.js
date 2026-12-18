(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const D = global.OGGeoData;
  const C = D.C, CATS = D.CATS, NEI = D.NEI, ISO = D.ISO, IDX = D.IDX, CC = D.CC, CCF = D.CCF;

  const ROUNDS = 10;
  const state = {
    mode: "explore",      // "explore" | "quiz"
    quiz: false,          // давраи санҷиш фаъол?
    order: [],            // индексҳои давлатҳо барои саволҳо
    cur: 0, correct: 0, wrong: 0, score: 0, streak: 0,
    waiting: false
  };
  let shell = null;
  let mapEls = {};

  // ---------- Харита ----------
  function initMap(){
    $("xmMap").innerHTML = global.OGWorldMapSVG;
    const svg = $("xmMap").querySelector("svg");
    if(!svg) return;
    svg.setAttribute("id", "xm-world-map");
    svg.querySelectorAll("[id]").forEach(function(el){
      const i = IDX[el.id];
      if(i === undefined) return;
      const paths = el.tagName.toLowerCase() === "g" ? el.querySelectorAll("path") : [el];
      mapEls[el.id] = [];
      paths.forEach(function(p){
        p.classList.add("cc", CC[C[i][2]]);
        mapEls[el.id].push(p);
      });
    });
    svg.addEventListener("click", onMapClick);

    const lg = $("xmLegend");
    Object.keys(CATS).forEach(function(k){
      const s = document.createElement("span");
      s.innerHTML = "<i style=\"background:" + CCF[k] + "\"></i>" + CATS[k];
      lg.appendChild(s);
    });
  }

  function paintAll(fn){
    Object.keys(mapEls).forEach(function(iso){ mapEls[iso].forEach(fn); });
  }

  function clearMarks(){
    paintAll(function(p){ p.classList.remove("msel","mnei","qgood","qbad","qtarget"); });
  }

  function dimAll(visIdx){
    Object.keys(mapEls).forEach(function(iso){
      mapEls[iso].forEach(function(p){
        p.classList.toggle("dim", !(visIdx === null || visIdx.has(IDX[iso])));
      });
    });
  }

  function onMapClick(ev){
    if(state.waiting) return;
    const st = shell && shell.getState();
    if(st && st.paused) return;
    const t = ev.target.closest("[id]");
    if(!t || IDX[t.id] === undefined) return;
    const e = C[IDX[t.id]];
    if(state.mode === "quiz" && state.quiz){
      answerQuiz(e, t.id);
    } else {
      showCard(e);
    }
  }

  // ---------- Корти давлат ----------
  function showCard(e){
    const iso = ISO[e._i];
    $("xmFlag").textContent = D.flagEmoji(iso);
    $("xmName").textContent = e[0];
    $("xmCap").textContent = "пойтахт: " + e[1];
    $("xmMeta").innerHTML =
      "Қитъа: <b>" + CATS[e[2]] + "</b> · Аҳолӣ: <b>≈ " + e[3] +
      " млн</b> · Масоҳат: <b>≈ " + e[4] + " ҳаз. км²</b><br>" +
      "<span style=\"font-size:.78rem;color:#94a3b8\">Рамзи ISO: " + iso.toUpperCase() +
      " · Аҳолӣ ва масоҳат — қиматҳои тақрибӣ</span>";
    const nei = $("xmNei");
    nei.innerHTML = "";
    const list = NEI[e[0]];
    if(!list){
      nei.innerHTML = "<span class=\"none\">Ҷазира — ҳамсарҳади хушкӣ надорад</span>";
    } else {
      list.forEach(function(n){
        const s = document.createElement("span");
        s.textContent = n;
        const hit = C.find(function(x){ return x[0] === n; });
        if(hit) s.addEventListener("click", function(ev){ ev.stopPropagation(); showCard(hit); });
        else s.classList.add("none");
        nei.appendChild(s);
      });
    }
    $("xmCard").style.display = "block";
    $("xmCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
    clearMarks();
    (mapEls[iso] || []).forEach(function(p){ p.classList.add("msel"); });
    (list || []).forEach(function(n){
      const hit = C.find(function(x){ return x[0] === n; });
      if(hit) (mapEls[ISO[hit._i]] || []).forEach(function(p){ p.classList.add("mnei"); });
    });
  }

  // ---------- Ҷустуҷӯ ва филтр ----------
  function applySearch(){
    const q = $("xmQ").value.trim().toLowerCase();
    if(!q){ dimAll(null); return; }
    const vis = new Set();
    C.forEach(function(e, i){
      if(e[0].toLowerCase().indexOf(q) !== -1 ||
         e[1].toLowerCase().indexOf(q) !== -1 ||
         (e[5] && e[5].toLowerCase().indexOf(q) !== -1)) vis.add(i);
    });
    dimAll(vis);
    if(vis.size === 1){
      const i = vis.values().next().value;
      showCard(C[i]);
    } else {
      feedback(vis.size ? "Ёфт шуд: " + vis.size + " давлат." : "Ҳеҷ чиз ёфт нашуд.");
    }
  }

  function applyContinent(cat){
    if(cat === "all"){ dimAll(null); return; }
    const vis = new Set();
    C.forEach(function(e, i){ if(e[2] === cat) vis.add(i); });
    dimAll(vis);
  }

  // ---------- Реҷаи санҷиш ----------
  function poolForDiff(diff){
    // Осон = давлатҳои калон; Миёна = миёна+калон; Душвор = ҳамаи харитавӣ
    const lim = diff === "easy" ? 300 : (diff === "med" ? 60 : 0);
    const pool = [];
    C.forEach(function(e, i){
      if(!mapEls[ISO[i]] || !mapEls[ISO[i]].length) return;
      if(e[4] >= lim) pool.push(i);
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
    state.order = pool.slice(0, ROUNDS);
    state.cur = 0; state.correct = 0; state.wrong = 0;
    state.score = 0; state.streak = 0;
    state.quiz = true; state.waiting = false;
    $("xmCard").style.display = "none";
    $("xmControls").style.display = "none";
    clearMarks(); dimAll(null);
    nextQuestion();
  }

  function nextQuestion(){
    if(state.cur >= state.order.length){ endQuiz(); return; }
    const e = C[state.order[state.cur]];
    $("xmQuestion").innerHTML = "Саволи " + (state.cur + 1) + "/" + state.order.length +
      " — дар харита ёбед: <em>" + e[0] + "</em>";
    $("xmQuestion").style.display = "block";
    $("xmRound").textContent = "Савол: " + (state.cur + 1) + " / " + state.order.length;
    $("xmStatus").textContent = "🎯 Дар куҷост?";
    state.waiting = false;
  }

  function answerQuiz(e, iso){
    const target = state.order[state.cur];
    state.waiting = true;
    if(e._i === target){
      state.correct++; state.streak++;
      state.score += 10 + Math.min(5, state.streak);
      (mapEls[iso] || []).forEach(function(p){ p.classList.add("qgood"); });
      global.OGAudio.success ? global.OGAudio.success() : global.OGAudio.click();
      feedback("Дуруст! " + e[0] + " — пойтахт: " + e[1] + ".");
    } else {
      state.wrong++; state.streak = 0;
      (mapEls[iso] || []).forEach(function(p){ p.classList.add("qbad"); });
      (mapEls[ISO[target]] || []).forEach(function(p){ p.classList.add("qtarget"); });
      global.OGAudio.click();
      feedback("Нодуруст — ин " + e[0] + " буд. " + C[target][0] +
        " бо ранги зард нишон дода шуд (пойтахт: " + C[target][1] + ").");
    }
    $("xmScore").textContent = "Хол: " + state.score;
    $("xmStreak").textContent = "🔥 " + state.streak;
    state.cur++;
    setTimeout(function(){
      clearMarks();
      if(state.quiz) nextQuestion();
    }, 1400);
  }

  function endQuiz(){
    state.quiz = false;
    $("xmQuestion").style.display = "none";
    $("xmStatus").textContent = "🗺️ Омӯзиш";
    $("xmRound").textContent = "Реҷа: санҷиш";
    dimAll(null);
    shell.finish({
      topic: "Харитаи ҷаҳон — ёфтани давлатҳо",
      total: state.order.length,
      correct: state.correct,
      wrong: state.wrong,
      score: state.score,
      won: state.correct >= Math.ceil(state.order.length * 0.6)
    });
    $("xmControls").style.display = "";
    $("xmStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  // ---------- Реҷаҳо ва ID ----------
  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    clearMarks(); dimAll(null);
    $("xmModeExplore").classList.toggle("active", mode === "explore");
    $("xmModeQuiz").classList.toggle("active", mode === "quiz");
    $("xmQuestion").style.display = "none";
    $("xmControls").style.display = mode === "quiz" ? "" : "none";
    $("xmCard").style.display = "none";
    $("xmStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "🗺️ Омӯзиш";
    $("xmRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — " + ROUNDS + " давлатро дар харита пайдо мешавед."
      : "Давлатро пахш кунед ё дар ҷустуҷӯ нависед — корти маълумотӣ кушода мешавад.");
  }

  function feedback(msg){ $("xmFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    initMap();

    // Чипҳои қитъа
    const chips = $("xmChips");
    ["all","as","eu","af","na","sa","oc"].forEach(function(k){
      const b = document.createElement("button");
      b.textContent = k === "all" ? "Ҳама" : CATS[k];
      if(k === "all") b.classList.add("active");
      b.addEventListener("click", function(){
        chips.querySelectorAll("button").forEach(function(x){ x.classList.remove("active"); });
        b.classList.add("active");
        global.OGAudio.click();
        applyContinent(k);
      });
      chips.appendChild(b);
    });

    $("xmQ").addEventListener("input", applySearch);
    $("xmClose").addEventListener("click", function(){
      $("xmCard").style.display = "none";
      clearMarks();
    });
    $("xmModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
    $("xmModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
    $("xmStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });

    shell = global.OGLabShell.init({
      gameId: "xarita-jahon",
      title: "Харитаи интерактивии ҷаҳон",
      emoji: "🗺️",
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
