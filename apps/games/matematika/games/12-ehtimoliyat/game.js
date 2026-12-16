(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rand = (min, max) => min + Math.floor(Math.random()*(max-min+1));
  const shuffle = arr => { const a=arr.slice(); for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; } return a; };

  let shell, state = null;

  function drawBars(labels, values, colors){
    const c = $("ehChart"), ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    const maxV = Math.max(1, ...values);
    const padX = 36, padB = 32, padT = 24;
    const areaW = W - 2*padX, areaH = H - padB - padT;
    const bw = Math.min(54, (areaW / labels.length) * 0.6);
    const gap = areaW / labels.length;

    ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(padX, H - padB); ctx.lineTo(W - padX, H - padB); ctx.stroke();

    ctx.font = "bold 13px sans-serif"; ctx.textAlign = "center";
    labels.forEach((lbl, i) => {
      const h = (values[i] / maxV) * areaH;
      const x = padX + i*gap + (gap - bw)/2;
      const y = H - padB - h;
      ctx.fillStyle = colors[i % colors.length];
      ctx.fillRect(x, y, bw, h);
      ctx.fillStyle = "#475569";
      ctx.fillText(String(values[i]), x + bw/2, y - 6);
      ctx.fillText(lbl, x + bw/2, H - 12);
    });
  }

  function makeQ(diff){
    const pool = [
      () => {
        const vals = [rand(2,6), rand(3,8)];
        drawBars(["Рақам", "Нишон"], vals, ["#f59e0b", "#3b82f6"]);
        return {
          q: "Танга 1 бор партофта мешавад. Эҳтимолияти баромадани «Нишон» чанд аст?",
          ans: "1/2", options: shuffle(["1/2","1/3","1/4","1/6"]),
          explain: "Танга 2 тараф дорад (Рақам ва Нишон), бинобар ин эҳтимолият 1/2 (50%) аст."
        };
      },
      () => {
        const vals = [2,3,1,2,3,1];
        drawBars(["1","2","3","4","5","6"], vals, ["#10b981","#3b82f6","#f59e0b","#ec4899","#8b5cf6","#06b6d4"]);
        return {
          q: "Зар (кубик) 1 бор партофта мешавад. Эҳтимолияти баромадани адади ҷуфт чанд аст?",
          ans: "1/2", options: shuffle(["1/2","1/6","1/3","2/3"]),
          explain: "Дар зар 3 адади ҷуфт (2, 4, 6) аз 6 имконият мавҷуд аст: 3/6 = 1/2."
        };
      },
      () => {
        const target = rand(1, 6);
        drawBars(["1","2","3","4","5","6"], [1,1,1,1,1,1], ["#6366f1"]);
        return {
          q: `Зар партофта мешавад. Эҳтимолияти баромадани рақами ${target} чанд аст?`,
          ans: "1/6", options: shuffle(["1/6","1/2","1/3","5/6"]),
          explain: `Аз 6 рӯи зар танҳо 1 рӯяш ${target} аст, пас эҳтимолият 1/6 мебошад.`
        };
      },
      () => {
        const a = rand(4, 12), b = rand(4, 12), c = rand(4, 12);
        const sum = (a + b + c);
        const rem = sum % 3;
        const cAdj = c + (3 - rem) % 3;
        const mean = (a + b + cAdj) / 3;
        drawBars(["Адади 1", "Адади 2", "Адади 3"], [a, b, cAdj], ["#ec4899", "#8b5cf6", "#06b6d4"]);
        const set = new Set([String(mean), String(mean+1), String(Math.max(1,mean-1)), String(mean+2)]);
        return {
          q: `Миёнаи арифметикии ададҳои ${a}, ${b} ва ${cAdj}-ро ёбед:`,
          ans: String(mean), options: shuffle([...set]),
          explain: `Миёнаи арифметикӣ: (${a} + ${b} + ${cAdj}) ÷ 3 = ${a+b+cAdj} ÷ 3 = ${mean}.`
        };
      },
      () => {
        const red = rand(2, 5), blue = rand(3, 6);
        const tot = red + blue;
        drawBars(["Сурх", "Кабуд"], [red, blue], ["#ef4444", "#3b82f6"]);
        const ans = `${red}/${tot}`;
        const set = new Set([ans, `${blue}/${tot}`, `1/${tot}`, `${red}/${blue}`]);
        while(set.size < 4) set.add(`${rand(1,tot-1)}/${tot+1}`);
        return {
          q: `Дар халта ${red} тӯби сурх ва ${blue} тӯби кабуд ҳаст. Эҳтимолияти гирифтани тӯби сурх:`,
          ans, options: shuffle([...set]),
          explain: `Ҳамагӣ ${red} + ${blue} = ${tot} тӯб аст; ${red} донааш сурх, яъне ${red}/${tot}.`
        };
      }
    ];
    return pool[rand(0, pool.length - 1)]();
  }

  function start(opts){
    const total = opts.diff === "easy" ? 8 : (opts.diff === "med" ? 10 : 12);
    state = { diff: opts.diff, total, idx: 0, correct: 0, wrong: 0, score: 0, streak: 0, busy: false, cur: null };
    nextQ();
  }

  function nextQ(){
    if(state.idx >= state.total){
      OMAudio.win();
      shell.finish({ topic: "Эҳтимолият ва статистика", total: state.total, correct: state.correct, wrong: state.wrong, score: state.score, won: true });
      return;
    }
    state.busy = false;
    state.cur = makeQ(state.diff);
    $("ehProg").textContent = `Савол: ${state.idx + 1} / ${state.total}`;
    $("ehScore").textContent = `⭐ ${state.score}`;
    $("ehStreak").textContent = `🔥 ×${state.streak}`;
    $("ehQ").textContent = state.cur.q;

    const box = $("ehOpts"); box.innerHTML = "";
    state.cur.options.forEach(txt => {
      const b = document.createElement("button");
      b.className = "gs-opt"; b.textContent = txt;
      b.onclick = () => pick(b, txt);
      box.appendChild(b);
    });
    const fb = $("ehFeedback"); fb.className = "gs-feedback"; fb.textContent = "Ҷавоби дурустро интихоб кунед!";
  }

  function pick(btn, txt){
    if(state.busy) return;
    state.busy = true; OMAudio.unlock();
    const ok = txt === state.cur.ans, fb = $("ehFeedback");
    if(ok){
      OMAudio.good(); btn.classList.add("ok");
      state.correct++; state.streak++; state.score += 14 + Math.min(state.streak, 5)*3;
      fb.className = "gs-feedback good"; fb.textContent = `Офарин! ${state.cur.explain}`;
    } else {
      OMAudio.wrong(); btn.classList.add("no");
      [...$("ehOpts").children].forEach(b => { if(b.textContent === state.cur.ans) b.classList.add("ok"); });
      state.wrong++; state.streak = 0;
      fb.className = "gs-feedback bad"; fb.textContent = state.cur.explain;
    }
    state.idx++;
    setTimeout(nextQ, ok ? 1200 : 2500);
  }

  $("ehCoinBtn").onclick = () => {
    OMAudio.click();
    let h = 0, t = 0;
    for(let i=0;i<10;i++) Math.random() < 0.5 ? h++ : t++;
    drawBars(["Рақам", "Нишон"], [h, t], ["#f59e0b", "#3b82f6"]);
    $("ehSimLog").textContent = `Таҷрибаи 10 тангапартоӣ: Рақам = ${h}, Нишон = ${t}`;
  };

  $("ehDiceBtn").onclick = () => {
    OMAudio.click();
    const cnt = [0,0,0,0,0,0];
    for(let i=0;i<12;i++) cnt[rand(0,5)]++;
    drawBars(["1","2","3","4","5","6"], cnt, ["#10b981","#3b82f6","#f59e0b","#ec4899","#8b5cf6","#06b6d4"]);
    $("ehSimLog").textContent = `Таҷрибаи 12 зарпартоӣ: [${cnt.join(", ")}]`;
  };

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "ehtimoliyat",
      title: "Озмоишгоҳи эҳтимолият",
      emoji: "🎲",
      minGrade: 5, maxGrade: 11,
      onStart: o => start(o)
    });
    start(shell.getState());
  });
})();
