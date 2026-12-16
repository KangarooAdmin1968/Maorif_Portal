(function(global){
  "use strict";

  // Феҳристи формулаҳои асосӣ — бо воҳидҳои SI ва шарҳи кӯтоҳ.
  // Дараҷа: "junior" (мушоҳида), "middle" (5–9), "senior" (10–11)
  const FORMULAS = [
    { topic: "Механика", level: "middle", formula: "v = s / t", name: "Суръати ҳаракат", vars: "v — суръат (м/с), s — масофа (м), t — вақт (с)" },
    { topic: "Механика", level: "middle", formula: "a = (v − v₀) / t", name: "Шитоб", vars: "a — шитоб (м/с²), v ва v₀ — суръати ниҳоӣ ва аввалин" },
    { topic: "Механика", level: "middle", formula: "s = v · t", name: "Масофаи ҳаракати якнавохт", vars: "s — масофа (м), v — суръат (м/с), t — вақт (с)" },
    { topic: "Механика", level: "middle", formula: "h = g·t² / 2", name: "Баландии афтиши озод", vars: "h — баландӣ (м), g ≈ 9,8 м/с², t — вақти афтидан (с)" },
    { topic: "Механика", level: "middle", formula: "F = m · a", name: "Қонуни дуюми Нютон", vars: "F — қувва (Н), m — масса (кг), a — шитоб (м/с²)" },
    { topic: "Механика", level: "middle", formula: "P = m · g", name: "Вазни ҷисм", vars: "P — вазн (Н), m — масса (кг), g ≈ 9,8 м/с²" },
    { topic: "Механика", level: "senior", formula: "p = m · v", name: "Импульс", vars: "p — импульс (кг·м/с), m — масса (кг), v — суръат (м/с)" },
    { topic: "Энергия", level: "middle", formula: "A = F · s", name: "Кори механикӣ", vars: "A — кор (Ҷ), F — қувва (Н), s — масофа (м)" },
    { topic: "Энергия", level: "middle", formula: "Eк = m·v² / 2", name: "Энергияи кинетикӣ", vars: "Eк — энергия (Ҷ), m — масса (кг), v — суръат (м/с)" },
    { topic: "Энергия", level: "middle", formula: "Eп = m·g·h", name: "Энергияи потенсиалӣ", vars: "Eп — энергия (Ҷ), m — масса (кг), h — баландӣ (м)" },
    { topic: "Энергия", level: "middle", formula: "N = A / t", name: "Қудрат", vars: "N — қудрат (Вт), A — кор (Ҷ), t — вақт (с)" },
    { topic: "Фишор", level: "middle", formula: "p = F / S", name: "Фишор", vars: "p — фишор (Па), F — қувва (Н), S — масоҳат (м²)" },
    { topic: "Фишор", level: "middle", formula: "p = ρ · g · h", name: "Фишори моеъ", vars: "p — фишор (Па), ρ — зичӣ (кг/м³), h — амиқӣ (м)" },
    { topic: "Фишор", level: "middle", formula: "Fₐ = ρ · g · V", name: "Қувваи Архимед", vars: "Fₐ — қувваи бардошта (Н), ρ — зичии моеъ, V — ҳаҷм (м³)" },
    { topic: "Гармӣ", level: "middle", formula: "Q = c · m · Δt", name: "Миқдори гармӣ", vars: "Q — гармӣ (Ҷ), c — гармғунҷоиши махсус, m — масса (кг), Δt — тағйири ҳарорат (°C)" },
    { topic: "Гармӣ", level: "middle", formula: "Q = q · m", name: "Гармии сӯхтани сӯзишворӣ", vars: "Q — гармӣ (Ҷ), q — гармии махсуси сӯхтан (Ҷ/кг)" },
    { topic: "Барқ", level: "middle", formula: "I = q / t", name: "Ҷараёни барқ", vars: "I — ҷараён (А), q — барқ (Кл), t — вақт (с)" },
    { topic: "Барқ", level: "middle", formula: "I = U / R", name: "Қонуни Ом", vars: "I — ҷараён (А), U — шиддат (В), R — муқовимат (Ом)" },
    { topic: "Барқ", level: "middle", formula: "R = ρ · l / S", name: "Муқовимати сим", vars: "R — муқовимат (Ом), ρ — муқовимати махсус, l — дарозӣ (м), S — масоҳати буриш (м²)" },
    { topic: "Барқ", level: "middle", formula: "P = U · I", name: "Қудрати ҷараён", vars: "P — қудрат (Вт), U — шиддат (В), I — ҷараён (А)" },
    { topic: "Барқ", level: "senior", formula: "R₁ + R₂ + …", name: "Пайвасти пайдарпай", vars: "Муқовимати умумӣ = ҷамъи муқовиматҳо (Ом)" },
    { topic: "Барқ", level: "senior", formula: "1/R = 1/R₁ + 1/R₂", name: "Пайвасти параллелӣ", vars: "Муқовимати умумӣ аз ҳар як шоха хурдтар аст" },
    { topic: "Оптика", level: "middle", formula: "∠α = ∠β", name: "Қонуни инъикос", vars: "Кунҷи афтидан = кунҷи инъикос (дараҷа)" },
    { topic: "Оптика", level: "senior", formula: "n₁·sin α = n₂·sin γ", name: "Қонуни шикаст", vars: "n — нишондиҳандаи шикаст, α ва γ — кунҷҳо" },
    { topic: "Мавҷ", level: "middle", formula: "v = λ · ν", name: "Суръати мавҷ", vars: "v — суръат (м/с), λ — дарозии мавҷ (м), ν — басомад (Гц)" },
    { topic: "Мавҷ", level: "middle", formula: "T = 1 / ν", name: "Даврати мавҷ", vars: "T — даврат (с), ν — басомад (Гц)" }
  ];

  global.OFFormulas = { FORMULAS };
})(window);
