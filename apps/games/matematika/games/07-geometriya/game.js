(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, state = null;

  function numOpts(ans, unit){
    const s = new Set([`${ans}${unit}`]);
    for(const d of shuffle([1,-1,2,-2,4,-4,5,-5,10])){
      if(s.size >= 4) break;
      if(ans + d > 0) s.add(`${ans + d}${unit}`);
    }
    let k = 6; while(s.size < 4) s.add(`${ans + k++}${unit}`);
    return shuffle([...s]);
  }

  function makeQuestion(grade, diff){
    // Синфҳои 1-4: шинохти шаклҳо, периметр ва масоҳати содда
    if(grade <= 4){
      const kind = diff === "easy" && Math.random() < 0.4 ? "shape" : (Math.random() < 0.5 ? "sqP" : "rectA");
      if(kind === "shape"){
        const shapes = [
          { name: "Секунҷа", sides: 3 },
          { name: "Мураббаъ", sides: 4 },
          { name: "Доира", sides: 0 },
          { name: "Панҷкунҷа", sides: 5 }
        ];
        const pick = shapes[rand(0, shapes.length - 1)];
        return {
          draw: "shape_" + pick.sides,
          q: "Ин кадом фигураи геометрӣ аст?",
          ans: pick.name,
          options: shuffle(shapes.map(s => s.name)),
          explain: `Ин фигура «${pick.name}» ном дорад.`
        };
      }
      if(kind === "sqP"){
        const a = rand(2, diff === "easy" ? 7 : 12);
        const ans = 4 * a;
        return {
          draw: "square", a,
          q: `Периметри мураббаъ бо тарафи a = ${a} см чанд аст?`,
          ans: `${ans} см`, options: numOpts(ans, " см"),
          explain: `Периметри мураббаъ: P = 4 × a = 4 × ${a} = ${ans} см.`
        };
      }
      const a = rand(3, 10), b = rand(2, 8);
      const ans = a * b;
      return {
        draw: "rect", a, b,
        q: `Масоҳати росткунҷа бо тарафҳои ${a} см ва ${b} см чанд аст?`,
        ans: `${ans} см²`, options: numOpts(ans, " см²"),
        explain: `Масоҳати росткунҷа: S = a × b = ${a} × ${b} = ${ans} см².`
      };
    }

    // Синфҳои 5-11: кунҷҳо, масоҳати секунҷа, доира, Пифагор, ҳаҷм
    const pool = grade >= 8 ? ["triArea","angle","pyth","circle","cube"] : ["triArea","angle","rectA","cube"];
    const kind = pool[rand(0, pool.length - 1)];

    if(kind === "triArea"){
      const b = rand(4, 14) * 2, h = rand(3, 10);
      const ans = (b * h) / 2;
      return {
        draw: "tri", b, h,
        q: `Масоҳати секунҷа бо асоси ${b} см ва баландии ${h} см чанд аст?`,
        ans: `${ans} см²`, options: numOpts(ans, " см²"),
        explain: `S = (a × h) ÷ 2 = (${b} × ${h}) ÷ 2 = ${ans} см².`
      };
    }
    if(kind === "angle"){
      const a1 = rand(25, 75), a2 = rand(25, 80);
      const ans = 180 - a1 - a2;
      return {
        draw: "angle", a1, a2,
        q: `Ду кунҷи секунҷа ${a1}° ва ${a2}° мебошанд. Кунҷи сеюм чанд дараҷа аст?`,
        ans: `${ans}°`, options: numOpts(ans, "°"),
        explain: `Ҷамъи кунҷҳои секунҷа 180° аст: 180° − (${a1}° + ${a2}°) = ${ans}°.`
      };
    }
    if(kind === "pyth"){
      const triples = [[3,4,5],[6,8,10],[5,12,13],[8,15,17]];
      const [a,b,c] = triples[rand(0, triples.length - 1)];
      return {
        draw: "pyth", a, b,
        q: `Дар секунҷаи росткунҷа катетҳо ${a} ва ${b} ҳастанд. Гипотенузаро ёбед:`,
        ans: `${c}`, options: numOpts(c, ""),
        explain: `Теоремаи Пифагор: c² = ${a}² + ${b}² = ${a*a + b*b}, пас c = ${c}.`
      };
    }
    if(kind === "circle"){
      const r = rand(2, 7);
      const ans = r * r;
      return {
        draw: "circle", r,
        q: `Масоҳати доира бо радиуси r = ${r} см ба чанд π см² баробар аст?`,
        ans: `${ans}π`, options: numOpts(ans, "π"),
        explain: `Масоҳати доира: S = πr² = π × ${r}² = ${ans}π см².`
      };
    }
    // Ҳаҷми куб ё параллелепипед
    const a = rand(2, 6), b = rand(2, 5), c = rand(2, 5);
    const ans = a * b * c;
    return {
      draw: "cube", a, b, c,
      q: `Ҳаҷми қуттии росткунҷа бо андозаҳои ${a}, ${b} ва ${c} см чанд аст?`,
      ans: `${ans} см³`, options: numOpts(ans, " см³"),
      explain: `Ҳаҷм: V = a × b × c = ${a} × ${b} × ${c} = ${ans} см³.`
    };
  }

  function drawFigure(q){
    const c = $("gmCanvas"), ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = "#0d9488"; ctx.fillStyle = "rgba(20,184,166,0.18)";
    ctx.font = "bold 16px sans-serif"; ctx.textAlign = "center";

    if(q.draw === "shape_3" || q.draw === "tri"){
      ctx.beginPath(); ctx.moveTo(140,190); ctx.lineTo(340,190); ctx.lineTo(240,45); ctx.closePath();
      ctx.fill(); ctx.stroke();
      if(q.draw === "tri"){
        ctx.setLineDash([5,4]); ctx.strokeStyle = "#f59e0b";
        ctx.beginPath(); ctx.moveTo(240,45); ctx.lineTo(240,190); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#b45309"; ctx.fillText(`h = ${q.h} см`, 280, 125);
        ctx.fillStyle = "#0f766e"; ctx.fillText(`a = ${q.b} см`, 240, 212);
      }
    } else if(q.draw === "shape_4" || q.draw === "square"){
      ctx.fillRect(175, 45, 130, 130); ctx.strokeRect(175, 45, 130, 130);
      if(q.a){ ctx.fillStyle = "#0f766e"; ctx.fillText(`a = ${q.a} см`, 240, 200); }
    } else if(q.draw === "shape_0" || q.draw === "circle"){
      ctx.beginPath(); ctx.arc(240, 115, 72, 0, Math.PI*2); ctx.fill(); ctx.stroke();
      if(q.r){
        ctx.beginPath(); ctx.moveTo(240,115); ctx.lineTo(312,115); ctx.strokeStyle="#f59e0b"; ctx.stroke();
        ctx.fillStyle = "#b45309"; ctx.fillText(`r = ${q.r} см`, 276, 105);
      }
    } else if(q.draw === "shape_5"){
      ctx.beginPath();
      for(let i=0;i<5;i++){
        const a = -Math.PI/2 + i*(Math.PI*2/5);
        const x = 240 + 75*Math.cos(a), y = 120 + 75*Math.sin(a);
        if(i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
      }
      ctx.closePath(); ctx.fill(); ctx.stroke();
    } else if(q.draw === "rect"){
      ctx.fillRect(145, 60, 190, 105); ctx.strokeRect(145, 60, 190, 105);
      ctx.fillStyle = "#0f766e";
      ctx.fillText(`a = ${q.a} см`, 240, 188);
      ctx.fillText(`b = ${q.b} см`, 372, 115);
    } else if(q.draw === "angle"){
      ctx.beginPath(); ctx.moveTo(130,185); ctx.lineTo(350,185); ctx.lineTo(220,45); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = "#0f766e";
      ctx.fillText(`${q.a1}°`, 165, 173);
      ctx.fillText(`${q.a2}°`, 305, 173);
      ctx.fillStyle = "#f59e0b"; ctx.fillText("?", 224, 80);
    } else if(q.draw === "pyth"){
      ctx.beginPath(); ctx.moveTo(155,185); ctx.lineTo(335,185); ctx.lineTo(155,55); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeRect(155, 169, 16, 16);
      ctx.fillStyle = "#0f766e";
      ctx.fillText(`a = ${q.a}`, 120, 125);
      ctx.fillText(`b = ${q.b}`, 245, 208);
      ctx.fillStyle = "#f59e0b"; ctx.fillText("c = ?", 265, 105);
    } else if(q.draw === "cube"){
      ctx.strokeRect(160, 80, 120, 95); ctx.fillRect(160, 80, 120, 95);
      ctx.beginPath();
      ctx.moveTo(160,80); ctx.lineTo(210,45); ctx.lineTo(330,45); ctx.lineTo(280,80);
      ctx.moveTo(330,45); ctx.lineTo(330,140); ctx.lineTo(280,175);
      ctx.stroke();
      ctx.fillStyle = "#0f766e";
      ctx.fillText(`${q.a}×${q.b}×${q.c} см`, 240, 202);
    }
    ctx.restore();
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Геометрия", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.grade, state.diff);
    $("gmProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("gmScore").textContent = `⭐ ${state.score}`;
    $("gmStreak").textContent = `🔥 ×${state.streak}`;
    $("gmQ").textContent = state.cur.q;
    drawFigure(state.cur);

    const box = $("gmOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = txt;
      b.onclick = () => pick(b, txt);
      box.appendChild(b);
    });
    const fb = $("gmFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ба расм нигариста, ҷавоби дурустро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = txt === state.cur.ans, fb = $("gmFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 14 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("gmOpts").children].forEach(b => { if(b.textContent === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = state.cur.explain;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1200 : 2500);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "geometriya",
      title: "Устоди геометрия",
      emoji: "📐",
      minGrade: 1, maxGrade: 11,
      onStart: o => start(o)
    });
    start(shell.getState());
  });
})();
