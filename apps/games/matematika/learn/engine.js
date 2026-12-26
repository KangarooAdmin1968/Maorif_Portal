/* OMLesson — interactive lesson engine for the new Mathematics World.
   Reads topic content from OMLessons (learn/g1prep.js), records every
   attempt via OMAdaptive (om_adaptive_v1), drives Barscha expressions
   and the existing voice module. No libraries, no autoplay. */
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

  const topicId = new URLSearchParams(location.search).get("t");
  const LESSONS = global.OMLessons || {};
  // No ?t → pick the first lesson not yet completed (resume-friendly).
  const ORDER = LESSONS.ORDER || Object.keys(LESSONS);
  let topic = topicId ? LESSONS[topicId] : null;
  if(!topic){
    const done = global.OMAdaptive.getLearn();
    const next = ORDER.find(id => !(done[id] && done[id].done));
    topic = LESSONS[next]; if(!topicId && next) history.replaceState(null,"", "?t=" + next);
  }
  const ID = topic ? (topicId || ORDER.find(k => LESSONS[k] === topic)) : null;

  if(!topic){ $("stage").innerHTML = `<div class="oml-prompt">Ин дарс ҳанӯз омода нест 🛠️</div>`; return; }

  document.title = topic.title + " — Олами Математика";
  $("lessonTitle").textContent = topic.icon + " " + topic.title;

  const L = { i: 0, att: 0, ok: 0 };
  const prev = global.OMAdaptive.getLearn()[ID];
  if(prev && !prev.done && prev.step > 0 && prev.step < topic.steps.length) L.i = prev.step;

  const store = extra => global.OMAdaptive.setLearn(ID,
    Object.assign({ step: L.i, done: false, at: Date.now() }, extra || {}));

  const rec = (ok, tag) => { L.att++; if(ok) L.ok++; global.OMAdaptive.recordResult(ID, ok, ok ? null : (tag || "step-" + L.i)); };

  function coach(expr, say, cls){
    $("coachImg").src = EXPR(expr);
    const s = $("coachSay"); s.textContent = say; s.className = "oml-say" + (cls ? " " + cls : "");
  }
  const stage = () => $("stage");
  function goBtn(txt, fn){
    const b = document.createElement("button");
    b.className = "oml-go"; b.type = "button"; b.textContent = txt || "Баъдӣ ➜"; b.onclick = fn;
    return b;
  }
  function progress(){
    $("bar").style.width = (L.i / topic.steps.length * 100) + "%";
    $("stepLbl").textContent = `Қадами ${Math.min(L.i + 1, topic.steps.length)} аз ${topic.steps.length}`;
  }
  function next(){ L.i++; store(); L.i < topic.steps.length ? render() : finish(); }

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
    tap(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const row = document.createElement("div"); row.className = "oml-items";
      (st.items || []).forEach((it, idx) => {
        const el = itemEl(it, true);
        el.onclick = () => {
          if(el.classList.contains("hit") || el.classList.contains("dim")) return;
          const good = st.ok.includes(idx);
          rec(good, "tap:" + (st.prompt || "").slice(0, 30));
          if(good){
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
    },
    pairs(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt}</div>`;
      const grid = document.createElement("div"); grid.className = "oml-pairs";
      const cards = st.cards.map((c, i) => ({ e: c, i })).sort(() => Math.random() - .5);
      let open = [], locked = 0;
      cards.forEach(cd => {
        const b = document.createElement("button");
        b.className = "oml-card"; b.type = "button"; b.dataset.e = cd.e; b.textContent = "❓";
        b.onclick = () => {
          if(b.classList.contains("open") || b.classList.contains("done") || open.length === 2) return;
          b.classList.add("open"); b.textContent = cd.e; open.push(b);
          if(open.length === 2){
            const match = open[0].dataset.e === open[1].dataset.e;
            rec(match, "pairs");
            if(match){
              locked += 2;
              setTimeout(() => {
                open.forEach(o => o.classList.replace("open", "done")); open = [];
                if(locked === cards.length){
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
    },
    drop(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const irow = document.createElement("div"); irow.className = "oml-items";
      const zrow = document.createElement("div"); zrow.className = "oml-zones";
      let placed = 0, sel = null;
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
        irow.appendChild(el);
      });
      stage().appendChild(irow); stage().appendChild(zrow);
    },
    order(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const src = document.createElement("div"); src.className = "oml-items";
      const dst = document.createElement("div"); dst.className = "oml-items oml-order-dst";
      const n = st.items.length;
      let need = 0;
      const perm = st.items.map((it, rank) => ({ it, rank }));
      do { perm.sort(() => Math.random() - .5); }
      while(n > 1 && perm.every((p, i) => p.rank === i));
      perm.forEach(p => {
        const el = itemEl(p.it, true);
        el.dataset.rank = p.rank;
        el.onclick = () => {
          if(el.parentElement === dst) return;
          const good = p.rank === need;
          rec(good, "order:" + need);
          if(good){
            dst.appendChild(el); el.classList.add("hit"); need++;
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
        src.appendChild(el);
      });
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
    manip(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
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
      for(let k = 0; k < pool; k++) home.appendChild(makeMovable());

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
    count(st){
      coach("thinking", st.say || st.prompt || "");
      stage().innerHTML = `<div class="oml-prompt">${st.prompt || ""}</div>`;
      const box = document.createElement("div"); box.className = "oml-items oml-count";
      let cnt = 0;
      const lbl = document.createElement("div");
      lbl.className = "oml-count-lbl"; lbl.textContent = "Шумориш: 0";
      (st.items || []).forEach(it => {
        const el = itemEl(typeof it === "string" ? { e: it } : it, true);
        el.onclick = () => {
          if(el.classList.contains("cnt")) return;
          el.classList.add("cnt"); cnt++;
          lbl.textContent = "Шумориш: " + cnt;
        };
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
    game(st){
      coach("thinking", st.say || st.prompt || "");
      let r = 0, score = 0;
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
            setTimeout(() => { r++; play(); }, 1100);
          };
          row.appendChild(el);
        });
        stage().appendChild(row);
      };
      stage().innerHTML = "";
      play();
    },
    mastery(st){
      coach("thinking", st.say || st.prompt || "");
      let qi = 0;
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
            setTimeout(() => { qi++; ask(); }, 1400);
          };
          box.appendChild(b);
        });
        stage().appendChild(box);
      };
      stage().innerHTML = ""; ask();
    },
    outro(st){
      const st8 = global.OMAdaptive.statusOf(ID);
      const score = global.OMAdaptive.scoreOf(ID);
      const done = global.OMAdaptive.getLearn();
      const nxt = ORDER[ORDER.indexOf(ID) + 1];
      let msg;
      if(st8 === "mastered") msg = "Офарин! Як қадам пеш рафтӣ! Мавзӯъ пурра азбар шуд — Барсча аз ту фахр мекунад! 🏆";
      else if(score >= 0.7) msg = "Офарин! Як қадам пеш рафтӣ! Мавзӯъ қариб азбар шуд — як маротиба дигар такрор кун. 🌟";
      else msg = "Қадами аввал гузошта шуд! Фикр накун — машқ ин мавзӯъро осон мекунад. 🌱";
      coach(score >= 0.5 ? "victory" : "encouraging", msg, score >= 0.5 ? "good" : "bad");
      if(score >= 0.5) voice("lesson-complete");
      stage().innerHTML =
        `<div class="oml-prompt">${topic.icon} Дарс анҷом ёфт!</div>` +
        `<div class="oml-sub">Кӯшишҳо: ${L.att} · Дуруст: ${L.ok} · Ҳолат: ` +
        ({mastered:"✅ Азбаршуда", review:"🔁 Такрор", weak:"📖 Омӯзиш лозим", learning:"📚 Омӯхта шуда истодааст", new:"🆕 Нав"}[st8] || st8) + `</div>`;
      const row = document.createElement("div"); row.style.display = "flex"; row.style.gap = "10px"; row.style.flexWrap = "wrap";
      if(nxt && LESSONS[nxt]){
        const b = goBtn(`Мавзӯъи навбатӣ: ${LESSONS[nxt].title} ➜`, () => location.href = "learn.html?t=" + nxt);
        row.appendChild(b);
      }
      const again = goBtn("Такрор кардан 🔁", () => { L.i = 0; L.att = 0; L.ok = 0; store(); render(); });
      again.classList.add("ghost"); row.appendChild(again);
      const back = goBtn("Ба харита 🗺️", () => location.href = "index.html");
      back.classList.add("ghost"); row.appendChild(back);
      stage().appendChild(row);
      store({ step: topic.steps.length, done: true });
    }
  };

  function render(){
    progress();
    const st = topic.steps[L.i];
    if(RENDER[st.t]) RENDER[st.t](st);
    else next();
  }
  function finish(){ /* outro step handles the finish */ }

  render();
})(window);
