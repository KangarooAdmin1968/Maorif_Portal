(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, ctx, seedExp;
  let state = null;

  const WATER_NAMES = ["ҳеҷ", "кам", "муътадил", "зиёд"];
  const TEMP_NAMES = ["+5°C (сард)", "+20°C (муътадил)", "+35°C (гарм)"];
  const STAGES = ["тухм", "варзида", "решачак", "навда", "нихол"];

  const SEED_PARTS = {
    pust:      { name: "Пӯсти тухм",   role: "Ҳифзкунанда",  desc: "Қишри сахти берунӣ, ки ҷиниҳро аз осеб ва хушкшавӣ ҳифз мекунад." },
    jinih:     { name: "Ҷиниҳ",        role: "Растании кӯдак", desc: "Қисми зиндаи тухм: аз он решача, пояча ва баргҳои аввал мерӯянд." },
    endosperm: { name: "Эндосперм",    role: "Захираи ғизо",  desc: "Моддаҳои ғизоӣ (крахмал, сафеда), ки ҷиниҳро дар аввал таъмин мекунад." },
    lpk:       { name: "Лаппаракҳо",   role: "Баргҳои ҷиниҳ", desc: "Қисмҳои васеи ҷиниҳ — дар баъзе тухмҳо ғизо ҳамин ҷо маҳфуз аст." }
  };

  function feedback(txt, good){
    const f = $("txFeedback");
    f.textContent = txt;
    f.className = "obs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  function getParams(){
    return {
      water: Number($("txWater").value),
      temp:  Number($("txTemp").value),
      light: Number($("txLight").value)
    };
  }

  // Оқилона: тухм чӣ гуна рафт мекунад?
  function evalCond(p){
    if(p.water === 0) return { ok: false, reason: "Об нест — тухм ҳеҷ гоҳ нам мегирад ва намесабзад." };
    if(p.water === 3) return { ok: false, reason: "Об хеле зиёд аст — ҳаво (оксиген) нест, тухм мепӯсад!" };
    if(p.temp === 0) return { ok: false, reason: "Хеле сард аст — ҷиниҳ дар хоб мемонад, раванд хеле суст ё манъ аст." };
    const speed = p.water === 1 ? 0.6 : 1;
    const tMul = p.temp === 2 ? 1.25 : 1;
    return { ok: true, speed: speed * tMul, reason: "" };
  }

  function stageName(){
    return STAGES[Math.min(STAGES.length - 1, state.stage)] || "нихол";
  }

  function render(){
    const g = ctx;
    const W = 440, H = 300;
    g.clearRect(0, 0, W, H);
    const p = state.p;

    // Осмон/торикӣ
    const sky = p.light ? "#bae6fd" : "#1f2937";
    g.fillStyle = sky; g.fillRect(0, 0, W, 190);
    if(p.light){
      g.fillStyle = "#fde047";
      g.beginPath(); g.arc(380, 40, 22, 0, Math.PI * 2); g.fill();
    } else {
      g.fillStyle = "#e5e7eb";
      g.beginPath(); g.arc(380, 40, 16, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#1f2937";
      g.beginPath(); g.arc(374, 36, 14, 0, Math.PI * 2); g.fill();
    }
    // ҳарорат
    g.fillStyle = p.light ? "#0c4a6e" : "#e5e7eb";
    g.font = "bold 13px Segoe UI";
    g.fillText(TEMP_NAMES[p.temp], 16, 26);

    // Замин
    g.fillStyle = "#a16207"; g.fillRect(0, 190, W, H - 190);
    g.fillStyle = "#854d0e"; g.fillRect(0, 190, W, 12);
    // об дар хок
    if(p.water > 0){
      g.fillStyle = `rgba(56,189,248,${0.18 + p.water * 0.18})`;
      g.fillRect(0, 190, W, H - 190);
    }

    const cx = 220, soilY = 205;
    const s = state.stage;
    const etiol = !p.light && s >= 3; // торикӣ → навдаи боронӣ (этиолатсия)
    const dead = state.rotten;

    if(dead){
      // тухми пӯсида
      g.fillStyle = "#57534e";
      g.beginPath(); g.ellipse(cx, soilY + 34, 24, 15, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#292524"; g.font = "bold 13px Segoe UI";
      g.fillText("пӯсида", cx - 22, soilY + 70);
    } else {
      // тухм
      const swell = s >= 1;
      g.fillStyle = s === 0 ? "#eab308" : "#d4a017";
      g.beginPath(); g.ellipse(cx, soilY + 30, swell ? 26 : 20, swell ? 16 : 12, 0, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#78350f"; g.lineWidth = 2; g.stroke();

      // решача
      if(s >= 2){
        g.strokeStyle = "#fef3c7"; g.lineWidth = 5; g.lineCap = "round";
        g.beginPath(); g.moveTo(cx, soilY + 40); g.quadraticCurveTo(cx - 6, soilY + 62, cx - 16, soilY + 78); g.stroke();
        g.beginPath(); g.moveTo(cx, soilY + 42); g.quadraticCurveTo(cx + 8, soilY + 60, cx + 14, soilY + 74); g.stroke();
      }
      // навда/нихол
      if(s >= 3){
        const h = s >= 4 ? 88 : 52;
        const col = etiol ? "#fde68a" : "#22c55e"; // торикӣ → зардча
        g.strokeStyle = etiol ? "#d4a017" : "#15803d"; g.lineWidth = 6; g.lineCap = "round";
        g.beginPath(); g.moveTo(cx, soilY + 26); g.quadraticCurveTo(cx + 4, soilY + 6 - h * 0.4, cx, soilY + 24 - h); g.stroke();
        const topY = soilY + 24 - h;
        g.fillStyle = col;
        g.beginPath(); g.ellipse(cx - 14, topY + 6, 16, 7, -0.4, 0, Math.PI * 2); g.fill();
        g.beginPath(); g.ellipse(cx + 14, topY + 6, 16, 7, 0.4, 0, Math.PI * 2); g.fill();
        if(s >= 4){
          g.beginPath(); g.ellipse(cx - 10, topY - 10, 13, 6, -0.6, 0, Math.PI * 2); g.fill();
          g.beginPath(); g.ellipse(cx + 10, topY - 10, 13, 6, 0.6, 0, Math.PI * 2); g.fill();
        }
        if(etiol){
          g.fillStyle = "rgba(250,204,21,.9)"; g.font = "bold 12px Segoe UI";
          g.fillText("бе хлорофилл", cx - 70, topY - 24);
        }
      }
    }
    updateHud();
  }

  function updateHud(){
    $("txDay").textContent = "Рӯз: " + state.day;
    $("txStage").textContent = "Стадия: " + (state.rotten ? "пӯсида" : stageName());
    const c = evalCond(state.p);
    const parts = [`💧 ${WATER_NAMES[state.p.water]}`, `🌡️ ${TEMP_NAMES[state.p.temp]}`, `💡 ${state.p.light ? "равшан" : "торик"}`];
    $("txCondTitle").textContent = "Шартҳо: " + (c.ok ? "мувофиқ" : "номувофиқ");
    $("txCondDesc").textContent = parts.join(" • ");
    $("txWarn").textContent = c.reason || "";
  }

  function nextDay(){
    if(state.rotten || state.stage >= 5){ feedback("Таҷриба анҷом ёфт — «🔄 Тухми нав»-ро пахш кунед!"); return; }
    state.day++;
    const c = evalCond(state.p);
    if(state.p.water === 3){
      state.rotten = true;
      feedback("❌ Тухм пӯсид — оби зиёд ҳаворо мегирад! Оксиген ҳам лозим аст.", false);
      global.OBAudio.wrong();
    } else if(!c.ok){
      feedback("⏳ " + c.reason, false);
    } else {
      state.growth += c.speed;
      if(state.growth >= 1){
        state.growth = 0;
        state.stage++;
        global.OBAudio.grow();
        const msgs = [
          "Тухм об фурӯ бурд — варзид!",
          "Решача баромад!",
          "Навда аз хок берун омад!",
          "Нихол сабз шуд ва баргҳо кушод!",
          "Растанӣ аъло рушд кард! 🌿"
        ];
        feedback("✅ " + (msgs[state.stage - 1] || "Рушд идома дорад!"), true);
        if(!state.p.light && state.stage >= 3){
          feedback("⚠️ Навда дар торикӣ рӯйид, вале зардча аст — бе рӯшноӣ хлорофилл ҳосил намешавад!", false);
        }
      } else {
        feedback("… Рӯз гузашт. Тағйирот ҳанӯз дида намешавад.", undefined);
      }
    }
    render();
  }

  function showExp(on){
    $("txExpCard").style.display = on ? "" : "none";
    $("txControls").style.display = on ? "" : "none";
    $("txSeedCard").style.display = on ? "none" : "";
    $("txModeExp").classList.toggle("active", on);
    $("txModeSeed").classList.toggle("active", !on);
    render();
  }

  function buildQuiz(diff){
    const qs = [
      {
        q: "Барои сабзиши тухм кадом шартҳо заруранд?",
        opts: global.OBQuiz.optsWith("Об, гармӣ ва ҳаво", ["Танҳо рӯшноӣ", "Танҳо об", "Танҳо хок"]),
        correct: "Об, гармӣ ва ҳаво",
        expl: "Се шарти асосӣ: намӣ, ҳарорати мувофиқ ва оксиген."
      },
      {
        q: "Агар тухмро хеле чуқур ва дар оби зиёд ниҳем, чӣ мешавад?",
        opts: global.OBQuiz.optsWith("Мепӯсад — ҳаво нест", ["Тезтар месабзад", "Ҳеҷ тағйир намешавад"]),
        correct: "Мепӯсад — ҳаво нест",
        expl: "Оби зиёд роҳи оксигенро мебандад."
      },
      {
        q: "Ҷиниҳи тухм чист?",
        opts: global.OBQuiz.optsWith("Растании кӯдак", ["Пӯсти тухм", "Захираи ғизо", "Парчам"]),
        correct: "Растании кӯдак",
        expl: "Аз ҷиниҳ решача, пояча ва баргҳо мерӯянд."
      },
      {
        q: "Навдае, ки дар торикӣ рӯйид, чӣ ранг аст?",
        opts: global.OBQuiz.optsWith("Зардча (бе хлорофилл)", ["Сабз", "Сурх", "Кабуд"]),
        correct: "Зардча (бе хлорофилл)",
        expl: "Бе рӯшноӣ хлорофилл ҳосил намешавад — растанӣ боронӣ мемонад."
      },
      {
        q: "Захираи ғизои тухм кадом қисм аст?",
        opts: global.OBQuiz.optsWith("Эндосперм", ["Пӯст", "Реша", "Барг"]),
        correct: "Эндосперм",
        expl: "Эндосперм ё лаппаракҳо ҷиниҳро то баромадан аз хок таъмин мекунанд."
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: "Аввал кадом қисм аз тухм баромад мешавад?",
        opts: global.OBQuiz.optsWith("Решача", ["Барг", "Гул", "Мева"]),
        correct: "Решача",
        expl: "Реша аввал баромад мешавад — растаниро мустаҳкам ва об таъмин мекунад."
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Осмос чӣ нақш дорад дар варзидани тухм?",
        opts: global.OBQuiz.optsWith("Об тавассути пӯст ба тухм ворид мешавад", ["Тухм об мебарорад", "Ба сабзиш алоқа надорад"]),
        correct: "Об тавассути пӯст ба тухм ворид мешавад",
        expl: "Осмос — ҳаракати об тавассути мембранаи нимгузаранда."
      });
    }
    return qs;
  }

  function startQuiz(){
    $("txQuizCard").style.display = "";
    $("txQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OBQuiz.create({
      prog: $("txQuizProg"),
      q: $("txQuizQ"),
      opts: $("txQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + state.stage * 8 + (state.rotten ? 0 : 15);
        shell.finish({
          topic: "Сабзиши тухм",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Шартҳои заруриро боз хонед: об, гармӣ, ҳаво!" : "Офарин! Акнун шартҳои дигарро санҷед."
        });
      }
    });
  }

  function reset(diff){
    const exp = (global.OBStorage.getParams() || {}).exp;
    state = {
      diff,
      day: 0, stage: 0, growth: 0,
      rotten: false,
      p: getParams()
    };
    $("txStatus").textContent = "🌱 Омода аст";
    $("txQuizCard").style.display = "none";
    $("txTheory").open = diff === "easy";
    showExp(exp !== "seed");
    if(seedExp) seedExp.reset();
    feedback("Шартҳоро интихоб кунед ва «+1 рӯз»-ро пахш намоед!");
    render();
  }

  function bindSlider(id, valId, names){
    $(id).oninput = e => {
      $(valId).textContent = names[Number(e.target.value)];
      if(state){ state.p = getParams(); render(); }
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    ctx = $("txCanvas").getContext("2d");

    seedExp = global.OBExplore.init({
      root: $("txSeedScene"),
      parts: SEED_PARTS,
      info: { name: "txSeedName", role: "txSeedRole", desc: "txSeedDesc" },
      emptyText: "Сохти тухм",
      emptyDesc: "Қисми тухмро пахш кунед — ном ва вазифаи он нишон дода мешавад."
    });

    bindSlider("txWater", "txWaterVal", WATER_NAMES);
    bindSlider("txTemp",  "txTempVal",  TEMP_NAMES);
    bindSlider("txLight", "txLightVal", ["торик", "равшан"]);

    $("txDayBtn").onclick = () => { global.OBAudio.unlock(); global.OBAudio.click(); nextDay(); };
    $("txResetBtn").onclick = () => { global.OBAudio.click(); reset(state.diff); };
    $("txQuizBtn").onclick = () => { global.OBAudio.click(); startQuiz(); };
    $("txModeExp").onclick = () => { global.OBAudio.click(); showExp(true); };
    $("txModeSeed").onclick = () => { global.OBAudio.click(); showExp(false); };

    const exp = (global.OBStorage.getParams() || {}).exp;
    if(exp === "seed") showExp(false);

    shell = global.OBLabShell.init({
      gameId: "tuxm-sabzish",
      title: "Сабзиши тухм",
      emoji: "🌱",
      minGrade: 1, maxGrade: 9,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
