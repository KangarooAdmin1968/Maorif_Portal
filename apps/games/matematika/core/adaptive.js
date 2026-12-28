/* OMAdaptive — per-topic mastery, mistakes and spaced-revision engine.
   Storage is deliberately separate (om_adaptive_v1) so the existing
   om_platform_v1 profile is never overwritten or corrupted.
   Mastery requires multiple correct answers across >=2 sessions —
   one lucky answer never marks a topic learned.
   syncPending()/syncAck() form the future server-sync seam (no-op now). */
(function(global){
  "use strict";

  const KEY = "om_adaptive_v1";
  const INTERVALS_DAYS = [1, 3, 7, 16, 35];
  const MASTERY = { minAttempts: 3, minSessions: 2, score: 0.8 };

  function blank(){ return { topics: {}, updatedAt: 0, syncQueue: [] }; }
  function load(){
    try{
      const r = JSON.parse(localStorage.getItem(KEY));
      if(r && typeof r === "object" && r.topics) return r;
    }catch(e){}
    return blank();
  }
  function save(){
    state.updatedAt = Date.now();
    try{ localStorage.setItem(KEY, JSON.stringify(state)); }catch(e){}
  }
  function rec(id){
    return state.topics[id] || (state.topics[id] = {
      att: 0, ok: 0, mistakes: [], sessions: [], lastAt: 0, nextReview: 0, level: 0
    });
  }
  const today = () => new Date().toISOString().slice(0, 10);

  let state = load();

  function recordResult(topicId, correct, mistake){
    const r = rec(topicId);
    r.att++;
    if(correct) r.ok++;
    if(mistake && !r.mistakes.includes(mistake)) r.mistakes.push(mistake);
    if(!r.sessions.includes(today())) r.sessions.push(today());
    r.lastAt = Date.now();
    if(statusOf(topicId) === "mastered") scheduleReview(r);
    state.syncQueue.push({ t: topicId, ok: !!correct, at: r.lastAt });
    if(state.syncQueue.length > 200) state.syncQueue = state.syncQueue.slice(-200);
    save();
  }

  function scheduleReview(r){
    r.level = Math.min(r.level + 1, INTERVALS_DAYS.length - 1);
    r.nextReview = Date.now() + INTERVALS_DAYS[r.level] * 864e5;
  }

  function scoreOf(id){
    const r = state.topics[id];
    return r && r.att ? r.ok / r.att : 0;
  }

  function statusOf(id){
    const r = state.topics[id];
    if(!r || !r.att) return "new";
    const score = r.ok / r.att;
    const mastered = r.att >= MASTERY.minAttempts &&
                     r.sessions.length >= MASTERY.minSessions &&
                     score >= MASTERY.score;
    if(mastered) return (r.nextReview && r.nextReview < Date.now()) ? "review" : "mastered";
    return score < 0.5 ? "weak" : "learning";
  }

  function masteryMap(){
    const m = {};
    for(const id in state.topics) m[id] = statusOf(id);
    return m;
  }

  const needsReview   = ()  => Object.keys(state.topics).filter(id => {
    const s = statusOf(id); return s === "review" || s === "weak";
  });
  const recentMistakes = id => (state.topics[id] ? state.topics[id].mistakes.slice() : []);
  const stats         = ()  => ({ topics: Object.keys(state.topics).length, updatedAt: state.updatedAt });

  // Future server-sync seam — no network calls in this phase.
  const syncPending = () => state.syncQueue.slice();
  function syncAck(count){ state.syncQueue.splice(0, count); save(); }

  // Diagnostic session/result — saved inside the same key so refresh-resume
  // and om_platform_v1 isolation are both preserved.
  const getDiag = () => state.diagnostic || null;
  function setDiag(d){ state.diagnostic = d; save(); }

  // Per-topic lesson progress:
  // { topicId: {step, done, at,
  //             attempt:  {id,seed,steps,used,sig,step,stepState,results,
  //                        recent,diff,att,ok,hearts,zeroed,xpKeys,xp,xpDone,
  //                        startedAt,finishedAt} | null,
  //             attempts: [archived attempts — capped],
  //             replays:  [{at,att,ok}] — practice runs that never touch mastery} }
  const getLearn = () => state.learn || {};
  function setLearn(topicId, l){
    (state.learn || (state.learn = {}))[topicId] = l; save();
  }
  function updateLearn(topicId, fn){
    const all = state.learn || (state.learn = {});
    const cur = all[topicId] || {};
    const nxt = fn(cur) || cur;
    all[topicId] = nxt;
    save();
    return nxt;
  }

  /* ---- Gamification: XP, hearts companion data, daily streak, level ----
     Additive {gam:{xp,streak,lastDay,prXpDay,prXp}} inside om_adaptive_v1 —
     records without .gam still load; om_platform_v1 is never touched.
     Streak uses the LOCAL calendar date and only moves on real learning
     activity (markActivity is called from answer recording, never on load). */
  const localDay = d => {
    d = d || new Date();
    const p = n => String(n).padStart(2, "0");
    return d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate());
  };
  const gamBlank = () => ({ xp: 0, streak: 0, lastDay: null, prXpDay: null, prXp: 0 });
  const getGam = () => Object.assign(gamBlank(), state.gam || {});
  function updateGam(fn){
    const g = state.gam || (state.gam = gamBlank());
    const nxt = fn(g) || g;
    nxt.level = Math.floor(nxt.xp / 100) + 1;
    state.gam = nxt;
    save();
    return nxt;
  }
  // +n XP; level = floor(xp/100)+1. Returns the new record + leveledUp flag.
  function addXP(n){
    let leveledUp = false;
    const g = updateGam(gm => {
      const before = Math.floor(gm.xp / 100) + 1;
      gm.xp += n;
      leveledUp = Math.floor(gm.xp / 100) + 1 > before;
      return gm;
    });
    return { xp: g.xp, level: g.level, streak: g.streak, leveledUp };
  }
  // Daily streak: +1 once per local calendar day, and only when the learner
  // actually answered something — page opens and button taps never count.
  function markActivity(){
    updateGam(gm => {
      const d = localDay();
      if(gm.lastDay === d) return gm;
      const yesterday = localDay(new Date(Date.now() - 864e5));
      gm.streak = gm.lastDay === yesterday ? (gm.streak | 0) + 1 : 1;
      gm.lastDay = d;
      return gm;
    });
  }

  global.OMAdaptive = { recordResult, statusOf, scoreOf, masteryMap, needsReview, recentMistakes, stats, syncPending, syncAck, getDiag, setDiag, getLearn, setLearn, updateLearn, getGam, updateGam, addXP, markActivity, localDay, KEY };
})(window);
