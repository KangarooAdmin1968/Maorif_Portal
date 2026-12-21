
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "explore" };

  // ---------- Парчами интерактивӣ (SVG бо қисмҳои кликшаванда) ----------
  // Нисбат: 1:2; наворҳо — сурх:сафед:сабз = 2:3:2. Рангҳои расмӣ.
  const FLAG_SVG = `
  <svg class="flag-svg" viewBox="0 0 600 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Парчами Тоҷикистон">
    <rect data-part="red"   x="0" y="0"   width="600" height="86"  fill="#CC0000"/>
    <rect data-part="white" x="0" y="86"  width="600" height="128" fill="#FFFFFF"/>
    <rect data-part="green" x="0" y="214" width="600" height="86"  fill="#006600"/>
    <g data-part="crown">
      <path d="M263 170 l8 -18 10 12 8 -14 8 14 10 -12 8 18 z" fill="#F8C300" stroke="#B8860B" stroke-width="1.5"/>
      <rect x="263" y="168" width="52" height="7" rx="2" fill="#F8C300" stroke="#B8860B" stroke-width="1.5"/>
      <g fill="#F8C300" stroke="#B8860B" stroke-width="1">
        <path d="M252 152 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M276 140 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M300 136 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M324 140 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M348 152 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M288 124 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
        <path d="M312 124 l2.5 6 6.5 0 -5 4 2 6.5 -6 -3.5 -6 3.5 2 -6.5 -5 -4 6.5 0 z"/>
      </g>
    </g>
  </svg>`;

  const FLAG_PARTS = {
    red:   { nm:"Навори сурх",  txt:"Ранги сурх — рамзи ваҳдати миллат, истиқлол ва офтоби озодӣ. Ҳамчунин сурх ранги таърихии парчами давлатдории тоҷикон аст." },
    white: { nm:"Навори сафед", txt:"Ранги сафед — рамзи покӣ ва покии ният, пахтаи сафед ва барфи кӯҳҳои Тоҷикистон." },
    green: { nm:"Навори сабз",  txt:"Ранги сабз — рамзи бойгарии табиати Тоҷикистон, кишоварзӣ, баҳор ва иди Наврӯз." },
    crown: { nm:"Тоҷ ва ҳафт ситора", txt:"Тоҷи заррин — рамзи давлатдории халқи тоҷик. Ҳафт ситора — рамзи ҳафт осмон ва ҳафт кишвар дар фарҳанги мардумӣ; шумораи бахтии тоҷикон." }
  };

  const EMBLEM_PARTS = [
    { nm:"👑 Тоҷ", txt:"Тоҷи мутажаллӣ — рамзи давлатдорӣ ва шарафи миллати тоҷик." },
    { nm:"⭐ Ҳафт ситора", txt:"Ҳафт ситора дар болои тоҷ — ҳафт осмон, рамзи субҳи доно." },
    { nm:"🏔️ Кӯҳҳо", txt:"Кӯҳҳои бузурги Тоҷикистон — Помир ва қуллаҳои баланд." },
    { nm:"🌅 Офтоб", txt:"Офтоби тулӯъкунанда — рамзи саодат ва ояндаи дурнамо." },
    { nm:"🌾 Гулдастаи гандум", txt:"Гандум — рамзи ҳосил, озуқа ва кишоварзии кишвар." },
    { nm:"☁️ Навори пахта", txt:"Пахта — майдони моликӣ ва сармояи иқтисодии Тоҷикистон." },
    { nm:"📖 Китоби кушод", txt:"Китоби кушод — рамзи илм, маърифат ва фарҳанг." },
    { nm:"🎀 Лентаи парчам", txt:"Лентаи се ранга (сурх-сафед-сабз) — рамзи парчами давлатӣ." }
  ];

  const ANTHEM_TXT = `Диёри арҷманди мо,
Ба бахти мо сари азизи ту баланд бод,
Саодати ту, давлати ту бегазанд бод.
Зи дурии замонаҳо расидаем,
Ба зери парчами ту саф кашидаем, кашидаем.`;

  const ANTHEM_CHOR = `Зинда бош, эй Ватан,
Тоҷикистони озоди ман!`;

  const ANTHEM_2 = `Барои ному нанги мо
Ту аз умеди рафтагони мо нишонаӣ,
Ту баҳри ворисон ҷаҳони ҷовидонаӣ,
Хазон намерасад ба навбаҳори ту,
Ки мазраи вафо бувад канори ту, канори ту.`;

  const ANTHEM_3 = `Ту модари ягонаӣ,
Бақои ту бувад бақои хонадони мо,
Мароми ту бувад мароми ҷисму ҷони мо,
Зи ту саодати абад насиби мост,
Ту ҳастиву ҳама ҷаҳон ҳабиби мост, ҳабиби мост.`;

  const ITEMS = [
    { id:"parcham", em:"🇹🇯", nm:"Парчами давлатӣ", yr:"24 ноябри 1992" },
    { id:"nishon",  em:"🛡️", nm:"Нишони давлатӣ",  yr:"28 декабри 1993" },
    { id:"surud",   em:"🎵", nm:"Суруди миллӣ",    yr:"7 сентябри 1994" }
  ];

  const BANK = [
    { d:0, q:"Парчами Тоҷикистон кай қабул шуд?", a:"24 ноябри 1992", o:["9 сентябри 1991","7 сентябри 1994","28 декабри 1993"], e:"24 ноябри 1992 Шӯрои Олӣ парчамро тасдиқ кард." },
    { d:0, q:"Парчами Тоҷикистон аз чанд навор иборат аст?", a:"Се — сурх, сафед, сабз", o:["Ду","Чор","Панҷ"], e:"Сурх, сафед ва сабз — се навори парчам." },
    { d:0, q:"Дар маркази парчам чӣ тасвир шудааст?", a:"Тоҷ ва ҳафт ситора", o:["Ситора","Китоб","Офтоб"], e:"Тоҷи заррин ва ҳафт ситора дар навори сафеданд." },
    { d:0, q:"Нишони давлатӣ кай қабул шуд?", a:"28 декабри 1993", o:["1991","1994","1997"], e:"28 декабри 1993 нишони давлатӣ тасдиқ гардид." },
    { d:0, q:"Муаллифи матни Суруди миллӣ кист?", a:"Гулназар Келдӣ", o:["Садриддин Айнӣ","Мирзо Турсунзода","Абулқосим Лоҳутӣ"], e:"Матнро Гулназар Келдӣ навиштааст (1994)." },
    { d:1, q:"Ранги сафеди парчам чӣ маъно дорад?", a:"Покӣ, пахта ва барфи кӯҳҳо", o:["Ҳуҷҷатҳо","Артиш","Баҳр"], e:"Сафед — рамзи покӣ, пахта ва кӯҳҳои Тоҷикистон." },
    { d:1, q:"Ранги сабзи парчам чӣ маъно дорад?", a:"Табиат, кишоварзӣ ва Наврӯз", o:["Ҳарбият","Мусиқӣ","Тиҷорат"], e:"Сабз — рамзи бойгарии табиат ва кишоварзӣ." },
    { d:1, q:"Оҳанги Суруди миллӣ аз кадом сол аст?", a:"1946", o:["1991","1994","2000"], e:"Мусиқии Сулаймон Юдаков — 1946, ҳамон оҳанги ҶШС." },
    { d:1, q:"Ҳафт ситора дар парчам чӣ маъно дорад?", a:"Ҳафт осмон ва ҳафт кишвар", o:["Ҳафт рӯзи ҳафта","Ҳафт планета","Ҳафт моҳ"], e:"Рамзи ҳафт осмон — шумораи бахтии тоҷикон." },
    { d:2, q:"Нисбати наворҳои парчам чӣ гуна аст?", a:"2:3:2 (сафед васеътар)", o:["Ҳама баробар","1:2:1","3:2:3"], e:"Сурх:сафед:сабз = 2:3:2 — навори сафед васеътар аст." },
    { d:2, q:"Дар нишони давлатӣ чӣ тасвир шудааст?", a:"Тоҷ, ситораҳо, кӯҳ, офтоб ва китоб", o:["Танҳо тоҷ","Танҳо ситора","Мошин ва корхона"], e:"Тоҷ, ҳафт ситора, кӯҳҳо, офтоб, гандум, пахта ва китоби кушод." },
    { d:2, q:"Суруди миллӣ дар кадом сол расман қабул шуд?", a:"1994", o:["1991","1992","1999"], e:"7 сентябри 1994 бо матни Гулназар Келдӣ тасдиқ гардид." }
  ];

  function feedback(txt, good){
    const f = $("inFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function renderGrid(){
    const g = $("inGrid");
    g.innerHTML = "";
    for(const it of ITEMS){
      const c = document.createElement("div");
      c.className = "in-card";
      c.innerHTML = `<div class="em">${it.em}</div><div class="nm">${it.nm}</div><div class="yr">${it.yr}</div>`;
      c.onclick = () => showItem(it.id);
      g.appendChild(c);
    }
  }

  function showItem(id){
    const d = $("inDetail");
    d.style.display = "block";
    global.OTAudio.pop(3);
    if(id === "parcham") showFlag(d);
    else if(id === "nishon") showEmblem(d);
    else showAnthem(d);
  }

  function showFlag(d){
    d.innerHTML = `
      <div style="font-size:20px;font-weight:900;">🇹🇯 Парчами давлатии Ҷумҳурии Тоҷикистон</div>
      <div style="font-size:13px;color:var(--ots-muted);font-weight:700;margin-top:2px;">Қабул: 24 ноябри 1992 — Шӯрои Олӣ</div>
      <div style="margin-top:12px;">${FLAG_SVG}</div>
      <p style="font-size:13px;font-weight:700;margin:10px 0 6px;">Қисмҳои парчамро пахш кунед:</p>
      <div id="flagInfo" style="margin-top:6px;padding:10px;border-radius:10px;background:var(--ots-card);font-size:14px;line-height:1.6;">
        Навори сурх, сафед, сабз ё тоҷро пахш кунед — маънияшро мебинед.
      </div>
      <div style="margin-top:10px;font-size:12.5px;color:var(--ots-muted);">
        <strong>Қатъияти расмӣ:</strong> Парчами давлатӣ се навори уфуқӣ дорад — сурх, сафед, сабз. Нисбат 1:2, наворҳо бо таносуби 2:3:2. Дар марказ — тоҷи заррин ва ҳафт ситораи заррин.
      </div>
      <div style="margin-top:8px;">
        <img src="../../assets/img/flag-tj.svg" alt="Парчами расмии Тоҷикистон" style="max-width:220px;width:100%;border-radius:8px;border:1px solid var(--ots-border);">
        <div style="font-size:11px;color:var(--ots-muted);margin-top:2px;">Тасвири расмӣ — Wikimedia Commons, моликияти умумӣ</div>
      </div>
    `;
    d.querySelectorAll("[data-part]").forEach(el => {
      el.addEventListener("click", () => {
        d.querySelectorAll("[data-part]").forEach(x => x.classList.remove("hit"));
        el.classList.add("hit");
        const p = FLAG_PARTS[el.dataset.part];
        $("flagInfo").innerHTML = `<strong style="color:var(--ots-primary);">${p.nm}</strong><br>${p.txt}`;
        global.OTAudio.click();
      });
    });
  }

  function showEmblem(d){
    d.innerHTML = `
      <div style="font-size:20px;font-weight:900;">🛡️ Нишони давлатии Ҷумҳурии Тоҷикистон</div>
      <div style="font-size:13px;color:var(--ots-muted);font-weight:700;margin-top:2px;">Қабул: 28 декабри 1993</div>
      <div style="display:flex;gap:14px;flex-wrap:wrap;margin-top:12px;">
        <img src="../../assets/img/emblem-tj.svg" alt="Нишони давлатии Тоҷикистон" style="width:150px;height:150px;object-fit:contain;">
        <div style="flex:1;min-width:200px;">
          <p style="font-size:13px;font-weight:700;margin:0 0 8px;">Унсурҳои нишонро пахш кунед:</p>
          <div id="emblemEls" style="display:flex;flex-wrap:wrap;gap:6px;"></div>
          <div id="emblemInfo" style="margin-top:10px;padding:10px;border-radius:10px;background:var(--ots-card);font-size:14px;line-height:1.6;">
            Ҳар унсурро пахш кунед — маънияшро мебинед.
          </div>
        </div>
      </div>
      <div style="margin-top:10px;font-size:12.5px;color:var(--ots-muted);">
        <strong>Тавсиф:</strong> Дар марказ — тоҷи мутажаллӣ бо ҳафт ситора дар нимҳалоли офтобӣ, ки аз пушти кӯҳҳо мебарояд. Аз ду тараф — гулдастаи гандум ва навори пахта бо лентаи се ранга. Дар поён — китоби кушод.
      </div>
    `;
    const els = d.querySelector("#emblemEls");
    const info = d.querySelector("#emblemInfo");
    EMBLEM_PARTS.forEach((p, i) => {
      const b = document.createElement("button");
      b.className = "rz-el";
      b.textContent = p.nm;
      b.onclick = () => {
        els.querySelectorAll(".rz-el").forEach(x => x.classList.remove("active"));
        b.classList.add("active");
        info.innerHTML = `<strong style="color:var(--ots-primary);">${p.nm}</strong><br>${p.txt}`;
        global.OTAudio.click();
      };
      els.appendChild(b);
    });
  }

  function showAnthem(d){
    d.innerHTML = `
      <div style="font-size:20px;font-weight:900;">🎵 Суруди миллии Ҷумҳурии Тоҷикистон</div>
      <div style="font-size:13px;color:var(--ots-muted);font-weight:700;margin-top:2px;">Расман қабул: 7 сентябри 1994</div>
      <div style="margin-top:10px;display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;">
        <div style="padding:10px;border-radius:10px;background:var(--ots-card);"><strong>✍️ Муаллифи матн</strong><br>Гулназар Келдӣ (1994)</div>
        <div style="padding:10px;border-radius:10px;background:var(--ots-card);"><strong>🎼 Оҳангсоз</strong><br>Сулаймон Юдаков (1946)</div>
        <div style="padding:10px;border-radius:10px;background:var(--ots-card);"><strong>📜 Таърих</strong><br>Оҳанги ҶШС Тоҷикистон — аз 1991 бе матн, матни нав 1994</div>
      </div>
      <div class="anthem-txt" style="margin-top:12px;">
        ${ANTHEM_TXT.replace(/\n/g,"<br>")}
        <div class="chor" style="margin-top:8px;">${ANTHEM_CHOR.replace(/\n/g,"<br>")}</div>
        <div style="margin-top:8px;">${ANTHEM_2.replace(/\n/g,"<br>")}</div>
        <div class="chor" style="margin-top:8px;">${ANTHEM_CHOR.replace(/\n/g,"<br>")}</div>
        <div style="margin-top:8px;">${ANTHEM_3.replace(/\n/g,"<br>")}</div>
        <div class="chor" style="margin-top:8px;">${ANTHEM_CHOR.replace(/\n/g,"<br>")}</div>
      </div>
      <div style="margin-top:10px;font-size:12.5px;color:var(--ots-muted);">
        <strong>Маънияш:</strong> Суруд ватанро модар, ҳифзкунанда ва сарчашмаи саодат меҳисобад. Он ваҳдат, озодӣ ва ифтихори миллатро суруд мегӯяд.
      </div>
    `;
  }

  // ---------- Бозӣ: парчамро ҷамъ кун ----------
  const FLAG_ORDER = ["red","white","green"];
  const FLAG_NAMES = { red:"🔴 Сурх", white:"⚪ Сафед", green:"🟢 Сабз" };
  let buildIdx = 0, built = [];

  function startGame(){
    state.mode = "game";
    $("inExploreCard").style.display = "none";
    $("inQuizCard").style.display = "none";
    $("inGameCard").style.display = "block";
    $("inStatus").textContent = "🎮 Бозӣ";
    $("inScore").textContent = "Хол: …";
    buildIdx = 0; built = [];
    $("flagResult").innerHTML = "";
    feedback("Наворҳои парчамро бо тартиби дуруст (аз боло ба поён) интихоб кунед!", null);
    renderGame();
  }

  function renderGame(){
    const g = $("flagBuild");
    g.innerHTML = "";
    // показываем собранные полосы
    const done = document.createElement("div");
    done.style.cssText = "width:200px;border-radius:8px;overflow:hidden;border:2px solid var(--ots-border);";
    done.innerHTML = built.map(c => `<div style="height:26px;background:${c==='red'?'#CC0000':c==='white'?'#fff':'#006600'};"></div>`).join("");
    if(built.length < 3) done.innerHTML += `<div style="height:${(3-built.length)*26}px;background:var(--ots-card-2);"></div>`;
    g.appendChild(done);

    const opts = document.createElement("div");
    opts.style.cssText = "display:flex;gap:8px;flex-wrap:wrap;";
    const rest = FLAG_ORDER.filter(c => !built.includes(c));
    global.OTQuiz.shuffle(rest.slice()).forEach(c => {
      const b = document.createElement("button");
      b.className = "rz-el";
      b.textContent = FLAG_NAMES[c];
      b.onclick = () => pickColor(c);
      opts.appendChild(b);
    });
    g.appendChild(opts);
  }

  function pickColor(c){
    if(c === FLAG_ORDER[buildIdx]){
      built.push(c); buildIdx++;
      global.OTAudio.pop(3);
      if(built.length === 3){
        $("flagResult").innerHTML = `<div style="font-weight:800;color:var(--ots-primary);">🎉 Дуруст! Парчам ҷамъ шуд — сурх, сафед, сабз!</div>`;
        feedback("✅ Аъло! Шумо парчамро дуруст ҷамъ кардед!", true);
        shell.finish({ total:3, correct:3, wrong:0, score:50, won:true, topic:"Рамзҳои давлатӣ — парчам" });
      } else {
        feedback(`✅ Дуруст! Ҳоло ${FLAG_NAMES[FLAG_ORDER[buildIdx]]} интихоб кунед.`, null);
        renderGame();
      }
    } else {
      global.OTAudio.buzz();
      feedback(`❌ Нодуруст! ${FLAG_NAMES[c]} дар ин ҷой нест — тартиб: сурх → сафед → сабз.`, false);
    }
  }

  function pickQs(){
    const maxD = state.diff === "hard" ? 2 : state.diff === "med" ? 1 : 0;
    let pool = BANK.filter(x => x.d <= maxD);
    return global.OTQuiz.shuffle(pool.slice()).slice(0, 8).map(x => ({
      q: x.q, opts: global.OTQuiz.optsWith(x.a, x.o), correct: x.a, expl: x.e
    }));
  }

  function startQuiz(){
    state.mode = "quiz";
    $("inExploreCard").style.display = "none";
    $("inGameCard").style.display = "none";
    $("inQuizCard").style.display = "block";
    $("inStatus").textContent = "📝 Тест";
    $("inScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("inQuizProg"), q: $("inQuizQ"), opts: $("inQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Рамзҳои давлатӣ" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else if(m === "game") startGame();
    else {
      state.mode = "explore";
      $("inQuizCard").style.display = "none";
      $("inGameCard").style.display = "none";
      $("inExploreCard").style.display = "block";
      $("inStatus").textContent = "🇹🇯 Шиносоӣ";
      $("inScore").textContent = "Хол: —";
      feedback("Рамзи дилхоҳро пахш кунед ва омӯзед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "ramzho",
    title: "Рамзҳои давлатии Тоҷикистон",
    emoji: "🇹🇯",
    minGrade: 1, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderGrid();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz") setMode("quiz");
  else if(_q === "game" || _q === "flag") setMode("game");
})(window);
