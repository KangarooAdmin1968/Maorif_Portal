/* OMCurriculum — data-driven topic registry for Grades 1–11.
   Topics come from JSON packs in ./curriculum/ (see packs.json).
   No official Tajik topic is marked "verified" until checked against
   an official textbook source (official:{source,grade,ref}).
   Load order: after config.js; call OMCurriculum.init() once. */
(function(global){
  "use strict";

  const TOPICS = new Map();
  const PACKS = [];

  function norm(t, packId){
    return {
      id: String(t.id),
      title: t.title || t.id,                 // Tajik Cyrillic, student-facing
      world: t.world || null,                 // section id: adadho|kasrho|algebra|geometriya|oli|olimpiada|prep
      grades: t.grades || [],                 // [1..11]
      kind: t.kind || "enrichment",           // "official" | "enrichment"
      status: t.status || "draft",            // "draft" | "ready" | "verified"
      official: t.official || null,           // { source, grade, ref } — required before "verified"
      needsVerification: !!t.needsVerification,
      prereq: t.prereq || [],                 // topic ids that must be mastered first
      difficulty: t.difficulty || 1,          // 1..5
      lesson: t.lesson || null,               // future: {explain, examples, guided, practice, game}
      pack: packId
    };
  }

  function registerPack(pack){
    if(!pack || !pack.id) return 0;
    let n = 0;
    for(const t of (pack.topics || [])){
      const nt = norm(t, pack.id);
      if(nt.id && !TOPICS.has(nt.id)){ TOPICS.set(nt.id, nt); n++; }
    }
    PACKS.push({ id: pack.id, title: pack.title || pack.id, status: pack.status || "draft", topics: n });
    return n;
  }

  async function init(base){
    const root = base || "curriculum/";
    try{
      const idx = await (await fetch(root + "packs.json")).json();
      await Promise.all((idx.packs || []).map(async p => {
        try{
          const pack = await (await fetch(root + p.file)).json();
          registerPack(pack);
        }catch(e){}
      }));
    }catch(e){}
    return TOPICS.size;
  }

  const get      = id => TOPICS.get(id) || null;
  const topics   = ()  => [...TOPICS.values()];
  const byGrade  = g  => topics().filter(t => t.grades.includes(g));
  const byWorld  = w  => topics().filter(t => t.world === w);
  const verified = ()  => topics().filter(t => t.status === "verified");
  const pending  = ()  => topics().filter(t => t.needsVerification || t.status === "draft");

  function prereqChain(id, seen){
    seen = seen || new Set();
    const t = TOPICS.get(id);
    if(!t || seen.has(id)) return [];
    seen.add(id);
    const out = [];
    for(const p of t.prereq){ out.push(p, ...prereqChain(p, seen)); }
    return out;
  }

  // masteryMap: { topicId: "new"|"learning"|"weak"|"mastered"|"review" } from OMAdaptive
  function isUnlocked(id, masteryMap){
    masteryMap = masteryMap || {};
    const t = TOPICS.get(id);
    if(!t) return false;
    return t.prereq.every(p => masteryMap[p] === "mastered" || masteryMap[p] === "review");
  }

  global.OMCurriculum = { init, registerPack, get, topics, byGrade, byWorld, verified, pending, prereqChain, isUnlocked, packs: () => PACKS.slice() };
})(window);
