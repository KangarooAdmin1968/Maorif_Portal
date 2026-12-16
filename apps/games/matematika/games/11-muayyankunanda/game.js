(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, state = null;

  function makeQ(grade, diff){
    let seq = [], blankIdx = 4, ruleTxt = "", kindLabel = "Пайдарпайии ададҳо";

    if(grade <= 4){
      const step = diff === "easy" ? rand(1, 4) : rand(2, 9);
      const start = rand(1, 15);
      const asc = diff === "easy" || Math.random() < 0.7;
      for(let i=0;i<5;i++) seq.push(asc ? start + i*step : start + (4-i)*step);
      blankIdx = diff === "easy" ? 4 : rand(1, 4);
      ruleTxt = asc ? `Ҳар як адад ${step} воҳид зиёд мешавад.` : `Ҳар як адад ${step} воҳид кам мешавад.`;
    } else if(grade <= 9){
      const t = rand(0, 2);
      if(t === 0){
        // Квадратҳо ё афзоиши тағйирёбанда
        const st = rand(1, 4);
        for(let i=0;i<5;i++) seq.push((st+i)*(st+i));
        blankIdx = rand(2, 4);
        kindLabel = "Қонунияти квадратҳо";
        ruleTxt = `Ададҳо квадрати ададҳои пайдарпаянд: ${st}², ${st+1}², ...`;
      } else if(t === 1){
        // Фарқи афзоянда (+1, +2, +3, +4)
        let cur = rand(2, 10);
        const step0 = rand(1, 3);
        seq.push(cur);
        for(let i=1;i<5;i++){ cur += step0 + i - 1; seq.push(cur); }
        blankIdx = 4;
        kindLabel = "Афзоиши мантиқӣ";
        ruleTxt = `Фарқи байни ададҳо ҳар дафъа 1 воҳид меафзояд.`;
      } else {
        const a1 = rand(2, 12), d = rand(3, 11);
        for(let i=0;i<5;i++) seq.push(a1 + i*d);
        blankIdx = rand(1, 4);
        kindLabel = "Адади гумшуда";
        ruleTxt = `Ҳар як узв аз узви пешина ${d} воҳид зиёд аст.`;
      }
    } else {
      // Синфҳои 10-11: прогрессияи арифметикӣ ва геометрӣ
      if(Math.random() < 0.5){
        const a1 = rand(2, 15), d = rand(4, 14);
        for(let i=0;i<5;i++) seq.push(a1 + i*d);
        blankIdx = rand(2, 4);
        kindLabel = "Прогрессияи арифметикӣ";
        ruleTxt = `Прогрессияи арифметикӣ бо фарқи d = ${d}.`;
      } else {
        const b1 = rand(1, 4), q = rand(2, 3);
        for(let i=0;i<5;i++) seq.push(b1 * Math.pow(q, i));
        blankIdx = rand(2, 4);
        kindLabel = "Прогрессияи геометрӣ";
        ruleTxt = `Прогрессияи геометрӣ бо махраҷи q = ${q} (ҳар узв ×${q}).`;
      }
    }

    const ans = seq[blankIdx];
    const s = new Set([ans]);
    for(const d of shuffle([1,-1,2,-2,3,-3,5,-5,10])){
      if(s.size < 4 && ans + d > 0) s.add(ans + d);
    }
    let k = 6; while(s.size < 4) s.add(ans + k++);

    return { seq, blankIdx, ans, options: shuffle([...s]), ruleTxt, kindLabel };
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { grade: opts.grade, diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Пайдарпайӣ ва мантиқ", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQ(state.grade, state.diff);
    $("mkProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("mkScore").textContent = `⭐ ${state.score}`;
    $("mkStreak").textContent = `🔥 ×${state.streak}`;
    $("mkKind").textContent = state.cur.kindLabel;

    $("mkSeq").innerHTML = state.cur.seq.map((v, i) =>
      `<div class="mk-tile ${i === state.cur.blankIdx ? "blank" : ""}">${i === state.cur.blankIdx ? "?" : v}</div>`
    ).join("");

    const box = $("mkOpts"); box.innerHTML = "";
    state.cur.options.forEach(v => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = v;
      b.onclick = () => pick(b, v);
      box.appendChild(b);
    });
    const fb = $("mkFeedback"); fb.className = "gs-feedback"; fb.textContent = "Қонуниятро муайян карда, адади гумшударо ёбед!";
  }

  function pick(btn, val){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = val === state.cur.ans, fb = $("mkFeedback");
    document.querySelector(".mk-tile.blank").textContent = state.cur.ans;
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 14 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.ruleTxt}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("mkOpts").children].forEach(b => { if(Number(b.textContent) === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = `Адади дуруст: ${state.cur.ans}. ${state.cur.ruleTxt}`;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1150 : 2500);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "muayyankunanda",
      title: "Муайянкунандаи ададҳо",
      emoji: "🧩",
      minGrade: 1, maxGrade: 11,
      onStart: o => start(o)
    });
    start(shell.getState());
  });
})();
