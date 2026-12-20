(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "order" };
  let round = 0, score = 0, total = 0;
  const ROUNDS = { order: 5, cause: 6, era: 6 };

  const EVENTS = [
    { y: -3500, t: "Саразм бунёд мешавад" },
    { y: -550, t: "Ҳахоманишиён" },
    { y: -330, t: "Ҳуҷуми Сикандар" },
    { y: 819, t: "Сомониён" },
    { y: 1219, t: "Ҳуҷуми муғулҳо" },
    { y: 1370, t: "Темур" },
    { y: 1500, t: "Аморати Бухоро" },
    { y: 1924, t: "ҶМШС Тоҷикистон" },
    { y: 1991, t: "Истиқлолият" }
  ];

  const CAUSES = [
    { c: "Темур Самарқандро пойтахт кард", a: "Самарқанд маркази илм ва меъморӣ шуд", w: ["Роҳи Абрешим баста шуд","Шаҳр хароб гардид","Савдо қатъ шуд"] },
    { c: "Роҳи Абрешим аз Суғд мегузашт", a: "Суғдиён савдогарони моҳир шуданд", w: ["Суғд холӣ шуд","Шаҳрҳо нопадид гардиданд","Кӯҳҳо поён шуданд"] },
    { c: "Мошини буғ ихтироъ шуд", a: "Инқилоби саноатӣ оғоз гардид", w: ["Роҳи Абрешим густариш ёфт","Шаҳрҳо хурд шуданд","Савдо қатъ гардид"] },
    { c: "Ислом дар Осиёи Марказӣ паҳн шуд", a: "Забони арабӣ ва илми исломӣ омад", w: ["Суғдиён савдогарӣ карданд","Сомониён маҷбур шуданд","Роҳи Абрешим баста шуд"] },
    { c: "Истиқлолияти 1991 эълон шуд", a: "Тоҷикистон соҳибистиқлол гардид", w: ["Ҷанги Шӯравӣ оғоз ёфт","Аморат барқарор шуд","Сомониён баргардиданд"] },
    { c: "Ҳуҷҷатҳои Муғ кушода шуданд", a: "Мо фаҳмидем, ки суғдиён чӣ гуна мезистанд", w: ["Саразм нопадид шуд","Роҳи Абрешим баста шуд","Ҳулбук сохта шуд"] },
    { c: "Ибни Сино «Қонуни тиб» навишт", a: "Тиб дар ҷаҳон пеш рафт", o: [], w: ["Роҳи Абрешим баста шуд","Ҷанг оғоз ёфт","Шаҳрҳо хароб шуданд"] }
  ];

  const ERAS = [
    { em: "🏺", txt: "Шаҳри кӯҳна бо хиштҳои сафед — 5500 сол пеш", a: "Саразм", w: ["Сомониён","Шӯравӣ","Аморати Бухоро"] },
    { em: "👑", txt: "Давлати Бухоро — аҳди тиллоии адаб", a: "Сомониён", w: ["Ҳахоманишиён","Темуриён","Истиқлолият"] },
    { em: "⚔️", txt: "Ҳокими Самарқанд — расадхонаи Улуғбек", a: "Темуриён", w: ["Сомониён","Ҳахоманишиён","Шӯравӣ"] },
    { em: "🦅", txt: "Империяи Куруш — Суғд ва Бохтар ҷузъи он", a: "Ҳахоманишиён", w: ["Сомониён","Аморати Бухоро","Истиқлолият"] },
    { em: "🏭", txt: "Заводҳо, роҳи оҳан, мактабҳои нав", a: "Шӯравӣ", w: ["Сомониён","Темуриён","Саразм"] },
    { em: "🕌", txt: "Ҳукумати амир дар Бухоро", a: "Аморати Бухоро", w: ["Сомониён","Ҳахоманишиён","Шӯравӣ"] }
  ];

  function feedback(txt, good){
    const f = $("tqFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ─── Активити 1: тартибдиҳӣ ───
  function nextOrder(){
    if(round >= ROUNDS.order){
      const acc = Math.round(score / total * 100);
      shell.finish({ total, correct: score, wrong: total - score,
        score: score * 15 + (acc >= 90 ? 30 : 0), won: score >= total / 2,
        topic: "Таҳқиқот — тартибдиҳӣ" });
      return;
    }
    round++;
    $("tqOrderProg").textContent = `Давр: ${round} / ${ROUNDS.order}`;
    const n = state.diff === "hard" ? 5 : state.diff === "med" ? 4 : 3;
    const picks = global.OTQuiz.shuffle(EVENTS.slice()).slice(0, n);
    const sorted = picks.slice().sort((a,b)=>a.y-b.y);
    let picked = [];
    const opts = $("tqOrderOpts"), pk = $("tqPicked");
    opts.innerHTML = ""; pk.innerHTML = "";
    feedback(`Даври ${round}: ${n} воқеаро аз пешин ба баъдӣ пахш кунед!`, null);
    picks.forEach(ev => {
      const b = document.createElement("button");
      b.className = "tq-order-btn";
      b.textContent = `${ev.y < 0 ? Math.abs(ev.y) + " п.м." : ev.y} — ${ev.t}`;
      b.onclick = () => {
        if(b.disabled) return;
        b.disabled = true; b.classList.add("picked");
        picked.push(ev);
        const s = document.createElement("span");
        s.textContent = `${picked.length}. ${ev.t}`;
        pk.appendChild(s);
        if(picked.length === picks.length){
          let ok = true;
          for(let i=0;i<picked.length;i++) if(picked[i].y !== sorted[i].y){ ok=false;break; }
          total++;
          if(ok){ score++; global.OTAudio.good(); feedback("✅ Дуруст! Тартиб рост аст!", true); }
          else { global.OTAudio.wrong(); feedback(`❌ Не! Дуруст: ${sorted.map(e=>e.t).join(" → ")}`, false); }
          setTimeout(nextOrder, 2200);
        }
      };
      opts.appendChild(b);
    });
  }

  // ─── Активити 2: сабаб–натиҷа ───
  function nextCause(){
    if(round >= ROUNDS.cause){
      const acc = Math.round(score / total * 100);
      shell.finish({ total, correct: score, wrong: total - score,
        score: score * 15 + (acc >= 90 ? 30 : 0), won: score >= total / 2,
        topic: "Таҳқиқот — сабаб-натиҷа" });
      return;
    }
    round++;
    $("tqCauseProg").textContent = `Давр: ${round} / ${ROUNDS.cause}`;
    const items = global.OTQuiz.shuffle(CAUSES.slice()).slice(0, 1);
    const c = items[0];
    $("tqCauseTxt").textContent = `💭 Сабаб: ${c.c}`;
    const opts = $("tqCauseOpts");
    opts.innerHTML = "";
    const all = global.OTQuiz.shuffle([c.a].concat(c.w));
    all.forEach(o => {
      const b = document.createElement("button");
      b.className = "ots-opt";
      b.textContent = o;
      b.onclick = () => {
        opts.querySelectorAll(".ots-opt").forEach(x => x.disabled = true);
        const ok = o === c.a;
        b.classList.add(ok ? "ok" : "no");
        if(!ok) opts.querySelectorAll(".ots-opt").forEach(x => { if(x.textContent===c.a) x.classList.add("ok"); });
        total++;
        if(ok){ score++; global.OTAudio.good(); feedback("✅ Дуруст! Ин натиҷаи воқеӣ аст.", true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! Натиҷаи дуруст: ${c.a}`, false); }
        setTimeout(nextCause, 2100);
      };
      opts.appendChild(b);
    });
  }

  // ─── Активити 3: давраро ёб ───
  function nextEra(){
    if(round >= ROUNDS.era){
      const acc = Math.round(score / total * 100);
      shell.finish({ total, correct: score, wrong: total - score,
        score: score * 15 + (acc >= 90 ? 30 : 0), won: score >= total / 2,
        topic: "Таҳқиқот — давраро ёб" });
      return;
    }
    round++;
    $("tqEraProg").textContent = `Давр: ${round} / ${ROUNDS.era}`;
    const items = global.OTQuiz.shuffle(ERAS.slice());
    const e = items[0];
    $("tqEraEm").textContent = e.em;
    $("tqEraTxt").textContent = e.txt;
    const opts = $("tqEraOpts");
    opts.innerHTML = "";
    const all = global.OTQuiz.shuffle([e.a].concat(e.w));
    all.forEach(o => {
      const b = document.createElement("button");
      b.className = "ots-opt";
      b.textContent = o;
      b.onclick = () => {
        opts.querySelectorAll(".ots-opt").forEach(x => x.disabled = true);
        const ok = o === e.a;
        b.classList.add(ok ? "ok" : "no");
        if(!ok) opts.querySelectorAll(".ots-opt").forEach(x => { if(x.textContent===e.a) x.classList.add("ok"); });
        total++;
        if(ok){ score++; global.OTAudio.good(); feedback(`✅ Дуруст! Ин «${e.a}» аст.`, true); }
        else { global.OTAudio.wrong(); feedback(`❌ Не! Дуруст: «${e.a}».`, false); }
        setTimeout(nextEra, 1900);
      };
      opts.appendChild(b);
    });
  }

  function setMode(m){
    state.mode = m;
    round = 0; score = 0; total = 0;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    ["tqOrderCard","tqCauseCard","tqEraCard"].forEach(id => { $(id).style.display = "none"; });
    $("tqScore").textContent = "Хол: …";
    if(m === "order"){
      $("tqOrderCard").style.display = "block";
      $("tqStatus").textContent = "⏳ Тартибдиҳӣ";
      nextOrder();
    } else if(m === "cause"){
      $("tqCauseCard").style.display = "block";
      $("tqStatus").textContent = "🔗 Сабаб–натиҷа";
      nextCause();
    } else {
      $("tqEraCard").style.display = "block";
      $("tqStatus").textContent = "🧭 Давраро ёб";
      nextEra();
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "tahqiqot",
    title: "Таҳқиқоти таърихӣ",
    emoji: "🔎",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; setMode(state.mode); }
  });

  const _q = new URLSearchParams(location.search).get("exp");
  const _emap = { order: "order", chain: "order", before: "order", era: "era", cause: "cause" };
  setMode(_emap[_q] || "order");
})(window);
