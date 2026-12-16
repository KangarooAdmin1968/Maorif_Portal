(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const fmtSigned = n => n > 0 ? `(+${n})` : (n < 0 ? `(−${Math.abs(n)})` : `0`);

  let shell, mode = "addsub", state = null;

  function makeQuestion(diff){
    const ops = mode === "addsub" ? ["+","-"] : (mode === "muldiv" ? ["×","÷"] : ["+","-","×","÷"]);
    const op = ops[Math.floor(Math.random()*ops.length)];
    const lim = diff === "easy" ? 8 : (diff === "med" ? 12 : 20);
    let a, b, ans, ruleText;

    if(op === "+" || op === "-"){
      a = rand(-lim, lim);
      b = rand(-lim, lim);
      if(a === 0 && b === 0) a = 3;
      ans = op === "+" ? a + b : a - b;
      const stepDelta = op === "+" ? b : -b;
      ruleText = `Аз нуқтаи ${a} ба андозаи ${Math.abs(stepDelta)} ба тарафи ${stepDelta >= 0 ? "рост" : "чап"} мегузарем.`;
    } else if(op === "×"){
      const ml = diff === "easy" ? 6 : (diff === "med" ? 9 : 12);
      a = rand(-ml, ml); if(a === 0) a = -3;
      b = rand(-ml, ml); if(b === 0) b = -4;
      ans = a * b;
      const sameSign = (a > 0 && b > 0) || (a < 0 && b < 0);
      ruleText = sameSign
        ? "Қоида: аломатҳои якхела ҳангоми зарб (+) медиҳанд."
        : "Қоида: аломатҳои гуногун ҳангоми зарб (−) медиҳанд.";
    } else {
      const ml = diff === "easy" ? 6 : (diff === "med" ? 9 : 12);
      b = rand(-ml, ml); if(b === 0) b = -3;
      const q = rand(-ml, ml); if(q === 0) { a = b * 2; ans = 2; } else { a = b * q; ans = q; }
      const sameSign = (a > 0 && b > 0) || (a < 0 && b < 0);
      ruleText = sameSign
        ? "Қоида: аломатҳои якхела ҳангоми тақсим (+) медиҳанд."
        : "Қоида: аломатҳои гуногун ҳангоми тақсим (−) медиҳанд.";
    }

    const opts = new Set([ans]);
    const cands = shuffle([-ans, ans+1, ans-1, ans+2, ans-2, ans+4, ans-4, 0]);
    for(const c of cands){ if(opts.size >= 4) break; if(c !== ans) opts.add(c); }
    let k = 5; while(opts.size < 4){ opts.add(ans + k++); }

    return { a, b, op, ans, ruleText, text: `${fmtSigned(a)} ${op} ${fmtSigned(b)} = ?`, options: shuffle([...opts]) };
  }

  function drawNumberLine(q, showResult){
    const c = $("isLine"), ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);

    const maxTick = Math.max(12, Math.abs(q.a) + 2, showResult ? Math.abs(q.ans) + 2 : 12);
    const span = Math.min(26, maxTick);
    const pad = 34, yLine = 84;
    const toX = v => pad + ((v + span) / (2 * span)) * (W - 2*pad);

    ctx.strokeStyle = "#64748b"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(pad - 12, yLine); ctx.lineTo(W - pad + 12, yLine); ctx.stroke();

    const step = span > 16 ? 2 : 1;
    ctx.font = "bold 12px sans-serif"; ctx.textAlign = "center";
    for(let v = -span; v <= span; v++){
      const x = toX(v);
      const major = v === 0 || v % step === 0;
      ctx.strokeStyle = v === 0 ? "#f59e0b" : "#94a3b8";
      ctx.lineWidth = v === 0 ? 3 : 1.5;
      ctx.beginPath(); ctx.moveTo(x, yLine - (major ? 9 : 5)); ctx.lineTo(x, yLine + (major ? 9 : 5)); ctx.stroke();
      if(major){
        ctx.fillStyle = v === 0 ? "#f59e0b" : "#64748b";
        ctx.fillText(String(v), x, yLine + 24);
      }
    }

    // Нуқтаи аввал (агар ҷамъ/тарҳ бошад)
    if((q.op === "+" || q.op === "-") && Math.abs(q.a) <= span){
      const ax = toX(q.a);
      ctx.fillStyle = "#3b82f6";
      ctx.beginPath(); ctx.arc(ax, yLine, 7, 0, Math.PI*2); ctx.fill();
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(String(q.a), ax, yLine - 16);

      if(showResult && Math.abs(q.ans) <= span){
        const rx = toX(q.ans);
        ctx.strokeStyle = "#10b981"; ctx.lineWidth = 3;
        ctx.beginPath();
        const midX = (ax + rx) / 2;
        ctx.moveTo(ax, yLine - 10);
        ctx.quadraticCurveTo(midX, 18, rx, yLine - 10);
        ctx.stroke();

        ctx.fillStyle = "#10b981";
        ctx.beginPath(); ctx.arc(rx, yLine, 8, 0, Math.PI*2); ctx.fill();
        ctx.fillText(`Натиҷа: ${q.ans}`, rx, yLine - 18);
      }
    } else if(showResult && Math.abs(q.ans) <= span){
      const rx = toX(q.ans);
      ctx.fillStyle = "#10b981";
      ctx.beginPath(); ctx.arc(rx, yLine, 8, 0, Math.PI*2); ctx.fill();
      ctx.font = "bold 13px sans-serif";
      ctx.fillText(`Ҷавоб: ${q.ans}`, rx, yLine - 18);
    }
  }

  function start(opts){
    const total = opts.diff === "easy" ? 10 : (opts.diff === "med" ? 12 : 15);
    state = { diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Ададҳои ишорадор", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.diff);
    $("isProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("isScore").textContent = `⭐ ${state.score}`;
    $("isStreak").textContent = `🔥 ×${state.streak}`;
    $("isQ").textContent = state.cur.text;
    $("isRule").textContent = "Ба хати ададӣ ва аломати ададҳо диққат диҳед!";
    drawNumberLine(state.cur, false);

    const box = $("isOpts"); box.innerHTML = "";
    state.cur.options.forEach(val => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = val > 0 ? `+${val}` : (val < 0 ? `−${Math.abs(val)}` : "0");
      b.dataset.v = String(val);
      b.onclick = () => pick(b, val);
      box.appendChild(b);
    });
    const fb = $("isFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ҷавоби дурустро интихоб кунед!";
  }

  function pick(btn, val){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const q = state.cur, ok = val === q.ans;
    drawNumberLine(q, true);
    $("isRule").textContent = q.ruleText;
    const fb = $("isFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 12 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${q.text.replace("?", q.ans)}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("isOpts").children].forEach(b => { if(Number(b.dataset.v) === q.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = `Ҷавоби дуруст: ${q.ans}. ${q.ruleText}`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1200 : 2500);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "ishorador",
      title: "Ададҳои ишорадор",
      emoji: "➖",
      minGrade: 5, maxGrade: 9,
      onStart: o => start(o)
    });
    document.querySelectorAll(".is-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".is-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
