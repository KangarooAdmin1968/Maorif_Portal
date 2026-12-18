(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const D = global.OGGeoData;
  const C = D.C, CATS = D.CATS, NEI = D.NEI, ISO = D.ISO;
  const NATQ = global.OGNat.QUESTIONS;
  const CLQ = global.OGClimate.QUESTIONS;

  // Бонки Тоҷикистон (махсуси ин модул)
  const TJKQ = [
    {d:"easy",q:"Пойтахти Тоҷикистон кадом шаҳр аст?",
     opts:["Душанбе","Хуҷанд","Кӯлоб","Хоруғ"],correct:"Душанбе",
     expl:"Душанбе — пойтахт ва бузургтарин шаҳри Тоҷикистон."},
    {d:"easy",q:"Тоҷикистон дар кадом қитъа воқеъ аст?",
     opts:["Осиё","Аврупо","Африқо","Амрико"],correct:"Осиё",
     expl:"Тоҷикистон дар маркази Осиё воқеъ аст."},
    {d:"easy",q:"Вилояти Суғд дар кадом сӯи Тоҷикистон аст?",
     opts:["Шимол","Ҷануб","Шарқ","Ғарб"],correct:"Шимол",
     expl:"Вилояти Суғд шимоли кишварро ишғол мекунад; марказаш Хуҷанд."},
    {d:"easy",q:"Ноҳияи Зафаробод дар кадом вилоят аст?",
     opts:["Вилояти Суғд","Вилояти Хатлон","ВМКБ","НТҶ"],correct:"Вилояти Суғд",
     expl:"Зафаробод ноҳияи вилояти Суғд аст."},
    {d:"med",q:"Баландтарин нуқтаи Тоҷикистон:",
     opts:["Қуллаи Исмоили Сомонӣ","Эверест","Искандаркул","Варзоб"],correct:"Қуллаи Исмоили Сомонӣ",
     expl:"Қуллаи Сомонӣ — 7495 м — дар Помир воқеъ аст."},
    {d:"med",q:"Тоҷикистон бо чанд давлат ҳамсарҳад аст?",
     opts:["4","2","6","3"],correct:"4",
     expl:"Тоҷикистон бо Афғонистон, Ӯзбекистон, Қирғизистон ва Чин ҳамсарҳад аст."},
    {d:"med",q:"Маркази ВМКБ кадом шаҳр аст?",
     opts:["Хоруғ","Душанбе","Кӯлоб","Истаравшан"],correct:"Хоруғ",
     expl:"Хоруғ — маркази Вилояти Мухтори Кӯҳистони Бадахшон."},
    {d:"med",q:"Кӯли Искандаркул дар кадом минтақа аст?",
     opts:["Кӯҳҳои Фан (Суғд)","Помир","Хатлон","Душанбе"],correct:"Кӯҳҳои Фан (Суғд)",
     expl:"Искандаркул — кӯли машҳури кӯҳҳои Фан дар вилояти Суғд."},
    {d:"hard",q:"Дарёи Панҷ сарҳади Тоҷикистонро бо кадом кишвар ташкил медиҳад?",
     opts:["Афғонистон","Чин","Ӯзбекистон","Эрон"],correct:"Афғонистон",
     expl:"Панҷ дар сарҳади ҷанубии Тоҷикистон бо Афғонистон мегузарад."},
    {d:"hard",q:"Чӣ фоизи масоҳати Тоҷикистонро кӯҳҳо ишғол мекунанд?",
     opts:["~93%","~50%","~70%","~25%"],correct:"~93%",
     expl:"Тоҷикистон кишвари кӯҳӣ аст — 93% онро кӯҳҳо ташкил медиҳанд."},
    {d:"hard",q:"ВМКБ чӣ фоизи масоҳати кишварро ташкил медиҳад?",
     opts:["~45%","~10%","~25%","~60%"],correct:"~45%",
     expl:"ВМКБ 45% масоҳат дорад, вале аҳолиаш камтарин аст."},
    {d:"hard",q:"Маркази вилояти Хатлон кадом шаҳр аст?",
     opts:["Бохтар","Кӯлоб","Қурғонтеппа","Данғара"],correct:"Бохтар",
     expl:"Маркази Хатлон шаҳри Бохтар аст (Қурғонтеппаи собиқ)."}
  ];

  const state = { test: null, score: 0, streak: 0 };
  let shell = null;

  function rnd(a){ return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a){
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function poolIdx(diff){
    const lim = diff === "easy" ? 300 : (diff === "med" ? 60 : 0);
    const p = [];
    C.forEach(function(e, i){ if(e[4] >= lim) p.push(i); });
    return p;
  }

  // Генератори савол аз OGGeoData (мисли модули 07)
  function genWorld(diff){
    const kind = Math.random();
    const p = poolIdx(diff);
    const i = rnd(p);
    const e = C[i];
    const wrong3 = shuffle(p.filter(function(j){ return j !== i; })).slice(0, 3);
    if(kind < 0.3){
      return {q:"Пойтахти " + e[0] + " кадом аст?",
        opts:shuffle([e[1]].concat(wrong3.map(function(j){ return C[j][1]; }))),
        correct:e[1], expl:e[0] + " — пойтахт: " + e[1] + "."};
    }
    if(kind < 0.6){
      return {q:e[1] + " пойтахти кадом давлат аст?",
        opts:shuffle([e[0]].concat(wrong3.map(function(j){ return C[j][0]; }))),
        correct:e[0], expl:e[1] + " — пойтахти " + e[0] + " аст."};
    }
    if(kind < 0.8){
      return {q:D.flagEmoji(ISO[i]) + " — парчами кадом давлат аст?",
        opts:shuffle([e[0]].concat(wrong3.map(function(j){ return C[j][0]; }))),
        correct:e[0], expl:D.flagEmoji(ISO[i]) + " — парчами " + e[0] + " аст."};
    }
    const list = NEI[e[0]];
    if(list){
      const good = rnd(list);
      const bad3 = shuffle(C.filter(function(x){
        return x[0] !== e[0] && list.indexOf(x[0]) === -1; })).slice(0, 3);
      return {q:"Кадом давлат бо " + e[0] + " ҳамсарҳад аст?",
        opts:shuffle([good].concat(bad3.map(function(x){ return x[0]; }))),
        correct:good, expl:e[0] + " бо " + good + " ҳамсарҳад аст."};
    }
    return {q:e[0] + " дар кадом қитъа аст?",
      opts:shuffle([CATS[e[2]]].concat(
        shuffle(["as","eu","af","na","sa","oc"].filter(function(k){ return k !== e[2]; })
          .map(function(k){ return CATS[k]; })).slice(0, 3))),
      correct:CATS[e[2]], expl:e[0] + " дар " + CATS[e[2]] + " аст."};
  }

  function filtered(bank, diff){
    if(diff === "easy") return bank.filter(function(q){ return q.d !== "hard"; });
    if(diff === "med") return bank.filter(function(q){ return true; });
    return bank.slice();
  }

  const TESTS = [
    {id:"jahon", em:"🌍", t:"Ҷаҳон", d:"Давлатҳо, пойтахтҳо, парчамҳо, ҳамсарҳадон — 10 савол",
     rounds:10, gen:function(diff){
       const qs = [], seen = {};
       let g = 0;
       while(qs.length < 10 && g++ < 500){
         const q = genWorld(diff);
         if(!seen[q.q]){ seen[q.q] = 1; qs.push(q); }
       }
       return qs;
     }},
    {id:"tabiiy", em:"🌋", t:"Табиӣ ва иқлим", d:"Сохтори Замин, об, уқёнусҳо, кӯҳҳо, иқлим — 10 савол",
     rounds:10, gen:function(diff){
       return shuffle(filtered(NATQ.concat(CLQ), diff)).slice(0, 10);
     }},
    {id:"tjk", em:"🇹🇯", t:"Тоҷикистон", d:"Вилоятҳо, ноҳияҳо, дарёҳо ва кӯҳҳои Ватан — 10 савол",
     rounds:10, gen:function(diff){
       return shuffle(filtered(TJKQ, diff)).slice(0, 10);
     }},
    {id:"final", em:"🏆", t:"Имтиҳони ҷамъбастӣ", d:"15 савол аз ҲАМА мавзӯъҳо — сангинтарин!", gold:true,
     rounds:15, gen:function(diff){
       const statics = shuffle(filtered(NATQ.concat(CLQ).concat(TJKQ), diff)).slice(0, 8);
       const gens = [], seen = {};
       let g = 0;
       while(gens.length < 7 && g++ < 400){
         const q = genWorld(diff);
         if(!seen[q.q]){ seen[q.q] = 1; gens.push(q); }
       }
       return shuffle(statics.concat(gens));
     }}
  ];

  // ---------- Меню ----------
  function renderMenu(){
    const g = $("tsGrid");
    TESTS.forEach(function(t){
      const c = document.createElement("div");
      c.className = "ts-card" + (t.gold ? " gold" : "");
      c.innerHTML = '<div class="em">' + t.em + '</div><b>' + t.t + '</b><span>' + t.d + '</span>';
      c.addEventListener("click", function(){
        global.OGAudio.click();
        startTest(t);
      });
      g.appendChild(c);
    });
  }

  function startTest(t){
    state.test = t;
    state.score = 0; state.streak = 0;
    $("tsScore").textContent = "Хол: 0";
    $("tsStreak").textContent = "🔥 0";
    $("tsMenu").style.display = "none";
    $("tsQuiz").style.display = "";
    $("tsStatus").textContent = t.em + " " + t.t;
    const st = shell.getState();
    const qs = t.gen(st.diff);
    global.OGQuiz.create({
      questions: qs,
      prog: $("tsRound"),
      q: $("tsQuestion"),
      opts: $("tsAnswers"),
      feedback: function(ok, expl){
        if(ok){ state.streak++; state.score += 10 + Math.min(5, state.streak); }
        else { state.streak = 0; }
        $("tsScore").textContent = "Хол: " + state.score;
        $("tsStreak").textContent = "🔥 " + state.streak;
        feedback((ok ? "Дуруст! " : "Нодуруст. ") + (expl || ""));
      },
      onDone: function(res){ endTest(res, t); }
    });
  }

  function endTest(res, t){
    $("tsQuiz").style.display = "none";
    $("tsMenu").style.display = "";
    $("tsStatus").textContent = "✅ Интихоби тест";
    $("tsRound").textContent = "Интихоби тест";
    shell.finish({
      topic: "Тест: " + t.t,
      total: res.total,
      correct: res.correct,
      wrong: res.wrong,
      score: state.score,
      won: res.correct >= Math.ceil(res.total * 0.6)
    });
  }

  function feedback(msg){ $("tsFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    renderMenu();
    $("tsBack").addEventListener("click", function(){
      global.OGAudio.click();
      $("tsQuiz").style.display = "none";
      $("tsMenu").style.display = "";
      $("tsStatus").textContent = "✅ Омода аст";
      $("tsRound").textContent = "Интихоби тест";
    });

    shell = global.OGLabShell.init({
      gameId: "testho",
      title: "Тестҳо ва викторинаҳо",
      emoji: "✅",
      minGrade: 3, maxGrade: 11,
      onStart: function(){
        $("tsQuiz").style.display = "none";
        $("tsMenu").style.display = "";
        $("tsRound").textContent = "Интихоби тест";
      },
      onPause: function(paused){
        feedback(paused ? "Тест боздошта шуд." : "Идома!");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
