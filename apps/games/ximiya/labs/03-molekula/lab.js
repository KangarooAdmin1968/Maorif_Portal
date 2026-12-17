(function(){
  "use strict";
  const $ = id => document.getElementById(id);

  const ATOMS = {
    H:  { c: "#e5e7eb", t: "#111827", r: 16, name: "Водород" },
    C:  { c: "#4b5563", t: "#ffffff", r: 20, name: "Карбон" },
    N:  { c: "#2563eb", t: "#ffffff", r: 20, name: "Азот" },
    O:  { c: "#ef4444", t: "#ffffff", r: 21, name: "Кислород" },
    Cl: { c: "#22c55e", t: "#ffffff", r: 23, name: "Хлор" },
    S:  { c: "#eab308", t: "#111827", r: 23, name: "Гугурт" }
  };

  // Ҳадафҳо: atoms — рӯйхати рамзҳо; bonds — [A,B,тартиби пайванд]
  const TARGETS = {
    "H₂":   { name: "Гидроген", atoms: ["H","H"], bonds: [["H","H",1]], grade: "easy" },
    "O₂":   { name: "Оксиген", atoms: ["O","O"], bonds: [["O","O",2]], grade: "easy" },
    "HCl":  { name: "Хлориди водород", atoms: ["H","Cl"], bonds: [["H","Cl",1]], grade: "easy" },
    "H₂O":  { name: "Об", atoms: ["H","H","O"], bonds: [["O","H",1],["O","H",1]], grade: "easy" },
    "CO₂":  { name: "Диоксиди карбон", atoms: ["C","O","O"], bonds: [["C","O",2],["C","O",2]], grade: "med" },
    "NH₃":  { name: "Аммиак", atoms: ["N","H","H","H"], bonds: [["N","H",1],["N","H",1],["N","H",1]], grade: "med" },
    "CH₄":  { name: "Метан", atoms: ["C","H","H","H","H"], bonds: [["C","H",1],["C","H",1],["C","H",1],["C","H",1]], grade: "hard" },
    "C₂H₅OH": { name: "Этанол (спирт)", atoms: ["C","C","O","H","H","H","H","H","H"],
      bonds: [["C","C",1],["C","O",1],["O","H",1],["C","H",1],["C","H",1],["C","H",1],["C","H",1],["C","H",1]], grade: "hard" }
  };
  const DIFF_TASKS = {
    easy: ["H₂","O₂","HCl","H₂O"],
    med:  ["H₂O","CO₂","NH₃","CH₄"],
    hard: ["CO₂","NH₃","CH₄","C₂H₅OH"]
  };

  let shell = null, sim = null;
  let atoms = [];   // {x,y,s}
  let bonds = [];   // {a,b,ord}
  let history = [];
  let bondMode = false;
  let bondSel = -1;
  let drag = null;  // {i, dx, dy}
  let tasks = [], taskIdx = 0, score = 0;
  let r3d = null;

  const cv = () => $("mbCanvas");

  // ---------- Формула ----------
  function formulaOf(atomsList){
    const cnt = {};
    atomsList.forEach(s => { cnt[s] = (cnt[s] || 0) + 1; });
    const order = [];
    if(cnt.C) order.push("C");
    if(cnt.H) order.push("H");
    Object.keys(cnt).sort().forEach(k => { if(k !== "C" && k !== "H") order.push(k); });
    const SUB = "₀₁₂₃₄₅₆₇₈₉";
    const sub = n => n > 1 ? String(n).split("").map(d => SUB[+d]).join("") : "";
    return order.map(k => k + sub(cnt[k])).join("");
  }

  // ---------- Санҷиш ----------
  function checkAgainst(t){
    const needAtoms = {};
    t.atoms.forEach(s => needAtoms[s] = (needAtoms[s] || 0) + 1);
    const gotAtoms = {};
    atoms.forEach(a => gotAtoms[a.s] = (gotAtoms[a.s] || 0) + 1);
    const aKeys = new Set([...Object.keys(needAtoms), ...Object.keys(gotAtoms)]);
    for(const k of aKeys){
      if((needAtoms[k] || 0) !== (gotAtoms[k] || 0)) return { ok: false, why: `Атоми ${k}: лозим ${needAtoms[k] || 0}, доред ${gotAtoms[k] || 0}` };
    }
    const key = (a, b, o) => [a, b].sort().join("") + ":" + o;
    const needB = {};
    t.bonds.forEach(([a, b, o]) => needB[key(a, b, o)] = (needB[key(a, b, o)] || 0) + 1);
    const gotB = {};
    bonds.forEach(b => gotB[key(atoms[b.a].s, atoms[b.b].s, b.ord)] = (gotB[key(atoms[b.a].s, atoms[b.b].s, b.ord)] || 0) + 1);
    const bKeys = new Set([...Object.keys(needB), ...Object.keys(gotB)]);
    for(const k of bKeys){
      if((needB[k] || 0) !== (gotB[k] || 0)) return { ok: false, why: "Пайвандҳо мувофиқат намекунанд — тартиб ва шумораро тафтиш кунед" };
    }
    return { ok: true };
  }

  // ---------- Расм ----------
  function drawAtom(ctx, x, y, s, r, sel){
    const a = ATOMS[s];
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, "#ffffff");
    g.addColorStop(0.35, a.c);
    g.addColorStop(1, shade(a.c, -40));
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = sel ? "#f59e0b" : "rgba(0,0,0,.3)";
    ctx.lineWidth = sel ? 3.5 : 1.5; ctx.stroke();
    ctx.fillStyle = a.t;
    ctx.font = `900 ${Math.round(r * 0.9)}px sans-serif`;
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText(s, x, y + 1);
  }

  function shade(hex, amt){
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, Math.max(0, (n >> 16) + amt));
    const g = Math.min(255, Math.max(0, ((n >> 8) & 255) + amt));
    const b = Math.min(255, Math.max(0, (n & 255) + amt));
    return `rgb(${r},${g},${b})`;
  }

  function draw(){
    const c = cv(), ctx = c.getContext("2d");
    const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    // решетка
    ctx.strokeStyle = "rgba(120,160,200,.15)"; ctx.lineWidth = 1;
    for(let x = 0; x < W; x += 40){ ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for(let y = 0; y < H; y += 40){ ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }

    // пайвандҳо
    for(const b of bonds){
      const A = atoms[b.a], B = atoms[b.b];
      const dx = B.x - A.x, dy = B.y - A.y, L = Math.hypot(dx, dy) || 1;
      const nx = -dy / L * 5, ny = dx / L * 5;
      ctx.strokeStyle = "#64748b"; ctx.lineCap = "round";
      for(let o = 0; o < b.ord; o++){
        const off = (o - (b.ord - 1) / 2) * 2;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(A.x + nx * off, A.y + ny * off);
        ctx.lineTo(B.x + nx * off, B.y + ny * off);
        ctx.stroke();
      }
      if(b.ord > 1){
        ctx.fillStyle = "#64748b"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(b.ord === 2 ? "дукарата" : "секарата", (A.x + B.x) / 2, (A.y + B.y) / 2 - 12);
      }
    }
    atoms.forEach((a, i) => drawAtom(ctx, a.x, a.y, a.s, ATOMS[a.s].r, i === bondSel));

    if(!atoms.length){
      ctx.fillStyle = "rgba(148,163,184,.85)"; ctx.font = "800 15px sans-serif"; ctx.textAlign = "center";
      ctx.fillText("Атомҳоро аз панели поён илова кунед", W / 2, H / 2 - 10);
      ctx.fillText("ва бо «🔗 Пайванд» молекула созед", W / 2, H / 2 + 14);
    }
  }

  function updateFormula(){
    $("mbFormula").textContent = "Формула: " + (atoms.length ? formulaOf(atoms.map(a => a.s)) : "—");
  }

  // ---------- Ҳодисаҳо ----------
  function atomAt(x, y){
    for(let i = atoms.length - 1; i >= 0; i--){
      const a = atoms[i];
      if(Math.hypot(a.x - x, a.y - y) <= ATOMS[a.s].r + 4) return i;
    }
    return -1;
  }

  function bondAt(x, y){
    for(let i = bonds.length - 1; i >= 0; i--){
      const b = bonds[i], A = atoms[b.a], B = atoms[b.b];
      const dx = B.x - A.x, dy = B.y - A.y, L2 = dx * dx + dy * dy;
      if(L2 < 1) continue;
      const t = Math.max(0, Math.min(1, ((x - A.x) * dx + (y - A.y) * dy) / L2));
      if(Math.hypot(x - (A.x + dx * t), y - (A.y + dy * t)) < 9) return i;
    }
    return -1;
  }

  function onPointer(e, phase){
    const r = cv().getBoundingClientRect();
    const x = (e.clientX - r.left) * (cv().width / r.width);
    const y = (e.clientY - r.top) * (cv().height / r.height);
    if(phase === "down"){
      const i = atomAt(x, y);
      if(bondMode){
        if(i >= 0){
          if(bondSel === -1){ bondSel = i; }
          else if(bondSel !== i){
            const ex = bonds.find(b => (b.a === bondSel && b.b === i) || (b.a === i && b.b === bondSel));
            if(ex){ ex.ord = ex.ord >= 3 ? 0 : ex.ord + 1; if(ex.ord === 0) bonds.splice(bonds.indexOf(ex), 1); }
            else { bonds.push({ a: bondSel, b: i, ord: 1 }); history.push({ t: "bond" }); }
            bondSel = -1;
            window.OXAudio.click(); updateFormula();
          }
        } else {
          const bi = bondAt(x, y);
          if(bi >= 0){ bonds.splice(bi, 1); window.OXAudio.click(); updateFormula(); }
          bondSel = -1;
        }
      } else if(i >= 0){
        drag = { i, dx: x - atoms[i].x, dy: y - atoms[i].y };
      }
    } else if(phase === "move" && drag){
      atoms[drag.i].x = Math.max(24, Math.min(cv().width - 24, x - drag.dx));
      atoms[drag.i].y = Math.max(24, Math.min(cv().height - 24, y - drag.dy));
    } else if(phase === "up"){
      drag = null;
    }
  }

  // ---------- Вазифаҳо ----------
  function currentTask(){ return tasks[taskIdx]; }

  function showTask(){
    const t = TARGETS[currentTask()];
    $("mbTask").textContent = `Вазифа ${taskIdx + 1}/${tasks.length}`;
    $("mbTaskBox").innerHTML = `🎯 Молекулаи <strong>${t.name} (${currentTask()})</strong>-ро созед — ${t.atoms.length} атом, ${t.bonds.length} пайванд`;
  }

  function onCheck(){
    const t = TARGETS[currentTask()];
    const res = checkAgainst(t);
    if(res.ok){
      taskIdx++;
      score += 15;
      window.OXAudio.win();
      $("mbScore").textContent = "Хол: " + score;
      if(taskIdx >= tasks.length){
        $("mbTaskBox").innerHTML = "🏆 Ҳамаи молекулаҳо сохта шуданд!";
        shell.finish({ topic: "Конструктори молекулаҳо", total: tasks.length, correct: tasks.length, wrong: 0, score, won: true });
      } else {
        $("mbFeedback").textContent = `🎉 Дуруст — ин ${t.name} (${currentTask() === null ? "" : ""}) буд! Вазифаи навбатӣ…`;
        $("mbFeedback").textContent = `🎉 Дуруст — ин ${t.name} буд!`;
        atoms = []; bonds = []; history = []; bondSel = -1;
        updateFormula(); showTask();
      }
    } else {
      window.OXAudio.wrong();
      $("mbFeedback").textContent = "❌ " + res.why;
    }
  }

  // ---------- Модели 3D (проексияи оддӣ) ----------
  function auto3D(){
    // Атомҳои сохташударо дар фазои 3D ҷойгир мекунем (марказ = серпайвандтарин)
    if(!atoms.length) return null;
    const deg = atoms.map((a, i) => bonds.filter(b => b.a === i || b.b === i).length);
    const cI = deg.indexOf(Math.max(...deg));
    const pts = atoms.map(() => null);
    pts[cI] = { x: 0, y: 0, z: 0 };
    const adj = i => bonds.filter(b => b.a === i || b.b === i).map(b => b.a === i ? b.b : b.a);
    const place = (i, origin, k, total, seed) => {
      const ang = (k / Math.max(1, total)) * Math.PI * 2 + seed;
      pts[i] = { x: origin.x + 1.1 * Math.cos(ang), y: origin.y + 1.1 * Math.sin(ang), z: origin.z + (k % 2 ? 0.5 : -0.4) };
    };
    const nbrs = adj(cI);
    nbrs.forEach((j, k) => place(j, pts[cI], k, nbrs.length, 0.4));
    const queue = [...nbrs];
    const seen = new Set([cI, ...nbrs]);
    while(queue.length){
      const i = queue.shift();
      const next = adj(i).filter(j => !seen.has(j));
      next.forEach((j, k) => { seen.add(j); place(j, pts[i], k, next.length, i); queue.push(j); });
    }
    return atoms.map((a, i) => ({ ...pts[i], s: a.s }));
  }

  function draw3D(now){
    const c = $("mb3DCanvas"), ctx = c.getContext("2d");
    const W = c.width, H = c.height, cx = W / 2, cy = H / 2;
    const pts = r3d.pts, S = 58;
    const ay = now / 1600, ax = 0.35;
    const rot = p => {
      const x1 = p.x * Math.cos(ay) + p.z * Math.sin(ay);
      const z1 = -p.x * Math.sin(ay) + p.z * Math.cos(ay);
      const y1 = p.y * Math.cos(ax) - z1 * Math.sin(ax);
      const z2 = p.y * Math.sin(ax) + z1 * Math.cos(ax);
      return { x: cx + x1 * S, y: cy + y1 * S, z: z2 };
    };
    const P = pts.map(rot);
    ctx.clearRect(0, 0, W, H);
    // пайвандҳо (қабл аз сфераҳо)
    bonds.forEach(b => {
      const A = P[b.a], B = P[b.b];
      ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 6; ctx.lineCap = "round";
      for(let o = 0; o < Math.min(3, b.ord); o++){
        const off = (o - (Math.min(3, b.ord) - 1) / 2) * 7;
        ctx.beginPath(); ctx.moveTo(A.x + off, A.y); ctx.lineTo(B.x + off, B.y); ctx.stroke();
      }
    });
    // сфераҳо аз дур ба наздик
    const order = P.map((p, i) => i).sort((a, b) => P[a].z - P[b].z);
    for(const i of order){
      const p = P[i], s = atoms[i].s;
      const r = ATOMS[s].r * 1.5 * (1 + p.z * 0.12);
      const g = ctx.createRadialGradient(p.x - r * 0.35, p.y - r * 0.4, r * 0.1, p.x, p.y, r);
      g.addColorStop(0, "#ffffff"); g.addColorStop(0.4, ATOMS[s].c); g.addColorStop(1, shade(ATOMS[s].c, -60));
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.3)"; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = ATOMS[s].t; ctx.font = `900 ${Math.round(r * 0.85)}px sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(s, p.x, p.y + 1);
    }
    r3d.raf = requestAnimationFrame(draw3D);
  }

  function open3D(){
    if(!atoms.length){ $("mbFeedback").textContent = "Аввал молекула созед!"; return; }
    $("mb3DTitle").textContent = "🧊 " + formulaOf(atoms.map(a => a.s)) + " — модели 3D";
    $("mb3DModal").classList.remove("hidden");
    r3d = { pts: auto3D(), raf: null };
    r3d.raf = requestAnimationFrame(draw3D);
  }

  // ---------- Оғоз ----------
  function startRound(){
    const d = shell.getState().diff || "easy";
    tasks = DIFF_TASKS[d] || DIFF_TASKS.easy;
    taskIdx = 0; score = 0;
    atoms = []; bonds = []; history = []; bondSel = -1;
    $("mbScore").textContent = "Хол: 0";
    updateFormula(); showTask();
    $("mbFeedback").textContent = "Атомҳоро илова кунед ва пайвандҳо созед!";
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "molekula",
      title: "Конструктори молекулаҳо",
      emoji: "🔗",
      minGrade: 5, maxGrade: 11,
      onStart: startRound,
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    // панели атомҳо
    const pal = $("mbPalette");
    Object.keys(ATOMS).forEach(s => {
      const b = document.createElement("button");
      b.className = "mb-atom-btn";
      b.style.background = `linear-gradient(180deg,${ATOMS[s].c},${shade(ATOMS[s].c, -45)})`;
      b.style.borderColor = shade(ATOMS[s].c, -60);
      b.textContent = s;
      b.title = ATOMS[s].name;
      b.onclick = () => {
        window.OXAudio.click();
        atoms.push({ x: 60 + Math.random() * (cv().width - 120), y: 60 + Math.random() * (cv().height - 120), s });
        history.push({ t: "atom" });
        updateFormula();
      };
      pal.appendChild(b);
    });

    $("mbBondBtn").onclick = () => {
      bondMode = !bondMode; bondSel = -1;
      $("mbBondBtn").textContent = bondMode ? "🔗 Пайванд: фаъол" : "🔗 Пайванд: хомӯш";
      $("mbBondBtn").classList.toggle("on", bondMode);
      window.OXAudio.click();
    };
    $("mbUndoBtn").onclick = () => {
      const h = history.pop();
      if(!h) return;
      if(h.t === "atom"){ const i = atoms.length - 1; bonds = bonds.filter(b => b.a !== i && b.b !== i); atoms.pop(); }
      else bonds.pop();
      bonds = bonds.map(b => ({ a: b.a, b: b.b, ord: b.ord }));
      window.OXAudio.click(); updateFormula();
    };
    $("mbCheckBtn").onclick = () => { window.OXAudio.click(); onCheck(); };
    $("mb3DBtn").onclick = () => { window.OXAudio.click(); open3D(); };
    $("mb3DClose").onclick = () => { $("mb3DModal").classList.add("hidden"); if(r3d) cancelAnimationFrame(r3d.raf); };

    const c = cv();
    c.addEventListener("pointerdown", e => { c.setPointerCapture(e.pointerId); onPointer(e, "down"); });
    c.addEventListener("pointermove", e => onPointer(e, "move"));
    c.addEventListener("pointerup", e => onPointer(e, "up"));

    sim = window.OXSim.create(() => draw());
    sim.start();
    startRound();
  });
})();
