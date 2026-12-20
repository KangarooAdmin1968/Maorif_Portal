(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "sana" };
  let round = 0, score = 0, total = 0;
  const N = 6;

  const SANA = [
    { em:"🏺", t:"Саразм бунёд шуд", y:"~3500 п.м.", w:["~1000 п.м.","~5000 п.м.","~100 п.м."] },
    { em:"👑", t:"Сомониён таъсис ёфтанд", y:"819", w:["550 п.м.","1206","1500"], e:"Исмоили Сомонӣ соли 819 давлатро асос гузошт." },
    { em:"🗡️", t:"Темур ҳукмронӣ оғоз кард", y:"1370", w:["819","1492","1885"], e:"Амир Темур соли 1370 ҳоким шуд." },
    { em:"🇹🇯", t:"Истиқлолияти Тоҷикистон", y:"1991", w:["1929","1994","1989"], e:"9 сентябри 1991." },
    { em:"⚔️", t:"Ҳуҷуми муғулҳо", y:"1219", w:["819","1370","1500"], e:"Чингизхон соли 1219 ҳуҷум кард." },
    { em:"🏰", t:"Аморати Бухоро", y:"1500", w:["819","1206","1920"], e:"Шайбонихон соли 1500." },
    { em:"📜", t:"Конститутсияи ҶТ", y:"1994", w:["1991","1997","2000"], e:"6 ноябри 1994." },
    { em:"🚩", t:"ҶМШС Тоҷикистон", y:"1924", w:["1917","1929","1936"], e:"27 октябри 1924." }
  ];

  const SHAXS = [
    { em:"📜", clue:"«Падаири шоирӣ» — асосгузори адабиёти классикӣ", a:"Рӯдакӣ", w:["Фирдавсӣ","Ҷомӣ","Айнӣ"], e:"Рӯдакӣ дар дарбори Насри II эҷод кард." },
    { em:"⚔️", clue:"35 сол «Шоҳнома» навишт", a:"Фирдавсӣ", w:["Рӯдакӣ","Ибни Сино","Берунӣ"], e:"«Шоҳнома» эпоси бузурги Фирдавсӣ аст." },
    { em:"⚕️", clue:"«Қонуни тиб» — ҳакими бузург", a:"Ибни Сино", w:["Берунӣ","Рӯдакӣ","Ҷомӣ"], e:"Ибни Сино (Ависенна) дар тиб машҳур." },
    { em:"🌐", clue:"Ҷуғрофияшинос — ҳолати заминро ҳисоб кард", a:"Берунӣ", w:["Ибни Сино","Улуғбек","Носир"], e:"Берунӣ илми ҷуғрофияро рушд дод." },
    { em:"👑", clue:"Асосгузори давлати Сомониён", a:"Исмоили Сомонӣ", w:["Темур","Куруш","Канишка"], e:"Исмоил Бухороро пойтахт кард." },
    { em:"🔭", clue:"Расадхонаи Самарқанд сохт", a:"Улуғбек", w:["Темур","Ибни Сино","Берунӣ"], e:"Улуғбек нуҷумшинос буд." },
    { em:"✒️", clue:"«Ҳафт Авранг» навишт", a:"Ҷомӣ", w:["Рӯдакӣ","Фирдавсӣ","Айнӣ"], e:"Ҷомӣ ҳафт асари машҳур дорад." },
    { em:"📚", clue:"«Ёддоштҳо» — асосгузори адабиёти муосир", a:"Айнӣ", w:["Ҷомӣ","Носир","Фирдавсӣ"], e:"Садриддин Айнӣ нависанда ва таърихшинос." }
  ];

  const PESH = [
    { a:["Саразм","~3500 п.м."], b:["Ҳахоманишиён","~550 п.м."], e:"Саразм ~3500 п.м., Ҳахоманишиён ~550 п.м." },
    { a:["Сомониён","819"], b:["Темур","1370"], e:"Сомониён 819, Темур 1370." },
    { a:["Ҳахоманишиён","~550 п.м."], b:["Сомониён","819"], e:"Ҳахоманишиён пештар — ~550 п.м." },
    { a:["ҶМШС Тоҷикистон","1924"], b:["ҶШС Тоҷикистон","1929"], e:"ҶМШСТ 1924, ҶШСТ 1929." },
    { a:["Ҳуҷуми муғулҳо","1219"], b:["Темур","1370"], e:"Муғулҳо 1219, Темур 1370." },
    { a:["Ҷанги Бузурги Ватанӣ","1941"], b:["Истиқлолият","1991"], e:"ҶБВ 1941, Истиқлол 1991." }
  ];

  function feedback(txt, good){
    const f = $("bzFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function finishGame(){
    const acc = Math.round(score / total * 100);
    const topics = { sana:"Санаи дуруст", shaxs:"Шахсиятро шинос", pesh:"Пештар ё баъдтар" };
    shell.finish({ total, correct: score, wrong: total - score,
      score: score * 12 + (acc >= 90 ? 25 : 0), won: score >= total / 2,
      topic: "Бозӣ — " + topics[state.mode] });
  }

  // ─── Бозӣ 1: Санаи дуруст ───
  function nextSana(){
    if(round >= N){ finishGame(); return; }
    round++;
    $("bzProg").textContent = `Давр: ${round} / ${N}`;
    const it = global.OTQuiz.shuffle(SANA.slice())[0];
    $("bzEm").textContent = it.em;
    $("bzTxt").textContent = `«${it.t}» кай рӯй дод?`;
    const opts = $("bzOpts");
    opts.innerHTML = "";
    const all = global.OTQuiz.shuffle([it.y].concat(it.w));
    all.forEach(o => {
      const b = document.createElement("button");
      b.className = "ots-opt"; b.textContent = o;
      b.onclick = () => {
        opts.querySelectorAll(".ots-opt").forEach(x => x.disabled = true);
        const ok = o === it.y;
        b.classList.add(ok ? "ok" : "no");
        if(!ok) opts.querySelectorAll(".ots-opt").forEach(x => { if(x.textContent===it.y) x.classList.add("ok"); });
        total++;
        if(ok){ score++; global.OTAudio.good(); feedback("✅ Дуруст! " + (it.e || ""), true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! Дуруст: ${it.y}`, false); }
        setTimeout(nextSana, 1900);
      };
      opts.appendChild(b);
    });
  }

  // ─── Бозӣ 2: Шахсиятро шинос ───
  function nextShaxs(){
    if(round >= N){ finishGame(); return; }
    round++;
    $("bzProg").textContent = `Давр: ${round} / ${N}`;
    const it = global.OTQuiz.shuffle(SHAXS.slice())[0];
    $("bzEm").textContent = it.em;
    $("bzTxt").textContent = it.clue;
    const opts = $("bzOpts");
    opts.innerHTML = "";
    const all = global.OTQuiz.shuffle([it.a].concat(it.w));
    all.forEach(o => {
      const b = document.createElement("button");
      b.className = "ots-opt"; b.textContent = o;
      b.onclick = () => {
        opts.querySelectorAll(".ots-opt").forEach(x => x.disabled = true);
        const ok = o === it.a;
        b.classList.add(ok ? "ok" : "no");
        if(!ok) opts.querySelectorAll(".ots-opt").forEach(x => { if(x.textContent===it.a) x.classList.add("ok"); });
        total++;
        if(ok){ score++; global.OTAudio.good(); feedback("✅ Дуруст! " + it.e, true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! Дуруст: ${it.a} — ${it.e}`, false); }
        setTimeout(nextShaxs, 1900);
      };
      opts.appendChild(b);
    });
  }

  // ─── Бозӣ 3: Пештар ё баъдтар ───
  function nextPesh(){
    if(round >= N){ finishGame(); return; }
    round++;
    $("bzProg").textContent = `Давр: ${round} / ${N}`;
    const it = global.OTQuiz.shuffle(PESH.slice())[0];
    $("bzEm").textContent = "⚖️";
    $("bzTxt").textContent = "Кадом воқеа ПЕШТАР рӯй дод?";
    const opts = $("bzOpts");
    opts.innerHTML = "";
    const optsArr = global.OTQuiz.shuffle([it.a, it.b]);
    const grid = document.createElement("div");
    grid.className = "bz-two";
    grid.style.gridColumn = "1 / -1";
    optsArr.forEach((pair, idx) => {
      const d = document.createElement("div");
      d.className = "bz-ev";
      d.innerHTML = `<div class="y">${pair[1]}</div><div class="t">${pair[0]}</div>`;
      d.onclick = () => {
        grid.querySelectorAll(".bz-ev").forEach(x => x.style.pointerEvents = "none");
        const ok = pair === it.a;
        d.style.borderColor = ok ? "var(--ots-good)" : "var(--ots-bad)";
        if(!ok) grid.querySelectorAll(".bz-ev").forEach(x => { if(x.querySelector(".t").textContent===it.a[0]) x.style.borderColor="var(--ots-good)"; });
        total++;
        if(ok){ score++; global.OTAudio.good(); feedback("✅ Дуруст! " + it.e, true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! ${it.e}`, false); }
        setTimeout(nextPesh, 1900);
      };
      grid.appendChild(d);
    });
    opts.appendChild(grid);
  }

  function setMode(m){
    state.mode = m;
    round = 0; score = 0; total = 0;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    $("bzScore").textContent = "Хол: …";
    if(m === "sana"){ $("bzStatus").textContent = "📅 Санаи дуруст"; nextSana(); }
    else if(m === "shaxs"){ $("bzStatus").textContent = "👤 Шахсиятро шинос"; nextShaxs(); }
    else { $("bzStatus").textContent = "⚖️ Пештар ё баъдтар"; nextPesh(); }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "boziho",
    title: "Бозиҳои таърихӣ",
    emoji: "🎮",
    minGrade: 3, maxGrade: 11,
    onStart(s){ state.diff = s.diff; setMode(state.mode); }
  });

  const _qp = new URLSearchParams(location.search);
  const _gmap = { sana: "sana", person: "shaxs", order: "pesh" };
  const _g = _qp.get("g");
  setMode(_gmap[_g] || "sana");
})(window);
