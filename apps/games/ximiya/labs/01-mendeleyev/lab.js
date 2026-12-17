(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const E = window.OXElements;

  const DIFF_CFG = {
    easy: { total: 8,  maxZ: 20,  label: "Осон"   },
    med:  { total: 10, maxZ: 54,  label: "Миёна"  },
    hard: { total: 12, maxZ: 118, label: "Душвор" }
  };

  let shell = null;
  let mode = "learn";           // learn | find | compare
  let filterCat = null;
  let searchQ = "";
  let game = null;              // {round,total,score,correct,wrong,target,used,startT,wrongsOnTarget}
  let comparePick = [];
  let bohrRaf = null;

  // ---------- Ҷадвал ----------
  function cellEl(e){
    const d = document.createElement("div");
    d.className = "pt-cell";
    d.dataset.z = e.z;
    d.style.borderTopColor = E.CATS[e.c].c;
    d.innerHTML = `<span class="z">${e.z}</span><span class="s">${e.s}</span><span class="n">${e.n}</span>`;
    d.title = `${e.n} (${e.s}) — ${e.catName}`;
    d.onclick = () => onCellClick(e, d);
    return d;
  }

  function renderTable(){
    const g = $("ptGrid");
    g.innerHTML = "";
    const lans = E.ELEMENTS.filter(e => e.c === "lan");
    const acts = E.ELEMENTS.filter(e => e.c === "act");

    for(const e of E.ELEMENTS){
      if(e.g === 0) continue;
      const c = cellEl(e);
      c.style.gridRow = e.p;
      c.style.gridColumn = e.g;
      g.appendChild(c);
    }
    // Ҷойнишинҳои f-блок дар ҷадвали асосӣ
    for(const [row, lbl, z] of [[6, "57–71", 57], [7, "89–103", 89]]){
      const ph = document.createElement("div");
      ph.className = "pt-cell pt-spacer";
      ph.style.gridRow = row; ph.style.gridColumn = 3;
      ph.style.borderTopColor = row === 6 ? E.CATS.lan.c : E.CATS.act.c;
      ph.style.cursor = "pointer";
      ph.innerHTML = `<span class="n" style="font-size:9px;font-weight:800;">${lbl}</span>`;
      ph.onclick = () => openModal(E.byZ[z]);
      g.appendChild(ph);
    }
    for(const [row, list] of [[9, lans], [10, acts]]){
      const rowEl = document.createElement("div");
      rowEl.className = "pt-frow";
      rowEl.style.gridRow = row;
      for(const e of list) rowEl.appendChild(cellEl(e));
      g.appendChild(rowEl);
    }
    applyFilter();
  }

  function renderLegend(){
    const box = $("ptLegend");
    box.innerHTML = "";
    const all = document.createElement("button");
    all.className = "pt-chip" + (!filterCat ? " active" : "");
    all.textContent = "Ҳама";
    all.onclick = () => { filterCat = null; renderLegend(); applyFilter(); };
    box.appendChild(all);
    for(const key of Object.keys(E.CATS)){
      const b = document.createElement("button");
      b.className = "pt-chip" + (filterCat === key ? " active" : "");
      b.style.borderColor = E.CATS[key].c;
      b.textContent = E.CATS[key].n;
      b.onclick = () => { filterCat = filterCat === key ? null : key; renderLegend(); applyFilter(); };
      box.appendChild(b);
    }
  }

  function applyFilter(){
    const q = searchQ.trim().toLowerCase();
    const zn = parseInt(q, 10);
    document.querySelectorAll("#ptGrid .pt-cell[data-z]").forEach(c => {
      const e = E.byZ[c.dataset.z];
      let show = true;
      if(filterCat && e.c !== filterCat) show = false;
      let hit = false;
      if(q){
        hit = e.s.toLowerCase() === q || e.n.toLowerCase().includes(q) || (!isNaN(zn) && e.z === zn);
        if(!hit) show = false;
      }
      c.classList.toggle("dim", !show);
      c.classList.toggle("hit", !!(q && hit));
    });
  }

  // ---------- Қабатҳои электронӣ (модели Бор) ----------
  const SUB = {"⁰":"0","¹":"1","²":"2","³":"3","⁴":"4","⁵":"5","⁶":"6","⁷":"7","⁸":"8","⁹":"9"};
  function bohrShells(e){
    const sh = [0,0,0,0,0,0,0];
    const re = /(\d)([spdf])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g;
    let m;
    while((m = re.exec(e.cfg))){
      const n = +m[1];
      const cnt = +m[3].split("").map(ch => SUB[ch]).join("");
      sh[n-1] += cnt;
    }
    return sh.filter(x => x > 0);
  }

  function drawBohr(canvas, e){
    const ctx = canvas.getContext("2d");
    const W = canvas.width, H = canvas.height, cx = W/2, cy = H/2;
    const shells = bohrShells(e);
    const maxR = Math.min(W, H)/2 - 14;
    const t0 = performance.now();
    function frame(now){
      if($("ptModal").classList.contains("hidden")) return;
      const t = (now - t0) / 1000;
      ctx.clearRect(0, 0, W, H);
      // ядро
      ctx.fillStyle = "#f59e0b";
      ctx.beginPath(); ctx.arc(cx, cy, 15, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = "#78350f"; ctx.font = "900 11px sans-serif";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(e.s, cx, cy + 1);
      shells.forEach((cnt, i) => {
        const r = 26 + (i * (maxR - 26)) / Math.max(1, shells.length - 1 || 1);
        ctx.strokeStyle = "rgba(120,160,220,.55)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI*2); ctx.stroke();
        const show = Math.min(cnt, 18);
        for(let k = 0; k < show; k++){
          const a = (k / show) * Math.PI * 2 + t * (1.6 - i * 0.18) * (i % 2 ? 1 : -1) + i;
          ctx.fillStyle = "#38bdf8";
          ctx.beginPath();
          ctx.arc(cx + r * Math.cos(a), cy + r * Math.sin(a), 3.2, 0, Math.PI*2);
          ctx.fill();
        }
        ctx.fillStyle = "var(--gs-muted)"; ctx.fillStyle = "#94a3b8";
        ctx.font = "700 9px sans-serif";
        ctx.fillText(cnt + " e⁻", cx + r * 0.72, cy - r * 0.72);
      });
      bohrRaf = requestAnimationFrame(frame);
    }
    cancelAnimationFrame(bohrRaf);
    bohrRaf = requestAnimationFrame(frame);
  }

  // ---------- Модали элемент ----------
  function openModal(e){
    const m = $("ptModal"), box = $("ptModalBox");
    const grp = e.g === 0 ? (e.c === "lan" ? "Лантаноидҳо" : "Актиноидҳо") : ("Гурӯҳи " + e.g);
    box.innerHTML = `
      <div class="pt-el-head">
        <div class="pt-el-sym" style="background:${E.CATS[e.c].c}">
          <span class="z">${e.z}</span><span class="s">${e.s}</span>
        </div>
        <div>
          <div class="pt-el-name">${e.n}</div>
          <div class="pt-el-cat">${e.catName}</div>
        </div>
      </div>
      <div class="pt-el-grid">
        <div class="pt-el-item">Рақами атомӣ<b>${e.z}</b></div>
        <div class="pt-el-item">Массаи атомӣ<b>${e.m}</b></div>
        <div class="pt-el-item">Гурӯҳ<b>${grp}</b></div>
        <div class="pt-el-item">Давра<b>${e.p}</b></div>
        <div class="pt-el-item">Дараҷаҳои оксидшавӣ<b>${e.ox}</b></div>
        <div class="pt-el-item">Электронҳо<b>${e.z}</b></div>
      </div>
      <div style="font-size:12px;font-weight:800;color:var(--gs-muted);margin-bottom:3px;">КОНФИГУРАТСИЯИ ЭЛЕКТРОНӢ</div>
      <div class="pt-el-cfg">${e.cfg}</div>
      <canvas class="pt-bohr" width="300" height="210" id="ptBohr"></canvas>
      <div style="font-size:11px;color:var(--gs-muted);text-align:center;">Модели саданакардашудаи Бор — мадорҳо танҳо барои омӯзиш</div>
      <div class="pt-el-use">💡 <strong>Истифода:</strong> ${e.use}</div>
      <button class="pt-close" id="ptCloseBtn">Пӯшидан ✕</button>
    `;
    m.classList.remove("hidden");
    $("ptCloseBtn").onclick = closeModal;
    m.onclick = ev => { if(ev.target === m) closeModal(); };
    drawBohr($("ptBohr"), e);
  }

  function closeModal(){
    $("ptModal").classList.add("hidden");
    cancelAnimationFrame(bohrRaf);
  }

  // ---------- Муқоисаи ду элемент ----------
  function openCompare(a, b){
    const m = $("ptModal"), box = $("ptModalBox");
    const col = e => `
      <div class="pt-cmp-col">
        <div class="pt-el-sym" style="background:${E.CATS[e.c].c};width:52px;height:52px;margin-bottom:6px;">
          <span class="z" style="font-size:10px;">${e.z}</span><span class="s" style="font-size:20px;">${e.s}</span>
        </div>
        <h4>${e.n}</h4>
        <div>Масса: <b>${e.m}</b></div>
        <div>${e.g === 0 ? e.catName : "Гурӯҳи " + e.g}, давраи ${e.p}</div>
        <div>Оксидшавӣ: <b>${e.ox}</b></div>
        <div style="margin-top:4px;font-size:11px;color:var(--gs-muted);">${e.use}</div>
      </div>`;
    box.innerHTML = `
      <h3 style="text-align:center;margin-bottom:4px;">⚖️ Муқоисаи элементҳо</h3>
      <div class="pt-cmp">${col(a)}${col(b)}</div>
      <button class="pt-close" id="ptCloseBtn">Пӯшидан ✕</button>
    `;
    m.classList.remove("hidden");
    $("ptCloseBtn").onclick = closeModal;
    m.onclick = ev => { if(ev.target === m) closeModal(); };
  }

  // ---------- Бозии «Элементро ёб» ----------
  function startGame(){
    const d = shell.getState().diff || "easy";
    const cfg = DIFF_CFG[d] || DIFF_CFG.easy;
    const pool = E.ELEMENTS.filter(e => e.z <= cfg.maxZ);
    game = { round: 0, total: cfg.total, score: 0, correct: 0, wrong: 0,
             used: [], target: null, qStart: 0, cfg, wrongsOnTarget: 0 };
    $("ptStartBtn").style.display = "none";
    $("ptStatus").textContent = `🔍 Бозӣ: ${cfg.label}`;
    nextTarget();
  }

  function nextTarget(){
    const rest = game.pool || (game.pool = E.ELEMENTS.filter(e => e.z <= game.cfg.maxZ));
    const left = rest.filter(e => !game.used.includes(e.z));
    game.target = left[Math.floor(Math.random() * left.length)];
    game.used.push(game.target.z);
    game.round++;
    game.wrongsOnTarget = 0;
    game.qStart = performance.now();
    const t = game.target, d = game.cfg;
    let q;
    if(d === DIFF_CFG.easy)      q = `Элементи «${t.n}»-ро ёбед (рамзи ${t.s})`;
    else if(d === DIFF_CFG.med)  q = `Элементи №${t.z}-ро ёбед`;
    else                          q = `Элементи «${t.n}»-ро ёбед`;
    $("ptTarget").textContent = `${game.round}/${game.total}: ${q}`;
    $("ptProg").textContent = `Савол ${game.round} / ${game.total}`;
    updateHUD();
  }

  function updateHUD(){
    $("ptScore").textContent = `Хол: ${game ? game.score : 0}`;
    if(game) $("ptTimer").textContent = `✅ ${game.correct}  ❌ ${game.wrong}`;
  }

  function onCellClick(e, cell){
    window.OXAudio.click();
    if(mode === "learn"){
      openModal(e);
    } else if(mode === "compare"){
      comparePick.push(e);
      cell.classList.add("pick");
      if(comparePick.length === 1){
        $("ptFeedback").textContent = `Аввалӣ: ${e.n} (${e.s}) — ҳоло дуюмро интихоб кунед.`;
      } else {
        openCompare(comparePick[0], comparePick[1]);
        comparePick = [];
        document.querySelectorAll("#ptGrid .pt-cell.pick").forEach(c => c.classList.remove("pick"));
        $("ptFeedback").textContent = "Муқоиса кушода шуд — барои навбатӣ ду элементи дигарро интихоб кунед.";
      }
    } else if(mode === "find" && game && game.target){
      if(e.z === game.target.z){
        const sec = (performance.now() - game.qStart) / 1000;
        const pts = 10 + (sec < 3 ? 8 : sec < 6 ? 5 : 2);
        game.score += pts;
        game.correct++;
        cell.classList.add("correct");
        window.OXAudio.good();
        $("ptFeedback").textContent = `Аъло! ${e.n} (${e.s}) — +${pts} хол`;
        setTimeout(() => {
          cell.classList.remove("correct");
          if(game && game.round >= game.total) endGame();
          else if(game) nextTarget();
        }, 650);
      } else {
        game.wrong++;
        game.wrongsOnTarget++;
        cell.classList.add("wrong");
        window.OXAudio.wrong();
        setTimeout(() => cell.classList.remove("wrong"), 400);
        $("ptFeedback").textContent = game.wrongsOnTarget >= 2
          ? `Ин ${e.n} буд. Дуруст: ${game.target.n} (${game.target.s}) — мебинем куҷоист…`
          : `Не — ин ${e.n} (${e.s}) аст. Боз кӯшиш кунед!`;
        if(game.wrongsOnTarget >= 2){
          const tCell = document.querySelector(`#ptGrid .pt-cell[data-z="${game.target.z}"]`);
          if(tCell){ tCell.classList.add("correct"); setTimeout(() => tCell.classList.remove("correct"), 900); }
          setTimeout(() => {
            if(game && game.round >= game.total) endGame();
            else if(game) nextTarget();
          }, 1000);
        }
        updateHUD();
      }
    }
  }

  function endGame(){
    const g = game;
    game = null;
    $("ptStartBtn").style.display = "";
    $("ptTarget").textContent = "Бозӣ анҷом ёфт!";
    $("ptStatus").textContent = "🧪 Реҷаи омӯзиш";
    const won = g.correct >= Math.ceil(g.total / 2);
    shell.finish({
      topic: `Элементро ёб (${g.cfg.label})`,
      total: g.total,
      correct: g.correct,
      wrong: g.wrong,
      score: g.score,
      won,
      tip: g.wrong > 2 ? "Элементҳоро дар ҷадвал бо рангҳои гурӯҳҳо биомӯзед — ёфтан осонтар мешавад." : ""
    });
    $("ptStatus").textContent = "🔍 Бозӣ анҷом ёфт";
  }

  // ---------- Реҷаҳо ----------
  function setMode(m){
    mode = m;
    game = null; comparePick = [];
    document.querySelectorAll("#ptGrid .pt-cell").forEach(c => c.classList.remove("pick","correct","wrong"));
    document.querySelectorAll(".pt-mode").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    $("ptGame").classList.toggle("pt-hidden", m !== "find");
    $("ptStatus").textContent = m === "find" ? "🔍 Элементро ёб" : m === "compare" ? "⚖️ Муқоиса" : "🧪 Реҷаи омӯзиш";
    $("ptProg").textContent = "Элементҳо: 118";
    $("ptScore").textContent = "Хол: 0";
    $("ptTarget").textContent = "«▶ Бозӣ оғоз»-ро пахш кунед!";
    $("ptTimer").textContent = "⏱ —";
    $("ptStartBtn").style.display = "";
    $("ptFeedback").textContent =
      m === "find" ? "Савол пайдо мешавад — элементи мувофиқро дар ҷадвал пахш кунед!"
    : m === "compare" ? "Ду элементро пай дар пай пахш кунед — муқоиса кушода мешавад."
    : "Элементро пахш кунед — корт бо ҳамаи маълумот кушода мешавад.";
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "mendeleyev",
      title: "Ҷадвали даврӣ",
      emoji: "🧪",
      minGrade: 5, maxGrade: 11,
      onStart: () => { if(mode === "find") startGame(); },
      onPause: () => {}
    });
    renderTable();
    renderLegend();
    setMode("learn");

    $("ptSearch").addEventListener("input", e => { searchQ = e.target.value; applyFilter(); });
    document.querySelectorAll(".pt-mode").forEach(b => {
      b.onclick = () => { window.OXAudio.click(); setMode(b.dataset.mode); };
    });
    $("ptStartBtn").onclick = () => { window.OXAudio.click(); startGame(); };
    document.addEventListener("keydown", ev => { if(ev.key === "Escape") closeModal(); });
  });
})();
