(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const PAIR = { A: "T", T: "A", G: "C", C: "G" };
  const BASES = ["A", "T", "G", "C"];
  const CLS = { A: "dn-a", T: "dn-t", G: "dn-g", C: "dn-c" };

  let shell;
  let state = null;

  function feedback(txt, good){
    const f = $("dnkFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ---------- Реҷими ДНК ----------
  function newStrand(){
    const len = state.diff === "hard" ? 8 : state.diff === "medium" ? 6 : 5;
    state.strand = Array.from({ length: len }, () => BASES[Math.floor(Math.random() * 4)]);
    state.solved = Array(len).fill(false);
    state.cur = 0;
    renderHelix();
    $("dnkProgress").textContent = `Пешрафт: 0 / ${len}`;
    feedback("Асосҳои ҷуфтро бо тугмаҳо (A,T,G,C) интихоб кунед!");
  }

  function renderHelix(){
    const box = $("dnkHelix");
    box.innerHTML = "";
    const wrap = document.createElement("div");
    wrap.className = "dn-strand";
    state.strand.forEach((b, i) => {
      const pair = document.createElement("div");
      pair.className = "dn-pair";
      const top = document.createElement("div");
      top.className = "dn-base " + CLS[b];
      top.textContent = b;
      const run = document.createElement("div");
      run.className = "dn-run";
      const bot = document.createElement("div");
      if(state.solved[i]){
        const pb = PAIR[b];
        bot.className = "dn-base " + CLS[pb];
        bot.textContent = pb;
      } else {
        bot.className = "dn-base dn-q";
        bot.textContent = "?";
      }
      pair.appendChild(top); pair.appendChild(run); pair.appendChild(bot);
      wrap.appendChild(pair);
    });
    box.appendChild(wrap);
  }

  function pickBase(b){
    if(!state || state.mode !== "dna") return;
    if(state.cur >= state.strand.length) return;
    const need = PAIR[state.strand[state.cur]];
    if(b === need){
      state.solved[state.cur] = true;
      state.cur++;
      renderHelix();
      $("dnkProgress").textContent = `Пешрафт: ${state.solved.filter(Boolean).length} / ${state.strand.length}`;
      global.OBAudio.good();
      if(state.solved.every(Boolean)){
        state.rounds = (state.rounds || 0) + 1;
        feedback(`🧬 ДНК пурра ҷамъ шуд! Ҷуфтҳо: А–Т ва Г–Ц. Давр шуд: ${state.rounds}`, true);
        global.OBAudio.win();
        setTimeout(() => { if(state.mode === "dna") newStrand(); }, 1800);
      } else {
        feedback(`✅ Дуруст! ${state.strand[state.cur - 1]} бо ${need} ҷуфт мешавад.`, true);
      }
    } else {
      state.mistakes = (state.mistakes || 0) + 1;
      feedback(`❌ Нодуруст: ${state.strand[state.cur]} фақат бо ${need} ҷуфт мешавад!`, false);
      global.OBAudio.bad();
    }
  }

  // ---------- Реҷими Мендел ----------
  let mnDad = "RR", mnMom = "Rr";

  function cross(){
    const gam = g => [g[0], g[1]];
    const dg = gam(mnDad), mg = gam(mnMom);
    const grid = $("mnGrid");
    grid.innerHTML = "";
    const head = (t, head) => {
      const c = document.createElement("div");
      c.className = "mn-cell" + (head ? " mn-head" : "");
      c.textContent = t;
      grid.appendChild(c);
    };
    head("", true); head(mg[0], true); head(mg[1], true);
    const offs = [];
    dg.forEach(d => {
      head(d, true);
      mg.forEach(m => {
        const geno = [d, m].sort((a, b) => a === a.toUpperCase() ? -1 : 1).join("");
        offs.push(geno);
        const c = document.createElement("div");
        c.className = "mn-cell mn-off";
        c.textContent = geno;
        grid.appendChild(c);
      });
    });
    const red = offs.filter(g => g.includes("R")).length;
    const white = offs.length - red;
    $("mnResult").innerHTML =
      `Натиҷа: <span style="color:#dc2626">🔴 сурх — ${red}/${offs.length}</span>, ` +
      `<span style="color:#475569">⚪ сафед — ${white}/${offs.length}</span>` +
      (mnDad === "Rr" && mnMom === "Rr" ? "<br><small>Қоидаи Мендел: 3 сурх : 1 сафед!</small>" : "");
    const off = $("mnOffspring");
    off.innerHTML = "";
    offs.forEach(g => {
      const d = document.createElement("div");
      d.style.cssText = "font-size:26px;filter:drop-shadow(0 2px 2px rgba(0,0,0,.15))";
      d.textContent = g.includes("R") ? "🌺" : "🤍";
      d.title = g;
      off.appendChild(d);
    });
    global.OBAudio.good();
    feedback(`Омезиш: ${mnDad} × ${mnMom} → ${red} сурх, ${white} сафед.`, true);
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll("#dnkModes .lb-mode-btn").forEach(b =>
      b.classList.toggle("active", b.dataset.mode === m));
    $("dnkDnaCard").style.display = m === "dna" ? "" : "none";
    $("dnkMendelCard").style.display = m === "mendel" ? "" : "none";
    if(m === "dna") newStrand();
    else feedback("Генотипи волидайнро интихоб кунед ва «Омезишро ҳисоб кун».");
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Аденин (A) бо кадом асос ҷуфт мешавад?",
        opts: global.OBQuiz.optsWith("Тимин (T)", ["Гуанин (G)", "Цитозин (C)", "Худаш (A)"]),
        correct: "Тимин (T)",
        expl: "Қоидаи ҷуфтшавӣ: А–Т ва Г–Ц."
      },
      {
        q: "Гуанин (G) бо чӣ ҷуфт мешавад?",
        opts: global.OBQuiz.optsWith("Цитозин (C)", ["Аденин (A)", "Тимин (T)", "Худаш (G)"]),
        correct: "Цитозин (C)",
        expl: "Г–Ц ҷуфти устувор ташкил мекунад."
      },
      {
        q: "ДНК дар куҷои ҳуҷайра мебошад?",
        opts: global.OBQuiz.optsWith("Ядро", ["Вакуол", "Мембранаи беруна", "Девори ҳуҷайра"]),
        correct: "Ядро",
        expl: "ДНК дар ядро — дар хромосомаҳо ҷойгир аст."
      },
      {
        q: "Аллели доминантӣ чӣ маъно дорад?",
        opts: global.OBQuiz.optsWith("Аломати он ҳамеша нишон дода мешавад", ["Ҳеҷ гоҳ нишон дода намешавад", "Танҳо дар модар", "Аллели заиф"]),
        correct: "Аломати он ҳамеша нишон дода мешавад",
        expl: "Доминантӣ (ҳарфи калон: R) ретсессивиро мепӯшад."
      },
      {
        q: "Агар волидайн Rr × Rr бошанд, чанд фоизи насл сафед (rr) мешавад?",
        opts: global.OBQuiz.optsWith("25%", ["50%", "75%", "0%"]),
        correct: "25%",
        expl: "Натиҷа: RR, Rr, Rr, rr — 1 аз 4 сафед."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Генотип чист?",
        opts: global.OBQuiz.optsWith("Маҷмӯи генҳои организм", ["Танҳо ранги гул", "Шакли бадан", "Номи рӯз"]),
        correct: "Маҷмӯи генҳои организм",
        expl: "Генотип — маълумоти ирсӣ; фенотип — аломати намоён."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Қонуни якуми Мендел чӣ мегӯяд?",
        opts: global.OBQuiz.optsWith("Ҳангоми омезиш насл якхела мешавад", ["Ҳама насл сафеданд", "Генҳо нест мешаванд", "Ҳеҷ чиз"]),
        correct: "Ҳангоми омезиш насл якхела мешавад",
        expl: "F1 ҳама гибрид (Rr) ва якхела мешаванд."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("dnkQuizCard").style.display = "";
    $("dnkQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("dnkQuizProg"),
      q: $("dnkQuizQ"),
      opts: $("dnkQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + (state.rounds || 0) * 20;
        shell.finish({
          topic: "ДНК ва ирсият",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Қоидаи ҷуфтшавӣ ва ҷадвали Пеннетро боз омӯзед!" : "Офарин! Шумо генетики ҷавон ҳастед! 🧬"
        });
      }
    });
  }

  function reset(diff){
    const exp = (global.OBStorage.getParams() || {}).exp;
    state = { diff, mode: exp === "mendel" ? "mendel" : "dna", rounds: 0, mistakes: 0 };
    $("dnkQuizCard").style.display = "none";
    $("dnkStatus").textContent = "🧬 Кор мекунад";
    $("dnkTheory").open = diff === "easy";
    setMode(state.mode);
  }

  document.addEventListener("DOMContentLoaded", () => {
    document.querySelectorAll("#dnkModes .lb-mode-btn").forEach(b => {
      b.onclick = () => { global.OBAudio.click(); setMode(b.dataset.mode); };
    });
    document.querySelectorAll("#dnkDnaCard .obs-primary-btn[data-b]").forEach(b => {
      b.onclick = () => pickBase(b.dataset.b);
    });
    document.querySelectorAll("#mnDad .lb-mode-btn").forEach(b => {
      b.onclick = () => {
        mnDad = b.dataset.g;
        document.querySelectorAll("#mnDad .lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
        global.OBAudio.click();
      };
    });
    document.querySelectorAll("#mnMom .lb-mode-btn").forEach(b => {
      b.onclick = () => {
        mnMom = b.dataset.g;
        document.querySelectorAll("#mnMom .lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
        global.OBAudio.click();
      };
    });
    $("mnCross").onclick = cross;
    $("dnkQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "dnk-irsiyat",
      title: "ДНК ва ирсият",
      emoji: "🧬",
      minGrade: 8, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
