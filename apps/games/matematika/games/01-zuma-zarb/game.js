(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const shuffle = arr => {
    const a = arr.slice();
    for(let i=a.length-1;i>0;i--){ const j=Math.floor(Math.random()*(i+1)); [a[i],a[j]]=[a[j],a[i]]; }
    return a;
  };

  const BALL_STYLES = [
    { fill:"#ff4e6a", hi:"#ffb0bd", dark:"#9c132b" },
    { fill:"#2c92ff", hi:"#a8d8ff", dark:"#0e488f" },
    { fill:"#25c26e", hi:"#a4f7c7", dark:"#0c6936" },
    { fill:"#f5a623", hi:"#ffe699", dark:"#965805" },
    { fill:"#a955f7", hi:"#dfb8ff", dark:"#551c91" },
    { fill:"#00bfa5", hi:"#9ef7ea", dark:"#056658" }
  ];

  const DIFF_CFG = {
    easy: { speed: 18, count: 12 },
    med:  { speed: 27, count: 15 },
    hard: { speed: 38, count: 18 }
  };

  const LOCAL_KEY = "om_zuma_local_v1";
  let localData = { table: 2, completedTables: [], missed: {} };
  try{
    const r = JSON.parse(localStorage.getItem(LOCAL_KEY));
    if(r && (r.table === "mix" || (r.table >= 2 && r.table <= 12))) localData = r;
  }catch(e){}
  const saveLocal = () => { try{ localStorage.setItem(LOCAL_KEY, JSON.stringify(localData)); }catch(e){} };

  const LOGICAL = 580, CX = 290, CY = 290, BALL_R = 29, BALL_SPACING = 59;
  const PATH = (() => {
    const pts = [], N = 2200, turns = 1.95, th0 = -Math.PI * 0.72, th1 = th0 + turns * Math.PI * 2;
    const r0 = 242, r1 = 100;
    let total = 0;
    for(let i=0;i<=N;i++){
      const u = i/N, th = th0 + (th1-th0)*u, r = r0 + (r1-r0)*u;
      const x = CX + r*Math.cos(th), y = CY + r*Math.sin(th);
      if(i>0) total += Math.hypot(x-pts[i-1].x, y-pts[i-1].y);
      pts.push({ x, y, s: total });
    }
    return { pts, total };
  })();

  function posAt(s){
    const pts = PATH.pts;
    if(s <= 0){
      const p0 = pts[0], p1 = pts[1], ang = Math.atan2(p1.y-p0.y, p1.x-p0.x);
      return { x: p0.x + Math.cos(ang)*s, y: p0.y + Math.sin(ang)*s };
    }
    if(s >= PATH.total) return { x: pts[pts.length-1].x, y: pts[pts.length-1].y };
    let lo = 0, hi = pts.length - 1;
    while(lo < hi - 1){ const m = (lo+hi)>>1; if(pts[m].s <= s) lo = m; else hi = m; }
    const a = pts[lo], b = pts[hi], f = (s-a.s)/Math.max(1e-6, b.s-a.s);
    return { x: a.x + (b.x-a.x)*f, y: a.y + (b.y-a.y)*f };
  }

  const canvas = $("zzCanvas");
  const ctx = canvas.getContext("2d");
  function resizeCanvas(){
    const wrap = canvas.parentElement;
    if(!wrap) return;
    const size = Math.max(210, Math.floor(Math.min(wrap.clientWidth, wrap.clientHeight)));
    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    canvas.style.width = size + "px";
    canvas.style.height = size + "px";
    canvas.width = Math.round(size * dpr);
    canvas.height = Math.round(size * dpr);
    ctx.setTransform((size*dpr)/LOGICAL, 0, 0, (size*dpr)/LOGICAL, 0, 0);
  }
  if(typeof ResizeObserver !== "undefined") new ResizeObserver(resizeCanvas).observe(canvas.parentElement);
  window.addEventListener("resize", resizeCanvas);
  resizeCanvas();

  let shell = null;
  let G = null;
  let lastTs = 0;

  function makeWave(tbl, count){
    const list = [];
    if(tbl === "mix"){
      const pool = [];
      for(let a=2;a<=12;a++) for(let b=2;b<=12;b++) pool.push({ a, b });
      list.push(...shuffle(pool).slice(0, count));
    } else {
      const base = shuffle([1,2,3,4,5,6,7,8,9,10,11,12]).map(b => ({ a: tbl, b }));
      list.push(...base.slice(0, Math.min(count, base.length)));
      while(list.length < count){
        const b = 2 + Math.floor(Math.random()*11);
        list.push({ a: tbl, b });
      }
    }
    const prevM = (localData.missed[String(tbl)] || []).slice(0, 2);
    for(const [a,b] of prevM){ list.splice(Math.min(2, list.length), 0, { a, b }); }
    return list;
  }

  function startRound(opts){
    const d = (opts && opts.diff) || shell.getState().diff || "easy";
    const cfg = DIFF_CFG[d] || DIFF_CFG.easy;
    const qList = makeWave(localData.table, cfg.count);

    G = {
      running: true, paused: false, over: false,
      diff: d, totalGoal: qList.length,
      destroyed: 0, correct: 0, wrong: 0,
      hearts: 3, score: 0, combo: 0, bestCombo: 0,
      speed: cfg.speed, freezeTimer: 0, cooldown: 0, knockback: 0,
      angle: -Math.PI/2, recoil: 0,
      nextColor: Math.floor(Math.random()*BALL_STYLES.length),
      queue: qList, balls: [], shots: [], particles: [], popups: [],
      options: [], qStart: performance.now(), roundMissed: [],
      saidThinking: false,
      startedAt: performance.now()
    };

    const initN = Math.min(4, G.queue.length);
    for(let i=0;i<initN;i++){
      const q = G.queue.shift();
      G.balls.push({ a: q.a, b: q.b, colorIdx: Math.floor(Math.random()*BALL_STYLES.length), s: (initN-i)*BALL_SPACING + 40 });
    }
    G.balls.sort((x,y) => y.s - x.s);
    updateHUD();
    refreshOptions();
    setFeed("Барои тир андохтан ҷавоби дурустро интихоб кун!", "");
  }

  function makeOptions(a, b){
    const ok = a * b, s = new Set([ok]);
    const cands = shuffle([a*(b-1), a*(b+1), (a-1)*b, (a+1)*b, ok-1, ok+1, ok-2, ok+2, ok+10, ok-10].filter(v => v>0 && v!==ok));
    for(const c of cands){ if(s.size >= 4) break; s.add(c); }
    let k = 3; while(s.size < 4){ s.add(ok + k++); }
    return shuffle([...s]);
  }

  function refreshOptions(){
    const box = $("zzAnswers"); box.innerHTML = "";
    if(!G || !G.balls.length){ $("zzTargetQ").textContent = "⏳"; return; }
    const lead = G.balls[0];
    $("zzTargetQ").textContent = `${lead.a} × ${lead.b} = ?`;
    setBarscha("thinking");
    // Voice only on the first question of a round — a per-question MP3
    // fetch is pointless chatter and wasted network on slow links.
    if(!G.saidThinking){ G.saidThinking = true; barschaSay("thinking"); }
    G.options = makeOptions(lead.a, lead.b);
    G.qStart = performance.now();
    G.options.forEach((val, idx) => {
      const btn = document.createElement("button");
      btn.className = "zz-ans-btn";
      btn.innerHTML = `<span>${val}</span><span class="zz-khint">${idx+1}</span>`;
      btn.onclick = () => onAnswer(idx, btn);
      box.appendChild(btn);
    });
  }

  function updateHUD(){
    $("zzHearts").textContent = "❤️".repeat(Math.max(0,G.hearts)) + "🖤".repeat(Math.max(0,3-G.hearts));
    $("zzProg").textContent = `🎯 ${G.destroyed} / ${G.totalGoal}`;
    $("zzCombo").textContent = `🔥 ×${G.combo}`;
    $("zzScore").textContent = `⭐ ${G.score}`;
  }

  function setFeed(msg, cls){
    const el = $("zzFeedback");
    el.textContent = msg;
    el.className = "gs-feedback" + (cls ? " " + cls : "");
  }

  const BARSCHA_DIR = "../../../../academy/brand/mascot/expressions/";
  let curBarscha = "";
  function setBarscha(name){
    // No-op when the same expression is already shown — refreshOptions
    // runs on every question and re-assigning .src would re-trigger an
    // image fetch + decode each time even though the file is unchanged.
    if(name === curBarscha) return;
    const im = $("zzBarscha");
    if(im){ im.src = `${BARSCHA_DIR}barscha-${name}-cutout-480.webp`; }
    curBarscha = name;
  }
  function barschaSay(name){
    if(window.BarschaVoice) window.BarschaVoice.play(name);
  }

  let banT = null;
  function banner(msg){
    const el = $("zzBanner"); el.textContent = msg; el.classList.add("show");
    clearTimeout(banT); banT = setTimeout(() => el.classList.remove("show"), 1800);
  }

  function onAnswer(idx, btn){
    if(!G || !G.running || G.paused || G.over || G.cooldown > 0 || G.shots.length || !G.balls.length) return;
    OMAudio.unlock();
    const chosen = G.options[idx], lead = G.balls[0], correct = lead.a * lead.b;

    if(chosen === correct){
      G.correct++; G.combo++; G.bestCombo = Math.max(G.bestCombo, G.combo);
      btn.classList.add("correct");
      setBarscha("happy"); barschaSay("happy");
      const sec = (performance.now() - G.qStart) / 1000;
      const pts = 10 + (sec < 2.2 ? 15 : sec < 4 ? 10 : 5) + Math.min(G.combo, 8)*3;
      G.score += pts;

      const tp = posAt(lead.s), ang = Math.atan2(tp.y-CY, tp.x-CX);
      G.angle = ang; G.recoil = 10; OMAudio.shoot();
      G.shots.push({ x: CX+Math.cos(ang)*32, y: CY+Math.sin(ang)*32, tx: tp.x, ty: tp.y, colorIdx: lead.colorIdx, pts, combo: G.combo });

      const k = String(localData.table);
      if(localData.missed[k]){
        localData.missed[k] = localData.missed[k].filter(([x,y]) => !(x===lead.a && y===lead.b));
        saveLocal();
      }
      updateHUD();
    } else {
      G.wrong++; G.combo = 0;
      btn.classList.add("wrong");
      [...$("zzAnswers").children].forEach((b,i) => { if(G.options[i] === correct) b.classList.add("correct"); });
      setBarscha("encouraging");
      OMAudio.wrong();
      G.cooldown = 0.95; $("zzAnswers").classList.add("cooled");
      G.knockback = -70;
      setFeed(`Хато! ${lead.a} × ${lead.b} = ${correct} — қоида: ${lead.a}-ро ${lead.b} маротиба ҷамъ мекунем.`, "bad");

      const k = String(localData.table);
      localData.missed[k] = localData.missed[k] || [];
      if(!localData.missed[k].some(([x,y]) => x===lead.a && y===lead.b)){ localData.missed[k].push([lead.a, lead.b]); saveLocal(); }
      if(!G.roundMissed.some(m => m.a===lead.a && m.b===lead.b)) G.roundMissed.push({ a: lead.a, b: lead.b });
      if(G.queue.length > 0){ G.queue.splice(Math.min(2, G.queue.length), 0, { a: lead.a, b: lead.b }); G.totalGoal++; }
      updateHUD();
    }
  }

  function onShotHit(sh){
    if(!G || !G.balls.length) return;
    const hit = G.balls.shift(), hp = posAt(hit.s), st = BALL_STYLES[hit.colorIdx];
    G.destroyed++; OMAudio.pop(sh.combo);
    for(let i=0;i<16;i++){
      const a = Math.random()*Math.PI*2, sp = 60+Math.random()*180;
      G.particles.push({ x: hp.x, y: hp.y, vx: Math.cos(a)*sp, vy: Math.sin(a)*sp, r: 3+Math.random()*5, col: i%2?st.hi:st.fill, life: .55, maxLife: .55 });
    }
    G.popups.push({ x: hp.x, y: hp.y-10, txt: `+${sh.pts}`, life: .85, maxLife: .85 });

    if(sh.combo > 0 && sh.combo % 5 === 0){
      OMAudio.boom(); G.knockback = Math.max(G.knockback, 190);
      banner("💥 Зарбаи калон!"); setFeed("💥 Зарбаи калон! Занҷир қафо рафт!", "good");
    } else if(sh.combo > 0 && sh.combo % 3 === 0){
      OMAudio.freeze(); G.freezeTimer = Math.max(G.freezeTimer, 2.6);
      banner("❄️ Яхбандӣ! 2.6 сония бозистод!"); setFeed("❄️ Яхбандӣ фаъол шуд!", "good");
    } else {
      G.knockback = Math.max(G.knockback, 62);
      setFeed(`Офарин! ${hit.a} × ${hit.b} = ${hit.a*hit.b}`, "good");
    }

    G.nextColor = G.balls.length ? G.balls[0].colorIdx : Math.floor(Math.random()*BALL_STYLES.length);
    if(!G.balls.length && G.queue.length){
      const q = G.queue.shift();
      G.balls.push({ a: q.a, b: q.b, colorIdx: Math.floor(Math.random()*BALL_STYLES.length), s: 120 });
    }
    updateHUD();

    if(G.destroyed >= G.totalGoal && !G.balls.length && !G.queue.length){
      endRound(true);
      return;
    }
    refreshOptions();
  }

  function saveRoundResult(stats){
    try{
      PlatformBridge.saveResult({
        gameId: "zuma-zarb", gameTitle: "Зума-Зарб",
        grade: (shell.getState().grade) || 2,
        topic: stats.topic, diff: G.diff,
        total: stats.total, correct: stats.correct, wrong: stats.wrong,
        score: stats.score, won: true, seconds: stats.seconds, tip: stats.tip
      });
    }catch(e){}
  }

  function endRound(won){
    G.running = false; G.over = true;
    const tip = G.roundMissed.length
      ? "Мисолҳои зеринро такрор кунед: " + G.roundMissed.map(m => `${m.a}×${m.b}=${m.a*m.b}`).join(", ")
      : "Ҳамаи мисолҳоро аъло ҳал кардед! Сатҳи нав ё реҷаи омехтаи 2–12-ро санҷед.";
    const stats = {
      topic: localData.table === "mix" ? "Ҷадвали зарб (2–12)" : `Ҷадвали зарби ${localData.table}`,
      total: G.correct + G.wrong,
      correct: G.correct,
      wrong: G.wrong,
      score: G.score,
      won,
      tip,
      seconds: Math.max(1, Math.round((performance.now() - G.startedAt) / 1000))
    };
    if(won){
      setBarscha("victory");
      OMAudio.win();
      if(!localData.completedTables.includes(localData.table)) localData.completedTables.push(localData.table);
      // Марафон: ҷадвали навбатӣ автомат оғоз мешавад — 2→3→…→12→омехта
      const nextT = localData.table === "mix" ? null
        : (localData.table < 12 ? localData.table + 1 : "mix");
      if(nextT !== null){
        saveRoundResult(stats);
        const prevT = localData.table;
        localData.table = nextT;
        saveLocal();
        renderTables();
        const nm = nextT === "mix" ? "омехтаи 2–12" : nextT;
        banner(`🏆 Ҷадвали ${prevT} анҷом! Ҳоло: ҷадвали ${nm}`);
        setFeed(`Офарин! Ҳоло ҷадвали зарби ${nm} оғоз мешавад…`, "good");
        setTimeout(() => { if(G && G.over) startRound(); }, 1900);
        return;
      }
      saveLocal();
      renderTables();
    } else {
      setBarscha("encouraging");
    }
    shell.finish(stats);
  }

  function update(dt){
    if(!G || !G.running || G.paused || G.over) return;
    if(G.cooldown > 0){
      G.cooldown -= dt;
      if(G.cooldown <= 0){ G.cooldown = 0; $("zzAnswers").classList.remove("cooled"); [...$("zzAnswers").children].forEach(b=>b.classList.remove("wrong","correct")); }
    }
    if(G.recoil > 0) G.recoil = Math.max(0, G.recoil - dt*45);

    for(let i=G.shots.length-1;i>=0;i--){
      const sh = G.shots[i];
      if(G.balls.length){ const tp = posAt(G.balls[0].s); sh.tx = tp.x; sh.ty = tp.y; }
      const dx = sh.tx-sh.x, dy = sh.ty-sh.y, d = Math.hypot(dx,dy), step = 980*dt;
      if(d <= step + BALL_R*0.6){ G.shots.splice(i,1); onShotHit(sh); }
      else { sh.x += (dx/d)*step; sh.y += (dy/d)*step; }
    }
    for(let i=G.particles.length-1;i>=0;i--){
      const p = G.particles[i]; p.x += p.vx*dt; p.y += p.vy*dt; p.vx *= .94; p.vy *= .94; p.life -= dt;
      if(p.life <= 0) G.particles.splice(i,1);
    }
    for(let i=G.popups.length-1;i>=0;i--){
      const pp = G.popups[i]; pp.y -= 36*dt; pp.life -= dt;
      if(pp.life <= 0) G.popups.splice(i,1);
    }

    if(G.freezeTimer > 0) G.freezeTimer = Math.max(0, G.freezeTimer - dt);

    if(G.balls.length){
      let move = G.freezeTimer <= 0 ? G.speed * (G.balls[0].s < 280 ? 2.2 : 1.0) * dt : 0;
      if(Math.abs(G.knockback) > 1){ move -= G.knockback*dt; G.knockback *= Math.pow(0.03, dt); } else G.knockback = 0;
      G.balls[0].s = Math.max(40, G.balls[0].s + move);
      for(let i=1;i<G.balls.length;i++){
        const ts = G.balls[i-1].s - BALL_SPACING;
        G.balls[i].s = G.balls[i].s < ts ? Math.min(ts, G.balls[i].s + Math.max(move, 160*dt)) : ts;
      }
      while(G.queue.length){
        const tail = G.balls[G.balls.length-1].s;
        if(tail >= BALL_SPACING){ const q = G.queue.shift(); G.balls.push({ a: q.a, b: q.b, colorIdx: Math.floor(Math.random()*BALL_STYLES.length), s: tail - BALL_SPACING }); }
        else break;
      }
      const lp = posAt(G.balls[0].s), want = Math.atan2(lp.y-CY, lp.x-CX);
      let diff = want - G.angle; while(diff>Math.PI) diff -= Math.PI*2; while(diff<-Math.PI) diff += Math.PI*2;
      G.angle += diff * Math.min(1, dt*10);

      if(G.balls[0].s >= PATH.total - 10){
        OMAudio.hurt(); G.hearts--; G.combo = 0;
        const hb = G.balls.shift(); if(hb) G.queue.push({ a: hb.a, b: hb.b });
        G.knockback = 250; updateHUD();
        if(G.hearts <= 0){ endRound(false); return; }
        banner("⚠️ Тӯб ба ғор даромад! 1 ҷон кам шуд!");
        refreshOptions();
      }
    } else if(G.queue.length){
      const q = G.queue.shift();
      G.balls.push({ a: q.a, b: q.b, colorIdx: Math.floor(Math.random()*BALL_STYLES.length), s: 90 });
      refreshOptions();
    }
  }

  function drawMarble(x, y, r, colorIdx, text, isLead, frozen){
    const st = BALL_STYLES[colorIdx % BALL_STYLES.length];
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.4)"; ctx.beginPath(); ctx.arc(x+2, y+4, r, 0, Math.PI*2); ctx.fill();
    if(isLead){
      ctx.strokeStyle = "#ffe066"; ctx.lineWidth = 3.5;
      ctx.beginPath(); ctx.arc(x, y, r + 5 + Math.sin(performance.now()*0.01)*2.5, 0, Math.PI*2); ctx.stroke();
    }
    const g = ctx.createRadialGradient(x-r*.32, y-r*.35, r*.1, x, y, r);
    g.addColorStop(0, frozen ? "#e6fbff" : st.hi);
    g.addColorStop(0.55, frozen ? "#4ec8f0" : st.fill);
    g.addColorStop(1, frozen ? "#145c80" : st.dark);
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI*2); ctx.fill();
    ctx.fillStyle = "rgba(255,255,255,0.45)";
    ctx.beginPath(); ctx.ellipse(x-r*.3, y-r*.36, r*.26, r*.14, -0.5, 0, Math.PI*2); ctx.fill();
    if(text){
      ctx.font = `900 ${Math.round(r*0.66)}px 'Segoe UI', Arial, sans-serif`;
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.lineWidth = 4; ctx.strokeStyle = "rgba(0,0,0,0.82)"; ctx.strokeText(text, x, y+1);
      ctx.fillStyle = "#fff"; ctx.fillText(text, x, y+1);
    }
    ctx.restore();
  }

  function draw(){
    ctx.clearRect(-2, -2, LOGICAL+4, LOGICAL+4);
    ctx.save();
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); PATH.pts.forEach((p,i)=> i===0 ? ctx.moveTo(p.x,p.y) : ctx.lineTo(p.x,p.y));
    ctx.strokeStyle = "#061511"; ctx.lineWidth = 68; ctx.stroke();
    ctx.strokeStyle = "#194a3d"; ctx.lineWidth = 58; ctx.stroke();
    ctx.strokeStyle = "#11372d"; ctx.lineWidth = 44; ctx.stroke();
    ctx.restore();

    const pEnd = PATH.pts[PATH.pts.length-1];
    ctx.save(); ctx.translate(pEnd.x, pEnd.y);
    ctx.strokeStyle = "#d49b35"; ctx.lineWidth = 4; ctx.fillStyle = "#1a0d06";
    ctx.beginPath(); ctx.arc(0,0,24,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.font = "20px sans-serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillText("🕳️", 0, 1);
    ctx.restore();

    if(!G) return;
    if(G.balls.length){
      const lp = posAt(G.balls[0].s);
      ctx.save(); ctx.setLineDash([6,8]); ctx.strokeStyle = "rgba(255,224,120,0.28)"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(CX,CY); ctx.lineTo(lp.x,lp.y); ctx.stroke(); ctx.restore();
    }
    for(let i=G.balls.length-1;i>=0;i--){
      const b = G.balls[i]; if(b.s < -10) continue;
      const p = posAt(b.s), isLead = i===0;
      drawMarble(p.x, p.y, isLead ? BALL_R+2 : BALL_R, b.colorIdx, `${b.a}×${b.b}`, isLead, G.freezeTimer>0);
    }
    for(const sh of G.shots) drawMarble(sh.x, sh.y, 16, sh.colorIdx, "", false, false);

    // Пушка
    ctx.save(); ctx.translate(CX, CY); ctx.rotate(G.angle); ctx.translate(-G.recoil, 0);
    ctx.fillStyle = "#238f52"; ctx.strokeStyle = "#ffd35c"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(0,0,34,0,Math.PI*2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#d49b35"; ctx.beginPath();
    if(ctx.roundRect) ctx.roundRect(18,-11,24,22,6); else ctx.rect(18,-11,24,22);
    ctx.fill();
    for(const ey of [-15,15]){
      ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(6,ey,8,0,Math.PI*2); ctx.fill();
      ctx.fillStyle = "#111"; ctx.beginPath(); ctx.arc(9,ey,4,0,Math.PI*2); ctx.fill();
    }
    ctx.restore();

    for(const p of G.particles){
      ctx.save(); ctx.globalAlpha = Math.max(0, p.life/p.maxLife); ctx.fillStyle = p.col;
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI*2); ctx.fill(); ctx.restore();
    }
    for(const pp of G.popups){
      ctx.save(); ctx.globalAlpha = Math.max(0, pp.life/pp.maxLife);
      ctx.font = "900 20px sans-serif"; ctx.textAlign = "center";
      ctx.strokeStyle = "#000"; ctx.lineWidth = 4; ctx.strokeText(pp.txt, pp.x, pp.y);
      ctx.fillStyle = "#ffe680"; ctx.fillText(pp.txt, pp.x, pp.y); ctx.restore();
    }
  }

  function renderTables(){
    const bar = $("zzTableBar");
    bar.innerHTML = `<span style="font-size:12.5px;font-weight:800;">Ҷадвали зарб:</span>`;
    for(let t=2; t<=12; t++){
      const b = document.createElement("button");
      b.className = "zz-lv" + (localData.table===t?" cur":"") + (localData.completedTables.includes(t)?" done":"");
      b.textContent = t;
      b.onclick = () => { OMAudio.click(); localData.table = t; saveLocal(); renderTables(); startRound(); };
      bar.appendChild(b);
    }
    const mx = document.createElement("button");
    mx.className = "zz-lv" + (localData.table==="mix"?" cur":"") + (localData.completedTables.includes("mix")?" done":"");
    mx.textContent = "🎲 2–12";
    mx.onclick = () => { OMAudio.click(); localData.table = "mix"; saveLocal(); renderTables(); startRound(); };
    bar.appendChild(mx);
  }

  function loop(ts){
    if(!lastTs) lastTs = ts;
    const dt = Math.min(0.05, (ts - lastTs)/1000);
    lastTs = ts;
    update(dt);
    draw();
    requestAnimationFrame(loop);
  }

  window.addEventListener("keydown", e => {
    if(e.key >= "1" && e.key <= "4"){
      const btn = $("zzAnswers").children[Number(e.key)-1];
      if(btn) btn.click();
    }
  });

  if(window.OMRewards && OMRewards.evaluateAchievements){
    const ev0 = OMRewards.evaluateAchievements;
    OMRewards.evaluateAchievements = function(){
      const r = ev0.apply(this, arguments);
      if(r && r.length) setBarscha("reward");
      return r;
    };
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = OMGameShell.init({
      gameId: "zuma-zarb",
      title: "Зума-Зарб",
      emoji: "🐸",
      minGrade: 2, maxGrade: 9,
      onStart: o => startRound(o),
      onPause: p => {
        if(G) G.paused = p;
        if(p){ setBarscha("resting"); barschaSay("resting"); }
        else if(G && !G.over) setBarscha("thinking");
      }
    });
    renderTables();
    startRound(shell.getState());
    requestAnimationFrame(loop);
  });
})();
