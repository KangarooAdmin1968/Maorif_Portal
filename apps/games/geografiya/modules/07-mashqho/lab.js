(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const D = global.OGGeoData;
  const C = D.C, CATS = D.CATS, NEI = D.NEI, ISO = D.ISO, IDX = D.IDX;

  const ROUNDS = 10;
  const state = { ex: null, score: 0, streak: 0, playing: false };
  let shell = null;

  function rnd(a){ return a[Math.floor(Math.random() * a.length)]; }
  function shuffle(a){
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function pick(n, arr){
    return shuffle(arr.slice()).slice(0, n);
  }
  function poolIdx(diff){
    const lim = diff === "easy" ? 300 : (diff === "med" ? 60 : 0);
    const p = [];
    C.forEach(function(e, i){ if(e[4] >= lim) p.push(i); });
    return p;
  }
  function wrongIdx(correctI, diff, n){
    const p = poolIdx(diff).filter(function(i){ return i !== correctI; });
    return pick(n, p);
  }

  // ---------- Генераторҳои савол ----------
  const EXS = [
    {
      id: "cap", em: "🏛️", t: "Пойтахтҳо",
      d: "Давлат → пойтахт ва баръакс",
      gen: function(diff){
        const i = rnd(poolIdx(diff));
        const e = C[i];
        if(Math.random() < 0.5){
          const wrongs = wrongIdx(i, diff, 3).map(function(j){ return C[j][1]; });
          return {
            q: "Пойтахти " + e[0] + " кадом аст?",
            opts: shuffle([e[1]].concat(wrongs)),
            correct: e[1],
            expl: e[0] + " — пойтахт: " + e[1] + " (" + CATS[e[2]] + ")."
          };
        }
        const wrongs = wrongIdx(i, diff, 3).map(function(j){ return C[j][0]; });
        return {
          q: e[1] + " пойтахти кадом давлат аст?",
          opts: shuffle([e[0]].concat(wrongs)),
          correct: e[0],
          expl: e[1] + " — пойтахти " + e[0] + " аст."
        };
      }
    },
    {
      id: "flag", em: "🚩", t: "Парчамҳо",
      d: "Парчамро бинед — давлатро гӯед",
      gen: function(diff){
        const i = rnd(poolIdx(diff));
        const e = C[i];
        const wrongs = wrongIdx(i, diff, 3).map(function(j){ return C[j][0]; });
        return {
          q: D.flagEmoji(ISO[i]) + " — парчами кадом давлат аст?",
          opts: shuffle([e[0]].concat(wrongs)),
          correct: e[0],
          expl: D.flagEmoji(ISO[i]) + " — парчами " + e[0] + " (пойтахт: " + e[1] + ")."
        };
      }
    },
    {
      id: "nei", em: "🤝", t: "Ҳамсарҳадон",
      d: "Ҳамсарҳадро ёбед ё рад кунед",
      gen: function(diff){
        const withNei = poolIdx(diff).filter(function(i){ return NEI[C[i][0]]; });
        const i = rnd(withNei);
        const e = C[i];
        const list = NEI[e[0]];
        if(Math.random() < 0.55){
          const good = rnd(list);
          const wrongs = pick(3, C.filter(function(x){
            return x[0] !== e[0] && list.indexOf(x[0]) === -1;
          })).map(function(x){ return x[0]; });
          return {
            q: "Кадом давлат бо " + e[0] + " ҳамсарҳад аст?",
            opts: shuffle([good].concat(wrongs)),
            correct: good,
            expl: e[0] + " бо " + good + " ҳамсарҳад аст."
          };
        }
        const bad = rnd(list);
        const goods = pick(3, list.filter(function(x){ return x !== bad; }).concat(
          C.filter(function(x){ return list.indexOf(x[0]) !== -1 && x[0] !== bad; })));
        const uniqGoods = [];
        goods.forEach(function(g){ if(uniqGoods.indexOf(g) === -1 && g !== bad) uniqGoods.push(g); });
        return {
          q: "Кадом давлат бо " + e[0] + " ҳамсарҳад НЕСТ?",
          opts: shuffle([bad].concat(uniqGoods.slice(0, 3))),
          correct: bad,
          expl: bad + " бо " + e[0] + " ҳамсарҳад нест."
        };
      }
    },
    {
      id: "big", em: "📏", t: "Калонтар ва аҳолитарин",
      d: "Муқоисаи масоҳат ва аҳолӣ",
      gen: function(diff){
        const p = pick(4, poolIdx(diff));
        const isArea = Math.random() < 0.5;
        const idx = isArea ? 4 : 3;
        const unit = isArea ? "ҳаз. км²" : "млн";
        let best = p[0];
        p.forEach(function(i){ if(C[i][idx] > C[best][idx]) best = i; });
        const e = C[best];
        return {
          q: (isArea ? "Кадом давлат аз рӯи масоҳат калонтар аст?" :
               "Кадом давлат аз рӯи аҳолӣ бештар аст?"),
          opts: shuffle(p.map(function(i){ return C[i][0]; })),
          correct: e[0],
          expl: e[0] + " — ≈" + e[idx] + " " + unit +
            (isArea ? "" : " нафар") + "."
        };
      }
    }
  ];

  // ---------- Меню ----------
  function renderMenu(){
    const g = $("mqGrid");
    EXS.forEach(function(ex){
      const c = document.createElement("div");
      c.className = "mq-card";
      c.innerHTML = '<div class="em">' + ex.em + '</div><b>' + ex.t + '</b><span>' + ex.d + '</span>';
      c.addEventListener("click", function(){
        global.OGAudio.click();
        startEx(ex);
      });
      g.appendChild(c);
    });
  }

  function startEx(ex){
    state.ex = ex;
    state.score = 0; state.streak = 0;
    state.playing = true;
    $("mqScore").textContent = "Хол: 0";
    $("mqStreak").textContent = "🔥 0";
    $("mqMenu").style.display = "none";
    $("mqQuiz").style.display = "";
    $("mqStatus").textContent = ex.em + " " + ex.t;
    const st = shell.getState();
    const qs = [];
    const seen = {};
    let guard = 0;
    while(qs.length < ROUNDS && guard++ < 400){
      const q = ex.gen(st.diff);
      if(!seen[q.q]){ seen[q.q] = 1; qs.push(q); }
    }
    global.OGQuiz.create({
      questions: qs,
      prog: $("mqRound"),
      q: $("mqQuestion"),
      opts: $("mqAnswers"),
      feedback: function(ok, expl){
        if(ok){ state.streak++; state.score += 10 + Math.min(5, state.streak); }
        else { state.streak = 0; }
        $("mqScore").textContent = "Хол: " + state.score;
        $("mqStreak").textContent = "🔥 " + state.streak;
        feedback((ok ? "Дуруст! " : "Нодуруст. ") + (expl || ""));
      },
      onDone: function(res){ endEx(res, ex); }
    });
  }

  function endEx(res, ex){
    state.playing = false;
    $("mqQuiz").style.display = "none";
    $("mqMenu").style.display = "";
    $("mqStatus").textContent = "🎯 Интихоби машқ";
    $("mqRound").textContent = "Интихоби машқ";
    shell.finish({
      topic: "Машқ: " + ex.t,
      total: res.total,
      correct: res.correct,
      wrong: res.wrong,
      score: state.score,
      won: res.correct >= Math.ceil(res.total * 0.6)
    });
  }

  function feedback(msg){ $("mqFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    renderMenu();

    $("mqBack").addEventListener("click", function(){
      global.OGAudio.click();
      state.playing = false;
      $("mqQuiz").style.display = "none";
      $("mqMenu").style.display = "";
      $("mqStatus").textContent = "🎯 Омода аст";
      $("mqRound").textContent = "Интихоби машқ";
    });

    shell = global.OGLabShell.init({
      gameId: "mashqho",
      title: "Машқҳо ва бозиҳои таълимӣ",
      emoji: "🎯",
      minGrade: 2, maxGrade: 11,
      onStart: function(){
        // restart = ба меню баргаштан
        state.playing = false;
        $("mqQuiz").style.display = "none";
        $("mqMenu").style.display = "";
        $("mqRound").textContent = "Интихоби машқ";
      },
      onPause: function(paused){
        feedback(paused ? "Машқ боздошта шуд." : "Идома!");
      }
    });
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
