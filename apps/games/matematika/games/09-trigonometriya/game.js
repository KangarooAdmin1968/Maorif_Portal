(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  const BANK = [
    { deg: 0,   rad: "0",     sin: "0",     cos: "1",     tg: "0",     ctg: "мавҷуд нест" },
    { deg: 30,  rad: "π/6",   sin: "1/2",   cos: "√3/2",  tg: "1/√3",  ctg: "√3" },
    { deg: 45,  rad: "π/4",   sin: "√2/2",  cos: "√2/2",  tg: "1",     ctg: "1" },
    { deg: 60,  rad: "π/3",   sin: "√3/2",  cos: "1/2",   tg: "√3",    ctg: "1/√3" },
    { deg: 90,  rad: "π/2",   sin: "1",     cos: "0",     tg: "мавҷуд нест", ctg: "0" },
    { deg: 120, rad: "2π/3",  sin: "√3/2",  cos: "−1/2",  tg: "−√3",   ctg: "−1/√3" },
    { deg: 135, rad: "3π/4",  sin: "√2/2",  cos: "−√2/2", tg: "−1",    ctg: "−1" },
    { deg: 150, rad: "5π/6",  sin: "1/2",   cos: "−√3/2", tg: "−1/√3", ctg: "−√3" },
    { deg: 180, rad: "π",     sin: "0",     cos: "−1",    tg: "0",     ctg: "мавҷуд нест" },
    { deg: 270, rad: "3π/2",  sin: "−1",    cos: "0",     tg: "мавҷуд нест", ctg: "0" },
    { deg: 360, rad: "2π",    sin: "0",     cos: "1",     tg: "0",     ctg: "мавҷуд нест" }
  ];

  let shell, state = null, viewDeg = 30;

  function drawUnitCircle(deg){
    const c = $("trCanvas"), ctx = c.getContext("2d");
    const W = c.width, H = c.height, cx = W/2, cy = H/2, R = 96;
    ctx.clearRect(0, 0, W, H);

    // Меҳварҳо
    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(20, cy); ctx.lineTo(W-20, cy); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx, 16); ctx.lineTo(cx, H-16); ctx.stroke();

    // Доираи воҳидӣ
    ctx.strokeStyle = "#0ea5e9"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI*2); ctx.stroke();

    const rad = deg * Math.PI / 180;
    const px = cx + R * Math.cos(rad);
    const py = cy - R * Math.sin(rad);

    // Проексияи cos (X) ва sin (Y)
    ctx.setLineDash([4, 3]);
    ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, cy); ctx.stroke(); // cos
    ctx.strokeStyle = "#ef4444";
    ctx.beginPath(); ctx.moveTo(px, cy); ctx.lineTo(px, py); ctx.stroke(); // sin
    ctx.setLineDash([]);

    // Радиус-вектор
    ctx.strokeStyle = "#10b981"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(px, py); ctx.stroke();

    ctx.fillStyle = "#10b981";
    ctx.beginPath(); ctx.arc(px, py, 6, 0, Math.PI*2); ctx.fill();

    ctx.font = "bold 12px sans-serif"; ctx.fillStyle = "#64748b";
    ctx.fillText("cos (X)", W - 46, cy - 8);
    ctx.fillText("sin (Y)", cx + 26, 24);

    $("trDegInfo").textContent = `${deg}° (sin=${Math.sin(rad).toFixed(2)}, cos=${Math.cos(rad).toFixed(2)})`;
  }

  function makeQuestion(diff){
    const pool = diff === "easy" ? BANK.slice(0, 5) : BANK;
    const row = pool[Math.floor(Math.random()*pool.length)];
    const types = diff === "easy" ? ["sin","cos","rad"] : ["sin","cos","tg","ctg","rad"];
    const fn = types[Math.floor(Math.random()*types.length)];

    let q, ans, explain;
    if(fn === "rad"){
      q = `${row.deg}° ба чанд радиан баробар аст?`;
      ans = row.rad;
      explain = `Формула: α(рад) = ${row.deg}° × π / 180° = ${row.rad}.`;
      const s = new Set([ans]);
      for(const r of shuffle(BANK)){ if(s.size >= 4) break; s.add(r.rad); }
      return { deg: row.deg, q, ans, options: shuffle([...s]), explain };
    }

    const ansVal = row[fn];
    q = `${fn}(${row.deg}°) = ?`;
    const allVals = ["0","1","−1","1/2","−1/2","√2/2","−√2/2","√3/2","−√3/2","√3","−√3","1/√3","−1/√3","мавҷуд нест"];
    const s = new Set([ansVal]);
    for(const v of shuffle(allVals)){ if(s.size >= 4) break; s.add(v); }
    explain = `Дар доираи воҳидӣ барои кунҷи ${row.deg}° (${row.rad}): ${fn}(${row.deg}°) = ${ansVal}.`;
    return { deg: row.deg, q, ans: ansVal, options: shuffle([...s]), explain };
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Тригонометрия", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.diff);
    viewDeg = state.cur.deg;
    $("trDegRange").value = String(viewDeg);
    $("trProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("trScore").textContent = `⭐ ${state.score}`;
    $("trStreak").textContent = `🔥 ×${state.streak}`;
    $("trQ").textContent = state.cur.q;
    drawUnitCircle(viewDeg);

    const box = $("trOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = txt;
      b.onclick = () => pick(b, txt);
      box.appendChild(b);
    });
    const fb = $("trFeedback"); fb.className = "gs-feedback"; fb.textContent = "Қимати дурустро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = txt === state.cur.ans, fb = $("trFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 15 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("trOpts").children].forEach(b => { if(b.textContent === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = state.cur.explain;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1200 : 2600);
  }

  $("trDegRange").oninput = e => {
    viewDeg = Number(e.target.value);
    drawUnitCircle(viewDeg);
  };

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "trigonometriya",
      title: "Тригонометрия",
      emoji: "🧭",
      minGrade: 9, maxGrade: 11,
      onStart: o => start(o)
    });
    start(shell.getState());
  });
})();
