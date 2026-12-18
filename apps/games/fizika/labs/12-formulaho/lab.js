(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, sim, state;

  function fmt(n, d){
    if(d === undefined) d = Math.abs(n) >= 100 ? 0 : (Math.abs(n) < 1 && n !== 0 ? 3 : 2);
    let v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    let s = String(v).replace(".", ",");
    if(Math.abs(v) >= 10000){
      const neg = s[0] === "-"; if(neg) s = s.slice(1);
      const parts = s.split(",");
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, " ");
      s = (neg ? "-" : "") + parts.join(",");
    }
    return s;
  }
  function rnd(a, b){ return a + Math.floor(Math.random() * (b - a + 1)); }
  function num(id){ return parseFloat(String($(id).value).replace(",", ".").replace(/\s/g, "")) || NaN; }
  function pickFrom(arr){ return arr[rnd(0, arr.length - 1)]; }
  function sampleVar(v){
    if(v.pick) return pickFrom(v.pick);
    const d = v.rd || 0;
    const x = v.r[0] + Math.random() * (v.r[1] - v.r[0]);
    return Math.round(x * Math.pow(10, d)) / Math.pow(10, d);
  }
  const shortName = v => v.label.split(" — ")[0];
  const fullName = v => (v.label.split(" — ")[1] || shortName(v));
  const G = 9.8, PI = Math.PI;

  // ===== Китобхонаи формулаҳо =====
  // vars: {k, label("белгӣ — ном"), unit, r:[min,max], rd(decimals)|pick:[...], def?, sl:{min,max,step}}
  const LIB = [
    {
      name: "Суръати ҳаракат", topic: "Кинематика", level: "middle", formula: "v = s / t", viz: "motion",
      desc: "Суръат нишон медиҳад, ки ҷисм дар яксон вақт чӣ қадар масофаро тай мекунад. Ин асосии кинематика аст.",
      conv: "1 км/соат = 0,278 м/с; 1 м/с = 3,6 км/соат. Масалан, 72 км/соат = 20 м/с.",
      vars: [
        { k: "v", label: "v — суръат", unit: "м/с", r: [2, 30] },
        { k: "s", label: "s — масофа", unit: "м", r: [40, 300], sl: { min: 20, max: 200, step: 10 } },
        { k: "t", label: "t — вақт", unit: "с", r: [2, 12], sl: { min: 1, max: 12, step: 0.5 } }
      ],
      calc(k, v){ return k === "v" ? { val: v.s / v.t, steps: [`v = s / t = ${fmt(v.s)} / ${fmt(v.t)}`] }
        : k === "s" ? { val: v.v * v.t, steps: [`s = v · t = ${fmt(v.v)} · ${fmt(v.t)}`] }
        : { val: v.s / v.v, steps: [`t = s / v = ${fmt(v.s)} / ${fmt(v.v)}`] }; },
      example: { prob: "Велосипедчи 100 метрро дар 20 сония тай кард. Суръати ӯ чанд аст?",
        steps: ["Маълум: s = 100 м, t = 20 с", "v = s / t = 100 / 20 = 5 м/с"], ans: "v = 5 м/с (= 18 км/соат)" }
    },
    {
      name: "Шитоб", topic: "Кинематика", level: "middle", formula: "a = (v − v₀) / t",
      desc: "Шитоб нишон медиҳад, ки суръати ҷисм дар яксон вақт чӣ қадар тағйир меёбад. Агар v < v₀ бошад, ҷисм суст ҳаракат мекунад (a < 0).",
      conv: "Воҳиди шитоб: м/с². Агар суръат ҳар сония 2 м/с илова шавад, a = 2 м/с².",
      vars: [
        { k: "a", label: "a — шитоб", unit: "м/с²", r: [1, 8] },
        { k: "v", label: "v — суръати ниҳоӣ", unit: "м/с", r: [10, 40] },
        { k: "v0", label: "v₀ — суръати аввалин", unit: "м/с", r: [0, 15] },
        { k: "t", label: "t — вақт", unit: "с", r: [2, 10] }
      ],
      calc(k, v){ return k === "a" ? { val: (v.v - v.v0) / v.t, steps: [`a = (v − v₀) / t = (${fmt(v.v)} − ${fmt(v.v0)}) / ${fmt(v.t)}`] }
        : k === "v" ? { val: v.v0 + v.a * v.t, steps: [`v = v₀ + a·t = ${fmt(v.v0)} + ${fmt(v.a)}·${fmt(v.t)}`] }
        : k === "v0" ? { val: v.v - v.a * v.t, steps: [`v₀ = v − a·t = ${fmt(v.v)} − ${fmt(v.a)}·${fmt(v.t)}`] }
        : { val: (v.v - v.v0) / v.a, steps: [`t = (v − v₀) / a = (${fmt(v.v)} − ${fmt(v.v0)}) / ${fmt(v.a)}`] }; },
      example: { prob: "Автомобил суръатро аз 0 то 20 м/с дар 5 сония расонд. Шитоб чанд?",
        steps: ["Маълум: v₀ = 0, v = 20 м/с, t = 5 с", "a = (20 − 0) / 5 = 4 м/с²"], ans: "a = 4 м/с²" }
    },
    {
      name: "Масофаи ҳаракати шитобнок", topic: "Кинематика", level: "senior", formula: "s = a·t² / 2",
      desc: "Агар ҷисм аз ҳолати ором бо шитоби доимӣ ҳаракат кунад, масофа аз квадрати вақт вобаста аст — ҳарорат вақт дучанд шавад, масофа чорчанд мешавад.",
      conv: "Ин формула танҳо барои v₀ = 0 дуруст аст. Барои суръати ибтидоӣ: s = v₀·t + a·t²/2.",
      vars: [
        { k: "s", label: "s — масофа", unit: "м", r: [10, 300] },
        { k: "a", label: "a — шитоб", unit: "м/с²", r: [1, 10] },
        { k: "t", label: "t — вақт", unit: "с", r: [1, 12] }
      ],
      calc(k, v){ return k === "s" ? { val: v.a * v.t * v.t / 2, steps: [`s = a·t² / 2 = ${fmt(v.a)} · ${fmt(v.t)}² / 2`] }
        : k === "a" ? { val: 2 * v.s / (v.t * v.t), steps: [`a = 2s / t² = 2·${fmt(v.s)} / ${fmt(v.t)}²`] }
        : { val: Math.sqrt(2 * v.s / v.a), steps: [`t = √(2s / a) = √(2·${fmt(v.s)} / ${fmt(v.a)})`] }; },
      example: { prob: "Ҷисм аз ҳолати ором бо шитоби 2 м/с² ҳаракат кард. Дар 10 сония чанд метр мегузарад?",
        steps: ["Маълум: a = 2 м/с², t = 10 с", "s = 2 · 10² / 2 = 100 м"], ans: "s = 100 м" }
    },
    {
      name: "Қонуни дуюми Нютон", topic: "Динамика", level: "middle", formula: "F = m · a",
      desc: "Қуввае, ки ба ҷисм таъсир мекунад, баробар ҳосили массаи ҷисм ва шитоби он аст. Қувваи бештар — шитоби бештар.",
      conv: "1 Н = 1 кг·м/с² — ин қувваест, ки массаи 1 кг-ро шитоби 1 м/с² медиҳад.",
      vars: [
        { k: "F", label: "F — қувва", unit: "Н", r: [4, 100] },
        { k: "m", label: "m — масса", unit: "кг", r: [2, 20] },
        { k: "a", label: "a — шитоб", unit: "м/с²", r: [1, 10] }
      ],
      calc(k, v){ return k === "F" ? { val: v.m * v.a, steps: [`F = m · a = ${fmt(v.m)} · ${fmt(v.a)}`] }
        : k === "m" ? { val: v.F / v.a, steps: [`m = F / a = ${fmt(v.F)} / ${fmt(v.a)}`] }
        : { val: v.F / v.m, steps: [`a = F / m = ${fmt(v.F)} / ${fmt(v.m)}`] }; },
      example: { prob: "Ба арабачаи 4 кг қуввае таъсир карда, шитоби 3 м/с² ҳосил шуд. Қувва чанд?",
        steps: ["Маълум: m = 4 кг, a = 3 м/с²", "F = 4 · 3 = 12 Н"], ans: "F = 12 Н" }
    },
    {
      name: "Вазни ҷисм", topic: "Динамика", level: "junior", formula: "P = m · g",
      desc: "Вазн — қувваест, ки бо он ҷисм ба Замин кашида мешавад. g ≈ 9,8 м/с² — шитоби афтиши озод дар сатҳи Замин.",
      conv: "Дар мактаб аксаран g ≈ 10 м/с² гирфта мешавад — ҳисоб осонтар мегардад.",
      vars: [
        { k: "P", label: "P — вазн", unit: "Н", r: [20, 1000] },
        { k: "m", label: "m — масса", unit: "кг", r: [2, 100] }
      ],
      calc(k, v){ return k === "P" ? { val: v.m * G, steps: [`P = m · g = ${fmt(v.m)} · 9,8`] }
        : { val: v.P / G, steps: [`m = P / g = ${fmt(v.P)} / 9,8`] }; },
      example: { prob: "Ҳалтаи 10 кг чӣ вазн дорад?",
        steps: ["Маълум: m = 10 кг, g ≈ 9,8 м/с²", "P = 10 · 9,8 = 98 Н"], ans: "P = 98 Н" }
    },
    {
      name: "Қонуни Ҳук", topic: "Динамика", level: "middle", formula: "F = k · x",
      desc: "Қувваи усулноки фанер бо дарозшавии он мутаносиб аст. k — сахтии фанер (Н/м), x — дарозшавӣ.",
      conv: "Дарозшавиро дар метр чен кунед: 5 см = 0,05 м.",
      vars: [
        { k: "F", label: "F — қувва", unit: "Н", r: [2, 60] },
        { k: "k", label: "k — сахтӣ", unit: "Н/м", r: [20, 300] },
        { k: "x", label: "x — дарозшавӣ", unit: "м", r: [0.02, 0.3], rd: 2 }
      ],
      calc(k, v){ return k === "F" ? { val: v.k * v.x, steps: [`F = k · x = ${fmt(v.k)} · ${fmt(v.x)}`] }
        : k === "k" ? { val: v.F / v.x, steps: [`k = F / x = ${fmt(v.F)} / ${fmt(v.x)}`] }
        : { val: v.F / v.k, steps: [`x = F / k = ${fmt(v.F)} / ${fmt(v.k)}`] }; },
      example: { prob: "Фанери бо сахтии 200 Н/м бо қувваи 10 Н кашида шуд. Чанд метр дароз мешавад?",
        steps: ["Маълум: k = 200 Н/м, F = 10 Н", "x = F / k = 10 / 200 = 0,05 м"], ans: "x = 0,05 м = 5 см" }
    },
    {
      name: "Импулс", topic: "Динамика", level: "senior", formula: "p = m · v",
      desc: "Импулс — миқдори ҳаракати ҷисм: ҳарорат масса ва суръат калонтар, ҳамон қадар ҷисмро иваз кардани ҳолаташ душвортар аст.",
      conv: "Воҳиди импулс: кг·м/с. Дар задухӯрдҳо импулси умумӣ ҳифз мешавад — қонуни ҳифзи импулс.",
      vars: [
        { k: "p", label: "p — импулс", unit: "кг·м/с", r: [10, 300] },
        { k: "m", label: "m — масса", unit: "кг", r: [1, 20] },
        { k: "v", label: "v — суръат", unit: "м/с", r: [1, 30] }
      ],
      calc(k, v){ return k === "p" ? { val: v.m * v.v, steps: [`p = m · v = ${fmt(v.m)} · ${fmt(v.v)}`] }
        : k === "m" ? { val: v.p / v.v, steps: [`m = p / v = ${fmt(v.p)} / ${fmt(v.v)}`] }
        : { val: v.p / v.m, steps: [`v = p / m = ${fmt(v.p)} / ${fmt(v.m)}`] }; },
      example: { prob: "Тӯби 0,5 кг бо суръати 20 м/с парвоз мекунад. Импулс чанд?",
        steps: ["Маълум: m = 0,5 кг, v = 20 м/с", "p = 0,5 · 20 = 10 кг·м/с"], ans: "p = 10 кг·м/с" }
    },
    {
      name: "Кори механикӣ", topic: "Энергия", level: "middle", formula: "A = F · s",
      desc: "Кор он вақт иҷро мешавад, ки қувва ҷисмро ҷобаҷо кунад. Агар ҷисм ҳаракат накунад, кор баробар сифр аст.",
      conv: "1 Ҷ = 1 Н·м. 1 кҶ = 1000 Ҷ.",
      vars: [
        { k: "A", label: "A — кор", unit: "Ҷ", r: [20, 2000] },
        { k: "F", label: "F — қувва", unit: "Н", r: [5, 100] },
        { k: "s", label: "s — масофа", unit: "м", r: [2, 30] }
      ],
      calc(k, v){ return k === "A" ? { val: v.F * v.s, steps: [`A = F · s = ${fmt(v.F)} · ${fmt(v.s)}`] }
        : k === "F" ? { val: v.A / v.s, steps: [`F = A / s = ${fmt(v.A)} / ${fmt(v.s)}`] }
        : { val: v.A / v.F, steps: [`s = A / F = ${fmt(v.A)} / ${fmt(v.F)}`] }; },
      example: { prob: "Қувваи 50 Н қуттиро 8 метр ҷобаҷо кард. Кор чанд?",
        steps: ["Маълум: F = 50 Н, s = 8 м", "A = 50 · 8 = 400 Ҷ"], ans: "A = 400 Ҷ" }
    },
    {
      name: "Энергияи кинетикӣ", topic: "Энергия", level: "middle", formula: "Eк = m·v² / 2",
      desc: "Энергияи ҳаракаткунанда — аз суръати ҷисм вобаста аст. Суръат дучанд → энергия чорчанд!",
      conv: "Воҳиди энергия: Ҷ (Ҷоул).",
      vars: [
        { k: "E", label: "Eк — энергия", unit: "Ҷ", r: [10, 5000] },
        { k: "m", label: "m — масса", unit: "кг", r: [1, 20] },
        { k: "v", label: "v — суръат", unit: "м/с", r: [1, 30] }
      ],
      calc(k, v){ return k === "E" ? { val: v.m * v.v * v.v / 2, steps: [`Eк = m·v² / 2 = ${fmt(v.m)} · ${fmt(v.v)}² / 2`] }
        : k === "m" ? { val: 2 * v.E / (v.v * v.v), steps: [`m = 2·Eк / v² = 2·${fmt(v.E)} / ${fmt(v.v)}²`] }
        : { val: Math.sqrt(2 * v.E / v.m), steps: [`v = √(2·Eк / m) = √(2·${fmt(v.E)} / ${fmt(v.m)})`] }; },
      example: { prob: "Автомобили 1000 кг бо суръати 20 м/с ҳаракат мекунад. Энергияи кинетикӣ чанд?",
        steps: ["Маълум: m = 1000 кг, v = 20 м/с", "Eк = 1000 · 20² / 2 = 200 000 Ҷ"], ans: "Eк = 200 000 Ҷ = 200 кҶ" }
    },
    {
      name: "Энергияи потенсиалӣ", topic: "Энергия", level: "middle", formula: "Eп = m·g·h",
      desc: "Энергияи ҷисми бардошташуда — ҳарорат баландтар, энергия бештар. Ҳангоми афтодан он ба энергияи кинетикӣ табдил меёбад.",
      conv: "g ≈ 9,8 м/с². Дар масъалаҳои сода g = 10 м/с² ҳам истифода мешавад.",
      vars: [
        { k: "E", label: "Eп — энергия", unit: "Ҷ", r: [50, 5000] },
        { k: "m", label: "m — масса", unit: "кг", r: [1, 50] },
        { k: "h", label: "h — баландӣ", unit: "м", r: [1, 30] }
      ],
      calc(k, v){ return k === "E" ? { val: v.m * G * v.h, steps: [`Eп = m·g·h = ${fmt(v.m)} · 9,8 · ${fmt(v.h)}`] }
        : k === "m" ? { val: v.E / (G * v.h), steps: [`m = Eп / (g·h) = ${fmt(v.E)} / (9,8 · ${fmt(v.h)})`] }
        : { val: v.E / (v.m * G), steps: [`h = Eп / (m·g) = ${fmt(v.E)} / (${fmt(v.m)} · 9,8)`] }; },
      example: { prob: "Санги 2 кг ба баландии 5 м бардошта шуд. Энергияи потенсиалӣ чанд?",
        steps: ["Маълум: m = 2 кг, h = 5 м", "Eп = 2 · 9,8 · 5 = 98 Ҷ"], ans: "Eп = 98 Ҷ" }
    },
    {
      name: "Қудрат", topic: "Энергия", level: "middle", formula: "N = A / t",
      desc: "Қудрат нишон медиҳад, ки кор бо чӣ суръат иҷро мешавад. Ҳамон кор дар вақти кам — қудрати бештар.",
      conv: "1 Вт = 1 Ҷ/с. 1 кВт = 1000 Вт; 1 аспи қувва ≈ 735 Вт.",
      vars: [
        { k: "N", label: "N — қудрат", unit: "Вт", r: [10, 3000] },
        { k: "A", label: "A — кор", unit: "Ҷ", r: [100, 6000] },
        { k: "t", label: "t — вақт", unit: "с", r: [2, 60] }
      ],
      calc(k, v){ return k === "N" ? { val: v.A / v.t, steps: [`N = A / t = ${fmt(v.A)} / ${fmt(v.t)}`] }
        : k === "A" ? { val: v.N * v.t, steps: [`A = N · t = ${fmt(v.N)} · ${fmt(v.t)}`] }
        : { val: v.A / v.N, steps: [`t = A / N = ${fmt(v.A)} / ${fmt(v.N)}`] }; },
      example: { prob: "Кран дар 10 сония 5000 Ҷ кор кард. Қудрати он чанд?",
        steps: ["Маълум: A = 5000 Ҷ, t = 10 с", "N = 5000 / 10 = 500 Вт"], ans: "N = 500 Вт" }
    },
    {
      name: "Фишор", topic: "Фишор ва зичӣ", level: "middle", formula: "p = F / S",
      desc: "Фишор — қуввае, ки ба воҳиди масоҳат амън меояд. Ҳамон қувва дар масоҳати хурд → фишори бузург.",
      conv: "1 Па = 1 Н/м². 1 кПа = 1000 Па; фишори атмосфера ≈ 101 000 Па.",
      vars: [
        { k: "p", label: "p — фишор", unit: "Па", r: [50, 5000] },
        { k: "F", label: "F — қувва", unit: "Н", r: [10, 500] },
        { k: "S", label: "S — масоҳат", unit: "м²", r: [0.5, 10], rd: 1 }
      ],
      calc(k, v){ return k === "p" ? { val: v.F / v.S, steps: [`p = F / S = ${fmt(v.F)} / ${fmt(v.S)}`] }
        : k === "F" ? { val: v.p * v.S, steps: [`F = p · S = ${fmt(v.p)} · ${fmt(v.S)}`] }
        : { val: v.F / v.p, steps: [`S = F / p = ${fmt(v.F)} / ${fmt(v.p)}`] }; },
      example: { prob: "Қувваи 200 Н ба масоҳати 0,5 м² таъсир мекунад. Фишор чанд?",
        steps: ["Маълум: F = 200 Н, S = 0,5 м²", "p = 200 / 0,5 = 400 Па"], ans: "p = 400 Па" }
    },
    {
      name: "Фишори моеъ", topic: "Фишор ва зичӣ", level: "middle", formula: "p = ρ·g·h",
      desc: "Фишори моеъ дар амиқии h — аз зичии моеъ ва амиқӣ вобаста аст. Ҳарорат амиқтар, фишор бештар.",
      conv: "Зичии об ρ = 1000 кг/м³. Дар 10 м амиқии об фишор ≈ 98 000 Па.",
      vars: [
        { k: "p", label: "p — фишор", unit: "Па", r: [1000, 200000] },
        { k: "r", label: "ρ — зичии моеъ", unit: "кг/м³", pick: [800, 1000, 1030, 13600] },
        { k: "h", label: "h — амиқӣ", unit: "м", r: [1, 20], rd: 1 }
      ],
      calc(k, v){ return k === "p" ? { val: v.r * G * v.h, steps: [`p = ρ·g·h = ${fmt(v.r,0)} · 9,8 · ${fmt(v.h)}`] }
        : k === "r" ? { val: v.p / (G * v.h), steps: [`ρ = p / (g·h) = ${fmt(v.p)} / (9,8 · ${fmt(v.h)})`] }
        : { val: v.p / (v.r * G), steps: [`h = p / (ρ·g) = ${fmt(v.p)} / (${fmt(v.r,0)} · 9,8)`] }; },
      example: { prob: "Фишори об дар амиқии 3 м чанд аст? (ρ = 1000 кг/м³)",
        steps: ["Маълум: ρ = 1000 кг/м³, h = 3 м", "p = 1000 · 9,8 · 3 = 29 400 Па"], ans: "p = 29 400 Па ≈ 29,4 кПа" }
    },
    {
      name: "Қувваи Архимед", topic: "Фишор ва зичӣ", level: "middle", formula: "Fₐ = ρ·g·V",
      desc: "Ҷисми дар моеъ ғарқшуда бо қувваи баробари вазни моеъи эзоҳнамудааш боло тела дода мешавад.",
      conv: "Агар Fₐ > P (вазн) — ҷисм шинокар мешавад; агар Fₐ < P — фурӯ меравад.",
      vars: [
        { k: "F", label: "Fₐ — қувваи Архимед", unit: "Н", r: [5, 500] },
        { k: "r", label: "ρ — зичии моеъ", unit: "кг/м³", pick: [800, 1000, 1030] },
        { k: "V", label: "V — ҳаҷми ҷисм", unit: "м³", r: [0.001, 0.05], rd: 3, def: 0.005 }
      ],
      calc(k, v){ return k === "F" ? { val: v.r * G * v.V, steps: [`Fₐ = ρ·g·V = ${fmt(v.r,0)} · 9,8 · ${fmt(v.V,3)}`] }
        : k === "r" ? { val: v.F / (G * v.V), steps: [`ρ = Fₐ / (g·V) = ${fmt(v.F)} / (9,8 · ${fmt(v.V,3)})`] }
        : { val: v.F / (v.r * G), steps: [`V = Fₐ / (ρ·g) = ${fmt(v.F)} / (${fmt(v.r,0)} · 9,8)`] }; },
      example: { prob: "Ҳаҷми ҷисм 0,002 м³ дар об ғарқ аст. Қувваи Архимед чанд?",
        steps: ["Маълум: ρ = 1000 кг/м³, V = 0,002 м³", "Fₐ = 1000 · 9,8 · 0,002 = 19,6 Н"], ans: "Fₐ = 19,6 Н" }
    },
    {
      name: "Зичӣ", topic: "Фишор ва зичӣ", level: "junior", formula: "ρ = m / V",
      desc: "Зичӣ нишон медиҳад, ки дар як метри мукааб модда чанд килограмм аст. Оҳан зичтар аз чӯб, об зичтар аз равған.",
      conv: "1 г/см³ = 1000 кг/м³. Зичии об = 1000 кг/м³ = 1 г/см³.",
      vars: [
        { k: "r", label: "ρ — зичӣ", unit: "кг/м³", r: [500, 8000] },
        { k: "m", label: "m — масса", unit: "кг", r: [0.5, 20], rd: 1 },
        { k: "V", label: "V — ҳаҷм", unit: "м³", r: [0.001, 0.02], rd: 3 }
      ],
      calc(k, v){ return k === "r" ? { val: v.m / v.V, steps: [`ρ = m / V = ${fmt(v.m)} / ${fmt(v.V,3)}`] }
        : k === "m" ? { val: v.r * v.V, steps: [`m = ρ · V = ${fmt(v.r,0)} · ${fmt(v.V,3)}`] }
        : { val: v.m / v.r, steps: [`V = m / ρ = ${fmt(v.m)} / ${fmt(v.r,0)}`] }; },
      example: { prob: "Парчаки 27 кг ҳаҷми 0,01 м³ дорад. Зичӣ чанд? (Ин алюминий аст!)",
        steps: ["Маълум: m = 27 кг, V = 0,01 м³", "ρ = 27 / 0,01 = 2700 кг/м³"], ans: "ρ = 2700 кг/м³" }
    },
    {
      name: "Миқдори гармӣ", topic: "Гармӣ", level: "middle", formula: "Q = c·m·Δt",
      desc: "Барои гарм кардани ҷисм миқдори гармие лозим, ки ба масса, тағйири ҳарорат ва навъи модда вобаста аст.",
      conv: "c — гармғунҷоиши махсус: об 4200 Ҷ/(кг·°C) — аз ҳама моддаҳои оддӣ бештар!",
      vars: [
        { k: "Q", label: "Q — гармӣ", unit: "Ҷ", r: [1000, 500000] },
        { k: "c", label: "c — гармғунҷоиш", unit: "Ҷ/(кг·°C)", pick: [460, 880, 2100, 4200], def: 4200 },
        { k: "m", label: "m — масса", unit: "кг", r: [0.5, 10], rd: 1 },
        { k: "d", label: "Δt — тағйири ҳарорат", unit: "°C", r: [5, 80] }
      ],
      calc(k, v){ return k === "Q" ? { val: v.c * v.m * v.d, steps: [`Q = c·m·Δt = ${fmt(v.c,0)} · ${fmt(v.m)} · ${fmt(v.d)}`] }
        : k === "c" ? { val: v.Q / (v.m * v.d), steps: [`c = Q / (m·Δt) = ${fmt(v.Q)} / (${fmt(v.m)} · ${fmt(v.d)})`] }
        : k === "m" ? { val: v.Q / (v.c * v.d), steps: [`m = Q / (c·Δt) = ${fmt(v.Q)} / (${fmt(v.c,0)} · ${fmt(v.d)})`] }
        : { val: v.Q / (v.c * v.m), steps: [`Δt = Q / (c·m) = ${fmt(v.Q)} / (${fmt(v.c,0)} · ${fmt(v.m)})`] }; },
      example: { prob: "Барои гарм кардани 2 кг об аз 20°C то 100°C чанд гармӣ лозим?",
        steps: ["Маълум: c = 4200, m = 2 кг, Δt = 80°C", "Q = 4200 · 2 · 80 = 672 000 Ҷ"], ans: "Q = 672 000 Ҷ = 672 кҶ" }
    },
    {
      name: "Гармии сӯхтани сӯзишворӣ", topic: "Гармӣ", level: "middle", formula: "Q = q · m",
      desc: "Ҳангоми сӯхтани сӯзишворӣ гармӣ ҷудо мешавад. q — гармии махсуси сӯхтан: чанд Ҷ аз 1 кг сӯзишворӣ.",
      conv: "q-и бензин ≈ 46·10⁶ Ҷ/кг, дизел ≈ 42·10⁶ Ҷ/кг, ҳезум ≈ 10·10⁶ Ҷ/кг.",
      vars: [
        { k: "Q", label: "Q — гармӣ", unit: "Ҷ", r: [1e6, 5e8], rd: 0 },
        { k: "q", label: "q — гармии махсус", unit: "Ҷ/кг", pick: [1.02e7, 2.7e7, 3.0e7, 4.4e7, 4.6e7] },
        { k: "m", label: "m — масса", unit: "кг", r: [0.5, 10], rd: 1 }
      ],
      calc(k, v){ return k === "Q" ? { val: v.q * v.m, steps: [`Q = q · m = ${fmt(v.q,0)} · ${fmt(v.m)}`] }
        : k === "q" ? { val: v.Q / v.m, steps: [`q = Q / m = ${fmt(v.Q)} / ${fmt(v.m)}`] }
        : { val: v.Q / v.q, steps: [`m = Q / q = ${fmt(v.Q)} / ${fmt(v.q,0)}`] }; },
      example: { prob: "Аз сӯхтани 2 кг бензин (q = 46·10⁶ Ҷ/кг) чанд гармӣ ҳосил мешавад?",
        steps: ["Маълум: q = 46 000 000 Ҷ/кг, m = 2 кг", "Q = 46 000 000 · 2 = 92 000 000 Ҷ"], ans: "Q = 92 000 000 Ҷ = 92 МҶ" }
    },
    {
      name: "Ҷараёни барқ", topic: "Барқ", level: "middle", formula: "I = q / t",
      desc: "Ҷараён — миқдори барқе, ки дар яксон вақт аз буриши сим мегузарад. Амперметр чен мекунад.",
      conv: "1 А = 1 Кл/с. Барқи як электрон ≈ 1,6·10⁻¹⁹ Кл.",
      vars: [
        { k: "I", label: "I — ҷараён", unit: "А", r: [0.5, 20], rd: 1 },
        { k: "q", label: "q — барқ", unit: "Кл", r: [10, 600] },
        { k: "t", label: "t — вақт", unit: "с", r: [2, 60] }
      ],
      calc(k, v){ return k === "I" ? { val: v.q / v.t, steps: [`I = q / t = ${fmt(v.q)} / ${fmt(v.t)}`] }
        : k === "q" ? { val: v.I * v.t, steps: [`q = I · t = ${fmt(v.I)} · ${fmt(v.t)}`] }
        : { val: v.q / v.I, steps: [`t = q / I = ${fmt(v.q)} / ${fmt(v.I)}`] }; },
      example: { prob: "Дар 20 сония аз сим 100 Кл барқ гузашт. Ҷараён чанд?",
        steps: ["Маълум: q = 100 Кл, t = 20 с", "I = 100 / 20 = 5 А"], ans: "I = 5 А" }
    },
    {
      name: "Қонуни Ом", topic: "Барқ", level: "middle", formula: "I = U / R", viz: "circuit",
      desc: "Ҷараён бо шиддат мутаносиб ва бо муқовимат таносиби баръакс дорад. Қонуни асосии электротехника!",
      conv: "1 А = 1 В/Ом. Шиддатро вольтметр, ҷараёнро амперметр, муқовиматро омметр чен мекунанд.",
      vars: [
        { k: "I", label: "I — ҷараён", unit: "А", r: [0.5, 10], rd: 1 },
        { k: "U", label: "U — шиддат", unit: "В", r: [3, 220], sl: { min: 1, max: 24, step: 1 } },
        { k: "R", label: "R — муқовимат", unit: "Ом", r: [2, 100], sl: { min: 2, max: 48, step: 1 } }
      ],
      calc(k, v){ return k === "I" ? { val: v.U / v.R, steps: [`I = U / R = ${fmt(v.U)} / ${fmt(v.R)}`] }
        : k === "U" ? { val: v.I * v.R, steps: [`U = I · R = ${fmt(v.I)} · ${fmt(v.R)}`] }
        : { val: v.U / v.I, steps: [`R = U / I = ${fmt(v.U)} / ${fmt(v.I)}`] }; },
      example: { prob: "Дар занҷир шиддат 12 В ва муқовимат 4 Ом аст. Ҷараён чанд?",
        steps: ["Маълум: U = 12 В, R = 4 Ом", "I = 12 / 4 = 3 А"], ans: "I = 3 А" }
    },
    {
      name: "Муқовимати сим", topic: "Барқ", level: "senior", formula: "R = ρ·l / S",
      desc: "Муқовимати сим аз дарозӣ, масоҳати буриш ва навъи металл вобаста аст. Сими дарозтар ва бориктар — муқовимати бештар.",
      conv: "ρ дар Ом·мм²/м: мис 0,017; алюминий 0,028; нихром 1,1. Сипас S дар мм², l дар м.",
      vars: [
        { k: "R", label: "R — муқовимат", unit: "Ом", r: [0.5, 50], rd: 1 },
        { k: "r", label: "ρ — муқовимати махсус", unit: "Ом·мм²/м", pick: [0.017, 0.028, 0.055, 0.1, 1.1] },
        { k: "l", label: "l — дарозӣ", unit: "м", r: [1, 200] },
        { k: "S", label: "S — масоҳати буриш", unit: "мм²", r: [0.1, 4], rd: 1 }
      ],
      calc(k, v){ return k === "R" ? { val: v.r * v.l / v.S, steps: [`R = ρ·l / S = ${fmt(v.r,3)} · ${fmt(v.l)} / ${fmt(v.S)}`] }
        : k === "r" ? { val: v.R * v.S / v.l, steps: [`ρ = R·S / l = ${fmt(v.R)} · ${fmt(v.S)} / ${fmt(v.l)}`] }
        : k === "l" ? { val: v.R * v.S / v.r, steps: [`l = R·S / ρ = ${fmt(v.R)} · ${fmt(v.S)} / ${fmt(v.r,3)}`] }
        : { val: v.r * v.l / v.R, steps: [`S = ρ·l / R = ${fmt(v.r,3)} · ${fmt(v.l)} / ${fmt(v.R)}`] }; },
      example: { prob: "Сими мисии 50 м бо масоҳати 0,5 мм² (ρ = 0,017). Муқовимат чанд?",
        steps: ["Маълум: ρ = 0,017, l = 50 м, S = 0,5 мм²", "R = 0,017 · 50 / 0,5 = 1,7 Ом"], ans: "R = 1,7 Ом" }
    },
    {
      name: "Қудрати ҷараён", topic: "Барқ", level: "middle", formula: "P = U · I",
      desc: "Қудрати электрӣ — кори ҷараён дар яксон вақт. Лампаи 100 Вт дар як сония 100 Ҷ энергия месӯзонад.",
      conv: "1 кВт·соат = 3 600 000 Ҷ — ин воҳиди ҳисоби барқ дар хона аст.",
      vars: [
        { k: "P", label: "P — қудрат", unit: "Вт", r: [10, 3000] },
        { k: "U", label: "U — шиддат", unit: "В", r: [3, 220] },
        { k: "I", label: "I — ҷараён", unit: "А", r: [0.5, 15], rd: 1 }
      ],
      calc(k, v){ return k === "P" ? { val: v.U * v.I, steps: [`P = U · I = ${fmt(v.U)} · ${fmt(v.I)}`] }
        : k === "U" ? { val: v.P / v.I, steps: [`U = P / I = ${fmt(v.P)} / ${fmt(v.I)}`] }
        : { val: v.P / v.U, steps: [`I = P / U = ${fmt(v.P)} / ${fmt(v.U)}`] }; },
      example: { prob: "Чароғи хона аз шабакаи 220 В ҷараёни 0,5 А мегирад. Қудрат чанд?",
        steps: ["Маълум: U = 220 В, I = 0,5 А", "P = 220 · 0,5 = 110 Вт"], ans: "P = 110 Вт" }
    },
    {
      name: "Қувваи Ампер", topic: "Магнетизм", level: "senior", formula: "F = B·I·l",
      desc: "Сими ҷараёндор дар майдони магнетӣ бо қуввае тела дода мешавад. Ин принсипи кори электрмуҳаррик аст.",
      conv: "B — индуксияи магнетӣ, дар Тесла (Т). Формула барои сим ⊥ майдон дуруст аст.",
      vars: [
        { k: "F", label: "F — қувва", unit: "Н", r: [0.1, 20], rd: 1 },
        { k: "B", label: "B — индуксия", unit: "Т", r: [0.1, 3], rd: 1 },
        { k: "I", label: "I — ҷараён", unit: "А", r: [1, 30] },
        { k: "l", label: "l — дарозии сим", unit: "м", r: [0.1, 2], rd: 1 }
      ],
      calc(k, v){ return k === "F" ? { val: v.B * v.I * v.l, steps: [`F = B·I·l = ${fmt(v.B)} · ${fmt(v.I)} · ${fmt(v.l)}`] }
        : k === "B" ? { val: v.F / (v.I * v.l), steps: [`B = F / (I·l) = ${fmt(v.F)} / (${fmt(v.I)} · ${fmt(v.l)})`] }
        : k === "I" ? { val: v.F / (v.B * v.l), steps: [`I = F / (B·l) = ${fmt(v.F)} / (${fmt(v.B)} · ${fmt(v.l)})`] }
        : { val: v.F / (v.B * v.I), steps: [`l = F / (B·I) = ${fmt(v.F)} / (${fmt(v.B)} · ${fmt(v.I)})`] }; },
      example: { prob: "Сими 0,5 м бо ҷараёни 10 А дар майдони 0,2 Т. Қувва чанд?",
        steps: ["Маълум: B = 0,2 Т, I = 10 А, l = 0,5 м", "F = 0,2 · 10 · 0,5 = 1 Н"], ans: "F = 1 Н" }
    },
    {
      name: "Суръати мавҷ", topic: "Мавҷ", level: "middle", formula: "v = λ · ν",
      desc: "Суръати мавҷ баробар ҳосили дарозии мавҷ ва басомад. Садо дар ҳаво ≈ 340 м/с, нур ≈ 300 000 км/с.",
      conv: "Басомад дар Герц (Гц): 1 Гц = 1 мавҷ дар сония.",
      vars: [
        { k: "v", label: "v — суръат", unit: "м/с", r: [2, 340] },
        { k: "l", label: "λ — дарозии мавҷ", unit: "м", r: [0.5, 20], rd: 1 },
        { k: "n", label: "ν — басомад", unit: "Гц", r: [1, 50] }
      ],
      calc(k, v){ return k === "v" ? { val: v.l * v.n, steps: [`v = λ·ν = ${fmt(v.l)} · ${fmt(v.n)}`] }
        : k === "l" ? { val: v.v / v.n, steps: [`λ = v / ν = ${fmt(v.v)} / ${fmt(v.n)}`] }
        : { val: v.v / v.l, steps: [`ν = v / λ = ${fmt(v.v)} / ${fmt(v.l)}`] }; },
      example: { prob: "Мавҷи садо бо басомади 170 Гц. Дарозии мавҷ чанд? (v = 340 м/с)",
        steps: ["Маълум: v = 340 м/с, ν = 170 Гц", "λ = 340 / 170 = 2 м"], ans: "λ = 2 м" }
    },
    {
      name: "Давр ва басомад", topic: "Мавҷ", level: "senior", formula: "T = 1 / ν",
      desc: "Даврати мавҷ — вақти як ларзиши пурра. Он бо басомад алоқаманди баръакс дорад.",
      conv: "ν = 50 Гц → T = 0,02 с. Шабакаи барқи мо 50 Гц дорад.",
      vars: [
        { k: "T", label: "T — давр", unit: "с", r: [0.02, 5], rd: 2 },
        { k: "n", label: "ν — басомад", unit: "Гц", r: [0.5, 100], rd: 1 }
      ],
      calc(k, v){ return k === "T" ? { val: 1 / v.n, steps: [`T = 1 / ν = 1 / ${fmt(v.n)}`] }
        : { val: 1 / v.T, steps: [`ν = 1 / T = 1 / ${fmt(v.T)}`] }; },
      example: { prob: "Мавҷ басомади 4 Гц дорад. Даврати он чанд?",
        steps: ["Маълум: ν = 4 Гц", "T = 1 / 4 = 0,25 с"], ans: "T = 0,25 с" }
    },
    {
      name: "Қонуни инъикос", topic: "Оптика", level: "middle", formula: "∠α = ∠β", infoOnly: true,
      legend: "α — кунҷи афтида&nbsp;&nbsp;•&nbsp;&nbsp;β — кунҷи инъикос",
      desc: "Кунҷи афтидани шӯъло баробари кунҷи инъикоси он аст — ҳарду аз хати амуд ба сатҳ чен мешаванд.",
      conv: "Ҳамин тавр оина кор мекунад. Дар сатҳи хамвор: кунҷи афтида = кунҷи инъикос.",
      example: { prob: "Шӯъло бо кунҷи 35° ба оина афтид. Кунҷи инъикос чанд?",
        steps: ["Кунҷҳо аз амуд ба сатҳ чен мешаванд", "∠β = ∠α = 35°"], ans: "∠β = 35°" },
      exercise(){
        const a = pickFrom([15, 20, 25, 30, 35, 40, 45, 50, 55, 60]);
        return { q: `Шӯъло бо кунҷи ${a}° ба оинаи ҳамвор афтид. Кунҷи инъикос чанд дараҷа аст?`, ans: a, unit: "°", tol: 0.01 };
      }
    },
    {
      name: "Қонуни шикаст", topic: "Оптика", level: "senior", formula: "n₁·sin α = n₂·sin γ", infoOnly: true,
      legend: "n — нишондиҳандаи шикаст&nbsp;&nbsp;•&nbsp;&nbsp;α — кунҷи афтида&nbsp;&nbsp;•&nbsp;&nbsp;γ — кунҷи шикаст",
      desc: "Шӯъло ҳангоми гузаштан аз як муҳит ба муҳити дигар мешикаст. n — нишондиҳандаи шикаст: ҳаво ≈ 1, об ≈ 1,33, шиша ≈ 1,5.",
      conv: "sin γ = (n₁·sin α) / n₂. Агар n₂ > n₁, шӯъло ба амуд наздик мешавад.",
      example: { prob: "Шӯъло аз ҳаво (n₁ = 1) бо кунҷи 60° ба об (n₂ = 1,33) мегузарад. sin γ чанд?",
        steps: ["sin 60° ≈ 0,87", "sin γ = 1 · 0,87 / 1,33 ≈ 0,65"], ans: "sin γ ≈ 0,65 (γ ≈ 41°)" },
      exercise(){
        const alpha = pickFrom([30, 45, 60]);
        const n2 = pickFrom([1.33, 1.5, 1.6]);
        const s = Math.sin(alpha * PI / 180) / n2;
        return { q: `Шӯъло аз ҳаво (n₁ = 1) бо кунҷи ${alpha}° ба муҳити бо n₂ = ${String(n2).replace(".", ",")} мегузарад. sin γ-ро ҳисоб кунед (2 рақами касрӣ).`, ans: s, unit: "", tol: 0.02 };
      }
    }
  ];

  const TOPICS = ["Ҳама", "Кинематика", "Динамика", "Энергия", "Фишор ва зичӣ", "Гармӣ", "Барқ", "Магнетизм", "Мавҷ", "Оптика"];
  const LEVELS = { junior: "1–4 синф", middle: "5–9 синф", senior: "10–11 синф" };

  function cur(){ return LIB[state.fi]; }

  function feedback(txt, good){
    const f = $("frFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ========== Рӯйхат ==========
  function renderTopics(){
    const box = $("frTopics"); box.innerHTML = "";
    TOPICS.forEach(t => {
      const b = document.createElement("button");
      b.className = "fr-chip" + (state.topic === t ? " active" : "");
      b.textContent = t;
      b.onclick = () => { global.OFAudio.click(); state.topic = t; renderTopics(); renderGrid(); };
      box.appendChild(b);
    });
  }

  function filtered(){
    const q = state.search.toLowerCase();
    return LIB.map((F, i) => ({ F, i })).filter(({ F }) => {
      if(state.topic !== "Ҳама" && F.topic !== state.topic) return false;
      if(state.grade && F.level !== state.grade) return false;
      if(q && !(F.name + " " + F.formula + " " + F.topic).toLowerCase().includes(q)) return false;
      return true;
    });
  }

  function renderGrid(){
    const g = $("frGrid"); g.innerHTML = "";
    const items = filtered();
    if(!items.length){
      g.innerHTML = '<div class="gs-pill">Чизе ёфт нашуд — ҷустуҷӯро тағйир диҳед</div>';
      return;
    }
    items.forEach(({ F, i }) => {
      const c = document.createElement("div");
      c.className = "fr-fcard";
      c.innerHTML = `<div class="ff">${F.formula}</div><div class="fn">${F.name}</div><div class="ft">${F.topic} · ${LEVELS[F.level]}</div>`;
      c.onclick = () => { global.OFAudio.click(); openDetail(i); };
      g.appendChild(c);
    });
  }

  // ========== Корти формула ==========
  function openDetail(i){
    state.fi = i;
    const F = cur();
    $("frListPane").hidden = true;
    $("frDetail").hidden = false;
    $("frName").textContent = F.name;
    $("frBadges").innerHTML = `<span class="fr-badge">${F.topic}</span><span class="fr-badge">${LEVELS[F.level]}</span>`;
    $("frFormula").textContent = F.formula;
    $("frVars").innerHTML = F.infoOnly
      ? (F.legend || "")
      : F.vars.map(x => `${x.label} <b>(${x.unit})</b>`).join(" &nbsp;•&nbsp; ");
    $("frDesc").textContent = F.desc;
    $("frConv").hidden = !F.conv;
    if(F.conv) $("frConv").textContent = "📏 " + F.conv;
    // Мисол
    $("frExample").innerHTML =
      `<div class="ex-prob"><em>${F.example.prob}</em></div>` +
      F.example.steps.map(s => `<div class="ex-step">▸ ${s}</div>`).join("") +
      `<div class="ex-ans">Ҷавоб: ${F.example.ans}</div>`;
    // Ҳисобкунак
    $("frCalcCard").hidden = !!F.infoOnly;
    if(!F.infoOnly){
      const u = $("frUnknown"); u.innerHTML = "";
      F.vars.forEach(x => {
        const o = document.createElement("option");
        o.value = x.k; o.textContent = shortName(x);
        u.appendChild(o);
      });
      u.value = F.vars[0].k;
      renderInputs();
    }
    // Viz
    $("frVizCard").hidden = !F.viz;
    if(F.viz) buildViz(F);
    // Машқ
    newExercise();
    $("frDetail").scrollIntoView({ behavior: "smooth", block: "start" });
    $("frStatus").textContent = "📐 " + F.name;
  }

  function closeDetail(){
    $("frDetail").hidden = true;
    $("frListPane").hidden = false;
    $("frStatus").textContent = "📐 Омода аст";
  }

  // ---- Ҳисобкунак ----
  function renderInputs(){
    const F = cur();
    const unknown = $("frUnknown").value;
    const box = $("frInputs");
    box.innerHTML = "";
    F.vars.filter(x => x.k !== unknown).forEach(x => {
      const fld = document.createElement("div");
      fld.className = "fr-field";
      const lab = document.createElement("label");
      lab.textContent = x.label;
      const row = document.createElement("div");
      row.className = "fr-in-row";
      const inp = document.createElement("input");
      inp.className = "ab-input";
      inp.id = "fr_in_" + x.k;
      inp.inputMode = "decimal";
      inp.value = x.def !== undefined ? String(x.def).replace(".", ",") : "";
      inp.placeholder = "?";
      inp.style.width = "95px";
      const un = document.createElement("span");
      un.className = "lb-val";
      un.textContent = x.unit;
      row.appendChild(inp); row.appendChild(un);
      fld.appendChild(lab); fld.appendChild(row);
      if(x.sl){
        const rg = document.createElement("input");
        rg.type = "range"; rg.min = x.sl.min; rg.max = x.sl.max; rg.step = x.sl.step;
        rg.value = inp.value || x.sl.min;
        rg.oninput = () => {
          inp.value = String(rg.value).replace(".", ",");
          liveUpdate();
        };
        inp.addEventListener("input", () => {
          const v = parseFloat(String(inp.value).replace(",", "."));
          if(!isNaN(v)) rg.value = v;
          liveUpdate();
        });
        fld.appendChild(rg);
      } else {
        inp.addEventListener("input", liveUpdate);
      }
      box.appendChild(fld);
    });
    $("frResultCard").style.display = "none";
    liveUpdate();
  }

  function collectVals(unknown){
    const F = cur();
    const vals = {};
    for(const x of F.vars){
      if(x.k === unknown) continue;
      vals[x.k] = num("fr_in_" + x.k);
      if(isNaN(vals[x.k])) return null;
    }
    return vals;
  }

  function liveUpdate(){
    // Барои формулаҳои бо нақша: ҳисоби зинда ва навсозии SVG
    const F = cur();
    if(!F.viz) return;
    const vals = {};
    for(const x of F.vars){
      const el = $("fr_in_" + x.k);
      vals[x.k] = el ? (parseFloat(String(el.value).replace(",", ".")) || 0) : 0;
    }
    // Натиҷаи зинда барои номаълуми асосӣ
    try{
      const r = F.calc(F.vars[0].k, vals);
      updateViz(F, vals, r.val);
    }catch(e){}
  }

  function calc(){
    const F = cur();
    const unknown = $("frUnknown").value;
    const vals = collectVals(unknown);
    if(!vals){
      feedback("Ҳамаи қиматҳоро ворид кунед!", false);
      return;
    }
    const r = F.calc(unknown, vals);
    if(!isFinite(r.val)){ feedback("Ҳисоб имконпазир аст (тақсим ба 0 ё решаи манфӣ)!", false); return; }
    const unit = F.vars.find(x => x.k === unknown).unit;
    $("frResult").innerHTML =
      r.steps.map(s => "<div>" + s + "</div>").join("") +
      `<div class="hi">${unknown === "r" ? "ρ" : unknown === "n" ? "ν" : unknown} ≈ ${fmt(r.val)} ${unit}</div>`;
    $("frResultCard").style.display = "";
    state.count++;
    $("frCount").textContent = "Ҳисобҳо: " + state.count;
    const n = $("frMeasureBody").rows.length + 1;
    $("frMeasureCard").style.display = "";
    $("frMeasureBody").insertAdjacentHTML("beforeend",
      `<tr><td>${n}</td><td>${F.formula}</td><td>${unknown === "r" ? "ρ" : unknown === "n" ? "ν" : unknown}</td><td>${fmt(r.val)} ${unit}</td></tr>`);
    global.OFAudio.pop(3);
    feedback("Ҳисоб шуд! Формулаи дигар ё номаълуми дигарро озмоед.", true);
    addQuizButton();
  }

  // ---- Машқ ----
  let curEx = null;
  function genExercise(F){
    if(F.exercise) return F.exercise();
    // Генератори умумӣ: қиматҳои тасодуфӣ → номаълуми тасодуфӣ
    for(let attempt = 0; attempt < 20; attempt++){
      const unk = pickFrom(F.vars).k;
      const vals = {};
      for(const x of F.vars){
        if(x.k === unk) continue;
        vals[x.k] = sampleVar(x);
      }
      try{
        const r = F.calc(unk, vals);
        if(!isFinite(r.val) || r.val <= 0) continue;
        const givens = F.vars.filter(x => x.k !== unk)
          .map(x => `${fullName(x)} ${shortName(x)} = ${fmt(vals[x.k], Math.abs(vals[x.k]) < 1 ? 3 : 2)} ${x.unit}`)
          .join(" ва ");
        const unkVar = F.vars.find(x => x.k === unk);
        return {
          q: `Агар ${givens} бошад, пас ${fullName(unkVar)} ${shortName(unkVar)} = ?`,
          ans: r.val, unit: unkVar.unit,
          tol: Math.max(Math.abs(r.val) * 0.015, 0.02)
        };
      }catch(e){}
    }
    return null;
  }

  function newExercise(){
    const F = cur();
    const box = $("frExCard");
    curEx = genExercise(F);
    if(!curEx){ box.hidden = true; return; }
    box.hidden = false;
    $("frExQ").textContent = curEx.q;
    $("frExUnit").textContent = curEx.unit || "";
    $("frExAns").value = "";
    const m = $("frExMsg"); m.textContent = ""; m.className = "fr-ex-msg";
  }

  function checkExercise(){
    const v = parseFloat(String($("frExAns").value).replace(",", "."));
    const m = $("frExMsg");
    if(isNaN(v)){ m.textContent = "Аввал ҷавобро нависед!"; m.className = "fr-ex-msg bad"; return; }
    const ok = Math.abs(v - curEx.ans) <= curEx.tol;
    if(ok){
      m.textContent = `✅ Дуруст! ${fmt(curEx.ans)} ${curEx.unit || ""}`;
      m.className = "fr-ex-msg ok";
      global.OFAudio.pop(3);
      state.exOk = (state.exOk || 0) + 1;
      setTimeout(newExercise, 1600);
    }else{
      m.textContent = `❌ Нодуруст. Бори дигар кӯшиш кунед — қиматҳоро бо диққат гузоред.`;
      m.className = "fr-ex-msg bad";
    }
  }

  // ========== Намоишҳо (viz) ==========
  let vizData = null;
  function buildViz(F){
    const box = $("frViz");
    if(F.viz === "motion"){
      box.innerHTML = `
      <svg viewBox="0 0 440 150" width="440" height="150" role="img">
        <line x1="30" y1="120" x2="410" y2="120" stroke="#94a3b8" stroke-width="3"/>
        <text x="30" y="140" font-size="12" fill="#94a3b8">0</text>
        <text x="392" y="140" font-size="12" fill="#94a3b8" id="mvDist">s м</text>
        <g id="mvCar">
          <rect x="-18" y="-16" width="36" height="12" rx="4" fill="#f59e0b" stroke="#92400e" stroke-width="1.5"/>
          <circle cx="-10" cy="0" r="6" fill="#1e293b" stroke="#94a3b8"/>
          <circle cx="10" cy="0" r="6" fill="#1e293b" stroke="#94a3b8"/>
        </g>
        <text x="220" y="30" text-anchor="middle" font-size="15" font-weight="700" fill="#a5b4fc" id="mvLabel"></text>
        <text x="220" y="52" text-anchor="middle" font-size="12" fill="#94a3b8" id="mvTime"></text>
      </svg>`;
      vizData = { type: "motion", car: $("mvCar"), label: $("mvLabel"), time: $("mvTime"), dist: $("mvDist") };
    }else if(F.viz === "circuit"){
      box.innerHTML = `
      <svg viewBox="0 0 440 190" width="440" height="190" role="img">
        <path d="M 60 95 L 60 40 L 220 40 L 380 40 L 380 95 L 380 150 L 220 150 L 60 150 Z"
          fill="none" stroke="#94a3b8" stroke-width="3"/>
        <g transform="translate(60,95)">
          <rect x="-8" y="-22" width="16" height="44" rx="3" fill="#f59e0b"/>
          <text x="0" y="34" text-anchor="middle" font-size="11" fill="#fbbf24">Батарея</text>
          <text x="0" y="-30" text-anchor="middle" font-size="13" font-weight="700" fill="#a5b4fc" id="ckU">U = ?</text>
        </g>
        <g transform="translate(220,40)">
          <rect x="-30" y="-14" width="60" height="28" rx="4" fill="none" stroke="#f87171" stroke-width="3"/>
          <text x="0" y="5" text-anchor="middle" font-size="13" font-weight="700" fill="#f87171" id="ckR">R = ?</text>
        </g>
        <g transform="translate(220,150)">
          <circle r="17" fill="#1e293b" stroke="#4ade80" stroke-width="2.5"/>
          <text x="0" y="6" text-anchor="middle" font-size="14" font-weight="700" fill="#4ade80">A</text>
          <text x="0" y="34" text-anchor="middle" font-size="13" font-weight="700" fill="#4ade80" id="ckI">I = ?</text>
        </g>
        <g id="ckDots" fill="#60a5fa"></g>
      </svg>`;
      vizData = { type: "circuit", U: $("ckU"), R: $("ckR"), I: $("ckI"), dots: $("ckDots"), phase: 0 };
    }
    liveUpdate();
  }

  function updateViz(F, vals, res){
    if(!vizData) return;
    if(vizData.type === "motion"){
      const s = vals.s || 0, t = vals.t || 1;
      vizData.label.textContent = `v = s / t = ${fmt(s)} / ${fmt(t)} = ${fmt(res)} м/с`;
      vizData.time.textContent = `Мошин масофаро дар ~${fmt(Math.min(t, 8))} с тай мекунад`;
      vizData.dist.textContent = fmt(s) + " м";
      vizData.s = s; vizData.t = Math.max(1, Math.min(8, t));
    }else if(vizData.type === "circuit"){
      vizData.U.textContent = `U = ${fmt(vals.U)} В`;
      vizData.R.textContent = `R = ${fmt(vals.R)} Ом`;
      vizData.I.textContent = isFinite(res) ? `I = ${fmt(res)} А` : "I = ?";
      vizData.speed = Math.min(3, Math.max(0.15, res / 3));
    }
  }

  // Нуқтаҳои электронӣ дар занҷир (масир: чоркунҷа)
  const CIR_PATH = [[60,95],[60,40],[380,40],[380,150],[60,150]];
  function cirPos(p){
    const L = [55, 320, 110, 320, 55];
    let total = L.reduce((a, b) => a + b, 0);
    let d = (p % 1) * total;
    for(let i = 0; i < L.length; i++){
      if(d <= L[i]){
        const a = CIR_PATH[i], b = CIR_PATH[(i + 1) % CIR_PATH.length];
        const k = d / L[i];
        return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
      }
      d -= L[i];
    }
    return CIR_PATH[0];
  }

  function tick(dt){
    if(!vizData) return;
    if(vizData.type === "motion" && vizData.t){
      const per = vizData.t + 1.2;
      const ph = (vizData.phase = (vizData.phase || 0) + dt) % per;
      const k = Math.min(1, ph / vizData.t);
      const x = 30 + k * 380;
      vizData.car.setAttribute("transform", `translate(${x},114)`);
    }else if(vizData.type === "circuit"){
      vizData.phase = (vizData.phase + dt * (vizData.speed || 0.5)) % 1;
      let html = "";
      for(let i = 0; i < 6; i++){
        const [x, y] = cirPos(vizData.phase + i / 6);
        html += `<circle cx="${x}" cy="${y}" r="4"/>`;
      }
      vizData.dots.innerHTML = html;
    }
  }

  // ========== Табдилдиҳии андозаҳо ==========
  const CATS = {
    len:  { name: "Дарозӣ",  base: "м",     to: "см",      u: { "мм": .001, "см": .01, "дм": .1, "м": 1, "км": 1000 } },
    mass: { name: "Масса",   base: "г",     to: "кг",      u: { "мг": .001, "г": 1, "кг": 1000, "т": 1e6 } },
    vol:  { name: "Ҳаҷм",    base: "л",     to: "мл",      u: { "мл": .001, "л": 1, "м³": 1000 } },
    time: { name: "Вақт",    base: "сония", to: "дақиқа",  u: { "сония": 1, "дақиқа": 60, "соат": 3600, "рӯз": 86400, "ҳафта": 604800 } },
    temp: { name: "Ҳарорат", base: "°C",    to: "°F",      u: { "°C": 1, "°F": 1, "K": 1 } },
    speed:{ name: "Суръат",  base: "м/с",   to: "км/соат", u: { "м/с": 1, "км/соат": 1 / 3.6, "км/дақиқа": 1000 / 60 } }
  };
  let convCat = "len";

  function initConv(){
    const catsBox = $("convCats");
    Object.keys(CATS).forEach(k => {
      const b = document.createElement("button");
      b.textContent = CATS[k].name;
      if(k === convCat) b.classList.add("active");
      b.onclick = () => {
        global.OFAudio.click(); convCat = k;
        catsBox.querySelectorAll("button").forEach(x => x.classList.toggle("active", x === b));
        fillUnits(); convert();
      };
      catsBox.appendChild(b);
    });
    fillUnits();
    $("convVal").addEventListener("input", convert);
    $("convFrom").addEventListener("change", convert);
    $("convTo").addEventListener("change", convert);
    convert();
  }
  function fillUnits(){
    const from = $("convFrom"), to = $("convTo");
    from.innerHTML = ""; to.innerHTML = "";
    const keys = Object.keys(CATS[convCat].u);
    keys.forEach(u => {
      from.innerHTML += `<option>${u}</option>`;
      to.innerHTML += `<option>${u}</option>`;
    });
    const bi = keys.indexOf(CATS[convCat].base);
    const ti = keys.indexOf(CATS[convCat].to);
    from.selectedIndex = bi >= 0 ? bi : 0;
    to.selectedIndex = ti >= 0 ? ti : Math.min(1, to.options.length - 1);
  }
  function convert(){
    const v = parseFloat(String($("convVal").value).replace(",", "."));
    const from = $("convFrom").value, to = $("convTo").value;
    const box = $("convResult");
    if(isNaN(v)){ box.textContent = ""; return; }
    let r;
    if(convCat === "temp"){
      let c = from === "°C" ? v : from === "°F" ? (v - 32) * 5 / 9 : v - 273.15;
      r = to === "°C" ? c : to === "°F" ? c * 9 / 5 + 32 : c + 273.15;
    }else{
      r = v * CATS[convCat].u[from] / CATS[convCat].u[to];
    }
    r = Math.round(r * 1e8) / 1e8;
    box.textContent = `${fmt(v)} ${from} = ${fmt(r)} ${to}`;
  }

  // ========== Санҷиш ==========
  function buildQuiz(diff){
    const s = rnd(30, 90), t = rnd(2, 6);
    const U = pickFrom([6, 12, 24, 220]), R = pickFrom([2, 4, 10, 20]);
    const m = rnd(2, 8), a = rnd(1, 5);
    const h = rnd(2, 10);
    const qs = [
      {
        q: "Формулаи қонуни Ом кадом аст?",
        opts: global.OFQuiz.optsWith("I = U / R", ["I = U · R", "I = R / U", "I = U + R"]),
        correct: "I = U / R"
      },
      {
        q: `Агар s = ${s} м ва t = ${t} с, пас v = ?`,
        opts: global.OFQuiz.optsWith(fmt(s / t) + " м/с", [fmt(s * t) + " м/с", fmt(t / s) + " м/с", fmt(s + t) + " м/с"]),
        correct: fmt(s / t) + " м/с",
        expl: `v = s / t = ${s} / ${t} = ${fmt(s / t)} м/с`
      },
      {
        q: "Аз формулаи F = m·a масса чӣ тавр ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("m = F / a", ["m = F · a", "m = a / F"]),
        correct: "m = F / a"
      },
      {
        q: `Агар U = ${U} В ва R = ${R} Ом, пас I = ?`,
        opts: global.OFQuiz.optsWith(fmt(U / R) + " А", [fmt(U * R) + " А", fmt(R / U) + " А", fmt(U + R) + " А"]),
        correct: fmt(U / R) + " А",
        expl: `I = U / R = ${U} / ${R} = ${fmt(U / R)} А`
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: `Агар m = ${m} кг ва a = ${a} м/с², пас F = ?`,
        opts: global.OFQuiz.optsWith(fmt(m * a) + " Н", [fmt(m / a) + " Н", fmt(m + a) + " Н", fmt(m * a * 2) + " Н"]),
        correct: fmt(m * a) + " Н",
        expl: `F = m·a = ${m}·${a} = ${m * a} Н`
      });
      qs.push({
        q: "Зичии модда чӣ тавр ҳисоб мешавад?",
        opts: global.OFQuiz.optsWith("ρ = m / V", ["ρ = m · V", "ρ = V / m", "ρ = m + V"]),
        correct: "ρ = m / V"
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "Воҳиди SI барои фишор кадом аст?",
        opts: global.OFQuiz.optsWith("Па (Н/м²)", ["Ҷ (Ҷоул)", "Вт (Ватт)", "А (Ампер)"]),
        correct: "Па (Н/м²)"
      });
      qs.push({
        q: `Ҷисми ${m} кг-ро ба баландии ${h} м бардоштанд. Eп = ? (g ≈ 9,8)`,
        opts: global.OFQuiz.optsWith(fmt(m * 9.8 * h) + " Ҷ", [fmt(m * h) + " Ҷ", fmt(m * 9.8 / h) + " Ҷ", fmt(m + h) + " Ҷ"]),
        correct: fmt(m * 9.8 * h) + " Ҷ",
        expl: `Eп = m·g·h = ${m} · 9,8 · ${h} = ${fmt(m * 9.8 * h)} Ҷ`
      });
    }
    return qs;
  }

  function startQuiz(){
    $("frQuizCard").style.display = "";
    $("frQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    global.OFQuiz.create({
      prog: $("frQuizProg"), q: $("frQuizQ"), opts: $("frQuizOpts"),
      questions: buildQuiz(state.diff),
      feedback: (ok, expl) => feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (expl || ""), ok),
      onDone: r => {
        const score = r.correct * 25 + Math.min(30, state.count * 5) + Math.min(20, (state.exOk || 0) * 4) + 10;
        shell.finish({
          topic: "Формулаҳои физика",
          total: r.total, correct: r.correct, wrong: r.wrong, score,
          won: r.correct >= Math.ceil(r.total / 2),
          tip: r.wrong > 0 ? "Формуларо дар хотир гиред — ҳисобкунак кӯмак мекунад!" : "Офарин! Ҳар формула се ҷониб дорад — ҳар сеяшро санҷед."
        });
      }
    });
  }

  function addQuizButton(){
    if($("frQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "frQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.style.marginRight = "8px";
    b.onclick = () => { global.OFAudio.click(); startQuiz(); };
    $("frExCard").after(b);
  }

  function reset(diff){
    state = { diff, fi: null, count: 0, exOk: 0, topic: "Ҳама", grade: "", search: "" };
    $("frSearch").value = "";
    $("frGrade").value = "";
    $("frMeasureCard").style.display = "none";
    $("frMeasureBody").innerHTML = "";
    $("frQuizCard").style.display = "none";
    $("frCount").textContent = "Ҳисобҳо: 0";
    const qb = $("frQuizBtn"); if(qb) qb.remove();
    closeDetail();
    showPane("formulas");
    renderTopics();
    renderGrid();
    feedback("Мавзӯъ ё формуларо интихоб кунед!");
    sim.start();
  }

  function showPane(name){
    document.querySelectorAll(".fr-tab").forEach(b => b.classList.toggle("active", b.dataset.pane === name));
    $("frListPane").hidden = name !== "formulas";
    $("frDetail").hidden = true;
    $("frUnitsPane").hidden = name !== "units";
  }

  document.addEventListener("DOMContentLoaded", () => {
    sim = global.OFSim.create(tick);
    $("frSearch").addEventListener("input", e => { state.search = e.target.value; renderGrid(); });
    $("frGrade").addEventListener("change", e => { state.grade = e.target.value; renderGrid(); });
    $("frBack").onclick = () => { global.OFAudio.click(); closeDetail(); };
    $("frUnknown").onchange = renderInputs;
    $("frCalcBtn").onclick = () => { global.OFAudio.unlock(); global.OFAudio.click(); calc(); };
    $("frExNew").onclick = () => { global.OFAudio.click(); newExercise(); };
    $("frExCheck").onclick = () => { global.OFAudio.click(); checkExercise(); };
    $("frExAns").addEventListener("keydown", e => { if(e.key === "Enter") checkExercise(); });
    document.querySelectorAll(".fr-tab").forEach(b => {
      b.onclick = () => { global.OFAudio.click(); showPane(b.dataset.pane); };
    });
    initConv();

    shell = global.OFLabShell.init({
      gameId: "formulaho",
      title: "Формулаҳои физика",
      emoji: "📐",
      minGrade: 5, maxGrade: 11,
      onStart: ({ diff }) => reset(diff),
      onPause: () => {}
    });
    shell.restart();
  });
})(window);
