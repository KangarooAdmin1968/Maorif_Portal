(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  let shell = null;
  let st;

  function reset(){
    st = {
      added: 0,            // мл аз бюретка
      c2: rnd(0.06, 0.14), // консентратсияи номаълуми HCl
      v2: 20,              // мл кислота дар колба
      drops: [],
      flashes: [],
      done: false, failed: false,
      swirl: 0
    };
    st.veq = st.c2 * st.v2 / 0.1; // мл NaOH то эквивалент
    $("ttResult").classList.add("pt-hidden");
    $("ttState").textContent = "Ҳолат: омода";
    $("ttVol").textContent = "V иловашуда: 0,0 мл";
  }

  function addDrops(n){
    if(st.done || st.failed) return;
    for(let i = 0; i < n; i++)
      st.drops.push({ y: 96 + i * -6, x: 235, a: 1 });
    st.added += n * 0.1;
    st.swirl = 1;
    window.OXAudio.click();
    $("ttVol").textContent = `V иловашуда: ${st.added.toFixed(1)} мл`;
    check();
  }

  function check(){
    const over = st.added - st.veq;
    if(over >= 0 && over <= 0.5){
      st.done = true;
      $("ttState").textContent = "Ҳолат: ✅ эквивалентӣ!";
      const c2 = (0.1 * st.added / st.v2).toFixed(3);
      $("ttResult").innerHTML =
        `<div class="good">🎉 Нуқтаи эквивалентӣ ёфт шуд!</div>` +
        `V(NaOH) = ${st.added.toFixed(1)} мл, C(NaOH) = 0,1 мол/л, V(HCl) = ${st.v2} мл<br>` +
        `C(HCl) = C₁V₁/V₂ = 0,1 × ${st.added.toFixed(1)} / ${st.v2} = <b>${c2} мол/л</b><br>` +
        `<span style="color:var(--gs-muted);font-size:11.5px;">(Қимати воқеӣ: ${st.c2.toFixed(3)} мол/л)</span>`;
      $("ttResult").classList.remove("pt-hidden");
      $("ttFeedback").textContent = "Аъло! Ҳисобкунӣ дуруст аст.";
      window.OXAudio.win && window.OXAudio.win();
      shell.finish({ topic: "Титркунӣ", total: 1, correct: 1, wrong: 0, score: 40, won: true });
    } else if(over > 0.5){
      st.failed = true;
      $("ttState").textContent = "Ҳолат: ❌ зиёд гузашт";
      $("ttResult").innerHTML =
        `<div class="bad">Маҳлул торик гулобӣ — шумо нуқтаро гузарондед!</div>` +
        `Эквивалент дар ${st.veq.toFixed(1)} мл буд, шумо ${st.added.toFixed(1)} мл илова кардед.<br>` +
        `Бо қатраҳои хурдтар кӯшиш кунед.`;
      $("ttResult").classList.remove("pt-hidden");
      $("ttFeedback").textContent = "Таҷриба ноком — «🔄 Аз нав» пахш кунед.";
    }
  }

  function liquidColor(){
    const over = st.added - st.veq;
    if(over > 0.5) return "#d1367f";
    if(over > -0.15) return "#f7a8c9"; // гулобии заиф — минтақаи эквивалент
    return "#f3f6f9";
  }

  function draw(ctx, cv, t){
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 258, cv.width, 42);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 258, cv.width, 5);

    // штатив
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 5; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(140, 258); ctx.lineTo(140, 30); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(140, 46); ctx.lineTo(222, 46); ctx.stroke();

    // бюретка
    const bx = 235, bt = 48, bh = 150, bw = 14;
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 2.5;
    ctx.strokeRect(bx - bw / 2, bt, bw, bh);
    ctx.beginPath(); ctx.moveTo(bx - 3, bt + bh); ctx.lineTo(bx - 3, bt + bh + 22); ctx.moveTo(bx + 3, bt + bh); ctx.lineTo(bx + 3, bt + bh + 22); ctx.stroke();
    // миқёс
    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
    for(let i = 0; i <= 10; i++){
      const yy = bt + 10 + i * (bh - 20) / 10;
      ctx.beginPath(); ctx.moveTo(bx - bw / 2, yy); ctx.lineTo(bx - bw / 2 + 5, yy); ctx.stroke();
    }
    ctx.fillStyle = "#475569"; ctx.font = "800 9.5px sans-serif"; ctx.textAlign = "right";
    for(let i = 0; i <= 10; i += 5){
      const yy = bt + 10 + i * (bh - 20) / 10;
      ctx.fillText(i * 5, bx - bw / 2 - 3, yy + 3);
    }
    // маҳлул дар бюретка (30 мл макс)
    const lvl = Math.max(0, 30 - st.added) / 30;
    const lh = (bh - 12) * lvl;
    ctx.fillStyle = "rgba(190,220,250,.8)";
    ctx.fillRect(bx - bw / 2 + 2, bt + bh - 4 - lh, bw - 4, lh);
    // кран
    ctx.fillStyle = "#475569"; ctx.fillRect(bx - 9, bt + bh + 8, 18, 5);

    // қатраҳои афтуда
    for(const d of st.drops){
      ctx.fillStyle = `rgba(140,200,250,${d.a})`;
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 2.6, 4, 0, 0, Math.PI * 2); ctx.fill();
    }

    // колбаи конусӣ
    const fy = 255, fx = 235;
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(fx - 12, fy - 78); ctx.lineTo(fx - 44, fy - 8);
    ctx.quadraticCurveTo(fx - 46, fy, fx - 40, fy);
    ctx.lineTo(fx + 40, fy);
    ctx.quadraticCurveTo(fx + 46, fy, fx + 44, fy - 8);
    ctx.lineTo(fx + 12, fy - 78);
    ctx.stroke();
    // маҳлул
    const col = liquidColor();
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(fx - 36, fy - 26);
    ctx.quadraticCurveTo(fx, fy - 26 - st.swirl * 6, fx + 36, fy - 26);
    ctx.lineTo(fx + 40, fy - 3); ctx.lineTo(fx - 40, fy - 3);
    ctx.closePath(); ctx.fill();
    // ҷиръҳои гулобӣ (flash)
    for(const f of st.flashes){
      ctx.fillStyle = `rgba(236,72,153,${f.a * 0.55})`;
      ctx.beginPath(); ctx.arc(f.x, f.y, 8 * (1 - f.a) + 4, 0, Math.PI * 2); ctx.fill();
    }
    // тамға
    ctx.fillStyle = "#475569"; ctx.font = "800 11.5px sans-serif"; ctx.textAlign = "center";
    ctx.fillText("NaOH 0,1 мол/л", bx + 66, 60);
    ctx.fillText("HCl + фенолфталеин", fx, fy + 16);
  }

  const QUIZ = [
    { q: "Нуқтаи эквивалентӣ чист?", o: ["Кислота ва ишқор пурра муомила карданд", "Бюретка холӣ шуд", "Маҳлул ҷӯшид"], c: 0 },
    { q: "Формулаи титркунӣ?", o: ["C₁V₁ = C₂V₂", "PV = nRT", "n = m/M"], c: 0 },
    { q: "Фенолфталеин дар ишқор чӣ ранг аст?", o: ["Гулобӣ", "Беранг", "Кабуд"], c: 0 },
    { q: "Чаро бояд қатра-қатра илова кард?", o: ["Нуқтаро нагузаронем", "Зеботар аст", "Об кам меравад"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "titr",
      title: "Титркунии виртуалӣ",
      emoji: "💧",
      minGrade: 10, maxGrade: 11,
      onStart: () => reset(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });
    reset();
    $("ttDrop1").onclick = () => addDrops(1);
    $("ttDrop5").onclick = () => addDrops(5);
    $("ttReset").onclick = () => { reset(); window.OXAudio.click(); };
    $("ttQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("ttQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("ttQuizProg"), q: $("ttQuizQ"), opts: $("ttQuizOpts"), questions: qs,
        feedback: ok => { $("ttFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("ttQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Титркунӣ — тест", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("ttCanvas"), ctx = cv.getContext("2d");
    const sim = window.OXSim.create(dt => {
      for(const d of st.drops){
        d.y += 320 * dt;
        if(d.y > 226){ st.flashes.push({ x: 235 + rnd(-14, 14), y: 236 + rnd(-4, 4), a: 1 }); d.a = 0; }
      }
      st.drops = st.drops.filter(d => d.a > 0);
      for(const f of st.flashes) f.a -= dt * (st.done ? 0.2 : 1.6);
      st.flashes = st.flashes.filter(f => f.a > 0);
      st.swirl = Math.max(0, st.swirl - dt * 2);
      draw(ctx, cv, performance.now() / 1000);
    });
    sim.start();
  });
})();
