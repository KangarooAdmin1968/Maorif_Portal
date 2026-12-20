(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "map" };
  let sel = null;
  let camelT = 0;

  const CITIES = [
    { id: "changan", x: 840, y: 200, r: 16, em: "🏯", nm: "Чанъан (Сиъан)", era: "асри II п.м. — XV м.",
      desc: "Пойтахти Чини қадим — нуқтаи оғози Роҳи Абрешим. Абрешими беҳтарин аз ҳаминҷо ба ғарб мерафт." },
    { id: "dun", x: 745, y: 165, r: 15, em: "🕍", nm: "Дунхуан", era: "асрҳои IV–XIV",
      desc: "Шаҳри дарвозаи Чин — корвонҳо дар инҷо тақсим мешуданд: роҳи шимолӣ ё ҷанубӣ." },
    { id: "kashgar", x: 620, y: 200, r: 15, em: "🏜️", nm: "Кошғар", era: "асрҳои II п.м. —",
      desc: "Маркази тиҷоратии Шарқии Туркистон — ҳалқаи байни Чин ва Помир." },
    { id: "sam", x: 505, y: 235, r: 17, em: "⭐", nm: "Самарқанд", era: "асрҳои VIII п.м. — XV м.",
      desc: "Шаҳри бузурги Суғд — маркази Роҳи Абрешим. Темур онро пойтахт кард — кошонӣ ва тилои беназир." },
    { id: "buxoro", x: 445, y: 255, r: 17, em: "🕌", nm: "Бухоро", era: "асри VI п.м. —",
      desc: "Шаҳри муқаддаси исломӣ, пойтахти Сомониён ва Аморати Бухоро — маркази илм ва тиҷорат." },
    { id: "merv", x: 355, y: 265, r: 15, em: "🏺", nm: "Мерв", era: "асрҳои VI п.м. — XV м.",
      desc: "Шаҳри бузурги Хоразмиён — маркази илм ва ҳунар." },
    { id: "bagdod", x: 175, y: 285, r: 15, em: "🌙", nm: "Бағдод", era: "асри VIII —",
      desc: "Пойтахти Хилофати Аббосӣ — маркази илми ҷаҳони исломӣ." },
    { id: "konst", x: 55, y: 185, r: 15, em: "🏛️", nm: "Константинопол", era: "330–1453",
      desc: "Пойтахти Византия — нуқтаи хотимаи Роҳи Абрешим дар Аврупо." }
  ];

  const ROUTE = [[55,185],[175,285],[355,265],[445,255],[505,235],[620,200],[745,165],[840,200]];
  const GOODS = ["🧵 Абрешим", "💰 Зар ва танга", "🌶️ Гаҳоҷираҳо", "💎 Ҳашарот ва санги қимат", "📜 Коғаз", "🐴 Аспҳои аслил", "🎨 Ҳунармандӣ", "📚 Илм ва дин"];

  const BANK = [
    { d: 0, q: "Роҳи Абрешим аз куҷо то куҷо мерафт?", a: "Аз Чин то Аврупо", o: ["Аз Ҳинд то Африқо", "Аз Русия то Амрико", "Танҳо дар Осиё"], e: "Роҳи Абрешим аз Чин ба Аврупо зиёда аз 6000 км тӯл дошт." },
    { d: 0, q: "Номи «Роҳи Абрешим» аз чӣ омадааст?", a: "Аз абрешим — бофтаи бомаҳорат", o: ["Аз аспҳо", "Аз шаҳрҳо", "Аз баҳрҳо"], e: "Абрешими чинӣ асоси савдо буд — аз ин ҷо ном гирифт." },
    { d: 0, q: "Маркази Роҳи Абрешим дар Осиёи Марказӣ кадом буд?", a: "Суғд (Самарқанд, Бухоро)", o: ["Ҳиндустон", "Миср", "Рум"], e: "Суғд маркази асосии Роҳи Абрешим буд." },
    { d: 0, q: "Суғдиён бештар чӣ соҳибкорӣ мекарданд?", a: "Савдогарӣ", o: ["Ҷанг", "Моҳигирӣ", "Бинокорӣ"], e: "Суғдиён савдогарони моҳири Роҳи Абрешим буданд." },
    { d: 1, q: "Роҳи Абрешим тақрибан кай фаъолият мекард?", a: "Асри II п.м. — XV м.", o: ["Асри V м. танҳо", "Асри XX", "Ҳануз фаъол аст"], e: "Зиёда аз 1600 сол фаъолият дошт." },
    { d: 1, q: "Чанъан кадом шаҳр буд?", a: "Пойтахти Чин ва оғози роҳ", o: ["Шаҳри Бохтар", "Пойтахти Рум", "Шаҳри Суғд"], e: "Чанъан пойтахти Чин — оғози роҳ буд." },
    { d: 1, q: "Роҳи Абрешим на танҳо мол, балки чӣ мебурд?", a: "Илм, дин ва фарҳанг", o: ["Танҳо зар", "Танҳо ғалла", "Ҳеҷ чиз"], e: "Аз роҳ на танҳо мол — илм, дин ва фарҳанг ҳам мегузашт." },
    { d: 2, q: "Забони суғдӣ дар роҳ чӣ нақш дошт?", a: "Забони тиҷоратии роҳ", o: ["Забони динӣ", "Забони давлатӣ", "Забони махфӣ"], e: "Забони суғдӣ забони асосии савдогарон буд." },
    { d: 2, q: "Кай Роҳи Абрешим аҳамияти куҳнаро гум кард?", a: "Асри XV бо рушди баҳрӣ", o: ["Асри III", "Асри IX", "Асри XX"], e: "Роҳҳои баҳрӣ арзонтар шуданд — роҳи хушкӣ суст гардид." },
    { d: 2, q: "Корвонсаройҳо чӣ буданд?", a: "Ҷойи истироҳати корвонҳо", o: ["Қасрҳои подшоҳ", "Мактабҳо", "Кӯҳна шаҳрҳо"], e: "Корвонсаройҳо меҳмонхонаҳои роҳ буданд." }
  ];

  function feedback(txt, good){
    const f = $("srFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  const cv = $("srCanvas");
  const ctx2d = cv.getContext("2d");

  function draw(){
    const w = cv.width, h = cv.height;
    ctx2d.clearRect(0,0,w,h);
    // bg land texture
    ctx2d.fillStyle = "#efe3c4";
    ctx2d.fillRect(0,0,w,h);
    // hills
    ctx2d.fillStyle = "#e3d0a5";
    for(let i=0;i<12;i++){
      const x=(i*80+30)%w, y=380-(i%3)*20;
      ctx2d.beginPath();ctx2d.arc(x,y,40,Math.PI,0);ctx2d.fill();
    }
    // route line
    ctx2d.strokeStyle = "#b45309";
    ctx2d.lineWidth = 4;
    ctx2d.setLineDash([10,8]);
    ctx2d.beginPath();
    ctx2d.moveTo(ROUTE[0][0],ROUTE[0][1]);
    for(let i=1;i<ROUTE.length;i++) ctx2d.lineTo(ROUTE[i][0],ROUTE[i][1]);
    ctx2d.stroke();
    ctx2d.setLineDash([]);
    // camel on route
    camelT += 0.003;
    if(camelT>1) camelT=0;
    const seg = Math.floor(camelT*(ROUTE.length-1));
    const st = camelT*(ROUTE.length-1)-seg;
    const ax=ROUTE[seg][0]+(ROUTE[seg+1][0]-ROUTE[seg][0])*st;
    const ay=ROUTE[seg][1]+(ROUTE[seg+1][1]-ROUTE[seg][1])*st;
    ctx2d.font="22px serif";
    ctx2d.fillText("🐪",ax-12,ay-14);
    // cities
    for(const c of CITIES){
      ctx2d.fillStyle = sel===c ? "#d97706" : "#92400e";
      ctx2d.beginPath();ctx2d.arc(c.x,c.y,c.r,0,Math.PI*2);ctx2d.fill();
      ctx2d.strokeStyle="#fff";ctx2d.lineWidth=3;ctx2d.stroke();
      ctx2d.font="16px serif";ctx2d.textAlign="center";
      ctx2d.fillText(c.em,c.x,c.y+6);
      ctx2d.fillStyle="#3f2f14";ctx2d.font="bold 12px 'Segoe UI',sans-serif";
      ctx2d.fillText(c.nm,c.x,c.y+c.r+14);
    }
    // sea labels
    ctx2d.fillStyle="#8a6d3b";ctx2d.font="italic 12px 'Segoe UI',sans-serif";
    ctx2d.fillText("АВРУПО",60,60);
    ctx2d.fillText("ОСИЁИ МАРКАЗӢ",470,420);
    ctx2d.fillText("ЧИН",810,60);
    requestAnimationFrame(draw);
  }

  function showCity(c){
    sel = c;
    const d = $("srDetail");
    d.innerHTML = `
      <div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap;">
        <div style="font-size:50px;">${c.em}</div>
        <div>
          <div style="font-size:20px;font-weight:900;">${c.nm}</div>
          <div style="font-size:13px;font-weight:700;color:var(--ots-muted);">Давра: ${c.era}</div>
        </div>
      </div>
      <div style="margin-top:8px;">💡 ${c.desc}</div>
    `;
    d.style.display = "block";
    global.OTAudio.pop(3);
  }

  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect();
    const x = (e.clientX-r.left)*(cv.width/r.width);
    const y = (e.clientY-r.top)*(cv.height/r.height);
    for(const c of CITIES){
      if(Math.hypot(x-c.x,y-c.y)<=c.r+8){ showCity(c); return; }
    }
  });
  cv.addEventListener("touchstart", e => {
    e.preventDefault();
    const t = e.touches[0];
    const r = cv.getBoundingClientRect();
    const x = (t.clientX-r.left)*(cv.width/r.width);
    const y = (t.clientY-r.top)*(cv.height/r.height);
    for(const c of CITIES){
      if(Math.hypot(x-c.x,y-c.y)<=c.r+8){ showCity(c); return; }
    }
  }, {passive:false});

  const gw = $("srGoods");
  for(const g of GOODS){
    const s = document.createElement("span");
    s.className = "sr-good";
    s.textContent = g;
    gw.appendChild(s);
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
    $("srMapCard").style.display = "none";
    $("srQuizCard").style.display = "block";
    $("srStatus").textContent = "📝 Тест";
    $("srScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("srQuizProg"), q: $("srQuizQ"), opts: $("srQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Роҳи Абрешим" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else {
      state.mode = "map";
      $("srQuizCard").style.display = "none";
      $("srMapCard").style.display = "block";
      $("srStatus").textContent = "🐪 Харита";
      $("srScore").textContent = "Хол: —";
      feedback("Шаҳрҳоро дар харита пахш кунед — ҳар нуқта ҳикояти худро дорад!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "rohi-abreshim",
    title: "Роҳи Абрешим",
    emoji: "🐪",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  draw();

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
