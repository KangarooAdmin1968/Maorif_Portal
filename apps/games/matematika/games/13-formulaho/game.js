(function(global){
  "use strict";
  const $ = id => document.getElementById(id);

  let shell, state;

  function fmt(n, d){
    if(d === undefined) d = Math.abs(n) >= 100 ? 0 : (Math.abs(n) < 1 && n !== 0 ? 3 : 2);
    const v = Math.round(n * Math.pow(10, d)) / Math.pow(10, d);
    return String(v).replace(".", ",");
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
  const PI = Math.PI;

  // ===== Китобхонаи формулаҳо =====
  // vars: {k, label("белгӣ — ном"), unit, r:[min,max], rd|pick, def?, sl:{min,max,step}}
  const LIB = [
    {
      name: "Қоидаи ҷойивазкунии ҷамъ", topic: "Арифметика", level: "junior", formula: "a + b = b + a", infoOnly: true,
      legend: "a, b — ҳар гуна ададҳо",
      desc: "Тағйири ҷои ҳосилкунандаҳо ҳосили ҷамъро тағйир намедиҳад. Ин қоида ҳисобро осон мекунад: аввал он ададҳоро ҷамъ кунед, ки ҳосилашон мудаввар мешавад.",
      note: "Ҳамчунин: (a + b) + c = a + (b + c) — қоидаи группировка.",
      example: { prob: "Ҳисоб кунед: 47 + 58 + 53",
        steps: ["47 + 53 = 100 (ҷуфти қулай)", "100 + 58 = 158"], ans: "158" },
      exercise(){
        const a = rnd(17, 89), c = 100 - a, b = rnd(15, 95);
        return { q: `Бо роҳи қулай ҳисоб кунед: ${a} + ${b} + ${c} = ?`, ans: a + b + c, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Қоидаи ҷойивазкунии зарб", topic: "Арифметика", level: "junior", formula: "a · b = b · a", infoOnly: true,
      legend: "a, b — ҳар гуна ададҳо",
      desc: "Тағйири ҷои зарбшудагон ҳосилро тағйир намедиҳад. Зарбҳоро чунин ҷойиваз кунед, ки ҷуфтҳои мудаввар ҳосил шаванд.",
      note: "Ҳамчунин: (a·b)·c = a·(b·c). Масалан: 4·7·25 = 100·7.",
      example: { prob: "Ҳисоб кунед: 4 · 7 · 25",
        steps: ["4 · 25 = 100", "100 · 7 = 700"], ans: "700" },
      exercise(){
        const y = rnd(3, 12);
        return { q: `Бо роҳи қулай ҳисоб кунед: 4 · ${y} · 25 = ?`, ans: 100 * y, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Ҷамъи касрҳо", topic: "Касрҳо ва фоизҳо", level: "middle", formula: "a/c + b/c = (a+b)/c", infoOnly: true,
      legend: "a, b — ҳисобкунандаҳо&nbsp;&nbsp;•&nbsp;&nbsp;c — махраҷи умумӣ (c ≠ 0)",
      desc: "Касрҳои ҳаммахраҷ ҳисобкунандаҳояшон ҷамъ мешаванд, махраҷ ҳамон мемонад. Барои махраҷҳои гуногун аввал ба махраҷи умумӣ мебароранд.",
      note: "Масалан: 1/2 + 1/3 = 3/6 + 2/6 = 5/6.",
      example: { prob: "Ҳисоб кунед: 3/8 + 4/8",
        steps: ["Махраҷҳо яксон: 8", "(3 + 4)/8 = 7/8"], ans: "7/8" },
      exercise(){
        const c = pickFrom([7, 9, 11, 13, 15]), a = rnd(1, c - 2), b = rnd(1, c - a);
        return { q: `Ҳисоб кунед: ${a}/${c} + ${b}/${c} = x/${c}. x = ?`, ans: a + b, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Зарби касрҳо", topic: "Касрҳо ва фоизҳо", level: "middle", formula: "a/b · c/d = (a·c)/(b·d)", infoOnly: true,
      legend: "a·c — ҳисобкунандаи ҳосил&nbsp;&nbsp;•&nbsp;&nbsp;b·d — махраҷи ҳосил",
      desc: "Ҳангоми зарб кардани касрҳо ҳисобкунанда бо ҳисобкунанда ва махраҷ бо махраҷ зарб мешавад.",
      note: "Тақсим кардан ба каср = зарб ба касри баръакс: (a/b) : (c/d) = (a·d)/(b·c).",
      example: { prob: "Ҳисоб кунед: (3/4) · (2/5)",
        steps: ["3·2 = 6 ва 4·5 = 20", "6/20 = 3/10"], ans: "3/10" },
      exercise(){
        const b = pickFrom([4, 5, 7, 8]), d = pickFrom([3, 5, 7, 9]);
        const a = rnd(1, b - 1), c = rnd(1, d - 1);
        return { q: `Ҳисоб кунед: (${a}/${b}) · (${c}/${d}) = x/${b * d}. x = ?`, ans: a * c, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Фоизҳо", topic: "Касрҳо ва фоизҳо", level: "middle", formula: "F = A · P / 100", viz: "percent",
      desc: "Фоиз — як садаи қисми адад. Барои ёфтани P% аз адади A онро ба 100·P зарб мекунем.",
      note: "Баръакс: адад аз фоиз A = F·100/P; фоизи қисмат P = F·100/A.",
      vars: [
        { k: "F", label: "F — қисмат", unit: "", r: [5, 200] },
        { k: "A", label: "A — адади асосӣ", unit: "", r: [20, 500], sl: { min: 50, max: 300, step: 10 } },
        { k: "P", label: "P — фоиз", unit: "%", r: [5, 95], sl: { min: 5, max: 100, step: 5 } }
      ],
      calc(k, v){ return k === "F" ? { val: v.A * v.P / 100, steps: [`F = A · P / 100 = ${fmt(v.A)} · ${fmt(v.P)} / 100`] }
        : k === "A" ? { val: v.F * 100 / v.P, steps: [`A = F · 100 / P = ${fmt(v.F)} · 100 / ${fmt(v.P)}`] }
        : { val: v.F * 100 / v.A, steps: [`P = F · 100 / A = ${fmt(v.F)} · 100 / ${fmt(v.A)}`] }; },
      example: { prob: "20% аз 150 чанд мешавад?",
        steps: ["F = 150 · 20 / 100", "F = 3000 / 100 = 30"], ans: "30" }
    },
    {
      name: "Таносуб", topic: "Касрҳо ва фоизҳо", level: "middle", formula: "a/b = c/x",
      desc: "Таносуб — баробарии ду нисбат. Ҳосили ҳаддҳои мобайн баробари ҳосили ҳаддҳои атрофӣ аст: a·x = b·c.",
      note: "Аз ин ҷо: x = b·c/a — усули «сеҳок» барои ҳалли масъалаҳо.",
      vars: [
        { k: "a", label: "a — ҳадди 1", unit: "", r: [2, 20] },
        { k: "b", label: "b — ҳадди 2", unit: "", r: [2, 40] },
        { k: "c", label: "c — ҳадди 3", unit: "", r: [2, 60] },
        { k: "x", label: "x — ҳадди номаълум", unit: "", r: [2, 100] }
      ],
      calc(k, v){ return k === "x" ? { val: v.b * v.c / v.a, steps: [`x = b·c / a = ${fmt(v.b)} · ${fmt(v.c)} / ${fmt(v.a)}`] }
        : k === "a" ? { val: v.b * v.c / v.x, steps: [`a = b·c / x = ${fmt(v.b)} · ${fmt(v.c)} / ${fmt(v.x)}`] }
        : k === "b" ? { val: v.a * v.x / v.c, steps: [`b = a·x / c = ${fmt(v.a)} · ${fmt(v.x)} / ${fmt(v.c)}`] }
        : { val: v.a * v.x / v.b, steps: [`c = a·x / b = ${fmt(v.a)} · ${fmt(v.x)} / ${fmt(v.b)}`] }; },
      example: { prob: "Ҳал кунед: 3/4 = x/12",
        steps: ["a·x = b·c → 3·12 = 4·x", "36 = 4x → x = 36 / 4 = 9"], ans: "x = 9" }
    },
    {
      name: "Квадрати ҷамъ", topic: "Алгебра", level: "middle", formula: "(a + b)² = a² + 2ab + b²", infoOnly: true,
      legend: "a, b — ҳар гуна ададҳо ё ифодаҳо",
      desc: "Формулаи кӯтоҳи зарб: квадрати ҷамъ баробар аст ба квадрати адади аввал + ҳосили дучандашуда + квадрати адади дуюм.",
      note: "Ин формула ҳисоби зеҳниро осон мекунад: 51² = (50+1)² = 2500 + 100 + 1 = 2601.",
      example: { prob: "Ҳисоб кунед: 51²",
        steps: ["51² = (50 + 1)²", "= 2500 + 2·50·1 + 1", "= 2500 + 100 + 1 = 2601"], ans: "2601" },
      exercise(){
        const k = rnd(2, 9);
        const n = 10 * k + 1;
        return { q: `Бо формулаи кӯтоҳи зарб ҳисоб кунед: ${n}² = ?`, ans: n * n, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Квадрати фарқ", topic: "Алгебра", level: "middle", formula: "(a − b)² = a² − 2ab + b²", infoOnly: true,
      legend: "a, b — ҳар гуна ададҳо ё ифодаҳо",
      desc: "Квадрати фарқ: квадрати адади аввал − ҳосили дучандашуда + квадрати адади дуюм.",
      note: "49² = (50−1)² = 2500 − 100 + 1 = 2401.",
      example: { prob: "Ҳисоб кунед: 49²",
        steps: ["49² = (50 − 1)²", "= 2500 − 100 + 1 = 2401"], ans: "2401" },
      exercise(){
        const k = rnd(2, 10);
        const n = 10 * k - 1;
        return { q: `Бо формулаи кӯтоҳи зарб ҳисоб кунед: ${n}² = ?`, ans: n * n, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Фарқи квадратҳо", topic: "Алгебра", level: "middle", formula: "a² − b² = (a − b)(a + b)", infoOnly: true,
      legend: "a, b — ҳар гуна ададҳо ё ифодаҳо",
      desc: "Фарқи квадратҳо ба ҳосили фарқ ва ҷамъи ададҳо мунҳалли мешавад. Барои ҳисоби зеҳнӣ хеле муфид аст!",
      note: "Масалан: 101·99 = (100+1)(100−1) = 10000 − 1 = 9999.",
      example: { prob: "Ҳисоб кунед: 101 · 99",
        steps: ["101·99 = (100+1)(100−1)", "= 100² − 1² = 10000 − 1 = 9999"], ans: "9999" },
      exercise(){
        const k = rnd(2, 10);
        return { q: `Бо формулаи кӯтоҳи зарб ҳисоб кунед: ${10 * k + 1} · ${10 * k - 1} = ?`, ans: 100 * k * k - 1, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Муодилаи хаттӣ", topic: "Алгебра", level: "middle", formula: "a·x = b  →  x = b/a",
      desc: "Муодилаи хаттии сода: адади номаълумро бо тақсими ҳадди озод ба коэффисиент пайдо мекунем.",
      note: "Санҷиш: қимати x-ро ба муодила гузоред — тарафҳо баробар шаванд.",
      vars: [
        { k: "a", label: "a — коэффисиент", unit: "", r: [2, 12] },
        { k: "b", label: "b — ҳадди озод", unit: "", r: [4, 120] },
        { k: "x", label: "x — номаълум", unit: "", r: [1, 30] }
      ],
      calc(k, v){ return k === "x" ? { val: v.b / v.a, steps: [`x = b / a = ${fmt(v.b)} / ${fmt(v.a)}`] }
        : k === "a" ? { val: v.b / v.x, steps: [`a = b / x = ${fmt(v.b)} / ${fmt(v.x)}`] }
        : { val: v.a * v.x, steps: [`b = a · x = ${fmt(v.a)} · ${fmt(v.x)}`] }; },
      example: { prob: "Ҳал кунед: 7x = 56",
        steps: ["x = 56 / 7", "x = 8. Санҷиш: 7·8 = 56 ✓"], ans: "x = 8" },
      exercise(){
        const a = rnd(2, 9), x = rnd(2, 12);
        return { q: `Ҳал кунед: ${a}x = ${a * x}. x = ?`, ans: x, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Муодилаи квадратӣ", topic: "Алгебра", level: "senior", formula: "x = (−b ± √D) / 2a,  D = b² − 4ac", noUnknown: true,
      desc: "Барои ҳалли муодилаи ax² + bx + c = 0 аввал дискриминантро ҳисоб мекунем: D > 0 — ду реша, D = 0 — як реша, D < 0 — реша нест.",
      note: "Решаҳои муодилаи х² + bx + c = 0 бо формулаи Виет ҳам санҷида мешаванд: x₁ + x₂ = −b, x₁·x₂ = c.",
      vars: [
        { k: "a", label: "a — коэффисиенти x²", unit: "", def: 1 },
        { k: "b", label: "b — коэффисиенти x", unit: "", def: -5 },
        { k: "c", label: "c — ҳадди озод", unit: "", def: 6 }
      ],
      calcAll(v){
        const D = v.b * v.b - 4 * v.a * v.c;
        const steps = [`D = b² − 4ac = ${fmt(v.b)}² − 4·${fmt(v.a)}·${fmt(v.c)} = ${fmt(D)}`];
        if(D < 0) return { str: "D < 0 — решаҳои ҳақиқӣ нест", steps };
        if(D === 0){ const x = -v.b / (2 * v.a); steps.push(`x = −b / 2a = ${fmt(x)}`); return { str: `x = ${fmt(x)}`, steps }; }
        const sq = Math.sqrt(D);
        const x1 = (-v.b + sq) / (2 * v.a), x2 = (-v.b - sq) / (2 * v.a);
        steps.push(`√D = ${fmt(sq)}`, `x₁ = (−b + √D) / 2a = ${fmt(x1)}`, `x₂ = (−b − √D) / 2a = ${fmt(x2)}`);
        return { str: `x₁ = ${fmt(x1)},  x₂ = ${fmt(x2)}`, steps };
      },
      example: { prob: "Ҳал кунед: x² − 5x + 6 = 0",
        steps: ["D = 25 − 24 = 1", "x₁ = (5 + 1)/2 = 3", "x₂ = (5 − 1)/2 = 2"], ans: "x₁ = 3, x₂ = 2" },
      exercise(){
        const r1 = rnd(1, 8), r2 = r1 + rnd(1, 5);
        const s = r1 + r2, p = r1 * r2;
        return { q: `Решаи калонтари муодилаи x² − ${s}x + ${p} = 0 чанд аст?`, ans: r2, unit: "", tol: 0.01 };
      }
    },
    {
      name: "Периметри росткунҷа", topic: "Геометрия", level: "junior", formula: "P = 2·(a + b)", viz: "rect",
      desc: "Периметр — ҷамъи дарозии ҳамаи тарафҳо. Дар росткунҷа тарафҳои муқобил баробаранд.",
      vars: [
        { k: "P", label: "P — периметр", unit: "см", r: [10, 100] },
        { k: "a", label: "a — дарозӣ", unit: "см", r: [2, 30], sl: { min: 2, max: 20, step: 1 } },
        { k: "b", label: "b — бара", unit: "см", r: [2, 20], sl: { min: 2, max: 15, step: 1 } }
      ],
      calc(k, v){ return k === "P" ? { val: 2 * (v.a + v.b), steps: [`P = 2·(a + b) = 2·(${fmt(v.a)} + ${fmt(v.b)})`] }
        : k === "a" ? { val: v.P / 2 - v.b, steps: [`a = P/2 − b = ${fmt(v.P)}/2 − ${fmt(v.b)}`] }
        : { val: v.P / 2 - v.a, steps: [`b = P/2 − a = ${fmt(v.P)}/2 − ${fmt(v.a)}`] }; },
      example: { prob: "Росткунҷа бо тарафҳои 6 см ва 4 см. Периметр чанд?",
        steps: ["P = 2·(6 + 4)", "P = 2·10 = 20 см"], ans: "P = 20 см" }
    },
    {
      name: "Масоҳати росткунҷа", topic: "Геометрия", level: "junior", formula: "S = a · b", viz: "rect",
      desc: "Масоҳати росткунҷа — ҳосили дарозӣ ва бараи он. Чанд квадрати якҳалла дарун ҷой мешавад.",
      vars: [
        { k: "S", label: "S — масоҳат", unit: "см²", r: [6, 400] },
        { k: "a", label: "a — дарозӣ", unit: "см", r: [2, 30], sl: { min: 2, max: 20, step: 1 } },
        { k: "b", label: "b — бара", unit: "см", r: [2, 20], sl: { min: 2, max: 15, step: 1 } }
      ],
      calc(k, v){ return k === "S" ? { val: v.a * v.b, steps: [`S = a · b = ${fmt(v.a)} · ${fmt(v.b)}`] }
        : k === "a" ? { val: v.S / v.b, steps: [`a = S / b = ${fmt(v.S)} / ${fmt(v.b)}`] }
        : { val: v.S / v.a, steps: [`b = S / a = ${fmt(v.S)} / ${fmt(v.a)}`] }; },
      example: { prob: "Утоқ бо дарозии 5 м ва бараи 4 м. Масоҳати фарш чанд?",
        steps: ["S = 5 · 4 = 20 м²"], ans: "S = 20 м²" }
    },
    {
      name: "Масоҳати квадрат", topic: "Геометрия", level: "junior", formula: "S = a²", viz: "square",
      desc: "Масоҳати квадрат — квадрати тарафаш. Агар a = 5 см, S = 25 см².",
      vars: [
        { k: "S", label: "S — масоҳат", unit: "см²", r: [4, 400] },
        { k: "a", label: "a — тараф", unit: "см", r: [2, 25], sl: { min: 1, max: 15, step: 0.5 } }
      ],
      calc(k, v){ return k === "S" ? { val: v.a * v.a, steps: [`S = a² = ${fmt(v.a)}²`] }
        : { val: Math.sqrt(v.S), steps: [`a = √S = √${fmt(v.S)}`] }; },
      example: { prob: "Тарафи квадрат 7 см. Масоҳат чанд?",
        steps: ["S = 7² = 49 см²"], ans: "S = 49 см²" }
    },
    {
      name: "Периметри квадрат", topic: "Геометрия", level: "junior", formula: "P = 4·a",
      desc: "Ҳамаи чор тарафи квадрат баробаранд — периметр чортарафаи тараф аст.",
      vars: [
        { k: "P", label: "P — периметр", unit: "см", r: [8, 100] },
        { k: "a", label: "a — тараф", unit: "см", r: [2, 25] }
      ],
      calc(k, v){ return k === "P" ? { val: 4 * v.a, steps: [`P = 4·a = 4 · ${fmt(v.a)}`] }
        : { val: v.P / 4, steps: [`a = P / 4 = ${fmt(v.P)} / 4`] }; },
      example: { prob: "Тарафи квадрат 9 см. Периметр чанд?",
        steps: ["P = 4 · 9 = 36 см"], ans: "P = 36 см" }
    },
    {
      name: "Масоҳати секунҷа", topic: "Геометрия", level: "middle", formula: "S = a · h / 2", viz: "tri",
      desc: "Масоҳати ҳар гуна секунҷа — ним ҳосили каҷ ва баландии ба он кашидашуда.",
      vars: [
        { k: "S", label: "S — масоҳат", unit: "см²", r: [5, 200] },
        { k: "a", label: "a — каҷ (асос)", unit: "см", r: [3, 30], sl: { min: 4, max: 24, step: 1 } },
        { k: "h", label: "h — баландӣ", unit: "см", r: [2, 20], sl: { min: 2, max: 14, step: 1 } }
      ],
      calc(k, v){ return k === "S" ? { val: v.a * v.h / 2, steps: [`S = a · h / 2 = ${fmt(v.a)} · ${fmt(v.h)} / 2`] }
        : k === "a" ? { val: 2 * v.S / v.h, steps: [`a = 2S / h = 2·${fmt(v.S)} / ${fmt(v.h)}`] }
        : { val: 2 * v.S / v.a, steps: [`h = 2S / a = 2·${fmt(v.S)} / ${fmt(v.a)}`] }; },
      example: { prob: "Секунҷа бо каҷи 10 см ва баландии 6 см. Масоҳат чанд?",
        steps: ["S = 10 · 6 / 2 = 30 см²"], ans: "S = 30 см²" }
    },
    {
      name: "Теоремаи Пифагор", topic: "Геометрия", level: "middle", formula: "c² = a² + b²", viz: "rtri",
      desc: "Дар секунҷаи росткунҷа квадрати гипотенуза баробари ҷамъи квадратҳои катетҳо аст. Машҳуртарин теоремаи геометрия!",
      note: "Сеҳоки машҳур: 3² + 4² = 5² (9 + 16 = 25).",
      vars: [
        { k: "c", label: "c — гипотенуза", unit: "см", r: [5, 50] },
        { k: "a", label: "a — катети 1", unit: "см", r: [3, 30], sl: { min: 2, max: 16, step: 1 } },
        { k: "b", label: "b — катети 2", unit: "см", r: [3, 30], sl: { min: 2, max: 16, step: 1 } }
      ],
      calc(k, v){ return k === "c" ? { val: Math.sqrt(v.a * v.a + v.b * v.b), steps: [`c = √(a² + b²) = √(${fmt(v.a)}² + ${fmt(v.b)}²)`] }
        : k === "a" ? { val: Math.sqrt(v.c * v.c - v.b * v.b), steps: [`a = √(c² − b²) = √(${fmt(v.c)}² − ${fmt(v.b)}²)`] }
        : { val: Math.sqrt(v.c * v.c - v.a * v.a), steps: [`b = √(c² − a²) = √(${fmt(v.c)}² − ${fmt(v.a)}²)`] }; },
      example: { prob: "Катетҳо 3 ва 4 см. Гипотенуза чанд?",
        steps: ["c² = 9 + 16 = 25", "c = √25 = 5 см"], ans: "c = 5 см" },
      exercise(){
        const t = pickFrom([[3,4,5],[6,8,10],[5,12,13],[8,15,17],[9,12,15],[7,24,25]]);
        return { q: `Дар секунҷаи росткунҷа катетҳо a = ${t[0]} см ва b = ${t[1]} см. Гипотенуза c = ?`, ans: t[2], unit: "см", tol: 0.01 };
      }
    },
    {
      name: "Масоҳати доира", topic: "Геометрия", level: "middle", formula: "S = π · r²", viz: "circle",
      desc: "Масоҳати доира — π-карат квадрати радиус. π ≈ 3,14 — адади беохири машҳур!",
      note: "π — нисбати дарозии давра ба диаметр: ҳамеша ≈ 3,14159…",
      vars: [
        { k: "S", label: "S — масоҳат", unit: "см²", r: [10, 700] },
        { k: "r", label: "r — радиус", unit: "см", r: [1, 20], sl: { min: 1, max: 12, step: 0.5 } }
      ],
      calc(k, v){ return k === "S" ? { val: PI * v.r * v.r, steps: [`S = π·r² = 3,14 · ${fmt(v.r)}²`] }
        : { val: Math.sqrt(v.S / PI), steps: [`r = √(S/π) = √(${fmt(v.S)} / 3,14)`] }; },
      example: { prob: "Радиуси доира 5 см. Масоҳат чанд?",
        steps: ["S = 3,14 · 5²", "S = 3,14 · 25 = 78,5 см²"], ans: "S ≈ 78,5 см²" }
    },
    {
      name: "Дарозии давра", topic: "Геометрия", level: "middle", formula: "C = 2 · π · r", viz: "circle",
      desc: "Дарозии давра (периметри доира) — 2π-карати радиус ё π-карати диаметр.",
      note: "C = π·d низ дуруст аст, зеро d = 2r.",
      vars: [
        { k: "C", label: "C — дарозии давра", unit: "см", r: [6, 120] },
        { k: "r", label: "r — радиус", unit: "см", r: [1, 20], sl: { min: 1, max: 12, step: 0.5 } }
      ],
      calc(k, v){ return k === "C" ? { val: 2 * PI * v.r, steps: [`C = 2·π·r = 2 · 3,14 · ${fmt(v.r)}`] }
        : { val: v.C / (2 * PI), steps: [`r = C / (2π) = ${fmt(v.C)} / 6,28`] }; },
      example: { prob: "Радиуси чарх 10 см. Дарозии давра чанд?",
        steps: ["C = 2 · 3,14 · 10 = 62,8 см"], ans: "C ≈ 62,8 см" }
    },
    {
      name: "Ҳаҷми муккааб", topic: "Ҳаҷм", level: "middle", formula: "V = a³",
      desc: "Ҳаҷми муккааб — куби тарафаш. Воҳиди ҳаҷм: м³, см³, литр (1 л = 1 дм³).",
      vars: [
        { k: "V", label: "V — ҳаҷм", unit: "см³", r: [8, 2000] },
        { k: "a", label: "a — тараф", unit: "см", r: [2, 15] }
      ],
      calc(k, v){ return k === "V" ? { val: v.a * v.a * v.a, steps: [`V = a³ = ${fmt(v.a)}³`] }
        : { val: Math.cbrt(v.V), steps: [`a = ∛V = ∛${fmt(v.V)}`] }; },
      example: { prob: "Тарафи муккааб 4 см. Ҳаҷм чанд?",
        steps: ["V = 4³ = 64 см³"], ans: "V = 64 см³" }
    },
    {
      name: "Ҳаҷми параллелепипед", topic: "Ҳаҷм", level: "middle", formula: "V = a · b · c",
      desc: "Ҳаҷми параллелепипеди росткунҷа — ҳосили се андозаи он: дарозӣ × бара × баландӣ.",
      vars: [
        { k: "V", label: "V — ҳаҷм", unit: "см³", r: [20, 3000] },
        { k: "a", label: "a — дарозӣ", unit: "см", r: [2, 20] },
        { k: "b", label: "b — бара", unit: "см", r: [2, 15] },
        { k: "c", label: "c — баландӣ", unit: "см", r: [2, 15] }
      ],
      calc(k, v){ return k === "V" ? { val: v.a * v.b * v.c, steps: [`V = a·b·c = ${fmt(v.a)} · ${fmt(v.b)} · ${fmt(v.c)}`] }
        : k === "a" ? { val: v.V / (v.b * v.c), steps: [`a = V / (b·c) = ${fmt(v.V)} / (${fmt(v.b)} · ${fmt(v.c)})`] }
        : k === "b" ? { val: v.V / (v.a * v.c), steps: [`b = V / (a·c) = ${fmt(v.V)} / (${fmt(v.a)} · ${fmt(v.c)})`] }
        : { val: v.V / (v.a * v.b), steps: [`c = V / (a·b) = ${fmt(v.V)} / (${fmt(v.a)} · ${fmt(v.b)})`] }; },
      example: { prob: "Қуттӣ бо 5 × 3 × 2 см. Ҳаҷм чанд?",
        steps: ["V = 5 · 3 · 2 = 30 см³"], ans: "V = 30 см³" }
    },
    {
      name: "Ҳаҷми силиндр", topic: "Ҳаҷм", level: "middle", formula: "V = π · r² · h", viz: "cyl",
      desc: "Ҳаҷми силиндр — ҳосили масоҳати асос (доира) ва баландӣ. Ҳамин тавр меъёри об дар зарфҳои мудаввар ҳисоб мешавад.",
      vars: [
        { k: "V", label: "V — ҳаҷм", unit: "см³", r: [30, 3000] },
        { k: "r", label: "r — радиуси асос", unit: "см", r: [1, 10], sl: { min: 1, max: 8, step: 0.5 } },
        { k: "h", label: "h — баландӣ", unit: "см", r: [2, 20], sl: { min: 2, max: 16, step: 1 } }
      ],
      calc(k, v){ return k === "V" ? { val: PI * v.r * v.r * v.h, steps: [`V = π·r²·h = 3,14 · ${fmt(v.r)}² · ${fmt(v.h)}`] }
        : k === "r" ? { val: Math.sqrt(v.V / (PI * v.h)), steps: [`r = √(V/(π·h)) = √(${fmt(v.V)} / (3,14 · ${fmt(v.h)}))`] }
        : { val: v.V / (PI * v.r * v.r), steps: [`h = V / (π·r²) = ${fmt(v.V)} / (3,14 · ${fmt(v.r)}²)`] }; },
      example: { prob: "Силиндр бо r = 3 см ва h = 10 см. Ҳаҷм чанд?",
        steps: ["V = 3,14 · 9 · 10 = 282,6 см³"], ans: "V ≈ 282,6 см³" }
    },
    {
      name: "Ҳаҷми кура", topic: "Ҳаҷм", level: "senior", formula: "V = (4/3) · π · r³",
      desc: "Ҳаҷми кура (тӯб) — 4/3-карати π ва куби радиус. Тӯб аз ҳамаи ҷисмҳои ҳамҳаҷм камтарин масоҳат дорад.",
      vars: [
        { k: "V", label: "V — ҳаҷм", unit: "см³", r: [30, 5000] },
        { k: "r", label: "r — радиус", unit: "см", r: [1, 12] }
      ],
      calc(k, v){ return k === "V" ? { val: 4 / 3 * PI * v.r * v.r * v.r, steps: [`V = (4/3)·π·r³ = (4/3) · 3,14 · ${fmt(v.r)}³`] }
        : { val: Math.cbrt(3 * v.V / (4 * PI)), steps: [`r = ∛(3V/(4π)) = ∛(3·${fmt(v.V)} / 12,56)`] }; },
      example: { prob: "Радиуси тӯб 3 см. Ҳаҷм чанд?",
        steps: ["V = (4/3) · 3,14 · 27 ≈ 113,04 см³"], ans: "V ≈ 113,04 см³" }
    },
    {
      name: "Таносуби асосии тригонометрӣ", topic: "Тригонометрия", level: "senior", formula: "sin²α + cos²α = 1", infoOnly: true,
      legend: "α — кунҷи ҳар гуна",
      desc: "Асосии тамоми тригонометрия: барои ҳар кунҷ ҷамъи квадратҳои синус ва косинус ҳамеша 1 аст.",
      note: "Аз ин ҷо: cos α = √(1 − sin²α) ва sin α = √(1 − cos²α).",
      example: { prob: "Агар sin α = 0,6 бошад, cos α = ?",
        steps: ["cos²α = 1 − 0,36 = 0,64", "cos α = 0,8"], ans: "cos α = 0,8" },
      exercise(){
        const pairs = [[0.6, 0.8], [0.8, 0.6], [0.5, 0.87], [0.87, 0.5]];
        const p = pickFrom(pairs);
        const askSin = Math.random() < 0.5;
        return {
          q: `Агар ${askSin ? "cos" : "sin"} α = ${String(p[askSin ? 1 : 0]).replace(".", ",")} бошад, пас ${askSin ? "sin" : "cos"} α ≈ ? (α — ҳадд, 2 рақами касрӣ)`,
          ans: p[askSin ? 0 : 1], unit: "", tol: 0.02
        };
      }
    },
    {
      name: "Синус дар секунҷаи росткунҷа", topic: "Тригонометрия", level: "senior", formula: "sin α = a / c",
      desc: "Синуси кунҷи ҳадд — нисбати катети муқобил ба гипотенуза. Ҳамчунин cos α = b/c ва tg α = a/b.",
      vars: [
        { k: "a", label: "a — катети муқобил", unit: "см", r: [2, 40] },
        { k: "c", label: "c — гипотенуза", unit: "см", r: [5, 50] },
        { k: "s", label: "sin α — синуси кунҷ", unit: "", r: [0.2, 0.9], rd: 2 }
      ],
      calc(k, v){ return k === "a" ? { val: v.c * v.s, steps: [`a = c · sin α = ${fmt(v.c)} · ${fmt(v.s)}`] }
        : k === "c" ? { val: v.a / v.s, steps: [`c = a / sin α = ${fmt(v.a)} / ${fmt(v.s)}`] }
        : { val: v.a / v.c, steps: [`sin α = a / c = ${fmt(v.a)} / ${fmt(v.c)}`] }; },
      example: { prob: "Гипотенуза 10 см, α = 30° (sin 30° = 0,5). Катети муқобил чанд?",
        steps: ["a = c · sin α = 10 · 0,5 = 5 см"], ans: "a = 5 см" }
    },
    {
      name: "Миёнаи арифметикӣ", topic: "Омор", level: "middle", formula: "x̄ = (x₁ + x₂ + … + xₙ) / n", noUnknown: true,
      desc: "Миёнаи арифметикӣ — ҷамъи ҳамаи ададҳо тақсим ба шумораи онҳо. Барои ҳисоби баҳои миёна, суръати миёна ва ғайра истифода мешавад.",
      vars: [
        { k: "x1", label: "x₁ — адади 1", unit: "", def: 4 },
        { k: "x2", label: "x₂ — адади 2", unit: "", def: 6 },
        { k: "x3", label: "x₃ — адади 3", unit: "", def: 8 },
        { k: "x4", label: "x₄ — адади 4", unit: "", def: 10 }
      ],
      calcAll(v){
        const s = v.x1 + v.x2 + v.x3 + v.x4;
        const m = s / 4;
        return { str: `x̄ = ${fmt(m)}`, steps: [`x̄ = (${fmt(v.x1)} + ${fmt(v.x2)} + ${fmt(v.x3)} + ${fmt(v.x4)}) / 4 = ${fmt(s)} / 4`] };
      },
      example: { prob: "Баҳоҳои хонанда: 4, 5, 3, 4. Миёна чанд?",
        steps: ["(4 + 5 + 3 + 4) / 4 = 16 / 4 = 4"], ans: "x̄ = 4" },
      exercise(){
        const n = [rnd(3, 9), rnd(3, 9), rnd(3, 9), rnd(3, 9)];
        const s = n[0] + n[1] + n[2] + n[3];
        return { q: `Миёнаи арифметикии ададҳои ${n.join(", ")} чанд аст?`, ans: s / 4, unit: "", tol: 0.02 };
      }
    },
    {
      name: "Ҷамъи прогрессияи арифметикӣ", topic: "Омор", level: "senior", formula: "Sₙ = (a₁ + aₙ) · n / 2",
      desc: "Ҷамъи n ҳадди аввали прогрессияи арифметикӣ. Асотир мегӯянд, Гаусс хурдӣ ин формуларо барои ҷамъи 1+2+…+100 пайдо кард.",
      vars: [
        { k: "S", label: "Sₙ — ҷамъ", unit: "", r: [10, 5000] },
        { k: "a1", label: "a₁ — ҳадди аввал", unit: "", r: [1, 50] },
        { k: "an", label: "aₙ — ҳадди охирин", unit: "", r: [10, 200] },
        { k: "n", label: "n — шумораи ҳадҳо", unit: "", r: [2, 50] }
      ],
      calc(k, v){ return k === "S" ? { val: (v.a1 + v.an) * v.n / 2, steps: [`Sₙ = (a₁ + aₙ)·n / 2 = (${fmt(v.a1)} + ${fmt(v.an)}) · ${fmt(v.n)} / 2`] }
        : k === "a1" ? { val: 2 * v.S / v.n - v.an, steps: [`a₁ = 2Sₙ/n − aₙ = 2·${fmt(v.S)}/${fmt(v.n)} − ${fmt(v.an)}`] }
        : k === "an" ? { val: 2 * v.S / v.n - v.a1, steps: [`aₙ = 2Sₙ/n − a₁ = 2·${fmt(v.S)}/${fmt(v.n)} − ${fmt(v.a1)}`] }
        : { val: 2 * v.S / (v.a1 + v.an), steps: [`n = 2Sₙ/(a₁ + aₙ) = 2·${fmt(v.S)} / (${fmt(v.a1)} + ${fmt(v.an)})`] }; },
      example: { prob: "Ҷамъи 1 + 2 + … + 100 чанд?",
        steps: ["a₁ = 1, aₙ = 100, n = 100", "S = (1 + 100) · 100 / 2 = 5050"], ans: "S = 5050" }
    }
  ];

  const TOPICS = ["Ҳама", "Арифметика", "Касрҳо ва фоизҳо", "Алгебра", "Геометрия", "Ҳаҷм", "Тригонометрия", "Омор"];
  const LEVELS = { junior: "1–4 синф", middle: "5–9 синф", senior: "10–11 синф" };

  function cur(){ return LIB[state.fi]; }

  function feedback(txt, good){
    const f = $("mfFeedback");
    f.textContent = txt;
    f.className = "gs-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  // ========== Рӯйхат ==========
  function renderTopics(){
    const box = $("mfTopics"); box.innerHTML = "";
    TOPICS.forEach(t => {
      const b = document.createElement("button");
      b.className = "mf-chip" + (state.topic === t ? " active" : "");
      b.textContent = t;
      b.onclick = () => { global.OMAudio.click(); state.topic = t; renderTopics(); renderGrid(); };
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
    const g = $("mfGrid"); g.innerHTML = "";
    const items = filtered();
    if(!items.length){
      g.innerHTML = '<div class="gs-pill">Чизе ёфт нашуд — ҷустуҷӯро тағйир диҳед</div>';
      return;
    }
    items.forEach(({ F, i }) => {
      const c = document.createElement("div");
      c.className = "mf-fcard";
      c.innerHTML = `<div class="ff">${F.formula}</div><div class="fn">${F.name}</div><div class="ft">${F.topic} · ${LEVELS[F.level]}</div>`;
      c.onclick = () => { global.OMAudio.click(); openDetail(i); };
      g.appendChild(c);
    });
  }

  // ========== Корти формула ==========
  function openDetail(i){
    state.fi = i;
    const F = cur();
    $("mfListPane").hidden = true;
    $("mfDetail").hidden = false;
    $("mfName").textContent = F.name;
    $("mfBadges").innerHTML = `<span class="mf-badge">${F.topic}</span><span class="mf-badge">${LEVELS[F.level]}</span>`;
    $("mfFormula").textContent = F.formula;
    $("mfVars").innerHTML = (F.infoOnly || F.noUnknown)
      ? (F.legend || F.vars.map(x => x.label).join(" • "))
      : F.vars.map(x => `${x.label} <b>(${x.unit})</b>`).join(" &nbsp;•&nbsp; ");
    $("mfDesc").textContent = F.desc;
    $("mfNote").hidden = !F.note;
    if(F.note) $("mfNote").textContent = "💡 " + F.note;
    $("mfExample").innerHTML =
      `<div class="ex-prob"><em>${F.example.prob}</em></div>` +
      F.example.steps.map(s => `<div class="ex-step">▸ ${s}</div>`).join("") +
      `<div class="ex-ans">Ҷавоб: ${F.example.ans}</div>`;
    // Ҳисобкунак
    $("mfCalcCard").hidden = !!F.infoOnly;
    if(!F.infoOnly){
      const u = $("mfUnknown"); u.innerHTML = "";
      if(F.noUnknown){
        $("mfUnknownRow").style.display = "none";
      }else{
        $("mfUnknownRow").style.display = "";
        F.vars.forEach(x => {
          const o = document.createElement("option");
          o.value = x.k; o.textContent = shortName(x);
          u.appendChild(o);
        });
        u.value = F.vars[0].k;
      }
      renderInputs();
    }
    $("mfVizCard").hidden = !F.viz;
    if(F.viz) renderViz(F, readCurrentVals());
    newExercise();
    $("mfDetail").scrollIntoView({ behavior: "smooth", block: "start" });
    $("mfStatus").textContent = "📐 " + F.name;
  }

  function closeDetail(){
    $("mfDetail").hidden = true;
    $("mfListPane").hidden = false;
    $("mfStatus").textContent = "📐 Омода аст";
  }

  // ---- Ҳисобкунак ----
  function renderInputs(){
    const F = cur();
    const unknown = F.noUnknown ? null : $("mfUnknown").value;
    const box = $("mfInputs");
    box.innerHTML = "";
    F.vars.filter(x => x.k !== unknown).forEach(x => {
      const fld = document.createElement("div");
      fld.className = "mf-field";
      const lab = document.createElement("label");
      lab.textContent = x.label + (x.unit ? " (" + x.unit + ")" : "");
      const row = document.createElement("div");
      row.className = "mf-in-row";
      const inp = document.createElement("input");
      inp.className = "ab-input";
      inp.id = "mf_in_" + x.k;
      inp.inputMode = "decimal";
      inp.value = x.def !== undefined ? String(x.def).replace(".", ",") : "";
      inp.placeholder = "?";
      inp.style.width = "95px";
      row.appendChild(inp);
      fld.appendChild(lab); fld.appendChild(row);
      if(x.sl){
        const rg = document.createElement("input");
        rg.type = "range"; rg.min = x.sl.min; rg.max = x.sl.max; rg.step = x.sl.step;
        rg.value = inp.value || x.sl.min;
        rg.oninput = () => { inp.value = String(rg.value).replace(".", ","); liveUpdate(); };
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
    $("mfResultCard").style.display = "none";
    liveUpdate();
  }

  function readCurrentVals(){
    const F = cur();
    const vals = {};
    for(const x of F.vars){
      const el = $("mf_in_" + x.k);
      vals[x.k] = el ? (parseFloat(String(el.value).replace(",", ".")) || 0) : 0;
    }
    return vals;
  }

  function liveUpdate(){
    const F = cur();
    if(!F.viz) return;
    const vals = readCurrentVals();
    let res = NaN;
    try{ res = F.calc(F.vars[0].k, vals).val; }catch(e){}
    renderViz(F, vals, res);
  }

  function calc(){
    const F = cur();
    if(F.noUnknown){
      const vals = {};
      for(const x of F.vars){
        vals[x.k] = num("mf_in_" + x.k);
        if(isNaN(vals[x.k])){ feedback("Ҳамаи қиматҳоро ворид кунед!", false); return; }
      }
      const r = F.calcAll(vals);
      $("mfResult").innerHTML =
        r.steps.map(s => "<div>" + s + "</div>").join("") +
        `<div class="hi">${r.str}</div>`;
      $("mfResultCard").style.display = "";
      state.count++;
      $("mfCount").textContent = "Ҳисобҳо: " + state.count;
      global.OMAudio.pop(3);
      feedback("Ҳисоб шуд!", true);
      addQuizButton();
      return;
    }
    const unknown = $("mfUnknown").value;
    const vals = {};
    for(const x of F.vars){
      if(x.k === unknown) continue;
      vals[x.k] = num("mf_in_" + x.k);
      if(isNaN(vals[x.k])){ feedback("Ҳамаи қиматҳоро ворид кунед!", false); return; }
    }
    const r = F.calc(unknown, vals);
    if(!isFinite(r.val)){ feedback("Ҳисоб имконпазир аст (тақсим ба 0 ё решаи манфӣ)!", false); return; }
    const unit = F.vars.find(x => x.k === unknown).unit;
    $("mfResult").innerHTML =
      r.steps.map(s => "<div>" + s + "</div>").join("") +
      `<div class="hi">${shortName(F.vars.find(x => x.k === unknown))} ≈ ${fmt(r.val)} ${unit}</div>`;
    $("mfResultCard").style.display = "";
    state.count++;
    $("mfCount").textContent = "Ҳисобҳо: " + state.count;
    global.OMAudio.pop(3);
    feedback("Ҳисоб шуд! Формулаи дигарро озмоед.", true);
    addQuizButton();
  }

  // ---- Машқ ----
  let curEx = null;
  function genExercise(F){
    if(F.exercise) return F.exercise();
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
          .map(x => `${fullName(x)} ${shortName(x)} = ${fmt(vals[x.k], Math.abs(vals[x.k]) < 1 ? 3 : 2)}${x.unit ? " " + x.unit : ""}`)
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
    const box = $("mfExCard");
    curEx = genExercise(F);
    if(!curEx){ box.hidden = true; return; }
    box.hidden = false;
    $("mfExQ").textContent = curEx.q;
    $("mfExUnit").textContent = curEx.unit || "";
    $("mfExAns").value = "";
    const m = $("mfExMsg"); m.textContent = ""; m.className = "mf-ex-msg";
  }

  function checkExercise(){
    const v = parseFloat(String($("mfExAns").value).replace(",", "."));
    const m = $("mfExMsg");
    if(isNaN(v)){ m.textContent = "Аввал ҷавобро нависед!"; m.className = "mf-ex-msg bad"; return; }
    const ok = Math.abs(v - curEx.ans) <= curEx.tol;
    if(ok){
      m.textContent = `✅ Дуруст! ${fmt(curEx.ans)} ${curEx.unit || ""}`;
      m.className = "mf-ex-msg ok";
      global.OMAudio.pop(3);
      state.exOk = (state.exOk || 0) + 1;
      setTimeout(newExercise, 1600);
    }else{
      m.textContent = "❌ Нодуруст. Формуларо нигоҳ кунед ва бори дигар кӯшиш кунед.";
      m.className = "mf-ex-msg bad";
    }
  }

  // ========== Нақшаҳо ==========
  function renderViz(F, vals, res){
    const box = $("mfViz");
    const C = { stroke: "#64748b", fill: "rgba(99,102,241,.22)", edge: "#6366f1", txt: "#334155", accent: "#059669" };
    if(F.viz === "rect" || F.viz === "square"){
      const a = Math.max(0.5, vals.a || 5), b = F.viz === "square" ? a : Math.max(0.5, vals.b || 4);
      const s = Math.min(300 / a, 140 / b);
      const w = a * s, h = b * s;
      const x = (420 - w) / 2, y = (180 - h) / 2 + 10;
      box.innerHTML = `
      <svg viewBox="0 0 420 200" width="420" height="200">
        <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.5"/>
        <text x="${x + w / 2}" y="${y - 8}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.txt}">a = ${fmt(a)} см</text>
        <text x="${x + w + 10}" y="${y + h / 2}" font-size="14" font-weight="700" fill="${C.txt}">b = ${fmt(b)} см</text>
        <text x="${x + w / 2}" y="${y + h / 2 + 6}" text-anchor="middle" font-size="15" font-weight="700" fill="${C.accent}">${isFinite(res) ? "S = " + fmt(res) + " см²" : ""}</text>
      </svg>`;
    }else if(F.viz === "tri"){
      const a = Math.max(1, vals.a || 10), h = Math.max(1, vals.h || 6);
      const s = Math.min(340 / a, 130 / h);
      const w = a * s, hh = h * s;
      const x0 = (420 - w) / 2, y0 = 165;
      box.innerHTML = `
      <svg viewBox="0 0 420 200" width="420" height="200">
        <polygon points="${x0},${y0} ${x0 + w},${y0} ${x0 + w / 2},${y0 - hh}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.5"/>
        <line x1="${x0 + w / 2}" y1="${y0}" x2="${x0 + w / 2}" y2="${y0 - hh}" stroke="${C.accent}" stroke-width="2" stroke-dasharray="5,4"/>
        <text x="${x0 + w / 2 + 8}" y="${y0 - hh / 2}" font-size="14" font-weight="700" fill="${C.accent}">h = ${fmt(h)}</text>
        <text x="${x0 + w / 2}" y="${y0 + 20}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.txt}">a = ${fmt(a)} см</text>
        <text x="210" y="18" text-anchor="middle" font-size="14" font-weight="700" fill="${C.accent}">${isFinite(res) ? "S = " + fmt(res) + " см²" : ""}</text>
      </svg>`;
    }else if(F.viz === "rtri"){
      const a = Math.max(1, vals.a || 3), b = Math.max(1, vals.b || 4);
      const s = Math.min(330 / a, 140 / b);
      const w = a * s, hh = b * s;
      const x0 = 40, y0 = 170;
      const c = Math.sqrt(a * a + b * b);
      box.innerHTML = `
      <svg viewBox="0 0 420 200" width="420" height="200">
        <polygon points="${x0},${y0} ${x0 + w},${y0} ${x0},${y0 - hh}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.5"/>
        <rect x="${x0}" y="${y0 - 12}" width="12" height="12" fill="none" stroke="${C.txt}" stroke-width="1.5"/>
        <text x="${x0 + w / 2}" y="${y0 + 20}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.txt}">a = ${fmt(a)}</text>
        <text x="${x0 - 16}" y="${y0 - hh / 2}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.txt}">b = ${fmt(b)}</text>
        <text x="${x0 + w / 2 + 14}" y="${y0 - hh / 2 - 6}" font-size="14" font-weight="700" fill="${C.accent}">c = ${fmt(c)}</text>
      </svg>`;
    }else if(F.viz === "circle"){
      const r = Math.max(0.5, vals.r || 5);
      const pr = Math.min(85, r * 16);
      const cx = 150, cy = 110;
      box.innerHTML = `
      <svg viewBox="0 0 420 220" width="420" height="220">
        <circle cx="${cx}" cy="${cy}" r="${pr}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2.5"/>
        <line x1="${cx}" y1="${cy}" x2="${cx + pr}" y2="${cy}" stroke="${C.accent}" stroke-width="2"/>
        <circle cx="${cx}" cy="${cy}" r="3" fill="${C.txt}"/>
        <text x="${cx + pr / 2}" y="${cy - 8}" text-anchor="middle" font-size="14" font-weight="700" fill="${C.accent}">r = ${fmt(r)} см</text>
        <text x="330" y="70" text-anchor="middle" font-size="15" font-weight="700" fill="${C.accent}">${isFinite(res) ? "S = " + fmt(res) + " см²" : ""}</text>
        <text x="330" y="95" text-anchor="middle" font-size="13" fill="${C.txt}">C = ${fmt(2 * PI * r)} см</text>
        <text x="330" y="120" text-anchor="middle" font-size="13" fill="${C.txt}">d = ${fmt(2 * r)} см</text>
      </svg>`;
    }else if(F.viz === "cyl"){
      const r = Math.max(0.5, vals.r || 3), h = Math.max(1, vals.h || 6);
      const rx = Math.min(80, r * 20), ry = rx * 0.32, hh = Math.min(120, h * 10);
      const cx = 210, topY = 50, botY = topY + hh;
      box.innerHTML = `
      <svg viewBox="0 0 420 220" width="420" height="220">
        <rect x="${cx - rx}" y="${topY}" width="${rx * 2}" height="${hh}" fill="${C.fill}"/>
        <ellipse cx="${cx}" cy="${botY}" rx="${rx}" ry="${ry}" fill="${C.fill}" stroke="${C.edge}" stroke-width="2"/>
        <path d="M ${cx - rx} ${topY} L ${cx - rx} ${botY} M ${cx + rx} ${topY} L ${cx + rx} ${botY}" stroke="${C.edge}" stroke-width="2" fill="none"/>
        <ellipse cx="${cx}" cy="${topY}" rx="${rx}" ry="${ry}" fill="rgba(99,102,241,.35)" stroke="${C.edge}" stroke-width="2"/>
        <line x1="${cx}" y1="${topY}" x2="${cx + rx}" y2="${topY}" stroke="${C.accent}" stroke-width="2"/>
        <text x="${cx + rx / 2}" y="${topY - 10}" text-anchor="middle" font-size="13" font-weight="700" fill="${C.accent}">r = ${fmt(r)}</text>
        <text x="${cx + rx + 30}" y="${topY + hh / 2}" font-size="13" font-weight="700" fill="${C.txt}">h = ${fmt(h)}</text>
        <text x="210" y="215" text-anchor="middle" font-size="14" font-weight="700" fill="${C.accent}">${isFinite(res) ? "V = " + fmt(res) + " см³" : ""}</text>
      </svg>`;
    }else if(F.viz === "percent"){
      const P = Math.max(0, Math.min(100, vals.P || 0));
      const A = vals.A || 100;
      const F2 = isFinite(res) ? res : A * P / 100;
      box.innerHTML = `
      <svg viewBox="0 0 420 110" width="420" height="110">
        <rect x="20" y="30" width="380" height="34" rx="8" fill="rgba(148,163,184,.2)" stroke="${C.stroke}"/>
        <rect x="20" y="30" width="${380 * P / 100}" height="34" rx="8" fill="#6366f1"/>
        <text x="210" y="53" text-anchor="middle" font-size="15" font-weight="700" fill="#fff">${fmt(P)}%</text>
        <text x="210" y="90" text-anchor="middle" font-size="14" font-weight="700" fill="${C.accent}">${fmt(P)}% аз ${fmt(A)} = ${fmt(F2)}</text>
      </svg>`;
    }
  }

  // ========== Ҳисобкунаки содда ==========
  function initCalc(){
    let expr = "";
    const screen = $("clScreen");
    const KEYS = [
      ["C", "fn"], ["⌫", "fn"], ["%", "op"], ["÷", "op"],
      ["7", ""], ["8", ""], ["9", ""], ["×", "op"],
      ["4", ""], ["5", ""], ["6", ""], ["−", "op"],
      ["1", ""], ["2", ""], ["3", ""], ["+", "op"],
      ["±", "fn"], ["0", ""], [".", ""], ["=", "eq"]
    ];
    const show = v => { screen.textContent = v === "" ? "0" : v; };
    function evalExpr(){
      const e = expr.replace(/×/g, "*").replace(/−/g, "-").replace(/÷/g, "/")
        .replace(/(\d+(?:\.\d+)?)%/g, "($1/100)");
      if(!/^[0-9+\-*/.() ]+$/.test(e)) return null;
      try{
        const r = Function('"use strict"; return (' + e + ")")();
        if(typeof r !== "number" || !isFinite(r)) return null;
        return Math.round(r * 1e10) / 1e10;
      }catch(err){ return null; }
    }
    KEYS.forEach(k => {
      const b = document.createElement("button");
      b.textContent = k[0];
      if(k[1]) b.className = k[1];
      b.addEventListener("click", () => {
        global.OMAudio.click();
        const t = k[0];
        if(t === "C") expr = "";
        else if(t === "⌫") expr = expr.slice(0, -1);
        else if(t === "±") expr = expr.startsWith("-") ? expr.slice(1) : "-" + expr;
        else if(t === "="){
          const r = evalExpr();
          if(r === null){ screen.textContent = "Хато"; return; }
          expr = String(r);
        }
        else expr += t;
        show(expr);
      });
      $("clGrid").appendChild(b);
    });
  }

  // ========== Санҷиш ==========
  function buildQuiz(diff){
    const a = rnd(3, 9), b2 = rnd(3, 9);
    const P = pickFrom([10, 20, 25, 50]), A = pickFrom([40, 60, 80, 120, 200]);
    const r1 = rnd(1, 7), r2 = r1 + rnd(1, 4);
    const qs = [
      {
        q: "Масоҳати доира бо кадом формула ҳисоб мешавад?",
        opts: optsWith("S = π · r²", ["S = 2 · π · r", "S = π · r", "S = r²"]),
        correct: "S = π · r²"
      },
      {
        q: `Дар секунҷаи росткунҷа катетҳо 3 ва 4 см. Гипотенуза чанд?`,
        opts: optsWith("5 см", ["7 см", "6 см", "25 см"]),
        correct: "5 см",
        expl: "c = √(9 + 16) = √25 = 5 см"
      },
      {
        q: `${P}% аз ${A} чанд мешавад?`,
        opts: optsWith(fmt(A * P / 100), [fmt(A * P), fmt(A / P), fmt(A + P)]),
        correct: fmt(A * P / 100),
        expl: `F = ${A} · ${P} / 100 = ${fmt(A * P / 100)}`
      },
      {
        q: "a² − b² чӣ баробар аст?",
        opts: optsWith("(a − b)(a + b)", ["(a − b)²", "(a + b)²", "2a − 2b"]),
        correct: "(a − b)(a + b)"
      }
    ];
    if(diff !== "easy"){
      qs.push({
        q: `Ҳал кунед: ${a}x = ${a * b2}. x = ?`,
        opts: optsWith(String(b2), [String(a), String(a * b2), String(b2 - a)]),
        correct: String(b2),
        expl: `x = ${a * b2} / ${a} = ${b2}`
      });
      qs.push({
        q: `Ҳаҷми муккааб бо тарафи ${a} см чанд?`,
        opts: optsWith(fmt(a * a * a) + " см³", [fmt(3 * a) + " см³", fmt(a * a) + " см³", fmt(4 * a) + " см³"]),
        correct: fmt(a * a * a) + " см³",
        expl: `V = a³ = ${a}³ = ${a * a * a} см³`
      });
    }
    if(diff === "hard"){
      qs.push({
        q: "sin²α + cos²α чӣ баробар аст?",
        opts: optsWith("1", ["0", "α", "2"]),
        correct: "1"
      });
      qs.push({
        q: `Муодилаи x² − ${r1 + r2}x + ${r1 * r2} = 0. Решаи калонтарин?`,
        opts: optsWith(String(r2), [String(r1), String(r1 + r2), String(r1 * r2)]),
        correct: String(r2),
        expl: `x₁ = ${r1}, x₂ = ${r2} (санҷиш: ${r1}+${r2}=${r1 + r2}, ${r1}·${r2}=${r1 * r2})`
      });
    }
    return qs;
  }
  function optsWith(correct, wrong){
    const arr = [correct, ...wrong].sort(() => Math.random() - 0.5);
    return arr;
  }

  function startQuiz(){
    $("mfQuizCard").style.display = "";
    $("mfQuizCard").scrollIntoView({ behavior: "smooth", block: "center" });
    const qs = buildQuiz(state.diff);
    let i = 0, correct = 0, wrong = 0;
    function show(){
      if(i >= qs.length){ done(); return; }
      const q = qs[i];
      $("mfQuizProg").textContent = `Савол: ${i + 1} / ${qs.length}`;
      $("mfQuizQ").textContent = q.q;
      const box = $("mfQuizOpts"); box.innerHTML = "";
      q.opts.forEach(o => {
        const b = document.createElement("button");
        b.className = "gs-opt";
        b.textContent = o;
        b.onclick = () => {
          const ok = o === q.correct;
          b.classList.add(ok ? "ok" : "no");
          box.querySelectorAll(".gs-opt").forEach(x => x.disabled = true);
          if(ok){ correct++; global.OMAudio.pop(3); }
          else { wrong++; box.querySelectorAll(".gs-opt").forEach(x => { if(x.textContent === q.correct) x.classList.add("ok"); }); }
          feedback((ok ? "✅ Дуруст! " : "❌ Нодуруст. ") + (q.expl || ""), ok);
          i++;
          setTimeout(show, ok ? 1100 : 2400);
        };
        box.appendChild(b);
      });
    }
    function done(){
      const score = correct * 25 + Math.min(30, state.count * 5) + Math.min(20, (state.exOk || 0) * 4) + 10;
      shell.finish({
        topic: "Формулаҳои математика",
        total: qs.length, correct, wrong, score,
        won: correct >= Math.ceil(qs.length / 2),
        tip: wrong > 0 ? "Ҳар формуларо бо ҳисобкунак ва нақшаи он озмоед — фаҳмидан осонтар мешавад!" : "Офарин! Шумо формулаҳоро хуб мефаҳмед."
      });
    }
    show();
  }

  function addQuizButton(){
    if($("mfQuizBtn")) return;
    const b = document.createElement("button");
    b.className = "gs-primary-btn";
    b.id = "mfQuizBtn";
    b.textContent = "❓ Саволҳои назоратӣ";
    b.style.margin = "10px 8px 0 0";
    b.onclick = () => { global.OMAudio.click(); startQuiz(); };
    $("mfExCard").after(b);
  }

  function reset(diff){
    state = { diff, fi: null, count: 0, exOk: 0, topic: "Ҳама", grade: "", search: "" };
    $("mfSearch").value = "";
    $("mfGrade").value = "";
    $("mfQuizCard").style.display = "none";
    $("mfCount").textContent = "Ҳисобҳо: 0";
    const qb = $("mfQuizBtn"); if(qb) qb.remove();
    closeDetail();
    showPane("formulas");
    renderTopics();
    renderGrid();
    feedback("Мавзӯъ ё формуларо интихоб кунед!");
  }

  function showPane(name){
    document.querySelectorAll(".mf-tab").forEach(b => b.classList.toggle("active", b.dataset.pane === name));
    $("mfListPane").hidden = name !== "formulas";
    $("mfDetail").hidden = true;
    $("mfCalcPane").hidden = name !== "calc";
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("mfSearch").addEventListener("input", e => { state.search = e.target.value; renderGrid(); });
    $("mfGrade").addEventListener("change", e => { state.grade = e.target.value; renderGrid(); });
    $("mfBack").onclick = () => { global.OMAudio.click(); closeDetail(); };
    $("mfUnknown").onchange = renderInputs;
    $("mfCalcBtn").onclick = () => { global.OMAudio.click(); calc(); };
    $("mfExNew").onclick = () => { global.OMAudio.click(); newExercise(); };
    $("mfExCheck").onclick = () => { global.OMAudio.click(); checkExercise(); };
    $("mfExAns").addEventListener("keydown", e => { if(e.key === "Enter") checkExercise(); });
    document.querySelectorAll(".mf-tab").forEach(b => {
      b.onclick = () => { global.OMAudio.click(); showPane(b.dataset.pane); };
    });
    initCalc();

    shell = global.OMGameShell.init({
      gameId: "formulaho",
      title: "Формулаҳои математика",
      emoji: "📐",
      minGrade: 3, maxGrade: 11,
      onStart: o => reset(o.diff)
    });
    shell.restart();
  });
})(window);
