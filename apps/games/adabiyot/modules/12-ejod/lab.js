(function(){
  "use strict";

  const TYPES = [
    { id:"hikoya", label:"📝 Ҳикоя", prompts:[
      "Рӯзе ки ҳама чиз тағйир ёфт…",
      "Дӯсти нави ман як ҳайвони аҷиб буд…",
      "Китоби кӯҳна, ки дар китобхона ёфтам…",
      "Сафари хаёлӣ ба шаҳри қадим…"
    ]},
    { id:"sher", label:"🎤 Шеър", prompts:[
      "Шеър дар бораи Ватан — 4 мисраъ…",
      "Шеър дар бораи модар — 4 мисраъ…",
      "Шеър дар бораи китоб — 4 мисраъ…",
      "Шеър дар бораи фасли дӯстдошта…"
    ]},
    { id:"anjom", label:"✨ Анҷоми нав", prompts:[
      "Агар Том Сойер ба Тоҷикистон омада буд…",
      "Анҷоми дигари ҳикояи кӯдаконаи дӯстдошта…",
      "Шоҳзодаи хурд ба сайёраи нав расид…"
    ]},
    { id:"qahramon", label:"🦸 Қаҳрамони нав", prompts:[
      "Қаҳрамонеро тасвир кунед: ном, синну сол, хислат, орзу…",
      "Қаҳрамони хаёлӣ аз деҳаи шумо…"
    ]}
  ];

  const shell = OALabShell.init({
    title: "Асари ман", emoji: "🖋️",
    gameId: "ejod",
    minGrade: 3, maxGrade: 11
  });

  let type = "hikoya";

  function works(){
    try{ return JSON.parse(localStorage.getItem("oa_works") || "[]"); }catch(e){ return []; }
  }
  function saveWorks(l){ localStorage.setItem("oa_works", JSON.stringify(l)); }

  function renderTypes(){
    const box = document.getElementById("ejTypes");
    box.innerHTML = "";
    TYPES.forEach(t => {
      const b = document.createElement("button");
      b.className = "ej-type" + (type === t.id ? " active" : "");
      b.textContent = t.label;
      b.onclick = () => { OAAudio.click(); type = t.id; renderTypes(); renderPrompt(); };
      box.appendChild(b);
    });
  }

  function renderPrompt(){
    const t = TYPES.find(x => x.id === type);
    const p = t.prompts[Math.floor(Math.random() * t.prompts.length)];
    document.getElementById("ejPrompt").textContent = "💡 Ғоя: " + p;
  }

  function countWords(){
    const n = (document.getElementById("ejText").value.trim().match(/\S+/g) || []).length;
    document.getElementById("ejWords").textContent = n + " калима";
    return n;
  }

  function renderList(){
    const box = document.getElementById("ejList");
    const l = works();
    document.getElementById("ejCount").textContent = l.length + " асар";
    box.innerHTML = "";
    l.slice().reverse().forEach((w, ri) => {
      const i = l.length - 1 - ri;
      const el = document.createElement("div");
      el.className = "ej-item";
      el.innerHTML = `
        <div class="t">${w.title}</div>
        <div class="m">${w.typeLabel} • ${w.date} • ${w.words} калима</div>
        <div class="ej-view">${w.text}</div>
        <span class="ej-del">🗑 Нест кун</span>`;
      const view = el.querySelector(".ej-view");
      el.querySelector(".t").onclick = () => { view.style.display = view.style.display === "block" ? "none" : "block"; };
      el.querySelector(".ej-del").onclick = e => {
        e.stopPropagation();
        const l2 = works(); l2.splice(i, 1); saveWorks(l2); renderList();
        document.getElementById("ejFeedback").textContent = "🗑 Асар нест карда шуд.";
      };
      box.appendChild(el);
    });
  }

  document.getElementById("ejText").addEventListener("input", countWords);
  document.getElementById("ejClear").onclick = () => {
    document.getElementById("ejTitle").value = "";
    document.getElementById("ejText").value = "";
    countWords();
  };

  document.getElementById("ejSave").onclick = () => {
    const title = document.getElementById("ejTitle").value.trim() || "Асари бе ном";
    const text = document.getElementById("ejText").value.trim();
    const n = countWords();
    if(n < 3){
      document.getElementById("ejFeedback").textContent = "✍️ Аввал ҳадди ақал 3 калима нависед!";
      return;
    }
    const t = TYPES.find(x => x.id === type);
    const l = works();
    l.push({ title, text, type, typeLabel: t.label, words: n, date: new Date().toLocaleDateString("tg-TJ") });
    saveWorks(l);
    renderList();
    OAAudio.good();
    document.getElementById("ejFeedback").textContent = `💾 «${title}» нигоҳ дошта шуд! (${n} калима)`;
    // Дастоварди «Эҷодкори наврас»
    if(!shell.ctx.profile.games || !shell.ctx.profile.games.ejod){
      PlatformBridge.saveResult({
        gameId:"ejod", gameTitle:"Асари ман",
        grade: shell.ctx.grade, topic: type,
        total:1, correct:1, wrong:0, score:15, accuracy:100, seconds:60, won:true,
        tip:"Аввалин асаратон эҷод шуд — идома диҳед!"
      });
    }
    document.getElementById("ejTitle").value = "";
    document.getElementById("ejText").value = "";
    countWords();
  };

  renderTypes();
  renderPrompt();
  renderList();
})();
