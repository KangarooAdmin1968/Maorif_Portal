(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, mode = "func", state = null, previewX = 1;
  const RANGE = 6;

  function gridMetrics(c){
    const pad = 26, W = c.width, H = c.height;
    const ux = (W - 2*pad) / (RANGE * 2);
    const uy = (H - 2*pad) / (RANGE * 2);
    return {
      toPx: (x, y) => [W/2 + x*ux, H/2 - y*uy],
      toMath: (px, py) => [Math.round((px - W/2)/ux), Math.round((H/2 - py)/uy)]
    };
  }

  function fmtLinear(k, b){
    const ks = k === 1 ? "x" : (k === -1 ? "−x" : `${k}x`);
    if(b === 0) return `y = ${ks}`;
    return `y = ${ks} ${b > 0 ? "+ " + b : "− " + Math.abs(b)}`;
  }

  function fmtQuad(a, c){
    const as = a === 1 ? "x²" : (a === -1 ? "−x²" : `${a}x²`);
    if(c === 0) return `y = ${as}`;
    return `y = ${as} ${c > 0 ? "+ " + c : "− " + Math.abs(c)}`;
  }

  function makeQuestion(grade, diff){
    if(mode === "coord"){
      const lim = diff === "easy" ? 4 : 5;
      const x = rand(-lim, lim), y = rand(-lim, lim);
      return {
        kind: "coord", x, y,
        q: `Дар шабака нуқтаи (${x}; ${y})-ро пахш кунед:`,
        explain: `Аввал аз рӯи меҳвари X ба ${x}, баъд аз рӯи меҳвари Y ба ${y} меравем.`
      };
    }

    const isQuad = (grade >= 8 || diff === "hard") && Math.random() < 0.45;
    if(isQuad){
      const a = Math.random() < 0.7 ? 1 : -1;
      const c = rand(-2, 2);
      const ans = fmtQuad(a, c);
      const fn = x => a*x*x + c;
      const set = new Set([ans, fmtQuad(-a, c), fmtQuad(a, c === 0 ? 2 : -c), fmtQuad(a, c + 1)]);
      return {
        kind: "func", fn, ans, options: shuffle([...set]),
        q: "Кадом функсияи квадратӣ ба ин график мувофиқ аст?",
        explain: `Ҳангоми x = 0 қимати y = ${c}, ва шохаҳои парабола ба ${a > 0 ? "боло" : "поён"} нигаронида шудаанд: ${ans}.`
      };
    }

    const k = rand(1, 2) * (Math.random() < 0.5 ? 1 : -1);
    const b = rand(-2, 3);
    const ans = fmtLinear(k, b);
    const fn = x => k*x + b;
    const set = new Set([ans, fmtLinear(-k, b), fmtLinear(k, b === 0 ? 2 : -b), fmtLinear(k === 1 ? 2 : 1, b)]);
    return {
      kind: "func", fn, ans, options: shuffle([...set]),
      q: "Кадом функсияи хаттӣ ба ин график мувофиқ аст?",
      explain: `Хати рост меҳвари Y-ро дар нуқтаи y = ${b} мебурад ва майл k = ${k} дорад: ${ans}.`
    };
  }

  function drawPlane(q, clickedPt){
    const c = $("grCanvas"), ctx = c.getContext("2d");
    const W = c.width, H = c.height, { toPx } = gridMetrics(c);
    ctx.clearRect(0, 0, W, H);

    // Шабака
    ctx.strokeStyle = "rgba(148,163,184,0.28)"; ctx.lineWidth = 1;
    for(let i = -RANGE; i <= RANGE; i++){
      const [vx] = toPx(i, 0);
      const [, hy] = toPx(0, i);
      ctx.beginPath(); ctx.moveTo(vx, 12); ctx.lineTo(vx, H - 12); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(12, hy); ctx.lineTo(W - 12, hy); ctx.stroke();
    }

    // Меҳварҳои X ва Y
    const [ox, oy] = toPx(0, 0);
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(12, oy); ctx.lineTo(W - 12, oy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(ox, 12); ctx.lineTo(ox, H - 12); ctx.stroke();

    ctx.fillStyle = "#475569"; ctx.font = "bold 11px sans-serif"; ctx.textAlign = "center";
    for(let i = -RANGE + 1; i <= RANGE - 1; i++){
      if(i === 0) continue;
      const [px] = toPx(i, 0); ctx.fillText(String(i), px, oy + 14);
      const [, py] = toPx(0, i); ctx.fillText(String(i), ox - 12, py + 4);
    }
    ctx.font = "bold 13px sans-serif";
    ctx.fillText("X", W - 16, oy - 8);
    ctx.fillText("Y", ox + 12, 18);

    if(q.kind === "func"){
      ctx.strokeStyle = "#2563eb"; ctx.lineWidth = 3.5;
      ctx.beginPath();
      let started = false;
      for(let x = -RANGE; x <= RANGE; x += 0.1){
        const y = q.fn(x);
        if(Math.abs(y) > RANGE + 1){ started = false; continue; }
        const [px, py] = toPx(x, y);
        if(!started){ ctx.moveTo(px, py); started = true; } else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Нуқтаи мушоҳида аз слайдер
      const pyVal = q.fn(previewX);
      $("grXVal").textContent = `x = ${previewX}`;
      $("grYVal").textContent = `y = ${pyVal}`;
      if(Math.abs(pyVal) <= RANGE){
        const [sx, sy] = toPx(previewX, pyVal);
        ctx.fillStyle = "#f59e0b";
        ctx.beginPath(); ctx.arc(sx, sy, 6, 0, Math.PI*2); ctx.fill();
      }
    } else if(clickedPt){
      const [cx, cy] = toPx(clickedPt[0], clickedPt[1]);
      const ok = clickedPt[0] === q.x && clickedPt[1] === q.y;
      ctx.fillStyle = ok ? "#10b981" : "#ef4444";
      ctx.beginPath(); ctx.arc(cx, cy, 7, 0, Math.PI*2); ctx.fill();
      if(!ok){
        const [tx, ty] = toPx(q.x, q.y);
        ctx.fillStyle = "#10b981";
        ctx.beginPath(); ctx.arc(tx, ty, 7, 0, Math.PI*2); ctx.fill();
      }
    }
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Графикҳо ва координата", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.grade, state.diff);
    $("grProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("grScore").textContent = `⭐ ${state.score}`;
    $("grStreak").textContent = `🔥 ×${state.streak}`;
    $("grQ").textContent = state.cur.q;

    $("grSliderRow").style.display = state.cur.kind === "func" ? "flex" : "none";
    const box = $("grOpts"); box.innerHTML = "";
    if(state.cur.kind === "func"){
      state.cur.options.forEach(txt => {
        const b = document.createElement("button");
        b.className = "gs-opt"; b.textContent = txt;
        b.onclick = () => pickOpt(b, txt);
        box.appendChild(b);
      });
    }
    drawPlane(state.cur, null);
    const fb = $("grFeedback"); fb.className = "gs-feedback";
    fb.textContent = state.cur.kind === "coord" ? "Бо муш ё ангушт нуқтаи дурустро дар шабака пахш кунед!" : "Графикро омӯзед ва функсияи мувофиқро интихоб кунед!";
  }

  function pickOpt(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = txt === state.cur.ans, fb = $("grFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 14 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("grOpts").children].forEach(b => { if(b.textContent === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = state.cur.explain;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1200 : 2500);
  }

  $("grCanvas").onclick = e => {
    if(!state || state.busy || !state.cur || state.cur.kind !== "coord") return;
    state.busy = true; OMAudio.unlock();
    const rect = $("grCanvas").getBoundingClientRect();
    const px = (e.clientX - rect.left) * ($("grCanvas").width / rect.width);
    const py = (e.clientY - rect.top) * ($("grCanvas").height / rect.height);
    const [mx, my] = gridMetrics($("grCanvas")).toMath(px, py);
    drawPlane(state.cur, [mx, my]);

    const ok = mx === state.cur.x && my === state.cur.y;
    const fb = $("grFeedback");
    if(ok){
      OMAudio.good(); state.correct++; state.streak++; state.score += 15;
      fb.className = "gs-feedback good"; fb.textContent = `Аҳсан! Нуқтаи (${mx}; ${my}) дуруст гузошта шуд.`;
    } else {
      OMAudio.wrong(); state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = `Шумо (${mx}; ${my}) пахш кардед. Нуқтаи сабз (${state.cur.x}; ${state.cur.y}) мебошад. ${state.cur.explain}`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1100 : 2400);
  };

  $("grXRange").oninput = e => {
    previewX = Number(e.target.value);
    if(state && state.cur && state.cur.kind === "func") drawPlane(state.cur, null);
  };

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "grafikho",
      title: "Олами графикҳо",
      emoji: "📈",
      minGrade: 6, maxGrade: 11,
      onStart: o => start(o)
    });
    document.querySelectorAll(".gr-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".gr-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
