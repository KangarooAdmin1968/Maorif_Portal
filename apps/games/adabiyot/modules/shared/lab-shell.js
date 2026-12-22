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
      const th = global.OACatalog.themeForGrade(grade);
      document.body.classList.remove("theme-junior", "theme-middle", "theme-senior");
      document.body.classList.add(th);
    }
    applyTheme();

    const mount = document.getElementById("oasShellTop");
    const homeHref = (global.OA_CONFIG && global.OA_CONFIG.homeUrl)
      ? global.OA_CONFIG.homeUrl
      : (global.OA_CONFIG && global.OA_CONFIG.basePath && global.OA_CONFIG.basePath !== "./"
          ? global.OAPath("index.html")
          : "../../index.html");

    let gradeOpts = "";
    const minG = opts.minGrade || 1, maxG = opts.maxGrade || 11;
    for(let g = minG; g <= maxG; g++){
      gradeOpts += `<option value="${g}" ${g===grade?"selected":""}>Синфи ${g}</option>`;
    }

    mount.innerHTML = `
      <div class="oas-topbar">
        <div class="oas-left">
          <a class="oas-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
          <div class="oas-title">${opts.emoji || "🧬"} ${opts.title}</div>
        </div>
        <div class="oas-controls">
          <select class="oas-select" id="otsGradeSel" title="Интихоби синф">${gradeOpts}</select>
          <div class="oas-diff-wrap" id="otsDiffWrap">
            <button class="oas-diff ${diff==="easy"?"active":""}" data-d="easy">Осон</button>
            <button class="oas-diff ${diff==="med"?"active":""}" data-d="med">Миёна</button>
            <button class="oas-diff ${diff==="hard"?"active":""}" data-d="hard">Душвор</button>
          </div>
          <button class="oas-btn" id="otsSoundBtn" title="Садо">${ctx.sound ? "🔊" : "🔇"}</button>
          <button class="oas-btn" id="otsPauseBtn" title="Таваққуф">⏸</button>
          <button class="oas-btn" id="otsRestartBtn" title="Аз нав">🔄</button>
        </div>
      </div>
    `;

    // Модали натиҷаи ниҳоӣ ва таваққуф
    const modal = document.createElement("div");
    modal.className = "oas-modal hidden";
    modal.id = "otsModal";
    modal.innerHTML = `<div class="oas-modal-box" id="otsModalBox"></div>`;
    document.body.appendChild(modal);

    document.getElementById("otsGradeSel").onchange = e => {
      global.OAAudio.click();
      grade = Number(e.target.value);
      global.PlatformBridge.setGrade(grade);
      applyTheme();
      restart();
    };

    document.querySelectorAll("#otsDiffWrap .oas-diff").forEach(b => {
      b.onclick = () => {
        global.OAAudio.click();
        diff = b.dataset.d;
        document.querySelectorAll("#otsDiffWrap .oas-diff").forEach(x => x.classList.toggle("active", x.dataset.d === diff));
        restart();
      };
    });

    document.getElementById("otsSoundBtn").onclick = () => {
      const on = global.PlatformBridge.setSound(!global.OAAudio.isEnabled());
      document.getElementById("otsSoundBtn").textContent = on ? "🔊" : "🔇";
      if(on) global.OAAudio.click();
    };

    document.getElementById("otsPauseBtn").onclick = () => {
      if(!paused){
        paused = true;
        pauseBegin = Date.now();
        if(opts.onPause) opts.onPause(true);
        showPause();
      } else {
        resume();
      }
    };

    document.getElementById("otsRestartBtn").onclick = () => {
      global.OAAudio.click();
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
      const box = document.getElementById("otsModalBox");
      box.innerHTML = `
        <div style="font-size:44px;">⏸</div>
        <h2 style="margin:6px 0;">Таваққуф</h2>
        <p style="color:var(--oas-muted);margin-bottom:16px;">Вақте омода шудӣ, корро идома деҳ!</p>
        <div class="oas-modal-actions">
          <button class="oas-primary-btn" id="otsResumeBtn">Идома додан ▶</button>
          <a class="oas-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("otsResumeBtn").onclick = () => { global.OAAudio.click(); resume(); };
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
        ? `<div class="oas-ach-new">🎖️ Дастоварди нав: ${saved.newAchievements.map(a => a.icon + " " + a.title).join(", ")}</div>`
        : "";

      const box = document.getElementById("otsModalBox");
      box.innerHTML = `
        <div style="font-size:46px;">${e.won ? saved.medal.icon : "🌱"}</div>
        <h2 style="margin:4px 0;">${e.won ? "Офарин! Анҷом ёфт!" : "Кӯшиши хуб!"}</h2>
        <div class="oas-stars">${starsHtml}</div>
        <div style="font-size:13px;font-weight:700;color:var(--oas-muted);margin-bottom:6px;">${saved.medal.name}</div>
        <div class="oas-res-grid">
          <div class="oas-res-item">Шумораи саволҳо<strong>${e.total}</strong></div>
          <div class="oas-res-item">Фоизи дурустӣ<strong>${e.accuracy}%</strong></div>
          <div class="oas-res-item">Ҷавобҳои дуруст<strong style="color:var(--oas-good);">${e.correct}</strong></div>
          <div class="oas-res-item">Ҷавобҳои нодуруст<strong style="color:var(--oas-bad);">${e.wrong}</strong></div>
          <div class="oas-res-item">Холҳои гирифташуда<strong>${e.score}</strong></div>
          <div class="oas-res-item">Вақти сарфшуда<strong>${e.seconds} сония</strong></div>
        </div>
        ${achHtml}
        <div class="oas-tip-box">💡 Тавсия: ${saved.recommendation}</div>
        <div class="oas-modal-actions">
          <button class="oas-primary-btn" id="otsPlayAgainBtn">Дубора 🔄</button>
          <a class="oas-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("otsPlayAgainBtn").onclick = () => { global.OAAudio.click(); restart(); };
    }

    return {
      ctx,
      getState: () => ({ grade, diff, paused }),
      elapsedSeconds,
      finish,
      restart
    };
  }

  global.OALabShell = { init };
})(window);
