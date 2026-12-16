(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const CW = 440, CH = 300;

  let shell, sim, ctx, state;

  function fmt(n, d){
    if(d === undefined) d = 1;
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function pick(arr){ return arr[rnd(0, arr.length - 1)]; }

  // ---------- Генераторҳои асбобҳо ----------
  // Ҳар генератор {unit, value, tolerance, draw} бармегардонад.
  function genRuler(diff){
    // Линейкаи 0–15 см; ҷисм аз 0 сар шуда то "value" см
    const step = diff === "easy" ? 1 : diff === "med" ? 0.5 : 0.1;
    const value = Math.round((2 + Math.random() * 12) / step) * step;
    return {
      name: "Линейка", unit: "см", value, tol: step / 2,
      draw(g){
        const x0 = 40, y0 = 130, w = 360, pxPerCm = w / 15;
        // ҷисм (қуттии мо тахта)
        g.fillStyle = "#f59e0b";
        g.fillRect(x0, y0 - 40, value * pxPerCm, 30);
        g.strokeStyle = "#92400e"; g.lineWidth = 2;
        g.strokeRect(x0, y0 - 40, value * pxPerCm, 30);
        // линейка
        g.fillStyle = "#e2e8f0"; g.fillRect(x0 - 5, y0, w + 10, 44);
        g.strokeStyle = "#94a3b8"; g.strokeRect(x0 - 5, y0, w + 10, 44);
        g.fillStyle = "#0f172a";
        for(let c = 0; c <= 15; c++){
          const x = x0 + c * pxPerCm;
          g.strokeStyle = "#334155"; g.lineWidth = 2;
          g.beginPath(); g.moveTo(x, y0); g.lineTo(x, y0 + 14); g.stroke();
          for(let mm = 1; mm < 10 && c < 15; mm++){
            const xm = x + mm * pxPerCm / 10;
            g.lineWidth = 1;
            g.beginPath(); g.moveTo(xm, y0); g.lineTo(xm, y0 + (mm === 5 ? 10 : 6)); g.stroke();
          }
          g.font = "11px Segoe UI";
          g.fillText(String(c), x - 3, y0 + 30);
        }
        g.font = "12px Segoe UI"; g.fillStyle = "var(--gs-muted)";
        g.fillText("Дарозии ҷисмро (аз аломати 0 то канори рост) бихонед (см)", 40, 210);
      }
    };
  }

  function genThermo(diff){
    const step = diff === "easy" ? 5 : 1;
    const value = Math.round((-5 + Math.random() * 45) / step) * step;
    return {
      name: "Термометр", unit: "°C", value, tol: step / 2,
      draw(g){
        const tx = 220, top = 40, bot = 240;
        // Тайе
        g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
        g.beginPath();
        g.roundRect ? g.roundRect(tx - 8, top, 16, bot - top, 8) : g.rect(tx - 8, top, 16, bot - top);
        g.stroke();
        // Симобӣ
        const frac = (value + 10) / 60;
        const mh = (bot - top - 12) * Math.max(0, Math.min(1, frac));
        g.fillStyle = "#dc2626";
        g.fillRect(tx - 4, bot - 6 - mh, 8, mh);
        g.beginPath(); g.arc(tx, bot + 8, 13, 0, Math.PI * 2); g.fill();
        // Тақсимҳо −10..50, ҳар 10 рақам
        g.font = "11px Segoe UI"; g.fillStyle = "var(--gs-text,#e2e8f0)";
        for(let t = -10; t <= 50; t += 2){
          const y = bot - 6 - (bot - top - 12) * ((t + 10) / 60);
          g.strokeStyle = "#94a3b8"; g.lineWidth = t % 10 === 0 ? 2 : 1;
          g.beginPath(); g.moveTo(tx + 10, y); g.lineTo(tx + 10 + (t % 10 === 0 ? 10 : 5), y); g.stroke();
          if(t % 10 === 0) g.fillText(String(t), tx + 24, y + 4);
        }
        g.font = "12px Segoe UI"; g.fillStyle = "var(--gs-muted)";
        g.fillText("Ҳароратро бихонед (°C). Ҳар тақсими хурд = 2 °C", 90, 282);
      }
    };
  }

  function genDial(diff){
    const isA = Math.random() < 0.5;
    const spec = isA
      ? { name: "Амперметр", unit: "A", max: 3, divs: diff === "easy" ? 6 : 15 }
      : { name: "Вольтметр", unit: "V", max: 6, divs: diff === "easy" ? 6 : 15 };
    const step = spec.max / spec.divs;
    const value = Math.round((Math.random() * spec.divs)) * step;
    spec.value = Math.round(value / step) * step;
    spec.tol = step / 2 + 0.001;
    spec.draw = function(g){
      const cx = 220, cy = 230, R = 150;
      // Рақамлоҳа (нимдоира)
      g.fillStyle = "#e2e8f0";
      g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.lineTo(cx + R, cy); g.closePath(); g.fill();
      g.strokeStyle = "#94a3b8"; g.lineWidth = 2; g.stroke();
      const a0 = Math.PI, a1 = 0;
      for(let i = 0; i <= spec.divs; i++){
        const a = a0 - (a0 - a1) * (i / spec.divs);
        const x0 = cx + Math.cos(a) * (R - 22), y0 = cy - Math.sin(a) * (R - 22);
        const x1 = cx + Math.cos(a) * (R - (i % 5 === 0 ? 34 : 28)), y1 = cy - Math.sin(a) * (R - (i % 5 === 0 ? 34 : 28));
        g.strokeStyle = "#334155"; g.lineWidth = i % 5 === 0 ? 2.5 : 1.2;
        g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
        if(i % 5 === 0 || spec.divs <= 6){
          const lx = cx + Math.cos(a) * (R - 50), ly = cy - Math.sin(a) * (R - 50);
          g.fillStyle = "#0f172a"; g.font = "bold 12px Segoe UI";
          const lab = fmt(spec.max * i / spec.divs, spec.max % 1 ? 1 : (spec.max / spec.divs % 1 ? 1 : 0));
          g.fillText(lab, lx - 8, ly + 4);
        }
      }
      // Сӯзан
      const frac = spec.value / spec.max;
      const a = a0 - (a0 - a1) * frac;
      g.strokeStyle = "#dc2626"; g.lineWidth = 3.5;
      g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * (R - 40), cy - Math.sin(a) * (R - 40)); g.stroke();
      g.fillStyle = "#0f172a"; g.beginPath(); g.arc(cx, cy, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#0f172a"; g.font = "bold 13px Segoe UI";
      g.fillText(spec.name + "  (то " + spec.max + " " + spec.unit + ")", cx - 75, cy - 4);
      g.font = "12px Segoe UI"; g.fillStyle = "var(--gs-muted)";
      g.fillText("Нархи тақсимро ёфта, нишондиҳиро бихонед (" + spec.unit + ")", 100, 282);
    };
    return spec;
  }

  function genCylinder(diff){
    const step = diff === "easy" ? 10 : 5;
    const value = Math.round((20 + Math.random() * 70) / step) * step;
    return {
      name: "Мензурка", unit: "мл", value, tol: step / 2,
      draw(g){
        const cx = 220, top = 50, bot = 260, w = 90;
        g.strokeStyle = "#94a3b8"; g.lineWidth = 3;
        g.beginPath();
        g.moveTo(cx - w / 2, top); g.lineTo(cx - w / 2, bot);
        g.lineTo(cx + w / 2, bot); g.lineTo(cx + w / 2, top);
        g.stroke();
        // Моеъ
        const frac = value / 100;
        const wy = bot - (bot - top - 6) * frac;
        g.fillStyle = "rgba(56,189,248,.6)";
        g.beginPath();
        g.moveTo(cx - w / 2 + 3, wy + 6);
        g.quadraticCurveTo(cx, wy - 5, cx + w / 2 - 3, wy + 6); // мениск
        g.lineTo(cx + w / 2 - 3, bot - 3); g.lineTo(cx - w / 2 + 3, bot - 3);
        g.closePath(); g.fill();
        // Тақсимҳо 0..100 ҳар 10
        g.font = "10.5px Segoe UI"; g.fillStyle = "var(--gs-text,#e2e8f0)";
        for(let v = 0; v <= 100; v += 10){
          const y = bot - (bot - top - 6) * (v / 100);
          g.strokeStyle = "#94a3b8"; g.lineWidth = v % 20 === 0 ? 2 : 1;
          g.beginPath(); g.moveTo(cx + w / 2 + 4, y); g.lineTo(cx + w / 2 + 4 + (v % 20 === 0 ? 10 : 5), y); g.stroke();
          if(v % 20 === 0) g.fillText(String(v), cx + w / 2 + 17, y + 4);
        }
        g.font = "12px Segoe UI"; g.fillStyle = "var(--gs-muted)";
        g.fillText("Ҳаҷми моеъро аз сатҳи мениск бихонед (мл)", 80, 286);
      }
    };
  }

  function makeInstrument(diff){
    const gens = [genRuler, genThermo, genDial, genCylinder];
    return pick(gens)(diff);
  }

  // ---------- Ҳолат ----------
  function feedback(txt, good){
    const f = $("abFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function updateHud(){
    $("abRound").textContent = "Давр: " + state.round + " / " + state.total;
    $("abScore").textContent = "Дуруст: " + state.correct + " | Хато: " + state.wrong;
  }

  function nextRound(){
    state.round++;
    if(state.round > state.total){ finish(); return; }
    state.inst = makeInstrument(state.diff);
    state.checked = false;
    $("abAnswer").value = "";
    $("abAnswer").disabled = false;
    $("abCheckBtn").disabled = false;
    $("abUnit").textContent = state.inst.unit;
    $("abStatus").textContent = state.inst.name;
    feedback(state.inst.name + ": қиматро хонда, ворид кунед («Санҷ»). Нархи тақсимро ҳисоб кунед!");
    updateHud();
    render();
  }

  function check(){
    if(state.checked) return;
    const raw = $("abAnswer").value.trim().replace(",", ".");
    const v = parseFloat(raw);
    if(isNaN(v)){ feedback("Адад ворид кунед! (масалан: 7,5)", false); return; }
    state.checked = true;
    $("abAnswer").disabled = true;
    $("abCheckBtn").disabled = true;
    const ok = Math.abs(v - state.inst.value) <= state.inst.tol;
    if(ok){ state.correct++; global.OFAudio.pop(3); }
    else { state.wrong++; global.OFAudio.err ? global.OFAudio.err() : global.OFAudio.pop(1); }
    $("abMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${state.round}</td><td>${state.inst.name}</td><td>${fmt(v,2)}</td><td>${fmt(state.inst.value,2)}</td><td>${ok ? "✅" : "❌"}</td></tr>`);
    feedback(ok
      ? `Дуруст! Қимат = ${fmt(state.inst.value,2)} ${state.inst.unit}.`
      : `Хато. Қимати воқеӣ = ${fmt(state.inst.value,2)} ${state.inst.unit}. Нархи тақсимро аз нав ҳисоб кунед.`, ok);
    updateHud();
    setTimeout(nextRound, 1400);
  }

  function finish(){
    $("abStatus").textContent = "🏁 Анҷом";
    const score = state.correct * 20 + 10;
    shell.finish({
      topic: "Асбобҳои ченкунӣ (нархи тақсим)",
      total: state.total, correct: state.correct, wrong: state.wrong, score,
      won: state.correct >= Math.ceil(state.total / 2),
      tip: state.wrong > 0 ? "Аввал нархи тақсимро ҳисоб кунед!" : "Офарин! Хатогӣ ≤ нисфи нархи тақсим."
    });
    $("abStartBtn").textContent = "🔄 Аз нав";
    $("abStartBtn").disabled = false;
  }

  function render(){
    const g = ctx;
    g.clearRect(0, 0, CW, CH);
    if(state.inst) state.inst.draw(g);
    else {
      g.fillStyle = "var(--gs-muted)"; g.font = "15px Segoe UI";
      g.fillText("«▶ Оғоз»-ро пахш кунед", 140, 160);
    }
  }

  function tick(){ render(); }

  function reset(diff){
    state = {
      diff,
      round: 0,
      total: 6,
      correct: 0,
      wrong: 0,
      inst: null,
      checked: false
    };
    $("abMeasureCard").style.display = "";
    $("abMeasureBody").innerHTML = "";
    $("abStartBtn").textContent = "▶ Оғоз";
    $("abStartBtn").disabled = false;
    $("abAnswer").disabled = true;
    $("abCheckBtn").disabled = true;
    $("abStatus").textContent = "📏 Омода аст";
    $("abTheory").open = diff === "easy";
    feedback("«▶ Оғоз»-ро пахш кунед — шкалаи асбобро диққат хонед ва қиматро ворид намоед!");
    updateHud();
    render();
    sim.start();
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("abCanvas").getContext("2d");
    sim = global.OFSim.create(tick);

    $("abStartBtn").onclick = () => {
      global.OFAudio.unlock();
      global.OFAudio.click();
      if(state.round >= state.total || state.round === 0){
        if(state.round >= state.total){ state.round = 0; state.correct = 0; state.wrong = 0; $("abMeasureBody").innerHTML = ""; }
        nextRound();
      }
    };
    $("abCheckBtn").onclick = check;
    $("abAnswer").addEventListener("keydown", e => { if(e.key === "Enter") check(); });

    shell = global.OFLabShell.init({
      gameId: "asbobho",
      title: "Асбобҳои ченкунӣ",
      emoji: "📏",
      minGrade: 3, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
