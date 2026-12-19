(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell;
  let state = { mode: "explore", diff: "easy", group: "all", sort: null, sortStats: { c: 0, w: 0 } };

  const GROUPS = [
    { id: "shirxur", name: "Ширхӯрон",    emoji: "🦁" },
    { id: "parranda",name: "Паррандаҳо",  emoji: "🦅" },
    { id: "mohi",    name: "Моҳӣ",        emoji: "🐟" },
    { id: "xazanda", name: "Хазандагон",  emoji: "🦎" },
    { id: "obxok",   name: "Обхокиҳо",    emoji: "🐸" },
    { id: "hasharot",name: "Ҳашарот",     emoji: "🦋" }
  ];

  const ANIMALS = [
    { n: "Шер",       e: "🦁", g: "shirxur",  tj: false, hab: "Саванна ва даштҳо",   food: "Гӯшт",        f: "Маликаи ҷангал — дар оила (прайд) зиндагӣ мекунад." },
    { n: "Бебр (ирбис)", e: "🐆", g: "shirxur", tj: true, hab: "Кӯҳҳои баланд (Помир)", food: "Гӯшт",        f: "Ширхӯри нодири тоҷикӣ — дар Китоби Сурх ҳифз мешавад." },
    { n: "Ҷайрон",    e: "🦌", g: "shirxur",  tj: true,  hab: "Дашт ва биёбон",      food: "Растаниҳо",   f: "Тездавон аст — то 60 км/соат давида метавонад!" },
    { n: "Гург",      e: "🐺", g: "shirxur",  tj: true,  hab: "Ҷангал ва кӯҳҳо",     food: "Гӯшт",        f: "Дар гурӯҳ шикор мекунад ва оилаи устувор дорад." },
    { n: "Харгӯш",    e: "🐰", g: "shirxur",  tj: false, hab: "Ҷангал, боғ, хона",   food: "Сабзавот",    f: "Гӯшҳои дароз дорад — хатарро аз дур мешунавад." },
    { n: "Гов",       e: "🐄", g: "shirxur",  tj: true,  hab: "Хоҷагии хонагӣ",      food: "Алаф, сабзӣ", f: "Ҳайвони хонагӣ — ба одам шир медиҳад." },
    { n: "Ғозмоҳӣ",   e: "🐬", g: "shirxur",  tj: false, hab: "Уқёнус",              food: "Моҳӣ",        f: "Ширхӯри обӣ аст — бо меъда нафас намекашад, ба рӯи об мебарояд!" },
    { n: "Мурғ",      e: "🐔", g: "parranda", tj: true,  hab: "Хона ва хоҷагӣ",      food: "Дона, кирм",  f: "Паррандаи хонагӣ — тухм мегузорад." },
    { n: "Кабӯтар",   e: "🕊️", g: "parranda", tj: true,  hab: "Шаҳр ва ҷангал",      food: "Донаҳо",      f: "Рамзи сулҳ — роҳро аз дур меёбад ва ба хона бармегардад." },
    { n: "Уқоб",      e: "🦅", g: "parranda", tj: true,  hab: "Кӯҳҳои баланд",       food: "Шикор",       f: "Чашми тез дорад — шикорро аз осмон мебинад." },
    { n: "Булбул",    e: "🐦", g: "parranda", tj: true,  hab: "Боғҳо ва ҷангал",     food: "Ҳашарот, дона", f: "Овози зебои он маъруф аст — сарояндаи беҳтарини боғ!" },
    { n: "Моҳи",      e: "🐟", g: "mohi",     tj: true,  hab: "Дарё, кӯл",           food: "Кирм, обхаакҳо", f: "Бо аласто нафас мекашад ва бо болиқ шино мекунад." },
    { n: "Моҳии осётр", e: "🐋", g: "mohi",   tj: false, hab: "Дарёҳои калон",       food: "Моҳиҳои хурд", f: "Моҳии бузург — то чандин сол умр мебинад." },
    { n: "Мор",       e: "🐍", g: "xazanda",  tj: true,  hab: "Биёбон, кӯҳ",         food: "Муш, қурбоқа", f: "Хунсард аст — дар гармӣ фаъол, дар сармо мехобад." },
    { n: "Калтакалос",e: "🦎", g: "xazanda",  tj: true,  hab: "Сангҳо, деворҳо",     food: "Ҳашарот",     f: "Думи кандашудааш дубора мерӯяд — кашфиёти табиат!" },
    { n: "Сангпушт",  e: "🐢", g: "xazanda",  tj: false, hab: "Кӯл ва соҳил",        food: "Растаниҳо",    f: "Қасри зиндагӣ дорад — баъзан зиёда аз 100 сол!" },
    { n: "Қурбоқа",   e: "🐸", g: "obxok",    tj: true,  hab: "Соҳили кӯл, об",      food: "Ҳашарот",     f: "Дар об тухм мегузорад ва ҳам дар об, ҳам дар хушкӣ зиндагӣ мекунад." },
    { n: "Саламандра",e: "🦎", g: "obxok",    tj: false, hab: "Ҷойҳои намнок",       food: "Кирмҳо",      f: "Ҳайвони кӯҳна — аз замони динозаврҳо боқӣ мондааст." },
    { n: "Занбӯри асал", e: "🐝", g: "hasharot", tj: true, hab: "Боғ, лоғ",          food: "Шаҳди гул",   f: "Асал месозад ва гулҳоро гардолуд мекунад — фоиданок аст!" },
    { n: "Шапалак",   e: "🦋", g: "hasharot", tj: true,  hab: "Боғ, лоғ",            food: "Шаҳди гул",   f: "Аз кирм ба шапалаки зебо табдил меёбад — метаморфоз!" },
    { n: "Мӯрча",     e: "🐜", g: "hasharot", tj: true,  hab: "Хок, кӯл",            food: "Олтинчаҳо",   f: "Бор аз вазни худ ду баробар вазнинтар мекашад!" },
    { n: "Сӯзанак",   e: "🪰", g: "hasharot", tj: false, hab: "Соҳили об",           food: "Ҳашароти хурд", f: "Тезпарвозтарин ҳашарот — то 90 км/соат!" }
  ];

  function groupName(id){ const g = GROUPS.find(x => x.id === id); return g ? g.name : id; }

  function feedback(txt, good){
    const f = $("hvFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ---------- Шиносоӣ ----------
  function renderChips(){
    const box = $("hvGroupChips");
    box.innerHTML = "";
    const all = document.createElement("button");
    all.className = "lb-mode-btn" + (state.group === "all" ? " active" : "");
    all.textContent = `🌍 Ҳама (${ANIMALS.length})`;
    all.onclick = () => { global.OBAudio.click(); state.group = "all"; renderExplore(); };
    box.appendChild(all);
    for(const g of GROUPS){
      const n = ANIMALS.filter(a => a.g === g.id).length;
      const b = document.createElement("button");
      b.className = "lb-mode-btn" + (state.group === g.id ? " active" : "");
      b.textContent = `${g.emoji} ${g.name} (${n})`;
      b.onclick = () => { global.OBAudio.click(); state.group = g.id; renderExplore(); };
      box.appendChild(b);
    }
  }

  function renderExplore(){
    renderChips();
    const box = $("hvGrid");
    box.innerHTML = "";
    const list = state.group === "all" ? ANIMALS : ANIMALS.filter(a => a.g === state.group);
    for(const a of list){
      const card = document.createElement("div");
      card.className = "hv-card";
      card.innerHTML = `
        <div class="em">${a.e}</div>
        <div class="nm">${a.n}</div>
        <div class="gr">${groupName(a.g)}</div>
        ${a.tj ? `<div class="tj">🇹🇯 Тоҷикистон</div>` : ""}
      `;
      card.onclick = () => showAnimal(a);
      box.appendChild(card);
    }
    $("hvDetail").style.display = "none";
  }

  function showAnimal(a){
    global.OBAudio.pop(3);
    const d = $("hvDetail");
    d.style.display = "block";
    d.innerHTML = `
      <div style="display:flex;gap:14px;align-items:flex-start;flex-wrap:wrap;">
        <div style="font-size:64px;">${a.e}</div>
        <div style="flex:1;min-width:220px;">
          <div style="font-size:20px;font-weight:900;">${a.n} ${a.tj ? '<span class="tj" style="font-size:12px;">🇹🇯 Тоҷикистон</span>' : ""}</div>
          <div style="font-size:13px;font-weight:800;color:var(--obs-primary);margin:3px 0 8px;">${groupName(a.g)}</div>
          <div style="font-size:13.5px;line-height:1.6;">
            🏞️ <strong>Муҳити зист:</strong> ${a.hab}<br>
            🍽️ <strong>Ғизо:</strong> ${a.food}<br>
            💡 <strong>Донистанӣ:</strong> ${a.f}
          </div>
        </div>
      </div>
    `;
    d.scrollIntoView({ behavior: "smooth", block: "nearest" });
    feedback(`${a.e} ${a.n} — ${groupName(a.g)}. ${a.f}`);
  }

  // ---------- Ҷудо кун ----------
  function startSort(){
    state.mode = "sort";
    $("hvExploreCard").style.display = "none";
    $("hvSortCard").style.display = "";
    state.sort = {
      list: global.OBQuiz.shuffle(ANIMALS.slice()).slice(0, state.diff === "easy" ? 6 : state.diff === "med" ? 8 : 10),
      i: 0
    };
    state.sortStats = { c: 0, w: 0 };
    askSort();
  }

  function askSort(){
    const s = state.sort;
    const a = s.list[s.i];
    $("hvSortProg").textContent = `Ҳайвон: ${s.i + 1} / ${s.list.length}`;
    $("hvAnimal").textContent = a.e;
    $("hvAnimalName").textContent = a.n;
    const box = $("hvSortOpts");
    box.innerHTML = "";
    const groups = GROUPS.slice();
    groups.forEach(g => {
      const b = document.createElement("button");
      b.className = "obs-opt";
      b.textContent = `${g.emoji} ${g.name}`;
      b.onclick = () => {
        box.querySelectorAll(".obs-opt").forEach(x => x.disabled = true);
        if(g.id === a.g){
          b.classList.add("ok");
          state.sortStats.c++;
          global.OBAudio.good();
          feedback(`✅ Дуруст! ${a.n} — ${g.name} аст.`);
        } else {
          b.classList.add("no");
          box.querySelectorAll(".obs-opt").forEach(x => {
            const gn = GROUPS.find(gg => x.textContent.includes(gg.name));
            if(gn && gn.id === a.g) x.classList.add("ok");
          });
          state.sortStats.w++;
          global.OBAudio.wrong();
          feedback(`❌ Нодуруст — ${a.n} «${groupName(a.g)}» аст, на «${g.name}».`);
        }
        $("hvScore").textContent = `✅${state.sortStats.c} ❌${state.sortStats.w}`;
        setTimeout(() => {
          s.i++;
          if(s.i < s.list.length) askSort();
          else {
            const { c, w } = state.sortStats;
            const total = c + w;
            const score = c * 20 + Math.max(0, 20 - w * 5);
            shell.finish({
              topic: "Гурӯҳбандии ҳайвонот",
              total, correct: c, wrong: w, score,
              won: c >= Math.ceil(total / 2),
              tip: w > 0 ? "Ҳар гурӯҳ хусусияти махсус дорад — кортҳоро боз хонед!" : "Офарин! Ҳамаи ҳайвонотро дуруст ҷудо кардед!"
            });
          }
        }, 1300);
      };
      box.appendChild(b);
    });
  }

  // ---------- Саволҳо ----------
  function buildQuiz(diff){
    const qs = [
      {
        q: "Ширхӯрон чӣ хусусияти асосӣ доранд?",
        opts: global.OBQuiz.optsWith("Бачаҳоро бо шир мепарваранд", ["Тухм мегузоранд", "Пар доранд", "Шаш по доранд"]),
        correct: "Бачаҳоро бо шир мепарваранд",
        expl: "Ҳамаи ширхӯрон — шер, гов, дельфин — бо шир мепарваранд."
      },
      {
        q: "Калтакалос кадом гурӯҳи ҳайвонот аст?",
        opts: global.OBQuiz.optsWith("Хазандагон", ["Обхокиҳо", "Ҳашарот", "Паррандаҳо"]),
        correct: "Хазандагон",
        expl: "Калтакалос хазанда аст — хунсард ва тухмгузор."
      },
      {
        q: "Қурбоқа чаро обхокӣ ҳисоб мешавад?",
        opts: global.OBQuiz.optsWith("Ҳам дар об, ҳам дар хушкӣ зиндагӣ мекунад", ["Фақат дар об зиндагӣ мекунад", "Пар дорад", "Шир мепарварад"]),
        correct: "Ҳам дар об, ҳам дар хушкӣ зиндагӣ мекунад",
        expl: "Обхокиҳо ҳаётро дар ду муҳит мегузаронанд."
      },
      {
        q: "Ҳашарот чанд по доранд?",
        opts: global.OBQuiz.optsWith("Шаш по", ["Чаҳор по", "Ҳашт по", "Ду по"]),
        correct: "Шаш по",
        expl: "Ҳамаи ҳашарот 6 по ва ҷуфт бол доранд."
      },
      {
        q: "Кадом ҳайвон дар Тоҷикистон дар Китоби Сурх ҳифз мешавад?",
        opts: global.OBQuiz.optsWith("Бебр (ирбис)", ["Пингвин", "Крокодил", "Уйқур"]),
        correct: "Бебр (ирбис)",
        expl: "Бебр ширхӯри нодири кӯҳҳои Помир аст."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Кадом ҳайвон ширхӯр аст, вале дар об зиндагӣ мекунад?",
        opts: global.OBQuiz.optsWith("Ғозмоҳӣ (дельфин)", ["Моҳӣ", "Қурбоқа", "Мор"]),
        correct: "Ғозмоҳӣ (дельфин)",
        expl: "Дельфин ширхӯр аст — нафасаш бо шуш аст, на аласто!"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Метаморфоз чист?",
        opts: global.OBQuiz.optsWith("Табдилёбии ҳайвон аз кирм ба шакли калонсол", ["Ҳаракати зуд", "Гузаштани тухм", "Шикори ҳайвон"]),
        correct: "Табдилёбии ҳайвон аз кирм ба шакли калонсол",
        expl: "Шапалак аз кирм → тухм → кирмина → шапалак мегузарад."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("hvQuizCard").style.display = "";
    $("hvQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("hvQuizProg"),
      q: $("hvQuizQ"),
      opts: $("hvQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const { c, w } = state.sortStats;
        const total = r.total + c;
        const correct = r.correct + c;
        const wrong = r.wrong + w;
        const score = r.correct * 25 + c * 5 + Math.max(0, 15 - w * 3);
        shell.finish({
          topic: "Ҷаҳони ҳайвонот",
          total, correct, wrong, score,
          won: correct >= Math.ceil(total / 2),
          tip: wrong > 0 ? "Гурӯҳҳои ҳайвонотро боз омӯзед!" : "Офарин! Шумо ҳайвонотшиноси хуб ҳастед!"
        });
      }
    });
  }

  function reset(diff){
    state.diff = diff;
    state.sortStats = { c: 0, w: 0 };
    $("hvQuizCard").style.display = "none";
    $("hvSortCard").style.display = "none";
    $("hvExploreCard").style.display = "";
    $("hvStatus").textContent = "🦁 Шиносоӣ";
    $("hvScore").textContent = "Ҳол: —";
    $("hvTheory").open = diff === "easy";
    renderExplore();
    feedback("Ҳайвонро интихоб кунед ва фактҳоро хонед!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("[data-mode]").forEach(b => {
      b.onclick = () => {
        global.OBAudio.click();
        if(b.dataset.mode === "sort") startSort();
        else {
          state.mode = "explore";
          $("hvSortCard").style.display = "none";
          $("hvExploreCard").style.display = "";
        }
        document.querySelectorAll("[data-mode]").forEach(x => x.classList.toggle("active", x === b));
      };
    });
    $("hvQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "hayvonot",
      title: "Ҷаҳони ҳайвонот",
      emoji: "🦁",
      minGrade: 1, maxGrade: 7,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
