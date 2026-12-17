(function(){
  "use strict";
  const $ = id => document.getElementById(id);

  // Реаксияҳо: L/R — рӯйхати формулаҳо бо харитаи атомҳо; type — навъи реаксия
  const RXN = [
    { L: [{ f: "H₂", a: { H: 2 } }, { f: "O₂", a: { O: 2 } }],
      R: [{ f: "H₂O", a: { H: 2, O: 1 } }], sol: [2, 1, 2], type: "Пайвастшавӣ", grade: "easy" },
    { L: [{ f: "Mg", a: { Mg: 1 } }, { f: "O₂", a: { O: 2 } }],
      R: [{ f: "MgO", a: { Mg: 1, O: 1 } }], sol: [2, 1, 2], type: "Пайвастшавӣ", grade: "easy" },
    { L: [{ f: "H₂O", a: { H: 2, O: 1 } }],
      R: [{ f: "H₂", a: { H: 2 } }, { f: "O₂", a: { O: 2 } }], sol: [2, 2, 1], type: "Таҷзия", grade: "easy" },
    { L: [{ f: "Zn", a: { Zn: 1 } }, { f: "HCl", a: { H: 1, Cl: 1 } }],
      R: [{ f: "ZnCl₂", a: { Zn: 1, Cl: 2 } }, { f: "H₂", a: { H: 2 } }], sol: [1, 2, 1, 1], type: "Ҷойивазкунӣ", grade: "easy" },
    { L: [{ f: "NaOH", a: { Na: 1, O: 1, H: 1 } }, { f: "HCl", a: { H: 1, Cl: 1 } }],
      R: [{ f: "NaCl", a: { Na: 1, Cl: 1 } }, { f: "H₂O", a: { H: 2, O: 1 } }], sol: [1, 1, 1, 1], type: "Мубодила", grade: "easy" },
    { L: [{ f: "P", a: { P: 1 } }, { f: "O₂", a: { O: 2 } }],
      R: [{ f: "P₂O₅", a: { P: 2, O: 5 } }], sol: [4, 5, 2], type: "Пайвастшавӣ", grade: "med" },
    { L: [{ f: "CaCO₃", a: { Ca: 1, C: 1, O: 3 } }],
      R: [{ f: "CaO", a: { Ca: 1, O: 1 } }, { f: "CO₂", a: { C: 1, O: 2 } }], sol: [1, 1, 1], type: "Таҷзия", grade: "med" },
    { L: [{ f: "Fe", a: { Fe: 1 } }, { f: "CuSO₄", a: { Cu: 1, S: 1, O: 4 } }],
      R: [{ f: "FeSO₄", a: { Fe: 1, S: 1, O: 4 } }, { f: "Cu", a: { Cu: 1 } }], sol: [1, 1, 1, 1], type: "Ҷойивазкунӣ", grade: "med" },
    { L: [{ f: "N₂", a: { N: 2 } }, { f: "H₂", a: { H: 2 } }],
      R: [{ f: "NH₃", a: { N: 1, H: 3 } }], sol: [1, 3, 2], type: "Пайвастшавӣ", grade: "med" },
    { L: [{ f: "AgNO₃", a: { Ag: 1, N: 1, O: 3 } }, { f: "NaCl", a: { Na: 1, Cl: 1 } }],
      R: [{ f: "AgCl↓", a: { Ag: 1, Cl: 1 } }, { f: "NaNO₃", a: { Na: 1, N: 1, O: 3 } }], sol: [1, 1, 1, 1], type: "Мубодила", grade: "med" },
    { L: [{ f: "CH₄", a: { C: 1, H: 4 } }, { f: "O₂", a: { O: 2 } }],
      R: [{ f: "CO₂", a: { C: 1, O: 2 } }, { f: "H₂O", a: { H: 2, O: 1 } }], sol: [1, 2, 1, 2], type: "Сӯхиш (оксидшавӣ)", grade: "hard" },
    { L: [{ f: "Al", a: { Al: 1 } }, { f: "Cl₂", a: { Cl: 2 } }],
      R: [{ f: "AlCl₃", a: { Al: 1, Cl: 3 } }], sol: [2, 3, 2], type: "Пайвастшавӣ", grade: "hard" },
    { L: [{ f: "KClO₃", a: { K: 1, Cl: 1, O: 3 } }],
      R: [{ f: "KCl", a: { K: 1, Cl: 1 } }, { f: "O₂", a: { O: 2 } }], sol: [2, 2, 3], type: "Таҷзия", grade: "hard" },
    { L: [{ f: "Al", a: { Al: 1 } }, { f: "H₂SO₄", a: { H: 2, S: 1, O: 4 } }],
      R: [{ f: "Al₂(SO₄)₃", a: { Al: 2, S: 3, O: 12 } }, { f: "H₂", a: { H: 2 } }], sol: [2, 3, 1, 3], type: "Ҷойивазкунӣ", grade: "hard" }
  ];
  const DIFF_COUNT = { easy: 4, med: 6, hard: 8 };

  let shell = null;
  let list = [], idx = 0, coefs = [], score = 0, wrong = 0, hintUsed = false;

  function speciesOf(r){
    return r.L.map(s => ({ ...s, side: "L" })).concat(r.R.map(s => ({ ...s, side: "R" })));
  }

  function atomCounts(){
    const left = {}, right = {};
    const sp = speciesOf(list[idx]);
    sp.forEach((s, i) => {
      const t = s.side === "L" ? left : right;
      for(const k in s.a) t[k] = (t[k] || 0) + s.a[k] * coefs[i];
    });
    return { left, right };
  }

  function isBalanced(){
    const { left, right } = atomCounts();
    const keys = new Set([...Object.keys(left), ...Object.keys(right)]);
    for(const k of keys) if((left[k] || 0) !== (right[k] || 0)) return false;
    return true;
  }

  function render(){
    const r = list[idx];
    const sp = speciesOf(r);
    const row = $("eqRow");
    row.innerHTML = "";
    let gi = 0;
    const mkSide = (arr, startGi, isLast) => {
      arr.forEach((s, j) => {
        const i = startGi + j;
        const wrap = document.createElement("span");
        wrap.className = "eq-species";
        wrap.innerHTML = `
          <span class="eq-coef">
            <button class="eq-cbtn" data-i="${i}" data-d="1">▲</button>
            <b>${coefs[i]}</b>
            <button class="eq-cbtn" data-i="${i}" data-d="-1">▼</button>
          </span>
          <span>${s.f}</span>
        `;
        row.appendChild(wrap);
        if(j < arr.length - 1){
          const p = document.createElement("span");
          p.className = "eq-plus"; p.textContent = "+";
          row.appendChild(p);
        }
      });
      if(!isLast){
        const a = document.createElement("span");
        a.className = "eq-arrow"; a.textContent = "→";
        row.appendChild(a);
      }
    };
    mkSide(r.L, 0, false);
    mkSide(r.R, r.L.length, true);

    row.querySelectorAll(".eq-cbtn").forEach(b => {
      b.onclick = () => {
        const i = +b.dataset.i, d = +b.dataset.d;
        coefs[i] = Math.min(9, Math.max(1, coefs[i] + d));
        window.OXAudio.click();
        render();
      };
    });

    // ҷадвали атомҳо
    const { left, right } = atomCounts();
    const els = [...new Set([...Object.keys(left), ...Object.keys(right)])].sort();
    $("eqTable").innerHTML = `
      <tr><th>Элемент</th><th>Тарафи чап</th><th>Тарафи рост</th></tr>
      ${els.map(k => {
        const ok = (left[k] || 0) === (right[k] || 0);
        return `<tr><td><b>${k}</b></td><td class="${ok ? "ok" : "bad"}">${left[k] || 0}</td><td class="${ok ? "ok" : "bad"}">${right[k] || 0}</td></tr>`;
      }).join("")}
    `;

    $("eqProg").textContent = `Реаксия: ${idx + 1}/${list.length}`;
    $("eqType").textContent = "Навъ: ?";
    $("eqScore").textContent = "Хол: " + score;
  }

  function onCheck(){
    if(isBalanced()){
      const r = list[idx];
      score += hintUsed ? 8 : 15;
      $("eqType").textContent = "Навъ: " + r.type;
      window.OXAudio.win();
      $("eqFeedback").textContent = `✅ Дуруст! Ин реаксияи «${r.type}» аст.`;
      idx++;
      setTimeout(() => {
        if(idx >= list.length){
          shell.finish({ topic: "Муодилаҳои химиявӣ", total: list.length, correct: list.length, wrong, score, won: true });
        } else {
          coefs = speciesOf(list[idx]).map(() => 1);
          hintUsed = false;
          render();
        }
      }, 1400);
    } else {
      wrong++;
      window.OXAudio.wrong();
      const { left, right } = atomCounts();
      const bad = [...new Set([...Object.keys(left), ...Object.keys(right)])]
        .filter(k => (left[k] || 0) !== (right[k] || 0));
      $("eqFeedback").textContent = `❌ Ҳанӯз баробар нест — элементи «${bad.join(", ")}» дар ду тараф фарқ дорад.`;
    }
  }

  function onHint(){
    hintUsed = true;
    const r = list[idx];
    const { left, right } = atomCounts();
    const bad = [...new Set([...Object.keys(left), ...Object.keys(right)])]
      .filter(k => (left[k] || 0) !== (right[k] || 0))[0];
    $("eqFeedback").textContent = bad
      ? `💡 Ишора: бо элементи «${bad}» оғоз кунед — дар чап ${left[bad] || 0}, дар рост ${right[bad] || 0}.`
      : "💡 Ҳама чиз баробар аст — «Санҷидан»-ро пахш кунед!";
  }

  function startRound(){
    const d = shell.getState().diff || "easy";
    const order = { easy: 0, med: 1, hard: 2 };
    const lvl = order[d] || 0;
    // аввал соддаҳоро
    const pool = RXN.filter(r => (r.grade === "easy" ? 0 : r.grade === "med" ? 1 : 2) <= lvl);
    list = pool.slice(0, DIFF_COUNT[d] || 4);
    idx = 0; score = 0; wrong = 0; hintUsed = false;
    coefs = speciesOf(list[0]).map(() => 1);
    render();
    $("eqFeedback").textContent = "Коэффитсиентҳоро ҳамоҳанг кунед, то муодила баробар шавад!";
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "muodilaho",
      title: "Муодилаҳои химиявӣ",
      emoji: "⚖️",
      minGrade: 8, maxGrade: 11,
      onStart: startRound,
      onPause: () => {}
    });
    $("eqCheckBtn").onclick = onCheck;
    $("eqHintBtn").onclick = () => { window.OXAudio.click(); onHint(); };
    startRound();
  });
})();
