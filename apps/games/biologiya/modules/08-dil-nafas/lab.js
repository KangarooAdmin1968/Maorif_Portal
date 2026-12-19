(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, ctx;
  let state = null;

  function feedback(txt, good){
    const f = $("dnFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ---------- Гардиши хун ----------
  // Нуқтаҳои роҳ: дил(220,160) → шуши чап(140,120) → дил → бадан(поён) → дил → шуши рост(300,120)
  function heartPaths(){
    return {
      small: [[228,148],[292,120],[300,110],[228,150]],  // дил → шуши рост → дил
      big:   [[212,150],[150,116],[140,108],[212,152]]   // дил → шуши чап → дил (барои нишон додан)
    };
  }

  function drawHeart(g, beat){
    const cx = 220, cy = 155;
    const s = 1 + beat * 0.12;
    // дил — танаи асосӣ
    g.save();
    g.translate(cx, cy);
    g.scale(s, s);
    g.fillStyle = "#f87171";
    g.strokeStyle = "#b91c1c";
    g.lineWidth = 2.5;
    g.beginPath();
    g.moveTo(0, 30);
    g.bezierCurveTo(-38, 0, -36, -28, -16, -30);
    g.bezierCurveTo(-8, -31, -2, -28, 0, -20);
    g.bezierCurveTo(2, -28, 8, -31, 16, -30);
    g.bezierCurveTo(36, -28, 38, 0, 0, 30);
    g.fill(); g.stroke();
    // ҳуҷраҳо
    g.fillStyle = "#fecaca";
    g.beginPath(); g.ellipse(-12, -8, 11, 13, 0.15, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.ellipse(13, -6, 10, 12, -0.15, 0, Math.PI * 2); g.fill();
    g.restore();
    // табличкаҳо
    g.fillStyle = "#7f1d1d"; g.font = "bold 10px Segoe UI";
    g.fillText("қаринчаи", 186, 210);
    g.fillText("чап→ҷисм", 186, 220);
  }

  function drawBodyOutline(g){
    // контураи бадан (поён) — боғчаи калон
    g.strokeStyle = "rgba(100,116,139,.5)";
    g.lineWidth = 2;
    g.setLineDash([4, 4]);
    g.beginPath();
    g.roundRect(150, 250, 140, 60, 16);
    g.stroke();
    g.setLineDash([]);
    g.fillStyle = "rgba(100,116,139,.7)";
    g.font = "bold 11px Segoe UI";
    g.fillText("БАДАН (узвҳо)", 176, 282);
  }

  function drawLungsPair(g, inflate, small){
    const baseY = small ? 108 : 160;
    const lw = (small ? 34 : 46) * (0.7 + inflate * 0.5);
    const lh = (small ? 50 : 70) * (0.7 + inflate * 0.5);
    [[140, 0], [300, 0]].forEach(([x, flip]) => {
      g.fillStyle = `rgba(147,197,253,${0.5 + inflate * 0.4})`;
      g.strokeStyle = "#2563eb"; g.lineWidth = 2;
      g.beginPath();
      g.ellipse(x, baseY, lw / 2, lh / 2, 0, 0, Math.PI * 2);
      g.fill(); g.stroke();
    });
    if(!small){
      g.fillStyle = "#1e3a8a"; g.font = "bold 11px Segoe UI";
      g.fillText("ШУШ", 126, baseY + 4);
      g.fillText("ШУШ", 286, baseY + 4);
    }
  }

  function renderHeart(t){
    const g = ctx;
    g.clearRect(0, 0, 440, 320);
    const bpm = Number($("dnRate").value);
    const period = 60 / bpm;
    const phase = (t % period) / period;
    const beat = phase < 0.15 ? 1 - phase / 0.15 : 0; // тапиши кӯтоҳ

    // равғанҳои лоиҳа
    g.fillStyle = "rgba(240,253,244,.6)";
    g.fillRect(0, 0, 440, 320);

    drawLungsPair(g, 0.85, true);
    drawBodyOutline(g);
    drawHeart(g, beat);

    // ҳаракати хун — боғчаи хурд (дил↔шуш)
    const lp = heartPaths();
    // dots: аз дил → шуш (кабуд), аз шуш → дил (сурх)
    for(let i = 0; i < 5; i++){
      const pr = ((t * 0.5 + i / 5) % 1);
      // кабуд: дил → шуш
      const [x1, y1, x2, y2] = [228, 148, 300, 110];
      const bx = x1 + (x2 - x1) * pr;
      const by = y1 + (y2 - y1) * pr - Math.sin(pr * Math.PI) * 16;
      g.fillStyle = "#3b82f6";
      g.beginPath(); g.arc(bx, by, 4, 0, Math.PI * 2); g.fill();
      // сурх: шуш → дил (равшан)
      const rx = x2 + (x1 - x2) * pr;
      const ry = (y2 + 10) + ((y1 + 6) - (y2 + 10)) * pr + Math.sin(pr * Math.PI) * 14;
      g.fillStyle = "#ef4444";
      g.beginPath(); g.arc(rx, ry, 4, 0, Math.PI * 2); g.fill();
    }
    // боғчаи калон: дил → бадан (сурх), бадан → дил (кабуд)
    for(let i = 0; i < 7; i++){
      const pr = ((t * 0.35 + i / 7) % 1);
      // сурх поён
      const sx = 220 + Math.sin(pr * Math.PI) * 10;
      const sy = 188 + pr * 90;
      g.fillStyle = "#ef4444";
      g.beginPath(); g.arc(sx - pr * 40, sy, 4, 0, Math.PI * 2); g.fill();
      // кабуд боло
      const bx = 220 + Math.sin(pr * Math.PI) * 10;
      const by = 308 - pr * 120;
      g.fillStyle = "#3b82f6";
      g.beginPath(); g.arc(bx + pr * 40 + 20, by, 4, 0, Math.PI * 2); g.fill();
    }

    // нишонаҳо
    g.fillStyle = "#123524"; g.font = "bold 12px Segoe UI";
    g.fillText("Боғчаи хурд: дил ↔ шуш", 12, 30);
    g.fillStyle = "#3b82f6"; g.fillRect(12, 38, 10, 10);
    g.fillStyle = "#123524"; g.fillText("хун бо CO₂", 27, 47);
    g.fillStyle = "#ef4444"; g.fillRect(12, 52, 10, 10);
    g.fillStyle = "#123524"; g.fillText("хун бо O₂", 27, 61);
    g.fillText("Боғчаи калон: дил ↔ бадан", 12, 300);

    $("dnBpm").textContent = `Тапиш: ${bpm}/дақ`;
    $("dnPhase").textContent = "Фаза: " + (beat > 0 ? "тапиш 💓" : "истироҳат");
  }

  // ---------- Нафаскашӣ ----------
  function renderBreath(t){
    const g = ctx;
    g.clearRect(0, 0, 440, 320);
    const rate = Number($("dnBrRate").value);
    const depth = Number($("dnBrDepth").value) / 100;
    const period = 60 / rate;
    const ph = (t % period) / period;
    // ph: 0–0.5 нафасгирӣ, 0.5–1 нафасбарорӣ
    const infl = ph < 0.5 ? ph * 2 : 2 - ph * 2;
    const inhale = ph < 0.5;

    g.fillStyle = "rgba(240,249,255,.7)";
    g.fillRect(0, 0, 440, 320);

    // қафаси сина — ҳалқаҳо
    g.strokeStyle = "#94a3b8";
    g.lineWidth = 3;
    const spread = infl * 0.35 * depth;
    for(let i = 0; i < 4; i++){
      const y = 100 + i * 34;
      g.beginPath();
      g.ellipse(220, y, 110 + spread * 40, 26 + spread * 4, 0, 0, Math.PI, true);
      g.stroke();
    }

    // шушҳо
    const lw = 60 + spread * 44 * depth;
    const lh = 40 + infl * 40 * depth;
    [[168, 0.5], [272, -0.5]].forEach(([x, tilt]) => {
      g.fillStyle = `rgba(147,197,253,${0.55 + infl * 0.35})`;
      g.strokeStyle = "#2563eb"; g.lineWidth = 2.5;
      g.beginPath();
      g.ellipse(x, 160, lw / 2, lh, tilt * 0.1, 0, Math.PI * 2);
      g.fill(); g.stroke();
    });
    g.fillStyle = "#1e3a8a"; g.font = "bold 11px Segoe UI";
    g.fillText("ШУШ", 152, 164);
    g.fillText("ШУШ", 256, 164);

    // трахея
    g.strokeStyle = "#475569"; g.lineWidth = 8; g.lineCap = "round";
    g.beginPath(); g.moveTo(220, 40); g.lineTo(220, 120); g.stroke();
    g.beginPath(); g.moveTo(220, 120); g.lineTo(168, 145); g.stroke();
    g.beginPath(); g.moveTo(220, 120); g.lineTo(272, 145); g.stroke();

    // диафрагма
    const dy = 235 + infl * 24 * depth;
    g.strokeStyle = "#b91c1c"; g.lineWidth = 7;
    g.beginPath();
    g.moveTo(110, dy);
    g.quadraticCurveTo(220, dy - (1 - infl) * 30, 330, dy);
    g.stroke();
    g.fillStyle = "#7f1d1d"; g.font = "bold 11px Segoe UI";
    g.fillText("диафрагма", 222, dy + 22);

    // ҳаво — тирҳои ҳаракат
    const arrowY = 60 + infl * 30;
    for(let i = 0; i < 3; i++){
      const ay = arrowY + i * 18 - (inhale ? 0 : 30 + infl * 30);
      g.strokeStyle = inhale ? "rgba(14,165,233,.8)" : "rgba(100,116,139,.7)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(220, inhale ? 20 + i * 10 : ay - 10);
      g.lineTo(220, inhale ? 38 + i * 10 : ay + 10);
      g.stroke();
    }
    g.fillStyle = "#0c4a6e"; g.font = "bold 13px Segoe UI";
    g.fillText(inhale ? "⬇ НАФАСГИРӢ — ҳаво ворид мешавад" : "⬆ НАФАСБАРОРӢ — ҳаво мебарояд", 116, 22);

    $("dnBpm").textContent = `Набз/дақ: ${rate}`;
    $("dnPhase").textContent = "Фаза: " + (inhale ? "нафасгирӣ" : "нафасбарорӣ");
  }

  function tick(dt, t){
    if(state.mode === "heart") renderHeart(t);
    else renderBreath(t);
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll("#dnModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === m));
    $("dnHeartPanel").style.display = m === "heart" ? "" : "none";
    $("dnBreathPanel").style.display = m === "breath" ? "" : "none";
    feedback(m === "heart"
      ? "Дилро тамошо кунед — боғчаи хурд ва калони гардиш!"
      : "Диафрагма ва шушҳоро бинед — нафасгирӣ/нафасбарорӣ!");
  }

  // ---------- Набзро ҳисоб кун ----------
  let pulseTimes = [];
  function pulseClick(){
    const now = performance.now();
    pulseTimes.push(now);
    if(pulseTimes.length === 1){
      feedback("💓 Ҳоло ё худро ё дасти дигарро бигиред — пас аз 5 тапиш тугмаро боз пахш кунед!");
      return;
    }
    if(pulseTimes.length >= 5){
      const first = pulseTimes[0], last = pulseTimes[pulseTimes.length - 1];
      const bpm = Math.round((pulseTimes.length - 1) / ((last - first) / 60000));
      $("dnRate").value = Math.min(140, Math.max(50, bpm));
      $("dnRateVal").textContent = Math.min(140, Math.max(50, bpm)) + "/дақ";
      feedback(`💓 Набзи шумо: ~${bpm} зарба дар дақиқа! ${bpm < 80 ? "Олочӣ — ором!" : bpm < 110 ? "Хуб аст." : "Баланд — шояд ҳаракат карда бошед?"}`, true);
      pulseTimes = [];
      global.OBAudio.good();
    } else {
      feedback(`💓 Тапиши ${pulseTimes.length} сабт шуд — идома диҳед…`);
    }
    global.OBAudio.pop(4);
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Боғчаи хурди гардиши хун кадом роҳ аст?",
        opts: global.OBQuiz.optsWith("Дил → шушҳо → дил", ["Дил → бадан → дил", "Шуш → меъда → дил", "Меъда → рӯда → дил"]),
        correct: "Дил → шушҳо → дил",
        expl: "Дар боғчаи хурд хун аз шушҳо оксиген мегирад."
      },
      {
        q: "Хуни бой аз оксиген кадом ранг аст?",
        opts: global.OBQuiz.optsWith("Сурх", ["Кабуд", "Сабз", "Зард"]),
        correct: "Сурх",
        expl: "Оксиген ҳамроҳи ҳуҷайраҳои сурхи хун (эритроситҳо) мегардад."
      },
      {
        q: "Ҳангоми нафасгирӣ диафрагма чӣ мешавад?",
        opts: global.OBQuiz.optsWith("Поён меравад ва шуш васеъ мешавад", ["Боло мебарояд", "Ҳаракат намекунад", "Танҳо чап меравад"]),
        correct: "Поён меравад ва шуш васеъ мешавад",
        expl: "Диафрагма ҳамчун мушаки асосии нафаскашӣ кор мекунад."
      },
      {
        q: "Артерияҳо хунро куҷо мебаранд?",
        opts: global.OBQuiz.optsWith("Аз дил ба узвҳо", ["Аз узвҳо ба дил", "Танҳо ба шуш", "Ҳеҷ куҷо"]),
        correct: "Аз дил ба узвҳо",
        expl: "Артерияҳо хунро аз дил мебаранд, венаҳо бармегардонанд."
      },
      {
        q: "Набзи муътадили кӯдак дар ҳолати ором тақрибан чанд аст?",
        opts: global.OBQuiz.optsWith("70–100 зарба/дақ", ["20 зарба/дақ", "200 зарба/дақ", "5 зарба/дақ"]),
        correct: "70–100 зарба/дақ",
        expl: "Ҳангоми варзиш набз зиёд мешавад — ин нормал аст!"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Дар шушҳо кадом газ ба хун мегузарад?",
        opts: global.OBQuiz.optsWith("Оксиген (O₂)", ["Гази карбон (CO₂)", "Азот", "Гелий"]),
        correct: "Оксиген (O₂)",
        expl: "Алвеолҳо оксигенро ба хун мегузаронанд."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Венаҳо чӣ кор мекунанд?",
        opts: global.OBQuiz.optsWith("Хунро ба дил бармегардонанд", ["Хунро аз дил мебаранд", "Хӯрок мегардонанд", "Нур мегиранд"]),
        correct: "Хунро ба дил бармегардонанд",
        expl: "Венаҳо хуни бой аз CO₂-ро ба дил бармегардонанд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("dnQuizCard").style.display = "";
    $("dnQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("dnQuizProg"),
      q: $("dnQuizQ"),
      opts: $("dnQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + 25;
        shell.finish({
          topic: "Дил ва нафаскашӣ",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Боғчаи хурд ва калони гардишро дар расм боз бинед!" : "Офарин! Шумо кори дилро хуб фаҳмидед!"
        });
      }
    });
  }

  function reset(diff){
    const exp = (global.OBStorage.getParams() || {}).exp;
    state = { diff, mode: exp === "breath" ? "breath" : "heart" };
    pulseTimes = [];
    $("dnQuizCard").style.display = "none";
    $("dnStatus").textContent = "❤️ Кор мекунад";
    $("dnTheory").open = diff === "easy";
    setMode(state.mode);
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("dnCanvas").getContext("2d");
    sim = global.OBSim.create(tick);

    document.querySelectorAll("#dnModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    $("dnRate").oninput = e => { $("dnRateVal").textContent = e.target.value + "/дақ"; };
    $("dnBrRate").oninput = e => { $("dnBrRateVal").textContent = e.target.value + "/дақ"; };
    $("dnBrDepth").oninput = e => { $("dnBrDepthVal").textContent = e.target.value + "%"; };
    $("dnBeatBtn").onclick = pulseClick;
    $("dnQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "dil-nafas",
      title: "Дил ва нафаскашӣ",
      emoji: "❤️",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
