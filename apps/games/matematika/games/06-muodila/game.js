(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, mode = "linear", state = null;

  function makeLinear(grade, diff){
    const simple = grade <= 5 || diff === "easy";
    if(simple){
      const x = rand(1, 15), b = rand(2, 18), add = Math.random() < 0.6;
      const rhs = add ? x + b : x - b;
      const eq = add ? `x + ${b} = ${rhs}` : `x − ${b} = ${rhs}`;
      const steps = add
        ? [`1) Аз ҳар ду тараф ${b}-ро тарҳ мекунем: x = ${rhs} − ${b}`, `2) x = ${x}`]
        : [`1) Ба ҳар ду тараф ${b}-ро ҷамъ мекунем: x = ${rhs} + ${b}`, `2) x = ${x}`];
      const set = new Set([`x = ${x}`]);
      for(const d of [1,-1,2,-2,4,-4]){ if(set.size<4) set.add(`x = ${x+d}`); }
      return { eq, ans: `x = ${x}`, steps, options: shuffle([...set]) };
    }
    const a = rand(2, diff === "hard" ? 8 : 5);
    const x = rand(diff === "hard" ? -6 : 1, 10) || 2;
    const b = rand(1, 15);
    const c = a * x + b;
    const eq = `${a}x + ${b} = ${c}`;
    const steps = [
      `1) ${b}-ро ба тарафи рост мегузаронем: ${a}x = ${c} − ${b} = ${c - b}`,
      `2) Ҳар ду тарафро ба ${a} тақсим мекунем: x = ${c - b} ÷ ${a} = ${x}`
    ];
    const set = new Set([`x = ${x}`]);
    for(const d of [1,-1,2,-2,3,-3]){ if(set.size<4) set.add(`x = ${x+d}`); }
    return { eq, ans: `x = ${x}`, steps, options: shuffle([...set]) };
  }

  function makeQuadratic(diff){
    const r1 = rand(diff === "easy" ? 1 : -5, 6);
    let r2 = rand(diff === "easy" ? 1 : -5, 7);
    if(r2 === r1) r2 = r1 + 2;
    const sum = r1 + r2, prod = r1 * r2;
    const bStr = sum === 0 ? "" : (sum > 0 ? ` − ${sum}x` : ` + ${Math.abs(sum)}x`);
    const cStr = prod === 0 ? "" : (prod > 0 ? ` + ${prod}` : ` − ${Math.abs(prod)}`);
    const eq = `x²${bStr}${cStr} = 0`;
    const pair = [r1, r2].sort((u,v) => u - v);
    const ans = `x₁ = ${pair[0]}, x₂ = ${pair[1]}`;
    const disc = sum*sum - 4*prod;
    const steps = [
      `1) Коэффисиентҳо: a = 1, b = ${-sum}, c = ${prod}`,
      `2) Дискриминант: D = b² − 4ac = ${disc}`,
      `3) Решаҳо: x₁ = ${pair[0]}, x₂ = ${pair[1]}`
    ];
    const set = new Set([ans]);
    set.add(`x₁ = ${-pair[1]}, x₂ = ${-pair[0]}`);
    set.add(`x₁ = ${pair[0]+1}, x₂ = ${pair[1]}`);
    set.add(`x₁ = ${pair[0]}, x₂ = ${pair[1]+2}`);
    return { eq, ans, steps, options: shuffle([...set]) };
  }

  function makeSystem(){
    const x = rand(1, 8), y = rand(1, 8);
    const s = x + y, d = x - y;
    const eq = `x + y = ${s}\nx − y = ${d}`;
    const ans = `x = ${x}, y = ${y}`;
    const steps = [
      `1) Ҳар ду муодиларо ҷамъ мекунем: 2x = ${s + d} → x = ${x}`,
      `2) Ба муодилаи якум мегузорем: ${x} + y = ${s} → y = ${y}`
    ];
    const set = new Set([ans, `x = ${y}, y = ${x}`, `x = ${x+1}, y = ${Math.max(0,y-1)}`, `x = ${x+2}, y = ${y}`]);
    return { eq, ans, steps, options: shuffle([...set]) };
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    if(opts.grade <= 7 && mode === "quad") mode = "linear";
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Муодилаҳо", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = mode === "linear" ? makeLinear(state.grade, state.diff) : (mode === "quad" ? makeQuadratic(state.diff) : makeSystem());
    $("eqProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("eqScore").textContent = `⭐ ${state.score}`;
    $("eqStreak").textContent = `🔥 ×${state.streak}`;
    $("eqQ").textContent = state.cur.eq;
    $("eqSteps").classList.add("hidden");
    $("eqSteps").innerHTML = state.cur.steps.join("<br>");

    const box = $("eqOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = txt;
      b.onclick = () => pick(b, txt);
      box.appendChild(b);
    });
    const fb = $("eqFeedback"); fb.className = "gs-feedback"; fb.textContent = "Муодиларо ҳал карда, ҷавобро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = txt === state.cur.ans;
    const fb = $("eqFeedback");
    $("eqSteps").classList.remove("hidden");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 14 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! Ҷавоб: ${state.cur.ans}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("eqOpts").children].forEach(b => { if(b.textContent === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = `Ҷавоби дуруст: ${state.cur.ans}. Ба шарҳи қадам ба қадам нигаред!`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1300 : 2800);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "muodila",
      title: "Озмоишгоҳи муодилаҳо",
      emoji: "⚖️",
      minGrade: 5, maxGrade: 11,
      onStart: o => start(o)
    });
    $("eqHintBtn").onclick = () => { OMAudio.click(); $("eqSteps").classList.toggle("hidden"); };
    document.querySelectorAll(".eq-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".eq-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
