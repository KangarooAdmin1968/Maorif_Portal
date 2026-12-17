(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  const SCEN = {
    heat: {
      title: "Оё ҳарорати баланд намакро тезтар ҳал мекунад?",
      hyps: ["Бале — гармӣ тезтар ҳал мекунад", "Не — ҳарорат таъсир надорад", "Сардӣ тезтар ҳал мекунад"],
      tubes: [{ lbl: "20°C", k: 0.35 }, { lbl: "50°C", k: 0.8 }, { lbl: "80°C", k: 1.5 }],
      measure: t => `${t.toFixed(1)} с — ҳал шуд`,
      concl: ["Ҳарорати баланд ҳалшавиро тез мекунад", "Ҳарорат таъсир надорад", "Ҳарорати паст тезтар аст"],
      conclOk: 0, right: 0
    },
    ph: {
      title: "Кадом маҳлул ишқоритарин аст?",
      hyps: ["Об", "Оби сӯбунӣ", "Аммиак"],
      tubes: [{ lbl: "Об", k: 7 }, { lbl: "Сӯбун", k: 9 }, { lbl: "Аммиак", k: 11 }],
      measure: t => `pH ≈ ${t}`,
      concl: ["Аммиак ишқоритарин аст", "Об ишқоритарин аст", "Ҳама яксонанд"],
      conclOk: 0, right: 2
    },
    metal: {
      title: "Кадом металл бо кислота фаъолтар меҷвашад?",
      hyps: ["Руҳ (Zn)", "Оҳан (Fe)", "Мис (Cu)"],
      tubes: [{ lbl: "Zn", k: 1.4 }, { lbl: "Fe", k: 0.55 }, { lbl: "Cu", k: 0 }],
      measure: t => t > 1 ? "Ҳубобчаҳои шадид" : t > 0.1 ? "Ҳубобчаҳои суст" : "Реаксия нест",
      concl: ["Zn фаъолтарин металл аст", "Cu фаъолтарин аст", "Ҳама яксон реаксия мекунанд"],
      conclOk: 0, right: 0
    }
  };

  let shell = null, sim = null;
  let step = 0, scen = null, hyp = -1;
  let tubes = [], results = [null, null, null];

  function setStep(n, txt){
    step = n;
    $("jxStep").textContent = `Қадам ${n}/5: ${txt}`;
  }

  function card(title, opts, cb){
    const c = $("jxCard");
    c.innerHTML = `<div class="jx-title">${title}</div>`;
    const box = document.createElement("div");
    box.className = "jx-opts";
    opts.forEach((o, i) => {
      const b = document.createElement("button");
      b.className = "jx-opt"; b.textContent = o;
      b.onclick = () => cb(i, b);
      box.appendChild(b);
    });
    c.appendChild(box);
  }

  // Қадами 1 — масъала
  function stepProblem(){
    setStep(1, "Масъала");
    $("jxExpCard").classList.add("pt-hidden");
    card("Масъалаи тадқиқотро интихоб кунед:", Object.values(SCEN).map(s => s.title), i => {
      scen = Object.values(SCEN)[i];
      window.OXAudio.click();
      stepHyp();
    });
  }

  // Қадами 2 — фарзия
  function stepHyp(){
    setStep(2, "Фарзия");
    card("Фарзияи шумо чист?", scen.hyps, (i, b) => {
      hyp = i;
      b.style.borderColor = "var(--gs-primary)";
      b.style.background = "var(--gs-card)";
      setTimeout(stepExp, 400);
    });
  }

  // Қадами 3 — таҷриба
  function stepExp(){
    setStep(3, "Таҷриба");
    $("jxCard").innerHTML = `<div class="jx-title">${scen.title}<br><span style="color:var(--gs-muted);font-size:12px;">Се пробирка — ҳар якро оғоз кунед ва натиҷаро дар ҷадвал бинед</span></div>`;
    $("jxExpCard").classList.remove("pt-hidden");
    $("jxExpTitle").textContent = "🔬 Се пробирка";
    results = [null, null, null];
    $("jxTable").innerHTML = "";
    tubes = scen.tubes.map((t, i) => ({
      x: 130 + i * 105, k: t.k, lbl: t.lbl,
      run: false, done: false, tt: 0,
      grains: Array.from({ length: 8 }, () => ({ x: rnd(-14, 14), y: rnd(-30, -4), r: rnd(2.4, 3.6), dis: false })),
      bub: []
    }));
  }

  function runTube(i){
    if(!tubes[i] || tubes[i].run) return;
    tubes[i].run = true;
    window.OXAudio.click();
  }

  function expTick(dt){
    let alldone = true;
    tubes.forEach((tb, i) => {
      if(!tb.run) { alldone = false; return; }
      if(tb.done) return;
      tb.tt += dt;
      // модели умумӣ: зарраҳо/ҳубобчаҳо бо суръати k
      if(scen === SCEN.ph){
        if(tb.tt > 1.4){
          tb.done = true; results[i] = scen.measure(tb.k);
        }
      } else {
        let left = 0;
        for(const g of tb.grains){
          if(!g.dis){ g.r -= tb.k * dt * 2.4; if(g.r <= 0.5) g.dis = true; else left++; }
        }
        if(scen === SCEN.metal && Math.random() < dt * tb.k * 8)
          tb.bub.push({ x: rnd(-13, 13), y: -8, vy: rnd(35, 70) });
        for(const b of tb.bub) b.y -= b.vy * dt;
        tb.bub = tb.bub.filter(b => b.y > -72);
        if(!left && scen !== SCEN.metal){
          tb.done = true; results[i] = scen.measure(tb.tt);
        }
        if(scen === SCEN.metal && tb.tt > 4){
          tb.done = true; results[i] = scen.measure(tb.k);
        }
      }
      if(!tb.done) alldone = false;
    });
    // ҷадвал
    const tbody = $("jxTable");
    tbody.innerHTML = "";
    tubes.forEach((tb, i) => {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td>${i + 1}</td><td>${tb.lbl}</td><td><b>${results[i] || (tb.run ? "…" : "—")}</b></td>`;
      tbody.appendChild(tr);
    });
    if(alldone && results.every(r => r !== null)){
      $("jxNext").classList.remove("pt-hidden");
    }
  }

  function expDraw(ctx, t){
    tubes.forEach(tb => {
      // пробирка
      ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 2.5; ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(tb.x - 20, 26); ctx.lineTo(tb.x - 20, 158);
      ctx.arc(tb.x, 158, 20, Math.PI, 0, true);
      ctx.lineTo(tb.x + 20, 26); ctx.stroke();
      // маҳлул
      let col = "rgba(160,220,255,.5)";
      if(scen === SCEN.ph){
        const ph = tb.done || tb.run ? tb.k : 7;
        const cm = { 7: "rgba(190,230,255,.5)", 9: "rgba(80,140,255,.55)", 11: "rgba(60,80,220,.6)" };
        col = tb.run ? (cm[tb.k] || col) : "rgba(190,230,255,.45)";
        if(tb.done){
          col = tb.k === 7 ? "rgba(139,92,246,.5)" : tb.k === 9 ? "rgba(60,120,255,.55)" : "rgba(49,46,129,.65)";
        }
      }
      ctx.fillStyle = col;
      ctx.fillRect(tb.x - 17, 60, 34, 96);
      // зарраҳо
      for(const g of tb.grains){
        if(g.dis) continue;
        ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(tb.x + g.x, 148 + g.y, Math.max(0.6, g.r), 0, Math.PI * 2); ctx.fill(); ctx.stroke();
      }
      for(const b of tb.bub){
        ctx.strokeStyle = "rgba(255,255,255,.8)"; ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.arc(tb.x + b.x, 150 + b.y, 2.4, 0, Math.PI * 2); ctx.stroke();
      }
      ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "center";
      ctx.fillText(tb.lbl, tb.x, 195);
    });
    // миз
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 178, 470, 22);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 178, 470, 4);
  }

  // Қадам 4 — натиҷа
  function stepResult(){
    setStep(4, "Натиҷа");
    $("jxExpCard").classList.add("pt-hidden");
    const rows = results.map((r, i) => `• ${scen.tubes[i].lbl}: ${r}`).join("<br>");
    $("jxCard").innerHTML = `<div class="jx-title">📋 Натиҷаҳои таҷриба:<br><span style="font-weight:700;font-size:13px;">${rows}</span></div>`;
    const box = document.createElement("div");
    box.className = "jx-opts";
    const b = document.createElement("button");
    b.className = "jx-opt"; b.textContent = "Ба хулоса гузарем →";
    b.onclick = stepConcl;
    box.appendChild(b);
    $("jxCard").appendChild(box);
  }

  // Қадам 5 — хулоса
  function stepConcl(){
    setStep(5, "Хулоса");
    card("Аз рӯи натиҷаҳо кадом хулоса дуруст аст?", scen.concl, (i, b) => {
      const ok = i === scen.conclOk;
      b.classList.add(ok ? "correct" : "wrong");
      const hypOk = hyp === scen.right;
      setTimeout(() => {
        $("jxCard").innerHTML = `<div class="jx-title">
          ${ok ? "🎉 Хулосаи дуруст!" : "Хулосаи дуруст: «" + scen.concl[scen.conclOk] + "»"}<br>
          <span style="font-size:12.5px;font-weight:700;color:var(--gs-muted);">
            Фарзияи шумо ${hypOk ? "таъсис ёфт ✅" : "радд шуд — ва ҳамин илм аст! 🔬"}
          </span></div>`;
        $("jxFeedback").textContent = "Тадқиқот анҷом! Шумо роҳи ҳақиқии олимро гузарондед.";
        shell.finish({
          topic: "Ҷавон химик — тадқиқот",
          total: 2, correct: (ok ? 1 : 0) + (hypOk ? 1 : 0), wrong: (ok ? 0 : 1) + (hypOk ? 0 : 1),
          score: (ok ? 30 : 10) + (hypOk ? 20 : 0), won: ok
        });
      }, 800);
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "javon-ximik",
      title: "Ҷавон химик",
      emoji: "🧑‍🔬",
      minGrade: 7, maxGrade: 11,
      onStart: () => stepProblem(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    $("jxRun1").onclick = () => runTube(0);
    $("jxRun2").onclick = () => runTube(1);
    $("jxRun3").onclick = () => runTube(2);
    $("jxNext").onclick = () => { window.OXAudio.click(); stepResult(); };

    const cv = $("jxCanvas"), ctx = cv.getContext("2d");
    stepProblem();
    sim = window.OXSim.create(dt => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 178, cv.width, 22);
      ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 178, cv.width, 4);
      if(step === 3){ expTick(dt); expDraw(ctx, performance.now() / 1000); }
    });
    sim.start();
  });
})();
