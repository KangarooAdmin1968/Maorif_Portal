(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "line" };

  // Воқеаҳо: y=сол (манфӣ = п.м.), t=ном, d=шарҳ
  const EVENTS = [
    { y: -3500, t: "Саразм бунёд мешавад", d: "Кӯҳнатарин шаҳри Осиёи Марказӣ — 5500 сол пеш аз имрӯз." },
    { y: -550, t: "Ҳахоманишиён", d: "Куруши Кабир империяи бузург сохт — Суғд ва Бохтар ҷузъи он." },
    { y: -330, t: "Ҳуҷуми Сикандар", d: "Сикандари Мақдунӣ Осиёи Марказиро ғасб кард — фарҳанги юнонӣ омад." },
    { y: -250, t: "Юнону Бохтар", d: "Давлати юнонӣ-бохтарӣ ташкил шуд — фарҳангҳо омехта гардиданд." },
    { y: 100, t: "Кӯшониён", d: "Давлати Кӯшон дар Бохтар — «аҳди тиллоӣ» дар замони Канишка." },
    { y: 651, t: "Ислом меояд", d: "Осиёи Марказӣ ба хилофати араб дохил шуд — дин ва забони арабӣ паҳн гардид." },
    { y: 819, t: "Сомониён", d: "Исмоили Сомонӣ давлати Сомониёнро бо пойтахт Бухоро асос гузошт — аҳди тиллоии адаб." },
    { y: 1219, t: "Ҳуҷуми муғулҳо", d: "Лашкари Чингизхон Осиёи Марказиро ғасб кард — шаҳрҳо хароб шуданд." },
    { y: 1370, t: "Темур", d: "Амир Темур давлати Темуриёнро бо пойтахт Самарқанд бунёд кард." },
    { y: 1492, t: "Амрико кашф шуд", d: "Колумб ба Амрико расид — давраи кашфиётҳои ҷуғрофӣ оғоз гардид." },
    { y: 1500, t: "Аморати Бухоро", d: "Шайбонихон Аморати Бухороро асос гузошт — маркази минтақа." },
    { y: 1885, t: "Ғасби Русия", d: "Осиёи Марказӣ ба империяи Русия дохил шуд." },
    { y: 1924, t: "ҶМШС Тоҷикистон", d: "Ҷумҳурии Мухтори Шӯравии Сотсиалистии Тоҷикистон ташкил ёфт." },
    { y: 1929, t: "ҶШС Тоҷикистон", d: "16 октябр — Ҷумҳурии Шӯравии Сотсиалистии Тоҷикистон соҳибистиқлол шуд." },
    { y: 1941, t: "Ҷанги Бузурги Ватанӣ", d: "1941–1945 — халқи тоҷик дар ҷанг ва ақиҷониш саҳм гузошт." },
    { y: 1991, t: "Истиқлолият", d: "9 сентябр — Тоҷикистон давлати соҳибистиқлол шуд." },
    { y: 1994, t: "Конститутсия", d: "6 ноябр — Конститутсияи нави ҶТ қабул шуд; Эмомалӣ Раҳмонов президент интихоб гардид." }
  ];

  const ROUNDS_N = 5;
  let round = 0, roundScore = 0, roundTotal = 0;

  function feedback(txt, good){
    const f = $("xrFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderLine(){
    const box = $("xrLine");
    box.innerHTML = "";
    const sorted = EVENTS.slice().sort((a,b)=>a.y-b.y);
    for(const ev of sorted){
      const el = document.createElement("div");
      el.className = "xr-event";
      el.innerHTML = `<div class="xr-ev-year">${ev.y < 0 ? Math.abs(ev.y) + " п.м." : ev.y}</div>
        <div class="xr-ev-t">${ev.t}</div>
        <div class="xr-ev-d">💡 ${ev.d}</div>`;
      el.onclick = () => {
        el.classList.toggle("open");
        global.OTAudio.pop(2);
      };
      box.appendChild(el);
    }
  }

  function startOrder(){
    round = 0; roundScore = 0; roundTotal = 0;
    $("xrLineCard").style.display = "none";
    $("xrOrderCard").style.display = "block";
    $("xrStatus").textContent = "🎮 Тартиб диҳ";
    nextRound();
  }

  function nextRound(){
    if(round >= ROUNDS_N){
      const acc = Math.round(roundScore / roundTotal * 100);
      shell.finish({ total: roundTotal, correct: roundScore, wrong: roundTotal - roundScore,
        score: roundScore * 15 + (acc >= 90 ? 30 : 0), won: roundScore >= roundTotal / 2,
        topic: "Хронология" });
      return;
    }
    round++;
    $("xrOrderProg").textContent = `Давр: ${round} / ${ROUNDS_N}`;
    const n = state.diff === "hard" ? 5 : state.diff === "med" ? 4 : 3;
    const picks = global.OTQuiz.shuffle(EVENTS.slice()).slice(0, n);
    const sorted = picks.slice().sort((a,b)=>a.y-b.y);
    let picked = [];
    const opts = $("xrOrderOpts");
    const pk = $("xrPicked");
    opts.innerHTML = ""; pk.innerHTML = "";
    feedback(`Даври ${round}: ${n} воқеаро аз пешин ба баъдӣ пахш кунед!`, null);
    picks.forEach(ev => {
      const b = document.createElement("button");
      b.className = "xr-order-btn";
      b.textContent = `${ev.y < 0 ? Math.abs(ev.y) + " п.м." : ev.y} — ${ev.t}`;
      b.onclick = () => {
        if(b.disabled) return;
        b.disabled = true;
        b.classList.add("picked");
        picked.push(ev);
        const s = document.createElement("span");
        s.textContent = `${picked.length}. ${ev.t}`;
        pk.appendChild(s);
        if(picked.length === picks.length){
          // проверка
          let ok = true;
          for(let i=0;i<picked.length;i++){
            if(picked[i].y !== sorted[i].y){ ok = false; break; }
          }
          roundTotal++;
          if(ok){ roundScore++; global.OTAudio.good(); feedback("✅ Дуруст! Тартиб комилан рост аст!", true); }
          else { global.OTAudio.wrong(); feedback(`❌ Нодуруст! Тартиби дуруст: ${sorted.map(e=>e.t).join(" → ")}`, false); }
          setTimeout(nextRound, 2200);
        }
      };
      opts.appendChild(b);
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "order") startOrder();
    else {
      state.mode = "line";
      $("xrOrderCard").style.display = "none";
      $("xrLineCard").style.display = "block";
      $("xrStatus").textContent = "⏳ Хати замон";
      $("xrScore").textContent = "Хол: —";
      feedback("Воқеаҳоро дар хати замон пахш кунед ва шарҳашонро бихонед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "xronologiya",
    title: "Хати замони таърих",
    emoji: "⏳",
    minGrade: 4, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "order") startOrder(); }
  });

  renderLine();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "order" || _q === "chain") setMode("order");
})(window);
