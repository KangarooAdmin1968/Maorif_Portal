(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const TOURS = global.OGTours.TOURS;

  const state = { tour: null, stop: 0, score: 0, streak: 0 };
  let shell = null;

  // ---------- Hero SVG-ҳо (640x200) ----------
  const VIZ = {
    pomir: '<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="200" fill="#bfdbfe"/>' +
      '<circle cx="540" cy="45" r="24" fill="#fde047"/>' +
      '<polygon points="0,200 130,60 260,200" fill="#57534e"/>' +
      '<polygon points="150,200 300,30 450,200" fill="#44403c"/>' +
      '<polygon points="255,70 300,30 345,70" fill="#f8fafc"/>' +
      '<polygon points="105,85 130,60 155,85" fill="#f1f5f9"/>' +
      '<polygon points="350,200 480,80 610,200" fill="#57534e"/>' +
      '<polygon points="455,105 480,80 505,105" fill="#f8fafc"/>' +
      '<rect y="185" width="640" height="15" fill="#a16207" opacity=".5"/>' +
      '<text x="320" y="195" font-size="13" font-weight="700" fill="#7c2d12" text-anchor="middle">ПОМИР — БОМИ ҶАҲОН · 7495 м</text></svg>',

    gimalay: '<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="200" fill="#0c1f4d"/>' +
      '<circle cx="90" cy="40" r="16" fill="#fef9c3"/>' +
      '<circle cx="180" cy="25" r="1.6" fill="#fff"/><circle cx="300" cy="50" r="1.6" fill="#fff"/>' +
      '<circle cx="420" cy="20" r="1.6" fill="#fff"/><circle cx="530" cy="60" r="1.6" fill="#fff"/>' +
      '<polygon points="0,200 220,20 440,200" fill="#e2e8f0"/>' +
      '<polygon points="160,75 220,20 280,75" fill="#f8fafc"/>' +
      '<polygon points="350,200 500,70 640,200" fill="#cbd5e1"/>' +
      '<path d="M140,190 q60,-30 120,-50 q50,-18 90,-40" stroke="#dc2626" stroke-width="2.5" fill="none" stroke-dasharray="6 4"/>' +
      '<circle cx="140" cy="188" r="4" fill="#dc2626"/>' +
      '<text x="320" y="195" font-size="13" font-weight="700" fill="#bfdbfe" text-anchor="middle">ЭВЕРЕСТ (САГАРМАТХА) · 8848 м</text></svg>',

    amazonka: '<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="200" fill="#86efac"/>' +
      '<circle cx="70" cy="50" r="34" fill="#16a34a"/>' +
      '<circle cx="130" cy="40" r="28" fill="#15803d"/>' +
      '<circle cx="560" cy="45" r="36" fill="#16a34a"/>' +
      '<circle cx="500" cy="55" r="26" fill="#15803d"/>' +
      '<rect x="62" y="70" width="16" height="130" fill="#92400e"/>' +
      '<rect x="122" y="58" width="14" height="142" fill="#78350f"/>' +
      '<rect x="552" y="70" width="16" height="130" fill="#92400e"/>' +
      '<rect x="492" y="72" width="14" height="128" fill="#78350f"/>' +
      '<path d="M0,170 q80,-18 160,0 t160,0 t160,0 t160,0" stroke="#0ea5e9" stroke-width="26" fill="none"/>' +
      '<circle cx="320" cy="90" r="14" fill="#f97316"/>' +
      '<path d="M320,76 q10,-18 22,-8" stroke="#ea580c" stroke-width="3" fill="none"/>' +
      '<text x="320" y="30" font-size="14" font-weight="700" fill="#14532d" text-anchor="middle">АМАЗОНКА — ШУШҲОИ САЙЁРА</text></svg>',

    sahro: '<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="200" fill="#fef3c7"/>' +
      '<circle cx="540" cy="45" r="30" fill="#f59e0b"/>' +
      '<circle cx="540" cy="45" r="40" fill="#f59e0b" opacity=".25"/>' +
      '<path d="M0,160 Q160,100 320,150 T640,140 L640,200 L0,200 Z" fill="#fcd34d"/>' +
      '<path d="M0,180 Q200,140 400,175 T640,170 L640,200 L0,200 Z" fill="#f59e0b"/>' +
      '<g><rect x="90" y="120" width="8" height="50" fill="#78350f"/>' +
      '<path d="M94,120 q-30,-25 -50,-10 M94,120 q30,-25 50,-10 M94,120 q-20,-35 -40,-30 M94,120 q20,-35 40,-30 M94,120 q0,-40 0,-45"' +
      ' stroke="#16a34a" stroke-width="5" fill="none" stroke-linecap="round"/></g>' +
      '<ellipse cx="400" cy="172" rx="22" ry="9" fill="#0ea5e9"/>' +
      '<text x="320" y="30" font-size="14" font-weight="700" fill="#92400e" text-anchor="middle">САҲРОИ КАБИР · ~9 млн км²</text></svg>',

    fjord: '<svg viewBox="0 0 640 200" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="200" fill="#bae6fd"/>' +
      '<polygon points="0,200 90,40 180,200" fill="#475569"/>' +
      '<polygon points="60,75 90,40 120,75" fill="#f8fafc"/>' +
      '<polygon points="460,200 550,30 640,200" fill="#475569"/>' +
      '<polygon points="520,65 550,30 580,65" fill="#f8fafc"/>' +
      '<rect x="140" y="120" width="360" height="80" fill="#0284c7"/>' +
      '<path d="M140,120 q90,-14 180,0 t180,0" stroke="#7dd3fc" stroke-width="3" fill="none"/>' +
      '<path d="M555,70 l-14,90" stroke="#e0f2fe" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M560,70 l-10,90" stroke="#bae6fd" stroke-width="3" stroke-linecap="round"/>' +
      '<polygon points="210,200 250,140 290,200" fill="#16a34a"/>' +
      '<polygon points="350,200 390,150 430,200" fill="#15803d"/>' +
      '<text x="320" y="30" font-size="14" font-weight="700" fill="#0c4a6e" text-anchor="middle">ФЙОРДҲОИ НОРВЕГИЯ</text></svg>'
  };

  // ---------- Меню ----------
  function renderMenu(){
    const g = $("syGrid");
    TOURS.forEach(function(t){
      const c = document.createElement("div");
      c.className = "sy-card";
      c.innerHTML = '<div class="em">' + t.em + '</div><b>' + t.title + '</b><span>' + t.desc + '</span>';
      c.addEventListener("click", function(){
        global.OGAudio.click();
        startTour(t);
      });
      g.appendChild(c);
    });
  }

  // ---------- Саёҳат ----------
  function startTour(t){
    state.tour = t;
    state.stop = 0;
    $("syMenu").style.display = "none";
    $("syTour").style.display = "";
    $("syHero").innerHTML = VIZ[t.id] || "";
    $("syStatus").textContent = t.em + " " + t.title;
    renderDots();
    showStop();
  }

  function renderDots(){
    const d = $("syDots");
    d.innerHTML = "";
    state.tour.stops.forEach(function(s, i){
      const dot = document.createElement("span");
      if(i === state.stop) dot.className = "cur";
      else if(i < state.stop) dot.className = "done";
      dot.title = s.t;
      dot.addEventListener("click", function(){
        state.stop = i;
        renderDots();
        showStop();
      });
      d.appendChild(dot);
    });
  }

  function showStop(){
    const t = state.tour;
    const s = t.stops[state.stop];
    $("syNum").textContent = "Таваққуфгоҳ " + (state.stop + 1) + " / " + t.stops.length;
    $("syRound").textContent = (state.stop + 1) + " / " + t.stops.length;
    $("syStopT").textContent = s.t;
    $("syStopD").textContent = s.d;
    $("syPrev").disabled = state.stop === 0;
    const last = state.stop === t.stops.length - 1;
    $("syNext").textContent = last ? "🎯 Тести саёҳӣ" : "Баъдӣ →";
    $("syNext").classList.toggle("fin", last);
    renderDots();
  }

  function backToMenu(){
    state.tour = null;
    $("syTour").style.display = "none";
    $("syQuiz").style.display = "none";
    $("syMenu").style.display = "";
    $("syStatus").textContent = "🧳 Омода аст";
    $("syRound").textContent = "Интихоби саёҳат";
  }

  // ---------- Тести саёҳӣ ----------
  function startTourQuiz(){
    const t = state.tour;
    state.score = 0; state.streak = 0;
    $("syScore").textContent = "Хол: 0";
    $("syStreak").textContent = "🔥 0";
    $("syTour").style.display = "none";
    $("syQuiz").style.display = "";
    global.OGQuiz.create({
      questions: t.quiz,
      prog: $("syRound"),
      q: $("syQuestion"),
      opts: $("syAnswers"),
      feedback: function(ok, expl){
        if(ok){ state.streak++; state.score += 10 + Math.min(5, state.streak); }
        else { state.streak = 0; }
        $("syScore").textContent = "Хол: " + state.score;
        $("syStreak").textContent = "🔥 " + state.streak;
        feedback((ok ? "Дуруст! " : "Нодуруст. ") + (expl || ""));
      },
      onDone: function(res){
        $("syQuiz").style.display = "none";
        backToMenu();
        shell.finish({
          topic: "Саёҳат: " + t.title,
          total: res.total,
          correct: res.correct,
          wrong: res.wrong,
          score: state.score,
          won: res.correct >= 2
        });
      }
    });
  }

  function feedback(msg){ $("syFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    renderMenu();

    $("syNext").addEventListener("click", function(){
      global.OGAudio.click();
      if(state.stop === state.tour.stops.length - 1){
        startTourQuiz();
      } else {
        state.stop++;
        showStop();
      }
    });
    $("syPrev").addEventListener("click", function(){
      global.OGAudio.click();
      if(state.stop > 0){ state.stop--; showStop(); }
    });
    $("syBack").addEventListener("click", function(){
      global.OGAudio.click();
      backToMenu();
    });

    shell = global.OGLabShell.init({
      gameId: "sayohatho",
      title: "Саёҳатҳои виртуалӣ",
      emoji: "🧳",
      minGrade: 1, maxGrade: 11,
      onStart: function(){ backToMenu(); },
      onPause: function(paused){
        feedback(paused ? "Саёҳат боздошта шуд." : "Идома!");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
