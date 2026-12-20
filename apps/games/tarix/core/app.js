(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let state = {
    profile: global.OTStorage.load(),
    tab: "games",
    filter: "all",   // "all" | "grade" | "fav"
    cat: "all",      // категорияи фаъол
    query: "",       // ҷустуҷӯ
    diff: "easy",    // "easy" | "med" | "hard"
    mentorOffset: 0
  };

  function applyTheme(){
    const theme = global.OTCatalog.themeForGrade(state.profile.selectedGrade);
    document.body.classList.remove("theme-junior", "theme-middle", "theme-senior");
    document.body.classList.add(theme);
  }

  function renderStats(){
    const p = state.profile;
    $("statScore").textContent = p.totalScore || 0;
    $("statStars").textContent = p.totalStars || 0;
    $("statPlayed").textContent = p.totalSessions || 0;
    $("statBadges").textContent = (p.achievements || []).length + " / " + global.OTRewards.ACHIEVEMENTS.length;
    $("soundToggleBtn").textContent = p.sound !== false ? "🔊 Садо: фаъол" : "🔇 Садо: хомӯш";
  }

  function renderGroupsAndGrades(){
    const curGrade = state.profile.selectedGrade || 5;
    const curGroupId = global.OTCatalog.groupForGrade(curGrade);

    const gBox = $("groupsGrid");
    gBox.innerHTML = "";
    for(const grp of global.OTCatalog.GRADE_GROUPS){
      const btn = document.createElement("button");
      btn.className = "ot-group-card" + (grp.id === curGroupId ? " active" : "");
      btn.innerHTML = `
        <div class="ot-group-badge">${grp.badge}</div>
        <div class="ot-group-name">${grp.title}</div>
        <div class="ot-group-sub">${grp.subtitle}</div>
      `;
      btn.onclick = () => {
        global.OTAudio.click();
        state.profile.selectedGrade = global.PlatformBridge.setGrade(grp.grades[0]);
        applyTheme();
        renderAll();
      };
      gBox.appendChild(btn);
    }

    const rBox = $("gradesRow");
    rBox.innerHTML = `<span class="ot-grade-lbl">Интихоби синф:</span>`;
    for(let g = 1; g <= 11; g++){
      const b = document.createElement("button");
      b.className = "ot-grade-btn" + (g === curGrade ? " active" : "");
      b.textContent = g;
      b.onclick = () => {
        global.OTAudio.click();
        state.profile.selectedGrade = global.PlatformBridge.setGrade(g);
        applyTheme();
        renderAll();
      };
      rBox.appendChild(b);
    }

    const activeGrp = global.OTCatalog.GRADE_GROUPS.find(x => x.id === curGroupId);
    $("topicsTitle").textContent = `Мавзӯъҳои таълимии ${activeGrp.title} (Синфи ${curGrade}):`;
    const tList = $("topicsList");
    tList.innerHTML = "";
    activeGrp.topics.forEach(t => {
      const span = document.createElement("span");
      span.className = "ot-topic-chip";
      span.textContent = t;
      tList.appendChild(span);
    });
  }

  function modUrl(m, extra){
    const q = new URLSearchParams({
      grade: String(state.profile.selectedGrade || 5),
      diff: state.diff,
      sound: state.profile.sound !== false ? "1" : "0"
    });
    if(extra) q.set("exp", extra);
    return `modules/${m.folder}/index.html?${q.toString()}`;
  }

  function catLabel(catId){
    const c = global.OTCatalog.CATEGORIES.find(x => x.id === catId);
    return c ? c.emoji + " " + c.label : catId;
  }

  function renderCats(){
    const box = $("catsRow");
    box.innerHTML = "";
    for(const c of global.OTCatalog.CATEGORIES){
      const n = c.id === "all" ? global.OTCatalog.MODULES.length
        : global.OTCatalog.MODULES.filter(m => m.cat === c.id).length;
      if(c.id !== "all" && !n) continue;
      const b = document.createElement("button");
      b.className = "ot-cat-chip" + (state.cat === c.id ? " active" : "");
      b.textContent = `${c.emoji} ${c.label} (${n})`;
      b.onclick = () => {
        global.OTAudio.click();
        state.cat = c.id;
        renderCats();
        renderGames();
      };
      box.appendChild(b);
    }
  }

  function moduleMatches(m){
    if(state.cat !== "all" && m.cat !== state.cat) return false;
    const q = state.query.trim().toLowerCase();
    if(q){
      const hay = (m.title + " " + m.desc + " " + (m.keys || "")).toLowerCase();
      if(!hay.includes(q)) return false;
    }
    const curGrade = state.profile.selectedGrade || 5;
    if(state.filter === "grade" && !(curGrade >= m.minGrade && curGrade <= m.maxGrade)) return false;
    if(state.filter === "fav" && !(state.profile.favorites || []).includes(m.id)) return false;
    return true;
  }

  function renderGames(){
    const box = $("gamesGrid");
    box.innerHTML = "";
    const curGrade = state.profile.selectedGrade || 5;
    const favs = state.profile.favorites || [];

    const list = global.OTCatalog.MODULES.filter(moduleMatches);

    if(!list.length){
      box.innerHTML = `<div class="ot-empty">Дар ин бахш чизе ёфт нашуд. Ҷустуҷӯро иваз кунед ё модулҳоро бо ❤️ қайд намоед!</div>`;
      return;
    }

    for(const m of list){
      const st = state.profile.games[m.id];
      const isFav = favs.includes(m.id);
      const hot = st && st.plays >= 2;
      const starsStr = st && st.bestStars ? "⭐".repeat(st.bestStars) : "☆ ☆ ☆";
      const bestStr = st ? `Рекорд: ${st.bestScore}` : "Нав";

      const card = document.createElement("article");
      card.className = "ot-game-card";
      card.innerHTML = `
        ${m.isNew ? `<div class="ot-badge-new">НАВ</div>` : ""}
        <button class="ot-fav-btn" title="Ба дӯстдоштаҳо">${isFav ? "❤️" : "🤍"}</button>
        <div class="ot-card-top">
          <div class="ot-card-icon">${m.icon}</div>
          <div style="padding-right:28px;">
            <div class="ot-card-num">${catLabel(m.cat)} • Синфҳои ${m.minGrade}–${m.maxGrade}</div>
            <h3 class="ot-card-title">${m.title}</h3>
            <p class="ot-card-desc">${m.desc}</p>
          </div>
        </div>
        <div class="ot-card-meta">
          <span>${starsStr} ${hot ? `<span class="ot-badge-hot">🔥 Машҳур</span>` : ""}</span>
          <span>${bestStr}</span>
        </div>
        <a class="ot-btn ot-btn-primary ot-play-btn" href="${modUrl(m)}">Оғоз кун ▶</a>
      `;
      card.querySelector(".ot-fav-btn").onclick = e => {
        e.preventDefault();
        global.OTAudio.click();
        state.profile.favorites = global.PlatformBridge.toggleFavorite(m.id);
        renderGames();
      };
      box.appendChild(card);
    }
  }

  function renderLabs(){
    const box = $("labGrid");
    box.innerHTML = "";
    for(const lab of global.OTCatalog.LABS){
      const mod = global.OTCatalog.moduleByFolder(lab.mod);
      if(!mod) continue;
      const a = document.createElement("a");
      a.className = "ot-lab-card";
      a.href = modUrl(mod, lab.exp);
      a.innerHTML = `
        <div class="ot-lab-ico">${lab.emoji}</div>
        <div>
          <div class="ot-lab-num">Таҷрибаи ${lab.num} • Синфҳои ${lab.minGrade}–${lab.maxGrade}</div>
          <div class="ot-lab-title">${lab.title}</div>
          <div class="ot-lab-goal"><strong>Мақсад:</strong> ${lab.goal}</div>
        </div>
      `;
      box.appendChild(a);
    }
  }

  function renderAtlas(){
    const box = $("atlasGrid");
    box.innerHTML = "";
    for(const a of global.OTCatalog.ATLAS){
      const mod = global.OTCatalog.moduleByFolder(a.mod);
      if(!mod) continue;
      const el = document.createElement("a");
      el.className = "ot-lab-card";
      el.href = modUrl(mod, a.exp);
      el.innerHTML = `
        <div class="ot-lab-ico">${a.emoji}</div>
        <div>
          <div class="ot-lab-num">Атлас</div>
          <div class="ot-lab-title">${a.title}</div>
          <div class="ot-lab-goal">${a.sub}</div>
        </div>
      `;
      box.appendChild(el);
    }
  }

  function renderTests(){
    const box = $("testGrid");
    box.innerHTML = "";
    const mod = global.OTCatalog.moduleByFolder("15-testho");
    for(const t of global.OTCatalog.TESTS){
      const el = document.createElement("a");
      el.className = "ot-lab-card";
      const q = new URLSearchParams({
        grade: String(state.profile.selectedGrade || 5),
        diff: state.diff,
        sound: state.profile.sound !== false ? "1" : "0",
        topic: t.topic
      });
      el.href = `modules/15-testho/index.html?${q.toString()}`;
      el.innerHTML = `
        <div class="ot-lab-ico">${t.emoji}</div>
        <div>
          <div class="ot-lab-num">Тест</div>
          <div class="ot-lab-title">${t.title}</div>
          <div class="ot-lab-goal">${t.desc}</div>
        </div>
      `;
      box.appendChild(el);
    }
  }

  function renderFun(){
    const box = $("funGrid");
    box.innerHTML = "";
    const curGrade = state.profile.selectedGrade || 5;
    for(const g of global.OTCatalog.MINIGAMES){
      const el = document.createElement("a");
      el.className = "ot-lab-card";
      if(g.mod){
        const mod = global.OTCatalog.moduleByFolder(g.mod);
        el.href = modUrl(mod, g.exp || "chain");
      } else {
        const q = new URLSearchParams({
          grade: String(curGrade),
          diff: state.diff,
          sound: state.profile.sound !== false ? "1" : "0",
          g: g.g
        });
        el.href = `modules/16-boziho/index.html?${q.toString()}`;
      }
      el.innerHTML = `
        <div class="ot-lab-ico">${g.emoji}</div>
        <div>
          <div class="ot-lab-num">Бозӣ • аз синфи ${g.minGrade}</div>
          <div class="ot-lab-title">${g.title}</div>
          <div class="ot-lab-goal">${g.desc}</div>
        </div>
      `;
      box.appendChild(el);
    }
  }

  function renderResultsAndRecords(){
    const hist = state.profile.history || [];
    const rBox = $("resultsBody");
    if(!hist.length){
      rBox.innerHTML = `<tr><td colspan="7" class="ot-empty">Ҳанӯз ягон модул анҷом наёфтааст. Машқи аввалинро оғоз кунед!</td></tr>`;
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
    const entries = global.OTCatalog.MODULES.map(m => {
      const s = state.profile.games[m.id];
      return { m, s };
    });
    recBox.innerHTML = entries.map(({ m, s }) => `
      <tr>
        <td>${m.emoji} <strong>${m.title}</strong></td>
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
    box.innerHTML = global.OTRewards.ACHIEVEMENTS.map(a => {
      const ok = unlocked.includes(a.id);
      return `
        <div class="ot-ach-card ${ok ? "unlocked" : "locked"}">
          <div class="ot-ach-ico">${a.icon}</div>
          <div>
            <div style="font-weight:800;font-size:15px;">${a.title}</div>
            <div style="font-size:12.5px;color:var(--ot-muted);">${a.desc}</div>
            <div style="font-size:11px;font-weight:800;margin-top:4px;color:${ok ? "var(--ot-success)" : "var(--ot-muted)"};">
              ${ok ? "✓ Ба даст омад" : "Кушода нашудааст"}
            </div>
          </div>
        </div>
      `;
    }).join("");
  }

  function renderGlossary(){
    const box = $("glossGrid");
    box.innerHTML = global.OTGlossary.GLOSSARY.map(grp => `
      <div class="ot-gloss-group">
        <div class="ot-gloss-topic">${grp.group}</div>
        ${grp.items.map(it => `
          <div class="ot-gloss-card">
            <div class="ot-gloss-term">${it.t}</div>
            <div class="ot-gloss-def">${it.f}</div>
          </div>
        `).join("")}
      </div>
    `).join("");
  }

  function switchTab(tabId){
    state.tab = tabId;
    document.querySelectorAll(".ot-tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tabId));
    document.querySelectorAll(".ot-panel").forEach(p => p.classList.toggle("active", p.id === "panel-" + tabId));
  }

  function renderMentorMessage(){
    if(!global.OTMessages || !$("mentorMsgText")) return;
    const item = global.OTMessages.getMessage(state.mentorOffset);
    $("mentorMsgText").textContent = `«${item.text}»`;
  }

  function renderAll(){
    applyTheme();
    renderStats();
    renderGroupsAndGrades();
    renderCats();
    renderGames();
    renderLabs();
    renderAtlas();
    renderTests();
    renderFun();
    renderResultsAndRecords();
    renderAchievements();
    renderGlossary();
    renderMentorMessage();
  }

  document.addEventListener("DOMContentLoaded", () => {
    // Табҳо
    document.querySelectorAll(".ot-tab").forEach(b => {
      b.onclick = () => { global.OTAudio.click(); switchTab(b.dataset.tab); };
    });
    // Филтрҳо
    document.querySelectorAll("[data-filter]").forEach(b => {
      b.onclick = () => {
        global.OTAudio.click();
        state.filter = b.dataset.filter;
        document.querySelectorAll("[data-filter]").forEach(x => x.classList.toggle("active", x === b));
        renderGames();
      };
    });
    document.querySelectorAll("[data-diff]").forEach(b => {
      b.onclick = () => {
        global.OTAudio.click();
        state.diff = b.dataset.diff;
        document.querySelectorAll("[data-diff]").forEach(x => x.classList.toggle("active", x === b));
      };
    });
    // Ҷустуҷӯ
    $("searchInput").addEventListener("input", e => {
      state.query = e.target.value;
      renderGames();
    });
    // Садо ва дастур
    $("soundToggleBtn").onclick = () => {
      const on = global.PlatformBridge.setSound(!global.OTAudio.isEnabled());
      state.profile.sound = on;
      renderStats();
      if(on) global.OTAudio.click();
    };
    $("guideShortcutBtn").onclick = () => { global.OTAudio.click(); switchTab("guide"); };
    $("mentorNextBtn").onclick = () => {
      global.OTAudio.click();
      state.mentorOffset++;
      renderMentorMessage();
    };

    global.OTAudio.setEnabled(state.profile.sound !== false);
    renderAll();
  });
})(window);
