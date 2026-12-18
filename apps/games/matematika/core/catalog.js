(function(global){
  "use strict";

  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Пояи математика ва машқҳои рангин",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Шинохтани рақамҳо ва ададҳо",
        "Муқоисаи ададҳо",
        "Ҷамъ",
        "Тарҳ",
        "Зарб",
        "Тақсим",
        "Ҷадвали зарб",
        "Касрҳои одӣ",
        "Соат ва вақт",
        "Ҳисоб кардани пул",
        "Шаклҳои геометрӣ",
        "Масъалаҳои мантиқӣ"
      ]
    },
    {
      id: "5-9",
      title: "Синфҳои 5–9",
      subtitle: "Арифметика, алгебра ва геометрия",
      grades: [5, 6, 7, 8, 9],
      theme: "theme-middle",
      badge: "📘 Синфҳои миёна",
      topics: [
        "Ададҳои мусбат ва манфӣ",
        "Амалҳо бо ададҳои ишорадор",
        "Касрҳои одӣ ва даҳӣ",
        "Фоизҳо",
        "Таносуб ва нисбат",
        "Дараҷа",
        "Решаи квадратӣ",
        "Ифодаҳои алгебравӣ",
        "Муодилаҳо",
        "Нобаробариҳо",
        "Периметр ва масоҳат",
        "Ҳаҷми ҷисмҳо",
        "Кунҷҳо ва фигураҳои геометрӣ",
        "Системаи координатӣ",
        "Масъалаҳои мантиқӣ"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Функсияҳо, тригонометрия ва эҳтимолият",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Муодилаҳои квадратӣ",
        "Функсияҳо",
        "Графикҳои функсияҳо",
        "Тригонометрия",
        "Синус, косинус ва тангенс",
        "Логарифмҳо",
        "Муодилаҳои нишондиҳандагӣ",
        "Прогрессияҳои арифметикӣ",
        "Прогрессияҳои геометрӣ",
        "Ҳосила ва татбиқи он",
        "Стереометрия",
        "Эҳтимолият",
        "Статистика",
        "Масъалаҳои мураккаби мантиқӣ"
      ]
    }
  ];

  const GAMES = [
    {
      id: "zuma-zarb",
      num: 1,
      folder: "01-zuma-zarb",
      title: "Зума-Зарб",
      desc: "Омӯзиши ҷадвали зарб (2–12) дар роҳи спирал бо тирпарронӣ.",
      groups: ["1-4", "5-9"],
      minGrade: 2, maxGrade: 9,
      accent: "#f59e0b",
      emoji: "🐸",
      icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#0f5132" stroke="#ffd35c" stroke-width="3"/><circle cx="32" cy="32" r="16" fill="none" stroke="#ffd35c" stroke-width="3" stroke-dasharray="6 4"/><circle cx="20" cy="20" r="7" fill="#ff4e6a"/><circle cx="44" cy="20" r="7" fill="#2c92ff"/><circle cx="44" cy="44" r="7" fill="#25c26e"/><circle cx="32" cy="32" r="8" fill="#ffd35c"/></svg>`
    },
    {
      id: "jam-tarh",
      num: 2,
      folder: "02-jam-tarh",
      title: "Ҷамъ ва тарҳ",
      desc: "Машқҳои шавқовари ҷамъ ва тарҳ бо сатҳҳои зина ба зина.",
      groups: ["1-4", "5-9"],
      minGrade: 1, maxGrade: 6,
      accent: "#10b981",
      emoji: "➕",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="22" height="22" rx="6" fill="#10b981"/><path d="M19 13v12M13 19h12" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><rect x="34" y="34" width="22" height="22" rx="6" fill="#f97316"/><path d="M40 45h10" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/><rect x="34" y="8" width="22" height="22" rx="6" fill="#3b82f6"/><text x="45" y="23" text-anchor="middle" fill="#fff" font-size="14" font-weight="bold">=</text><rect x="8" y="34" width="22" height="22" rx="6" fill="#a855f7"/><text x="19" y="49" text-anchor="middle" fill="#fff" font-size="14" font-weight="bold">?</text></svg>`
    },
    {
      id: "taqsim",
      num: 3,
      folder: "03-taqsim",
      title: "Мусобиқаи тақсим",
      desc: "Тақсими бе бақия, бо бақия ва ададҳои калонтар бо шарҳи пурра.",
      groups: ["1-4", "5-9"],
      minGrade: 2, maxGrade: 7,
      accent: "#06b6d4",
      emoji: "➗",
      icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#0891b2"/><circle cx="32" cy="18" r="4.5" fill="#fff"/><rect x="16" y="29.5" width="32" height="5" rx="2.5" fill="#fff"/><circle cx="32" cy="46" r="4.5" fill="#fff"/></svg>`
    },
    {
      id: "ishorador",
      num: 4,
      folder: "04-ishorador",
      title: "Ададҳои ишорадор",
      desc: "Амалҳо бо ададҳои мусбат ва манфӣ дар хати ададии интерактивӣ.",
      groups: ["5-9"],
      minGrade: 5, maxGrade: 9,
      accent: "#6366f1",
      emoji: "➖",
      icon: `<svg viewBox="0 0 64 64"><rect x="6" y="10" width="52" height="44" rx="10" fill="#312e81"/><line x1="12" y1="36" x2="52" y2="36" stroke="#a5b4fc" stroke-width="3"/><circle cx="20" cy="36" r="4" fill="#f43f5e"/><circle cx="32" cy="36" r="4" fill="#fff"/><circle cx="44" cy="36" r="4" fill="#34d399"/><text x="20" y="24" text-anchor="middle" fill="#fda4af" font-size="12" font-weight="bold">-5</text><text x="44" y="24" text-anchor="middle" fill="#6ee7b7" font-size="12" font-weight="bold">+5</text></svg>`
    },
    {
      id: "kasrho",
      num: 5,
      folder: "05-kasrho",
      title: "Олами касрҳо",
      desc: "Касрҳои одӣ ва даҳӣ, муқоиса ва амалҳо бо шаклҳои рангин.",
      groups: ["1-4", "5-9"],
      minGrade: 3, maxGrade: 8,
      accent: "#ec4899",
      emoji: "🥧",
      icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#fce7f3" stroke="#db2777" stroke-width="3"/><path d="M32 32 L32 8 A24 24 0 0 1 56 32 Z" fill="#ec4899"/><path d="M32 32 L56 32 A24 24 0 0 1 32 56 Z" fill="#f472b6"/><line x1="32" y1="8" x2="32" y2="56" stroke="#9d174d" stroke-width="2"/><line x1="8" y1="32" x2="56" y2="32" stroke="#9d174d" stroke-width="2"/></svg>`
    },
    {
      id: "muodila",
      num: 6,
      folder: "06-muodila",
      title: "Озмоишгоҳи муодилаҳо",
      desc: "Ёфтани X дар муодилаҳои хаттӣ, квадратӣ ва системаҳо қадам ба қадам.",
      groups: ["5-9", "10-11"],
      minGrade: 5, maxGrade: 11,
      accent: "#8b5cf6",
      emoji: "⚖️",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="10" width="48" height="44" rx="10" fill="#4c1d95"/><text x="32" y="30" text-anchor="middle" fill="#fde68a" font-size="14" font-weight="bold">2x + 5 = 17</text><text x="32" y="46" text-anchor="middle" fill="#a7f3d0" font-size="13" font-weight="bold">x = 6</text></svg>`
    },
    {
      id: "geometriya",
      num: 7,
      folder: "07-geometriya",
      title: "Устоди геометрия",
      desc: "Периметр, масоҳат, ҳаҷм, кунҷҳо ва теоремаи Пифагор бо расмҳо.",
      groups: ["1-4", "5-9", "10-11"],
      minGrade: 1, maxGrade: 11,
      accent: "#14b8a6",
      emoji: "📐",
      icon: `<svg viewBox="0 0 64 64"><polygon points="12,50 52,50 22,14" fill="#0d9488" stroke="#99f6e4" stroke-width="3"/><rect x="12" y="40" width="10" height="10" fill="none" stroke="#fde047" stroke-width="2.5"/><circle cx="46" cy="20" r="10" fill="#f59e0b" opacity="0.9"/></svg>`
    },
    {
      id: "grafikho",
      num: 8,
      folder: "08-grafikho",
      title: "Олами графикҳо",
      desc: "Координатаҳо, функсияҳои хаттӣ ва квадратӣ дар меҳвари X ва Y.",
      groups: ["5-9", "10-11"],
      minGrade: 6, maxGrade: 11,
      accent: "#3b82f6",
      emoji: "📈",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e3a8a"/><line x1="14" y1="32" x2="50" y2="32" stroke="#93c5fd" stroke-width="2"/><line x1="32" y1="14" x2="32" y2="50" stroke="#93c5fd" stroke-width="2"/><path d="M14 44 Q32 10 50 44" fill="none" stroke="#fde047" stroke-width="3.5" stroke-linecap="round"/><circle cx="32" cy="27" r="3.5" fill="#f43f5e"/></svg>`
    },
    {
      id: "trigonometriya",
      num: 9,
      folder: "09-trigonometriya",
      title: "Тригонометрия",
      desc: "Доираи тригонометрӣ, синус, косинус, тангенс, дараҷа ва радиан.",
      groups: ["5-9", "10-11"],
      minGrade: 9, maxGrade: 11,
      accent: "#0ea5e9",
      emoji: "🧭",
      icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="24" fill="#0c4a6e" stroke="#7dd3fc" stroke-width="2.5"/><line x1="8" y1="32" x2="56" y2="32" stroke="#38bdf8" stroke-width="1.5"/><line x1="32" y1="8" x2="32" y2="56" stroke="#38bdf8" stroke-width="1.5"/><line x1="32" y1="32" x2="49" y2="17" stroke="#fde047" stroke-width="3"/><line x1="49" y1="17" x2="49" y2="32" stroke="#fb7185" stroke-width="2.5" stroke-dasharray="3 2"/><circle cx="49" cy="17" r="3.5" fill="#fde047"/></svg>`
    },
    {
      id: "hisob-zehni",
      num: 10,
      folder: "10-hisob-zehni",
      title: "Ҳисобкунии зеҳнӣ",
      desc: "Инкишофи суръати фикрронӣ барои 4 амали асосӣ ва омехта.",
      groups: ["1-4", "5-9", "10-11"],
      minGrade: 1, maxGrade: 11,
      accent: "#eab308",
      emoji: "⚡",
      icon: `<svg viewBox="0 0 64 64"><circle cx="32" cy="32" r="26" fill="#713f12"/><polygon points="36,10 18,35 31,35 27,54 46,29 33,29" fill="#fde047"/></svg>`
    },
    {
      id: "muayyankunanda",
      num: 11,
      folder: "11-muayyankunanda",
      title: "Муайянкунандаи ададҳо",
      desc: "Пайдарпайии ададҳо, адади гумшуда, прогрессияҳо ва муаммоҳои мантиқӣ.",
      groups: ["1-4", "5-9", "10-11"],
      minGrade: 1, maxGrade: 11,
      accent: "#a855f7",
      emoji: "🧩",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="20" width="14" height="24" rx="4" fill="#7e22ce"/><rect x="25" y="20" width="14" height="24" rx="4" fill="#9333ea"/><rect x="42" y="20" width="14" height="24" rx="4" fill="#c084fc" stroke="#fde047" stroke-width="2"/><text x="15" y="36" text-anchor="middle" fill="#fff" font-size="12" font-weight="bold">2</text><text x="32" y="36" text-anchor="middle" fill="#fff" font-size="12" font-weight="bold">4</text><text x="49" y="36" text-anchor="middle" fill="#3b0764" font-size="13" font-weight="bold">?</text></svg>`
    },
    {
      id: "ehtimoliyat",
      num: 12,
      folder: "12-ehtimoliyat",
      title: "Озмоишгоҳи эҳтимолият",
      desc: "Таҷрибаи зар, тангапартоӣ, миёнаи арифметикӣ, диаграмма ва эҳтимолият.",
      groups: ["5-9", "10-11"],
      minGrade: 5, maxGrade: 11,
      accent: "#f43f5e",
      emoji: "🎲",
      icon: `<svg viewBox="0 0 64 64"><rect x="10" y="10" width="44" height="44" rx="10" fill="#be123c" stroke="#fda4af" stroke-width="2.5"/><circle cx="22" cy="22" r="4" fill="#fff"/><circle cx="42" cy="22" r="4" fill="#fff"/><circle cx="32" cy="32" r="4" fill="#fff"/><circle cx="22" cy="42" r="4" fill="#fff"/><circle cx="42" cy="42" r="4" fill="#fff"/></svg>`
    },
    {
      id: "formulaho",
      num: 13,
      folder: "13-formulaho",
      title: "Формулаҳои математика",
      desc: "Китобхонаи интерактивии формулаҳо: нақша, мисол, ҳисобкунак ва машқ барои ҳар формула.",
      groups: ["1-4", "5-9", "10-11"],
      minGrade: 3, maxGrade: 11,
      accent: "#0ea5e9",
      emoji: "📐",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#0c4a6e"/><path d="M14 44 Q32 20 50 44" fill="none" stroke="#7dd3fc" stroke-width="3" stroke-linecap="round"/><circle cx="46" cy="20" r="9" fill="none" stroke="#fde047" stroke-width="3"/><line x1="46" y1="20" x2="53" y2="16" stroke="#fde047" stroke-width="2.5"/><text x="18" y="25" fill="#fff" font-size="13" font-weight="bold">πr²</text></svg>`
    }
  ];

  function groupForGrade(g){
    const n = Number(g) || 4;
    if(n <= 4) return "1-4";
    if(n <= 9) return "5-9";
    return "10-11";
  }

  function themeForGrade(g){
    const gid = groupForGrade(g);
    const grp = GRADE_GROUPS.find(x => x.id === gid);
    return grp ? grp.theme : "theme-junior";
  }

  global.OMCatalog = { GRADE_GROUPS, GAMES, groupForGrade, themeForGrade };
})(window);
