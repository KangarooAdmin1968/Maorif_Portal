(function(){
  "use strict";
  const $ = id => document.getElementById(id);
  const rnd = (a, b) => a + Math.random() * (b - a);

  // ============ АСБОБҲО (расм дар canvas) ============
  function beaker(ctx, x, y, w, h){
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - w / 2, y - h);
    ctx.lineTo(x - w / 2, y - 8);
    ctx.quadraticCurveTo(x - w / 2, y, x - w / 2 + 8, y);
    ctx.lineTo(x + w / 2 - 8, y);
    ctx.quadraticCurveTo(x + w / 2, y, x + w / 2, y - 8);
    ctx.lineTo(x + w / 2, y - h);
    ctx.stroke();
  }
  function water(ctx, x, y, w, h, lvl, color){
    if(lvl <= 0) return;
    const wy = y - h * lvl;
    ctx.fillStyle = color || "rgba(120,200,255,.55)";
    ctx.fillRect(x - w / 2 + 3, wy, w - 6, y - wy - 3);
    ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.5;
    ctx.beginPath();
    for(let i = 0; i <= 8; i++){
      const px = x - w / 2 + 3 + (w - 6) * i / 8;
      const py = wy + Math.sin(i * 1.7 + performance.now() / 300) * 1.5;
      i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
    }
    ctx.stroke();
  }
  function testTube(ctx, x, y, w, h, tilt){
    ctx.save(); ctx.translate(x, y); ctx.rotate(tilt || 0);
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-w / 2, -h); ctx.lineTo(-w / 2, -w * 0.5);
    ctx.arc(0, -w * 0.5, w / 2, Math.PI, 0, true);
    ctx.lineTo(w / 2, -h);
    ctx.stroke();
    ctx.restore();
  }
  function flame(ctx, x, y, t){
    const f = Math.sin(t * 12) * 3 + Math.sin(t * 23) * 2;
    ctx.fillStyle = "rgba(255,120,30,.9)";
    ctx.beginPath(); ctx.ellipse(x, y - 10 + f * 0.3, 8, 14 + f, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(255,210,60,.95)";
    ctx.beginPath(); ctx.ellipse(x, y - 8, 4.5, 9 + f * 0.5, 0, 0, Math.PI * 2); ctx.fill();
    // спиртовка
    ctx.fillStyle = "#64748b"; ctx.fillRect(x - 14, y, 28, 14);
    ctx.fillStyle = "#94a3b8"; ctx.fillRect(x - 4, y - 4, 8, 6);
  }
  function funnel(ctx, x, y){
    ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 3; ctx.lineJoin = "round";
    ctx.beginPath();
    ctx.moveTo(x - 34, y - 30); ctx.lineTo(x - 8, y - 4); ctx.lineTo(x - 8, y + 16);
    ctx.moveTo(x + 34, y - 30); ctx.lineTo(x + 8, y - 4); ctx.lineTo(x + 8, y + 16);
    ctx.moveTo(x - 34, y - 30); ctx.lineTo(x + 34, y - 30);
    ctx.stroke();
  }
  function thermometer(ctx, x, y, temp){
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 60); ctx.stroke();
    ctx.fillStyle = "#ef4444";
    ctx.beginPath(); ctx.arc(x, y + 4, 6, 0, Math.PI * 2); ctx.fill();
    const lvl = Math.min(56, temp / 120 * 56);
    ctx.fillRect(x - 2, y - lvl, 4, lvl + 4);
    ctx.fillStyle = "var(--gs-text,#16324f)";
    ctx.fillStyle = "#475569"; ctx.font = "800 11px sans-serif"; ctx.textAlign = "left";
    ctx.fillText(Math.round(temp) + "°C", x + 8, y - 58);
  }
  function balance(ctx, x, y, angle){
    ctx.strokeStyle = "#475569"; ctx.lineWidth = 3; ctx.lineCap = "round";
    ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - 60); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - 20, y); ctx.lineTo(x + 20, y); ctx.stroke();
    ctx.save(); ctx.translate(x, y - 60); ctx.rotate(angle);
    ctx.beginPath(); ctx.moveTo(-50, 0); ctx.lineTo(50, 0); ctx.stroke();
    [[-50], [50]].forEach(([px]) => {
      ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px - 10, 16); ctx.moveTo(px, 0); ctx.lineTo(px + 10, 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(px - 12, 16); ctx.quadraticCurveTo(px, 24, px + 12, 16); ctx.stroke();
    });
    ctx.restore();
  }

  // ============ ТАҶРИБАҲО ============
  const EXPS = {
    dissolve: {
      name: "Ҳалшавии намак", icon: "🧂",
      theory: "Намак (NaCl) дар об ҳал мешавад — ионҳо аз шабакаи кристаллӣ ҷудо шуда, бо молекулаҳои об пӯшида мешаванд. Ҳарорати баланд ҳалшавиро тез мекунад.",
      params: [{ id: "temp", label: "Ҳарорати об", min: 10, max: 90, val: 30, unit: "°C" },
               { id: "salt", label: "Миқдори намак", min: 5, max: 30, val: 15, unit: "дона" }],
      setup(st){
        st.water = 0.62;
        st.salt = [];
        const n = st.params.salt;
        for(let i = 0; i < n; i++)
          st.salt.push({ x: 240 + rnd(-50, 50), y: 300 - 150 - rnd(0, 60), vy: 0, r: rnd(3, 5), dis: false });
        st.done = 0;
      },
      tick(st, dt){
        const rate = 0.25 + (st.params.temp / 90) * 1.3;
        let left = 0;
        for(const g of st.salt){
          if(g.dis){ continue; }
          if(g.y < 300 - 150 * st.water + 40){
            g.vy += 320 * dt; g.y += g.vy * dt;
          } else {
            g.r -= rate * dt * 3;
            g.y += Math.sin(g.y) * dt * 8;
            if(g.r <= 0.6){ g.dis = true; st.done++; }
          }
          left += g.dis ? 0 : 1;
        }
        st.left = left;
      },
      draw(ctx, st, t){
        beaker(ctx, 240, 290, 140, 150);
        water(ctx, 240, 290, 140, 150, st.water);
        for(const g of st.salt){
          if(g.dis) continue;
          ctx.fillStyle = "#f8fafc"; ctx.strokeStyle = "#94a3b8"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(g.x, Math.min(g.y, 282), g.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(`Ҳарорат: ${st.params.temp}°C`, 240, 315);
      },
      measure: st => `Ҳалшуда: ${st.done} дона, монда: ${st.left || 0}`,
      quiz: [
        { q: "Чаро намак дар оби гарм тезтар ҳал мешавад?", o: ["Ионҳо тезтар аз шабака ҷудо мешаванд", "Об сабуктар мешавад", "Намак об мешавад"], c: 0 },
        { q: "Намаки ҳалшуда куҷо меравад?", o: ["Ба ионҳо ҷудо мешавад", "Нобуд мешавад", "Ба газ мегардад"], c: 0 },
        { q: "Ҳалкунӣ — тағйири…", o: ["физикӣ", "кимёвӣ", "ядероӣ"], c: 0 }
      ]
    },

    filter: {
      name: "Филтркунӣ", icon: "🧫",
      theory: "Омехтаи об+рег аз коғази филтрӣ мегузарад: зарраҳои калони рег дар коғаз мемонанд, об ба зарф мечакад. Ин усули ҷудокунии омехтаҳои ноҳамвор аст.",
      params: [{ id: "sand", label: "Миқдори рег", min: 10, max: 50, val: 25, unit: "дона" }],
      setup(st){
        st.sand = []; st.drops = []; st.water = 0; st.pour = 0;
        for(let i = 0; i < st.params.sand; i++)
          st.sand.push({ x: 240 + rnd(-26, 26), y: 160 + rnd(-12, 4), landed: false, fy: 0 });
      },
      tick(st, dt){
        st.pour = Math.min(1, st.pour + dt / 8);
        for(const g of st.sand){
          if(!g.landed){ g.fy += 200 * dt; g.y = Math.min(196 - rnd(0, 8), g.y + g.fy * dt); if(g.y >= 195) g.landed = true; }
        }
        if(st.t > 1 && st.water < 0.5 && Math.random() < dt * 14){
          st.drops.push({ x: 240 + rnd(-5, 5), y: 196, vy: rnd(60, 110) });
        }
        st.water = Math.min(0.5, st.water + dt * 0.05);
        for(const d of st.drops) d.y += (d.vy += 240 * dt) * dt;
        st.drops = st.drops.filter(d => d.y < 300 - 150 * (0.5 - st.water));
      },
      draw(ctx, st, t){
        funnel(ctx, 240, 192);
        // коғази филтрӣ
        ctx.fillStyle = "rgba(255,240,200,.6)";
        ctx.beginPath(); ctx.moveTo(210, 166); ctx.lineTo(232, 188); ctx.lineTo(248, 188); ctx.lineTo(270, 166); ctx.closePath(); ctx.fill();
        for(const g of st.sand){
          ctx.fillStyle = "#d4a94e"; ctx.beginPath(); ctx.arc(g.x, g.y, 2.4, 0, Math.PI * 2); ctx.fill();
        }
        for(const d of st.drops){
          ctx.fillStyle = "#38bdf8"; ctx.beginPath(); ctx.arc(d.x, d.y, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        beaker(ctx, 240, 290, 140, 90);
        water(ctx, 240, 290, 140, 90, st.water);
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Рег дар коғаз мемонад, оби тоза мечакад", 240, 315);
      },
      measure: st => `Оби филтршуда: ${Math.round(st.water * 200)} мл`,
      quiz: [
        { q: "Коғази филтрӣ чӣ кор мекунад?", o: ["Зарраҳои калонро мегирад", "Обро гарм мекунад", "Ранго тағйир медиҳад"], c: 0 },
        { q: "Ин усул барои кадом омехта мувофиқ аст?", o: ["Омехтаи ноҳамвор (рег+об)", "Намак+об", "Ду газ"], c: 0 }
      ]
    },

    evap: {
      name: "Буғшавии об", icon: "♨️",
      theory: "Обро болои аланга мегармонем — молекулаҳо тез ҳаракат карда, аз рӯи моеъ парвоз мекунанд (буғ). Ҳаҷм кам мешавад, ҳарорат то 100°C мерасад.",
      params: [{ id: "power", label: "Ҳарорати аланга", min: 1, max: 3, val: 2, unit: "×" }],
      setup(st){
        st.water = 0.7; st.steam = []; st.temp = 20; st.v0 = 100;
      },
      tick(st, dt){
        if(st.water <= 0.02) return;
        st.temp = Math.min(100, st.temp + st.params.power * 9 * dt);
        const boil = st.temp > 95 ? 1.6 : 1;
        st.water = Math.max(0, st.water - st.params.power * 0.008 * dt * boil);
        if(Math.random() < dt * (6 + st.temp / 8)){
          st.steam.push({ x: 240 + rnd(-45, 45), y: 290 - 150 * st.water - 6, vy: rnd(30, 70), a: 0.7 });
        }
        for(const s of st.steam){ s.y -= s.vy * dt; s.a -= dt * 0.5; s.x += Math.sin(s.y / 18) * dt * 20; }
        st.steam = st.steam.filter(s => s.a > 0 && s.y > 40);
      },
      draw(ctx, st, t){
        flame(ctx, 240, 296, t);
        beaker(ctx, 240, 280, 130, 120);
        water(ctx, 240, 280, 130, 120, st.water, st.temp > 90 ? "rgba(150,220,255,.6)" : "rgba(120,200,255,.55)");
        for(const s of st.steam){
          ctx.fillStyle = `rgba(200,230,250,${s.a})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, 5 + (1 - s.a) * 8, 0, Math.PI * 2); ctx.fill();
        }
        thermometer(ctx, 300, 250, st.temp);
        if(st.water <= 0.02){
          ctx.fillStyle = "#ef4444"; ctx.font = "900 15px sans-serif"; ctx.textAlign = "center";
          ctx.fillText("Об тамом буғ шуд!", 240, 180);
        }
      },
      measure: st => `Ҳаҷм: ${Math.round(st.water / 0.7 * 100)} мл, t=${Math.round(st.temp)}°C`,
      quiz: [
        { q: "Буғшавӣ дар кадом ҳарорат тезтар меравад?", o: ["100°C", "20°C", "0°C"], c: 0 },
        { q: "Об ба чӣ табдил меёбад?", o: ["Буғ (газ)", "Ях", "Намак"], c: 0 }
      ]
    },

    crystal: {
      name: "Кристаллшавӣ", icon: "💎",
      theory: "Маҳлули гарми сершуда ҳангоми хунукшавӣ зиёдатии моддаро ҳамчун булӯр мебарорад — шабакаи кристаллӣ бо тартиби мукаммал месозад.",
      params: [{ id: "cool", label: "Суръати хунукшавӣ", min: 1, max: 3, val: 2, unit: "×" }],
      setup(st){
        st.cry = []; st.temp = 90; st.water = 0.6; st.seeds = 0;
      },
      tick(st, dt){
        st.temp = Math.max(20, st.temp - st.params.cool * 10 * dt);
        const rate = (90 - st.temp) / 70;
        if(Math.random() < dt * rate * 4 && st.cry.length < 40){
          st.cry.push({ x: 240 + rnd(-50, 50), y: 282 + rnd(-6, 4), r: 1, max: rnd(6, 14), a: rnd(0, Math.PI) });
        }
        for(const c of st.cry) c.r = Math.min(c.max, c.r + dt * rate * 4);
      },
      draw(ctx, st, t){
        beaker(ctx, 240, 290, 140, 150);
        water(ctx, 240, 290, 140, 150, st.water, `rgba(${180 + Math.round(st.temp * 0.4)},140,60,.4)`);
        for(const c of st.cry){
          ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(c.a);
          ctx.fillStyle = "#a78bfa"; ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 1.4;
          ctx.beginPath();
          for(let k = 0; k < 6; k++){
            const a = k * Math.PI / 3;
            const px = c.r * Math.cos(a), py = c.r * Math.sin(a);
            k ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
          }
          ctx.closePath(); ctx.fill(); ctx.stroke();
          ctx.restore();
        }
        thermometer(ctx, 310, 250, st.temp);
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Булӯрҳо ҳангоми хунукшавӣ калон мешаванд", 240, 315);
      },
      measure: st => `Булӯрҳо: ${st.cry.length}, t=${Math.round(st.temp)}°C`,
      quiz: [
        { q: "Кристаллшавӣ кай рух медиҳад?", o: ["Ҳангоми хунук шудани маҳлули сершуда", "Ҳангоми ҷӯшидан", "Ҳеҷ гоҳ"], c: 0 },
        { q: "Булӯрҳо чӣ доранд?", o: ["Шабакаи тартибдошта", "Шакли тасодуфии беқоида", "Газ"], c: 0 }
      ]
    },

    gas: {
      name: "Ҳосилшавии газ", icon: "🫧",
      theory: "Реаксияи руҳ бо кислота: Zn + 2HCl → ZnCl₂ + H₂↑. Ҳубобчаҳои водород аз рӯи гранулаҳо боло мехезанд — газ ҳосил мешавад.",
      params: [{ id: "zn", label: "Гранулаҳои руҳ", min: 1, max: 6, val: 3, unit: "дона" }],
      setup(st){
        st.bub = []; st.vol = 0; st.zn = [];
        for(let i = 0; i < st.params.zn; i++)
          st.zn.push({ x: 236 + rnd(-16, 32), y: 272 + rnd(-4, 4), r: rnd(4, 7) });
      },
      tick(st, dt){
        if(!st.zn.length) return;
        for(const z of st.zn){
          if(Math.random() < dt * 7){
            st.bub.push({ x: z.x + rnd(-6, 6), y: z.y - 4, vy: rnd(35, 75), r: rnd(2, 4.5) });
            st.vol += 1.2;
          }
          z.r -= dt * 0.25;
        }
        st.zn = st.zn.filter(z => z.r > 1.5);
        for(const b of st.bub){ b.y -= b.vy * dt; b.x += Math.sin(b.y / 12) * dt * 14; }
        st.bub = st.bub.filter(b => b.y > 232 - 60 + 14);
      },
      draw(ctx, st, t){
        testTube(ctx, 240, 290, 44, 130, 0);
        // маҳлул дар пробирка
        ctx.fillStyle = "rgba(160,225,255,.55)";
        ctx.fillRect(240 - 19, 232, 38, 290 - 232 - 22);
        ctx.strokeStyle = "rgba(255,255,255,.6)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(221, 232); ctx.lineTo(259, 232); ctx.stroke();
        for(const z of st.zn){
          ctx.fillStyle = "#94a3b8"; ctx.strokeStyle = "#475569"; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.arc(z.x, z.y, z.r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        }
        for(const b of st.bub){
          ctx.strokeStyle = "#7dd3fc"; ctx.lineWidth = 1.5;
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.stroke();
          ctx.fillStyle = "rgba(255,255,255,.5)";
          ctx.beginPath(); ctx.arc(b.x - b.r * 0.3, b.y - b.r * 0.3, b.r * 0.3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Zn + 2HCl → ZnCl₂ + H₂↑", 240, 315);
      },
      measure: st => `Ҳаҷми H₂ ≈ ${Math.round(st.vol)} мл, гранулаҳо: ${st.zn.length}`,
      quiz: [
        { q: "Кадом газ ҳосил мешавад?", o: ["Водород (H₂)", "Оксиген (O₂)", "Карбондиоксид"], c: 0 },
        { q: "Ҳубобчаҳо нишонаи чӣ ҳастанд?", o: ["Ҳосил шудани газ", "Ҳалшавӣ", "Кристаллшавӣ"], c: 0 }
      ]
    },

    precip: {
      name: "Ҳосилшавии таҳшин", icon: "⬇️",
      theory: "Ду маҳлули шаффоф омехта мешаванд: AgNO₃ + NaCl → AgCl↓ + NaNO₃ — моддаи нави номаҳлул (таҳшин) ҳосил шуда, ба қаър мешинад.",
      params: [{ id: "amt", label: "Миқдори реагент", min: 10, max: 40, val: 25, unit: "зарра" }],
      setup(st){
        st.parts = []; st.sed = 0; st.mixed = 0; st.water = 0.62;
      },
      tick(st, dt){
        st.mixed = Math.min(1, st.mixed + dt / 3);
        if(st.t > 1.2 && st.parts.length < st.params.amt && Math.random() < dt * 10){
          st.parts.push({ x: 240 + rnd(-55, 55), y: 290 - 150 * st.water + rnd(0, 30), vy: 0, landed: false });
        }
        for(const p of st.parts){
          if(!p.landed){
            p.vy = Math.min(60, p.vy + 30 * dt);
            p.y += p.vy * dt;
            if(p.y >= 284 - st.sed * 0.5){ p.landed = true; st.sed++; }
          }
        }
      },
      draw(ctx, st, t){
        beaker(ctx, 240, 290, 140, 150);
        const op = 0.35 + st.mixed * 0.4;
        water(ctx, 240, 290, 140, 150, st.water, `rgba(235,235,235,${op})`);
        // қабати таҳшин
        if(st.sed > 0){
          ctx.fillStyle = "rgba(250,250,250,.95)";
          const h = Math.min(30, st.sed * 0.9);
          ctx.fillRect(240 - 67, 287 - h, 134, h);
        }
        for(const p of st.parts){
          if(p.landed) continue;
          ctx.fillStyle = "#f8fafc";
          ctx.beginPath(); ctx.arc(p.x, p.y, 2.2, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("AgNO₃ + NaCl → AgCl↓ + NaNO₃", 240, 315);
      },
      measure: st => `Таҳшин: ${st.sed} зарра`,
      quiz: [
        { q: "Таҳшин чист?", o: ["Моддаи номаҳлул, ки ба қаър мешинад", "Газ", "Об"], c: 0 },
        { q: "Нишонаи реаксияи кимёвӣ дар ин таҷриба?", o: ["Ҳосил шудани таҳшин", "Гарм шудан", "Ҳеҷ чиз"], c: 0 }
      ]
    },

    indic: {
      name: "Тағйири ранги индикатор", icon: "🎨",
      theory: "Индикатори лакмус муҳитро нишон медиҳад: кислотаӣ → сурх, бетараф → арғувон, ишқорӣ → кабуд. pH-ро бо слайдер тағйир диҳед.",
      params: [{ id: "ph", label: "pH маҳлул", min: 1, max: 14, val: 7, unit: "" }],
      setup(st){
        st.water = 0.62; st.blend = 0; st.drops = [];
      },
      tick(st, dt){
        st.blend = Math.min(1, st.blend + dt / 4);
        if(st.t < 2 && Math.random() < dt * 8)
          st.drops.push({ x: 240 + rnd(-30, 30), y: 130 + rnd(0, 20), vy: 0 });
        for(const d of st.drops){ d.vy += 300 * dt; d.y += d.vy * dt; }
        st.drops = st.drops.filter(d => d.y < 290 - 150 * st.water);
      },
      phColor(ph){
        const map = [[1,"#ef2d3c"],[3,"#f97316"],[5,"#eab308"],[7,"#8b5cf6"],[9,"#3b82f6"],[11,"#1d4ed8"],[14,"#312e81"]];
        for(let i = map.length - 1; i >= 0; i--) if(ph >= map[i][0]) return map[i][1];
        return map[0][1];
      },
      draw(ctx, st, t){
        const ph = st.params.ph;
        const col = this.phColor(ph);
        const env = ph < 6 ? "кислотаӣ" : ph > 8 ? "ишқорӣ" : "бетараф";
        beaker(ctx, 240, 290, 140, 150);
        water(ctx, 240, 290, 140, 150, st.water, col + (st.blend > 0.9 ? "cc" : "88"));
        for(const d of st.drops){
          ctx.fillStyle = "#a78bfa"; ctx.beginPath(); ctx.arc(d.x, d.y, 3, 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = "#475569"; ctx.font = "800 13px sans-serif"; ctx.textAlign = "center";
        ctx.fillText(`pH = ${ph} — муҳити ${env}`, 240, 315);
      },
      measure: st => `pH=${st.params.ph}, муҳит: ${st.params.ph < 6 ? "кислотаӣ" : st.params.ph > 8 ? "ишқорӣ" : "бетараф"}`,
      quiz: [
        { q: "Лакмус дар кислота чӣ ранг мешавад?", o: ["Сурх", "Кабуд", "Сабз"], c: 0 },
        { q: "pH = 7 маънои чӣ дорад?", o: ["Муҳити бетараф", "Кислотаи қувватманд", "Ишқори қувватманд"], c: 0 }
      ]
    },

    mass: {
      name: "Қонуни нигоҳдории масса", icon: "⚖️",
      theory: "Дар зарфи мӯҳркашшуда реаксия мегузарад, вале масса тағйир намеёбад: моддаҳо на ба вujуд меоянд, на нобуд мешаванд — танҳо табдил меёбанд. Тарозу баробар мемонад!",
      params: [],
      setup(st){
        st.bub = []; st.angle = 0;
      },
      tick(st, dt){
        if(Math.random() < dt * 4 && st.t > 1.5)
          st.bub.push({ x: 190 + rnd(-25, 25), y: 236 + rnd(0, 10), vy: rnd(20, 45), a: 0.8 });
        for(const b of st.bub){ b.y -= b.vy * dt; b.a -= dt * 0.3; }
        st.bub = st.bub.filter(b => b.a > 0 && b.y > 150);
        st.angle = Math.sin(st.t * 2) * 0.008; // тавозун — танҳо ларзиши майда
      },
      draw(ctx, st, t){
        balance(ctx, 240, 292, st.angle);
        // колбаи мӯҳркашшуда дар тарафи чап
        ctx.save(); ctx.translate(190, 248);
        ctx.strokeStyle = "#b9d4e8"; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-16, -38); ctx.lineTo(-28, -8); ctx.lineTo(28, -8); ctx.lineTo(16, -38); ctx.closePath(); ctx.stroke();
        ctx.fillStyle = "rgba(160,225,255,.5)"; ctx.fillRect(-24, -22, 48, 13);
        ctx.fillStyle = "#8b5cf6"; ctx.fillRect(-12, -46, 24, 8); // мӯҳр
        ctx.restore();
        for(const b of st.bub){
          ctx.strokeStyle = `rgba(125,211,252,${b.a})`; ctx.lineWidth = 1.4;
          ctx.beginPath(); ctx.arc(b.x, b.y, 2.5, 0, Math.PI * 2); ctx.stroke();
        }
        // вазн дар тарафи рост
        ctx.fillStyle = "#64748b"; ctx.fillRect(282, 240, 16, 12);
        ctx.fillStyle = "#475569"; ctx.font = "800 12px sans-serif"; ctx.textAlign = "center";
        ctx.fillText("Реаксия дар зарфи мӯҳркашуда — масса доимӣ аст", 240, 315);
      },
      measure: st => "Масса: 150,0 г — доимӣ!",
      quiz: [
        { q: "Қонуни нигоҳдории масса мегӯяд:", o: ["Массаи реагентҳо = массаи маҳсулот", "Масса гум мешавад", "Масса дукарата мешавад"], c: 0 },
        { q: "Чаро тарозу хараб намешавад?", o: ["Газ берун намебарояд", "Ҳеҷ чиз рух намедиҳад", "Об ҳал мешавад"], c: 0 }
      ]
    }
  };

  // ============ МЕХАНИКА ============
  let shell = null, sim = null;
  let cur = null, st = null, running = false;
  const BY_ID = k => EXPS[k];

  function selectExp(id){
    cur = { id, cfg: BY_ID(id) };
    document.querySelectorAll(".vl-exp-btn").forEach(b => b.classList.toggle("active", b.dataset.exp === id));
    $("vlTheoryText").innerHTML = `<p>${cur.cfg.theory}</p>`;
    renderParams();
    reset();
    $("vlFeedback").textContent = `Таҷриба: «${cur.cfg.name}». «▶ Оғоз»-ро пахш кунед!`;
  }

  function renderParams(){
    const box = $("vlParams");
    box.innerHTML = "";
    (cur.cfg.params || []).forEach(p => {
      const d = document.createElement("div");
      d.className = "vl-param";
      d.innerHTML = `<span>${p.label}:</span><input type="range" min="${p.min}" max="${p.max}" value="${p.val}" id="vlp-${p.id}"><b id="vlv-${p.id}">${p.val}${p.unit}</b>`;
      box.appendChild(d);
      const inp = d.querySelector("input");
      inp.oninput = () => {
        d.querySelector("b").textContent = inp.value + p.unit;
        if(st) st.params[p.id] = +inp.value;
        if(!running){ reset(); }
      };
    });
  }

  function readParams(){
    const pr = {};
    (cur.cfg.params || []).forEach(p => {
      const inp = $("vlp-" + p.id);
      pr[p.id] = inp ? +inp.value : p.val;
    });
    return pr;
  }

  function reset(){
    running = false;
    st = { t: 0, params: readParams(), parts: [] };
    cur.cfg.setup(st);
    $("vlTime").textContent = "⏱ 0 с";
    $("vlMeasure").textContent = "Ченкунӣ: —";
    $("vlStartBtn").textContent = "▶ Оғоз";
  }

  function note(){
    if(!st) return;
    const tb = $("vlTableBody");
    const tr = document.createElement("tr");
    tr.innerHTML = `<td>${cur.cfg.name}</td><td><b>${cur.cfg.measure(st)}</b></td><td>${"⏱ " + Math.round(st.t) + " с"}</td>`;
    tb.prepend(tr);
    window.OXAudio.click();
  }

  function startQuiz(){
    const cfg = cur ? cur.cfg : EXPS.dissolve;
    const qs = cfg.quiz.map(q => ({
      q: q.q, opts: window.OXQuiz.shuffle(q.o.slice()), correct: q.o[q.c]
    }));
    $("vlQuizCard").classList.remove("pt-hidden");
    window.OXQuiz.create({
      prog: $("vlQuizProg"), q: $("vlQuizQ"), opts: $("vlQuizOpts"),
      questions: qs,
      feedback: (ok, expl) => { $("vlFeedback").textContent = (ok ? "✅ Дуруст!" : "❌ Нодуруст — ба таҷриба диққат диҳед!"); },
      onDone: r => {
        $("vlQuizCard").classList.add("pt-hidden");
        shell.finish({
          topic: "Лабораторияи виртуалӣ — " + cfg.name,
          total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10,
          won: r.correct >= Math.ceil(r.total / 2)
        });
      }
    });
  }

  document.addEventListener("DOMContentLoaded", () => {
    shell = window.OXLabShell.init({
      gameId: "virtual-lab",
      title: "Лабораторияи виртуалӣ",
      emoji: "🥼",
      minGrade: 4, maxGrade: 11,
      onStart: () => reset(),
      onPause: p => { if(sim) p ? sim.pause() : sim.start(); }
    });

    const bar = $("vlExpBar");
    Object.keys(EXPS).forEach(k => {
      const b = document.createElement("button");
      b.className = "vl-exp-btn";
      b.dataset.exp = k;
      b.textContent = `${EXPS[k].icon} ${EXPS[k].name}`;
      b.onclick = () => { window.OXAudio.click(); selectExp(k); };
      bar.appendChild(b);
    });

    $("vlStartBtn").onclick = () => {
      if(!cur) selectExp("dissolve");
      running = true;
      $("vlStartBtn").textContent = "▶ Мешкунад…";
      window.OXAudio.click();
    };
    $("vlPauseBtn").onclick = () => { running = false; $("vlStartBtn").textContent = "▶ Идома"; window.OXAudio.click(); };
    $("vlResetBtn").onclick = () => { window.OXAudio.click(); reset(); };
    $("vlNoteBtn").onclick = note;
    $("vlQuizBtn").onclick = () => { window.OXAudio.click(); startQuiz(); };

    const cv = $("vlCanvas"), ctx = cv.getContext("2d");
    sim = window.OXSim.create((dt) => {
      ctx.clearRect(0, 0, cv.width, cv.height);
      // мизи лабораторӣ
      ctx.fillStyle = "#d7b98a"; ctx.fillRect(0, 296, cv.width, 34);
      ctx.fillStyle = "#b8966a"; ctx.fillRect(0, 296, cv.width, 5);
      ctx.strokeStyle = "rgba(0,0,0,.15)"; ctx.lineWidth = 1;
      for(let x = 30; x < cv.width; x += 60){ ctx.beginPath(); ctx.moveTo(x, 301); ctx.lineTo(x, 330); ctx.stroke(); }
      if(!cur){ selectExp("dissolve"); return; }
      if(running){ st.t += dt; cur.cfg.tick(st, dt); }
      $("vlTime").textContent = `⏱ ${Math.round(st.t)} с`;
      $("vlMeasure").textContent = cur.cfg.measure(st);
      cur.cfg.draw.call(cur.cfg, ctx, st, st.t);
    });
    sim.start();
  });
})();
