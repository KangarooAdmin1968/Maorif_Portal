(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, mode = "exact", state = null;

  function makeQuestion(grade, diff){
    const withRem = mode === "rem" || (mode === "mix" && Math.random() < 0.45);
    let maxDiv = grade <= 3 ? 9 : (grade <= 5 ? 12 : 18);
    let maxQuot = diff === "easy" ? 10 : (diff === "med" ? 16 : 28);
    if(grade >= 5 && diff === "hard"){ maxDiv = 24; maxQuot = 35; }

    const b = rand(2, maxDiv);
    const q = rand(2, maxQuot);
    const r = withRem ? rand(1, b - 1) : 0;
    const a = b * q + r;

    const fmt = (qq, rr) => rr > 0 ? `${qq} (бақия ${rr})` : `${qq}`;
    const ansText = fmt(q, r);
    const set = new Set([ansText]);

    const cands = [
      fmt(q + 1, r),
      fmt(Math.max(1, q - 1), r),
      fmt(q, r > 0 ? (r + 1) % b || 1 : 0),
      fmt(q + 2, r),
      fmt(Math.max(1, q - 2), r),
      fmt(q + 1, r > 0 ? Math.max(1, r - 1) : 0)
    ];
    for(const c of shuffle(cands)){ if(set.size >= 4) break; set.add(c); }
    let k = 3;
    while(set.size < 4){ set.add(fmt(q + k++, r)); }

    return { a, b, q, r, ansText, options: shuffle([...set]) };
  }

  function start(opts){
    const total = opts.diff === "easy" ? 10 : (opts.diff === "med" ? 12 : 15);
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Тақсим", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.grade, state.diff);
    $("tqProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("tqScore").textContent = `⭐ ${state.score}`;
    $("tqStreak").textContent = `🔥 ×${state.streak}`;
    $("tqBadge").textContent = state.cur.r > 0 ? "Тақсим бо бақия" : "Тақсими бе бақия";
    $("tqQ").textContent = `${state.cur.a} ÷ ${state.cur.b} = ?`;

    const box = $("tqOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const btn = document.createElement("button");
      btn.className = "gs-opt";
      btn.textContent = txt;
      btn.onclick = () => pick(btn, txt);
      box.appendChild(btn);
    });
    const fb = $("tqFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ҷавоби дурустро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true;
    OMAudio.unlock();
    const q = state.cur;
    const ok = txt === q.ansText;
    const fb = $("tqFeedback");
    const checkStr = q.r > 0 ? `${q.b} × ${q.q} + ${q.r} = ${q.a}` : `${q.b} × ${q.q} = ${q.a}`;

    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++;
      state.score += 12 + Math.min(state.streak, 5) * 3;
      fb.className = "gs-feedback good";
      fb.textContent = `Офарин! ${q.a} ÷ ${q.b} = ${q.ansText} (чунки ${checkStr}).`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("tqOpts").children].forEach(b => { if(b.textContent === q.ansText) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad";
      fb.textContent = `Шарҳ: ${q.a} ÷ ${q.b} = ${q.ansText}, чунки ${checkStr}.`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1050 : 2300);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "taqsim",
      title: "Мусобиқаи тақсим",
      emoji: "➗",
      minGrade: 2, maxGrade: 7,
      onStart: o => start(o)
    });
    document.querySelectorAll(".tq-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".tq-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
