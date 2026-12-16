(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };
  const gcd = (a,b) => b === 0 ? Math.abs(a) : gcd(b, a % b);
  const simp = (n,d) => { const g = gcd(n,d); return [n/g, d/g]; };
  const fmtF = (n,d) => d === 1 ? String(n) : `${n}/${d}`;

  let shell, mode = "mix", state = null;

  function drawPie(ctx, cx, cy, r, num, den, color){
    ctx.save();
    for(let i=0;i<den;i++){
      const a0 = -Math.PI/2 + (i/den)*Math.PI*2;
      const a1 = -Math.PI/2 + ((i+1)/den)*Math.PI*2;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, r, a0, a1); ctx.closePath();
      ctx.fillStyle = i < num ? color : "#e2e8f0";
      ctx.fill();
      ctx.strokeStyle = "#334155"; ctx.lineWidth = 2; ctx.stroke();
    }
    ctx.restore();
  }

  function makeQuestion(diff){
    const types = mode === "mix" ? ["visual","cmp","addsub","muldiv","dec"] :
      (mode === "visual" ? ["visual"] : (mode === "cmp" ? ["cmp"] : ["addsub","muldiv","dec"]));
    const kind = types[Math.floor(Math.random()*types.length)];

    if(kind === "visual"){
      const den = rand(2, diff === "easy" ? 5 : (diff === "med" ? 8 : 10));
      const num = rand(1, den - 1);
      const ans = `${num}/${den}`;
      const set = new Set([ans]);
      while(set.size < 4){
        const d2 = rand(2, Math.max(5, den + 2)), n2 = rand(1, d2 - 1);
        if(n2 * den !== num * d2) set.add(`${n2}/${d2}`);
      }
      return {
        kind, num, den, prompt: "Қисми рангшуда кадом касрро ифода мекунад?",
        ans, options: shuffle([...set]),
        explain: `Шакл ба ${den} қисми баробар тақсим шуда, ${num} қисмаш ранг шудааст: ${ans}.`
      };
    }

    if(kind === "cmp"){
      const d1 = rand(2, 6), n1 = rand(1, d1 - 1);
      let d2 = rand(2, 8), n2 = rand(1, d2 - 1);
      if(d1 === d2 && n1 === n2) n2 = (n1 % d2) + 1;
      const v1 = n1 / d1, v2 = n2 / d2;
      const sym = Math.abs(v1 - v2) < 1e-9 ? "=" : (v1 > v2 ? ">" : "<");
      return {
        kind, n1, d1, n2, d2,
        prompt: `Кадом аломат дуруст аст: ${n1}/${d1}  ?  ${n2}/${d2}`,
        ans: sym, options: [">", "<", "="],
        explain: `${n1}/${d1} = ${(v1).toFixed(2)} ва ${n2}/${d2} = ${(v2).toFixed(2)}, бинобар ин ${n1}/${d1} ${sym} ${n2}/${d2}.`
      };
    }

    if(kind === "addsub"){
      const d = diff === "easy" ? rand(3, 6) : rand(4, 9);
      const op = Math.random() < 0.6 ? "+" : "-";
      let n1 = rand(1, d - 1), n2 = rand(1, d - 1);
      if(op === "-" && n1 < n2) [n1, n2] = [n2, n1];
      if(op === "-" && n1 === n2) n1 = Math.min(d, n1 + 1);
      const rawN = op === "+" ? n1 + n2 : n1 - n2;
      const [sn, sd] = simp(rawN, d);
      const ans = fmtF(sn, sd);
      const set = new Set([ans]);
      for(const k of [1,-1,2,-2,3]){
        if(set.size >= 4) break;
        if(rawN + k > 0){
          const [an, ad] = simp(rawN + k, d);
          set.add(fmtF(an, ad));
        }
      }
      while(set.size < 4) set.add(`${rand(1,d+2)}/${d}`);
      return {
        kind, n1, d1: d, n2, d2: d, op,
        prompt: `Ҳисоб кунед: ${n1}/${d} ${op === "-" ? "−" : "+"} ${n2}/${d} = ?`,
        ans, options: shuffle([...set]),
        explain: `Махраҷҳо баробаранд (${d}), суратҳоро ${op === "+" ? "ҷамъ" : "тарҳ"} мекунем: ${rawN}/${d} = ${ans}.`
      };
    }

    if(kind === "muldiv"){
      const op = Math.random() < 0.5 ? "×" : "÷";
      const n1 = rand(1, 4), d1 = rand(2, 5), n2 = rand(1, 4), d2 = rand(2, 5);
      const [sn, sd] = op === "×" ? simp(n1*n2, d1*d2) : simp(n1*d2, d1*n2);
      const ans = fmtF(sn, sd);
      const set = new Set([ans]);
      set.add(fmtF(...simp(n1*n2+1, d1*d2)));
      set.add(fmtF(...simp(n1*d2+1, d1*n2)));
      set.add(fmtF(sn + 1, sd + 1));
      let k = 2; while(set.size < 4) set.add(`${sn + k++}/${sd + 1}`);
      return {
        kind, n1, d1, n2, d2, op,
        prompt: `Ҳисоб кунед: ${n1}/${d1} ${op} ${n2}/${d2} = ?`,
        ans, options: shuffle([...set]),
        explain: op === "×"
          ? `Сурат ба сурат, махраҷ ба махраҷ зарб мешавад: (${n1}×${n2})/(${d1}×${d2}) = ${ans}.`
          : `Ба касри дуюм баръакс зарб мезанем: ${n1}/${d1} × ${d2}/${n2} = ${ans}.`
      };
    }

    // Табдил ба касри даҳӣ
    const pairs = [[1,2,"0.5"],[1,4,"0.25"],[3,4,"0.75"],[1,5,"0.2"],[2,5,"0.4"],[3,5,"0.6"],[4,5,"0.8"],[1,10,"0.1"],[3,10,"0.3"],[7,10,"0.7"]];
    const [n, d, dec] = pairs[Math.floor(Math.random()*pairs.length)];
    const set = new Set([dec]);
    for(const p of shuffle(pairs)){ if(set.size >= 4) break; set.add(p[2]); }
    return {
      kind: "dec", num: n, den: d,
      prompt: `Касри ${n}/${d}-ро ба адади даҳӣ табдил диҳед:`,
      ans: dec, options: shuffle([...set]),
      explain: `${n} ÷ ${d} = ${dec}.`
    };
  }

  function renderCanvas(q){
    const c = $("ksCanvas"), ctx = c.getContext("2d");
    ctx.clearRect(0, 0, c.width, c.height);
    if(q.kind === "visual" || q.kind === "dec"){
      drawPie(ctx, 260, 95, 72, q.num, q.den, "#ec4899");
    } else {
      drawPie(ctx, 130, 95, 62, Math.min(q.n1, q.d1), q.d1, "#ec4899");
      drawPie(ctx, 390, 95, 62, Math.min(q.n2, q.d2), q.d2, "#3b82f6");
      ctx.font = "900 28px sans-serif"; ctx.fillStyle = "#334155"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(q.kind === "cmp" ? "?" : q.op, 260, 95);
    }
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Касрҳо", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQuestion(state.diff);
    $("ksProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("ksScore").textContent = `⭐ ${state.score}`;
    $("ksStreak").textContent = `🔥 ×${state.streak}`;
    $("ksPrompt").textContent = state.cur.prompt;
    renderCanvas(state.cur);

    const box = $("ksOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const b = document.createElement("button");
      b.className = "gs-opt";
      b.textContent = txt;
      b.onclick = () => pick(b, txt);
      box.appendChild(b);
    });
    const fb = $("ksFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ҷавоби дурустро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const q = state.cur, ok = txt === q.ans;
    const fb = $("ksFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 12 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${q.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("ksOpts").children].forEach(b => { if(b.textContent === q.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = q.explain;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1150 : 2500);
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "kasrho",
      title: "Олами касрҳо",
      emoji: "🥧",
      minGrade: 3, maxGrade: 8,
      onStart: o => start(o)
    });
    document.querySelectorAll(".ks-mode").forEach(b => {
      b.onclick = () => {
        OMAudio.click(); mode = b.dataset.m;
        document.querySelectorAll(".ks-mode").forEach(x => x.classList.toggle("active", x.dataset.m === mode));
        shell.restart();
      };
    });
    start(shell.getState());
  });
})();
