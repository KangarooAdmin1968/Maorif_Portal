(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, ctx;
  let state = null;

  function feedback(txt, good){
    const f = $("phFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function getParams(){
    return {
      light: Number($("phLight").value),
      water: Number($("phWater").value),
      co2:   Number($("phCO2").value),
      temp:  Number($("phTemp").value)
    };
  }

  // Омили маҳдудкунанда (қоидаи минимуми Либих)
  function calcRate(p){
    const tempFactor = Math.max(0, 1 - Math.abs(p.temp - 27) / 30); // оптимум ~27°
    const env = Math.min(p.light, p.water, p.co2);
    return { env, tempFactor, rate: Math.round(env * tempFactor) };
  }

  function limitingFactor(p){
    const mins = [
      { v: p.light, n: "☀️ нур" },
      { v: p.water, n: "💧 об" },
      { v: p.co2,   n: "💨 CO₂" }
    ].sort((a, b) => a.v - b.v);
    return mins[0].n;
  }

  function render(){
    const g = ctx;
    const W = 440, H = 300;
    g.clearRect(0, 0, W, H);
    const p = state.p;
    const { rate } = calcRate(p);

    // Осмон ва нур
    const skyB = 40 + p.light * 0.45;
    const grad = g.createLinearGradient(0, 0, 0, 190);
    grad.addColorStop(0, `rgba(125,211,252,${0.25 + p.light / 250})`);
    grad.addColorStop(1, "rgba(240,253,244,.15)");
    g.fillStyle = grad;
    g.fillRect(0, 0, W, 190);

    // Офтоб
    const sunR = 22 + p.light * 0.08;
    g.fillStyle = `rgba(253,224,71,${0.35 + p.light / 150})`;
    g.beginPath(); g.arc(60, 52, sunR, 0, Math.PI * 2); g.fill();
    g.strokeStyle = "rgba(250,204,21,.8)";
    g.lineWidth = 3;
    for(let i = 0; i < 8; i++){
      const a = i * Math.PI / 4 + state.t * 0.3;
      g.beginPath();
      g.moveTo(60 + Math.cos(a) * (sunR + 5), 52 + Math.sin(a) * (sunR + 5));
      g.lineTo(60 + Math.cos(a) * (sunR + 13), 52 + Math.sin(a) * (sunR + 13));
      g.stroke();
    }

    // Об (табак)
    g.fillStyle = "#7dd3fc";
    g.fillRect(0, 190, W, H - 190);
    g.fillStyle = "rgba(255,255,255,.25)";
    for(let i = 0; i < 4; i++){
      const y = 200 + i * 24 + Math.sin(state.t * 1.5 + i) * 3;
      g.beginPath();
      g.ellipse(80 + i * 100, y, 46, 4, 0, 0, Math.PI * 2);
      g.fill();
    }

    // Навдаи растанӣ (обӣ — намунаи элодеа)
    const leafColor = rate > 55 ? "#22c55e" : rate > 30 ? "#65a30d" : rate > 12 ? "#a3a380" : "#9ca3af";
    g.strokeStyle = "#166534";
    g.lineWidth = 5;
    g.lineCap = "round";
    const baseX = 220, baseY = 285;
    const topY = 160 - rate * 0.3;
    g.beginPath();
    g.moveTo(baseX, baseY);
    g.quadraticCurveTo(baseX - 14 + Math.sin(state.t) * 6, (baseY + topY) / 2, baseX, topY);
    g.stroke();
    // баргчаҳо
    g.fillStyle = leafColor;
    for(let i = 0; i < 6; i++){
      const ly = baseY - 16 - i * 20;
      const lx = baseX + (i % 2 ? 10 : -10) + Math.sin(state.t + i) * 2;
      g.beginPath();
      g.ellipse(lx, ly, 14, 6, (i % 2 ? -0.5 : 0.5), 0, Math.PI * 2);
      g.fill();
    }

    // Ҳубобчаҳои CO₂ (аз чап) ва O₂ (аз рӯи растанӣ ба боло)
    // CO₂ вуруд:
    g.fillStyle = "rgba(51,65,85,.75)";
    state.co2b.forEach(b => {
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fill();
      g.fillStyle = "rgba(255,255,255,.8)";
      g.font = `${b.r * 1.4}px Segoe UI`;
      g.fillText("C", b.x - b.r * 0.5, b.y + b.r * 0.5);
      g.fillStyle = "rgba(51,65,85,.75)";
    });
    // O₂ хуруҷ:
    state.o2b.forEach(b => {
      g.beginPath(); g.arc(b.x, b.y, b.r, 0, Math.PI * 2); g.fillStyle = "rgba(186,230,253,.9)"; g.fill();
      g.strokeStyle = "#0ea5e9"; g.lineWidth = 1.2; g.stroke();
      g.fillStyle = "#0369a1"; g.font = `bold ${b.r * 1.2}px Segoe UI`;
      g.fillText("O₂", b.x - b.r * 0.72, b.y + b.r * 0.45);
    });

    // Нишондоди суръат
    g.fillStyle = "rgba(255,255,255,.85)";
    g.fillRect(320, 210, 104, 66);
    g.strokeStyle = "#16a34a"; g.lineWidth = 2; g.strokeRect(320, 210, 104, 66);
    g.fillStyle = "#123524"; g.font = "bold 11px Segoe UI";
    g.fillText("Суръати", 330, 228);
    g.fillText("фотосинтез", 330, 241);
    g.fillStyle = "#16a34a"; g.font = "bold 20px Consolas";
    g.fillText(rate + "%", 348, 264);

    updateHud(rate);
  }

  function updateHud(rate){
    $("phRate").textContent = "Суръат: " + rate + "%";
    $("phO2").textContent = "O₂: " + state.o2Total;
    $("phGlu").textContent = "Глюкоза: " + Math.floor(state.glu);
  }

  function tick(dt){
    if(!state.running){ render(); return; }
    state.t += dt;
    const p = state.p;
    const { rate } = calcRate(p);

    // CO₂ даромадан
    if(Math.random() < dt * p.co2 * 0.06 && state.co2b.length < 40){
      state.co2b.push({ x: -10, y: 200 + Math.random() * 80, r: 5 + Math.random() * 3, sp: 30 + Math.random() * 20 });
    }
    state.co2b.forEach(b => { b.x += b.sp * dt; });
    state.co2b = state.co2b.filter(b => b.x < 200);

    // O₂ баромадан
    if(Math.random() < dt * rate * 0.09 && state.o2b.length < 60){
      state.o2b.push({ x: 205 + Math.random() * 30, y: 185, r: 4 + Math.random() * 3, sp: 26 + Math.random() * 22 });
      state.o2Total++;
      if(state.o2Total % 10 === 0) global.OBAudio.pop(1);
    }
    state.o2b.forEach(b => { b.y -= b.sp * dt; b.x += Math.sin(state.t * 3 + b.y * 0.05) * 0.4; });
    state.o2b = state.o2b.filter(b => b.y > -12);

    state.glu += rate * dt * 0.05;
    render();
  }

  function note(){
    const p = state.p;
    const { rate } = calcRate(p);
    $("phLimitCard").style.display = "";
    const lim = limitingFactor(p);
    const lines = [];
    lines.push(`• Параметрҳо: нур ${p.light}%, об ${p.water}%, CO₂ ${p.co2}%, ҳарорат ${p.temp}°C`);
    lines.push(`• Суръати фотосинтез: ${rate}%`);
    lines.push(`• Омили маҳдудкунанда: ${lim} — суръат аз ҷониби омили камтарин муайян мешавад!`);
    if(Math.abs(p.temp - 27) > 12) lines.push(`• Ҳарорат аз ҳудуди беҳтарин (20–30°) дур аст — ферментҳо суст кор мекунанд.`);
    if(rate >= 80) lines.push("• Шароит қариб беҳтарин аст — растанӣ фаъолона оксиген мебарорад! 🌿");
    $("phLimitTxt").innerHTML = lines.join("<br>");
    global.OBAudio.click();
    feedback("Мушоҳида сабт шуд — омили маҳдудкунандаро дар корточка бинед!", true);
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Фотосинтез дар кадом органоиди ҳуҷайраи растанӣ ҷараён дорад?",
        opts: global.OBQuiz.optsWith("Хлоропласт", ["Митохондрия", "Ядро", "Вакуол"]),
        correct: "Хлоропласт",
        expl: "Хлоропласт хлорофилл дорад — ранги сабзе, ки нурро мегирад."
      },
      {
        q: "Ҳангоми фотосинтез растанӣ кадом газ мебарорад?",
        opts: global.OBQuiz.optsWith("Оксиген (O₂)", ["Гази карбон (CO₂)", "Азот", "Ҳелий"]),
        correct: "Оксиген (O₂)",
        expl: "Ҳубобчаҳои кабуд — ин оксигенест, ки растанӣ мебарорад."
      },
      {
        q: "Агар об хеле кам бошад, вале нур зиёд — суръати фотосинтез чӣ мешавад?",
        opts: global.OBQuiz.optsWith("Кам мемонад", ["Зиёд мешавад", "Тағйир намеёбад"]),
        correct: "Кам мемонад",
        expl: "Омили камтарин маҳдуд мекунад — об ҳам зарур аст!"
      },
      {
        q: "Формулаи умумии фотосинтез кадом аст?",
        opts: global.OBQuiz.optsWith("6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂", ["C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O", "N₂ + O₂ → NO₂", "H₂O → H₂ + O₂"]),
        correct: "6CO₂ + 6H₂O → C₆H₁₂O₆ + 6O₂",
        expl: "Фотосинтез ғизо месозад; нафаскашӣ баръакс аст."
      },
      {
        q: "Ҳарорати беҳтарин барои фотосинтези аксари растаниҳо кадом аст?",
        opts: global.OBQuiz.optsWith("Тақрибан 20–30°C", ["0°C", "45°C", "100°C"]),
        correct: "Тақрибан 20–30°C",
        expl: "Ферментҳо дар ҳарорати миёна беҳтар кор мекунанд."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Хлорофилл кадом қисми нурро бештар фурӯ мебарад?",
        opts: global.OBQuiz.optsWith("Сурх ва кабуд", ["Сабз", "Ҳамаи рангҳоро баробар"]),
        correct: "Сурх ва кабуд",
        expl: "Ранги сабз баргардонида мешавад — барои ҳамин баргҳо сабзанд!"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Қоидаи минимуми Либих чӣ мегӯяд?",
        opts: global.OBQuiz.optsWith("Суръат аз омили камтарин вобаста аст", ["Ҳама омилҳо баробар муҳиманд", "Танҳо нур муҳим аст"]),
        correct: "Суръат аз омили камтарин вобаста аст",
        expl: "Маҳдудкунандаи асосӣ ҳамон омиле аст, ки камтарин аст."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("phQuizCard").style.display = "";
    $("phQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("phQuizProg"),
      q: $("phQuizQ"),
      opts: $("phQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(40, Math.floor(state.o2Total / 5)) + 15;
        shell.finish({
          topic: "Фотосинтез",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Омили маҳдудкунандаро бо слайдерҳо боз санҷед!" : "Офарин! Кӯшиш кунед 100% суръат гиред."
        });
      }
    });
  }

  function reset(diff){
    state = {
      diff,
      running: false,
      t: 0,
      p: getParams(),
      co2b: [], o2b: [], o2Total: 0, glu: 0
    };
    $("phGoBtn").textContent = "▶ Оғоз";
    $("phStatus").textContent = "☀️ Омода аст";
    $("phQuizCard").style.display = "none";
    $("phLimitCard").style.display = "none";
    $("phTheory").open = diff === "easy";
    feedback("Параметрҳоро интихоб кунед ва «▶ Оғоз»-ро пахш намоед!");
    render();
    sim.start();
  }

  function bindSlider(id, valId, suffix){
    $(id).oninput = e => {
      $(valId).textContent = e.target.value + suffix;
      if(state){ state.p = getParams(); }
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("phCanvas").getContext("2d");
    sim = global.OBSim.create(tick);

    bindSlider("phLight", "phLightVal", "%");
    bindSlider("phWater", "phWaterVal", "%");
    bindSlider("phCO2",   "phCO2Val",   "%");
    bindSlider("phTemp",  "phTempVal",  "°");

    $("phGoBtn").onclick = () => {
      global.OBAudio.unlock();
      global.OBAudio.click();
      state.running = !state.running;
      $("phGoBtn").textContent = state.running ? "⏸ Таваққуф" : "▶ Идома";
      $("phStatus").textContent = state.running ? "🌿 Фотосинтез ҷараён дорад…" : "⏸ Боздошта шуд";
      if(state.running) feedback("Ҳубобчаҳоро тамошо кунед: CO₂ ворид мешавад, O₂ баромад мешавад. Параметрҳоро иваз кунед!");
    };
    $("phNoteBtn").onclick = note;
    $("phQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "photosintez",
      title: "Фотосинтез",
      emoji: "☀️",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: p => { if(state){ state._wasRunning = state.running; if(p) state.running = false; else state.running = state._wasRunning; } }
    });
    shell.restart();
  });
})(window);
