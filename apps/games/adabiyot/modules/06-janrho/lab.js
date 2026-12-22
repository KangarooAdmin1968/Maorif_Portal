(function(){
  "use strict";

  const GENRES = [
    { id:"sher",   emoji:"🎤", name:"Шеър",    type:"назм",
      def:"Асари адабӣ, ки бо вазн ва қофия навишта мешавад ва эҳсосотро ифода мекунад.",
      ex:"Бӯйи ҷӯйи мӯлиян ояд ҳамӣ, / Ёди ёри меҳрубон ояд ҳамӣ. (Рӯдакӣ)" },
    { id:"gazal",  emoji:"🌙", name:"Ғазал",   type:"назм",
      def:"Намуди шеър дар адабиёти шарқӣ — дар бораи ишқ ва моҳияти инсонӣ. Ҳар байт мустақил аст.",
      ex:"Агар он турк шерозӣ ба даст орад дил маро... (Ҳофиз)" },
    { id:"ruboi",  emoji:"🍷", name:"Рубоӣ",   type:"назм",
      def:"Шеъри чормисраъӣ бо қофияи махсус (ААБА) — ҳикмат дар чанд сатр.",
      ex:"Рубоиёти Хайём — ҳар рубоӣ як фикри мустақил дорад." },
    { id:"doston", emoji:"📜", name:"Достон",  type:"назм/наср",
      def:"Асари калон бо сюжети муайян — қаҳрамон ва воқеаҳои пайваста дорад. «Шоҳнома» достон аст.",
      ex:"«Шоҳнома»-и Фирдавсӣ, «Ҳасани аробакаш»-и Турсунзода" },
    { id:"hikoya", emoji:"📝", name:"Ҳикоя",   type:"наср",
      def:"Асари хурди насрӣ — як ё ду воқеаи кӯтоҳ аз зиндагӣ.",
      ex:"Ҳикояҳои Айнӣ, ҳикояҳои кӯдакона" },
    { id:"qissa",  emoji:"📕", name:"Қисса",   type:"наср",
      def:"Асари миёнаи насрӣ — аз ҳикоя калонтар, аз роман хурдтар.",
      ex:"«Дохунда» ва «Ғуломон»-и Айнӣ" },
    { id:"roman",  emoji:"📚", name:"Роман",   type:"наср",
      def:"Асари калони насрӣ бо хатҳои сершумори сюжет ва қаҳрамонони зиёд.",
      ex:"«Шодӣ»-и Икромӣ, «Оливер Твист»-и Диккенс" },
    { id:"drama",  emoji:"🎬", name:"Драма",   type:"намоиш",
      def:"Асар барои саҳна — аз диалоги қаҳрамонон иборат аст ва барои тамошо навишта мешавад.",
      ex:"«Ромео ва Ҷулетта»-и Шекспир, «Ҳамлет»" },
    { id:"afsona", emoji:"🦊", name:"Афсона",  type:"фолклор",
      def:"Ҳикояти халқӣ бо унсурҳои маҳал ва қаҳрамонҳои фантастӣ — насли кӯҳнатари адабиёт.",
      ex:"Масалҳои Эзоп, «Синдбоди баҳрӣ»" },
    { id:"masal",  emoji:"🐢", name:"Масал",   type:"наср/назм",
      def:"Асари хурд бо мазмуни омӯзишӣ — одатан ҳайвонот нақш мебозанд ва охири он ҳикмат аст.",
      ex:"«Рӯбоҳ ва ангур», «Кумак ва каргида»" },
    { id:"latifa", emoji:"😄", name:"Латифа",  type:"наср",
      def:"Ҳикояти кӯтоҳи шухӣ — бо мақсади табассум ва ҳикмат.",
      ex:"Латифаҳои Мулло Мушфиқӣ" },
    { id:"ocherk", emoji:"📰", name:"Очерк",   type:"наср",
      def:"Асари насрӣ дар бораи шахс ё воқеаи воқеӣ — асоси фактӣ дорад, на хаёлӣ.",
      ex:"Очеркҳои сафар ва шахсиятшиносӣ" }
  ];

  // Намунаҳо барои бозии «Жанрро ёб»
  const SAMPLES = [
    { text:"Бӯйи ҷӯйи мӯлиян ояд ҳамӣ,\nЁди ёри меҳрубон ояд ҳамӣ.", g:"sher" },
    { text:"Рӯзе марди пир ба шаҳраш баромад ва гуфт: эй мардум, шоҳи мо беадолат аст...", g:"hikoya" },
    { text:"Ин китоб 400 саҳифа дорад — се оила, ду ҷанг ва даҳ сол таърих...", g:"roman" },
    { text:"РӯБОҲ: Эй кӯҳо! Он ангури беғорро бин?\nКӮҲО: Балӣ — вале баланд аст...", g:"drama" },
    { text:"Дар кӯҳи дур Гиладаре ҳукмронӣ мекард — деви бузург, ки ҳар шаб одам мехӯрд...", g:"afsona" },
    { text:"Кумак дар дарахт паноҳ гирифт ва гуфт: 'Ман то баҳор ин ҷо хоб мекунам.'\nСабақ: омодагӣ ба оянда зарур аст.", g:"masal" },
    { text:"Мусофир гуфт: 'Дар ин кишвар ҳама чиз ду баробар калонтар аст — ҳатто чашми ман ҳам!'", g:"latifa" },
    { text:"Айнӣ соли 1878 дар деҳаи Соктар зода шуд ва умрашро маориф бахшид.", g:"ocherk" },
    { text:"Ҳар байт мисли гулест — алоҳида бӯй дорад, аммо ҳама аз як навъи муҳаббатанд.", g:"gazal" },
    { text:"Чор мисраъ — як фикр: ҷаҳон молумот аст, ва мо меҳмонони он.", g:"ruboi" }
  ];

  const QUIZ = [
    { q:"«Шоҳнома»-и Фирдавсӣ кадом жанр аст?", correct:"Достон", wrong:["Роман","Ҳикоя","Ғазал"], expl:"Достон — асари калон бо сюжети пайваста." },
    { q:"Асар барои намоиш дар саҳна чӣ ном дорад?", correct:"Драма", wrong:["Роман","Ҳикоя","Достон"], expl:"Драма аз диалоги қаҳрамонон иборат аст." },
    { q:"Рубоӣ чанд мисраъ дорад?", correct:"Чор", wrong:["Ду","Шаш","Ҳашт"], expl:"Рубоӣ шеъри чормисраъӣ бо қофияи ААБА аст." },
    { q:"Қисса аз роман чӣ фарқ мекунад?", correct:"Кӯтоҳтар аст", wrong:["Қофия дорад","Танҳо шеър аст","Танҳо барои кӯдакон"], expl:"Қисса байни ҳикоя ва роман аст." },
    { q:"Масал одатан дар бораи кӣ аст?", correct:"Ҳайвонот", wrong:["Шоҳон","Файласуфон","Сарбозон"], expl:"Масал ахлоқро бо ҳикояти ҳайвонот мерасонад." },
    { q:"Ғазал дар бораи чӣ аст?", correct:"Ишқ ва моҳияти инсон", wrong:["Ҷанг","Таърихи шаҳр","Илм"], expl:"Ғазал жанри лирикии шарқӣ аст." },
    { q:"«Дохунда»-и Айнӣ кадом жанр аст?", correct:"Қисса", wrong:["Роман","Ҳикоя","Достон"], expl:"«Дохунда» асари миёнаи насрӣ аст." },
    { q:"Очерк дар бораи чӣ навишта мешавад?", correct:"Воқеа ё шахси воқеӣ", wrong:["Афсона","Девҳо","Моҳ"], expl:"Очерк асоси фактӣ дорад." }
  ];

  const shell = OALabShell.init({
    title: "Жанрҳои адабӣ", emoji: "🎭",
    gameId: "janrho",
    minGrade: 4, maxGrade: 11
  });

  function renderGrid(){
    const box = document.getElementById("jnGrid");
    box.innerHTML = "";
    GENRES.forEach(g => {
      const el = document.createElement("div");
      el.className = "jn-card";
      el.innerHTML = `<div class="jn-em">${g.emoji}</div><div class="jn-nm">${g.name}</div><div class="jn-tp">${g.type}</div>`;
      el.onclick = () => { OAAudio.pop(2); showDetail(g); };
      box.appendChild(el);
    });
  }

  function showDetail(g){
    const d = document.getElementById("jnDetail");
    d.style.display = "block";
    d.innerHTML = `
      <h3>${g.emoji} ${g.name} <span style="font-size:12px;color:var(--oas-muted);">(${g.type})</span></h3>
      <p style="margin:8px 0;font-size:14px;line-height:1.5;">${g.def}</p>
      <div class="jn-sample">Намуна: ${g.ex}</div>
    `;
    d.scrollIntoView({behavior:"smooth", block:"nearest"});
    document.getElementById("jnFeedback").textContent = `${g.name} — таъриф ва намуна!`;
  }

  // Бозии мувофиқкунӣ
  function startMatch(){
    const samples = OAQuiz.shuffle(SAMPLES.slice());
    const names = GENRES.map(g => g.name);
    let i = 0, correct = 0, wrong = 0;
    function show(){
      const s = samples[i];
      document.getElementById("mtProg").textContent = `Намуна: ${i+1} / ${samples.length}`;
      document.getElementById("mtSample").textContent = "«" + s.text + "»";
      const box = document.getElementById("mtOpts");
      box.innerHTML = "";
      const target = GENRES.find(g => g.id === s.g).name;
      const wrongs = OAQuiz.shuffle(names.filter(n => n !== target)).slice(0, 3);
      OAQuiz.optsWith(target, wrongs).forEach(o => {
        const b = document.createElement("button");
        b.className = "oas-opt";
        b.textContent = o;
        b.onclick = () => {
          box.querySelectorAll(".oas-opt").forEach(x => x.disabled = true);
          const ok = o === target;
          b.classList.add(ok ? "ok" : "no");
          if(!ok) box.querySelectorAll(".oas-opt").forEach(x => { if(x.textContent===target) x.classList.add("ok"); });
          if(ok){ correct++; OAAudio.good(); } else { wrong++; OAAudio.wrong(); }
          const f = document.getElementById("jnFeedback");
          f.className = "oas-feedback " + (ok ? "good" : "bad");
          f.textContent = ok ? `✅ Дуруст! Ин ${target} аст.` : `❌ Не — ин ${target} буд.`;
          setTimeout(() => {
            i++;
            if(i < samples.length) show();
            else shell.finish({ total:samples.length, correct, wrong, score:correct*10, topic:"match" });
          }, ok ? 1000 : 2000);
        };
        box.appendChild(b);
      });
    }
    show();
  }

  function startQuiz(){
    const qs = OAQuiz.shuffle(QUIZ.slice()).map(q => ({
      q:q.q, correct:q.correct, expl:q.expl, opts:OAQuiz.optsWith(q.correct,q.wrong)
    }));
    OAQuiz.create({
      questions: qs,
      prog: document.getElementById("jnQuizProg"),
      q: document.getElementById("jnQuizQ"),
      opts: document.getElementById("jnQuizOpts"),
      feedback: (ok, expl) => {
        const f = document.getElementById("jnFeedback");
        f.className = "oas-feedback " + (ok ? "good" : "bad");
        f.textContent = (ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || "");
      },
      onDone: r => shell.finish({ total:r.total, correct:r.correct, wrong:r.wrong, score:r.correct*10, topic:"janrho" })
    });
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => {
      document.querySelectorAll(".lb-mode-btn").forEach(x => x.classList.toggle("active", x === b));
      const m = b.dataset.mode;
      document.getElementById("jnExploreCard").style.display = m === "explore" ? "" : "none";
      document.getElementById("jnMatchCard").style.display = m === "match" ? "block" : "none";
      document.getElementById("jnQuizCard").style.display = m === "quiz" ? "" : "none";
      if(m === "match") startMatch();
      if(m === "quiz") startQuiz();
    };
  });

  // Агар аз catalog бо exp=match омада бошад
  if(shell.ctx.exp === "match"){
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === "match"));
    document.getElementById("jnExploreCard").style.display = "none";
    document.getElementById("jnMatchCard").style.display = "block";
    startMatch();
  }

  renderGrid();
})();
