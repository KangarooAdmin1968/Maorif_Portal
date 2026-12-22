(function(){
  "use strict";

  // Шеърҳо — ҳама аз асарҳои домени ҷамъиятӣ ё рамзҳои давлатӣ
  const POEMS = [
    {
      id:"mulyon", emoji:"🌊", t:"Ҷӯйи мӯлиян", a:"Абӯабдуллоҳи Рӯдакӣ (~858–941)",
      lines:[
        "Бӯйи ҷӯйи мӯлиян ояд ҳамӣ,",
        "Ёди ёри меҳрубон ояд ҳамӣ.",
        "Реги Омӯй ва дарёи Омӯ,",
        "Синами Чанги Ҳабош ояд ҳамӣ."
      ],
      meta:"Порчаи машҳуртарин аз Рӯдакӣ — асари домени ҷамъиятӣ."
    },
    {
      id:"baniodam", emoji:"🌹", t:"Банӣ одам", a:"Саъдии Шерозӣ (~1210–1292), аз «Бӯстон»",
      lines:[
        "Банӣ одам аъзои якдигаранд,",
        "Ки дар офариниш за як ҷавҳаранд.",
        "Чу ӯзве ба дард оварад рӯзгор,",
        "Дигар ӯзвҳоро на монад қарор.",
        "Ту к-аз мушкили мардум бегонаӣ,",
        "Нашоёд ба номат нӯшӣ одамӣ."
      ],
      meta:"Мисраъҳои машҳури Саъдӣ — ҳамдилӣ ва якдигарфаҳмӣ. Асари домени ҷамъиятӣ."
    },
    {
      id:"nay", emoji:"🎋", t:"Оғози «Маснавӣ» — Ҳикояти най", a:"Ҷалолуддини Балхӣ (1207–1273)",
      lines:[
        "Бишнав аз най чун ҳикоят мекунад,",
        "Аз ҷудоиҳо шикоят мекунад."
      ],
      meta:"Мисраъҳои аввали «Маснавии маънавӣ» — асари домени ҷамъиятӣ."
    },
    {
      id:"rubaix", emoji:"🍷", t:"Рубоӣ", a:"Умари Хайём (~1048–~1131), тарҷумаи адабӣ",
      lines:[
        "Ин ҷаҳон мисли кӯҳи куҳан аст — торик ва бисёр кӯҳна,",
        "Ҳар кӣ чироғ дорад, роҳро ҷӯяд, наки интизорӣ кунад."
      ],
      meta:"Тарҷумаи озоди маъноӣ — рубоиёти Хайём дар домени ҷамъиятӣ ҳастанд."
    },
    {
      id:"surud", emoji:"🇹🇯", t:"Суруди миллии Тоҷикистон (порча)", a:"Гулназар Келдӣ • оҳанг: Сулаймон Юдаков",
      lines:[
        "Диёри арҷманд,",
        "Ба сар боди қувватӣ,",
        "Сарзамини ожиро,",
        "Ба ғурурии Ҷаҳон."
      ],
      meta:"Рамзи расмии давлатӣ — матни пурра дар модули «Рамзҳои давлатӣ» (Олами таърих) ҳаст."
    },
    {
      id:"kitob", emoji:"📖", t:"Китоб (шеъри кӯдакона)", a:"Аз ҳикмати халқӣ — таҳияи Олами адабиёт",
      lines:[
        "Китоб дӯсти ростин аст,",
        "Ҳеҷ гоҳ хиёнат накунад.",
        "Ҳар саҳифа олами нав аст —",
        "Кушоёд ва гӯё дил кунад."
      ],
      meta:"Шеъри таълимии ихтисосӣ — барои синфҳои ибтидоӣ."
    }
  ];

  const shell = OALabShell.init({
    title: "Шеърхонӣ", emoji: "🎤",
    gameId: "sherxoni",
    minGrade: 1, maxGrade: 11
  });

  let cur = null, fontPct = 100, speaking = false, curLine = -1;

  function renderList(){
    const box = document.getElementById("pxList");
    box.innerHTML = "";
    POEMS.forEach(p => {
      const el = document.createElement("div");
      el.className = "px-item" + (cur && cur.id === p.id ? " active" : "");
      el.innerHTML = `<div class="px-em">${p.emoji}</div><div><div class="px-t">${p.t}</div><div class="px-a">${p.a}</div></div>`;
      el.onclick = () => { OAAudio.pop(2); openPoem(p); };
      box.appendChild(el);
    });
  }

  function openPoem(p){
    stopSpeak();
    cur = p;
    renderList();
    const r = document.getElementById("pxReader");
    r.style.display = "block";
    document.getElementById("pxTitle").textContent = p.t;
    document.getElementById("pxAuthor").textContent = p.a;
    document.getElementById("pxMeta").textContent = p.meta;
    const lines = document.getElementById("pxLines");
    lines.innerHTML = "";
    p.lines.forEach(l => {
      const d = document.createElement("div");
      d.className = "px-line";
      d.textContent = l;
      lines.appendChild(d);
    });
    r.scrollIntoView({behavior:"smooth", block:"nearest"});
    document.getElementById("pxStatus").textContent = p.t;
    document.getElementById("pxFeedback").textContent = `«${p.t}» — хонед ё гӯш кунед!`;
  }

  function highlight(i){
    document.querySelectorAll(".px-line").forEach((el, j) => el.classList.toggle("now", j === i));
    curLine = i;
  }

  function speakLines(i){
    if(!cur || i >= cur.lines.length){
      speaking = false; highlight(-1);
      document.getElementById("pxFeedback").textContent = "✅ Қироат анҷом ёфт!";
      return;
    }
    const u = new SpeechSynthesisUtterance(cur.lines[i]);
    u.lang = "tg-TJ";
    u.rate = 0.9;
    u.onend = () => { if(speaking) speakLines(i + 1); };
    u.onerror = () => { if(speaking) speakLines(i + 1); };
    highlight(i);
    speechSynthesis.speak(u);
  }

  function startSpeak(){
    if(!("speechSynthesis" in window)){
      document.getElementById("pxFeedback").textContent = "❌ Браузери шумо қироати овозиро дастгирӣ намекунад.";
      return;
    }
    if(!cur){ document.getElementById("pxFeedback").textContent = "Аввал шеърро интихоб кунед!"; return; }
    speechSynthesis.cancel();
    speaking = true;
    document.getElementById("pxFeedback").textContent = "🎤 Қироат оғоз шуд — мисраъҳоро бо чашм дунбол кунед.";
    speakLines(0);
  }

  function stopSpeak(){
    speaking = false;
    speechSynthesis.cancel();
    highlight(-1);
  }

  document.getElementById("pxPlay").onclick = () => { OAAudio.click(); startSpeak(); };
  document.getElementById("pxStop").onclick = () => { OAAudio.click(); stopSpeak(); document.getElementById("pxFeedback").textContent = "⏹ Қироат қатъ шуд."; };
  document.getElementById("pxSmaller").onclick = () => { fontPct = Math.max(70, fontPct - 10); applyFont(); };
  document.getElementById("pxBigger").onclick = () => { fontPct = Math.min(160, fontPct + 10); applyFont(); };
  document.getElementById("pxFontReset").onclick = () => { fontPct = 100; applyFont(); };
  function applyFont(){ document.getElementById("pxLines").style.setProperty("--pxfs", (fontPct/100*18) + "px"); }

  window.addEventListener("beforeunload", stopSpeak);
  renderList();
})();
