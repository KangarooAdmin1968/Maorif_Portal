(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const N = global.OGNat;
  const TOPICS = N.TOPICS, QUESTIONS = N.QUESTIONS;

  const ROUNDS = 10;
  const state = {
    mode: "explore", quiz: false, topic: "zamin",
    score: 0, streak: 0
  };
  let shell = null;

  // ---------- SVG-нақшаҳо ----------
  const VIZ = {
    zamin: '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#0f172a"/>' +
      '<g transform="translate(320,150)">' +
      '<circle r="130" fill="#b45309"/>' +
      '<circle r="92" fill="#f59e0b"/>' +
      '<circle r="55" fill="#fde68a"/>' +
      '<circle r="26" fill="#fbbf24" stroke="#92400e" stroke-width="2"/>' +
      '<circle r="130" fill="none" stroke="#fde68a" stroke-width="2" stroke-dasharray="6 5"/>' +
      '<path d="M0,-130 A130,130 0 0 1 118,-55" stroke="#60a5fa" stroke-width="9" fill="none"/>' +
      '</g>' +
      '<text class="lbl" x="320" y="152" fill="#78350f">ҲАСТАИ ДОХИЛӢ</text>' +
      '<text class="lbl" x="320" y="36">Ҳастаи берунӣ</text>' +
      '<text class="lbl" x="200" y="80">Мантиюм</text>' +
      '<text class="lbl2" x="120" y="24">Қишр (5–70 км)</text>' +
      '<text class="lbl2" x="500" y="285">Масштаб тақрибӣ</text></svg>',

    ob: '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#bae6fd"/><stop offset="1" stop-color="#fef3c7"/></linearGradient>' +
      '<linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#0369a1"/></linearGradient></defs>' +
      '<rect width="640" height="300" fill="url(#sk)"/>' +
      '<circle cx="95" cy="52" r="30" fill="#fde047"><animate attributeName="r" values="30;33;30" dur="3s" repeatCount="indefinite"/></circle>' +
      '<circle cx="95" cy="52" r="42" fill="#fde047" opacity=".3"/>' +
      '<ellipse cx="430" cy="60" rx="78" ry="22" fill="#f8fafc"/>' +
      '<ellipse cx="470" cy="48" rx="50" ry="18" fill="#f1f5f9"/>' +
      '<ellipse cx="390" cy="50" rx="46" ry="16" fill="#f1f5f9"/>' +
      '<path d="M480,90 l0,150" stroke="#94a3b8" stroke-width="0"/>' +
      '<polygon points="490,250 545,140 600,250" fill="#78716c"/>' +
      '<polygon points="530,165 545,140 560,165" fill="#f8fafc"/>' +
      '<rect y="240" width="640" height="60" fill="url(#sea)"/>' +
      '<path d="M0,240 q30,-8 60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0 t60,0" stroke="#bae6fd" fill="none" stroke-width="3"/>' +
      '<g stroke="#0284c7" stroke-width="4" fill="none" stroke-linecap="round">' +
      '<path d="M150,230 q-4,-40 0,-80" marker-end="url(#ah)"/>' +
      '<path d="M200,232 q6,-45 2,-85" marker-end="url(#ah)"/>' +
      '<path d="M250,230 q-6,-42 -2,-82" marker-end="url(#ah)"/></g>' +
      '<defs><marker id="ah" markerWidth="8" markerHeight="8" refX="4" refY="4" orient="auto">' +
      '<path d="M0,0 L8,4 L0,8 Z" fill="#0284c7"/></marker></defs>' +
      '<g fill="#0ea5e9">' +
      '<circle cx="150" cy="220" r="5"><animate attributeName="cy" values="220;120" dur="2.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2.2s" repeatCount="indefinite"/></circle>' +
      '<circle cx="200" cy="225" r="5"><animate attributeName="cy" values="225;125" dur="2.6s" begin=".6s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2.6s" begin=".6s" repeatCount="indefinite"/></circle>' +
      '<circle cx="248" cy="222" r="5"><animate attributeName="cy" values="222;122" dur="2s" begin="1.2s" repeatCount="indefinite"/><animate attributeName="opacity" values="0;1;0" dur="2s" begin="1.2s" repeatCount="indefinite"/></circle></g>' +
      '<g fill="#38bdf8">' +
      '<circle cx="400" cy="80" r="4"><animate attributeName="cy" values="80;235" dur="1.6s" repeatCount="indefinite"/></circle>' +
      '<circle cx="430" cy="78" r="4"><animate attributeName="cy" values="78;235" dur="1.4s" begin=".5s" repeatCount="indefinite"/></circle>' +
      '<circle cx="460" cy="82" r="4"><animate attributeName="cy" values="82;235" dur="1.8s" begin=".9s" repeatCount="indefinite"/></circle>' +
      '<circle cx="415" cy="80" r="4"><animate attributeName="cy" values="80;235" dur="1.5s" begin="1.2s" repeatCount="indefinite"/></circle></g>' +
      '<text class="lbl" x="200" y="105">бухоршавӣ ↑</text>' +
      '<text class="lbl" x="430" y="40">абр</text>' +
      '<text class="lbl" x="452" y="160">бориш ↓</text>' +
      '<text class="lbl" x="90" y="275">уқёнус / баҳр</text></svg>',

    uqyonus: '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#f0f9ff"/>' +
      '<text class="lbl" x="320" y="24">Уқёнусҳо (млн км²)</text>' +
      '<g>' +
      '<rect x="150" y="40" width="440" height="30" rx="6" fill="#0284c7"/>' +
      '<text class="lbl" x="80" y="60">Ором</text><text class="lbl" x="605" y="60" fill="#0c4a6e">165</text>' +
      '<rect x="150" y="78" width="283" height="30" rx="6" fill="#0ea5e9"/>' +
      '<text class="lbl" x="60" y="98">Атлантикӣ</text><text class="lbl" x="448" y="98" fill="#0c4a6e">106</text>' +
      '<rect x="150" y="116" width="187" height="30" rx="6" fill="#38bdf8"/>' +
      '<text class="lbl" x="90" y="136">Ҳинд</text><text class="lbl" x="352" y="136" fill="#0c4a6e">70</text>' +
      '<rect x="150" y="154" width="37" height="30" rx="6" fill="#7dd3fc"/>' +
      '<text class="lbl" x="55" y="174">Шимолуғӣ</text><text class="lbl" x="202" y="174" fill="#0c4a6e">14</text>' +
      '</g>' +
      '<text class="lbl" x="320" y="212">Дарёҳои дарозтарин (км)</text>' +
      '<g font-size="11">' +
      '<rect x="60" y="226" width="200" height="14" rx="4" fill="#f59e0b"/><text class="lbl2" x="62" y="222">Нил 6650</text>' +
      '<rect x="60" y="252" width="192" height="14" rx="4" fill="#fbbf24"/><text class="lbl2" x="62" y="248">Амазонка 6400</text>' +
      '<rect x="300" y="226" width="189" height="14" rx="4" fill="#fcd34d"/><text class="lbl2" x="302" y="222">Янзӣ 6300</text>' +
      '<rect x="300" y="252" width="66" height="14" rx="4" fill="#fbbf24"/><text class="lbl2" x="302" y="248">Сирдарё 2212</text>' +
      '<rect x="500" y="226" width="42" height="14" rx="4" fill="#fde68a"/><text class="lbl2" x="500" y="222">Амударё</text><text class="lbl2" x="508" y="248">1415</text>' +
      '</g></svg>',

    kuh: '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#dbeafe"/>' +
      '<rect y="250" width="640" height="50" fill="#a16207"/>' +
      '<g>' +
      '<polygon points="70,250 160,110 250,250" fill="#57534e"/>' +
      '<polygon points="140,140 160,110 180,140" fill="#f8fafc"/>' +
      '<path d="M160,110 l0,-20" stroke="#ea580c" stroke-width="4"/>' +
      '<g fill="#f97316">' +
      '<circle cx="160" cy="100" r="5"><animate attributeName="cy" values="100;55" dur="1.3s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.3s" repeatCount="indefinite"/></circle>' +
      '<circle cx="150" cy="105" r="4"><animate attributeName="cy" values="105;60" dur="1.7s" begin=".4s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.7s" begin=".4s" repeatCount="indefinite"/></circle>' +
      '<circle cx="172" cy="103" r="4"><animate attributeName="cy" values="103;58" dur="1.5s" begin=".8s" repeatCount="indefinite"/><animate attributeName="opacity" values="1;0" dur="1.5s" begin=".8s" repeatCount="indefinite"/></circle></g>' +
      '<rect x="148" y="250" width="24" height="30" fill="#dc2626"/>' +
      '<text class="lbl" x="160" y="290">вулқон</text>' +
      '<line x1="160" y1="280" x2="160" y2="118" stroke="#dc2626" stroke-width="5" opacity=".6"/>' +
      '</g>' +
      '<text class="lbl" x="440" y="30">Қуллаҳои ҷаҳон (м)</text>' +
      '<g>' +
      '<rect x="360" y="55" width="237" height="22" rx="4" fill="#0284c7"/><text class="lbl2" x="362" y="50">Эверест 8848</text>' +
      '<rect x="360" y="95" width="201" height="22" rx="4" fill="#0ea5e9"/><text class="lbl2" x="362" y="90">Сомонӣ 7495 🇹🇯</text>' +
      '<rect x="360" y="135" width="187" height="22" rx="4" fill="#38bdf8"/><text class="lbl2" x="362" y="130">Аконкагуа 6961</text>' +
      '<rect x="360" y="175" width="158" height="22" rx="4" fill="#7dd3fc"/><text class="lbl2" x="362" y="170">Килиманҷаро 5895</text>' +
      '<rect x="360" y="215" width="129" height="22" rx="4" fill="#bae6fd"/><text class="lbl2" x="362" y="210">Монблан 4808</text>' +
      '</g></svg>',

    zila: '<svg viewBox="0 0 640 300" xmlns="http://www.w3.org/2000/svg">' +
      '<rect width="640" height="300" fill="#f8fafc"/>' +
      '<text class="lbl" x="150" y="24">Сейсмограф</text>' +
      '<rect x="30" y="45" width="240" height="90" rx="8" fill="#fff" stroke="#cbd5e1"/>' +
      '<polyline points="40,90 70,90 82,55 95,120 108,90 140,90 152,70 165,110 178,90 260,90" ' +
      'fill="none" stroke="#dc2626" stroke-width="2.4" stroke-dasharray="400" stroke-dashoffset="400">' +
      '<animate attributeName="stroke-dashoffset" values="400;0" dur="2.4s" repeatCount="indefinite"/></polyline>' +
      '<text class="lbl2" x="150" y="150">зилзила — ларзиши плитаҳо</text>' +
      '<text class="lbl" x="470" y="24">Минтақаҳои иқлим</text>' +
      '<g transform="translate(330,60)">' +
      '<rect x="0" y="0" width="280" height="38" rx="4" fill="#93c5fd"/><text class="lbl" x="140" y="25">Қутбӣ ❄</text>' +
      '<rect x="0" y="44" width="280" height="38" rx="4" fill="#86efac"/><text class="lbl" x="140" y="69">Мӯътадил 🌿</text>' +
      '<rect x="0" y="88" width="280" height="38" rx="4" fill="#fde047"/><text class="lbl" x="140" y="113">Тропикӣ ☀</text>' +
      '<rect x="0" y="132" width="280" height="38" rx="4" fill="#fdba74"/><text class="lbl" x="140" y="157">Экваториалӣ 🌴</text>' +
      '<rect x="0" y="176" width="280" height="38" rx="4" fill="#fde047"/><text class="lbl" x="140" y="201">Тропикӣ ☀</text>' +
      '<rect x="0" y="220" width="280" height="38" rx="4" fill="#93c5fd"/><text class="lbl" x="140" y="245">Қутбӣ ❄</text></g>' +
      '<text class="lbl2" x="150" y="290">шкалаи Рихтери: ҳар +1 хол ≈ 30× энергия</text>' +
      '<text class="lbl2" x="470" y="290">Тоҷикистон — минтақаи мӯътадил</text></svg>'
  };

  // ---------- Мавзӯъҳо ----------
  function renderTabs(){
    const tabs = $("gtTabs");
    TOPICS.forEach(function(t){
      const b = document.createElement("button");
      b.id = "gtTab-" + t.id;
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
      const b = $("gtTab-" + x.id);
      if(b) b.classList.toggle("active", x.id === id);
    });
    $("gtViz").innerHTML = VIZ[id] || "";
    $("gtTitle").textContent = t.em + " " + t.t;
    $("gtLead").textContent = t.h;
    const fl = $("gtFacts");
    fl.innerHTML = "";
    t.facts.forEach(function(f){
      const li = document.createElement("li");
      li.textContent = f;
      fl.appendChild(li);
    });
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
    $("gtScore").textContent = "Хол: 0";
    $("gtStreak").textContent = "🔥 0";
    $("gtLearn").style.display = "none";
    $("gtTabs").style.display = "none";
    $("gtQuiz").style.display = "";
    $("gtControls").style.display = "none";
    global.OGQuiz.create({
      questions: qs,
      prog: $("gtRound"),
      q: $("gtQuestion"),
      opts: $("gtAnswers"),
      feedback: function(ok, expl){
        if(ok){ state.streak++; state.score += 10 + Math.min(5, state.streak); }
        else { state.streak = 0; }
        $("gtScore").textContent = "Хол: " + state.score;
        $("gtStreak").textContent = "🔥 " + state.streak;
        feedback((ok ? "Дуруст! " : "Нодуруст. ") + (expl || ""));
      },
      onDone: function(res){ endQuiz(res); }
    });
  }

  function endQuiz(res){
    state.quiz = false;
    $("gtQuiz").style.display = "none";
    $("gtLearn").style.display = "";
    $("gtTabs").style.display = "";
    $("gtStatus").textContent = "📚 Омӯзиш";
    shell.finish({
      topic: "Географияи табиӣ — " + ROUNDS + " савол",
      total: res.total,
      correct: res.correct,
      wrong: res.wrong,
      score: state.score,
      won: res.correct >= Math.ceil(res.total * 0.6)
    });
    $("gtControls").style.display = "";
    $("gtStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    $("gtModeExplore").classList.toggle("active", mode === "explore");
    $("gtModeQuiz").classList.toggle("active", mode === "quiz");
    $("gtQuiz").style.display = "none";
    $("gtLearn").style.display = "";
    $("gtTabs").style.display = "";
    $("gtControls").style.display = mode === "quiz" ? "" : "none";
    $("gtStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "📚 Омӯзиш";
    $("gtRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — " + ROUNDS + " савол аз ҳамаи мавзӯъҳо."
      : "Мавзӯъро интихоб кунед ва омӯзед — ҳар мавзӯъ нақша ва далелҳои ҷолиб дорад.");
  }

  function feedback(msg){ $("gtFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    renderTabs();
    setTopic("zamin");

    $("gtModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
    $("gtModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
    $("gtStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });

    shell = global.OGLabShell.init({
      gameId: "geografiya-tabiiy",
      title: "Географияи табиӣ",
      emoji: "🌋",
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
