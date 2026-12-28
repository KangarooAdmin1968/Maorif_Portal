/* OMLesson — interactive lesson engine for the new Mathematics World.
   Phase 11 — smart randomization, restart & replay:
   - Three explicit modes: «Идома додан» (continue saved attempt),
     «Аз аввал оғоз кардан» (fresh attempt, new exercises, history kept),
     «Такрор кардани машқҳо» (replay completed activities with fresh numbers).
   - Generated lessons (OMLessonGen) store the materialized plan + per-step
     state inside the attempt → Continue restores the exact exercise set,
     order, answers and object positions. Restart archives the attempt and
     generates a different plan. Replay runs practice variants without
     touching mastery records.
   - Classic lessons keep their authored static steps; the same attempt
     machinery still saves position and activity state. */
(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const EXPR = n => "../../academy/brand/mascot/expressions/barscha-" + n + "-cutout-480.webp";
  const voice = n => { if(global.BarschaVoice) global.BarschaVoice.play(n); };
  const rnd  = a => a[Math.floor(Math.random() * a.length)];
  const GOOD = ["Офарин! Бисёр хуб! 🎉","Дуруст! Ту хеле зерекӣ! ⭐","Аҷоиб! Идома деҳ! 💪","Ба ин тавр идома деҳ! 🌟"];
  const BAD  = ["Ҳеҷ гап не! Биё, якҷоя мефаҳмем. 💙","Қариб расидӣ! Бори дигар боз кӯшиш кун. 🤔","Қадам ба қадам — ту гирифта мешавӣ! 🌱"];
  const HINT = "Ман ба ту як ишора медиҳам: ";
  // Approved MP3_Final recordings matching each context (never a wrong clip).
  const VGOOD = ["correct","well-done","brilliant"];
  const VBAD  = ["its-okay","try-again","mistakes-help"];

  const params  = new URLSearchParams(location.search);
  const topicId = params.get("t");
  const LESSONS = global.OMLessons || {};
  // No ?t → pick the first lesson not yet completed (resume-friendly);
  // when everything is done, open the last lesson's chooser for replay.
  const ORDER = LESSONS.ORDER || Object.keys(LESSONS);
  let topic = topicId ? LESSONS[topicId] : null;
  if(!topic){
    const done = global.OMAdaptive.getLearn();
    const next = ORDER.find(id => !(done[id] && done[id].done)) || ORDER[ORDER.length - 1];
    topic = LESSONS[next]; if(!topicId && next) history.replaceState(null, "", "?t=" + next);
  }
  const ID = topic ? (ORDER.find(k => LESSONS[k] === topic) || topicId) : null;

  if(!topic){ $("stage").innerHTML = `<div class="oml-prompt">Ин дарс ҳанӯз омода нест 🛠️</div>`; return; }

  document.title = topic.title + " — Олами Математика";
  $("lessonTitle").textContent = topic.icon + " " + topic.title;

  const GEN = !!(topic.gen && global.OMLessonGen && global.OMLessonGen.supports(ID));

  /* ---------- attempt + mode state ---------- */
  const L = { i: 0, att: 0, ok: 0, tip: null };
  const R = { mode: "menu", attempt: null, plan: topic.steps, src: null,
              pAtt: 0, pOk: 0, pDiff: 1, pRecent: [], pSeed: 0, pUsed: [], cur: null,
              pHearts: 3, pZeroed: false, lastXp: 0 };

  /* ---------- game HUD: XP / hearts / streak / level ----------
     XP: +10 per unique exercise (deduped via attempt.xpKeys), +50 once per
     finished attempt, +2 per correct replay answer capped at 20/day.
     Hearts: 3 per new attempt, −1 per wrong answer, NEVER blocks learning.
     Streak: +1 per local calendar day, only on recorded answers. */
  const XP_STEP = 10, XP_DONE = 50, XP_PR = 2, XP_PR_CAP = 20;
  const hearts = () => {
    if(R.mode === "practice") return R.pHearts;
    const a = R.attempt || liveAtt();
    return a && a.hearts != null ? a.hearts : 3;
  };
  function paintHUD(){
    const h = $("hudHearts"), x = $("hudXp"), s = $("hudStreak"), l = $("hudLvl");
    if(!x) return;
    const n = hearts(), g = global.OMAdaptive.getGam();
    h.textContent = n > 0 ? "❤️".repeat(n) : "💔";
    h.title = "Дилҳо: " + n;
    x.textContent = g.xp; s.textContent = g.streak; l.textContent = g.level || 1;
  }
  function awardMain(tag){
    const a = R.attempt; if(!a) return;
    const keys = a.xpKeys || (a.xpKeys = []);
    const key = "i" + L.i + ":" + (tag || "");
    if(keys.indexOf(key) >= 0) return;   // already earned — no farming
    keys.push(key);
    a.xp = (a.xp | 0) + XP_STEP;
    const g = global.OMAdaptive.addXP(XP_STEP);
    if(g.leveledUp){ L.tip = `🎉 Сатҳи нав — сатҳи ${g.level}! ` + (L.tip || ""); voice("new-level"); }
  }
  function awardPractice(){
    const d = global.OMAdaptive.localDay();
    let give = 0;
    global.OMAdaptive.updateGam(gm => {
      if(gm.prXpDay !== d){ gm.prXpDay = d; gm.prXp = 0; }
      give = Math.min(XP_PR, XP_PR_CAP - gm.prXp);
      gm.prXp += give;
      return gm;
    });
    if(give > 0) global.OMAdaptive.addXP(give);
  }
  function loseHeart(){
    if(R.mode === "practice"){ R.pHearts = Math.max(0, R.pHearts - 1); if(!R.pHearts) zeroHearts(); return; }
    const a = R.attempt; if(!a) return;
    a.hearts = Math.max(0, (a.hearts == null ? 3 : a.hearts) - 1);
    if(!a.hearts) zeroHearts();
  }
  function zeroHearts(){
    // Zero hearts must NEVER block — supportive Barscha mode, once per run.
    if(R.mode === "practice"){ if(R.pZeroed) return; R.pZeroed = true; }
    else { const a = R.attempt; if(!a || a.zeroed) return; a.zeroed = true; }
    L.tip = "Дилҳо тамом шуданд — вале ин танҳо бозӣ аст, хато кардан ҳам омӯзиш аст! Ман ҳамеша паҳлӯи ту ҳастам. 💙";
    voice("never-give-up");
  }

  const cur    = () => global.OMAdaptive.getLearn()[ID] || null;
  const liveAtt = () => { const r = cur(); return (r && r.attempt && !r.attempt.finishedAt) ? r.attempt : null; };
  const archives = () => { const r = cur(); return (r && r.attempts) || []; };
  // Legacy pre-Phase-11 record: {step,done,at} with no attempt object.
  const legacyResumeIdx = () => {
    const r = cur();
    return (r && !r.attempt && !r.done && (r.step | 0) > 0 && (r.step | 0) < topic.steps.length) ? r.step | 0 : 0;
  };
  const resumable  = () => !!liveAtt() || legacyResumeIdx() > 0;
  const replayable = () => {
    const r = cur();
    return !!(archives().length || (liveAtt() && (liveAtt().step | 0) > 0) ||
              (r && (r.done || (r.step | 0) > 0)));
  };
  const initDiff = () => {
    const sc = global.OMAdaptive.scoreOf(ID);
    return !sc ? 1 : sc >= .85 ? 3 : sc >= .5 ? 2 : 1;
  };
  const newSeed = () => ((Date.now() % 2000000000) ^ (Math.random() * 2000000000 | 0)) >>> 0;

  /* ---------- persistence ---------- */
  function save(){
    if(R.mode !== "main") return;
    global.OMAdaptive.updateLearn(ID, r => {
      r.step = L.i; r.at = Date.now();
      if(R.attempt){
        R.attempt.step = L.i; R.attempt.att = L.att; R.attempt.ok = L.ok;
        r.attempt = R.attempt;
      }
      return r;
    });
  }
  function persistStep(patch){
    if(R.mode !== "main" || !R.attempt) return;
    const ss = R.attempt.stepState || (R.attempt.stepState = {});
    ss[L.i] = Object.assign(ss[L.i] || {}, patch);
    global.OMAdaptive.updateLearn(ID, r => { r.attempt = R.attempt; return r; });
  }
  function finishAttempt(){
    if(!R.attempt){
      if(R.mode === "main")
        global.OMAdaptive.updateLearn(ID, r => { r.done = true; r.step = R.plan.length; r.at = Date.now(); return r; });
      return;
    }
    R.attempt.finishedAt = Date.now();
    R.attempt.att = L.att; R.attempt.ok = L.ok; R.attempt.step = R.plan.length;
    if(!R.attempt.xpDone){
      R.attempt.xpDone = true;
      R.attempt.xp = (R.attempt.xp | 0) + XP_DONE;
      const g = global.OMAdaptive.addXP(XP_DONE);
      if(g.leveledUp){ L.tip = `🎉 Сатҳи нав — сатҳи ${g.level}! ` + (L.tip || ""); voice("new-level"); }
    }
    R.lastXp = R.attempt.xp | 0;
    paintHUD();
    const arc = R.attempt;
    global.OMAdaptive.updateLearn(ID, r => {
      r.done = true; r.at = Date.now(); r.step = R.plan.length;
      r.attempts = (r.attempts || []).concat(arc).slice(-6);
      r.attempt = null;
      return r;
    });
    R.attempt = null;
  }

  /* ---------- recording + adaptive difficulty ---------- */
  function adapt(ok){
    if(R.mode === "practice"){
      const rr = R.pRecent; rr.push(!!ok); if(rr.length > 8) rr.shift();
      const t3 = rr.slice(-3);
      if(t3.length === 3 && t3.every(Boolean) && R.pDiff < 3){ R.pDiff++; rr.length = 0; L.tip = "Офарин — машқҳо каме мушкилтар мешаванд! 💪"; }
      else { const t2 = rr.slice(-2); if(t2.length === 2 && t2.every(x => !x) && R.pDiff > 1){ R.pDiff--; rr.length = 0; L.tip = "Ҳеҷ гап не — каме осонтар мекунем. 💙"; } }
      return;
    }
    const a = R.attempt; if(!a) return;
    const rr = a.recent || (a.recent = []);
    rr.push(!!ok); if(rr.length > 8) rr.shift();
    const t3 = rr.slice(-3);
    if(t3.length === 3 && t3.every(Boolean) && a.diff < 3){ a.diff++; a.recent.length = 0; L.tip = "Офарин — машқҳо каме мушкилтар мешаванд! 💪"; }
    else { const t2 = rr.slice(-2); if(t2.length === 2 && t2.every(x => !x) && a.diff > 1){ a.diff--; a.recent.length = 0; L.tip = "Ҳеҷ гап не — машқҳоро каме осонтар мекунем. 💙"; } }
  }
  const rec = (ok, tag) => {
    L.att++; if(ok) L.ok++;
    global.OMAdaptive.markActivity();   // real learning activity → daily streak
    if(ok){ R.mode === "practice" ? awardPractice() : awardMain(tag); }
    else loseHeart();
    paintHUD();
    if(R.mode === "practice"){ R.pAtt++; if(ok) R.pOk++; adapt(ok); return; }
    if(R.attempt){
      const rs = R.attempt.results || (R.attempt.results = []);
      rs.push({ i: L.i, k: tag || "", ok: !!ok, at: Date.now() });
      if(rs.length > 300) rs.shift();
      R.attempt.att = L.att; R.attempt.ok = L.ok;
      adapt(ok);
      global.OMAdaptive.updateLearn(ID, r => { r.attempt = R.attempt; return r; });
    }
    global.OMAdaptive.recordResult(ID, ok, ok ? null : (tag || "step-" + L.i));
  };

  /* ---------- UI atoms ---------- */
  function coach(expr, say, cls){
    $("coachImg").src = EXPR(expr);
    const s = $("coachSay");
    s.textContent = (L.tip ? L.tip + " " : "") + say;
    L.tip = null;
    s.className = "oml-say" + (cls ? " " + cls : "");
  }
  const stage = () => $("stage");
  function goBtn(txt, fn){
    const b = document.createElement("button");
    b.className = "oml-go"; b.type = "button"; b.textContent = txt || "Баъдӣ ➜"; b.onclick = fn;
    return b;
  }
  function progress(){
    const n = R.plan.length;
    $("bar").style.width = (L.i / n * 100) + "%";
    const lbl = R.mode === "practice" ? "Машқи" : "Қадами";
    $("stepLbl").textContent = `${lbl} ${Math.min(L.i + 1, n)} аз ${n}`;
  }
  function next(){
    L.i++;
    if(R.mode === "practice"){
      if(L.i >= R.plan.length) return practiceEnd();
      return render();
    }
    save();
    L.i < R.plan.length ? render() : finish();
  }

  function itemEl(it, clickable){
    const d = document.createElement("div");
    d.className = "oml-it" + (clickable ? "" : " static");
    if(typeof it === "string") it = { e: it };
    if(it.bar){
      const bar = document.createElement("div");
      bar.className = "oml-bar-it";
      bar.style.width = it.bar.w + "px"; bar.style.background = it.bar.c || "#60a5fa";
      d.appendChild(bar);
    } else if(it.e){
      const s = document.createElement("span"); s.textContent = it.e;
      if(it.s) s.style.fontSize = (it.s) + "px";
      d.appendChild(s);
    }
    if(it.txt){ const c = document.createElement("div"); c.className = "cap"; c.textContent = it.txt; d.appendChild(c); }
    return d;
  }

  /* ---------- step renderers ---------- */
  const RENDER = {
    intro(st){
      coach("happy", st.say);
      stage().innerHTML = `<div class="oml-prompt">${st.title || topic.title}</div>` +
        `<div style="font-size:clamp(52px,12vw,80px)">${topic.icon}</div>`;
      stage().appendChild(goBtn("Оғоз мекунем! 🚀", () => { voice("new-lesson"); next(); }));
    },
    explain(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = "";
      const row = document.createElement("div"); row.className = "oml-items";
      (st.items || []).forEach(it => row.appendChild(itemEl(it, false)));
      stage().appendChild(row);
      if(st.sub){ const s = document.createElement("div"); s.className = "oml-sub"; s.textContent = st.sub; stage().appendChild(s); }
      stage().appendChild(goBtn("Фаҳмидам! ✅", next));
    },
    tap(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const sv = ctx.saved || {};
      const row = document.createElement("div"); row.className = "oml-items";
      (st.items || []).forEach((it, idx) => {
        const el = itemEl(it, true);
        el.onclick = () => {
          if(el.classList.contains("hit") || el.classList.contains("dim")) return;
          const good = st.ok.includes(idx);
          rec(good, "tap:" + (st.prompt || "").slice(0, 30));
          if(good){
            ctx.save({ done: idx });
            el.classList.add("hit");
            row.querySelectorAll(".oml-it").forEach(o => { if(o !== el) o.classList.add("dim"); });
            coach("happy", rnd(GOOD), "good"); voice(rnd(VGOOD));
            stage().appendChild(goBtn(null, next));
          } else {
            el.classList.add("miss");
            coach("encouraging", st.hint ? HINT + st.hint : rnd(BAD), "bad"); voice(rnd(VBAD));
            setTimeout(() => el.classList.remove("miss"), 420);
          }
        };
        row.appendChild(el);
      });
      stage().appendChild(row);
      if(sv.done !== undefined){
        row.querySelectorAll(".oml-it").forEach((o, i) => o.classList.add(i === sv.done ? "hit" : "dim"));
        stage().appendChild(goBtn(null, next));
      }
    },
    pairs(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt}</div>`;
      const sv = ctx.saved || {};
      const grid = document.createElement("div"); grid.className = "oml-pairs";
      const base = st.cards.map((c, i) => ({ e: c, i }));
      const disp = sv.ord ? sv.ord.map(oi => base[oi]) : base.slice().sort(() => Math.random() - .5);
      if(!sv.ord) ctx.save({ ord: disp.map(c => c.i) });
      const donePos = (sv.done || []).slice();
      let open = [], locked = donePos.length;
      disp.forEach((cd, pos) => {
        const b = document.createElement("button");
        b.className = "oml-card"; b.type = "button"; b.dataset.e = cd.e; b._pos = pos; b.textContent = "❓";
        if(donePos.indexOf(pos) >= 0){ b.classList.add("done"); b.textContent = cd.e; }
        b.onclick = () => {
          if(b.classList.contains("open") || b.classList.contains("done") || open.length === 2) return;
          b.classList.add("open"); b.textContent = cd.e; open.push(b);
          if(open.length === 2){
            const match = open[0].dataset.e === open[1].dataset.e;
            rec(match, "pairs");
            if(match){
              locked += 2;
              donePos.push(open[0]._pos, open[1]._pos);
              ctx.save({ done: donePos.slice() });
              setTimeout(() => {
                open.forEach(o => o.classList.replace("open", "done")); open = [];
                if(locked === disp.length){
                  coach("happy", "Ҳама ҷуфтҳо ёфтанд — баланд! 🎉", "good"); voice(rnd(VGOOD));
                  stage().appendChild(goBtn(null, next));
                } else coach("happy", "Ҷуфти дуруст! 👏", "good");
              }, 350);
            } else {
              coach("encouraging", rnd(BAD), "bad"); voice(rnd(VBAD));
              setTimeout(() => open.forEach(o => { o.classList.remove("open"); o.textContent = "❓"; }) || (open = []), 800);
            }
          }
        };
        grid.appendChild(b);
      });
      stage().appendChild(grid);
      if(locked === disp.length && disp.length) stage().appendChild(goBtn(null, next));
    },
    drop(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const sv = ctx.saved || {};
      const map = Object.assign({}, sv.placed || {});
      const irow = document.createElement("div"); irow.className = "oml-items";
      const zrow = document.createElement("div"); zrow.className = "oml-zones";
      let placed = Object.keys(map).length, sel = null;
      const total = st.items.length;
      const zIns = st.zones.map((z, zi) => {
        const zd = document.createElement("div"); zd.className = "oml-zone";
        zd.innerHTML = `<div class="oml-zone-lbl">${z.deco || ""} ${z.label}</div>`;
        const inn = document.createElement("div"); inn.className = "oml-zone-in";
        zd.appendChild(inn);
        zd.onclick = () => { if(sel) put(sel, zi); };
        zrow.appendChild(zd);
        return { box: inn, host: zd };
      });
      function put(el, zi){
        const good = st.items[el._i].zone === zi;
        rec(good, "drop:" + zi);
        el.classList.remove("sel"); sel = null;
        if(good){
          zIns[zi].box.appendChild(el);
          el.classList.add("hit"); placed++;
          map[el._i] = zi; ctx.save({ placed: Object.assign({}, map) });
          coach("happy", rnd(GOOD), "good"); voice(rnd(VGOOD));
          if(placed === total){
            coach("happy", "Ҳама чизҳо ба ҷойҳои дурусташон расиданд! 🎉", "good");
            stage().appendChild(goBtn(null, next));
          }
        } else {
          el.classList.add("miss");
          coach("encouraging", st.hint ? HINT + st.hint : rnd(BAD), "bad"); voice(rnd(VBAD));
          setTimeout(() => el.classList.remove("miss"), 420);
        }
      }
      const els = [];
      st.items.forEach((it, i) => {
        const el = itemEl(it, true);
        el._i = i; el.dataset.zone = st.items[i].zone;
        el.style.touchAction = "none";
        let sx = null, sy = null, drag = false;
        el.onpointerdown = e => {
          if(el.classList.contains("hit")) return;
          sx = e.clientX; sy = e.clientY; drag = false;
          try{ el.setPointerCapture(e.pointerId); }catch(_){}
        };
        el.onpointermove = e => {
          if(sx === null || el.classList.contains("hit")) return;
          if(!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 8){
            drag = true; el.classList.add("dragging");
          }
          if(drag) el.style.transform = `translate(${e.clientX - sx}px, ${e.clientY - sy}px)`;
        };
        el.onpointerup = e => {
          if(drag){
            el._dragged = true;
            el.style.transform = ""; el.classList.remove("dragging");
            zIns.forEach((z, zi) => {
              const r = z.host.getBoundingClientRect();
              if(e.clientX >= r.left && e.clientX <= r.right &&
                 e.clientY >= r.top && e.clientY <= r.bottom) put(el, zi);
            });
          }
          sx = null; sy = null; drag = false;
        };
        // Tap → select, then tap a zone to place (works for click-only paths too).
        el.onclick = () => {
          if(el.classList.contains("hit")) return;
          if(el._dragged){ el._dragged = false; return; }
          stage().querySelectorAll(".oml-it.sel").forEach(o => o.classList.remove("sel"));
          sel = el; el.classList.add("sel");
        };
        els.push(el);
        irow.appendChild(el);
      });
      // Restore previously placed items.
      Object.keys(map).forEach(i => {
        const el = els[i], zi = map[i];
        if(el && zIns[zi]){ zIns[zi].box.appendChild(el); el.classList.add("hit"); }
      });
      if(placed === total && total) stage().appendChild(goBtn(null, next));
      stage().appendChild(irow); stage().appendChild(zrow);
    },
    order(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const sv = ctx.saved || {};
      const src = document.createElement("div"); src.className = "oml-items";
      const dst = document.createElement("div"); dst.className = "oml-items oml-order-dst";
      const n = st.items.length;
      let need = sv.need || 0;
      let perm;
      if(sv.perm) perm = sv.perm.map(rank => ({ it: st.items[rank], rank }));
      else {
        perm = st.items.map((it, rank) => ({ it, rank }));
        do { perm.sort(() => Math.random() - .5); }
        while(n > 1 && perm.every((p, i) => p.rank === i));
        ctx.save({ perm: perm.map(p => p.rank) });
      }
      const els = [];
      perm.forEach(p => {
        const el = itemEl(p.it, true);
        el.dataset.rank = p.rank;
        el.onclick = () => {
          if(el.parentElement === dst) return;
          const good = p.rank === need;
          rec(good, "order:" + need);
          if(good){
            dst.appendChild(el); el.classList.add("hit"); need++;
            ctx.save({ need });
            coach("happy", rnd(GOOD), "good"); voice(rnd(VGOOD));
            if(need === n){
              coach("happy", "Ҳама чизҳо ба тартиби дуруст истоданд! 🌟", "good");
              stage().appendChild(goBtn(null, next));
            }
          } else {
            el.classList.add("miss");
            coach("encouraging", st.hint ? HINT + st.hint : rnd(BAD), "bad"); voice(rnd(VBAD));
            setTimeout(() => el.classList.remove("miss"), 420);
          }
        };
        els.push(el);
        src.appendChild(el);
      });
      // Restore the already-ordered prefix.
      perm.forEach((p, i) => {
        if(p.rank < need){ dst.appendChild(els[i]); els[i].classList.add("hit"); }
      });
      if(need === n && n) stage().appendChild(goBtn(null, next));
      stage().appendChild(src); stage().appendChild(dst);
    },
    /* manip — true object manipulation: a live basket + a source row.
       Learner drags (or tap→tap) real objects in BOTH directions; the
       basket counter and the math expression update on every move.
       op:"add" → `st.start` locked items sit in the basket, `st.pool`
         movable items wait in the source row; expression `a + n = s`.
       op:"sub" → all `st.pool` movable items start inside the basket;
         expression `t − n = s` where n = items taken out.
       Done when the basket holds exactly `st.target`. Wrong counts get
       directional feedback (too many / too few) — no penalty beyond rec(). */
    manip(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const sv = ctx.saved || {};
      const expr = document.createElement("div");
      expr.className = "oml-manip-expr";
      const cnt = document.createElement("div");
      cnt.className = "oml-manip-cnt";
      const src = document.createElement("div");
      src.className = "oml-items oml-manip-src";
      const srcLbl = document.createElement("div");
      srcLbl.className = "oml-manip-srclbl";
      srcLbl.textContent = st.srcLbl || "Майдон";
      const basket = document.createElement("div");
      basket.className = "oml-zone oml-basket";
      const bLbl = st.basket || {};
      basket.innerHTML = `<div class="oml-zone-lbl">${bLbl.deco || "🧺"} ${bLbl.label || "Сабад"}</div>`;
      const bin = document.createElement("div");
      bin.className = "oml-zone-in oml-basket-in";
      basket.appendChild(bin);

      const startN = st.start || 0, pool = st.pool || 0;
      for(let k = 0; k < startN; k++){
        const el = itemEl({ e: st.e || "🍎" }, false);
        bin.appendChild(el);
      }
      const inBasket = () => bin.querySelectorAll(".oml-it:not(.static)").length;
      const basketTotal = () => startN + inBasket();
      function update(){
        const inB = inBasket(), tot = basketTotal();
        cnt.textContent = "Дар сабад: " + tot;
        if(st.expr !== false){
          expr.textContent = st.op === "sub"
            ? `${startN + pool} − ${pool - inB} = ${tot}`
            : startN ? `${startN} + ${inB} = ${tot}` : `${tot}`;
        }
        cnt.classList.remove("bump"); void cnt.offsetWidth; cnt.classList.add("bump");
        ctx.save({ inB });
      }
      function moveTo(el, dst){
        if(el.parentElement === dst) return;
        dst.appendChild(el);
        el.classList.remove("sel");
        el.classList.remove("pop"); void el.offsetWidth; el.classList.add("pop");
        update();
      }
      let sel = null;
      bin._cont = bin; src._cont = src;
      basket.onclick = () => { if(sel){ const s = sel; sel = null; moveTo(s, bin); } };
      const srcHost = document.createElement("div");
      srcHost.className = "oml-manip-srchost";
      srcHost.appendChild(srcLbl); srcHost.appendChild(src);
      srcHost.onclick = e => {
        if(e.target === srcHost || e.target === srcLbl || e.target === src){
          if(sel){ const s = sel; sel = null; moveTo(s, src); }
        }
      };
      function makeMovable(){
        const el = itemEl({ e: st.e || "🍎" }, true);
        el.style.touchAction = "none";
        let sx = null, sy = null, drag = false;
        el.onpointerdown = e => {
          sx = e.clientX; sy = e.clientY; drag = false;
          try{ el.setPointerCapture(e.pointerId); }catch(_){}
        };
        el.onpointermove = e => {
          if(sx === null) return;
          if(!drag && Math.hypot(e.clientX - sx, e.clientY - sy) > 8){
            drag = true; el.classList.add("dragging");
          }
          if(drag) el.style.transform = `translate(${e.clientX - sx}px, ${e.clientY - sy}px)`;
        };
        el.onpointerup = e => {
          if(drag){
            el._dragged = true;
            el.style.transform = ""; el.classList.remove("dragging");
            const br = basket.getBoundingClientRect();
            const sr = srcHost.getBoundingClientRect();
            if(e.clientX >= br.left && e.clientX <= br.right &&
               e.clientY >= br.top && e.clientY <= br.bottom) moveTo(el, bin);
            else if(e.clientX >= sr.left && e.clientX <= sr.right &&
                    e.clientY >= sr.top && e.clientY <= sr.bottom) moveTo(el, src);
          }
          sx = null; sy = null; drag = false;
        };
        el.onclick = e => {
          e.stopPropagation();
          if(el._dragged){ el._dragged = false; return; }
          if(sel === el){ sel = null; el.classList.remove("sel"); return; }
          stage().querySelectorAll(".oml-it.sel").forEach(o => o.classList.remove("sel"));
          sel = el; el.classList.add("sel");
        };
        return el;
      }
      const home = st.op === "sub" ? bin : src;
      const movs = [];
      for(let k = 0; k < pool; k++){ const el = makeMovable(); movs.push(el); home.appendChild(el); }
      // Restore saved object positions (items are identical — count suffices).
      if(sv.inB !== undefined){
        if(st.op === "sub") movs.slice(sv.inB).forEach(el => src.appendChild(el));
        else movs.slice(0, sv.inB).forEach(el => bin.appendChild(el));
      }

      const done = goBtn("Тайёр! ✅", () => {
        const tot = basketTotal();
        const good = tot === st.target;
        rec(good, "manip:" + (st.op || "add") + ":" + tot + "!=" + st.target);
        if(good){
          done.remove();
          coach("happy", st.sayOk || rnd(GOOD), "good"); voice(rnd(VGOOD));
          stage().appendChild(goBtn(null, next));
        } else {
          const tip = tot > st.target
            ? `Зиёд шуд — дар сабад ${tot} аст, ${st.target} лозим. Чандто баргардон! 👆`
            : `Кам аст — дар сабад ${tot} аст, ${st.target} лозим. Боз гузор! 👇`;
          coach("encouraging", st.hint ? HINT + st.hint : tip, "bad"); voice(rnd(VBAD));
        }
      });
      stage().appendChild(expr); stage().appendChild(cnt);
      stage().appendChild(basket); stage().appendChild(srcHost);
      stage().appendChild(done);
      update();
    },
    count(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const sv = ctx.saved || {};
      const marked = (sv.marked || []).slice();
      const box = document.createElement("div"); box.className = "oml-items oml-count";
      let cnt = marked.length;
      const lbl = document.createElement("div");
      lbl.className = "oml-count-lbl"; lbl.textContent = "Шумориш: " + cnt;
      const els = [];
      (st.items || []).forEach((it, i) => {
        const el = itemEl(typeof it === "string" ? { e: it } : it, true);
        if(marked.indexOf(i) >= 0) el.classList.add("cnt");
        el.onclick = () => {
          if(el.classList.contains("cnt")) return;
          el.classList.add("cnt"); cnt++;
          marked.push(i); ctx.save({ marked: marked.slice() });
          lbl.textContent = "Шумориш: " + cnt;
        };
        els.push(el);
        box.appendChild(el);
      });
      const row = document.createElement("div"); row.className = "oml-ansrow";
      const inp = document.createElement("input");
      inp.type = "text"; inp.inputMode = "numeric"; inp.placeholder = "Чанд шуд?";
      const ok = goBtn("Ҷавоб", () => {
        const good = parseInt(inp.value, 10) === st.ans;
        rec(good, "count");
        inp.disabled = true; ok.disabled = true;
        if(good){
          coach("happy", rnd(GOOD), "good"); voice(rnd(VGOOD));
          stage().appendChild(goBtn(null, next));
        } else {
          coach("encouraging", st.hint ? HINT + st.hint : rnd(BAD), "bad"); voice(rnd(VBAD));
          setTimeout(() => { inp.disabled = false; ok.disabled = false; }, 700);
        }
      });
      row.appendChild(inp); row.appendChild(ok);
      stage().appendChild(box); stage().appendChild(lbl); stage().appendChild(row);
    },
    game(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      const sv = ctx.saved || {};
      let r = sv.r || 0, score = sv.score || 0;
      const total = st.rounds.length;
      const play = () => {
        if(r >= total){
          coach("victory", `Бозӣ тамом — ${score} аз ${total} дуруст! 🏆`, "good"); voice("victory");
          stage().appendChild(goBtn("Идома диҳ ➜", next));
          return;
        }
        const rd = st.rounds[r];
        stage().innerHTML =
          `<div class="oml-round">Бозӣ — давраи ${r + 1} аз ${total} · ⭐ ${score}</div>` +
          `<div class="oml-prompt">${rd.say || rd.prompt || ""}</div>`;
        const row = document.createElement("div"); row.className = "oml-items";
        rd.items.forEach((it, idx) => {
          const el = itemEl(it, true);
          el.onclick = () => {
            if(el.classList.contains("dim") || el.classList.contains("hit")) return;
            const good = idx === rd.ok;
            rec(good, "game-r" + r);
            if(good){ score++; el.classList.add("hit"); coach("happy", rnd(GOOD), "good"); voice(rnd(VGOOD)); }
            else { el.classList.add("miss"); coach("encouraging", rnd(BAD), "bad"); voice(rnd(VBAD)); }
            row.querySelectorAll(".oml-it").forEach(o => o.classList.add("dim"));
            setTimeout(() => { r++; ctx.save({ r, score }); play(); }, 1100);
          };
          row.appendChild(el);
        });
        stage().appendChild(row);
      };
      stage().innerHTML = "";
      play();
    },
    mastery(st, ctx){
      coach("thinking", st.say || st.prompt || "");
      const sv = ctx.saved || {};
      let qi = sv.qi || 0;
      const ask = () => {
        if(qi >= st.items.length){ next(); return; }
        const q = st.items[qi];
        stage().innerHTML =
          `<div class="oml-round">Санҷиши хурд — саволи ${qi + 1} аз ${st.items.length}</div>` +
          `<div class="oml-prompt">${q.q}</div>`;
        const box = document.createElement("div"); box.className = "oml-opts";
        q.opts.forEach((t, i) => {
          const b = document.createElement("button");
          b.className = "oml-opt"; b.type = "button"; b.textContent = t;
          b.onclick = () => {
            const good = i === q.ans; rec(good, "mastery:" + qi);
            b.classList.add(good ? "ok" : "no");
            box.querySelectorAll("button").forEach(o => o.disabled = true);
            coach(good ? "happy" : "encouraging", good ? rnd(GOOD) : rnd(BAD), good ? "good" : "bad");
            voice(good ? rnd(VGOOD) : rnd(VBAD));
            setTimeout(() => { qi++; ctx.save({ qi }); ask(); }, 1400);
          };
          box.appendChild(b);
        });
        stage().appendChild(box);
      };
      stage().innerHTML = ""; ask();
    },
    outro(){
      const st8 = global.OMAdaptive.statusOf(ID);
      const score = global.OMAdaptive.scoreOf(ID);
      const nxt = ORDER[ORDER.indexOf(ID) + 1];
      let msg;
      if(st8 === "mastered") msg = "Офарин! Як қадам пеш рафтӣ! Мавзӯъ пурра азбар шуд — Барсча аз ту фахр мекунад! 🏆";
      else if(score >= 0.7) msg = "Офарин! Як қадам пеш рафтӣ! Мавзӯъ қариб азбар шуд — як маротиба дигар такрор кун. 🌟";
      else msg = "Қадами аввал гузошта шуд! Фикр накун — машқ ин мавзӯъро осон мекунад. 🌱";
      coach(score >= 0.5 ? "victory" : "encouraging", msg, score >= 0.5 ? "good" : "bad");
      if(score >= 0.5) voice("lesson-complete");
      finishAttempt();
      const gm = global.OMAdaptive.getGam();
      stage().innerHTML =
        `<div class="oml-prompt">${topic.icon} Дарс анҷом ёфт!</div>` +
        `<div class="oml-sub">Кӯшишҳо: ${L.att} · Дуруст: ${L.ok} · Ҳолат: ` +
        ({mastered:"✅ Азбаршуда", review:"🔁 Такрор", weak:"📖 Омӯзиш лозим", learning:"📚 Омӯхта шуда истодааст", new:"🆕 Нав"}[st8] || st8) + `</div>` +
        `<div class="oml-endline">⭐ +${R.lastXp} XP · 🔥 ${gm.streak} рӯз пай дар пай · 📶 Сатҳи ${gm.level || 1} · ${hearts() > 0 ? "❤️".repeat(hearts()) : "💙 Дилҳо барқарор мешаванд"}</div>`;
      const row = document.createElement("div"); row.style.display = "flex"; row.style.gap = "10px"; row.style.flexWrap = "wrap"; row.style.justifyContent = "center";
      if(nxt && LESSONS[nxt]){
        const b = goBtn(`Мавзӯъи навбатӣ: ${LESSONS[nxt].title} ➜`, () => location.href = "learn.html?t=" + nxt);
        row.appendChild(b);
      }
      const re = goBtn("🔄 Аз аввал оғоз кардан", requestRestart);
      re.classList.add("ghost"); row.appendChild(re);
      const rp = goBtn("🧩 Такрор кардани машқҳо", startReplay);
      rp.classList.add("ghost"); row.appendChild(rp);
      const back = goBtn("Ба харита 🗺️", () => location.href = "index.html");
      back.classList.add("ghost"); row.appendChild(back);
      stage().appendChild(row);
    }
  };

  function render(){
    progress(); paintHUD();
    const st = R.plan[L.i];
    const saved = (R.mode === "main" && R.attempt && R.attempt.stepState && R.attempt.stepState[L.i]) || null;
    const ctx = { saved, save: persistStep, mode: R.mode };
    let t = st.t, m = st;
    if(t === "gen"){
      if(saved && saved.params) m = saved.params;
      else {
        const seed = R.mode === "main" ? R.attempt.seed : R.pSeed;
        const diff = R.mode === "main" ? R.attempt.diff : R.pDiff;
        const used = R.mode === "main" ? (R.attempt.used || (R.attempt.used = [])) : R.pUsed;
        m = global.OMLessonGen.materialize(st, seed, "g" + L.i, diff, used);
        if(!m){ next(); return; }
        if(R.mode === "main") ctx.save({ params: m });
      }
      t = m.t;
    }
    R.cur = m;
    if(RENDER[t]) RENDER[t](m, ctx);
    else next();
  }
  function finish(){ /* outro step handles the finish */ }

  /* ---------- modes: continue / restart / replay ---------- */
  function startContinue(){
    const r = cur();
    if(r && r.attempt && !r.attempt.finishedAt){
      R.attempt = r.attempt;
      R.plan = R.attempt.steps || topic.steps;
      L.i = Math.min(R.attempt.step | 0, R.plan.length - 1);
      L.att = R.attempt.att | 0; L.ok = R.attempt.ok | 0;
    } else {
      // Legacy record — new plan positioned at the old saved index.
      const legacy = legacyResumeIdx();
      newAttempt(null);
      L.i = R.attempt.step = Math.min(legacy, R.plan.length - 1);
      global.OMAdaptive.updateLearn(ID, x => { x.attempt = R.attempt; x.step = L.i; return x; });
    }
    R.mode = "main"; L.tip = null;
    coach("happy", "Идома медиҳем — ҳамон машқҳои кӯшиши ту! 💪");
    voice("continue");
    render();
  }

  function newAttempt(prevSig){
    const diff = initDiff();
    let built = null, seed = 0;
    if(GEN){
      for(let t = 0; t < 8; t++){
        seed = (newSeed() + t * 7919) >>> 0;
        const b = global.OMLessonGen.buildPlan(ID, seed, diff);
        if(b && (!prevSig || b.sig !== prevSig || t === 7)){ built = b; break; }
      }
    }
    R.attempt = {
      id: "a" + Date.now().toString(36) + (Math.random() * 1e6 | 0).toString(36),
      seed, steps: built ? built.steps : null,
      used: built ? built.used.slice() : [],
      sig: built ? built.sig : "static:" + topic.steps.length,
      step: 0, stepState: {}, results: [], recent: [], xpKeys: [], xp: 0, xpDone: false,
      hearts: 3, zeroed: false,
      diff, att: 0, ok: 0, startedAt: Date.now(), finishedAt: null
    };
    R.mode = "main";
    R.plan = R.attempt.steps || topic.steps;
    L.i = 0; L.att = 0; L.ok = 0; L.tip = null;
    global.OMAdaptive.updateLearn(ID, r => { r.attempt = R.attempt; r.step = 0; r.at = Date.now(); return r; });
  }

  function requestRestart(){
    const att = liveAtt();
    if(att && ((att.step | 0) > 0 || (att.results || []).length)){
      coach("thinking", "Дарси ҷорӣ нимакорӣ мемонад — кӯшиши ҷорӣ дар таърих нигоҳ дошта мешавад, вале аз аввал оғоз мисолҳои НАВ месозад. Идома медиҳӣ?");
      stage().innerHTML = `<div class="oml-prompt">Аз аввал оғоз кардан?</div>` +
        `<div class="oml-sub">Натиҷаҳо, ситораҳо ва рекордҳои кӯҳна гум намешаванд.</div>`;
      const row = document.createElement("div"); row.style.display = "flex"; row.style.gap = "10px"; row.style.flexWrap = "wrap"; row.style.justifyContent = "center";
      row.appendChild(goBtn("Ҳа, аз аввал ✅", doRestart));
      const c = goBtn("Бекор ✕", showModes); c.classList.add("ghost"); row.appendChild(c);
      stage().appendChild(row);
      return;
    }
    doRestart();
  }
  function doRestart(){
    global.OMAdaptive.updateLearn(ID, r => {
      if(r.attempt){ r.attempts = (r.attempts || []).concat(r.attempt).slice(-6); r.attempt = null; }
      return r;
    });
    const arr = archives();
    newAttempt(arr.length ? arr[arr.length - 1].sig : null);
    render();
  }

  function replaySource(){
    const arr = archives();
    const att = liveAtt();
    const a = arr.length ? arr[arr.length - 1] : att;
    if(a && a.steps)
      return { steps: a.steps, doneUpto: a.finishedAt ? a.steps.length : Math.max(0, a.step | 0), diff: a.diff || initDiff() };
    if(a && !a.steps)
      return { steps: topic.steps, doneUpto: a.finishedAt ? topic.steps.length : Math.max(0, a.step | 0), diff: a.diff || initDiff() };
    // Legacy records: the authored step list is the original experience.
    const r = cur();
    return { steps: topic.steps, doneUpto: topic.steps.length, diff: initDiff() };
  }
  function startReplay(){
    R.mode = "picker";
    paintHUD();
    const src = replaySource(); R.src = src; R.pDiff = src.diff; R.pRecent = [];
    coach("happy", "Машқҳое, ки ту гузарондаӣ — бозӣ боз кун! Ҳар бор ададҳои НАВ. 🎲");
    stage().innerHTML = `<div class="oml-prompt">🧩 Такрор кардани машқҳо</div>`;
    const items = src.steps.map((st, i) => ({ st, i }))
      .filter(x => global.OMLessonGen && global.OMLessonGen.isInteractive(x.st) && x.i < src.doneUpto);
    if(!items.length){
      const s = document.createElement("div"); s.className = "oml-sub";
      s.textContent = "Ҳанӯз машқи гузарондашуда нест — аввал дарсро оғоз кун!";
      stage().appendChild(s);
      const back = goBtn("← Ба интихоб", showModes); back.classList.add("ghost"); stage().appendChild(back);
      return;
    }
    if(items.length > 1){
      stage().appendChild(goBtn("▶ Ҳамаро пайваст такрор кун", () => practice(items.map(x => x.i))));
    }
    const list = document.createElement("div"); list.className = "oml-actlist";
    items.forEach(x => {
      const lb = global.OMLessonGen.stepLabel(x.st);
      const b = document.createElement("button"); b.className = "oml-act"; b.type = "button";
      b.innerHTML = `<span class="oml-act-ic">${lb.icon}</span>` +
        `<span class="oml-act-b"><b>${lb.name}</b><small>${lb.sub || ""}</small></span>` +
        `<span class="oml-act-go">▶</span>`;
      b.onclick = () => { global.OMAudio && global.OMAudio.click && global.OMAudio.click(); practice([x.i]); };
      list.appendChild(b);
    });
    stage().appendChild(list);
    const back = goBtn("← Ба интихоб", showModes); back.classList.add("ghost"); stage().appendChild(back);
  }
  function practice(idx){
    R.mode = "practice";
    R.pAtt = 0; R.pOk = 0; R.pSeed = newSeed(); R.pUsed = [];
    R.pHearts = 3; R.pZeroed = false;
    voice("ready");
    R.plan = idx.map(i => {
      const st = R.src.steps[i];
      // Generated activities → fresh numbers via gen placeholders;
      // static activities (incl. g-tagged explains) replay exactly as authored.
      return (st.g && global.OMLessonGen.canGen(st.g)) ? { t: "gen", g: st.g } : JSON.parse(JSON.stringify(st));
    });
    L.i = 0; L.tip = null;
    render();
  }
  function practiceEnd(){
    if(R.pAtt > 0){
      global.OMAdaptive.updateLearn(ID, r => {
        r.replays = (r.replays || []).concat({ at: Date.now(), att: R.pAtt, ok: R.pOk }).slice(-20);
        return r;
      });
      if(R.pOk >= R.pAtt * .6) voice("victory");
    }
    coach("victory", `Офарин! Машқҳо анҷом ёфтанд — ${R.pOk} аз ${R.pAtt} дуруст! 🏆`, "good");
    paintHUD();
    const gp = global.OMAdaptive.getGam();
    stage().innerHTML = `<div class="oml-prompt">${topic.icon} Машқҳо анҷом ёфт!</div>` +
      `<div class="oml-sub">Кӯшишҳо: ${R.pAtt} · Дуруст: ${R.pOk}</div>` +
      `<div class="oml-endline">⭐ ${gp.prXp} / ${XP_PR_CAP} XP имрӯз аз такрор · 📶 Сатҳи ${gp.level || 1}</div>`;
    const row = document.createElement("div"); row.style.display = "flex"; row.style.gap = "10px"; row.style.flexWrap = "wrap"; row.style.justifyContent = "center";
    row.appendChild(goBtn("🧩 Ба рӯйхати машқҳо", startReplay));
    const back = goBtn("🗺️ Ба харита", () => location.href = "index.html");
    back.classList.add("ghost"); row.appendChild(back);
    stage().appendChild(row);
  }

  /* ---------- mode chooser ---------- */
  function mkMode(ic, txt, sub, enabled, fn){
    const b = document.createElement("button"); b.type = "button";
    b.className = "oml-mode" + (enabled ? "" : " off");
    b.disabled = !enabled;
    b.innerHTML = `<span class="oml-mode-ic">${ic}</span><span class="oml-mode-t"><b>${txt}</b><small>${sub}</small></span>`;
    if(enabled) b.onclick = () => { global.OMAudio && global.OMAudio.click && global.OMAudio.click(); fn(); };
    return b;
  }
  function showModes(){
    R.mode = "menu";
    paintHUD();
    $("bar").style.width = "0%";
    $("stepLbl").textContent = "Реҷаи корро интихоб кун";
    coach("happy", "Салом! Дарси «" + topic.title + "» — чӣ мехоҳӣ кунӣ?");
    stage().innerHTML = `<div class="oml-prompt">${topic.icon} ${topic.title}</div>`;
    const box = document.createElement("div"); box.className = "oml-modes";
    const att = liveAtt();
    const cont = resumable();
    box.appendChild(mkMode("▶", "Идома додан",
      cont ? `Аз қадами ${(att ? (att.step | 0) : legacyResumeIdx()) + 1} идома — ҳамон машқҳо` : "Кӯшиши нимакорӣ нест",
      cont, startContinue));
    box.appendChild(mkMode("🔄", "Аз аввал оғоз кардан",
      "Кӯшиши нав бо мисолҳои нав — натиҷаҳои кӯҳна мемонанд", true, requestRestart));
    box.appendChild(mkMode("🧩", "Такрор кардани машқҳо",
      replayable() ? "Машқҳои гузарондашударо боз кун — ҳар бор нав" : "Ҳанӯз машқи гузарондашуда нест",
      replayable(), startReplay));
    stage().appendChild(box);
  }

  /* ---------- boot ---------- */
  const rec0 = cur();
  const hasHistory = !!(rec0 && (rec0.done || (rec0.step | 0) > 0 || rec0.attempt || (rec0.attempts || []).length));
  const go = params.get("go");
  if(!hasHistory){
    newAttempt(null); render();
  } else if(go === "continue" && resumable()){ startContinue(); }
  else if(go === "restart"){ requestRestart(); }
  else if(go === "replay" && replayable()){ startReplay(); }
  else showModes();
})(window);
