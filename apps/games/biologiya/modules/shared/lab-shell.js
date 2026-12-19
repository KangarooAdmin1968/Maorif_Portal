(function(global){
  "use strict";

  function init(opts){
    const ctx = global.PlatformBridge.getContext();
    let grade = Math.min(opts.maxGrade || 11, Math.max(opts.minGrade || 1, ctx.grade));
    let diff = ctx.diff || "easy";
    let paused = false;
    let startTime = Date.now();
    let pausedAccum = 0;
    let pauseBegin = 0;

    function applyTheme(){
      const th = global.OBCatalog.themeForGrade(grade);
      document.body.classList.remove("theme-junior", "theme-middle", "theme-senior");
      document.body.classList.add(th);
    }
    applyTheme();

    const mount = document.getElementById("obsShellTop");
    const homeHref = (global.OB_CONFIG && global.OB_CONFIG.homeUrl)
      ? global.OB_CONFIG.homeUrl
      : (global.OB_CONFIG && global.OB_CONFIG.basePath && global.OB_CONFIG.basePath !== "./"
          ? global.OBPath("index.html")
          : "../../index.html");

    let gradeOpts = "";
    const minG = opts.minGrade || 1, maxG = opts.maxGrade || 11;
    for(let g = minG; g <= maxG; g++){
      gradeOpts += `<option value="${g}" ${g===grade?"selected":""}>Синфи ${g}</option>`;
    }

    mount.innerHTML = `
      <div class="obs-topbar">
        <div class="obs-left">
          <a class="obs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
          <div class="obs-title">${opts.emoji || "🧬"} ${opts.title}</div>
        </div>
        <div class="obs-controls">
          <select class="obs-select" id="obsGradeSel" title="Интихоби синф">${gradeOpts}</select>
          <div class="obs-diff-wrap" id="obsDiffWrap">
            <button class="obs-diff ${diff==="easy"?"active":""}" data-d="easy">Осон</button>
            <button class="obs-diff ${diff==="med"?"active":""}" data-d="med">Миёна</button>
            <button class="obs-diff ${diff==="hard"?"active":""}" data-d="hard">Душвор</button>
          </div>
          <button class="obs-btn" id="obsSoundBtn" title="Садо">${ctx.sound ? "🔊" : "🔇"}</button>
          <button class="obs-btn" id="obsPauseBtn" title="Таваққуф">⏸</button>
          <button class="obs-btn" id="obsRestartBtn" title="Аз нав">🔄</button>
        </div>
      </div>
    `;

    // Модали натиҷаи ниҳоӣ ва таваққуф
    const modal = document.createElement("div");
    modal.className = "obs-modal hidden";
    modal.id = "obsModal";
    modal.innerHTML = `<div class="obs-modal-box" id="obsModalBox"></div>`;
    document.body.appendChild(modal);

    document.getElementById("obsGradeSel").onchange = e => {
      global.OBAudio.click();
      grade = Number(e.target.value);
      global.PlatformBridge.setGrade(grade);
      applyTheme();
      restart();
    };

    document.querySelectorAll("#obsDiffWrap .obs-diff").forEach(b => {
      b.onclick = () => {
        global.OBAudio.click();
        diff = b.dataset.d;
        document.querySelectorAll("#obsDiffWrap .obs-diff").forEach(x => x.classList.toggle("active", x.dataset.d === diff));
        restart();
      };
    });

    document.getElementById("obsSoundBtn").onclick = () => {
      const on = global.PlatformBridge.setSound(!global.OBAudio.isEnabled());
      document.getElementById("obsSoundBtn").textContent = on ? "🔊" : "🔇";
      if(on) global.OBAudio.click();
    };

    document.getElementById("obsPauseBtn").onclick = () => {
      if(!paused){
        paused = true;
        pauseBegin = Date.now();
        if(opts.onPause) opts.onPause(true);
        showPause();
      } else {
        resume();
      }
    };

    document.getElementById("obsRestartBtn").onclick = () => {
      global.OBAudio.click();
      restart();
    };

    function resume(){
      if(!paused) return;
      paused = false;
      pausedAccum += (Date.now() - pauseBegin);
      modal.classList.add("hidden");
      if(opts.onPause) opts.onPause(false);
    }

    function showPause(){
      const box = document.getElementById("obsModalBox");
      box.innerHTML = `
        <div style="font-size:44px;">⏸</div>
        <h2 style="margin:6px 0;">Таваққуф</h2>
        <p style="color:var(--obs-muted);margin-bottom:16px;">Вақте омода шудӣ, корро идома деҳ!</p>
        <div class="obs-modal-actions">
          <button class="obs-primary-btn" id="obsResumeBtn">Идома додан ▶</button>
          <a class="obs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("obsResumeBtn").onclick = () => { global.OBAudio.click(); resume(); };
    }

    function restart(){
      paused = false;
      pausedAccum = 0;
      startTime = Date.now();
      modal.classList.add("hidden");
      if(opts.onStart) opts.onStart({ grade, diff });
    }

    function elapsedSeconds(){
      const now = paused ? pauseBegin : Date.now();
      return Math.max(1, Math.round((now - startTime - pausedAccum) / 1000));
    }

    function finish(stats){
      const seconds = stats.seconds || elapsedSeconds();
      const saved = global.PlatformBridge.saveResult({
        gameId: opts.gameId,
        gameTitle: opts.title,
        grade,
        topic: stats.topic || "",
        diff,
        total: stats.total,
        correct: stats.correct,
        wrong: stats.wrong,
        score: stats.score,
        won: stats.won !== false,
        seconds,
        tip: stats.tip || ""
      });

      const e = saved.entry;
      const starsHtml = "⭐".repeat(e.stars) + "☆".repeat(3 - e.stars);
      const achHtml = saved.newAchievements.length
        ? `<div class="obs-ach-new">🎖️ Дастоварди нав: ${saved.newAchievements.map(a => a.icon + " " + a.title).join(", ")}</div>`
        : "";

      const box = document.getElementById("obsModalBox");
      box.innerHTML = `
        <div style="font-size:46px;">${e.won ? saved.medal.icon : "🌱"}</div>
        <h2 style="margin:4px 0;">${e.won ? "Офарин! Анҷом ёфт!" : "Кӯшиши хуб!"}</h2>
        <div class="obs-stars">${starsHtml}</div>
        <div style="font-size:13px;font-weight:700;color:var(--obs-muted);margin-bottom:6px;">${saved.medal.name}</div>
        <div class="obs-res-grid">
          <div class="obs-res-item">Шумораи саволҳо<strong>${e.total}</strong></div>
          <div class="obs-res-item">Фоизи дурустӣ<strong>${e.accuracy}%</strong></div>
          <div class="obs-res-item">Ҷавобҳои дуруст<strong style="color:var(--obs-good);">${e.correct}</strong></div>
          <div class="obs-res-item">Ҷавобҳои нодуруст<strong style="color:var(--obs-bad);">${e.wrong}</strong></div>
          <div class="obs-res-item">Холҳои гирифташуда<strong>${e.score}</strong></div>
          <div class="obs-res-item">Вақти сарфшуда<strong>${e.seconds} сония</strong></div>
        </div>
        ${achHtml}
        <div class="obs-tip-box">💡 Тавсия: ${saved.recommendation}</div>
        <div class="obs-modal-actions">
          <button class="obs-primary-btn" id="obsPlayAgainBtn">Дубора 🔄</button>
          <a class="obs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("obsPlayAgainBtn").onclick = () => { global.OBAudio.click(); restart(); };
    }

    return {
      ctx,
      getState: () => ({ grade, diff, paused }),
      elapsedSeconds,
      finish,
      restart
    };
  }

  global.OBLabShell = { init };
})(window);
