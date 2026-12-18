(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  const D = global.OGGeoData;
  const C = D.C, CATS = D.CATS, NEI = D.NEI, ISO = D.ISO, IDX = D.IDX, CCF = D.CCF;

  const ROUNDS = 10;
  const state = {
    mode: "explore", quiz: false,
    order: [], cur: 0, correct: 0, wrong: 0, score: 0, streak: 0,
    waiting: false
  };
  let shell = null;

  // ---------- Геометрия ва проексия ----------
  let canvas, ctx2, projection, pathGen, graticule, sphere;
  let feats = [];                 // {geo, idx|-1, iso|null, name}
  let rot = [ -68, -38, 0 ];      // аввал ба Тоҷикистон нигаронда шудааст
  let baseScale = 1, zoomK = 1;   // scale = baseScale * zoomK
  let selIdx = -1;                // давлати интихобшуда
  let lastInteract = 0;
  let flyAnim = null;             // {t0, dur, from:[lon,lat], to:[lon,lat]}

  const FILL_UNKNOWN = "#94a3b8", FILL_SEL = "#fbbf24";
  const OCEAN_TOP = "#1d4ed8", OCEAN_BOT = "#0b1e4b";

  function libsOk(){
    return global.d3 && global.d3.geoOrthographic && global.d3.geoPath &&
           global.topojson && global.OGWorldTopo && global.OGIson;
  }

  function initGlobe(){
    canvas = $("gbCanvas");
    ctx2 = canvas.getContext("2d");
    if(!ctx2){ showFallback(); return false; }

    sphere = { type: "Sphere" };
    graticule = global.d3.geoGraticule10();
    projection = global.d3.geoOrthographic().clipAngle(90).rotate(rot);
    pathGen = global.d3.geoPath(projection, ctx2);

    const fc = global.topojson.feature(global.OGWorldTopo, global.OGWorldTopo.objects.countries);
    feats = fc.features.map(function(f){
      const a2 = global.OGIson[String(f.id)];
      const idx = a2 !== undefined && IDX[a2] !== undefined ? IDX[a2] : -1;
      return { geo: f, idx: idx, iso: a2 || null,
               name: (f.properties && f.properties.name) || "" };
    });
    resize();
    bindInput();
    requestAnimationFrame(tick);
    return true;
  }

  function showFallback(){
    $("gbWrap").style.display = "none";
    $("gbFallback").style.display = "block";
    $("gbCard").style.display = "none";
  }

  function resize(){
    const w = $("gbWrap").clientWidth;
    if(!w) return;
    const h = Math.max(280, Math.min(w, Math.round(w * 0.78), 560));
    const dpr = global.devicePixelRatio || 1;
    canvas.style.height = h + "px";
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    ctx2.setTransform(dpr, 0, 0, dpr, 0, 0);
    canvas._w = w; canvas._h = h;
    baseScale = (Math.min(w, h) / 2) - 8;
    projection.translate([w / 2, h / 2]).scale(baseScale * zoomK);
    draw();
  }

  function draw(){
    if(!ctx2) return;
    const w = canvas._w, h = canvas._h;
    ctx2.clearRect(0, 0, w, h);

    const R = projection.scale();
    const cx = w / 2, cy = h / 2;
    const g = ctx2.createRadialGradient(cx - R * .3, cy - R * .35, R * .1, cx, cy, R);
    g.addColorStop(0, OCEAN_TOP); g.addColorStop(1, OCEAN_BOT);
    ctx2.beginPath();
    pathGen.context(ctx2)(sphere);
    ctx2.fillStyle = g; ctx2.fill();
    ctx2.lineWidth = 1.4; ctx2.strokeStyle = "rgba(191,219,254,.5)"; ctx2.stroke();

    ctx2.beginPath();
    pathGen.context(ctx2)(graticule);
    ctx2.lineWidth = .5; ctx2.strokeStyle = "rgba(147,197,253,.22)"; ctx2.stroke();

    feats.forEach(function(f){
      ctx2.beginPath();
      pathGen.context(ctx2)(f.geo);
      ctx2.fillStyle = f.idx === selIdx ? FILL_SEL
        : (f.idx >= 0 ? CCF[C[f.idx][2]] : FILL_UNKNOWN);
      ctx2.fill();
      ctx2.lineWidth = .6;
      ctx2.strokeStyle = "rgba(255,255,255,.65)";
      ctx2.stroke();
    });
  }

  // ---------- Ҳаракат: drag / зум / аниматсия ----------
  function markInteract(){ lastInteract = Date.now(); flyAnim = null; }

  function bindInput(){
    const el = canvas;
    const pts = new Map();
    let dragStart = null, rotStart = null, moved = 0, pinchDist = 0;

    el.addEventListener("pointerdown", function(ev){
      el.setPointerCapture(ev.pointerId);
      pts.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
      markInteract();
      if(pts.size === 1){
        dragStart = [ev.offsetX, ev.offsetY];
        rotStart = rot.slice();
        moved = 0;
      } else if(pts.size === 2){
        const a = pts.values().next().value, it = pts.values();
        it.next(); const b = it.next().value;
        pinchDist = Math.hypot(a[0] - b[0], a[1] - b[1]);
        dragStart = null;
      }
    });

    el.addEventListener("pointermove", function(ev){
      if(!pts.has(ev.pointerId)) return;
      pts.set(ev.pointerId, [ev.offsetX, ev.offsetY]);
      markInteract();
      if(pts.size === 2){
        const it = pts.values();
        const a = it.next().value, b = it.next().value;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]);
        if(pinchDist > 0) setZoom(zoomK * (d / pinchDist));
        pinchDist = d;
      } else if(dragStart){
        const dx = ev.offsetX - dragStart[0], dy = ev.offsetY - dragStart[1];
        moved = Math.max(moved, Math.hypot(dx, dy));
        // дараҷа барои ҳар пиксел: гардонидан бо суръати ҷойивазкунии нуқта
        const k = 180 / (Math.PI * projection.scale());
        rot[0] = rotStart[0] + dx * k;
        rot[1] = Math.max(-85, Math.min(85, rotStart[1] - dy * k));
        projection.rotate(rot);
        draw();
      }
    });

    function endPointer(ev){
      if(!pts.has(ev.pointerId)) return;
      pts.delete(ev.pointerId);
      if(pts.size === 0 && dragStart && moved < 6){
        onGlobeClick(ev.offsetX, ev.offsetY);
      }
      if(pts.size === 1){
        const p = pts.values().next().value;
        dragStart = p; rotStart = rot.slice();
      } else if(pts.size === 0){
        dragStart = null;
      }
    }
    el.addEventListener("pointerup", endPointer);
    el.addEventListener("pointercancel", endPointer);

    el.addEventListener("wheel", function(ev){
      ev.preventDefault();
      markInteract();
      setZoom(zoomK * (ev.deltaY < 0 ? 1.12 : 0.89));
    }, { passive: false });

    global.addEventListener("resize", resize);
  }

  function setZoom(k){
    zoomK = Math.max(0.75, Math.min(4, k));
    projection.scale(baseScale * zoomK);
    draw();
  }

  function tick(){
    const st = shell && shell.getState();
    const paused = st && st.paused;
    if(flyAnim){
      const t = Math.min(1, (Date.now() - flyAnim.t0) / flyAnim.dur);
      const e = t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      rot[0] = flyAnim.from[0] + flyAnim.dlon * e;
      rot[1] = flyAnim.from[1] + (flyAnim.to[1] - flyAnim.from[1]) * e;
      projection.rotate(rot);
      if(t >= 1) flyAnim = null;
      draw();
    } else if(!paused && state.mode === "explore" && Date.now() - lastInteract > 5000){
      rot[0] += 0.06;
      projection.rotate(rot);
      draw();
    }
    requestAnimationFrame(tick);
  }

  function flyTo(lon, lat){
    let dlon = -lon - rot[0];
    while(dlon > 180) dlon -= 360;
    while(dlon < -180) dlon += 360;
    flyAnim = { t0: Date.now(), dur: 800, from: rot.slice(), to: [rot[0] + dlon, -lat], dlon: dlon };
    lastInteract = Date.now();
  }

  function flyToFeature(f){
    const c = global.d3.geoCentroid(f.geo);
    flyTo(c[0], c[1]);
  }

  // ---------- Клик / интихоби давлат ----------
  function featureAt(x, y){
    const inv = projection.invert([x, y]);
    if(!inv) return null;
    for(let i = 0; i < feats.length; i++){
      if(global.d3.geoContains(feats[i].geo, inv)) return feats[i];
    }
    return null;
  }

  function onGlobeClick(x, y){
    if(state.waiting) return;
    const st = shell && shell.getState();
    if(st && st.paused) return;
    const f = featureAt(x, y);
    if(!f || f.idx < 0){
      if(state.mode !== "quiz") { selIdx = -1; draw(); $("gbCard").style.display = "none"; }
      return;
    }
    const e = C[f.idx];
    if(state.mode === "quiz" && state.quiz){
      answerQuiz(e, f);
    } else {
      selIdx = f.idx;
      draw();
      showCard(e);
    }
  }

  function selectCountry(i, fly){
    selIdx = i;
    draw();
    showCard(C[i]);
    if(fly){
      const f = feats.find(function(x){ return x.idx === i; });
      if(f) flyToFeature(f);
    }
  }

  // ---------- Корти давлат ----------
  function showCard(e){
    const iso = ISO[e._i];
    $("gbFlag").textContent = D.flagEmoji(iso);
    $("gbName").textContent = e[0];
    $("gbCap").textContent = "пойтахт: " + e[1];
    $("gbMeta").innerHTML =
      "Қитъа: <b>" + CATS[e[2]] + "</b> · Аҳолӣ: <b>≈ " + e[3] +
      " млн</b> · Масоҳат: <b>≈ " + e[4] + " ҳаз. км²</b><br>" +
      "<span style=\"font-size:.78rem;color:#94a3b8\">Рамзи ISO: " + iso.toUpperCase() +
      " · Аҳолӣ ва масоҳат — қиматҳои тақрибӣ</span>";
    const nei = $("gbNei");
    nei.innerHTML = "";
    const list = NEI[e[0]];
    if(!list){
      nei.innerHTML = "<span class=\"none\">Ҷазира — ҳамсарҳади хушкӣ надорад</span>";
    } else {
      list.forEach(function(n){
        const s = document.createElement("span");
        s.textContent = n;
        const hit = C.find(function(x){ return x[0] === n; });
        if(hit) s.addEventListener("click", function(ev){ ev.stopPropagation(); selectCountry(hit._i, true); });
        else s.classList.add("none");
        nei.appendChild(s);
      });
    }
    $("gbCard").style.display = "block";
    $("gbCard").scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  // ---------- Ҷустуҷӯ ----------
  function applySearch(){
    const q = $("gbQ").value.trim().toLowerCase();
    if(!q) return;
    const hits = [];
    C.forEach(function(e, i){
      if(e[0].toLowerCase().indexOf(q) !== -1 ||
         e[1].toLowerCase().indexOf(q) !== -1) hits.push(i);
    });
    if(hits.length === 1){
      selectCountry(hits[0], true);
      feedback("Ёфт шуд: " + C[hits[0]][0] + " — глобус ба он гардонида шуд.");
    } else {
      feedback(hits.length ? "Ёфт шуд: " + hits.length + " давлат — номи пурраро нависед."
                           : "Ҳеҷ чиз ёфт нашуд.");
    }
  }

  // ---------- Реҷаи санҷиш ----------
  function poolForDiff(diff){
    const lim = diff === "easy" ? 300 : (diff === "med" ? 60 : 0);
    const pool = [];
    C.forEach(function(e, i){
      if(!feats.some(function(f){ return f.idx === i; })) return;
      if(e[4] >= lim) pool.push(i);
    });
    return pool;
  }

  function startQuiz(){
    const st = shell.getState();
    const pool = poolForDiff(st.diff).slice();
    for(let i = pool.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = pool[i]; pool[i] = pool[j]; pool[j] = tmp;
    }
    state.order = pool.slice(0, ROUNDS);
    state.cur = 0; state.correct = 0; state.wrong = 0;
    state.score = 0; state.streak = 0;
    state.quiz = true; state.waiting = false;
    selIdx = -1; draw();
    $("gbCard").style.display = "none";
    $("gbControls").style.display = "none";
    nextQuestion();
  }

  function nextQuestion(){
    if(state.cur >= state.order.length){ endQuiz(); return; }
    const e = C[state.order[state.cur]];
    $("gbQuestion").innerHTML = "Саволи " + (state.cur + 1) + "/" + state.order.length +
      " — дар глобус ёбед: <em>" + e[0] + "</em>";
    $("gbQuestion").style.display = "block";
    $("gbRound").textContent = "Савол: " + (state.cur + 1) + " / " + state.order.length;
    $("gbStatus").textContent = "🎯 Дар куҷост?";
    state.waiting = false;
  }

  function answerQuiz(e, f){
    const target = state.order[state.cur];
    state.waiting = true;
    if(e._i === target){
      state.correct++; state.streak++;
      state.score += 10 + Math.min(5, state.streak);
      selIdx = e._i; draw();
      global.OGAudio.success ? global.OGAudio.success() : global.OGAudio.click();
      feedback("Дуруст! " + e[0] + " — пойтахт: " + e[1] + ".");
    } else {
      state.wrong++; state.streak = 0;
      selIdx = target; draw();
      const tf = feats.find(function(x){ return x.idx === target; });
      if(tf) flyToFeature(tf);
      global.OGAudio.click();
      feedback("Нодуруст — ин " + e[0] + " буд. " + C[target][0] +
        " бо ранги зард нишон дода шуд (пойтахт: " + C[target][1] + ").");
    }
    $("gbScore").textContent = "Хол: " + state.score;
    $("gbStreak").textContent = "🔥 " + state.streak;
    state.cur++;
    setTimeout(function(){
      if(selIdx !== target) { selIdx = -1; draw(); }
      if(state.quiz) nextQuestion();
    }, 1400);
  }

  function endQuiz(){
    state.quiz = false;
    $("gbQuestion").style.display = "none";
    $("gbQuestion").innerHTML = "";
    $("gbStatus").textContent = "🌍 Омӯзиш";
    $("gbRound").textContent = "Реҷа: санҷиш";
    shell.finish({
      topic: "Глобус — ёфтани давлатҳо",
      total: state.order.length,
      correct: state.correct,
      wrong: state.wrong,
      score: state.score,
      won: state.correct >= Math.ceil(state.order.length * 0.6)
    });
    $("gbControls").style.display = "";
    $("gbStartBtn").textContent = "🔄 Такрори санҷиш";
  }

  // ---------- Реҷаҳо ----------
  function setMode(mode){
    state.mode = mode;
    state.quiz = false;
    selIdx = -1; draw();
    $("gbModeExplore").classList.toggle("active", mode === "explore");
    $("gbModeQuiz").classList.toggle("active", mode === "quiz");
    $("gbQuestion").style.display = "none";
    $("gbControls").style.display = mode === "quiz" ? "" : "none";
    $("gbCard").style.display = "none";
    $("gbStatus").textContent = mode === "quiz" ? "🎯 Санҷиш" : "🌍 Омӯзиш";
    $("gbRound").textContent = "Реҷа: " + (mode === "quiz" ? "санҷиш" : "омӯзиш");
    feedback(mode === "quiz"
      ? "«Оғози санҷиш»-ро пахш кунед — " + ROUNDS + " давлатро дар глобус пайдо мешавед."
      : "Глобусро гардонед ва давлатро пахш кунед — корти маълумотӣ кушода мешавад.");
  }

  function feedback(msg){ $("gbFeedback").textContent = msg; }

  // ---------- Оғоз ----------
  function init(){
    if(!libsOk() || !initGlobe()){
      showFallback();
    } else {
      $("gbTjBtn").addEventListener("click", function(){
        global.OGAudio.click();
        selectCountry(IDX["tj"], true);
      });
      $("gbQ").addEventListener("input", applySearch);
      $("gbClose").addEventListener("click", function(){
        $("gbCard").style.display = "none";
        selIdx = -1; draw();
      });
      $("gbModeExplore").addEventListener("click", function(){ global.OGAudio.click(); setMode("explore"); });
      $("gbModeQuiz").addEventListener("click", function(){ global.OGAudio.click(); setMode("quiz"); });
      $("gbStartBtn").addEventListener("click", function(){ global.OGAudio.click(); startQuiz(); });
    }

    shell = global.OGLabShell.init({
      gameId: "globus-3d",
      title: "Глобуси интерактивӣ",
      emoji: "🌍",
      minGrade: 1, maxGrade: 11,
      onStart: function(){
        if(state.mode === "quiz") startQuiz();
      },
      onPause: function(paused){
        feedback(paused ? "Машқ боздошта шуд." : "Идома!");
      }
    });

    setMode("explore");
    // баъди кушодаш — глобус ба Тоҷикистон парвоз мекунад
    setTimeout(function(){
      const f = feats.find(function(x){ return x.idx === IDX["tj"]; });
      if(f) flyToFeature(f);
    }, 400);
  }

  document.addEventListener("DOMContentLoaded", init);
})(window);
