(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CL = global.OGClimate;
  const TOPICS = CL.TOPICS, QUESTIONS = CL.QUESTIONS, CITIES = CL.CITIES,
        ZONES = CL.ZONES, MONTHS = CL.MONTHS;

  const ROUNDS = 10;
  const state = { mode: "explore", quiz: false, topic: "zones", city: 0,
                  score: 0, streak: 0 };
  let shell = null;

  // ---------- SVG-ҳо ----------
  function zonesSvg(){
    let s = '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#e0f2fe"/>' +
      '<ellipse cx="320" cy="150" rx="290" ry="135" fill="#bfdbfe"/>' +
      '<path d="M60,95 Q320,30 580,95" fill="#93c5fd"/>' +
      '<path d="M45,125 Q320,75 595,125" fill="#86efac"/>' +
      '<path d="M40,158 Q320,120 600,158" fill="#fde047"/>' +
      '<rect x="35" y="158" width="570" height="40" fill="#fdba74" opacity=".9"/>' +
      '<path d="M40,198 Q320,240 600,198" fill="#fde047"/>' +
      '<path d="M45,235 Q320,285 595,235" fill="#86efac"/>' +
      '<path d="M60,268 Q320,300 580,268" fill="#93c5fd"/>' +
      '<line x1="30" y1="178" x2="610" y2="178" stroke="#dc2626" stroke-width="1.6" stroke-dasharray="7 4"/>' +
      '<text class="lbl2" x="95" y="172">ЭКВАТОР 0°</text>' +
      '<text class="lbl" x="320" y="90">Қутбӣ ❄</text>' +
      '<text class="lbl" x="320" y="122">Мӯътадил 🌿</text>' +
      '<text class="lbl" x="320" y="150">Тропикӣ ☀</text>' +
      '<text class="lbl" x="320" y="185">Экваториалӣ 🌴</text>' +
      '<text class="lbl" x="320" y="225">Тропикӣ ☀</text>' +
      '<text class="lbl" x="320" y="252">Мӯътадил 🌿</text>' +
      '<text class="lbl" x="320" y="285">Қутбӣ ❄</text></svg>';
    return s;
  }

  function faslSvg(){
    return '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#0f172a"/>' +
      '<circle cx="320" cy="150" r="34" fill="#fde047"/>' +
      '<circle cx="320" cy="150" r="46" fill="#fde047" opacity=".25"/>' +
      '<ellipse cx="320" cy="150" rx="240" ry="105" fill="none" stroke="#475569" stroke-width="1.5" stroke-dasharray="6 5"/>' +
      '<g><circle cx="320" cy="45" r="22" fill="#3b82f6"/>' +
      '<line x1="308" y1="33" x2="332" y2="57" stroke="#f8fafc" stroke-width="2" transform="rotate(-23.5 320 45)"/>' +
      '<text class="lbl" x="320" y="16" fill="#e0f2fe">Зимистон (шимолӣ) ❄</text></g>' +
      '<g><circle cx="560" cy="150" r="22" fill="#3b82f6"/>' +
      '<line x1="548" y1="138" x2="572" y2="162" stroke="#f8fafc" stroke-width="2" transform="rotate(-23.5 560 150)"/>' +
      '<text class="lbl" x="560" y="198" fill="#e0f2fe">Баҳор 🌷</text></g>' +
      '<g><circle cx="320" cy="255" r="22" fill="#3b82f6"/>' +
      '<line x1="308" y1="243" x2="332" y2="267" stroke="#f8fafc" stroke-width="2" transform="rotate(-23.5 320 255)"/>' +
      '<text class="lbl" x="320" y="292" fill="#e0f2fe">Тобистон ☀</text></g>' +
      '<g><circle cx="80" cy="150" r="22" fill="#3b82f6"/>' +
      '<line x1="68" y1="138" x2="92" y2="162" stroke="#f8fafc" stroke-width="2" transform="rotate(-23.5 80 150)"/>' +
      '<text class="lbl" x="80" y="198" fill="#e0f2fe">Тирамоҳ 🍂</text></g>' +
      '<text class="lbl2" x="320" y="125" fill="#fde047">☀ Офтоб</text></svg>';
  }

  function shamolSvg(){
    return '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#f0f9ff"/>' +
      '<rect y="225" width="640" height="75" fill="#38bdf8"/>' +
      '<rect y="225" width="260" height="75" fill="#fde68a"/>' +
      '<text class="lbl" x="130" y="272">хушкӣ</text>' +
      '<text class="lbl" x="450" y="272">баҳр</text>' +
      '<g stroke="#0e7490" stroke-width="4" fill="none" stroke-linecap="round">' +
      '<path d="M300,190 q80,-14 160,-6" marker-end="url(#w2)"/>' +
      '<path d="M470,120 q-90,-16 -180,-8" marker-end="url(#w2)"/>' +
      '<path d="M300,60 q70,10 150,4" marker-end="url(#w2)"/></g>' +
      '<defs><marker id="w2" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">' +
      '<path d="M0,0 L8,4 L0,8 Z" fill="#0e7490"/></marker></defs>' +
      '<text class="lbl2" x="380" y="180">бризи баҳрӣ (рӯз)</text>' +
      '<text class="lbl2" x="380" y="105">ҳавои гарм мебарояд</text>' +
      '<text class="lbl2" x="380" y="50">баргашт дар боло</text>' +
      '<g fill="#0ea5e9">' +
      '<circle cx="480" cy="200" r="5"><animate attributeName="cy" values="200;150" dur="2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2s" repeatCount="indefinite"/></circle>' +
      '<circle cx="540" cy="205" r="5"><animate attributeName="cy" values="205;155" dur="2.4s" begin=".7s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2.4s" begin=".7s" repeatCount="indefinite"/></circle></g>' +
      '<ellipse cx="530" cy="120" rx="70" ry="18" fill="#f8fafc"/>' +
      '<g fill="#38bdf8">' +
      '<circle cx="505" cy="140" r="4"><animate attributeName="cy" values="140;222" dur="1.4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="535" cy="142" r="4"><animate attributeName="cy" values="142;222" dur="1.2s" begin=".4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="560" cy="140" r="4"><animate attributeName="cy" values="140;222" dur="1.6s" begin=".8s" repeatCount="indefinite"/></circle></g>' +
      '<text class="lbl2" x="560" y="112">абри боронӣ</text></svg>';
  }

  // ---------- Климограмма ----------
  function climSvg(city){
    const t = city.t, r = city.r;
    const X0 = 45, Y0 = 220, W = 560, H = 170;
    const tmin = -10, tmax = 35, rmax = 280;
    let bars = "", line = "", pts = "";
    for(let i = 0; i < 12; i++){
      const x = X0 + i * (W / 12) + 4;
      const bw = W / 12 - 8;
      const th = Math.max(0, (t[i] - tmin) / (tmax - tmin)) * H;
      const y = Y0 - th;
      const col = t[i] >= 25 ? "#ef4444" : t[i] >= 15 ? "#f59e0b" :
                  t[i] >= 0 ? "#38bdf8" : "#60a5fa";
      bars += '<rect x="' + x + '" y="' + y + '" width="' + bw +
              '" height="' + th + '" rx="2" fill="' + col + '"/>' +
              '<text class="lbl2" x="' + (x + bw / 2) + '" y="' + (y - 4) + '">' + t[i] + '°</text>' +
              '<text class="lbl2" x="' + (x + bw / 2) + '" y="' + (Y0 + 16) + '">' + MONTHS[i] + '</text>';
      const rx = X0 + i * (W / 12) + (W / 12) / 2;
      const ry = Y0 - (r[i] / rmax) * H;
      pts += rx + "," + ry + " ";
      line += '<circle cx="' + rx + '" cy="' + ry + '" r="3.4" fill="#0369a1"/>';
    }
    const zeroY = Y0 - (0 - tmin) / (tmax - tmin) * H;
    return '<svg viewBox="0 0 640 260" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="260" fill="#f8fafc"/>' +
      '<text class="lbl" x="320" y="20">' + city.n + ' — ' + city.zone + '</text>' +
      '<line x1="' + X0 + '" y1="' + zeroY + '" x2="' + (X0 + W) + '" y2="' + zeroY +
      '" stroke="#94a3b8" stroke-dasharray="4 3"/>' +
      '<line x1="' + X0 + '" y1="' + Y0 + '" x2="' + (X0 + W) + '" y2="' + Y0 + '" stroke="#475569"/>' +
      '<polyline points="' + pts + '" fill="none" stroke="#0369a1" stroke-width="2.4"/>' +
      bars + line +
      '<text class="lbl2" x="80" y="40">■ ҳарорат °C</text>' +
      '<text class="lbl2" x="200" y="40">— боришот мм</text></svg>';
  }

  function renderCities(){
    const box = $("iqCities");
    box.innerHTML = "";
    CITIES.forEach(function(c, i){
      const b = document.createElement("button");
      b.textContent = c.n;
      b.classList.toggle("active", i === state.city);
      b.addEventListener("click", function(){
        global.OGAudio.click();
        state.city = i;
        renderCities();
        showGraph();
      });
      box.appendChild(b);
    });
  }

  function showGraph(){
    const c = CITIES[state.city];
    $("iqViz").innerHTML = climSvg(c);
    $("iqExtra").innerHTML = '<div class="iq-zonenote">💡 ' + c.note + '</div>';
  }

  function showZones(){
    $("iqViz").innerHTML = zonesSvg();
    let h = '<div class="iq-zones">';
    ZONES.forEach(function(z){
      h += '<div class="zcard" style="border-color:' + z.c + '">' +
           '<b>' + z.n + '</b>' + z.d + '</div>';
    });
    $("iqExtra").innerHTML = h + '</div>';
  }

  // ---------- Мавзӯъҳо ----------
  function renderTabs(){
    const tabs = $("iqTabs");
    TOPICS.forEach(function(t){
      const b = document.createElement("button");
      b.id = "iqTab-" + t.id;
      b.textContent = t.em + " " + t.t;
      b.addEventListener("click", function(){
        global.OGAudio.click();
        setTopic(t.id);
      });
      tabs.appendChild(b);
    });
  }

  function setTopic(id){
    state.topic = id;
    const t = TOPICS.find(function(x){ return x.id === id; });
    TOPICS.forEach(function(x){
      const b = $("iqTab-" + x.id);
      if(b) b.classList.toggle("active", x.id === id);
    });
    $("iqTitle").textContent = t.em + " " + t.t;
    $("iqLead").textContent = t.h;
    const fl = $("iqFacts");
    fl.innerHTML = "";
    t.facts.forEach(function(f){
      const li = document.createElement("li");
      li.textContent = f;
      fl.appendChild(li);
    });
    $("iqCities").style.display = id === "graph" ? "" : "none";
    if(id === "zones") showZones();
    else if(id === "graph"){ renderCities(); showGraph(); }
    else if(id === "fasl"){ $("iqViz").innerHTML = faslSvg(); $("iqExtra").innerHTML = ""; }
    else if(id === "shamol"){ $("iqViz").innerHTML = shamolSvg(); $("iqExtra").innerHTML = ""; }
  }

  // ---------- Санҷиш ----------
  function poolForDiff(diff){
    if(diff === "easy") return QUESTIONS.filter(function(q){ return q.d === "easy"; });
    if(diff === "med") return QUESTIONS.filter(function(q){ return q.d !== "hard"; });
    return QUESTIONS.slice();
  }

  function startQuiz(){
    const st = shell.getState();
    const pool = global.OGQuiz.shuffle(poolForDiff(st.diff).slice());
    const qs = pool.slice(0, ROUNDS);
    if(!qs.length) return;
    state.quiz = true;
    state.score = 0; state.streak = 0;
    $("iqScore").textContent = "Хол: 0";
    $("iqStreak").textContent = "🔥 0";
    $("iqLearn").style.display = "none";
    $("iqTabs").style.display = "none";
    $("iqQuiz").style.display = "";
    $("iqControls").style.display = "none";
    global.OGQuiz.create({
      questions: qs,
      prog: $("iqRound"),
      q: $("iqQuestion"),
      opts: $("iqAnswers"),
      feedback: function(ok, expl){
        if(ok){ state.streak++; state.score += 10 + Math.min(5, state.streak); }
        else { state.streak = 0; }
        $("iqScore").textContent = "Хол: " + state.score;
        $("iqStreak").textContent = "🔥 " + state.streak;
        feedback((ok ? "Дуруст! " : "Нодуруст. ") + (expl || ""));
      },
      onDone: function(res){ endQuiz(res); }
    });
  }

  function endQuiz(res){
    state.quiz = false;
    $("iqQuiz").style.display = "none";
    $("iqLearn").style.display = "";
    $("iqTabs").style.display = "";
    $("iqStatus").textContent = "📚 Омӯзиш";
    shell.finish({
      topic: "Иқлим ва обу ҳаво — " + ROUNDS + " савол",
      total: res.total,
      correct: res.correct,
      wrong: res.wrong,
      score: state.score,
      won: res.correct >= Math.ceil(res.total * 0.6)
    });
    $("iqControls").style.display = "";
    $("iqStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    $("iqModeExplore").classList.toggle("active", mode === "explore");
    $("iqModeQuiz").classList.toggle("active", mode === "quiz");
    $("iqQuiz").style.display = "none";
    $("iqLearn").style.display = "";
    $("iqTabs").style.display = "";
    $("iqControls").style.display = mode === "quiz" ? "" : "none";
    $("iqStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "📚 Омӯзиш";
    $("iqRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — " + ROUNDS + " савол аз ҳамаи мавзӯъҳо."
      : "Мавзӯъро интихоб кунед — дар «Климограмма» шаҳрҳоро муқоиса намоед.");
  }

  function feedback(msg){ $("iqFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    renderTabs();
    setTopic("zones");

    $("iqModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
    $("iqModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
    $("iqStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });

    shell = global.OGLabShell.init({
      gameId: "iqlim",
      title: "Иқлим ва обу ҳаво",
      emoji: "🌦️",
      minGrade: 4, maxGrade: 11,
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
