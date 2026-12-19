(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, ctx;
  let state = null;
  let fishes = [];

  function feedback(txt, good){
    const f = $("ekFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function initFishes(){
    fishes = [];
    for(let i = 0; i < 12; i++){
      fishes.push({
        x: 40 + Math.random() * 360,
        y: 220 + Math.random() * 90,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.3 + Math.random() * 0.5),
        size: 8 + Math.random() * 6,
        alive: true,
        sick: false,
        ph: Math.random() * Math.PI * 2
      });
    }
  }

  function render(t){
    const g = ctx;
    const poll = Number($("ekPoll").value) / 100;      // 0..1
    const trees = Number($("ekTrees").value) / 10;      // 0..1
    const sun = Number($("ekSun").value) / 100;         // 0.2..1

    // саломатии система
    const health = Math.max(0, Math.min(1,
      trees * 0.45 + sun * 0.25 + (1 - poll) * 0.55 - poll * 0.35
    ));
    const hp = Math.round(health * 100);
    $("ekHealth").textContent = `Саломатӣ: ${hp}%`;
    $("ekStatus").textContent = hp > 70 ? "🌍 Экосистема солим" : hp > 40 ? "⚠️ Хатар аст" : "☠️ Экосистема вайрон";

    // осмон
    const skyB = 0.5 + sun * 0.5;
    g.fillStyle = `rgb(${Math.round(190 * skyB + 50)}, ${Math.round(220 * skyB + 60)}, ${Math.round(240 * skyB + 80)})`;
    g.fillRect(0, 0, 440, 330);

    // офтоб
    g.fillStyle = `rgba(250,204,21,${0.5 + sun * 0.5})`;
    g.beginPath(); g.arc(60, 50, 24 + sun * 8, 0, Math.PI * 2); g.fill();

    // завод (агар ифлосшавӣ > 20%)
    if(poll > 0.15){
      g.fillStyle = "#475569";
      g.fillRect(350, 80, 55, 90);
      g.fillStyle = "#334155";
      g.fillRect(365, 50, 12, 30);
      g.fillRect(385, 55, 10, 25);
      // дуд
      for(let i = 0; i < 3; i++){
        const dy = (t * 14 + i * 20) % 60;
        g.fillStyle = `rgba(71,85,105,${(0.6 - dy / 100) * poll})`;
        g.beginPath();
        g.arc(370 + i * 14 + dy * 0.4, 48 - dy, 9 + dy * 0.3, 0, Math.PI * 2);
        g.fill();
      }
    }

    // дарахтон
    const nTrees = Math.round(trees * 10);
    for(let i = 0; i < nTrees; i++){
      const tx = 20 + i * 38 + (i % 2) * 10;
      const ty = 165;
      const s = 0.7 + trees * 0.6;
      g.fillStyle = "#78350f";
      g.fillRect(tx - 3 * s, ty - 20 * s, 6 * s, 22 * s);
      g.fillStyle = "#16a34a";
      g.beginPath();
      g.arc(tx, ty - 34 * s, 16 * s, 0, Math.PI * 2);
      g.arc(tx - 12 * s, ty - 22 * s, 12 * s, 0, Math.PI * 2);
      g.arc(tx + 12 * s, ty - 22 * s, 12 * s, 0, Math.PI * 2);
      g.fill();
    }

    // замин
    g.fillStyle = "#84cc16";
    g.fillRect(0, 165, 440, 20);

    // кӯл — ранги об аз ифлосшавӣ
    const wr = Math.round(56 + poll * 100), wg = Math.round(189 - poll * 120), wb = Math.round(248 - poll * 150);
    g.fillStyle = `rgb(${wr},${wg},${wb})`;
    g.fillRect(0, 185, 440, 145);

    // аъмоли ифлосшавӣ дар об
    if(poll > 0.4){
      for(let i = 0; i < Math.round(poll * 12); i++){
        g.fillStyle = "rgba(87,83,78,.5)";
        g.beginPath();
        g.arc(30 + (i * 37) % 400, 200 + (i * 23) % 110, 6 + poll * 8, 0, Math.PI * 2);
        g.fill();
      }
    }

    // моҳиҳо
    let alive = 0;
    fishes.forEach(f => {
      if(health < 0.25 && Math.random() < 0.01) f.alive = false;
      if(!f.alive) return;
      alive++;
      f.sick = health < 0.5;
      const speed = f.sick ? 0.15 : 1;
      f.x += f.vx * speed;
      if(f.x < 20 || f.x > 420) f.vx *= -1;
      const fy = f.y + Math.sin(t * 2 + f.ph) * 5;
      const col = f.sick ? "#a3a3a3" : "#f97316";
      g.save();
      g.translate(f.x, fy);
      if(f.vx < 0) g.scale(-1, 1);
      g.fillStyle = col;
      g.beginPath(); g.ellipse(0, 0, f.size, f.size * 0.55, 0, 0, Math.PI * 2); g.fill();
      g.beginPath();
      g.moveTo(f.size, 0); g.lineTo(f.size + 7, -6); g.lineTo(f.size + 7, 6);
      g.closePath(); g.fill();
      g.fillStyle = "#1f2937";
      g.beginPath(); g.arc(-f.size * 0.4, -2, 1.8, 0, Math.PI * 2); g.fill();
      if(f.sick){
        g.strokeStyle = "#dc2626"; g.lineWidth = 1.5;
        g.beginPath(); g.moveTo(-4, -f.size - 4); g.lineTo(4, -f.size - 10); g.stroke();
      }
      g.restore();
    });
    $("ekFish").textContent = "Моҳӣ: " + alive;

    // магомати иттилоотӣ
    g.fillStyle = "rgba(255,255,255,.85)";
    g.font = "bold 12px Segoe UI";
    const msg = poll > 0.6 ? "☠️ Ифлосшавӣ моҳиро мекушад!" :
                trees < 0.3 ? "🌲 Дарахтон кӯмак мекунанд — бештар шинонед!" :
                hp > 75 ? "✅ Экосистема мувозинат аст!" :
                "⚠️ Тавозун беҳбуд мекунад…";
    g.fillText(msg, 14, 20);
  }

  function tick(dt, t){ render(t); }

  function saveNature(){
    $("ekPoll").value = 10; $("ekPollVal").textContent = "10%";
    $("ekTrees").value = 9; $("ekTreesVal").textContent = "9";
    $("ekSun").value = 80; $("ekSunVal").textContent = "80%";
    fishes.forEach(f => { f.alive = true; f.sick = false; });
    feedback("🌱 Шумо табиатро ҳифз кардед! Ифлосшавӣ кам, дарахтон зиёд — экосистема эҳё мешавад.", true);
    global.OBAudio.win();
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Экосистема чист?",
        opts: global.OBQuiz.optsWith("Ҷомеаи организмҳо ва муҳити зист", ["Танҳо дарахтон", "Танҳо моҳӣ", "Як организм"]),
        correct: "Ҷомеаи организмҳо ва муҳити зист",
        expl: "Экосистема ҳамаи зиндагӣ + муҳитро дар бар мегирад."
      },
      {
        q: "Ифлосшавии об ба моҳӣ чӣ таъсир дорад?",
        opts: global.OBQuiz.optsWith("Осеб мерасонад ва моҳӣ мемирад", ["Моҳӣ калон мешавад", "Ҳеҷ таъсир", "Моҳӣ зиёд мешавад"]),
        correct: "Осеб мерасонад ва моҳӣ мемирад",
        expl: "Ифлосшавӣ оксигенро кам мекунад ва заҳр месозад."
      },
      {
        q: "Дарахтон чӣ гуна экосистемаро кӯмак мекунанд?",
        opts: global.OBQuiz.optsWith("Оксиген месозанд ва обро тоза мекунанд", ["Обро касиф мекунанд", "Ҳаво ифлос мекунанд", "Ҳеҷ чиз"]),
        correct: "Оксиген месозанд ва обро тоза мекунанд",
        expl: "Дарахтон CO₂-ро мегиранд ва O₂ мебароранд."
      },
      {
        q: "Занҷири ғизо чист?",
        opts: global.OBQuiz.optsWith("Ки кӣро мехӯрад — растанӣ → ҳайвон → ширдор", ["Танҳо растанӣ", "Танҳо моҳӣ", "Об ва офтоб"]),
        correct: "Ки кӣро мехӯрад — растанӣ → ҳайвон → ширдор",
        expl: "Энергия аз офтоб ба растанӣ ва сипас ба ҳайвонот мегузарад."
      },
      {
        q: "Барои ҳифзи табиат мо чӣ кардан бояд?",
        opts: global.OBQuiz.optsWith("Дарахт шинонем ва партовро дуруст партоем", ["Ҳама дарахтонро бурем", "Обро ифлос кунем", "Ҳеҷ чиз"]),
        correct: "Дарахт шинонем ва партовро дуруст партоем",
        expl: "Ҳар як нафар метавонад табиатро ҳифз кунад!"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Гуногунии биологӣ чист?",
        opts: global.OBQuiz.optsWith("Гуногунии организмҳои зинда", ["Танҳо як навъ", "Шумораи одамон", "Рангҳои гуногун"]),
        correct: "Гуногунии организмҳои зинда",
        expl: "Биоразнообразие — асоси устувории экосистема."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Тағйирёбии иқлим бештар аз чӣ вуҷуд меояд?",
        opts: global.OBQuiz.optsWith("Афзоиши CO₂ аз сӯхтмол", ["Офтоб", "Борон", "Шабакаҳо"]),
        correct: "Афзоиши CO₂ аз сӯхтмол",
        expl: "Сӯхтани нафт, газ ва ангишт CO₂-ро зиёд мекунад."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("ekQuizCard").style.display = "";
    $("ekQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("ekQuizProg"),
      q: $("ekQuizQ"),
      opts: $("ekQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        shell.finish({
          topic: "Экология ва ҳифзи табиат",
          total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 25 + 25,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Экосистемаро бо парамётрҳои гуногун омӯзед!" : "Шумо экологи ҷавон ҳастед! 🌍"
        });
      }
    });
  }

  function reset(diff){
    state = { diff };
    initFishes();
    $("ekPoll").value = 0; $("ekPollVal").textContent = "0%";
    $("ekTrees").value = 6; $("ekTreesVal").textContent = "6";
    $("ekSun").value = 80; $("ekSunVal").textContent = "80%";
    $("ekQuizCard").style.display = "none";
    $("ekStatus").textContent = "🌍 Кор мекунад";
    $("ekTheory").open = diff === "easy";
    sim.start();
    feedback("Параметрҳоро тағйир диҳед ва экосистемаро мушоҳида кунед!");
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("ekCanvas").getContext("2d");
    sim = global.OBSim.create(tick);

    ["Poll", "Trees", "Sun"].forEach(k => {
      $("ek" + k).oninput = e => {
        const v = e.target.value;
        $("ek" + k + "Val").textContent = k === "Trees" ? v : v + "%";
      };
    });
    $("ekSaveBtn").onclick = saveNature;
    $("ekQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };

    shell = global.OBLabShell.init({
      gameId: "ekologiya",
      title: "Экология ва ҳифзи табиат",
      emoji: "🌍",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
