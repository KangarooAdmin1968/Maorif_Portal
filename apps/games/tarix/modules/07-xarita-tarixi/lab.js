
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "map", era: 0 };
  let selRegion = null;

  // Минтақаҳо — полигонҳои схемавӣ [x,y, ...]
  const REGIONS = [
    { id: "xorezm", nm: "Хоразм", poly: [[90,110],[220,90],[250,170],[190,230],[100,210]] },
    { id: "sughd", nm: "Суғд / Зарафшон", poly: [[400,140],[540,110],[560,200],[460,240],[390,200]] },
    { id: "fargona", nm: "Фарғона", poly: [[560,110],[720,90],[780,160],[700,220],[560,200]] },
    { id: "bactria", nm: "Бохтар / Балх", poly: [[190,230],[390,200],[460,240],[430,340],[240,350],[160,290]] },
    { id: "khuttal", nm: "Хуталон / Вахш", poly: [[430,340],[560,300],[640,340],[600,420],[460,420]] },
    { id: "badax", nm: "Бадахшон / Помир", poly: [[640,340],[780,290],[860,360],[800,430],[600,420]] },
    { id: "sirdarya", nm: "Водии Сирдарё", poly: [[560,200],[700,220],[640,340],[560,300],[460,240]] },
    { id: "khurasan", nm: "Хуросон", poly: [[60,290],[160,290],[240,350],[200,430],[80,430]] }
  ];

  // Давраҳо: label + ранги давлат барои ҳар минтақа
  const ERAS = [
    { nm: "~500 п.м. — Ҳахоманишиён", map: {
        xorezm: ["#c9a76f","Хоразм — вилояти Ҳахоманишиён"],
        sughd: ["#c9a76f","Суғд — вилояти Ҳахоманишиён"],
        fargona: ["#d4bc86","Фарғона — ҳамшафати шимолӣ"],
        bactria: ["#c9a76f","Бохтар — сатрапии бонуфузи Ҳахоманишиён"],
        khuttal: ["#c9a76f","Хуталон — ҷузъи Бохтар"],
        badax: ["#d4bc86","Бадахшон — қабилаҳои мустақил"],
        sirdarya: ["#c9a76f","Сирдарё — марзи шимолии империя"],
        khurasan: ["#c9a76f","Хуросон — қисми империя"]
      },
      desc: "Давлати Ҳахоманишиён тамоми Осиёи Марказиро дар бар мегирифт. Куруши Кабир империяи бузург сохт." },
    { nm: "~900 м. — Сомониён", map: {
        xorezm: ["#b45309","Хоразм — вилояти шимолӣ"],
        sughd: ["#b45309","Суғд — маркази давлат"],
        fargona: ["#b45309","Фарғона — вилояти шарқӣ"],
        bactria: ["#b45309","Бохтар — ҷануби давлат"],
        khuttal: ["#b45309","Хуталон — ҷанубу шарқ"],
        badax: ["#8a5a2b","Бадахшон — марзи кӯҳӣ"],
        sirdarya: ["#b45309","Сирдарё — маркази тиҷорат"],
        khurasan: ["#b45309","Хуросон — ғарби давлат"]
      },
      desc: "Давлати Сомониён (819–999) бо пойтахт Бухоро — аҳди тиллоии илм, адаб ва забони форсӣ." },
    { nm: "~1600 — Хонигариҳо", map: {
        xorezm: ["#7c5a3a","Хонигарии Хива"],
        sughd: ["#b45309","Аморати Бухоро"],
        fargona: ["#6b8e23","Хонигарии Қӯқанд"],
        bactria: ["#b45309","Аморати Бухоро — ҷануб"],
        khuttal: ["#b45309","Аморати Бухоро — Вахш"],
        badax: ["#8a5a2b","Бадахшон — мустақил"],
        sirdarya: ["#6b8e23","Хонигарии Қӯқанд"],
        khurasan: ["#96608a","Давлати Сафавӣ (Эрон)"]
      },
      desc: "Дар асри XVI–XIX минтақа се хонигарӣ дошт: Аморати Бухоро, Хива ва Қӯқанд." },
    { nm: "~1940 — Шӯравӣ", map: {
        xorezm: ["#b91c1c","ҶШС Ӯзбекистон"],
        sughd: ["#c0392b","ҶШС Тоҷикистон (аз 1929)"],
        fargona: ["#b91c1c","ҶШС Ӯзбекистон"],
        bactria: ["#8a5a2b","Афғонистон"],
        khuttal: ["#c0392b","ҶШС Тоҷикистон — Вахш"],
        badax: ["#c0392b","ВМКБ — ҶШС Тоҷикистон"],
        sirdarya: ["#b91c1c","ҶШС Ӯзбекистон"],
        khurasan: ["#96608a","Эрон"]
      },
      desc: "Соли 1929 ҶШС Тоҷикистон ташкил ёфт. То он — ҶМШС Тоҷикистон дар ҳайати Ӯзбекистон (1924)." },
    { nm: "1991 — Истиқлолият", map: {
        xorezm: ["#3b82a0","Ӯзбекистон"],
        sughd: ["#b45309","Тоҷикистон (Зарафшон)"],
        fargona: ["#3b82a0","Ӯзбекистон"],
        bactria: ["#8a5a2b","Афғонистон"],
        khuttal: ["#b45309","Тоҷикистон (Хатлон)"],
        badax: ["#b45309","ВМКБ — Тоҷикистон"],
        sirdarya: ["#3b82a0","Ӯзбекистон"],
        khurasan: ["#96608a","Эрон"]
      },
      desc: "9 сентябри 1991 Тоҷикистон истиқлолияти давлатиро эълон кард." }
  ];

  const REGION_INFO = {
    xorezm: "Хоразм — минтақаи бостон дар поёноби Амударё. Кӯҳна шаҳрҳо: Хива, Урганҷ.",
    sughd: "Суғд — маркази Роҳи Абрешим. Шаҳрҳо: Самарқанд, Бухоро, Панҷакент.",
    fargona: "Фарғона — водии сероб байни кӯҳҳо; қадим бо аспҳои аслил машҳур.",
    bactria: "Бохтар — минтақаи таърихии ҷанубӣ; пойтахташ Балх — «модари шаҳрҳо».",
    khuttal: "Хуталон — водии Вахш; пойтахти таърихиаш Ҳулбук.",
    badax: "Бадахшон — кӯҳҳои Помир; халқи помирӣ бо фарҳанги мустаъм.",
    sirdarya: "Сирдарё — сарҳади шимолии Мовароуннаҳр; Хуҷанд дар соҳили он.",
    khurasan: "Хуросон — минтақаи таърихии ғарбӣ; шаҳрҳо: Нишопур, Мерв."
  };

  const BANK = [
    { d: 0, q: "Сомониён пойтахташон кадом шаҳр буд?", a: "Бухоро", o: ["Хива", "Қӯқанд", "Душанбе"], e: "Бухоро пойтахти Сомониён буд." },
    { d: 0, q: "Кадом давлат Суғдро 500 п.м. соҳибӣ мекард?", a: "Ҳахоманишиён", o: ["Сомониён", "Шӯравӣ", "Темуриён"], e: "Ҳахоманишиён тамоми Осиёи Марказиро фаро гирифт." },
    { d: 0, q: "Тоҷикистон кай истиқлол шуд?", a: "1991", o: ["1929", "1945", "1989"], e: "9 сентябри 1991 — Истиқлолияти давлатӣ." },
    { d: 0, q: "Хуталон дар кадом водӣ буд?", a: "Вахш", o: ["Зарафшон", "Фарғона", "Сирдарё"], e: "Хуталон дар водии Вахш ҷойгир буд." },
    { d: 1, q: "Асри XVI–XIX минтақа чанд хонигарӣ дошт?", a: "3 — Бухоро, Хива, Қӯқанд", o: ["1 — фақат Бухоро", "2", "5"], e: "Се хонигарӣ ҳукмронӣ мекард." },
    { d: 1, q: "ҶШС Тоҷикистон кай ташкил ёфт?", a: "1929", o: ["1924", "1936", "1991"], e: "16 октябри 1929 ҶШС Тоҷикистон ташкил шуд." },
    { d: 1, q: "Бохтар маркази таърихиаш кадом шаҳр буд?", a: "Балх", o: ["Хива", "Самарқанд", "Нишопур"], e: "Балх — «модари шаҳрҳо» — пойтахти Бохтар." },
    { d: 2, q: "ҶМШС Тоҷикистон дар ҳайати кадом ҷумҳурӣ буд?", a: "ҶШС Ӯзбекистон", o: ["ҶШС Русия", "ҶШС Қазоқистон", "ҶШС Туркманистон"], e: "Соли 1924–1929 ҶМШС Тоҷикистон ҷузъи Ӯзбекистон буд." },
    { d: 2, q: "ВМКБ чӣ маънӣ дорад?", a: "Вилояти Мухтори Кӯҳистони Бадахшон", o: ["Вилояти Маскав", "Водии Мургоб", "Вилояти Марказӣ"], e: "ВМКБ вилояти мухтори Тоҷикистон дар кӯҳҳои Помир." },
    { d: 2, q: "Хоразм дар кадом қисм ҷойгир аст?", a: "Поёноби Амударё — шимолу ғарб", o: ["Ҳамалкӯҳи Помир", "Водии Вахш", "Водии Зарафшон"], e: "Хоразм дар поёноби Амударё — назди баҳри Арал." }
  ];

  function feedback(txt, good){
    const f = $("xmFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  const cv = $("xmCanvas");
  const c = cv.getContext("2d");

  function inPoly(px, py, poly){
    let inside = false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
      if(((yi>py)!==(yj>py)) && (px < (xj-xi)*(py-yi)/(yj-yi)+xi)) inside=!inside;
    }
    return inside;
  }

  function draw(){
    const era = ERAS[state.era];
    c.clearRect(0,0,cv.width,cv.height);
    // bg
    c.fillStyle="#e8dcc0";c.fillRect(0,0,cv.width,cv.height);
    // rivers (схематикӣ)
    c.strokeStyle="#7fb3d5";c.lineWidth=5;
    c.beginPath();c.moveTo(60,80);c.quadraticCurveTo(300,180,60,300);c.stroke(); // Амударё
    c.beginPath();c.moveTo(840,70);c.quadraticCurveTo(700,130,560,160);c.stroke(); // Сирдарё
    c.fillStyle="#5b8db8";c.font="italic 12px 'Segoe UI',sans-serif";
    c.fillText("Амударё",70,140);
    c.fillText("Сирдарё",700,110);
    // regions
    for(const r of REGIONS){
      const info = era.map[r.id];
      c.beginPath();
      c.moveTo(r.poly[0][0],r.poly[0][1]);
      for(let i=1;i<r.poly.length;i++) c.lineTo(r.poly[i][0],r.poly[i][1]);
      c.closePath();
      c.fillStyle = info[0];
      c.globalAlpha = selRegion===r.id ? 0.95 : 0.75;
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = selRegion===r.id ? "#fff" : "#5c422a";
      c.lineWidth = selRegion===r.id ? 4 : 2;
      c.setLineDash([6,4]); // сарҳади тахминӣ
      c.stroke();
      c.setLineDash([]);
      // label
      const cx = r.poly.reduce((s,p)=>s+p[0],0)/r.poly.length;
      const cy = r.poly.reduce((s,p)=>s+p[1],0)/r.poly.length;
      c.fillStyle="#fff";c.font="bold 12px 'Segoe UI',sans-serif";c.textAlign="center";
      c.fillText(r.nm,cx,cy);
    }
    // title
    c.fillStyle="#3f2f14";c.font="bold 15px 'Segoe UI',sans-serif";c.textAlign="center";
    c.fillText(era.nm, cv.width/2, 24);
  }

  function showRegion(r){
    selRegion = r.id;
    const era = ERAS[state.era];
    const d = $("xmDetail");
    d.innerHTML = `
      <div style="font-size:18px;font-weight:900;">📍 ${r.nm}</div>
      <div style="font-size:13px;font-weight:700;color:var(--ots-muted);margin:2px 0 6px;">Давра: ${era.nm}</div>
      <div><strong>Давлат:</strong> ${era.map[r.id][1]}</div>
      <div style="margin-top:6px;">💡 ${REGION_INFO[r.id]}</div>
    `;
    d.style.display = "block";
    global.OTAudio.pop(3);
    draw();
  }

  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect();
    const x=(e.clientX-r.left)*(cv.width/r.width), y=(e.clientY-r.top)*(cv.height/r.height);
    for(const reg of REGIONS) if(inPoly(x,y,reg.poly)){ showRegion(reg); return; }
  });
  cv.addEventListener("touchstart", e => {
    e.preventDefault();
    const t=e.touches[0];
    const r = cv.getBoundingClientRect();
    const x=(t.clientX-r.left)*(cv.width/r.width), y=(t.clientY-r.top)*(cv.height/r.height);
    for(const reg of REGIONS) if(inPoly(x,y,reg.poly)){ showRegion(reg); return; }
  }, {passive:false});

  function renderEras(){
    const box = $("xmEras");
    box.innerHTML = "";
    ERAS.forEach((era,i) => {
      const b = document.createElement("button");
      b.className = "xm-era" + (i===state.era ? " active" : "");
      b.textContent = era.nm;
      b.onclick = () => {
        state.era = i; selRegion = null;
        $("xmDetail").style.display = "none";
        renderEras(); draw();
        feedback(era.desc, null);
        global.OTAudio.click();
      };
      box.appendChild(b);
    });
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
    $("xmMapCard").style.display = "none";
    $("xmQuizCard").style.display = "block";
    $("xmStatus").textContent = "📝 Тест";
    $("xmScore").textContent = "Хол: …";
    feedback("Ба саволҳо ҷавоб диҳед — ҳар ҷавоб шарҳ дорад!", null);
    global.OTQuiz.create({
      prog: $("xmQuizProg"), q: $("xmQuizQ"), opts: $("xmQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "✅ Дуруст! " + expl : "❌ Нодуруст! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "Харитаи таърихӣ" });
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
      $("xmQuizCard").style.display = "none";
      $("xmMapCard").style.display = "block";
      $("xmStatus").textContent = "🗺️ Харита";
      $("xmScore").textContent = "Хол: —";
      feedback("Давраеро интихоб кунед ва минтақаҳоро дар харита пахш кунед!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "xarita-tarixi",
    title: "Харитаи таърихӣ",
    emoji: "🗺️",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderEras();
  draw();
  feedback(ERAS[0].desc, null);

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
