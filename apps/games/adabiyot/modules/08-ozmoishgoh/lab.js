(function(){
  "use strict";

  const shell = OALabShell.init({
    title: "Озмоишгоҳи адабӣ", emoji: "🔬",
    gameId: "ozmoishgoh",
    minGrade: 3, maxGrade: 11
  });

  const body = () => document.getElementById("lbGameBody");
  const fb = document.getElementById("lbFeedback");
  const checkBtn = document.getElementById("lbCheckBtn");

  const MENU = [
    { id:"structure", emoji:"🧩", n:"Сохтори асар",      d:"Қисмҳоро аз муқаддима то анҷом гузор" },
    { id:"blank",     emoji:"✏️", n:"Ҷойи холиро пур кун", d:"Калимаи гумшударо интихоб кун" },
    { id:"order",     emoji:"🔀", n:"Ҷумлаҳоро ба тартиб гузор", d:"Ҳикояро дуруст соз" },
    { id:"words",     emoji:"📖", n:"Калимаҳои бадеӣ",   d:"Маънои маҷозро муайян кун" },
    { id:"poem",      emoji:"🎤", n:"Таҳлили шеър",      d:"Мавзӯъ, ғоя ва эҳсосотро ёб" },
    { id:"hero",      emoji:"🦸", n:"Қаҳрамонро таҳлил кун", d:"Хислат ва рафторро муайян кун" }
  ];

  // ─── Машқи 1: Сохтори асар ───
  const STRUCTURE_OK = ["Муқаддима","Оғоз","Инкишофи воқеа","Авҷи воқеа","Анҷом"];
  function exStructure(){
    const items = OAQuiz.shuffle(STRUCTURE_OK.slice());
    body().innerHTML = `<p style="font-size:14px;margin-bottom:8px;">Қисмҳои асарро <strong>бо тартиби дуруст</strong> пахш кунед (аз муқаддима то анҷом):</p><div class="lb-items" id="lbItems"></div>`;
    const picked = [];
    const box = document.getElementById("lbItems");
    items.forEach(x => {
      const el = document.createElement("div");
      el.className = "lb-it";
      el.innerHTML = `<span class="num"></span>${x}`;
      el.onclick = () => {
        if(picked.includes(x)) return;
        picked.push(x);
        el.classList.add("picked");
        el.querySelector(".num").textContent = picked.length + ". ";
        OAAudio.pop(2);
        if(picked.length === items.length){
          const ok = picked.every((v,i) => v === STRUCTURE_OK[i]);
          if(ok){
            fb.className = "oas-feedback good";
            fb.textContent = "✅ Офарин! Сохтори асар дуруст: муқаддима → оғоз → инкишоф → авҷ → анҷом.";
            shell.finish({ total:5, correct:5, wrong:0, score:50, topic:"structure" });
          } else {
            fb.className = "oas-feedback bad";
            fb.textContent = "❌ Тартиб нодуруст аст. Дуруст: " + STRUCTURE_OK.join(" → ");
            shell.finish({ total:5, correct:picked.filter((v,i)=>v===STRUCTURE_OK[i]).length, wrong:5-picked.filter((v,i)=>v===STRUCTURE_OK[i]).length, score:picked.filter((v,i)=>v===STRUCTURE_OK[i]).length*8, topic:"structure" });
          }
        }
      };
      box.appendChild(el);
    });
    fb.textContent = "Қисмҳоро якбора пахш кунед — тартиб муҳим аст!";
  }

  // ─── Машқи 2: Ҷойи холӣ ───
  const BLANKS = [
    { pre:"Рӯдакӣ ", post:" шудааст ва дар дарбори Сомониён машҳур шуд.", w:"набиино", opts:["набиино","саҳроӣ","доно","сарбоз"], ok:0,
      expl:"Рӯдакӣ тақрибан набиино (кур) буд — ин факти маъруфи таърихӣ аст." },
    { pre:"«Шоҳнома»-и Фирдавсӣ тақрибан ", post:" байт дорад.", w:"50 000", opts:["500","5 000","50 000","500 000"], ok:2,
      expl:"«Шоҳнома» бузургтарин достони ҷаҳон аст." },
    { pre:"Айнӣ дар асараш ҳаёти ", post:"-ро тасвир кард.", w:"худаш", opts:["шоҳон","худаш","девҳо","саёҳон"], ok:1,
      expl:"«Ёддоштҳо» автобиография аст — ҳаёти худаш." }
  ];
  function exBlank(){
    const b = OAQuiz.shuffle(BLANKS.slice())[0];
    const opts = OAQuiz.shuffle(b.opts.slice());
    body().innerHTML = `
      <div class="lb-sentence">${b.pre}<span class="lb-blank" id="lbBlank">______</span>${b.post}</div>
      <div class="lb-wordbank" id="lbWb"></div>`;
    const blank = document.getElementById("lbBlank");
    const wb = document.getElementById("lbWb");
    opts.forEach(o => {
      const el = document.createElement("button");
      el.className = "lb-wb";
      el.textContent = o;
      el.onclick = () => {
        blank.textContent = o;
        el.classList.add("used");
        OAAudio.pop(2);
        const ok = o === b.opts[b.ok];
        fb.className = "oas-feedback " + (ok ? "good" : "bad");
        fb.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст — ҷавоб: «" + b.opts[b.ok] + "». ") + b.expl;
        wb.querySelectorAll(".lb-wb").forEach(x => x.classList.add("used"));
        shell.finish({ total:1, correct: ok?1:0, wrong: ok?0:1, score: ok?20:0, topic:"blank" });
      };
      wb.appendChild(el);
    });
    fb.textContent = "Калимаи мувофиқро аз бонк интихоб кунед.";
  }

  // ─── Машқи 3: Ҷумлаҳоро ба тартиб ───
  const STORY = [
    "Субҳи бароҳат писар ба мактаб рафт.",
    "Дар роҳ ӯ китоби кӯҳнаеро ёфт, ки дар ҳоиза афтода буд.",
    "Ӯ китобро тоза кард ва дар ранги худ гузошт.",
    "Дар мактаб ӯ китобро омӯзгор нишон дод ва ҳарду дар бораи муаллифаш гап заданд.",
    "Писар фаҳмид: китоби ёфтшуда ганҷест, ки ҳеҷ кас намедонад."
  ];
  function exOrder(){
    const items = OAQuiz.shuffle(STORY.map((s,i)=>({s,i})));
    body().innerHTML = `<p style="font-size:14px;margin-bottom:8px;">Ҷумлаҳои ҳикояро <strong>бо тартиб</strong> пахш кунед:</p><div class="lb-items" id="lbItems"></div>`;
    const picked = [];
    const box = document.getElementById("lbItems");
    items.forEach(it => {
      const el = document.createElement("div");
      el.className = "lb-it";
      el.innerHTML = `<span class="num"></span>${it.s}`;
      el.onclick = () => {
        if(picked.includes(it)) return;
        picked.push(it);
        el.classList.add("picked");
        el.querySelector(".num").textContent = picked.length + ". ";
        OAAudio.pop(2);
        if(picked.length === items.length){
          const okCount = picked.filter((v,i) => v.i === i).length;
          if(okCount === items.length){
            fb.className = "oas-feedback good";
            fb.textContent = "✅ Ҳикоя дуруст сохта шуд!";
            shell.finish({ total:5, correct:5, wrong:0, score:50, topic:"order" });
          } else {
            fb.className = "oas-feedback bad";
            fb.textContent = `❌ ${okCount} аз 5 ҷой дуруст. Такрор кунед!`;
            shell.finish({ total:5, correct:okCount, wrong:5-okCount, score:okCount*8, topic:"order" });
          }
        }
      };
      box.appendChild(el);
    });
    fb.textContent = "Ҷумлаҳоро бо тартиби воқеа пахш кунед.";
  }

  // ─── Машқи 4: Калимаҳои бадеӣ ───
  const WORDS = [
    { w:"Рӯдакӣ 'модарӣ май'-ро чӣ мегӯяд?", hint:"Маҷоз", correct:"Ишқ ба Ватан / ҳусни кӯҳсор", wrong:["Шароби асли","Об","Нон"], expl:"«Модарӣ май» маҷозан ишқ ва ҳуснро ифода мекунад." },
    { w:"«Бӯйи ҷӯйи мӯлиян» — ҷӯй чист?", hint:"Луғат", correct:"Ҷӯйбор / чашма", wrong:["Кӯҳ","Роҳ","Дарё"], expl:"Ҷӯй — ҷӯйбори хурд, маънии маҳаллӣ." },
    { w:"«Дил месӯзад» чӣ маъно дорад?", hint:"Маҷоз", correct:"Эҳсосоти қувват (ишқ/алам)", wrong:["Оташ воқеӣ","Касалӣ","Ғусса"], expl:"Сӯхтани дил — маҷоз барои эҳсоси қувват." },
    { w:"«Банӣ одам аъзои якдигаранд» — Саъдӣ чӣ мегӯяд?", hint:"Ғоя", correct:"Ҳама инсонҳо якҷояанд", wrong:["Ҷисмони яксон","Танҳо оила","Танҳо дӯстон"], expl:"Саъдӣ якдигарфаҳмӣ ва ҳамдилиро мегӯяд." }
  ];
  function exWords(){
    const item = OAQuiz.shuffle(WORDS.slice())[0];
    body().innerHTML = `
      <div class="lb-sentence"><strong>Савол (${item.hint}):</strong> ${item.w}</div>
      <div class="oas-opt-grid" id="lbOpts"></div>`;
    const box = document.getElementById("lbOpts");
    OAQuiz.optsWith(item.correct, item.wrong).forEach(o => {
      const el = document.createElement("button");
      el.className = "oas-opt";
      el.textContent = o;
      el.onclick = () => {
        box.querySelectorAll(".oas-opt").forEach(x => x.disabled = true);
        const ok = o === item.correct;
        el.classList.add(ok ? "ok" : "no");
        if(!ok) box.querySelectorAll(".oas-opt").forEach(x => { if(x.textContent===item.correct) x.classList.add("ok"); });
        fb.className = "oas-feedback " + (ok ? "good" : "bad");
        fb.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + item.expl;
        shell.finish({ total:1, correct: ok?1:0, wrong: ok?0:1, score: ok?20:0, topic:"words" });
      };
      box.appendChild(el);
    });
    fb.textContent = "Маънои мувофиқро интихоб кунед.";
  }

  // ─── Машқи 5: Таҳлили шеър ───
  const POEM_ANAL = [
    { q:"Дар «Бӯйи ҷӯйи мӯлиян» Рӯдакӣ дар бораи чӣ мегӯяд?", correct:"Ёди Ватан ва ёри меҳрубон", wrong:["Ҷанг","Пул","Бародарон"], expl:"Шеър дар бораи ёди зодгоҳ ва ишқ аст." },
    { q:"«Банӣ одам»-и Саъдӣ чӣ ғоя дорад?", correct:"Ҳама инсонҳо якҷояанд ва ҳамдиланд", wrong:["Ҷанг кӯбӣ аст","Ҳар кас танҳост","Пул муҳим аст"], expl:"Ғоя: ҳамдигарфаҳмӣ ва якдигарпӯшӣ." },
    { q:"Қофия дар шеър чист?", correct:"Ҳамоҳангии овозҳои охири мисраъ", wrong:["Номи шоир","Андозаи ҳарф","Ҷои холӣ"], expl:"Қофия — ҳамоҳангии овозҳо дар охири мисраъҳо." },
    { q:"«Бишнав аз най чун ҳикоят мекунад» — най чӣ рамз аст?", correct:"Ҷудоӣ ва ёди асос", wrong:["Мусиқӣ","Хоб","Об"], expl:"Най — рамзи ҷудоӣ аз манбаъ." }
  ];
  function exPoem(){
    const item = OAQuiz.shuffle(POEM_ANAL.slice())[0];
    body().innerHTML = `<div class="lb-sentence">${item.q}</div><div class="oas-opt-grid" id="lbOpts"></div>`;
    const box = document.getElementById("lbOpts");
    OAQuiz.optsWith(item.correct, item.wrong).forEach(o => {
      const el = document.createElement("button");
      el.className = "oas-opt";
      el.textContent = o;
      el.onclick = () => {
        box.querySelectorAll(".oas-opt").forEach(x => x.disabled = true);
        const ok = o === item.correct;
        el.classList.add(ok ? "ok" : "no");
        if(!ok) box.querySelectorAll(".oas-opt").forEach(x => { if(x.textContent===item.correct) x.classList.add("ok"); });
        fb.className = "oas-feedback " + (ok ? "good" : "bad");
        fb.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + item.expl;
        shell.finish({ total:1, correct: ok?1:0, wrong: ok?0:1, score: ok?20:0, topic:"poem" });
      };
      box.appendChild(el);
    });
    fb.textContent = "Таҳлил кунед ва ҷавобро интихоб кунед.";
  }

  // ─── Машқи 6: Қаҳрамонро таҳлил кун ───
  const HEROS = [
    { q:"Том Сойер аз кадом китоб аст?", correct:"«Саёҳати Том Сойер» (Марк Твен)", wrong:["«Оливер Твист»","«Дон Кихот»","«Ҳамлет»"], expl:"Том Сойер қаҳрамони Марк Твен аст." },
    { q:"Ҳасан аз «Ҳасани аробакаш» чӣ хислат дорад?", correct:"Меҳнатдӯст ва сабркунанда", wrong:["Танбал","Ғурурнок","Ғариб"], expl:"Ҳасан марди меҳнатдӯст аст." },
    { q:"Дон Кихот чӣ гуна шахс аст?", correct:"Орзуманд ва фариштамонанд", wrong:["Ҳақиқатпарвар","Танбал","Ҷоҳил"], expl:"Дон Кихот орзуҳои бузург дорад, вале аз воқеият дур аст." },
    { q:"Оливер Твист дар куҷо зиндагӣ мекунад?", correct:"Лондон", wrong:["Порис","Маскав","Ню-Йорк"], expl:"Оливер кӯдаки ятим дар Лондони асри XIX аст." },
    { q:"Ҳамлет аз кадом асар аст?", correct:"Пьесаи Шекспир", wrong:["Роман","Ҳикоя","Достон"], expl:"«Ҳамлет» пьесаи машҳури Шекспир аст." }
  ];
  function exHero(){
    const item = OAQuiz.shuffle(HEROS.slice())[0];
    body().innerHTML = `<div class="lb-sentence">${item.q}</div><div class="oas-opt-grid" id="lbOpts"></div>`;
    const box = document.getElementById("lbOpts");
    OAQuiz.optsWith(item.correct, item.wrong).forEach(o => {
      const el = document.createElement("button");
      el.className = "oas-opt";
      el.textContent = o;
      el.onclick = () => {
        box.querySelectorAll(".oas-opt").forEach(x => x.disabled = true);
        const ok = o === item.correct;
        el.classList.add(ok ? "ok" : "no");
        if(!ok) box.querySelectorAll(".oas-opt").forEach(x => { if(x.textContent===item.correct) x.classList.add("ok"); });
        fb.className = "oas-feedback " + (ok ? "good" : "bad");
        fb.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + item.expl;
        shell.finish({ total:1, correct: ok?1:0, wrong: ok?0:1, score: ok?20:0, topic:"hero" });
      };
      box.appendChild(el);
    });
    fb.textContent = "Қаҳрамон ва хислаташро таҳлил кунед.";
  }

  const EXES = { structure: exStructure, blank: exBlank, order: exOrder, words: exWords, poem: exPoem, hero: exHero };

  function renderMenu(){
    const box = document.getElementById("lbMenu");
    box.innerHTML = "";
    MENU.forEach(m => {
      const el = document.createElement("div");
      el.className = "lb-mcard";
      el.innerHTML = `<div class="lb-mem">${m.emoji}</div><div class="lb-mn">${m.n}</div><div class="lb-md">${m.d}</div>`;
      el.onclick = () => { OAAudio.click(); openEx(m); };
      box.appendChild(el);
    });
  }

  function openEx(m){
    document.getElementById("lbMenuCard").style.display = "none";
    document.getElementById("lbTheory").style.display = "none";
    document.getElementById("lbGameCard").style.display = "block";
    document.getElementById("lbGameTitle").textContent = m.emoji + " " + m.n;
    fb.className = "oas-feedback";
    EXES[m.id]();
  }

  document.getElementById("lbBackBtn").onclick = () => {
    document.getElementById("lbMenuCard").style.display = "";
    document.getElementById("lbTheory").style.display = "";
    document.getElementById("lbGameCard").style.display = "none";
    fb.className = "oas-feedback";
    fb.textContent = "Машқи дилхоҳро интихоб кунед!";
  };

  // Агар бо exp параметр омада бошад
  if(shell.ctx.exp && EXES[shell.ctx.exp]){
    openEx(MENU.find(m => m.id === shell.ctx.exp) || MENU[0]);
  }

  renderMenu();
})();
