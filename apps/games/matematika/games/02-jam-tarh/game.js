(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random() * (max - min + 1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, mode = "mix", state = null;

  function maxFor(grade, diff){
    const byGrade = { 1: 15, 2: 50, 3: 100, 4: 500, 5: 1000, 6: 2500 };
    const base = byGrade[Math.min(6, Math.max(1, grade))] || 100;
    if(diff === "easy") return Math.max(10, Math.round(base * 0.5));
    if(diff === "med") return base;
    return Math.round(base * 2);
  }

  function makeQuestion(grade, diff){
    const cap = maxFor(grade, diff);
    const op = mode === "mix" ? (Math.random() < 0.5 ? "+" : "-") : (mode === "add" ? "+" : "-");
    let a, b, ans;
    if(op === "+"){
      a = rand(1, Math.max(2, Math.floor(cap * 0.7)));
      b = rand(1, Math.max(2, cap - a));
      ans = a + b;
    } else {
      a = rand(2, cap);
      b = rand(1, a - 1);
      ans = a - b;
    }
    const opts = new Set([ans]);
    const deltas = shuffle([-10, 10, -2, 2, -1, 1, -5, 5, -3, 3]);
    for(const d of deltas){
      if(opts.size >= 4) break;
      if(ans + d >= 0 && ans + d !== ans) opts.add(ans + d);
    }
    let k = 4; while(opts.size < 4){ opts.add(ans + k++); }
    return { a, b, op, ans, options: shuffle([...opts]) };
  }

  function start(opts){
    const total = opts.diff === "easy" ? 10 : (opts.diff === "med" ? 12 : 15);
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function renderVisual(q){
    const box = $("jtVisual");
    if(q.a > 12 || q.b > 12){ box.innerHTML = ""; return; }
    let html = "";
    if(q.op === "+"){
      for(let i=0;i<q.a;i++) html += `<span class="jt-dot a"></span>`;
      html += `<span class="jt-op-sep">+</span>`;
      for(let i=0;i<q.b;i++) html += `<span class="jt-dot b"></span>`;
    } else {
      for(let i=0;i<q.a;i++){
        html += `<span class="jt-dot ${i >= q.a - q.b ? "crossed" : "a"}"></span>`;
      }
    }
    box.innerHTML = html;
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Ҷамъ ва тарҳ", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.grade, state.diff);
    $("jtProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("jtScore").textContent = `⭐ ${state.score}`;
    $("jtStreak").textContent = `🔥 ×${state.streak}`;
    $("jtQuestion").textContent = `${state.cur.a} ${state.cur.op === "-" ? "−" : "+"} ${state.cur.b} = ?`;
    renderVisual(state.cur);

    const box = $("jtOpts"); box.innerHTML = "";
    state.cur.options.forEach(val => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = val;
      b.onclick = () => pick(b, val);
      box.appendChild(b);
    });
    const fb = $("jtFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ҷавоби дурустро интихоб кунед!";
  }

  function explain(q){
    if(q.op === "+"){
      return `Шарҳ: ба ${q.a} адади ${q.b}-ро илова мекунем: ${q.a} + ${q.b} = ${q.ans}.`;
    }
    return `Шарҳ: аз ${q.a} адади ${q.b}-ро кам мекунем: ${q.a} − ${q.b} = ${q.ans} (санҷиш: ${q.ans} + ${q.b} = ${q.a}).`;
  }

  function pick(btn, val){
    if(state.busy) return;
    state.busy = true;
    OMAudio.unlock();
    const ok = val === state.cur.ans;
    const fb = $("jtFeedback");
    if(ok){
      OMAudio.good();
      btn.classList.add("ok");
      state.correct++; state.streak++;
      state.score += 10 + Math.min(state.streak, 5) * 2;
      fb.className = "gs-feedback good";
      fb.textContent = `Офарин! ${state.cur.a} ${state.cur.op === "-" ? "−" : "+"} ${state.cur.b} = ${state.cur.ans}`;
    } else {
      OMAudio.wrong();
      btn.classList.add("no");
      [...$("jtOpts").children].forEach(x => { if(Number(x.textContent) === state.cur.ans) x.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad";
      fb.textContent = explain(state.cur);
    }
    state.idx++;
    setTimeout(nextQ, ok ? 900 : 2100);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "jam-tarh",
      title: "Ҷамъ ва тарҳ",
      emoji: "➕",
      minGrade: 1, maxGrade: 6,
      onStart: o => start(o)
    });
    document.querySelectorAll(".jt-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click();
        mode = b.dataset.m;
        document.querySelectorAll(".jt-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
