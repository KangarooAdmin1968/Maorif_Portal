(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let state = {
    profile: global.OFStorage.load(),
    tab: "games",
    filter: "all", // "all" | "grade" | "fav"
    diff: "easy",  // "easy" | "med" | "hard"
    mentorOffset: 0
  };

  function applyTheme(){
    const theme = global.OFCatalog.themeForGrade(state.profile.selectedGrade);
    document.body.classList.remove("theme-junior", "theme-middle", "theme-senior");
    document.body.classList.add(theme);
  }

  function renderStats(){
    const p = state.profile;
    $("statScore").textContent = p.totalScore || 0;
    $("statStars").textContent = p.totalStars || 0;
    $("statPlayed").textContent = p.totalSessions || 0;
    $("statBadges").textContent = (p.achievements || []).length + " / " + global.OFRewards.ACHIEVEMENTS.length;
    $("soundToggleBtn").textContent = p.sound !== false ? "🔊 Садо: фаъол" : "🔇 Садо: хомӯш";
  }

  function renderGroupsAndGrades(){
    const curGrade = state.profile.selectedGrade || 7;
    const curGroupId = global.OFCatalog.groupForGrade(curGrade);

    const gBox = $("groupsGrid");
    gBox.innerHTML = "";
    for(const grp of global.OFCatalog.GRADE_GROUPS){
      const btn = document.createElement("button");
      btn.className = "om-group-card" + (grp.id === curGroupId ? " active" : "");
      btn.innerHTML = `
        <div class="om-group-badge">${grp.badge}</div>
        <div class="om-group-name">${grp.title}</div>
        <div class="om-group-sub">${grp.subtitle}</div>
      `;
      btn.onclick = () => {
        global.OFAudio.click();
        state.profile.selectedGrade = global.PlatformBridge.setGrade(grp.grades[0]);
        applyTheme();
        renderAll();
      };
      gBox.appendChild(btn);
    }

    const rBox = $("gradesRow");
    rBox.innerHTML = `<span class="om-grade-lbl">Интихоби синф:</span>`;
    for(let g=1; g<=11; g++){
      const b = document.createElement("button");
      b.className = "om-grade-btn" + (g === curGrade ? " active" : "");
      b.textContent = g;
      b.onclick = () => {
        global.OFAudio.click();
        state.profile.selectedGrade = global.PlatformBridge.setGrade(g);
        applyTheme();
        renderAll();
      };
      rBox.appendChild(b);
    }

    const activeGrp = global.OFCatalog.GRADE_GROUPS.find(x => x.id === curGroupId);
    $("topicsTitle").textContent = `Мавзӯъҳои таълимии ${activeGrp.title} (Синфи ${curGrade}):`;
    const tList = $("topicsList");
    tList.innerHTML = "";
    activeGrp.topics.forEach(t => {
      const span = document.createElement("span");
      span.className = "om-topic-chip";
      span.textContent = t;
      tList.appendChild(span);
    });
  }

  function gameUrl(game){
    const q = new URLSearchParams({
      grade: String(state.profile.selectedGrade || 7),
      diff: state.diff,
      sound: state.profile.sound !== false ? "1" : "0"
    });
    return global.OFPath(`labs/${game.folder}/index.html?${q.toString()}`);
  }

  function renderGames(){
    const box = $("gamesGrid");
    box.innerHTML = "";
    const curGrade = state.profile.selectedGrade || 7;
    const favs = state.profile.favorites || [];

    let list = global.OFCatalog.MODULES.slice();
    if(state.filter === "grade"){
      list = list.filter(g => curGrade >= g.minGrade && curGrade <= g.maxGrade);
    } else if(state.filter === "fav"){
      list = list.filter(g => favs.includes(g.id));
    }

    if(!list.length){
      box.innerHTML = `<div class="om-empty">Дар ин бахш чизе ёфт нашуд. Модулҳои дилхоҳро бо ❤️ қайд кунед!</div>`;
      return;
    }

    for(const g of list){
      const st = state.profile.games[g.id];
      const isFav = favs.includes(g.id);
      const starsStr = st && st.bestStars ? "⭐".repeat(st.bestStars) : "☆ ☆ ☆";
      const bestStr = st ? `Рекорд: ${st.bestScore}` : "Нав";

      const card = document.createElement("article");
      card.className = "om-game-card" + (g.ready ? "" : " om-soon-card");
      const action = g.ready
        ? `<a class="om-btn om-btn-primary om-play-btn" href="${gameUrl(g)}">Оғоз кардан ▶</a>`
        : `<button class="om-btn om-play-btn" disabled style="opacity:.55;justify-content:center;">Ба зудӣ 🔜</button>`;
      card.innerHTML = `
        <button class="om-fav-btn" title="Ба дӯстдоштаҳо">${isFav ? "❤️" : "🤍"}</button>
        <div class="om-card-top">
          <div class="om-card-icon">${g.icon}</div>
          <div style="padding-right:28px;">
            <div class="om-card-num">${g.ready ? "Озмоишгоҳ" : "Қисми"} ${g.num} • Синфҳои ${g.minGrade}–${g.maxGrade}</div>
            <h3 class="om-card-title">${g.title}</h3>
            <p class="om-card-desc">${g.desc}</p>
          </div>
        </div>
        <div class="om-card-meta">
          <span>${starsStr}</span>
          <span>${bestStr}</span>
        </div>
        ${action}
      `;
      card.querySelector(".om-fav-btn").onclick = e => {
        e.preventDefault();
        global.OFAudio.click();
        state.profile.favorites = global.PlatformBridge.toggleFavorite(g.id);
        renderGames();
      };
      box.appendChild(card);
    }
  }

  function renderResultsAndRecords(){
    const hist = state.profile.history || [];
    const rBox = $("resultsBody");
    if(!hist.length){
      rBox.innerHTML = `<tr><td colspan="7" class="om-empty">Ҳанӯз ягон таҷриба анҷом наёфтааст. Озмоишгоҳи аввалинро оғоз кунед!</td></tr>`;
    } else {
      const diffNames = { easy: "Осон", med: "Миёна", hard: "Душвор" };
      rBox.innerHTML = hist.map(h => `
        <tr>
          <td><strong>${h.gameTitle}</strong></td>
          <td>Синфи ${h.grade}</td>
          <td>${diffNames[h.diff] || h.diff}</td>
          <td>${h.correct} / ${h.total} (${h.accuracy}%)</td>
          <td><strong>${h.score}</strong></td>
          <td>${"⭐".repeat(h.stars || 0) || "—"}</td>
          <td>${h.seconds} сон.</td>
        </tr>
      `).join("");
    }

    const recBox = $("recordsBody");
    const entries = global.OFCatalog.MODULES.map(g => {
      const s = state.profile.games[g.id];
      return { g, s };
    });
    recBox.innerHTML = entries.map(({ g, s }) => `
      <tr>
        <td>${g.emoji} <strong>${g.title}</strong></td>
        <td>${s ? s.plays : 0}</td>
        <td><strong>${s ? s.bestScore : 0}</strong></td>
        <td>${s ? s.bestAccuracy + "%" : "—"}</td>
        <td>${s && s.bestStars ? "⭐".repeat(s.bestStars) : "—"}</td>
      </tr>
    `).join("");
  }

  function renderAchievements(){
    const box = $("achGrid");
    const unlocked = state.profile.achievements || [];
    box.innerHTML = global.OFRewards.ACHIEVEMENTS.map(a => {
      const ok = unlocked.includes(a.id);
      return `
        <div class="om-ach-card ${ok ? "unlocked" : "locked"}">
          <div class="om-ach-ico">${a.icon}</div>
          <div>
            <div style="font-weight:800;font-size:15px;">${a.title}</div>
            <div style="font-size:12.5px;color:var(--om-muted);">${a.desc}</div>
            <div style="font-size:11px;font-weight:800;margin-top:4px;color:${ok ? "var(--om-success)" : "var(--om-muted)"};">
              ${ok ? "✓ Ба даст омад" : "Кушода нашудааст"}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderFormulas(){
    const box = $("formulaGrid");
    if(!box || !global.OFFormulas) return;
    const topics = {};
    global.OFFormulas.FORMULAS.forEach(f => {
      (topics[f.topic] = topics[f.topic] || []).push(f);
    });
    box.innerHTML = Object.keys(topics).map(tp => `
      <div class="om-formula-group">
        <div class="om-formula-topic">${tp}</div>
        ${topics[tp].map(f => `
          <div class="om-formula-card">
            <div class="om-formula-main">${f.formula}</div>
            <div class="om-formula-name">${f.name}</div>
            <div class="om-formula-vars">${f.vars}</div>
          </div>
        `).join("")}
      </div>
    `).join("");
  }

  function switchTab(tabId){
    state.tab = tabId;
    document.querySelectorAll(".om-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".om-panel").forEach(p => p.classList.toggle("active", p.id === "panel-" + tabId));
  }

  function renderMentorMessage(){
    if(!global.OFMessages || !$("mentorMsgText")) return;
    const item = global.OFMessages.getMessage(state.mentorOffset);
    $("mentorMsgText").textContent = `«${item.text}»`;
  }

  function renderAll(){
    applyTheme();
    renderStats();
    renderMentorMessage();
    renderGroupsAndGrades();
    renderGames();
    renderResultsAndRecords();
    renderAchievements();
    renderFormulas();
  }

  function init(){
    global.OFAudio.setEnabled(state.profile.sound !== false);

    $("soundToggleBtn").onclick = () => {
      state.profile.sound = global.PlatformBridge.setSound(state.profile.sound === false);
      global.OFAudio.click();
      renderStats();
      renderGames();
    };

    $("guideShortcutBtn").onclick = () => {
      global.OFAudio.click();
      switchTab("guide");
      $("panel-guide").scrollIntoView({ behavior: "smooth", block: "start" });
    };

    if($("mentorNextBtn")){
      $("mentorNextBtn").onclick = () => {
        global.OFAudio.click();
        state.mentorOffset = (state.mentorOffset + 1) % (global.OFMessages ? global.OFMessages.MESSAGES.length : 1);
        renderMentorMessage();
      };
    }

    document.querySelectorAll(".om-tab").forEach(b => {
      b.onclick = () => {
        global.OFAudio.click();
        switchTab(b.dataset.tab);
      };
    });

    document.querySelectorAll("[data-filter]").forEach(b => {
      b.onclick = () => {
        global.OFAudio.click();
        state.filter = b.dataset.filter;
        document.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("active", x.dataset.filter === state.filter));
        renderGames();
      };
    });

    document.querySelectorAll("[data-diff]").forEach(b => {
      b.onclick = () => {
        global.OFAudio.click();
        state.diff = b.dataset.diff;
        document.querySelectorAll("[data-diff]").forEach(x => x.classList.toggle("active", x.dataset.diff === state.diff));
        renderGames();
      };
    });

    renderAll();
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
