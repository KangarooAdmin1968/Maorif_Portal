(function(){
  "use strict";

  // Китобҳо: pd = асари домени ҷамъиятӣ (порчаи кӯтоҳ дорад)
  const BOOKS = [
    { id:"yoddoshtho", t:"Ёддоштҳо", a:"Садриддин Айнӣ", g:"қисса", grades:[5,11], c1:"#6d28d9", c2:"#a78bfa", emoji:"📖",
      desc:"Автобиографияи бузурги Айнӣ — ҳаёти кӯдакӣ, мактаб ва ҷамъияти Осиёи Марказӣ дар ибтидои асри XX.",
      note:"Асари ҳифзшаванда — матни пурраро аз нашри расмӣ хонед." },
    { id:"doxunda", t:"Дохунда", a:"Садриддин Айнӣ", g:"қисса", grades:[6,11], c1:"#4c1d95", c2:"#8b5cf6", emoji:"📕",
      desc:"Ҳикояти марди меҳнатдӯст — аз фоҷеаҳои зиндагӣ то дастовардҳои шахсӣ.",
      note:"Асари ҳифзшаванда — тавсиф ва хулоса." },
    { id:"shohnoma", t:"Шоҳнома", a:"Абулқосим Фирдавсӣ", g:"достон", grades:[6,11], c1:"#7c2d12", c2:"#ea580c", emoji:"⚔️", pd:true,
      desc:"Достони миллии форсизабонон — таърих ва афсонаҳои Эрону Тоҷикистон то асри VII.",
      excerpt:"Ба номи Худованди ҷону хирад,\nки з-ин гузашта сухан не мад.\nХудованди Номи ва Нишон,\nХудованди Ҷаҳон Афарин ва Сипор.",
      note:"Асари домени ҷамъиятӣ — порчаи аввал." },
    { id:"guliston", t:"Гулистон", a:"Саъдии Шерозӣ", g:"ҳикоя", grades:[5,11], c1:"#065f46", c2:"#34d399", emoji:"🌹", pd:true,
      desc:"Маҷмӯаи ҳикоятҳо, нақлҳо ва суханони ахлоқии Саъдӣ — яке аз асарҳои хонданитарини Шарқ.",
      excerpt:"Ҳикоят: Мардум аз мулки фарёд мебурданд, зеро шоҳ беадолат карда буд. Саъдӣ гуфт: «Ҳар кӣ ҷоҳил бошад, на тавонист, ки аз гуноҳаш пушемон шавад, агар ҳазор бор ба ӯ гӯӣ.»",
      note:"Асари домени ҷамъиятӣ — порчаи тарҷума." },
    { id:"buston", t:"Бӯстон", a:"Саъдии Шерозӣ", g:"шеър", grades:[7,11], c1:"#0f766e", c2:"#2dd4bf", emoji:"🌷", pd:true,
      desc:"Маснавии ҳикмат ва ахлоқ — Саъдӣ дар даҳ боб суханҳои абадӣ менависад.",
      excerpt:"Банӣ одам аъзои якдигаранд,\nки дар офариниш за як ҷавҳаранд.\nЧу ӯзве ба дард оварад рӯзгор,\nдигар ӯзвҳоро на монад қарор.",
      note:"Асари домени ҷамъиятӣ." },
    { id:"masnavi", t:"Маснавии маънавӣ", a:"Ҷалолуддини Балхӣ", g:"достон", grades:[8,11], c1:"#831843", c2:"#db2777", emoji:"🌀", pd:true,
      desc:"Шаш ҷилди ҳикоятҳо ва ҳикматҳои ирфонӣ — асари асосии Румӣ.",
      excerpt:"Бишнав аз най чун ҳикоят мекунад,\nаз ҷудоиҳо шикоят мекунад.",
      note:"Асари домени ҷамъиятӣ — мисраъҳои машҳур." },
    { id:"ruboiyot", t:"Рубоиёт", a:"Умари Хайём", g:"шеър", grades:[7,11], c1:"#713f12", c2:"#a16207", emoji:"🍷", pd:true,
      desc:"Рубоиҳои машҳури Хайём — ҳикмат дар чор мисраъ.",
      excerpt:"Ин кӯҳи куҳан ва торикӣ бояд гузашт,\nбар мо ни як хабар ояд, ни нигоҳи кас.\nҲаракат кун, то пеш аз он ки торикӣ бишавад ҳама,\nҳар кӣ чироғ дорад, роҳро ҷӯяд дар торикӣ.",
      note:"Асари домени ҷамъиятӣ — тарҷумаи адабӣ." },
    { id:"ezop", t:"Масалҳои Эзоп", a:"Эзоп", g:"афсона", grades:[1,4], c1:"#1d4ed8", c2:"#60a5fa", emoji:"🦊", pd:true,
      desc:"Масалҳои кӯтоҳ бо ҳайвонот — аз ҳар масал як сабақи ахлоқӣ баромад мекунад.",
      excerpt:"Рӯбоҳ дид, ки дар беғор ангур ҳаст. Чанд бор ҷаҳид, нарасид. Гуфт: «Ҳанӯз ангур нарсида аст» — ва рафт.\nСабақ: Ҳар кӣ чизе наметавонад, онро куҳна мегӯяд.",
      note:"Асари домени ҷамъиятӣ." },
    { id:"guliver", t:"Сафари Гулливер", a:"Ҷонатан Свифт", g:"роман", grades:[4,9], c1:"#0c4a6e", c2:"#0ea5e9", emoji:"🗺️",
      desc:"Сафари доктор Гулливер ба кишвари лилипутҳо ва девҳо — ҳаҷвия ва саргузашт.",
      note:"Асари ҳифзшаванда (тарҷумаҳо гуногунанд) — тавсиф." },
    { id:"tom", t:"Саёҳати Том Сойер", a:"Марк Твен", g:"роман", grades:[4,9], c1:"#164e63", c2:"#06b6d4", emoji:"🚢",
      desc:"Саргузаштҳои писари зирак дар соҳили дарёи Миссисипӣ — китоби маъруфтарини кӯдакон.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"oliver", t:"Оливер Твист", a:"Чарлз Диккенс", g:"роман", grades:[6,11], c1:"#3f3f46", c2:"#71717a", emoji:"🏙️",
      desc:"Ҳикояти кӯдаки ятим дар Лондони асри XIX — мубориза барои зиндагӣ ва инсондӯстӣ.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"shohzoda", t:"Шоҳзодаи хурд", a:"Антуан де Сент-Экзюпери", g:"афсона", grades:[4,11], c1:"#7f1d1d", c2:"#ef4444", emoji:"👑",
      desc:"Афсонаи фалсафӣ дар бораи дӯстӣ, мисолият ва чизҳои нодида — аз 300+ забон тарҷума шудааст.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"hasan", t:"Ҳасани аробакаш", a:"Мирзо Турсунзода", g:"қисса", grades:[6,11], c1:"#57534e", c2:"#a8a29e", emoji:"🚢",
      desc:"Ҳикояти Ҳасан — марди меҳнатдӯст, ки бо мушкилот мубориза мебарад.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"shodi", t:"Шодӣ", a:"Ҷалол Икромӣ", g:"роман", grades:[8,11], c1:"#1e3a8a", c2:"#3b82f6", emoji:"🏰",
      desc:"Романи таърихӣ дар бораи Бухорои асри XIX — зиндагии шаҳр ва мардумаш.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"firdavsi-r", t:"Фирдавсӣ", a:"Сотим Улуғзода", g:"роман", grades:[9,11], c1:"#4a044e", c2:"#a21caf", emoji:"📜",
      desc:"Романи таърихӣ дар бораи ҳаёти Фирдавсӣ — муаллифи «Шоҳнома».",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"devon-hofiz", t:"Девони Ҳофиз", a:"Ҳофизи Шерозӣ", g:"шеър", grades:[8,11], c1:"#78350f", c2:"#d97706", emoji:"🌙", pd:true,
      desc:"Ғазалиёти Ҳофиз — устоди ғазали шарқӣ.",
      excerpt:"Агар он турк шерозӣ ба даст орад дил маро,\nба холи ҳиндуяш бахшам Самарқанду Бухороро.",
      note:"Асари домени ҷамъиятӣ — мисраъҳои аввал." },
    { id:"kalila", t:"Калилу Димна", a:"Бидпай / тарҷумаи Рӯдакӣ", g:"афсона", grades:[4,8], c1:"#14532d", c2:"#22c55e", emoji:"🐺",
      desc:"Маҷмӯаи қадимтарини масалҳои ҳайвонот — аз Ҳиндустони қадим то адабиёти тоҷик.",
      note:"Асари ҳифзшаванда (тарҷумаҳои гуногун) — тавсиф." },
    { id:"gitanjali", t:"Гитанҷалӣ", a:"Рабиндранат Тагор", g:"шеър", grades:[9,11], c1:"#831843", c2:"#ec4899", emoji:"🌸",
      desc:"Маҷмӯаи шеърҳои Тагор — барои он ҷоизаи Нобели адабиёт (1913) гирифта шуд.",
      note:"Асари ҳифзшаванда — тавсиф." },
    { id:"sinboland", t:"Синдбоди баҳрӣ", a:"Афсонаи халқӣ (Ҳазор як шаб)", g:"афсона", grades:[2,6], c1:"#0e7490", c2:"#22d3ee", emoji:"⛵", pd:true,
      desc:"Сафарҳои аҷиби Синдбод — аз «Ҳазор як шаб»-и машҳур.",
      excerpt:"Синдбод ба кӯҳе расид, ки аз моҳияи бузург сохта шуда буд. Ҳар шаб моҳӣ бо номи Аллоҳ бошаъз мегузашт...",
      note:"Асари домени ҷамъиятӣ — порчаи тарҷума." }
  ];

  const GENRES = [
    { id:"all",     label:"Ҳама" },
    { id:"шеър",    label:"🎤 Шеърҳо" },
    { id:"ҳикоя",   label:"📝 Ҳикояҳо" },
    { id:"қисса",   label:"📕 Қиссаҳо" },
    { id:"роман",   label:"📚 Романҳо" },
    { id:"достон",  label:"📜 Достонҳо" },
    { id:"афсона",  label:"🦊 Афсонаҳо" }
  ];

  const GCHIPS = [
    { id:"all", label:"Ҳама синфҳо" },
    { id:"1-4", label:"🌱 1–4" },
    { id:"5-9", label:"📗 5–9" },
    { id:"10-11", label:"🎓 10–11" }
  ];

  const shell = OALabShell.init({
    title: "Китобхонаи электронӣ", emoji: "📖",
    gameId: "kitobxona",
    minGrade: 1, maxGrade: 11
  });

  let genre = "all", gchip = "all", searchQ = "", favMode = false;

  function favs(){
    try{ return JSON.parse(localStorage.getItem("oa_favbooks") || "[]"); }catch(e){ return []; }
  }
  function setFavs(l){
    localStorage.setItem("oa_favbooks", JSON.stringify(l));
    document.getElementById("bkFavCount").textContent = "❤️ " + l.length;
  }
  function isFav(id){ return favs().includes(id); }
  function toggleFav(id){
    let l = favs();
    l = l.includes(id) ? l.filter(x => x !== id) : l.concat(id);
    setFavs(l);
    renderGrid();
  }

  function inGrade(b){
    if(gchip === "all") return true;
    const lo = gchip === "1-4" ? 1 : gchip === "5-9" ? 5 : 10;
    const hi = gchip === "1-4" ? 4 : gchip === "5-9" ? 9 : 11;
    return b.grades[0] <= hi && b.grades[1] >= lo;
  }

  function filtered(){
    return BOOKS.filter(b => {
      if(favMode && !isFav(b.id)) return false;
      if(genre !== "all" && b.g !== genre) return false;
      if(!inGrade(b)) return false;
      if(searchQ){
        const q = searchQ.toLowerCase();
        return b.t.toLowerCase().includes(q) || b.a.toLowerCase().includes(q) || b.g.includes(q);
      }
      return true;
    });
  }

  function renderChips(){
    const gc = document.getElementById("bkChips");
    gc.innerHTML = "";
    GENRES.forEach(g => {
      const b = document.createElement("button");
      b.className = "bk-chip" + (genre === g.id ? " active" : "");
      b.textContent = g.label;
      b.onclick = () => { OAAudio.click(); genre = g.id; renderChips(); renderGrid(); };
      gc.appendChild(b);
    });
    const gg = document.getElementById("bkGradeChips");
    gg.innerHTML = "";
    GCHIPS.forEach(g => {
      const b = document.createElement("button");
      b.className = "bk-chip" + (gchip === g.id ? " active" : "");
      b.textContent = g.label;
      b.onclick = () => { OAAudio.click(); gchip = g.id; renderChips(); renderGrid(); };
      gg.appendChild(b);
    });
  }

  function renderGrid(){
    const box = document.getElementById("bkGrid");
    box.innerHTML = "";
    const list = filtered();
    if(!list.length){
      box.innerHTML = `<div style="grid-column:1/-1;padding:20px;text-align:center;color:var(--oas-muted);">${favMode ? "Ҳеҷ китоби дӯстдошта нест — аз рӯйхати асосӣ ❤️ кунед!" : "Ҳеҷ китоб ёфт нашуд"}</div>`;
      return;
    }
    list.forEach(b => {
      const el = document.createElement("div");
      el.className = "bk-card";
      el.innerHTML = `
        <button class="bk-fav" title="Дӯстдошта">${isFav(b.id) ? "❤️" : "🤍"}</button>
        <div class="bk-cover" style="background:linear-gradient(135deg,${b.c1},${b.c2})">${b.emoji}</div>
        <div class="bk-t">${b.t}</div>
        <div class="bk-a">${b.a}</div>
        <div class="bk-badges">
          <span class="bk-bd">${b.g}</span>
          <span class="bk-bd gr">${b.grades[0]}–${b.grades[1]} синф</span>
          ${b.pd ? '<span class="bk-bd gr" style="background:#10b981;color:#fff;">📖 мутолиа</span>' : ''}
        </div>
      `;
      el.querySelector(".bk-fav").onclick = e => { e.stopPropagation(); OAAudio.pop(2); toggleFav(b.id); };
      el.onclick = () => { OAAudio.pop(2); showDetail(b); };
      box.appendChild(el);
    });
    document.getElementById("bkStatus").textContent = `📖 ${list.length} китоб`;
  }

  function showDetail(b){
    const d = document.getElementById("bkDetail");
    d.style.display = "block";
    d.innerHTML = `
      <h3>${b.emoji} «${b.t}»</h3>
      <div style="font-weight:800;color:var(--oas-muted);font-size:13px;">${b.a} • ${b.g} • синфҳои ${b.grades[0]}–${b.grades[1]}</div>
      <p style="margin:8px 0;font-size:14px;line-height:1.5;">${b.desc}</p>
      ${b.excerpt ? `<div class="bk-excerpt">${b.excerpt}</div>` : ""}
      <div style="font-size:11.5px;color:var(--oas-muted);margin-top:8px;">${b.note}</div>
    `;
    d.scrollIntoView({behavior:"smooth", block:"nearest"});
    document.getElementById("bkFeedback").textContent = `«${b.t}» — тавсифашро хонед!`;
  }

  document.getElementById("bkSearch").addEventListener("input", e => {
    searchQ = e.target.value; renderGrid();
  });

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
      favMode = b.dataset.mode === "fav";
      renderGrid();
    };
  });

  // Бор гузоштани аввалро ҳамчун машқ қайд мекунем (барои дастоварди «Китобдори ҷавон»)
  if(!shell.ctx.profile.games || !shell.ctx.profile.games.kitobxona){
    PlatformBridge.saveResult({
      gameId:"kitobxona", gameTitle:"Китобхонаи электронӣ",
      grade: shell.ctx.grade, topic:"explore",
      total:1, correct:1, wrong:0, score:5, accuracy:100, seconds:30, won:true,
      tip:"Китобхонаро кушоед — ҳар китоб саҳифаи нави дониш аст."
    });
  }

  setFavs(favs());
  renderChips();
  renderGrid();
})();
