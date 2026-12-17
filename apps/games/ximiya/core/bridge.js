(function(global){
  "use strict";

  function getContext(){
    const p = global.OXStorage.load();
    const params = global.OXStorage.getParams();
    const grade = Math.min(11, Math.max(1, Number(params.grade) || p.selectedGrade || 7));
    const diff = ["easy", "med", "fast", "hard"].includes(params.diff) ? params.diff : "easy";
    const sound = params.sound !== undefined ? params.sound !== "0" : p.sound !== false;
    global.OXAudio.setEnabled(sound);
    return {
      grade,
      group: global.OXCatalog.groupForGrade(grade),
      theme: global.OXCatalog.themeForGrade(grade),
      diff: diff === "fast" ? "hard" : diff,
      sound,
      profile: p
    };
  }

  function saveResult(raw){
    const p = global.OXStorage.load();
    const total = Math.max(1, Number(raw.total) || (Number(raw.correct) + Number(raw.wrong)) || 1);
    const correct = Math.max(0, Number(raw.correct) || 0);
    const wrong = Math.max(0, Number(raw.wrong) || 0);
    const accuracy = Math.min(100, Math.max(0, raw.accuracy !== undefined ? Number(raw.accuracy) : Math.round((correct / total) * 100)));
    const score = Math.max(0, Number(raw.score) || 0);
    const won = raw.won !== false;
    const stars = raw.stars !== undefined ? Number(raw.stars) : global.OXRewards.calcStars(accuracy, won);
    const seconds = Math.max(1, Math.round(Number(raw.seconds) || 1));

    const entry = {
      gameId: raw.gameId,
      gameTitle: raw.gameTitle || raw.gameId,
      grade: Number(raw.grade) || p.selectedGrade || 7,
      topic: raw.topic || "",
      diff: raw.diff || "easy",
      total,
      correct,
      wrong,
      accuracy,
      score,
      stars,
      seconds,
      won,
      tip: raw.tip || "",
      date: new Date().toISOString()
    };

    const prev = p.games[entry.gameId] || { plays: 0, bestScore: 0, bestStars: 0, bestAccuracy: 0, totalCorrect: 0, totalWrong: 0 };
    const starDelta = Math.max(0, stars - (prev.bestStars || 0));

    p.games[entry.gameId] = {
      plays: prev.plays + 1,
      bestScore: Math.max(prev.bestScore, score),
      bestStars: Math.max(prev.bestStars, stars),
      bestAccuracy: Math.max(prev.bestAccuracy, accuracy),
      totalCorrect: prev.totalCorrect + correct,
      totalWrong: prev.totalWrong + wrong,
      lastPlayed: entry.date
    };

    p.totalSessions = (p.totalSessions || 0) + 1;
    p.totalScore = (p.totalScore || 0) + score;
    p.totalStars = (p.totalStars || 0) + starDelta;
    p.history = [entry].concat(p.history || []).slice(0, 30);

    const newAchievements = global.OXRewards.evaluateAchievements(p, entry);
    global.OXStorage.save(p);

    // Омодагӣ барои API-и портали оянда (дар реҷаи "local" ҳеҷ дархост фиристода намешавад)
    if(global.OX_CONFIG && global.OX_CONFIG.mode === "api" && global.OX_CONFIG.endpoints && global.OX_CONFIG.endpoints.saveResult){
      try{
        fetch(global.OX_CONFIG.endpoints.saveResult, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-CSRFToken": global.OX_CONFIG.csrfToken || ""
          },
          body: JSON.stringify(entry)
        }).catch(()=>{});
      }catch(e){}
    }

    return {
      entry,
      medal: global.OXRewards.medalForAccuracy(accuracy),
      recommendation: global.OXRewards.recommendation(entry),
      newAchievements,
      profile: p
    };
  }

  function setSound(on){
    const p = global.OXStorage.load();
    p.sound = !!on;
    global.OXStorage.save(p);
    global.OXAudio.setEnabled(p.sound);
    return p.sound;
  }

  function setGrade(grade){
    const p = global.OXStorage.load();
    p.selectedGrade = Math.min(11, Math.max(1, Number(grade) || 7));
    global.OXStorage.save(p);
    return p.selectedGrade;
  }

  function toggleFavorite(gameId){
    const p = global.OXStorage.load();
    const idx = p.favorites.indexOf(gameId);
    if(idx >= 0) p.favorites.splice(idx, 1);
    else p.favorites.push(gameId);
    global.OXStorage.save(p);
    return p.favorites;
  }

  global.PlatformBridge = { getContext, saveResult, setSound, setGrade, toggleFavorite };
})(window);
