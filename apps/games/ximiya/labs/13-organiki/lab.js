(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  const ATOM = {
    C: { c: "#5b6472", r: 10 }, H: { c: "#e8edf3", r: 6 },
    O: { c: "#ef4444", r: 9 }, N: { c: "#3b82f6", r: 9 }
  };

  // сохтор: atoms {el,x,y,z}, bonds [[i,j,k]] k=1,2,3
  function atom(el, x, y, z){ return { el, x, y, z }; }

  function methane(){
    const a = [atom("C", 0, 0, 0)];
    const b = [];
    [[1,1,1],[-1,-1,1],[-1,1,-1],[1,-1,-1]].forEach(v => {
      const n = Math.hypot(...v);
      b.push([a.length, 0]); a.push(atom("H", v[0]/n*16, v[1]/n*16, v[2]/n*16));
    });
    return { atoms: a, bonds: b.map(x => [x[0], x[1], 1]) };
  }

  // занҷири алкан бо n карбон (зигзаг)
  function alkane(n, branched){
    const a = [], b = [];
    const pos = [];
    for(let i = 0; i < n; i++){
      const x = (i - (n - 1) / 2) * 22;
      const y = (i % 2 ? 7 : -7);
      pos.push([x, y, 0]); a.push(atom("C", x, y, 0));
      if(i) b.push([i - 1, i, 1]);
    }
    // барои изобутан: карбони охирин ба ҷои идома — шоха аз C1
    const hf = [[-9,-16,4],[9,-16,-4],[0,8,12]];
    pos.forEach((p, i) => {
      let deg = (i === 0 || i === n - 1) ? 1 : 2;
      if(branched && i === 1) deg = 3;
      for(let h = 0; h < 4 - deg; h++){
        const o = hf[(i + h) % 3];
        const s = (h % 2 ? 1 : -1);
        a.push(atom("H", p[0] + o[0] * s, p[1] + o[1], p[2] + o[2] * s));
        b.push([i, a.length - 1, 1]);
      }
    });
    return { atoms: a, bonds: b };
  }

  function alkene(){
    const a = [atom("C", -12, 0, 0), atom("C", 12, 0, 0)];
    const b = [[0, 1, 2]];
    [[-1,-1,0.4],[-1,1,-0.4]].forEach((v, i) => { a.push(atom("H", -12 + v[0]*14, v[1]*14, v[2]*10)); b.push([0, a.length-1, 1]); });
    [[1,-1,-0.4],[1,1,0.4]].forEach(v => { a.push(atom("H", 12 + v[0]*14, v[1]*14, v[2]*10)); b.push([1, a.length-1, 1]); });
    return { atoms: a, bonds: b };
  }

  function alkyne(){
    const a = [atom("C", -11, 0, 0), atom("C", 11, 0, 0), atom("H", -25, 0, 0), atom("H", 25, 0, 0)];
    return { atoms: a, bonds: [[0,1,3],[0,2,1],[1,3,1]] };
  }

  function alcohol(n){
    const base = alkane(n + 1);
    // карбони охир → OH
    const c = base.atoms[n];
    base.atoms.push(atom("O", c.x + 13, c.y - 10, c.z + 4));
    base.bonds.push([n, base.atoms.length - 1, 1]);
    base.atoms.push(atom("H", c.x + 24, c.y - 14, c.z + 6));
    base.bonds.push([base.atoms.length - 2, base.atoms.length - 1, 1]);
    return base;
  }

  function acid(){
    const a = [atom("C", -14, 0, 0), atom("C", 8, 0, 0), atom("O", 20, -11, 2), atom("O", 20, 11, -2), atom("H", 30, 15, -4)];
    const b = [[0,1,1],[1,2,2],[1,3,1],[3,4,1]];
    [[-1,-1,0.3],[-1,1,-0.3],[0.4,-1,-0.5]].forEach(v => { a.push(atom("H", -14 + v[0]*13, v[1]*13, v[2]*12)); b.push([0, a.length-1, 1]); });
    return { atoms: a, bonds: b };
  }

  function benzene(){
    const a = [], b = [];
    for(let i = 0; i < 6; i++){
      const ang = i * Math.PI / 3 - Math.PI / 2;
      a.push(atom("C", Math.cos(ang) * 20, Math.sin(ang) * 20, 0));
      b.push([i, (i + 1) % 6, i % 2 ? 1 : 2]);
    }
    for(let i = 0; i < 6; i++){
      const ang = i * Math.PI / 3 - Math.PI / 2;
      a.push(atom("H", Math.cos(ang) * 32, Math.sin(ang) * 32, 0));
      b.push([i, a.length - 1, 1]);
    }
    return { atoms: a, bonds: b };
  }

  const MOLS = [
    { id: "ch4",  n: "Метан",        f: "CH₄",     cls: "Алкан",   m: methane,    info: "Гази табиӣ — сӯзишворӣ" },
    { id: "c2h6", n: "Этан",         f: "C₂H₆",    cls: "Алкан",   m: () => alkane(2), info: "Дуюм аъзои силсилаи алканҳо" },
    { id: "c3h8", n: "Пропан",       f: "C₃H₈",    cls: "Алкан",   m: () => alkane(3), info: "Гази баллонҳо" },
    { id: "c4h10",n: "Бутан",        f: "C₄H₁₀",   cls: "Алкан",   m: () => alkane(4), info: "Сӯзишвории зажигалкаҳо" },
    { id: "iso",  n: "Изобутан",     f: "C₄H₁₀",   cls: "Изомер",  m: () => alkane(4, true), info: "Ҳамон формула — сохти дигар!" },
    { id: "ene",  n: "Этилен",       f: "C₂H₄",    cls: "Алкен",   m: alkene,     info: "Пайванди дукарата C=C" },
    { id: "yne",  n: "Ацетилен",     f: "C₂H₂",    cls: "Алкин",   m: alkyne,     info: "Пайванди секарата C≡C — кафшеркунӣ" },
    { id: "meoh", n: "Метанол",      f: "CH₃OH",   cls: "Спирт",   m: () => alcohol(1), info: "Спирти техникӣ — заҳрнок!" },
    { id: "etoh", n: "Этанол",       f: "C₂H₅OH",  cls: "Спирт",   m: () => alcohol(2), info: "Спирти доруӣ ва саноатӣ" },
    { id: "acoh", n: "Кис. сиркоӣ",  f: "CH₃COOH", cls: "Кислота", m: acid,       info: "Сирко — кислотаи органикӣ" },
    { id: "bzn",  n: "Бензол",       f: "C₆H₆",    cls: "Арен",    m: benzene,    info: "Ҳалқаи ароматӣ" }
  ];

  let cur = MOLS[0].m(), curMol = MOLS[0];
  let builderN = 3, builderCls = "alk";
  let shell = null;

  const ROOTS = ["", "Мет", "Эт", "Проп", "Бут", "Пент", "Гекс", "Гепт", "Окт"];

  function builderInfo(){
    const n = builderN, cls = builderCls;
    if(cls === "alk")
      return { name: ROOTS[n] + "ан", formula: `C${sub(n)}H${sub(2 * n + 2)}`,
               struct: n === 1 ? "CH₄" : "CH₃–" + (n > 2 ? `(CH₂)${sub(n - 2)}–` : "") + "CH₃" };
    if(cls === "ene")
      return n < 2 ? { err: "Алкен ҳадди ақал 2 карбон мехоҳад!" }
        : { name: ROOTS[n] + "илен", formula: `C${sub(n)}H${sub(2 * n)}`,
            struct: "CH₂=CH–" + (n > 2 ? `(CH₂)${sub(n - 3)}–CH₃` : "") };
    if(cls === "ol")
      return { name: ROOTS[n] + "анол", formula: `C${sub(n)}H${sub(2 * n + 2)}O`,
               struct: n === 1 ? "CH₃–OH" : "CH₃–" + (n > 2 ? `(CH₂)${sub(n - 2)}–` : "") + "CH₂–OH" };
    // кислота
    const acNames = ["", "мурғобӣ", "сиркоӣ", "пропионӣ", "мағзӣ", "валерианӣ", "капронӣ", "энантӣ", "каприлӣ"];
    return { name: `Кислотаи ${acNames[n] || "карбонӣ"}`, formula: `C${sub(n)}H${sub(2 * n)}O₂`,
             struct: n === 1 ? "H–COOH" : "CH₃–" + (n > 2 ? `(CH₂)${sub(n - 2)}–` : "") + "COOH" };
  }
  function sub(n){ return String(n).replace(/\d/g, d => "₀₁₂₃₄₅₆₇₈₉"[d]); }

  function showBuilder(){
    const r = builderInfo();
    if(r.err){
      $("orStruct").innerHTML = `<span style="color:#dc2626;">${r.err}</span>`;
      return;
    }
    $("orStruct").innerHTML = `${r.struct}<span class="nm">${r.name} — ${r.formula}</span>`;
    $("orName").textContent = `Молекула: ${r.name}`;
    $("orFormula").textContent = `Формула: ${r.formula}`;
  }

  function selectMol(id){
    curMol = MOLS.find(m => m.id === id);
    cur = curMol.m();
    document.querySelectorAll(".or-card").forEach(b => b.classList.toggle("active", b.dataset.m === id));
    $("orName").textContent = `Молекула: ${curMol.n}`;
    $("orFormula").textContent = `Формула: ${curMol.f}`;
    $("orInfo").innerHTML = `<b>${curMol.cls}</b> — ${curMol.info}`;
  }

  function draw3D(ctx, cv, t){
    ctx.clearRect(0, 0, cv.width, cv.height);
    const rot = t * 0.7;
    const cos = Math.cos(rot), sin = Math.sin(rot);
    const cx = cv.width / 2, cy = cv.height / 2;
    const proj = cur.atoms.map(a => {
      const x = a.x * cos + a.z * sin;
      const z = -a.x * sin + a.z * cos;
      return { x: cx + x * 2.1, y: cy + a.y * 2.1, z, a };
    });
    // пайвандҳо
    for(const [i, j, k] of cur.bonds){
      const p = proj[i], q = proj[j];
      const w = k === 1 ? 3.5 : k === 2 ? 6.5 : 9;
      ctx.strokeStyle = "rgba(200,215,235,.75)"; ctx.lineWidth = w; ctx.lineCap = "round";
      ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      if(k > 1){
        ctx.strokeStyle = "#0f2233"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(q.x, q.y); ctx.stroke();
      }
    }
    // атомҳо — аз дур ба наздик
    proj.slice().sort((a, b) => a.z - b.z).forEach(p => {
      const at = ATOM[p.a.el];
      const r = at.r * (1 + p.z / 120) * 1.5;
      ctx.fillStyle = at.c;
      ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(0,0,0,.35)"; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = "rgba(255,255,255,.35)";
      ctx.beginPath(); ctx.arc(p.x - r * 0.3, p.y - r * 0.3, r * 0.35, 0, Math.PI * 2); ctx.fill();
      if(at.r > 7){
        ctx.fillStyle = "#fff"; ctx.font = "900 10px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(p.a.el, p.x, p.y + 3.5);
      }
    });
  }

  const QUIZ = [
    { q: "Формулаи умумии алканҳо?", o: ["CₙH₂ₙ₊₂", "CₙH₂ₙ", "CₙHₙ"], c: 0 },
    { q: "Метан кадом формула дорад?", o: ["CH₄", "C₂H₄", "CO₂"], c: 0 },
    { q: "Изомерҳо чӣ ҳастанд?", o: ["Ҳамформула, сохти гуногун", "Ҳамон молекула", "Газҳои ҳамшафат"], c: 0 },
    { q: "C₂H₅OH ин кадом синф аст?", o: ["Спирт", "Алкан", "Кислота"], c: 0 },
    { q: "Пайванди се дар ацетилен?", o: ["C≡C", "C=C", "C–C"], c: 0 },
    { q: "Кислотаи сиркоӣ — формула?", o: ["CH₃COOH", "HCl", "H₂SO₄"], c: 0 }
  ];

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "organiki",
      title: "Химияи органикӣ",
      emoji: "🧬",
      minGrade: 9, maxGrade: 11,
      onStart: () => {},
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    const g = $("orGallery");
    MOLS.forEach(m => {
      const b = document.createElement("button");
      b.className = "or-card"; b.dataset.m = m.id;
      b.innerHTML = `${m.n}<span class="f">${m.f} · ${m.cls}</span>`;
      b.onclick = () => { window.OXAudio.click(); selectMol(m.id); };
      g.appendChild(b);
    });
    selectMol("ch4");

    $("orAddC").onclick = () => { builderN = Math.min(8, builderN + 1); showBuilder(); window.OXAudio.click(); };
    $("orDelC").onclick = () => { builderN = Math.max(1, builderN - 1); showBuilder(); window.OXAudio.click(); };
    $("orClass").onchange = e => { builderCls = e.target.value; showBuilder(); };
    showBuilder();

    $("orQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("orQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("orQuizProg"), q: $("orQuizQ"), opts: $("orQuizOpts"), questions: qs,
        feedback: ok => { $("orFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("orQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Химияи органикӣ", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };

    const cv = $("orCanvas"), ctx = cv.getContext("2d");
    const sim = window.OXSim.create(dt => draw3D(ctx, cv, performance.now() / 1000));
    sim.start();
  });
})();
