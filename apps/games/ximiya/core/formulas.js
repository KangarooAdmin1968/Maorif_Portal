(function(global){
  "use strict";

  // Феҳристи формулаҳои асосии химия — бо воҳидҳои SI ва шарҳи кӯтоҳ.
  // Дараҷа: "junior" (мушоҳида), "middle" (5–9), "senior" (10–11)
  const FORMULAS = [
    { topic: "Миқдори модда", level: "middle", formula: "n = m / M", name: "Миқдори модда", vars: "n — миқдор (мол), m — масса (г), M — массаи молярӣ (г/мол)" },
    { topic: "Миқдори модда", level: "middle", formula: "N = n · Nₐ", name: "Шумораи зарраҳо", vars: "N — шумораи молекулаҳо, n — мол, Nₐ = 6,02·10²³ мол⁻¹ (адади Авогадро)" },
    { topic: "Миқдори модда", level: "senior", formula: "V = n · Vₘ", name: "Ҳаҷми газ (ш. муътал)", vars: "V — ҳаҷм (л), n — мол, Vₘ = 22,4 л/мол" },
    { topic: "Маҳлулҳо", level: "middle", formula: "w = m(ҳалшуда) / m(маҳлул)", name: "Ҳиссаи масса", vars: "w — ҳиссаи масса (фоиз ё каср), m — массаҳо (г)" },
    { topic: "Маҳлулҳо", level: "senior", formula: "C = n / V", name: "Консентратсияи молярӣ", vars: "C — консентратсия (мол/л), n — мол, V — ҳаҷм (л)" },
    { topic: "Маҳлулҳо", level: "senior", formula: "C₁V₁ = C₂V₂", name: "Раъқ кардани маҳлул", vars: "C ва V — консентратсия ва ҳаҷм пеш ва пас аз раъқ" },
    { topic: "Зичӣ", level: "middle", formula: "ρ = m / V", name: "Зичӣ", vars: "ρ — зичӣ (г/см³ ё кг/м³), m — масса, V — ҳаҷм" },
    { topic: "Реаксияҳо", level: "middle", formula: "m(реагентҳо) = m(маҳсулот)", name: "Қонуни нигоҳдории масса", vars: "Ҷамъи массаи моддаҳои дохилшуда = ҷамъи массаи маҳсулот" },
    { topic: "Реаксияҳо", level: "senior", formula: "η = m(воқеӣ) / m(назариявӣ)", name: "Баромади реаксия", vars: "η — баромад (фоиз), m — массаи ҳосилшуда" },
    { topic: "Газҳо", level: "senior", formula: "p·V = n·R·T", name: "Муодилаи Менделеев–Клапейрон", vars: "p — фишор (Па), V — ҳаҷм (м³), T — ҳарорат (K), R = 8,31" },
    { topic: "Газҳо", level: "senior", formula: "p₁V₁ / T₁ = p₂V₂ / T₂", name: "Муодилаи ҳолати газ", vars: "Фишор, ҳаҷм ва ҳарорати ҳолатҳои 1 ва 2" },
    { topic: "Газҳо", level: "senior", formula: "p·V = const (T=const)", name: "Қонуни Бойл–Мариотт", vars: "Дар ҳарорати доимӣ: фишор × ҳаҷм = доимӣ" },
    { topic: "Газҳо", level: "senior", formula: "V / T = const (p=const)", name: "Қонуни Гей-Люссак", vars: "Дар фишори доимӣ: ҳаҷм ба ҳарорат мутаносиб аст" },
    { topic: "Электрохимия", level: "senior", formula: "m = k · I · t", name: "Қонуни Фарадей", vars: "m — массаи ҷудошуда (г), k — эквиваленти электрохимиявӣ, I — ҷараён (А), t — вақт (с)" },
    { topic: "Суръати реаксия", level: "senior", formula: "v = ΔC / Δt", name: "Суръати реаксия", vars: "v — суръат (мол/(л·с)), ΔC — тағйири консентратсия, Δt — вақт" }
  ];

  global.OXFormulas = { FORMULAS };
})(window);
