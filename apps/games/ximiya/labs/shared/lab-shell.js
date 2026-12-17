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
      const th = global.OXCatalog.themeForGrade(grade);
      document.body.classList.remove("theme-junior", "theme-middle", "theme-senior");
      document.body.classList.add(th);
    }
    applyTheme();

    const mount = document.getElementById("gsShellTop");
    const homeHref = (global.OX_CONFIG && global.OX_CONFIG.homeUrl)
      ? global.OX_CONFIG.homeUrl
      : (global.OX_CONFIG && global.OX_CONFIG.basePath && global.OX_CONFIG.basePath !== "./"
          ? global.OXPath("index.html")
          : "../../index.html");

    let gradeOpts = "";
    const minG = opts.minGrade || 1, maxG = opts.maxGrade || 11;
    for(let g = minG; g <= maxG; g++){
      gradeOpts += `<option value="${g}" ${g===grade?"selected":""}>Синфи ${g}</option>`;
    }

    mount.innerHTML = `
      <div class="gs-topbar">
        <div class="gs-left">
          <a class="gs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
          <div class="gs-title">${opts.emoji || "🧪"} ${opts.title}</div>
        </div>
        <div class="gs-controls">
          <select class="gs-select" id="gsGradeSel" title="Интихоби синф">${gradeOpts}</select>
          <div class="gs-diff-wrap" id="gsDiffWrap">
            <button class="gs-diff ${diff==="easy"?"active":""}" data-d="easy">Осон</button>
            <button class="gs-diff ${diff==="med"?"active":""}" data-d="med">Миёна</button>
            <button class="gs-diff ${diff==="hard"?"active":""}" data-d="hard">Душвор</button>
          </div>
          <button class="gs-btn" id="gsSoundBtn" title="Садо">${ctx.sound ? "🔊" : "🔇"}</button>
          <button class="gs-btn" id="gsPauseBtn" title="Таваққуф">⏸</button>
          <button class="gs-btn" id="gsRestartBtn" title="Аз нав">🔄</button>
        </div>
      </div>
    `;

    // Модали натиҷаи ниҳоӣ ва таваққуф
    const modal = document.createElement("div");
    modal.className = "gs-modal hidden";
    modal.id = "gsModal";
    modal.innerHTML = `<div class="gs-modal-box" id="gsModalBox"></div>`;
    document.body.appendChild(modal);

    document.getElementById("gsGradeSel").onchange = e => {
      global.OXAudio.click();
      grade = Number(e.target.value);
      global.PlatformBridge.setGrade(grade);
      applyTheme();
      restart();
    };

    document.querySelectorAll("#gsDiffWrap .gs-diff").forEach(b => {
      b.onclick = () => {
        global.OXAudio.click();
        diff = b.dataset.d;
        document.querySelectorAll("#gsDiffWrap .gs-diff").forEach(x => x.classList.toggle("active", x.dataset.d === diff));
        restart();
      };
    });

    document.getElementById("gsSoundBtn").onclick = () => {
      const on = global.PlatformBridge.setSound(!global.OXAudio.isEnabled());
      document.getElementById("gsSoundBtn").textContent = on ? "🔊" : "🔇";
      if(on) global.OXAudio.click();
    };

    document.getElementById("gsPauseBtn").onclick = () => {
      if(!paused){
        paused = true;
        pauseBegin = Date.now();
        if(opts.onPause) opts.onPause(true);
        showPause();
      } else {
        resume();
      }
    };

    document.getElementById("gsRestartBtn").onclick = () => {
      global.OXAudio.click();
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
      const box = document.getElementById("gsModalBox");
      box.innerHTML = `
        <div style="font-size:44px;">⏸</div>
        <h2 style="margin:6px 0;">Таҷриба боздошта шуд</h2>
        <p style="color:var(--gs-muted);margin-bottom:16px;">Вақте омода шудӣ, таҷрибаро идома деҳ!</p>
        <div class="gs-modal-actions">
          <button class="gs-primary-btn" id="gsResumeBtn">Идома додан ▶</button>
          <a class="gs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("gsResumeBtn").onclick = () => { global.OXAudio.click(); resume(); };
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
        ? `<div class="gs-ach-new">🎖️ Дастоварди нав: ${saved.newAchievements.map(a => a.icon + " " + a.title).join(", ")}</div>`
        : "";

      const box = document.getElementById("gsModalBox");
      box.innerHTML = `
        <div style="font-size:46px;">${e.won ? saved.medal.icon : "🌱"}</div>
        <h2 style="margin:4px 0;">${e.won ? "Офарин! Таҷриба анҷом ёфт!" : "Кӯшиши хуб!"}</h2>
        <div class="gs-stars">${starsHtml}</div>
        <div style="font-size:13px;font-weight:700;color:var(--gs-muted);margin-bottom:6px;">${saved.medal.name}</div>
        <div class="gs-res-grid">
          <div class="gs-res-item">Шумораи саволҳо<strong>${e.total}</strong></div>
          <div class="gs-res-item">Фоизи дурустӣ<strong>${e.accuracy}%</strong></div>
          <div class="gs-res-item">Ҷавобҳои дуруст<strong style="color:var(--gs-good);">${e.correct}</strong></div>
          <div class="gs-res-item">Ҷавобҳои нодуруст<strong style="color:var(--gs-bad);">${e.wrong}</strong></div>
          <div class="gs-res-item">Холҳои гирифташуда<strong>${e.score}</strong></div>
          <div class="gs-res-item">Вақти сарфшуда<strong>${e.seconds} сония</strong></div>
        </div>
        ${achHtml}
        <div class="gs-tip-box">💡 Тавсия: ${saved.recommendation}</div>
        <div class="gs-modal-actions">
          <button class="gs-primary-btn" id="gsPlayAgainBtn">Таҷрибаи дубора 🔄</button>
          <a class="gs-home" href="${homeHref}">🏠 Саҳифаи асосӣ</a>
        </div>
      `;
      modal.classList.remove("hidden");
      document.getElementById("gsPlayAgainBtn").onclick = () => { global.OXAudio.click(); restart(); };
    }

    return {
      getState: () => ({ grade, diff, paused }),
      elapsedSeconds,
      finish,
      restart
    };
  }

  global.OXLabShell = { init };
})(window);
