(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const D = global.OGGeoData, CT = global.OGCont.CONT;
  const C = D.C, CATS = D.CATS, NEI = D.NEI, ISO = D.ISO, IDX = D.IDX, CC = D.CC, CCF = D.CCF;
  const CAT_KEYS = ["as","eu","af","na","sa","oc"];

  const ROUNDS = 10;
  const state = {
    mode: "explore", quiz: false, cat: null,
    order: [], cur: 0, correct: 0, wrong: 0, score: 0, streak: 0,
    waiting: false
  };
  let shell = null;
  let mapEls = {};

  // ---------- Харита ----------
  function initMap(){
    $("qtMap").innerHTML = global.OGWorldMapSVG;
    const svg = $("qtMap").querySelector("svg");
    if(!svg) return;
    svg.setAttribute("id", "qt-world-map");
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
  }

  function clearMarks(){
    Object.keys(mapEls).forEach(function(iso){
      mapEls[iso].forEach(function(p){
        p.classList.remove("msel","qgood","qbad","qtarget","dim");
      });
    });
  }

  function dimExcept(set){
    Object.keys(mapEls).forEach(function(iso){
      mapEls[iso].forEach(function(p){
        p.classList.toggle("dim", set !== null && !set.has(iso));
      });
    });
  }

  function onMapClick(ev){
    if(state.waiting || state.mode === "quiz") return;
    const st = shell && shell.getState();
    if(st && st.paused) return;
    const t = ev.target.closest("[id]");
    if(!t || IDX[t.id] === undefined) return;
    showCountryCard(C[IDX[t.id]]);
  }

  // ---------- Корти давлат ва қитъа ----------
  function showCountryCard(e){
    const iso = ISO[e._i];
    $("qtFlag").textContent = D.flagEmoji(iso);
    $("qtName").textContent = e[0];
    $("qtCap").textContent = "пойтахт: " + e[1];
    $("qtMeta").innerHTML =
      "Қитъа: <b>" + CATS[e[2]] + "</b> · Аҳолӣ: <b>≈ " + e[3] +
      " млн</b> · Масоҳат: <b>≈ " + e[4] + " ҳаз. км²</b>";
    $("qtCard").style.display = "block";
    clearMarks();
    (mapEls[iso] || []).forEach(function(p){ p.classList.add("msel"); });
  }

  function showContCard(cat){
    state.cat = cat;
    const info = CT[cat];
    $("qtContEm").textContent = info.em;
    $("qtContName").textContent = info.n;
    const inds = [];
    C.forEach(function(e, i){ if(e[2] === cat) inds.push(i); });
    let area = 0, pop = 0, big = 0, populous = 0;
    inds.forEach(function(i){
      area += C[i][4]; pop += C[i][3];
      if(C[i][4] > C[big][4]) big = i;
      if(C[i][3] > C[populous][3]) populous = i;
    });
    $("qtContStats").innerHTML =
      "Давлатҳо: <b>" + inds.length + "</b> · Аҳолӣ: <b>≈ " + Math.round(pop) +
      " млн</b> · Масоҳати умумии давлатҳо: <b>≈ " + Math.round(area) +
      " ҳаз. км²</b><br>Калонтарин: <b>" + C[big][0] + "</b> · Аҳолитарин: <b>" +
      C[populous][0] + "</b>";
    const fl = $("qtFacts");
    fl.innerHTML = "";
    info.facts.forEach(function(t){
      const li = document.createElement("li");
      li.textContent = t;
      fl.appendChild(li);
    });
    const cl = $("qtCountries");
    cl.innerHTML = "";
    inds.forEach(function(i){
      const s = document.createElement("span");
      s.textContent = C[i][0];
      s.addEventListener("click", function(){ showCountryCard(C[i]); });
      cl.appendChild(s);
    });
    $("qtContCard").style.display = "block";
    const vis = new Set(inds.map(function(i){ return ISO[i]; }));
    dimExcept(vis);
    $("qtContCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function setCat(cat){
    if(!cat){
      state.cat = null;
      dimExcept(null);
      $("qtContCard").style.display = "none";
      return;
    }
    showContCard(cat);
  }

  // ---------- Санҷиш ----------
  function poolForDiff(diff){
    const lim = diff === "easy" ? 300 : (diff === "med" ? 60 : 0);
    const pool = [];
    C.forEach(function(e, i){
      if(!mapEls[ISO[i]]) return;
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
    $("qtCard").style.display = "none";
    $("qtContCard").style.display = "none";
    $("qtControls").style.display = "none";
    clearMarks(); dimExcept(null);
    nextQuestion();
  }

  function nextQuestion(){
    if(state.cur >= state.order.length){ endQuiz(); return; }
    const e = C[state.order[state.cur]];
    $("qtQuestion").innerHTML = "Саволи " + (state.cur + 1) + "/" + state.order.length +
      " — <em>" + e[0] + "</em> (пойтахт: " + e[1] + ") дар кадом қитъа аст?";
    $("qtRound").textContent = "Савол: " + (state.cur + 1) + " / " + state.order.length;
    $("qtStatus").textContent = "🎯 Қитъаро гӯед";
    const ans = $("qtAnswers");
    ans.innerHTML = "";
    CAT_KEYS.forEach(function(k){
      const b = document.createElement("button");
      b.textContent = CT[k].em + " " + CATS[k];
      b.addEventListener("click", function(){ answerQuiz(k, b); });
      ans.appendChild(b);
    });
    ans.style.display = "";
    state.waiting = false;
  }

  function answerQuiz(cat, btn){
    if(state.waiting) return;
    const target = state.order[state.cur];
    const e = C[target];
    state.waiting = true;
    $("qtAnswers").querySelectorAll("button").forEach(function(b){ b.disabled = true; });
    const iso = ISO[target];
    if(cat === e[2]){
      state.correct++; state.streak++;
      state.score += 10 + Math.min(5, state.streak);
      btn.classList.add("good");
      (mapEls[iso] || []).forEach(function(p){ p.classList.add("qgood"); });
      global.OGAudio.success ? global.OGAudio.success() : global.OGAudio.click();
      feedback("Дуруст! " + e[0] + " дар " + CATS[e[2]] + " аст.");
    } else {
      state.wrong++; state.streak = 0;
      btn.classList.add("bad");
      const right = CATS[e[2]];
      $("qtAnswers").querySelectorAll("button").forEach(function(b){
        if(b.textContent.indexOf(right) !== -1) b.classList.add("good");
      });
      (mapEls[iso] || []).forEach(function(p){ p.classList.add("qtarget"); });
      global.OGAudio.click();
      feedback("Нодуруст — " + e[0] + " дар " + right +
        " аст (дар харита зард нишон дода шуд).");
    }
    $("qtScore").textContent = "Хол: " + state.score;
    $("qtStreak").textContent = "🔥 " + state.streak;
    state.cur++;
    setTimeout(function(){
      clearMarks();
      if(state.quiz) nextQuestion();
    }, 1500);
  }

  function endQuiz(){
    state.quiz = false;
    $("qtQuestion").style.display = "none";
    $("qtAnswers").style.display = "none";
    $("qtStatus").textContent = "🧭 Омӯзиш";
    $("qtRound").textContent = "Реҷа: санҷиш";
    dimExcept(null);
    shell.finish({
      topic: "Қитъаҳои ҷаҳон — тобеияти давлатҳо",
      total: state.order.length,
      correct: state.correct,
      wrong: state.wrong,
      score: state.score,
      won: state.correct >= Math.ceil(state.order.length * 0.6)
    });
    $("qtControls").style.display = "";
    $("qtStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  // ---------- Реҷаҳо ----------
  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    clearMarks(); dimExcept(null);
    $("qtModeExplore").classList.toggle("active", mode === "explore");
    $("qtModeQuiz").classList.toggle("active", mode === "quiz");
    $("qtQuestion").style.display = "none";
    $("qtAnswers").style.display = "none";
    $("qtControls").style.display = mode === "quiz" ? "" : "none";
    $("qtCard").style.display = "none";
    $("qtStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "🧭 Омӯзиш";
    $("qtRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — " + ROUNDS + " давлатро ба қитъаҳои ҷаҳон мансуб мекунед."
      : "Қитъаро аз чипҳо интихоб кунед ё давлатро дар харита пахш намоед.");
  }

  function feedback(msg){ $("qtFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    initMap();
    const chips = $("qtChips");
    [{k:"all",n:"🌐 Ҳама"}].concat(CAT_KEYS.map(function(k){
      return {k:k, n:CT[k].em + " " + CATS[k]};
    })).forEach(function(c){
      const b = document.createElement("button");
      b.textContent = c.n;
      if(c.k === "all") b.classList.add("active");
      b.addEventListener("click", function(){
        chips.querySelectorAll("button").forEach(function(x){ x.classList.remove("active"); });
        b.classList.add("active");
        global.OGAudio.click();
        setCat(c.k === "all" ? null : c.k);
      });
      chips.appendChild(b);
    });

    $("qtClose").addEventListener("click", function(){
      $("qtCard").style.display = "none";
      clearMarks();
    });
    $("qtContClose").addEventListener("click", function(){
      $("qtContCard").style.display = "none";
      dimExcept(null);
    });
    $("qtModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
    $("qtModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
    $("qtStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });

    shell = global.OGLabShell.init({
      gameId: "qitaho",
      title: "Қитъаҳо ва давлатҳо",
      emoji: "🧭",
      minGrade: 3, maxGrade: 11,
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
