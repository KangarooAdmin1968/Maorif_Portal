(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const E = window.OXElements;

  const DIFF_CFG = {
    easy: { maxZ: 10, tasks: 4, qs: 4 },
    med:  { maxZ: 20, tasks: 5, qs: 5 },
    hard: { maxZ: 36, tasks: 6, qs: 6 }
  };

  // Қобилияти қабатҳо (модели соддаи Бор барои мактаб)
  const SHELL_CAP = [2, 8, 18, 32, 32, 18, 8];

  let shell = null;
  let sim = null;
  let st = { p: 0, n: 0, e: 0 };
  let task = null;          // {z, n, e, label, done}
  let tasksDone = 0, tasksTotal = 0, score = 0;
  let nucleusPts = [];

  function shellsFor(cnt){
    const res = [];
    let left = cnt;
    for(const cap of SHELL_CAP){
      if(left <= 0) break;
      const take = Math.min(cap, left);
      res.push(take);
      left -= take;
    }
    return res;
  }

  function buildNucleus(){
    // Нуқтаҳои протон/нейтрон дар дохили ядро (ҷойгиршавии пайқарос)
    nucleusPts = [];
    const total = st.p + st.n;
    const pts = [];
    if(total === 0) return;
    pts.push({ x: 0, y: 0 });
    let ring = 1;
    while(pts.length < total){
      const cnt = Math.min(total - pts.length, 6 * ring);
      for(let i = 0; i < cnt; i++){
        const a = (i / cnt) * Math.PI * 2 + ring * 0.5;
        pts.push({ x: ring * 9 * Math.cos(a), y: ring * 9 * Math.sin(a) });
      }
      ring++;
    }
    // Аввал протонҳо, баъд нейтронҳо — омехта карда мешавем
    const kinds = [];
    for(let i = 0; i < st.p; i++) kinds.push("p");
    for(let i = 0; i < st.n; i++) kinds.push("n");
    // омехтаи суботкор
    kinds.sort((a, b) => (a === "p" ? 1 : 0) - (b === "p" ? 1 : 0));
    pts.forEach((pt, i) => nucleusPts.push({ ...pt, k: kinds[i] }));
  }

  function currentInfo(){
    const el = E.byZ[st.p];
    const A = st.p + st.n;
    const charge = st.p - st.e;
    return { el, A, charge };
  }

  function statusText(){
    const { el, A, charge } = currentInfo();
    if(st.p === 0) return { txt: "Атом созед — тугмаҳои «+»-ро пахш кунед!", cls: "" };
    const name = el ? `${el.n} (${el.s})` : `Элементи №${st.p}`;
    const iso = el && Math.round(el.m) !== A
      ? ` — изотоп (A=${A}, одатан ≈${Math.round(el.m)})`
      : ` (A=${A})`;
    if(charge > 0)  return { txt: `${name}${iso} — катйон ${charge}+: электрон кам аст`, cls: "ion-pos" };
    if(charge < 0)  return { txt: `${name}${iso} — анйон ${Math.abs(charge)}−: электрон зиёд аст`, cls: "ion-neg" };
    return { txt: `${name}${iso} — атоми бетараф`, cls: "atom" };
  }

  function updateUI(){
    $("alP").textContent = st.p;
    $("alN").textContent = st.n;
    $("alE").textContent = st.e;
    const { el, A, charge } = currentInfo();
    $("alName").textContent = "Атом: " + (el ? `${el.n} (${el.s})` : st.p ? "№" + st.p : "—");
    $("alInfo").textContent = `Z=${st.p}  A=${A}  e⁻=${st.e}`;
    $("alCharge").textContent = "Барқ: " + (charge > 0 ? "+" + charge : charge);
    const s = statusText();
    const box = $("alStatus");
    box.textContent = s.txt;
    box.className = "al-status " + s.cls;
  }

  function draw(t){
    const cv = $("alCanvas"), ctx = cv.getContext("2d");
    const W = cv.width, H = cv.height, cx = W / 2, cy = H / 2;
    ctx.clearRect(0, 0, W, H);

    // Фон
    const shells = shellsFor(st.e);
    const maxR = Math.min(W, H) / 2 - 24;

    // Ядро
    const nc = Math.max(9, 9 + Math.min(5, Math.floor((st.p + st.n) / 8)) * 2);
    nucleusPts.forEach(pt => {
      const jx = Math.sin(t * 9 + pt.x * 3.7) * 0.8;
      const jy = Math.cos(t * 8 + pt.y * 2.9) * 0.8;
      ctx.fillStyle = pt.k === "p" ? "#ef4444" : "#94a3b8";
      ctx.beginPath(); ctx.arc(cx + pt.x + jx, cy + pt.y + jy, 8, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.25)"; ctx.lineWidth = 1; ctx.stroke();
    });
    if(st.p + st.n > 0){
      ctx.strokeStyle = "rgba(245,158,11,.5)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx, cy, nc + Math.min(20, (st.p + st.n) * 0.9), 0, Math.PI * 2); ctx.stroke();
    }

    // Қабатҳо + электронҳо
    shells.forEach((cnt, i) => {
      const r = shells.length === 1 ? maxR * 0.45 : 30 + (i * (maxR - 30)) / Math.max(1, shells.length - 1);
      ctx.strokeStyle = "rgba(120,160,220,.45)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
      const show = Math.min(cnt, 24);
      for(let k = 0; k < show; k++){
        const a = (k / show) * Math.PI * 2 + t * (1.4 - i * 0.15) * (i % 2 ? 1 : -1);
        ctx.fillStyle = "#38bdf8";
        ctx.beginPath();
        ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#fff"; ctx.font = "700 5px sans-serif";
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
      }
      ctx.fillStyle = "#94a3b8"; ctx.font = "700 10px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(cnt + " e⁻", cx + r * 0.7, cy - r * 0.7 + 8);
    });

    if(st.p === 0 && st.e === 0){
      ctx.fillStyle = "rgba(148,163,184,.8)";
      ctx.font = "800 15px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Атом холӣ аст — протон илова кунед!", cx, cy);
    }
  }

  // ---------- Вазифаҳо ----------
  function newTask(){
    const d = shell.getState().diff || "easy";
    const cfg = DIFF_CFG[d] || DIFF_CFG.easy;
    const z = 1 + Math.floor(Math.random() * Math.min(cfg.maxZ, E.ELEMENTS.length));
    const el = E.byZ[z];
    const nTyp = Math.max(0, Math.round(el.m) - z);
    const kind = Math.random();
    if(kind < 0.5){
      task = { z, n: nTyp, e: z, label: `Атоми бетарафи ${el.n} (${el.s}) созед` };
    } else if(kind < 0.75){
      const chg = 1 + Math.floor(Math.random() * 2);
      task = { z, n: nTyp, e: z - chg, label: `Катйони ${el.s} (${chg}+) созед` };
    } else {
      task = { z, n: nTyp, e: Math.min(z + 1, 118), label: `Анйони ${el.s} (1−) созед` };
    }
    task.done = false;
    $("alTask").innerHTML = `🎯 Вазифаи ${tasksDone + 1}/${tasksTotal}: <strong>${task.label}</strong> — дар сурогъ задача расмро тамом кунед!`;
    $("alFeedback").textContent = "Протон, нейтрон ва электронҳоро ҳамоҳанг кунед.";
  }

  function checkTask(){
    if(!task || task.done) return;
    if(st.p === task.z && st.n === task.n && st.e === task.e){
      task.done = true;
      tasksDone++;
      score += 15;
      window.OXAudio.win();
      $("alFeedback").textContent = `🎉 Дуруст! ${statusText().txt}`;
      $("alTask").innerHTML = `✅ Вазифа иҷро шуд! ${tasksDone >= tasksTotal ? "Ҳамаи вазифаҳо анҷом!" : ""}`;
      if(tasksDone >= tasksTotal) finishAll(true);
      else setTimeout(newTask, 1400);
    } else {
      const parts = [];
      if(st.p !== task.z) parts.push(`протон: ${st.p} ≠ ${task.z}`);
      if(st.n !== task.n) parts.push(`нейтрон: ${st.n} ≠ ${task.n}`);
      if(st.e !== task.e) parts.push(`электрон: ${st.e} ≠ ${task.e}`);
      $("alFeedback").textContent = "Ҳанӯз дуруст нест — " + parts.join(", ");
    }
  }

  function finishAll(won){
    shell.finish({
      topic: "Лабораторияи атом",
      total: tasksTotal,
      correct: tasksDone,
      wrong: tasksTotal - tasksDone,
      score,
      won
    });
  }

  // ---------- Санҷиши дониш ----------
  function makeQuestions(cfg){
    const qs = [];
    const pool = E.ELEMENTS.filter(e => e.z <= cfg.maxZ && e.z >= 1);
    const pick = n => pool[Math.floor(Math.random() * pool.length)];
    for(let i = 0; i < cfg.qs; i++){
      const k = i % 4;
      if(k === 0){
        const e = pick();
        const wrong = [];
        while(wrong.length < 3){
          const w = pick();
          if(w.z !== e.z && !wrong.includes(w.n)) wrong.push(w.n);
        }
        qs.push({ q: `Атоми кадом элемент ${e.z} протон дорад?`, opts: window.OXQuiz.optsWith(e.n, wrong), correct: e.n, expl: `Z = ${e.z} → ${e.n} (${e.s})` });
      } else if(k === 1){
        const e = pick();
        const a = Math.round(e.m);
        qs.push({
          q: `${e.n}: Z=${e.z}, нейтронҳо чанд мебошанд, агар A≈${a} бошад?`,
          opts: window.OXQuiz.optsWith(String(a - e.z), [String(a - e.z + 1), String(Math.max(0, a - e.z - 1)), String(e.z)].filter(x => x !== String(a - e.z)).slice(0, 3)),
          correct: String(a - e.z), expl: `n = A − Z = ${a} − ${e.z} = ${a - e.z}`
        });
      } else if(k === 2){
        qs.push({
          q: "Атом 8 протон ва 10 электрон дорад — ин чист?",
          opts: window.OXQuiz.optsWith("Анйон (2−)", ["Катйон (2+)", "Атоми бетараф", "Изотоп"]),
          correct: "Анйон (2−)", expl: "Электронҳо > протонҳо → барқи манфӣ (анйон)"
        });
      } else {
        qs.push({
          q: "Дар қабати аввали атом ҳадди аксар чанд электрон ҷой мегирад?",
          opts: window.OXQuiz.optsWith("2", ["8", "18", "4"]),
          correct: "2", expl: "Қабати K (n=1) ҳамеша на зиёд аз 2 электрон дорад"
        });
      }
    }
    return qs;
  }

  function startQuiz(){
    const d = shell.getState().diff || "easy";
    const cfg = DIFF_CFG[d] || DIFF_CFG.easy;
    $("alQuizCard").classList.remove("pt-hidden");
    window.OXQuiz.create({
      prog: $("alQuizProg"), q: $("alQuizQ"), opts: $("alQuizOpts"),
      questions: makeQuestions(cfg),
      feedback: (ok, expl) => {
        $("alFeedback").textContent = (ok ? "✅ " : "❌ ") + (expl || "");
      },
      onDone: r => {
        $("alQuizCard").classList.add("pt-hidden");
        score += r.correct * 10;
        shell.finish({
          topic: "Лабораторияи атом — санҷиш",
          total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10,
          won: r.correct >= Math.ceil(r.total / 2)
        });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "atom-lab",
      title: "Лабораторияи атом",
      emoji: "⚛️",
      minGrade: 5, maxGrade: 11,
      onStart: () => {
        st = { p: 0, n: 0, e: 0 };
        tasksDone = 0; score = 0;
        const d = shell.getState().diff || "easy";
        tasksTotal = (DIFF_CFG[d] || DIFF_CFG.easy).tasks;
        buildNucleus(); updateUI(); newTask();
      },
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    document.querySelectorAll(".al-btn").forEach(b => {
      b.onclick = () => {
        const part = b.dataset.part, d = +b.dataset.d;
        if(part === "p") st.p = Math.min(118, Math.max(0, st.p + d));
        if(part === "n") st.n = Math.min(180, Math.max(0, st.n + d));
        if(part === "e") st.e = Math.min(118, Math.max(0, st.e + d));
        window.OXAudio.click();
        buildNucleus(); updateUI(); checkTask();
      };
    });
    $("alTaskBtn").onclick = () => { window.OXAudio.click(); newTask(); };
    $("alQuizBtn").onclick = () => { window.OXAudio.click(); startQuiz(); };

    sim = window.OXSim.create((dt, t) => draw(t));
    sim.start();
    updateUI(); newTask();
  });
})();
