(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const NS = "http://www.w3.org/2000/svg";

  const LAMP_R = 10; // Ом — муқовимати лампа

  // ---------- Сохтори занҷир барои ҳар дараҷа ----------
  const CIRCUITS = {
    easy: {
      type: "series",
      wires: [
        [[60,40],[400,40]], [[400,40],[400,260]], [[400,260],[60,260]], [[60,260],[60,40]]
      ],
      slots: [
        { id:"battery", x:230, y:260, need:"battery", lbl:"Батарея", vert:false },
        { id:"switch",  x:400, y:150, need:"switch",  lbl:"Калид",    vert:true },
        { id:"lamp",    x:230, y:40,  need:"lamp",    lbl:"Лампа",    vert:false }
      ],
      fixed: [ { id:"ammeter", x:340, y:40, need:"ammeter", lbl:"Амперметр", vert:false } ],
      flowPaths: [ [[60,40],[400,40],[400,260],[60,260],[60,40]] ]
    },
    med: {
      type: "series",
      wires: [
        [[60,40],[400,40]], [[400,40],[400,260]], [[400,260],[60,260]], [[60,260],[60,40]]
      ],
      slots: [
        { id:"battery", x:230, y:260, need:"battery", lbl:"Батарея",  vert:false },
        { id:"switch",  x:400, y:150, need:"switch",  lbl:"Калид",    vert:true },
        { id:"lamp",    x:130, y:40,  need:"lamp",    lbl:"Лампа",    vert:false },
        { id:"ammeter", x:320, y:40,  need:"ammeter", lbl:"Амперметр",vert:false },
        { id:"resistor",x:60,  y:150, need:"resistor",lbl:"Муқовимат",vert:true }
      ],
      fixed: [],
      flowPaths: [ [[60,40],[400,40],[400,260],[60,260],[60,40]] ]
    },
    hard: {
      type: "parallel",
      wires: [
        [[60,40],[400,40]], [[400,40],[400,260]], [[400,260],[60,260]], [[60,260],[60,40]],
        [[130,40],[130,260]], [[290,40],[290,260]]
      ],
      slots: [
        { id:"battery", x:230, y:260, need:"battery", lbl:"Батарея",   vert:false },
        { id:"switch",  x:400, y:150, need:"switch",  lbl:"Калид",     vert:true },
        { id:"ammeter", x:340, y:40,  need:"ammeter", lbl:"Амперметр", vert:false },
        { id:"lamp1",   x:130, y:150, need:"lamp",    lbl:"Лампаи 1",  vert:true },
        { id:"lamp2",   x:290, y:150, need:"lamp",    lbl:"Лампаи 2",  vert:true }
      ],
      fixed: [],
      flowPaths: [
        [[60,40],[400,40],[400,260],[60,260],[60,40]],
        [[130,260],[130,40]],
        [[290,260],[290,40]]
      ]
    }
  };

  const COMPONENTS = [
    { id:"battery",  icon:"🔋", name:"Батарея" },
    { id:"lamp",     icon:"💡", name:"Лампа" },
    { id:"switch",   icon:"🔀", name:"Калид" },
    { id:"ammeter",  icon:"Ⓐ", name:"Амперметр" },
    { id:"resistor", icon:"⏚", name:"Муқовимат" }
  ];

  let shell = null;
  let sim = null;
  let cfg = null;
  let state = null;
  let electrons = [];
  let quiz = null;
  let svgEl = null;

  // ---------- Кӯмакӣ ----------
  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function el(tag, attrs){
    const e = document.createElementNS(NS, tag);
    for(const k in (attrs || {})) e.setAttribute(k, attrs[k]);
    return e;
  }
  function pathLen(pts){
    let L = 0;
    for(let i = 1; i < pts.length; i++){
      L += Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
    }
    return L;
  }
  function pathPoint(pts, s){
    let rest = s;
    for(let i = 1; i < pts.length; i++){
      const seg = Math.hypot(pts[i][0]-pts[i-1][0], pts[i][1]-pts[i-1][1]);
      if(rest <= seg && seg > 0){
        const t = rest / seg;
        return [pts[i-1][0] + (pts[i][0]-pts[i-1][0]) * t,
                pts[i-1][1] + (pts[i][1]-pts[i-1][1]) * t];
      }
      rest -= seg;
    }
    return pts[pts.length-1];
  }

  // ---------- Ҳолати физикӣ ----------
  function rTotal(){
    if(!cfg) return LAMP_R;
    if(cfg.type === "parallel") return LAMP_R / 2;
    return LAMP_R + (state ? state.R : 0);
  }
  function current(){
    if(!state || !state.assembled || !state.switchOn) return 0;
    return state.U / rTotal();
  }
  function branchCurrents(){
    const I = current();
    if(cfg && cfg.type === "parallel") return [I/2, I/2];
    return [I];
  }
  function lampPower(){
    const I = current();
    const Ib = cfg && cfg.type === "parallel" ? I/2 : I;
    return Ib * Ib * LAMP_R;
  }

  // ---------- Расмкашии SVG ----------
  function drawWire(pts, live){
    for(let i = 1; i < pts.length; i++){
      svgEl.appendChild(el("line", {
        x1: pts[i-1][0], y1: pts[i-1][1], x2: pts[i][0], y2: pts[i][1],
        "class": "zb-wire" + (live ? " live" : "")
      }));
    }
  }

  function drawSlot(s){
    const g = el("g", { "data-slot": s.id, style: "cursor:pointer" });
    g.appendChild(el("rect", {
      x: s.x - 30, y: s.y - 26, width: 60, height: 52, rx: 10, "class": "zb-slot"
    }));
    const t = el("text", { x: s.x, y: s.y + 2, "text-anchor": "middle", "class": "zb-slot-txt" });
    t.textContent = "?";
    g.appendChild(t);
    const l = el("text", { x: s.x, y: s.y + 18, "text-anchor": "middle", "class": "zb-slot-lbl" });
    l.textContent = s.lbl;
    g.appendChild(l);
    return g;
  }

  function drawBattery(s){
    const g = el("g", { "class": "zb-comp", "data-slot": s.id });
    g.appendChild(el("line", { x1: s.x - 14, y1: s.y - 12, x2: s.x - 14, y2: s.y + 12, stroke: "var(--gs-text)", "stroke-width": 3 }));
    g.appendChild(el("rect", { x: s.x + 6, y: s.y - 16, width: 5, height: 32, fill: "var(--gs-text)" }));
    const plus = el("text", { x: s.x + 24, y: s.y - 8, "class": "zb-label" }); plus.textContent = "+";
    const minus = el("text", { x: s.x - 34, y: s.y - 8, "class": "zb-label" }); minus.textContent = "−";
    const val = el("text", { x: s.x, y: s.y + 40, "text-anchor": "middle", "class": "zb-label val", id: "zbUTxt" });
    val.textContent = "U = " + fmt(state.U, 1) + " В";
    g.append(plus, minus, val);
    return g;
  }

  function drawLamp(s, onPower){
    const g = el("g", { "class": "zb-comp", "data-slot": s.id });
    if(onPower > 0.02){
      const glow = el("circle", { cx: s.x, cy: s.y, r: 26, fill: "#fde047", opacity: Math.min(0.85, 0.2 + onPower * 0.9) });
      g.appendChild(glow);
    }
    g.appendChild(el("circle", { cx: s.x, cy: s.y, r: 15, fill: onPower > 0.02 ? "#fef9c3" : "var(--gs-card-2)", stroke: "var(--gs-text)", "stroke-width": 2.5 }));
    g.appendChild(el("line", { x1: s.x - 10, y1: s.y - 10, x2: s.x + 10, y2: s.y + 10, stroke: "var(--gs-text)", "stroke-width": 2 }));
    g.appendChild(el("line", { x1: s.x + 10, y1: s.y - 10, x2: s.x - 10, y2: s.y + 10, stroke: "var(--gs-text)", "stroke-width": 2 }));
    return g;
  }

  function drawSwitch(s){
    const g = el("g", { "class": "zb-comp", "data-slot": s.id, style: "cursor:pointer" });
    g.appendChild(el("circle", { cx: s.x, cy: s.y - 16, r: 3.5, fill: "var(--gs-text)" }));
    g.appendChild(el("circle", { cx: s.x, cy: s.y + 16, r: 3.5, fill: "var(--gs-text)" }));
    if(state && state.switchOn){
      g.appendChild(el("line", { x1: s.x, y1: s.y - 16, x2: s.x, y2: s.y + 16, stroke: "var(--gs-text)", "stroke-width": 3 }));
    } else {
      g.appendChild(el("line", { x1: s.x, y1: s.y + 16, x2: s.x - 18, y2: s.y - 12, stroke: "var(--gs-text)", "stroke-width": 3 }));
    }
    const l = el("text", { x: s.x - 10, y: s.y + 40, "text-anchor": "end", "class": "zb-label" });
    l.textContent = state && state.switchOn ? "пӯшида" : "кушода";
    g.appendChild(l);
    return g;
  }

  function drawResistor(s){
    const g = el("g", { "class": "zb-comp", "data-slot": s.id });
    g.appendChild(el("rect", { x: s.x - 12, y: s.y - 22, width: 24, height: 44, rx: 4, fill: "var(--gs-card-2)", stroke: "var(--gs-text)", "stroke-width": 2.5 }));
    const l = el("text", { x: s.x + 20, y: s.y + 4, "class": "zb-label val", id: "zbRTxt" });
    l.textContent = "R = " + fmt(state.R, 0) + " Ом";
    g.appendChild(l);
    return g;
  }

  function drawAmmeter(s, val){
    const g = el("g", { "class": "zb-comp", "data-slot": s.id });
    g.appendChild(el("circle", { cx: s.x, cy: s.y, r: 14, fill: "var(--gs-card-2)", stroke: "var(--gs-text)", "stroke-width": 2.5 }));
    const t = el("text", { x: s.x, y: s.y + 5, "text-anchor": "middle", "font-size": 14, "font-weight": 900, fill: "var(--gs-text)" });
    t.textContent = "A";
    const v = el("text", { x: s.x, y: s.y - 22, "text-anchor": "middle", "class": "zb-label val" });
    v.textContent = fmt(val, 2) + " А";
    g.append(t, v);
    return g;
  }

  function drawVoltmeter(lamp){
    // Вольтметр параллелӣ ба лампа — танҳо нишонаи муайяншуда
    const vx = lamp.x + (lamp.vert ? 60 : 0);
    const vy = lamp.vert ? lamp.y : lamp.y + 64;
    const g = el("g");
    g.appendChild(el("circle", { cx: vx, cy: vy, r: 13, fill: "var(--gs-card-2)", stroke: "var(--gs-muted)", "stroke-width": 2 }));
    const t = el("text", { x: vx, y: vy + 4.5, "text-anchor": "middle", "font-size": 13, "font-weight": 900, fill: "var(--gs-muted)" });
    t.textContent = "V";
    const v = el("text", { x: vx, y: vy + 28, "text-anchor": "middle", "class": "zb-label val" });
    const Ib = current() / (cfg.type === "parallel" ? 2 : 1);
    v.textContent = state.assembled && state.switchOn ? fmt(Ib * LAMP_R, 1) + " В" : "0 В";
    if(!lamp.vert){
      g.appendChild(el("line", { x1: lamp.x - 16, y1: lamp.y, x2: vx - 0, y2: vy - 13, stroke: "var(--gs-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
      g.appendChild(el("line", { x1: lamp.x + 16, y1: lamp.y, x2: vx + 0, y2: vy + 13, stroke: "var(--gs-muted)", "stroke-width": 1.5, "stroke-dasharray": "4 3" }));
    }
    g.append(t, v);
    return g;
  }

  function render(){
    svgEl.innerHTML = "";
    const live = state.assembled && state.switchOn;
    cfg.wires.forEach(w => drawWire(w, live));

    // Узлҳои шохаҳо барои параллелӣ
    if(cfg.type === "parallel"){
      [[130,40],[130,260],[290,40],[290,260]].forEach(p => {
        svgEl.appendChild(el("circle", { cx: p[0], cy: p[1], r: 4, "class": "zb-junction" }));
      });
    }

    const lampPowerVal = lampPower();
    const lampMaxP = Math.pow(state.U / (cfg.type === "parallel" ? 2 : 1), 2) / LAMP_R || 1;
    const glowRatio = Math.min(1, lampPowerVal / (lampMaxP || 1));

    for(const s of cfg.slots){
      const placed = state.placed[s.id];
      if(!placed){
        svgEl.appendChild(drawSlot(s));
      } else if(placed === "battery"){
        svgEl.appendChild(drawBattery(s));
      } else if(placed === "lamp"){
        svgEl.appendChild(drawLamp(s, live ? glowRatio : 0));
      } else if(placed === "switch"){
        svgEl.appendChild(drawSwitch(s));
      } else if(placed === "resistor"){
        svgEl.appendChild(drawResistor(s));
      } else if(placed === "ammeter"){
        svgEl.appendChild(drawAmmeter(s, current()));
      }
    }
    for(const s of cfg.fixed){
      if(s.need === "ammeter") svgEl.appendChild(drawAmmeter(s, current()));
    }

    // Вольтметр танҳо пас аз ҷамъшавӣ (параллелӣ ба лампаи аввал)
    if(state.assembled){
      const lamp = cfg.slots.find(s => s.need === "lamp" || s.id === "lamp1");
      if(lamp) svgEl.appendChild(drawVoltmeter(lamp));
    }

    // Электронҳо
    electrons.forEach(e => {
      const path = cfg.flowPaths[e.path];
      const [x, y] = pathPoint(path, e.s % pathLen(path));
      svgEl.appendChild(el("circle", { cx: x, cy: y, r: 3.6, "class": "zb-electron" }));
    });
  }

  // ---------- Электронҳо ----------
  function spawnElectrons(){
    electrons = [];
    cfg.flowPaths.forEach((p, pi) => {
      const L = pathLen(p);
      const n = pi === 0 ? Math.max(6, Math.round(L / 90)) : Math.max(3, Math.round(L / 100));
      for(let i = 0; i < n; i++){
        electrons.push({ path: pi, s: (L / n) * i });
      }
    });
  }

  function tick(dt){
    const I = current();
    const base = 55 + I * 140;
    cfg.flowPaths.forEach((p, pi) => {
      const L = pathLen(p);
      const frac = (cfg.type === "parallel" && pi > 0) ? 0.5 : 1;
      electrons.filter(e => e.path === pi).forEach(e => {
        e.s = (e.s + base * frac * dt) % L;
      });
    });
    render();
  }

  // ---------- Picker (интихоби асбоб) ----------
  function showPicker(slot){
    const card = svgEl.parentElement;
    let box = card.querySelector(".zb-picker");
    if(!box){
      box = document.createElement("div");
      box.className = "zb-picker";
      card.appendChild(box);
    }
    box.innerHTML = "";
    const lbl = document.createElement("span");
    lbl.className = "lb-lbl";
    lbl.textContent = "Барои ҷои «" + slot.lbl + "» интихоб кунед:";
    box.appendChild(lbl);
    COMPONENTS.forEach(c => {
      const b = document.createElement("button");
      b.className = "zb-pick";
      b.textContent = c.icon + " " + c.name;
      b.onclick = () => {
        global.OFAudio.unlock();
        if(c.id === slot.need){
          state.placed[slot.id] = c.id;
          global.OFAudio.good();
          box.remove();
          checkAssembled();
          render();
        } else {
          global.OFAudio.wrong();
          feedback("Ин ҷой барои «" + slot.lbl + "» пешбинӣ шудааст. Аз схема ишораро хонда, асбоби дурустро интихоб кунед.", false);
        }
      };
      box.appendChild(b);
    });
  }

  function checkAssembled(){
    if(cfg.slots.every(s => state.placed[s.id])){
      state.assembled = true;
      status("✅ Занҷир ҷамъ шуд! Калидро пахш кунед.");
      feedback("Офарин! Ҳоло рӯи калид пахш кунед — занҷир пӯшида мешавад ва лампа месӯзад.", true);
      if(state.switchOn){
        spawnElectrons();
        status("⚡ Ҷараён мегузарад!");
      }
      updateHud();
      $("zbRecordBtn").style.display = "";
      $("zbMeasureCard").style.display = "";
      if(cfg.type === "series" && cfg.slots.some(s => s.need === "resistor")){
        $("zbRLbl").style.display = ""; $("zbRSlider").style.display = ""; $("zbRVal").style.display = "";
      }
      addQuizButton();
    }
  }

  function addQuizButton(){
    if($("zbQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "zbQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("zbControls").appendChild(b);
  }

  function feedback(txt, good){
    const f = $("zbFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }
  function status(txt){ $("zbStatus").textContent = txt; }

  // ---------- HUD ----------
  function updateHud(){
    const I = current();
    $("zbI").textContent = "I = " + fmt(I, 2) + " А";
    $("zbU").textContent = "U = " + fmt(state.U, 1) + " В";
    $("zbR").textContent = "R = " + fmt(rTotal(), 0) + " Ом";
    $("zbUVal").textContent = fmt(state.U, 1) + " В";
    if($("zbRVal")) $("zbRVal").textContent = fmt(state.R, 0) + " Ом";
  }

  // ---------- Ченкунӣ ----------
  function recordMeasurement(){
    if(!state.assembled || !state.switchOn){
      feedback("Аввал занҷирро ҷамъ кунед ва калидро пӯшед!", false);
      return;
    }
    const I = current();
    const P = state.U * I;
    state.measurements.push({ U: state.U, R: rTotal(), I, P });
    const n = state.measurements.length;
    $("zbMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(state.U,1)}</td><td>${fmt(rTotal(),0)}</td><td>${fmt(I,2)}</td><td>${fmt(P,1)}</td></tr>`);
    global.OFAudio.click();
    feedback(`Ченкунии №${n} сабт шуд. Параметрҳоро тағйир дода, боз чен кунед (ҳадди ақал 3 ченкунӣ тавсия мешавад).`, true);
  }

  // ---------- Саволҳои назоратӣ ----------
  function shuffle(a){
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }
  function optsWith(correct, wrongs){
    return shuffle([correct].concat(wrongs));
  }

  function buildQuiz(diff){
    const U = [4, 6, 9, 12][rnd(0, 3)];
    const R = [2, 3, 4, 6][rnd(0, 3)];
    const I = U / R;
    const qs = [
      {
        q: "Агар калид кушода бошад, дар занҷир чӣ мешавад?",
        opts: optsWith("Ҷараён қатъ мешавад — лампа хомӯш мегардад",
          ["Лампа равшантар месӯзад", "Шиддат ду баробар мешавад"]),
        correct: "Ҷараён қатъ мешавад — лампа хомӯш мегардад"
      },
      {
        q: `Агар U = ${U} В ва R = ${R} Ом бошад, ҷараён аз қонуни Ом чанд мешавад?`,
        opts: optsWith(fmt(I, 1) + " А", [fmt(I * 2, 1) + " А", fmt(I / 2, 1) + " А", fmt(U * R, 1) + " А"]),
        correct: fmt(I, 1) + " А",
        expl: `I = U / R = ${U} / ${R} = ${fmt(I,1)} А`
      },
      {
        q: "Агар шиддат ду баробар шавад (муқовимат доимӣ), ҷараён чӣ мешавад?",
        opts: optsWith("Ду баробар зиёд мешавад", ["Ду баробар кам мешавад", "Тағйир намекунад"]),
        correct: "Ду баробар зиёд мешавад",
        expl: "I = U / R — ҷараён бо шиддат мутаносиби мустақим аст."
      },
      {
        q: "Амперметр чиро чен мекунад ва чӣ тавр пайваст мешавад?",
        opts: optsWith("Ҷараёнро (А) — пайдарпай", ["Шиддатро (В) — параллелӣ", "Муқовиматро (Ом) — ҳар тарз"]),
        correct: "Ҷараёнро (А) — пайдарпай"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Агар муқовимат се баробар зиёд шавад (U доимӣ), ҷараён чӣ мешавад?",
        opts: optsWith("Се баробар кам мешавад", ["Се баробар зиёд мешавад", "Ду баробар кам мешавад"]),
        correct: "Се баробар кам мешавад"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Дар занҷири параллелӣ шиддат дар ҳар як шоха чӣ гуна аст?",
        opts: optsWith("Дар ҳамаи шохаҳо баробар аст", ["Нисфи шиддати умумӣ", "Ба муқовимат вобаста гуногун"]),
        correct: "Дар ҳамаи шохаҳо баробар аст"
      });
      qs.push({
        q: "Дар занҷири параллелӣ ҷараёни умумӣ чӣ тавр ҳисоб мешавад?",
        opts: optsWith("Ҷамъи ҷараёнҳои ҳамаи шохаҳо", ["Ҳамон ҷараёни як шоха", "Ҳасили зарби ҷараёнҳо"]),
        correct: "Ҷамъи ҷараёнҳои ҳамаи шохаҳо"
      });
    }
    return qs;
  }

  function startQuiz(){
    quiz = { qs: buildQuiz(cfg === CIRCUITS.hard ? "hard" : (cfg === CIRCUITS.med ? "med" : "easy")), i: 0, correct: 0, wrong: 0 };
    $("zbQuizCard").style.display = "";
    $("zbQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    showQuizQ();
  }

  function showQuizQ(){
    const q = quiz.qs[quiz.i];
    $("zbQuizProg").textContent = `Савол: ${quiz.i + 1} / ${quiz.qs.length}`;
    $("zbQuizQ").textContent = q.q;
    const box = $("zbQuizOpts");
    box.innerHTML = "";
    q.opts.forEach(o => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.style.fontSize = "15px";
      b.textContent = o;
      b.onclick = () => {
        box.querySelectorAll(".gs-opt").forEach(x => x.disabled = true);
        if(o === q.correct){
          b.classList.add("ok");
          global.OFAudio.good();
          quiz.correct++;
          feedback(q.expl ? "✅ Дуруст! " + q.expl : "✅ Дуруст!", true);
        } else {
          b.classList.add("no");
          global.OFAudio.wrong();
          quiz.wrong++;
          feedback(q.expl ? "❌ Нодуруст. " + q.expl : "❌ Нодуруст. Бори дигар ба схема ва қонуни Ом назар кунед.", false);
        }
        setTimeout(() => {
          quiz.i++;
          if(quiz.i < quiz.qs.length){
            showQuizQ();
          } else {
            finishLab();
          }
        }, 1400);
      };
      box.appendChild(b);
    });
  }

  function finishLab(){
    const diffKey = cfg === CIRCUITS.hard ? "hard" : (cfg === CIRCUITS.med ? "med" : "easy");
    const total = quiz.qs.length;
    const score = quiz.correct * 25 + Math.min(30, state.measurements.length * 10) + (state.assembled ? 20 : 0);
    shell.finish({
      topic: "Занҷири барқӣ — қонуни Ом (" + (diffKey === "hard" ? "параллелӣ" : "пайдарпай") + ")",
      total,
      correct: quiz.correct,
      wrong: quiz.wrong,
      score,
      won: quiz.correct >= Math.ceil(total / 2),
      tip: quiz.wrong > 0
        ? "Қонуни Ом I = U / R-ро боз такрор кунед: ҷараён бо шиддат мустақим, бо муқовимат баръакс мутаносиб аст."
        : "Аъло! Акнун ченкунии бештар гузаронед ва ҷадвалро пур кунед."
    });
  }

  // ---------- Оғоз / ресет ----------
  function reset(diff){
    cfg = CIRCUITS[diff] || CIRCUITS.easy;
    state = {
      placed: {},
      assembled: false,
      switchOn: false,
      U: 6,
      R: 10,
      measurements: []
    };
    electrons = [];
    quiz = null;

    $("zbUSlider").value = 6;
    $("zbRSlider").value = 10;
    $("zbRLbl").style.display = "none";
    $("zbRSlider").style.display = "none";
    $("zbRVal").style.display = "none";
    $("zbRecordBtn").style.display = "none";
    $("zbMeasureCard").style.display = "none";
    $("zbMeasureBody").innerHTML = "";
    $("zbQuizCard").style.display = "none";
    const qb = $("zbQuizBtn"); if(qb) qb.remove();
    const pk = svgEl.parentElement.querySelector(".zb-picker"); if(pk) pk.remove();

    $("zbTheory").open = cfg === CIRCUITS.easy;
    status(cfg.type === "parallel"
      ? "🔧 Занҷири параллелиро ҷамъ кунед"
      : "🔧 Занҷирро ҷамъ кунед");
    feedback("Рӯи ҷойҳои нишондор («?») пахш кунед ва асбобҳои дурустро ҷойгир кунед.");

    updateHud();
    render();
    sim.start();
  }

  // ---------- init ----------
  document.addEventListener("DOMContentLoaded", () => {
    svgEl = $("zbSvg");
    sim = global.OFSim.create(tick);

    svgEl.addEventListener("click", e => {
      const g = e.target.closest("[data-slot]");
      if(!g) return;
      const slot = cfg.slots.find(s => s.id === g.dataset.slot) || cfg.fixed.find(s => s.id === g.dataset.slot);
      if(!slot) return;
      global.OFAudio.unlock();
      if(state.placed[slot.id] === "switch"){
        state.switchOn = !state.switchOn;
        global.OFAudio.click();
        if(state.switchOn){
          status("⚡ Ҷараён мегузарад!");
          feedback("Ҷараён мегузарад — электронҳоро дар ҳаракат бинед! U ва R-ро тағйир дода, таъсирро мушоҳида кунед.", true);
          spawnElectrons();
        } else {
          status("🔌 Занҷир кушода аст");
          electrons = [];
          feedback("Калид кушода шуд — ҷараён қатъ гардид.", false);
        }
        updateHud();
        render();
      } else if(!state.placed[slot.id]){
        global.OFAudio.click();
        showPicker(slot);
      }
    });

    $("zbUSlider").oninput = e => {
      state.U = Number(e.target.value);
      updateHud();
      render();
    };
    $("zbRSlider").oninput = e => {
      state.R = Number(e.target.value);
      updateHud();
      render();
    };
    $("zbRecordBtn").onclick = recordMeasurement;

    shell = global.OFLabShell.init({
      gameId: "zanjir-barq",
      title: "Занҷири барқӣ",
      emoji: "💡",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(p) sim.pause(); else sim.start(); }
    });
    shell.restart();
  });
})(window);
