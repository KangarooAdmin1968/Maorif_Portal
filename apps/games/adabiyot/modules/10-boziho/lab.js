(function(){
  "use strict";

  // Асар ↔ муаллиф
  const WORKS = [
    { w:"Шоҳнома", a:"Абулқосим Фирдавсӣ", d:"Достони миллии форсизабонон — таърихи Эрону Тоҷикистон." },
    { w:"Ёддоштҳо", a:"Садриддин Айнӣ", d:"Автобиография дар бораи кӯдакӣ ва ҷамъияти Осиёи Марказӣ." },
    { w:"Гулистон", a:"Саъдии Шерозӣ", d:"Ҳикоятҳо ва суханони ахлоқӣ аз устоди шарқӣ." },
    { w:"Маснавии маънавӣ", a:"Ҷалолуддини Балхӣ", d:"Шаш ҷилди ҳикматҳои ирфонӣ." },
    { w:"Ромео ва Ҷулетта", a:"Уилям Шекспир", d:"Трагедияи ишқ аз драматурги англисӣ." },
    { w:"Дон Кихот", a:"Мигел де Сервантес", d:"Ҳаҷвияи аскари орзуманд — аввалин романи муосир." },
    { w:"Ҷанг ва сулҳ", a:"Лев Толстой", d:"Романи бузурги таърихӣ дар бораи ҷанги 1812." },
    { w:"Ҷиноят ва ҷазо", a:"Фёдор Достоевский", d:"Таҳлили равонии ҷинояткор ва ҷазои ӯ." },
    { w:"Шоҳзодаи хурд", a:"Антуан де Сент-Экзюпери", d:"Афсонаи фалсафӣ дар бораи дӯстӣ ва мисолият." },
    { w:"Ҳасани аробакаш", a:"Мирзо Турсунзода", d:"Ҳикояти марди меҳнатдӯст — қиссаи тоҷик." },
    { w:"Сафари Гулливер", a:"Ҷонатан Свифт", d:"Сафар ба кишвари лилипутҳо ва девҳо." },
    { w:"Саёҳати Том Сойер", a:"Марк Твен", d:"Саргузаштҳои писари зирак дар Миссисипӣ." },
    { w:"Ҳамса", a:"Алишер Навоӣ", d:"Панҷ маснавии машҳури шарқӣ." },
    { w:"Оливер Твист", a:"Чарлз Диккенс", d:"Ҳикояти кӯдаки ятим дар Лондон." },
    { w:"20 000 льё дар зери об", a:"Жюл Верн", d:"Сафари капитан Немо дар зери уқёнус." },
    { w:"Гитанҷалӣ", a:"Рабиндранат Тагор", d:"Маҷмӯаи шеърҳо — Нобели 1913." },
    { w:"Одаму хок", a:"Лоиқ Шералӣ", d:"Шеърҳои маъруфи шоири халқӣ." },
    { w:"Ватанам", a:"Бозор Собир", d:"Шеъри ватандӯстии машҳур." }
  ];

  const HEROS = [
    { h:"Том Сойер", w:"Саёҳати Том Сойер" },
    { h:"Оливер Твист", w:"Оливер Твист" },
    { h:"Гулливер", w:"Сафари Гулливер" },
    { h:"Дон Кихот", w:"Дон Кихот" },
    { h:"Ҳасан", w:"Ҳасани аробакаш" },
    { h:"Шоҳзодаи хурд", w:"Шоҳзодаи хурд" },
    { h:"Ҳамлет", w:"Пьесаҳои Шекспир" },
    { h:"Капитан Немо", w:"20 000 льё дар зери об" }
  ];

  const QUOTES = [
    { q:"Бӯйи ҷӯйи мӯлиян ояд ҳамӣ, ёди ёри меҳрубон ояд ҳамӣ.", a:"Рӯдакӣ" },
    { q:"Банӣ одам аъзои якдигаранд.", a:"Саъдии Шерозӣ" },
    { q:"Ҳаст ё нест — ин аст савол.", a:"Уилям Шекспир" },
    { q:"Бишнав аз най чун ҳикоят мекунад.", a:"Ҷалолуддини Балхӣ" },
    { q:"Ватанам! Ватанам! Заминам, осмонам!", a:"Бозор Собир" },
    { q:"Шахс танҳо бо дил фаҳмо мешавад.", a:"Сент-Экзюпери" },
    { q:"Диёри арҷманд, ба сар боди қувватӣ.", a:"Гулназар Келдӣ" }
  ];

  const GAMES = [
    { id:"author", emoji:"✍️", n:"Муаллифро ёб",   d:"Асар → муаллиф" },
    { id:"work",   emoji:"📖", n:"Асарро шинос",   d:"Тавсиф → асар" },
    { id:"hero",   emoji:"🦸", n:"Қаҳрамон кист?", d:"Қаҳрамон → асар" },
    { id:"quote",  emoji:"💬", n:"Кӣ гуфтааст?",   d:"Иқтибос → муаллиф" }
  ];

  const shell = OALabShell.init({
    title: "Бозиҳои адабӣ", emoji: "🎮",
    gameId: "boziho",
    minGrade: 3, maxGrade: 11
  });

  const fb = document.getElementById("gmFeedback");

  function makeQuestions(g){
    if(g === "author"){
      return OAQuiz.shuffle(WORKS.slice()).slice(0,8).map(x => ({
        q:`«${x.w}» — муаллифаш кист?`,
        correct:x.a,
        wrong:OAQuiz.shuffle(WORKS.filter(y => y.a !== x.a)).slice(0,3).map(y => y.a),
        expl:`«${x.w}» — асари ${x.a}.`
      }));
    }
    if(g === "work"){
      return OAQuiz.shuffle(WORKS.slice()).slice(0,8).map(x => ({
        q:`${x.d} — ин кадом асар аст?`,
        correct:x.w,
        wrong:OAQuiz.shuffle(WORKS.filter(y => y.w !== x.w)).slice(0,3).map(y => y.w),
        expl:`${x.d} — «${x.w}» аз ${x.a}.`
      }));
    }
    if(g === "hero"){
      return OAQuiz.shuffle(HEROS.slice()).slice(0,8).map(x => ({
        q:`${x.h} — қаҳрамони кадом асар аст?`,
        correct:x.w,
        wrong:OAQuiz.shuffle(HEROS.filter(y => y.w !== x.w)).slice(0,3).map(y => y.w),
        expl:`${x.h} — қаҳрамони «${x.w}».`
      }));
    }
    if(g === "quote"){
      return OAQuiz.shuffle(QUOTES.slice()).slice(0,7).map(x => ({
        q:`«${x.q}» — кӣ гуфтааст?`,
        correct:x.a,
        wrong:OAQuiz.shuffle(QUOTES.filter(y => y.a !== x.a)).slice(0,3).map(y => y.a),
        expl:`Соҳиби ин сухан — ${x.a}.`
      }));
    }
    return [];
  }

  function play(g){
    const qs = makeQuestions(g);
    document.getElementById("gmMenuCard").style.display = "none";
    document.getElementById("gmPlayCard").style.display = "block";
    let i = 0, correct = 0, wrong = 0;
    function show(){
      const item = qs[i];
      document.getElementById("gmProg").textContent = `Савол: ${i+1} / ${qs.length}`;
      document.getElementById("gmQ").textContent = item.q;
      const box = document.getElementById("gmOpts");
      box.innerHTML = "";
      OAQuiz.optsWith(item.correct, item.wrong).forEach(o => {
        const b = document.createElement("button");
        b.className = "oas-opt";
        b.textContent = o;
        b.onclick = () => {
          box.querySelectorAll(".oas-opt").forEach(x => x.disabled = true);
          const ok = o === item.correct;
          b.classList.add(ok ? "ok" : "no");
          if(!ok) box.querySelectorAll(".oas-opt").forEach(x => { if(x.textContent===item.correct) x.classList.add("ok"); });
          if(ok){ correct++; OAAudio.good(); } else { wrong++; OAAudio.wrong(); }
          fb.className = "oas-feedback " + (ok ? "good" : "bad");
          fb.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + item.expl;
          setTimeout(() => {
            i++;
            if(i < qs.length) show();
            else shell.finish({ total:qs.length, correct, wrong, score:correct*10, topic:g });
          }, ok ? 1100 : 2200);
        };
        box.appendChild(b);
      });
    }
    show();
  }

  function renderMenu(){
    const box = document.getElementById("gmMenu");
    box.innerHTML = "";
    GAMES.forEach(g => {
      const el = document.createElement("div");
      el.className = "gm-card";
      el.innerHTML = `<div class="gm-em">${g.emoji}</div><div class="gm-nm">${g.n}</div><div class="gm-ds">${g.d}</div>`;
      el.onclick = () => { OAAudio.click(); play(g.id); };
      box.appendChild(el);
    });
  }

  document.getElementById("gmBackBtn").onclick = () => {
    document.getElementById("gmMenuCard").style.display = "";
    document.getElementById("gmPlayCard").style.display = "none";
    fb.className = "oas-feedback";
    fb.textContent = "Бозии дилхоҳро интихоб кунед!";
  };

  if(shell.ctx.g && GAMES.some(g => g.id === shell.ctx.g)){
    play(shell.ctx.g);
  } else {
    renderMenu();
  }
})();
