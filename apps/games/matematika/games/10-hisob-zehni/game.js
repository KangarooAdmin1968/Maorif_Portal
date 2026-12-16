(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, mode = "mix", state = null, timer = null;

  function makeQ(grade, diff){
    const allowed = grade <= 1 ? ["add","sub"] : ["add","sub","mul","div"];
    const op = mode === "mix" ? allowed[Math.floor(Math.random()*allowed.length)] : (grade <= 1 && (mode==="mul"||mode==="div") ? "add" : mode);
    const scale = grade <= 4 ? (diff==="easy"?15:diff==="med"?30:60) : (diff==="easy"?40:diff==="med"?90:180);
    let a, b, ans, text, explain;

    if(op === "add"){
      a = rand(3, scale); b = rand(2, scale); ans = a + b;
      text = `${a} + ${b} = ?`;
      explain = `${a} + ${b} = ${ans}.`;
    } else if(op === "sub"){
      a = rand(6, scale + 10); b = rand(2, a - 1); ans = a - b;
      text = `${a} − ${b} = ?`;
      explain = `${a} − ${b} = ${ans}.`;
    } else if(op === "mul"){
      const m = grade <= 4 ? (diff==="easy"?7:10) : (diff==="hard"?15:12);
      a = rand(2, m); b = rand(2, m); ans = a * b;
      text = `${a} × ${b} = ?`;
      explain = `${a} × ${b} = ${ans}.`;
    } else {
      const m = grade <= 4 ? (diff==="easy"?7:10) : 12;
      b = rand(2, m); ans = rand(2, m); a = b * ans;
      text = `${a} ÷ ${b} = ?`;
      explain = `${a} ÷ ${b} = ${ans}, чунки ${b} × ${ans} = ${a}.`;
    }

    const s = new Set([ans]);
    for(const d of shuffle([1,-1,2,-2,10,-10,3,-3])){ if(s.size<4 && ans+d>=0) s.add(ans+d); }
    let k=4; while(s.size<4) s.add(ans+k++);
    return { text, ans, options: shuffle([...s]), explain };
  }

  function start(opts){
    clearInterval(timer);
    const gentle = opts.grade <= 4;
    const maxSec = gentle ? 90 : (opts.diff === "easy" ? 75 : (opts.diff === "med" ? 60 : 45));
    const total = opts.diff === "easy" ? 10 : (opts.diff === "med" ? 12 : 15);
    state = { grade: opts.grade, diff: opts.diff, gentle, maxSec, left: maxSec, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, paused: false, busy: false, cur: null };

    $("hzNote").textContent = gentle
      ? "Барои синфҳои 1–4 вақт мулоим ва бе фишор аст — ором ҳисоб кунед!"
      : "Ҳар қадар тезтар ва дурусттар ҷавоб диҳед, хол бештар мешавад!";

    timer = setInterval(() => {
      if(!state || state.paused) return;
      state.left = Math.max(0, state.left - 1);
      $("hzTime").textContent = `⏱ ${state.left}с`;
      $("hzBar").style.width = `${(state.left / state.maxSec)*100}%`;
      if(state.left <= 0 && !state.gentle){
        clearInterval(timer);
        OMAudio.win();
        shell.finish({ topic: "Ҳисобкунии зеҳнӣ", total: Math.max(1, state.correct + state.wrong), correct: state.correct, wrong: state.wrong, score: state.score, won: state.correct >= 3 });
      }
    }, 1000);

    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      clearInterval(timer); OMAudio.win();
      shell.finish({ topic: "Ҳисобкунии зеҳнӣ", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQ(state.grade, state.diff);
    $("hzProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("hzScore").textContent = `⭐ ${state.score}`;
    $("hzStreak").textContent = `🔥 ×${state.streak}`;
    $("hzTime").textContent = `⏱ ${state.left}с`;
    $("hzBar").style.width = `${(state.left / state.maxSec)*100}%`;
    $("hzQ").textContent = state.cur.text;

    const box = $("hzOpts"); box.innerHTML = "";
    state.cur.options.forEach(v => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = v;
      b.onclick = () => pick(b, v);
      box.appendChild(b);
    });
    const fb = $("hzFeedback"); fb.className = "gs-feedback"; fb.textContent = "Дар зеҳн ҳисоб кунед!";
  }

  function pick(btn, val){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = val === state.cur.ans, fb = $("hzFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++;
      state.score += 12 + Math.min(state.streak, 6)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("hzOpts").children].forEach(b => { if(Number(b.textContent) === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = `Ҷавоби дуруст: ${state.cur.explain}`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 750 : 1800);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "hisob-zehni",
      title: "Ҳисобкунии зеҳнӣ",
      emoji: "⚡",
      minGrade: 1, maxGrade: 11,
      onStart: o => start(o),
      onPause: p => { if(state) state.paused = p; }
    });
    document.querySelectorAll(".hz-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".hz-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
