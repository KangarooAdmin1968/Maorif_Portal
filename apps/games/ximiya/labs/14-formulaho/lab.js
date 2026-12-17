(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const E = () => window.OXElements;

  // ============ ПАРСЕРИ ФОРМУЛА ============
  function parseFormula(str){
    const s = str.replace(/\s/g, "");
    let i = 0;
    function grp(){
      const acc = {};
      while(i < s.length && s[i] !== ")"){
        if(s[i] === "("){
          i++;
          const inner = grp();
          i++;
          const k = num();
          for(const el in inner) acc[el] = (acc[el] || 0) + inner[el] * k;
        } else if(/[A-ZА-Я]/.test(s[i])){
          let sym = s[i++];
          while(i < s.length && /[a-zа-я]/.test(s[i])) sym += s[i++];
          const k = num();
          acc[sym] = (acc[sym] || 0) + k;
        } else i++;
      }
      return acc;
    }
    function num(){
      let n = "";
      while(i < s.length && /[0-9]/.test(s[i])) n += s[i++];
      return n ? +n : 1;
    }
    const r = grp();
    return i >= s.length ? r : null;
  }

  function molarMass(str){
    const counts = parseFormula(str);
    if(!counts) return { err: "Формуларо дуруст нависед (масалан H2SO4)" };
    let M = 0, parts = [];
    for(const sym in counts){
      const e = E().bySym[sym];
      if(!e) return { err: `Элементи «${sym}» дар ҷадвал нест` };
      M += e.m * counts[sym];
      parts.push(`${sym}×${counts[sym]}·${e.m}`);
    }
    return { M, parts, counts };
  }

  function calcMolar(){
    const v = $("fmFormula").value.trim();
    if(!v){ $("fmOut").innerHTML = "Формула нависед!"; return; }
    const r = molarMass(v);
    if(r.err){ $("fmOut").innerHTML = `<span style="color:#dc2626;">⚠ ${r.err}</span>`; return; }
    $("fmOut").innerHTML =
      `M(${v}) = ${r.parts.join(" + ")}<br>` +
      `<span class="big">M = ${r.M.toFixed(1)} г/мол</span>`;
    window.OXAudio.click();
  }

  // ============ СОЛВЕР ============
  const KINDS = {
    mole: {
      vars: [["n", "мол"], ["m", "г"], ["M", "г/мол"]],
      solve(v){
        if(v.n == null && v.m != null && v.M != null) return [`n = m/M = ${v.m}/${v.M}`, v.m / v.M, "n", "мол"];
        if(v.m == null && v.n != null && v.M != null) return [`m = n·M = ${v.n}·${v.M}`, v.n * v.M, "m", "г"];
        if(v.M == null && v.n != null && v.m != null) return [`M = m/n = ${v.m}/${v.n}`, v.m / v.n, "M", "г/мол"];
      }
    },
    conc: {
      vars: [["C", "мол/л"], ["n", "мол"], ["V", "л"]],
      solve(v){
        if(v.C == null && v.n != null && v.V != null) return [`C = n/V = ${v.n}/${v.V}`, v.n / v.V, "C", "мол/л"];
        if(v.n == null && v.C != null && v.V != null) return [`n = C·V = ${v.C}·${v.V}`, v.C * v.V, "n", "мол"];
        if(v.V == null && v.C != null && v.n != null) return [`V = n/C = ${v.n}/${v.C}`, v.n / v.C, "V", "л"];
      }
    },
    omega: {
      vars: [["ω", "%"], ["m₁", "г (модда)"], ["m", "г (маҳлул)"]],
      solve(v){
        if(v["ω"] == null && v["m₁"] != null && v["m"] != null) return [`ω = m₁/m·100% = ${v["m₁"]}/${v["m"]}·100%`, v["m₁"] / v["m"] * 100, "ω", "%"];
        if(v["m₁"] == null && v["ω"] != null && v["m"] != null) return [`m₁ = ω·m/100 = ${v["ω"]}·${v["m"]}/100`, v["ω"] * v["m"] / 100, "m₁", "г"];
        if(v["m"] == null && v["ω"] != null && v["m₁"] != null) return [`m = m₁/ω·100 = ${v["m₁"]}/${v["ω"]}·100`, v["m₁"] / v["ω"] * 100, "m", "г"];
      }
    },
    gasvol: {
      vars: [["V", "л"], ["n", "мол"]],
      solve(v){
        if(v.V == null && v.n != null) return [`V = n·22,4 = ${v.n}·22,4`, v.n * 22.4, "V", "л"];
        if(v.n == null && v.V != null) return [`n = V/22,4 = ${v.V}/22,4`, v.V / 22.4, "n", "мол"];
      }
    },
    ideal: {
      vars: [["P", "кПа"], ["V", "л"], ["n", "мол"], ["T", "К"]],
      solve(v){
        const R = 8.314;
        const k = Object.values(v).filter(x => x == null).length;
        if(k !== 1) return null;
        if(v.P == null) return [`P = nRT/V = ${v.n}·8,314·${v.T}/${v.V}`, v.n * R * v.T / v.V, "P", "кПа"];
        if(v.V == null) return [`V = nRT/P = ${v.n}·8,314·${v.T}/${v.P}`, v.n * R * v.T / v.P, "V", "л"];
        if(v.n == null) return [`n = PV/RT = ${v.P}·${v.V}/(8,314·${v.T})`, v.P * v.V / (R * v.T), "n", "мол"];
        if(v.T == null) return [`T = PV/nR = ${v.P}·${v.V}/(${v.n}·8,314)`, v.P * v.V / (v.n * R), "T", "К"];
      }
    }
  };

  function buildVars(){
    const kind = KINDS[$("fmKind").value];
    const box = $("fmVars");
    box.innerHTML = "";
    kind.vars.forEach(([sym, unit]) => {
      const d = document.createElement("div");
      d.className = "fm-var";
      d.innerHTML = `<span style="text-align:center;">${sym}</span><input id="fvv-${sym}" type="number" step="any" placeholder="?"><span class="unit">${unit}</span>`;
      box.appendChild(d);
    });
  }

  function solve(){
    const kind = KINDS[$("fmKind").value];
    const v = {};
    let empty = 0;
    kind.vars.forEach(([sym]) => {
      const val = $("fvv-" + sym).value;
      v[sym] = val === "" ? null : parseFloat(val);
      if(val === "") empty++;
    });
    if(empty !== 1){
      $("fmSolveOut").innerHTML = `<span style="color:#dc2626;">Танҳо <b>як</b> хуҷайраро холӣ гузоред (${empty} холӣ)</span>`;
      return;
    }
    const r = kind.solve(v);
    if(!r){ $("fmSolveOut").innerHTML = `<span style="color:#dc2626;">Ҳал кардан мумкин нест</span>`; return; }
    const [step, ans, sym, unit] = r;
    $("fmSolveOut").innerHTML =
      `<span class="step">${step}</span><br><span class="big">${sym} = ${(+ans).toFixed(3)} ${unit}</span>`;
    window.OXAudio.click();
  }

  const QUIZ = [
    { q: "M(H₂O) = ?", o: ["18 г/мол", "16 г/мол", "20 г/мол"], c: 0 },
    { q: "n = m/M — n чист?", o: ["Миқдори модда", "Масса", "Ҳаҷм"], c: 0 },
    { q: "2 мол O₂ чанд грамм?", o: ["64 г", "32 г", "16 г"], c: 0 },
    { q: "Дар н.ш. 1 мол газ чанд литр?", o: ["22,4 л", "24 л", "20 л"], c: 0 },
    { q: "M(Ca(OH)₂) = ?", o: ["74 г/мол", "58 г/мол", "90 г/мол"], c: 0 }
  ];

  let shell = null;
  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "formulaho",
      title: "Формулаҳо ва ҳисобкунак",
      emoji: "📐",
      minGrade: 7, maxGrade: 11,
      onStart: () => {},
      onPause: () => {}
    });

    $("fmCalc").onclick = calcMolar;
    $("fmFormula").addEventListener("keydown", e => { if(e.key === "Enter") calcMolar(); });
    document.querySelectorAll(".fm-ex").forEach(b => b.onclick = () => { $("fmFormula").value = b.textContent; calcMolar(); });
    calcMolar();

    $("fmKind").onchange = () => { buildVars(); $("fmSolveOut").innerHTML = ""; };
    buildVars();
    $("fmSolve").onclick = solve;

    $("fmQuizBtn").onclick = () => {
      const qs = QUIZ.map(q => ({ q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c] }));
      $("fmQuizCard").classList.remove("pt-hidden");
      window.OXQuiz.create({
        prog: $("fmQuizProg"), q: $("fmQuizQ"), opts: $("fmQuizOpts"), questions: qs,
        feedback: ok => { $("fmFeedback").textContent = ok ? "✅ Дуруст!" : "❌ Нодуруст!"; },
        onDone: r => {
          $("fmQuizCard").classList.add("pt-hidden");
          shell.finish({ topic: "Ҳисобкуниҳои химиявӣ", total: r.total, correct: r.correct, wrong: r.wrong, score: r.correct * 10, won: r.correct >= Math.ceil(r.total / 2) });
        }
      });
    };
  });
})();
