(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // маҳлулҳои рӯзмарра бо pH тахминӣ
  const SOLS = [
    { id: "hcl",    name: "HCl тунд",        icon: "🧪", ph: 1,  note: "Кислотаи хлорӣ — кислотаи хеле қувватманд" },
    { id: "vinegar",name: "Сирко",            icon: "🍶", ph: 3,  note: "Кислотаи сиркоӣ (CH₃COOH)" },
    { id: "lemon",  name: "Афшураи лимӯ",     icon: "🍋", ph: 2,  note: "Кислотаи лимӯӣ" },
    { id: "soda",   name: "Нӯшокии ширин",    icon: "🥤", ph: 4,  note: "Кислотаи фосфорӣ + карбонатӣ" },
    { id: "milk",   name: "Шир",              icon: "🥛", ph: 6,  note: "Каме кислотаӣ" },
    { id: "water",  name: "Оби тоза",         icon: "💧", ph: 7,  note: "Бетараф" },
    { id: "blood",  name: "Хун",              icon: "🩸", ph: 7.4,note: "Каме ишқорӣ" },
    { id: "soap",   name: "Об сӯбунӣ",        icon: "🧼", ph: 9,  note: "Ишқорӣ" },
    { id: "ammonia",name: "Аммиак",           icon: "🫧", ph: 11, note: "NH₃ — ишқори миёна" },
    { id: "naoh",   name: "NaOH тунд",        icon: "⚗️", ph: 14, note: "Ишқори хеле қувватманд" }
  ];

  function envName(ph){
    if(ph < 6.5) return "кислотаӣ";
    if(ph > 7.5) return "ишқорӣ";
    return "бетараф";
  }

  // ранг барои ҳар индикатор
  const IND = {
    litmus: ph => ph <= 5.5 ? "#e33444" : ph >= 8 ? "#3155d6" : "#8a5fc4",
    phenol: ph => ph >= 8.2 ? "#e5449b" : "#f2f2f2",
    univ:   ph => {
      const map = [[1,"#e3232e"],[2,"#ef5a24"],[3,"#f08b23"],[4,"#e3ae26"],[5,"#c4b52a"],
                   [6,"#7aae33"],[7,"#3fa854"],[8,"#2fa08a"],[9,"#2e8fc4"],[10,"#3269d8"],
                   [11,"#3a4ed4"],[12,"#3d2ec2"],[13,"#452a9e"],[14,"#4a2480"]];
      let c = map[0][1];
      for(const [k, v] of map) if(ph >= k) c = v;
      return c;
    }
  };
  const IND_NAME = { litmus: "Лакмус", phenol: "Фенолфталеин", univ: "Универсалӣ" };

  let shell = null;
  let st = { sol: null, ind: null, blend: 0, drops: [], bubbles: [] };

  function draw(ctx, cv, t){
    ctx.clearRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 246, cv.width, 44);
    ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 246, cv.width, 5);
    // стакан
    const x = 150, y = 240, w = 110, h = 120;
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h); ctx.lineTo(x - w / 2, y - 8);
    ctx.quadraticCurveTo(x - w / 2, y, x - w / 2 + 8, y);
    ctx.lineTo(x + w / 2 - 8, y);
    ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 8);
    ctx.lineTo(x + w / 2, y - h); ctx.stroke();

    if(st.sol){
      const lvl = 0.7;
      const wy = y - h * lvl;
      let col = "#cfe8f7";
      if(st.ind && st.blend > 0){
        const target = IND[st.ind](st.sol.ph);
        col = blendHex("#cfe8f7", target, Math.min(1, st.blend));
      }
      ctx.fillStyle = col;
      ctx.fillRect(x - w / 2 + 3, wy, w - 6, y - wy - 3);
      ctx.strokeStyle = "rgba(255,255,255,.5)"; ctx.lineWidth = 1.3;
      ctx.beginPath(); ctx.moveTo(x - w / 2 + 3, wy); ctx.lineTo(x + w / 2 - 3, wy); ctx.stroke();
      // қатраҳои индикатор
      for(const d of st.drops){
        ctx.fillStyle = st.ind === "phenol" ? "#f9b8d9" : st.ind === "univ" ? "#fbbf24" : "#7c3aed";
        ctx.beginPath(); ctx.arc(d.x, d.y, 3.2, 0, Math.PI * 2); ctx.fill();
      }
      // ҳубобча
      for(const b of st.bubbles){
        ctx.strokeStyle = "rgba(255,255,255,.7)"; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
      }
    }
    // тамға
    ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "center";
    if(st.sol) ctx.fillText(st.sol.icon + " " + st.sol.name, x, y + 14);
  }

  function blendHex(a, b, k){
    const p = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
    const [r1, g1, b1] = p(a), [r2, g2, b2] = p(b);
    return `rgb(${Math.round(r1 + (r2 - r1) * k)},${Math.round(g1 + (g2 - g1) * k)},${Math.round(b1 + (b2 - b1) * k)})`;
  }

  function updateHUD(){
    if(!st.sol){ $("phEnv").textContent = "Муҳит: —"; $("phVal").textContent = "pH: —"; $("phMeter").textContent = "—"; return; }
    $("phVal").textContent = `pH: ${st.sol.ph}`;
    $("phEnv").textContent = `Муҳит: ${envName(st.sol.ph)}`;
    $("phMeter").textContent = st.sol.ph;
    // маркери миқёс: pH 0 → боло, 14 → поён
    const marker = $("phMarker");
    if(marker) marker.style.top = (st.sol.ph / 14 * 240) + "px";
    $("phFeedback").textContent = st.sol.note + ". Индикатор илова кунед!";
    if(st.ind) $("phFeedback").textContent = `${IND_NAME[st.ind]}: ${st.sol.note} → муҳити ${envName(st.sol.ph)}`;
  }

  function selectSol(id){
    st.sol = SOLS.find(s => s.id === id);
    st.ind = null; st.blend = 0; st.drops = []; st.bubbles = [];
    for(let i = 0; i < 6; i++)
      st.bubbles.push({ x: 150 + rnd(-40, 40), y: 200 + rnd(-30, 30), r: rnd(1.5, 3.5), vy: rnd(8, 20) });
    document.querySelectorAll(".ph-sol").forEach(b => b.classList.toggle("active", b.dataset.sol === id));
    updateHUD();
  }

  function addIndicator(ind){
    if(!st.sol){ $("phFeedback").textContent = "Аввал маҳлул интихоб кунед!"; return; }
    st.ind = ind; st.blend = 0; st.drops = [];
    for(let i = 0; i < 8; i++)
      st.drops.push({ x: 150 + rnd(-35, 35), y: 90 + rnd(0, 40), vy: 0 });
    window.OXAudio.click();
  }

  const QUIZ = [
    { q: "pH < 7 муҳитро чӣ мегӯянд?", o: ["Кислотаӣ", "Ишқорӣ", "Бетараф"], c: 0 },
    { q: "Лакмус дар ишқор чӣ ранг мегирад?", o: ["Кабуд", "Сурх", "Беранг"], c: 0 },
    { q: "Фенолфталеин дар кислота…", o: ["Беранг мемонад", "Сурх мешавад", "Сабз мешавад"], c: 0 },
    { q: "Кадом маҳлул ишқоритарин аст?", o: ["NaOH", "Шир", "Сирко"], c: 0 },
    { q: "Оби тоза кадом pH дорад?", o: ["7", "0", "14"], c: 0 },
    { q: "Лимӯ — муҳити…", o: ["Кислотаӣ", "Ишқорӣ", "Бетараф"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "ph-lab",
      title: "Кислота, ишқор ва pH",
      emoji: "🎨",
      minGrade: 5, maxGrade: 9,
      onStart: () => {},
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    const box = $("phSols");
    SOLS.forEach(s => {
      const b = document.createElement("button");
      b.className = "ph-sol"; b.dataset.sol = s.id;
      b.textContent = `${s.icon} ${s.name}`;
      b.onclick = () => { window.OXAudio.click(); selectSol(s.id); };
      box.appendChild(b);
    });

    // миқёси pH
    const sc = $("phScale");
    for(let p = 0; p <= 14; p += 2){
      const t = document.createElement("div");
      t.className = "ph-tick"; t.style.top = (p / 14 * 240 - 4) + "px";
      t.textContent = p;
      sc.appendChild(t);
    }
    const mk = document.createElement("div");
    mk.className = "ph-marker"; mk.id = "phMarker"; mk.style.top = "120px";
    sc.appendChild(mk);

    document.querySelectorAll(".ph-ind").forEach(b => b.onclick = () => addIndicator(b.dataset.ind));
    $("phQuizBtn").onclick = () => {
      window.OXAudio.click();
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("phQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("phQuizProg"), q: $("phQuizQ"), opts: $("phQuizOpts"), questions: qs,
        feedback: ok => { $("phFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("phQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Кислота, ишқор ва pH", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("phCanvas"), ctx = cv.getContext("2d");
    const sim = window.OXSim.create(dt => {
      if(st.ind && st.blend < 1) st.blend = Math.min(1, st.blend + dt / 2.5);
      for(const d of st.drops){ d.vy += 340 * dt; d.y += d.vy * dt; }
      st.drops = st.drops.filter(d => d.y < 240 - 120 * 0.7);
      for(const b of st.bubbles){ b.y -= b.vy * dt; if(b.y < 160) b.y = 215 + rnd(0, 20); }
      draw(ctx, cv, performance.now() / 1000);
    });
    sim.start();
  });
})();
