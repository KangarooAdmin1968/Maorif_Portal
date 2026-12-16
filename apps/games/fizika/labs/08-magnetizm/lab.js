(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 300;

  let shell, sim, ctx, state;

  // Магнит: маркази (220,150), андоза 120×26, N дар тарафи рост
  const MX = 220, MY = 150, MW = 120, MH = 26;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }

  // Диполи магнитӣ: B ∝ 3(m·r̂)r̂ − m ; m ба самти N нигаронида шудааст (+x)
  function fieldAt(x, y){
    const dx = x - MX, dy = y - MY;
    const r2 = dx * dx + dy * dy + 40; // ҳамворкунӣ барои ҷидди магнит
    const r = Math.sqrt(r2);
    const ux = dx / r, uy = dy / r;
    const dot = ux; // m = (1,0)
    const k = 1 / (r * r * r);
    let bx = k * (3 * dot * ux - 1);
    let by = k * (3 * dot * uy);
    const bl = Math.hypot(bx, by) || 1;
    return { x: bx / bl, y: by / bl, strength: bl };
  }

  // Электромагнит: майдон ~ N·I нисбӣ (барои намоиш)
  function emPower(){ return state.I * state.N; }

  function drawMagnet(){
    const g = ctx;
    // Ҷисми магнит: S (кабуд, чап) | N (сурх, рост)
    g.fillStyle = "#3b82f6";
    g.fillRect(MX - MW / 2, MY - MH / 2, MW / 2, MH);
    g.fillStyle = "#dc2626";
    g.fillRect(MX, MY - MH / 2, MW / 2, MH);
    g.strokeStyle = "rgba(0,0,0,.4)"; g.lineWidth = 2;
    g.strokeRect(MX - MW / 2, MY - MH / 2, MW, MH);
    g.fillStyle = "#fff"; g.font = "bold 14px Segoe UI";
    g.fillText("S", MX - MW / 2 + 6, MY + 5);
    g.fillText("N", MX + MW / 2 - 18, MY + 5);
  }

  function drawFieldLines(){
    const g = ctx;
    g.strokeStyle = "rgba(148,163,184,.55)"; g.lineWidth = 1.3;
    // Аз қутби N хатҳои хомида мебарорем то қутби S
    const starts = [];
    for(let i = -3; i <= 3; i++) starts.push({ x: MX + MW / 2 - 2, y: MY + i * 8 });
    starts.forEach(s0 => {
      let x = s0.x, y = s0.y;
      g.beginPath(); g.moveTo(x, y);
      for(let s = 0; s < 400; s++){
        const f = fieldAt(x, y);
        const step = 4;
        x += f.x * step; y += f.y * step;
        g.lineTo(x, y);
        if(x < MX - MW / 2 - 1 && y > MY - MH / 2 && y < MY + MH / 2 && x > MX - MW / 2 - 6) break;
        if(x < -10 || x > CW + 10 || y < -10 || y > CH + 10) break;
      }
      g.stroke();
    });
    // Тиреҳаҳо (самт) дар якчанд нуқта
    g.fillStyle = "rgba(148,163,184,.9)";
    [[MX + 90, MY - 60], [MX + 90, MY + 60], [MX - 90, MY - 60], [MX - 90, MY + 60], [MX, MY - 80], [MX, MY + 80]].forEach(p => {
      const f = fieldAt(p.x, p.y);
      const a = Math.atan2(f.y, f.x);
      g.save(); g.translate(p.x, p.y); g.rotate(a);
      g.beginPath(); g.moveTo(0, 0); g.lineTo(-6, -3.5); g.lineTo(-6, 3.5); g.closePath(); g.fill();
      g.restore();
    });
  }

  function drawCompass(){
    const g = ctx;
    const cx = state.cx, cy = state.cy;
    const f = state.mode === "em" ? { x: 0, y: -1 } : fieldAt(cx, cy); // дар электромагнит: намоишӣ
    const a = Math.atan2(f.y, f.x);
    // Ҳалқа
    g.strokeStyle = "#fde047"; g.lineWidth = 2.5;
    g.beginPath(); g.arc(cx, cy, 16, 0, Math.PI * 2); g.stroke();
    g.fillStyle = "rgba(15,23,42,.55)";
    g.beginPath(); g.arc(cx, cy, 15, 0, Math.PI * 2); g.fill();
    // Иғнишон: сурх→N, сафед→S
    g.save(); g.translate(cx, cy); g.rotate(a);
    g.fillStyle = "#ef4444";
    g.beginPath(); g.moveTo(12, 0); g.lineTo(-4, -5); g.lineTo(-4, 5); g.closePath(); g.fill();
    g.fillStyle = "#e2e8f0";
    g.beginPath(); g.moveTo(-12, 0); g.lineTo(4, -5); g.lineTo(4, 5); g.closePath(); g.fill();
    g.restore();
    g.fillStyle = "#fde047"; g.font = "9px Segoe UI";
    g.fillText("компас", cx - 15, cy + 27);
  }

  function drawElectromagnet(){
    const g = ctx;
    // Ядро (лӯла)
    const cx0 = 220, cy0 = 120;
    g.fillStyle = "#6b7280";
    g.fillRect(cx0 - 90, cy0 - 12, 180, 24);
    // Печонак
    g.strokeStyle = "#f97316"; g.lineWidth = 3;
    const n = state.N;
    for(let i = 0; i < n; i++){
      const x = cx0 - 80 + i * (160 / n) + (160 / n) / 2;
      g.beginPath(); g.arc(x, cy0, 16, 0, Math.PI); g.stroke();
    }
    // Қутбҳо
    g.fillStyle = "#dc2626"; g.font = "bold 12px Segoe UI";
    g.fillText("N", cx0 + 94, cy0 + 4);
    g.fillStyle = "#3b82f6";
    g.fillText("S", cx0 - 104, cy0 + 4);
    // Мӯхҳо дар поён
    const power = emPower();
    const liftCount = Math.min(8, Math.floor(power / 6));
    for(let i = 0; i < 8; i++){
      const nx = 120 + i * 27;
      const lifted = i < liftCount;
      const ny = lifted ? cy0 + 34 + Math.sin(state.animT * 3 + i) * 2 : 250;
      g.fillStyle = lifted ? "#a5f3fc" : "#94a3b8";
      g.save(); g.translate(nx, ny); g.rotate(lifted ? 0 : (i * 0.4 - 0.8));
      g.fillRect(-1.5, -9, 3, 18);
      g.beginPath(); g.arc(0, -9, 4, 0, Math.PI * 2); g.strokeStyle = lifted ? "#a5f3fc" : "#94a3b8"; g.lineWidth = 2; g.stroke();
      g.restore();
    }
    g.fillStyle = "var(--gs-muted)"; g.font = "11px Segoe UI";
    g.fillText("Мӯхҳои оҳанин: " + liftCount + " аз 8 бардошта шуд", 120, 282);
    // Панели батарея
    g.strokeStyle = "#fde047"; g.lineWidth = 2;
    g.strokeRect(30, 40, 50, 26);
    g.fillStyle = "#fde047"; g.font = "bold 11px Segoe UI";
    g.fillText("🔋 " + fmt(state.I, 1) + " A", 34, 57);
    g.strokeStyle = "#94a3b8"; g.lineWidth = 2;
    g.beginPath(); g.moveTo(80, 53); g.lineTo(cx0 - 90, 53); g.lineTo(cx0 - 90, cy0 - 12); g.stroke();
    g.beginPath(); g.moveTo(80, 53); g.lineTo(cx0 + 90, 53); g.lineTo(cx0 + 90, cy0 - 12); g.stroke();
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, CW, CH);
    if(state.mode === "magnet"){
      drawFieldLines();
      drawMagnet();
      drawCompass();
    } else {
      drawElectromagnet();
    }
  }

  function updateHud(){
    $("mgMode").textContent = state.mode === "magnet" ? "Реҷим: Магнит" : "Реҷим: Электромагнит";
    $("mgI").style.display = state.mode === "em" ? "" : "none";
    $("mgI").textContent = "I = " + fmt(state.I, 1) + " A";
    $("mgIVal").textContent = fmt(state.I, 1) + " A";
    $("mgNVal").textContent = state.N + " печ";
  }

  function feedback(txt, good){
    const f = $("mgFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function tick(dt){
    state.animT += dt;
    updateHud();
    render();
  }

  function record(){
    if(state.mode !== "em"){ feedback("Ба реҷими «Электромагнит» гузаред ва ҷараёнро фаъол кунед!", false); return; }
    const n = $("mgMeasureBody").rows.length + 1;
    const lift = Math.min(8, Math.floor(emPower() / 6));
    $("mgMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${fmt(state.I,1)}</td><td>${state.N}</td><td>${emPower()}</td><td>${lift}</td></tr>`);
    global.OFAudio.click();
    feedback("Сабт шуд. Муқоиса кунед: қуввати электромагнит ~ I × печҳо.", true);
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Қутбҳои ҳамноми магнит чӣ мекунанд?",
        opts: global.OFQuiz.optsWith("Якдигарро ронд мекунанд", ["Якдигарро ҷалб мекунанд", "Таъсир намерасонанд"]),
        correct: "Якдигарро ронд мекунанд"
      },
      {
        q: "Хатҳои майдони магнитӣ берун аз магнит аз куҷо ба куҷо мераванд?",
        opts: global.OFQuiz.optsWith("Аз қутби N ба қутби S", ["Аз қутби S ба қутби N", "Доир мешаванд бе самт"]),
        correct: "Аз қутби N ба қутби S"
      },
      {
        q: "Иғнишони компас бо қутбе, ки ба рӯи магнит меояд, чӣ нишон медиҳад?",
        opts: global.OFQuiz.optsWith("Самти майдони магнитӣ", ["Самти заминларза", "Самти шамол"]),
        correct: "Самти майдони магнитӣ"
      },
      {
        q: "Қуввати электромагнитро чӣ зиёд мекунад?",
        opts: global.OFQuiz.optsWith("Зиёд кардани ҷараён ва шумораи печҳо", ["Кам кардани ҷараён", "Барои шикак кардани ядро"]),
        correct: "Зиёд кардани ҷараён ва шумораи печҳо"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Оҳан, пӯлод ва никел — моддаҳои ...",
        opts: global.OFQuiz.optsWith("ферромагнетӣ (магнит мешаванд)", ["ғайримагнитӣ", "газҳо"]),
        correct: "ферромагнетӣ (магнит мешаванд)"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Чаро электромагнитро дар кранҳо истифода мебаранд?",
        opts: global.OFQuiz.optsWith(
          "Металлро бо хоҳиш ҷалб ва озод кардан мумкин (магнит идорашаванда аст)",
          ["Магнити доимӣ қувватраш аст", "Барои гарм кардани металл"]),
        correct: "Металлро бо хоҳиш ҷалб ва озод кардан мумкин (магнит идорашаванда аст)"
      });
    }
    return qs;
  }

  function startQuiz(){
    $("mgQuizCard").style.display = "";
    $("mgQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("mgQuizProg"), q: $("mgQuizQ"), opts: $("mgQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, $("mgMeasureBody").rows.length * 10) + 20;
        shell.finish({
          topic: "Магнетизм ва электромагнит",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Ҳамном → ронд, ғайриҳамном → ҷалб!" : "Офарин! Электромагнит идорашаванда аст — I ва печҳо қувватро тағйир медиҳанд."
        });
      }
    });
  }

  function addQuizButton(){
    if($("mgQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "mgQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("mgControls").appendChild(b);
  }

  function reset(diff){
    state = {
      diff,
      mode: "magnet",
      cx: 120, cy: 80,
      I: Number($("mgISlider").value),
      N: Number($("mgNSlider").value),
      animT: 0,
      drag: false
    };
    $("mgModeBtn").textContent = "⚡ Электромагнит";
    $("mgModeBtn").style.background = "linear-gradient(180deg,#dc2626,#b91c1c)";
    $("mgRecordBtn").style.display = "";
    $("mgMeasureCard").style.display = "";
    $("mgMeasureBody").innerHTML = "";
    $("mgQuizCard").style.display = "none";
    const qb = $("mgQuizBtn"); if(qb) qb.remove();
    $("mgTheory").open = diff === "easy";
    $("mgStatus").textContent = "🧲 Омода аст";
    feedback("Компасро (нуқтаи зард) дар атрофи магнит кашед — иғнишон самти майдонро нишон медиҳад. Баъд «⚡ Электромагнит»-ро озмоед!");
    updateHud();
    render();
    sim.start();
  }

  function canvasPos(e){
    const r = $("mgCanvas").getBoundingClientRect();
    const t = e.touches ? e.touches[0] : e;
    return {
      x: (t.clientX - r.left) * (CW / r.width),
      y: (t.clientY - r.top) * (CH / r.height)
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("mgCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    const cv = $("mgCanvas");
    const down = e => {
      const p = canvasPos(e);
      if(state.mode === "magnet"){ state.drag = true; state.cx = p.x; state.cy = p.y; }
    };
    const move = e => {
      if(!state.drag) return;
      const p = canvasPos(e);
      state.cx = Math.max(16, Math.min(CW - 16, p.x));
      state.cy = Math.max(16, Math.min(CH - 16, p.y));
      if(e.cancelable) e.preventDefault();
    };
    const up = () => { state.drag = false; };
    cv.addEventListener("mousedown", down);
    cv.addEventListener("mousemove", move);
    global.addEventListener("mouseup", up);
    cv.addEventListener("touchstart", down, { passive: true });
    cv.addEventListener("touchmove", move, { passive: false });
    cv.addEventListener("touchend", up);

    $("mgModeBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      state.mode = state.mode === "magnet" ? "em" : "magnet";
      $("mgModeBtn").textContent = state.mode === "magnet" ? "⚡ Электромагнит" : "🧲 Магнити доимӣ";
      $("mgModeBtn").style.background = state.mode === "magnet"
        ? "linear-gradient(180deg,#dc2626,#b91c1c)" : "linear-gradient(180deg,#475569,#334155)";
      $("mgStatus").textContent = state.mode === "magnet" ? "🧲 Магнит" : "⚡ Электромагнит";
      addQuizButton();
      if(state.mode === "em"){
        feedback("Ҷараён (I) ва шумораи печҳоро тағйир диҳед — мӯхҳои оҳанин чӣ мешаванд? Баъд 📝 Сабт кунед.");
      } else {
        feedback("Компасро дар атрофи магнит кашед — иғнишон самти майдонро нишон медиҳад.");
      }
    };
    $("mgISlider").oninput = e => { state.I = Number(e.target.value); updateHud(); };
    $("mgNSlider").oninput = e => { state.N = Number(e.target.value); updateHud(); };
    $("mgRecordBtn").onclick = record;

    shell = global.OFLabShell.init({
      gameId: "magnetizm",
      title: "Магнетизм ва электромагнит",
      emoji: "🧲",
      minGrade: 5, maxGrade: 10,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
