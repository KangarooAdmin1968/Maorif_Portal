(function(global){
  "use strict";

  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Моддаҳо, ҳолатҳои онҳо ва мушоҳидаҳои табиат",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Об ва хосиятҳои он",
        "Ҳаво ва газҳо",
        "Моддаҳо ва омехтаҳо",
        "Ҳолатҳои модда: сахт, моеъ, газ",
        "Тағйири ранг ва ҳолати моддаҳо",
        "Мушоҳидаҳои оддии табиат"
      ]
    },
    {
      id: "5-7",
      title: "Синфҳои 5–7",
      subtitle: "Модда ва омехта, атом, молекула ва ҷадвали даврӣ",
      grades: [5, 6, 7],
      theme: "theme-middle",
      badge: "📘 Синфҳои миёна",
      topics: [
        "Моддаи тоза ва омехта",
        "Атом ва молекула",
        "Элементҳои химиявӣ",
        "Ҷадвали даврии Менделеев",
        "Сохтори оддии атом",
        "Таҷрибаҳои содда ва бехатар",
        "Ҷудокунии омехтаҳо"
      ]
    },
    {
      id: "8-9",
      title: "Синфҳои 8–9",
      subtitle: "Формулаҳо, валентнокӣ, муодилаҳо ва маҳлулҳо",
      grades: [8, 9],
      theme: "theme-middle",
      badge: "📗 Синфҳои миёнаи болоӣ",
      topics: [
        "Формулаҳои химиявӣ",
        "Валентнокӣ",
        "Муодилаҳои реаксияҳо",
        "Кислотаҳо ва ишқорҳо",
        "Маҳлулҳо ва консентратсия",
        "Ҳисобкуниҳои химиявӣ",
        "Суръати реаксия"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Назарияи мукаммали атом, органикӣ ва электрохимия",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Назарияи муосири атом",
        "Оксидшавӣ ва барқароршавӣ",
        "Суръати реаксия ва катализатор",
        "Мувозинати химиявӣ",
        "Химияи органикӣ",
        "Электрохимия",
        "Ҳисобкуниҳои мураккаб"
      ]
    }
  ];

  const MODULES = [
    {
      id: "mendeleyev",
      num: 1,
      folder: "01-mendeleyev",
      title: "Ҷадвали даврии Менделеев",
      desc: "Ҳамаи 118 элемент: ҷустуҷӯ, филтр аз рӯи гурӯҳ, кортҳои иттилоотӣ ва бозии «Элементро ёб».",
      minGrade: 5, maxGrade: 11,
      accent: "#0ea5e9",
      emoji: "🧪",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#0c4a6e"/><rect x="14" y="14" width="11" height="11" rx="2" fill="#38bdf8"/><rect x="27" y="14" width="11" height="11" rx="2" fill="#a3e635"/><rect x="40" y="14" width="11" height="11" rx="2" fill="#fbbf24"/><rect x="14" y="27" width="11" height="11" rx="2" fill="#f472b6"/><rect x="27" y="27" width="11" height="11" rx="2" fill="#38bdf8"/><rect x="40" y="27" width="11" height="11" rx="2" fill="#a78bfa"/><rect x="14" y="40" width="11" height="11" rx="2" fill="#fbbf24"/><rect x="27" y="40" width="11" height="11" rx="2" fill="#f472b6"/><rect x="40" y="40" width="11" height="11" rx="2" fill="#38bdf8"/></svg>`
    },
    {
      id: "atom-lab",
      num: 2,
      folder: "02-atom-lab",
      title: "Лабораторияи атом",
      desc: "Протон, нейтрон ва электронҳоро ҷойгир кунед: атом, ион ва изотоп созед.",
      minGrade: 5, maxGrade: 11,
      accent: "#8b5cf6",
      emoji: "⚛️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#4c1d95"/><circle cx="32" cy="32" r="6" fill="#fbbf24"/><ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#c4b5fd" stroke-width="2.5"/><ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#a78bfa" stroke-width="2.5" transform="rotate(60 32 32)"/><ellipse cx="32" cy="32" rx="20" ry="8" fill="none" stroke="#8b5cf6" stroke-width="2.5" transform="rotate(-60 32 32)"/><circle cx="32" cy="24" r="2.5" fill="#f8fafc"/><circle cx="19" cy="39" r="2.5" fill="#f8fafc"/><circle cx="45" cy="39" r="2.5" fill="#f8fafc"/></svg>`
    },
    {
      id: "molekula",
      num: 3,
      folder: "03-molekula",
      title: "Конструктори молекулаҳо",
      desc: "Атомҳоро кашед, пайванд созед ва молекулаҳои воқеӣ ҷамъ кунед — 2D ва 3D.",
      minGrade: 5, maxGrade: 11,
      accent: "#10b981",
      emoji: "🔗",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#064e3b"/><circle cx="32" cy="32" r="8" fill="#34d399"/><circle cx="18" cy="22" r="5.5" fill="#6ee7b7"/><circle cx="46" cy="22" r="5.5" fill="#6ee7b7"/><circle cx="18" cy="44" r="5.5" fill="#f87171"/><circle cx="46" cy="44" r="5.5" fill="#6ee7b7"/><path d="M25 27 L28 30 M39 27 L36 30 M24 41 L28 36 M40 41 L36 36" stroke="#a7f3d0" stroke-width="2.5"/></svg>`
    },
    {
      id: "muodilaho",
      num: 4,
      folder: "04-muodilaho",
      title: "Муодилаҳои химиявӣ",
      desc: "Коэффитсиентҳоро интихоб кунед ва муодиларо баробар созед — шумораи атомҳо дар экран.",
      minGrade: 8, maxGrade: 11,
      accent: "#f59e0b",
      emoji: "⚖️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#713f12"/><text x="18" y="30" text-anchor="middle" fill="#fde68a" font-size="13" font-weight="bold">2H₂</text><text x="44" y="30" text-anchor="middle" fill="#fcd34d" font-size="13" font-weight="bold">O₂</text><path d="M14 38 H50 M46 34 l6 4 -6 4" stroke="#fbbf24" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/><text x="32" y="52" text-anchor="middle" fill="#a7f3d0" font-size="12" font-weight="bold">2H₂O</text></svg>`
    },
    {
      id: "virtual-lab",
      num: 5,
      folder: "05-virtual-lab",
      title: "Лабораторияи виртуалӣ",
      desc: "Мизи лабораторӣ, асбобҳо ва таҷрибаҳои воқеӣ: ҳалшавӣ, таҳшин, газ ва бештар.",
      minGrade: 4, maxGrade: 11,
      accent: "#06b6d4",
      emoji: "🥼",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#164e63"/><path d="M27 12 v16 L18 46 a3 3 0 0 0 3 5 h22 a3 3 0 0 0 3 -5 L37 28 V12" fill="none" stroke="#a5f3fc" stroke-width="3"/><path d="M22 38 h20 l4 9 a2.5 2.5 0 0 1 -2.5 3.5 h-23 a2.5 2.5 0 0 1 -2.5 -3.5 z" fill="#22d3ee"/><circle cx="28" cy="44" r="1.8" fill="#155e75"/><circle cx="36" cy="47" r="1.5" fill="#155e75"/></svg>`
    },
    {
      id: "ph-lab",
      num: 6,
      folder: "06-ph-lab",
      title: "Кислота, ишқор ва pH",
      desc: "Маҳлулро интихоб кунед, индикатор илова намоед — ранг ва pH-ро мушоҳида кунед.",
      minGrade: 8, maxGrade: 11,
      accent: "#ec4899",
      emoji: "🎨",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#831843"/><rect x="26" y="12" width="12" height="6" rx="2" fill="#f9a8d4"/><path d="M28 18 v22 a4 4 0 0 0 8 0 V18" fill="none" stroke="#fbcfe8" stroke-width="3"/><path d="M28 30 h8 v10 a4 4 0 0 1 -8 0 z" fill="#ec4899"/><rect x="12" y="44" width="40" height="8" rx="3" fill="#9d174d"/><rect x="14" y="46" width="5" height="4" fill="#ef4444"/><rect x="21" y="46" width="5" height="4" fill="#f97316"/><rect x="28" y="46" width="5" height="4" fill="#84cc16"/><rect x="35" y="46" width="5" height="4" fill="#22d3ee"/><rect x="42" y="46" width="5" height="4" fill="#3b82f6"/></svg>`
    },
    {
      id: "sureat-reaksiya",
      num: 7,
      folder: "07-sureat-reaksiya",
      title: "Суръати реаксия",
      desc: "Зарраҳои ҳаракаткунанда: ҳарорат, консентратсия ва катализатор чӣ таъсир доранд?",
      minGrade: 8, maxGrade: 11,
      accent: "#ef4444",
      emoji: "⚡",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7f1d1d"/><circle cx="22" cy="24" r="5" fill="#fca5a5"/><circle cx="42" cy="20" r="5" fill="#fca5a5"/><circle cx="30" cy="40" r="5" fill="#fca5a5"/><circle cx="46" cy="42" r="5" fill="#fca5a5"/><circle cx="18" cy="42" r="5" fill="#fca5a5"/><path d="M27 26 l4 3 M38 24 l-5 4 M35 41 h6 M23 40 l4 -2" stroke="#fecaca" stroke-width="2"/><path d="M30 12 l6 6 h-4 l6 8 -10 -6 h4 z" fill="#fde047"/></svg>`
    },
    {
      id: "mahlulho",
      num: 8,
      folder: "08-mahlulho",
      title: "Маҳлулҳо ва консентратсия",
      desc: "Об ва модда илова кунед — консентратсия, ҳиссаи масса ва график дар экран.",
      minGrade: 7, maxGrade: 11,
      accent: "#0d9488",
      emoji: "🧂",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#134e4a"/><rect x="20" y="14" width="24" height="36" rx="3" fill="none" stroke="#99f6e4" stroke-width="3"/><path d="M20 34 h24 v13 a3 3 0 0 1 -3 3 H23 a3 3 0 0 1 -3 -3 z" fill="#2dd4bf" opacity=".85"/><path d="M20 24 h24" stroke="#99f6e4" stroke-width="2" stroke-dasharray="3 3"/><circle cx="28" cy="40" r="1.8" fill="#0f766e"/><circle cx="36" cy="44" r="1.8" fill="#0f766e"/><circle cx="32" cy="37" r="1.5" fill="#0f766e"/></svg>`
    },
    {
      id: "titr",
      num: 9,
      folder: "09-titr",
      title: "Титркунии виртуалӣ",
      desc: "Бюретка ва колба: маҳлулро тадриҷан илова кунед ва нуқтаи тағйири рангро ёбед.",
      minGrade: 10, maxGrade: 11,
      accent: "#7c3aed",
      emoji: "💧",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#4c1d95"/><rect x="29" y="10" width="6" height="22" rx="2" fill="none" stroke="#c4b5fd" stroke-width="2.5"/><path d="M32 32 v6" stroke="#c4b5fd" stroke-width="2.5"/><circle cx="32" cy="40" r="2.2" fill="#e9d5ff"/><path d="M24 44 l-4 8 h24 l-4 -8 z" fill="none" stroke="#c4b5fd" stroke-width="2.5"/><path d="M22 50 h20 l1 2 h-22 z" fill="#a78bfa"/><path d="M29 14 h6 M29 20 h6 M29 26 h6" stroke="#8b5cf6" stroke-width="1.5"/></svg>`
    },
    {
      id: "elektroximiya",
      num: 10,
      folder: "10-elektroximiya",
      title: "Электрохимия ва электролиз",
      desc: "Электродҳо, ҳаракати ионҳо ва гальваникӣ — ҷараён дар амал мебинед.",
      minGrade: 9, maxGrade: 11,
      accent: "#eab308",
      emoji: "🔋",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#713f12"/><rect x="14" y="24" width="36" height="26" rx="3" fill="none" stroke="#fde68a" stroke-width="2.5"/><rect x="20" y="16" width="5" height="30" fill="#94a3b8"/><rect x="39" y="16" width="5" height="30" fill="#fbbf24"/><path d="M22 16 h-4 M44 16 h4 M25 14 h14 M32 14 v-4" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/><circle cx="30" cy="34" r="1.8" fill="#22d3ee"/><circle cx="36" cy="40" r="1.8" fill="#f472b6"/><circle cx="27" cy="42" r="1.8" fill="#22d3ee"/></svg>`
    },
    {
      id: "gazlar",
      num: 11,
      folder: "11-gazlar",
      title: "Газҳо ва қонунҳои газ",
      desc: "Зарраҳои газ: ҳарорат, фишор ва ҳаҷмро тағйир диҳед — график дар экран.",
      minGrade: 8, maxGrade: 11,
      accent: "#64748b",
      emoji: "💨",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e293b"/><rect x="14" y="14" width="36" height="36" rx="4" fill="none" stroke="#cbd5e1" stroke-width="2.5"/><circle cx="22" cy="24" r="3" fill="#38bdf8"/><circle cx="36" cy="20" r="3" fill="#f472b6"/><circle cx="44" cy="32" r="3" fill="#38bdf8"/><circle cx="27" cy="37" r="3" fill="#fbbf24"/><circle cx="40" cy="43" r="3" fill="#38bdf8"/><path d="M22 24 l6 -4 M36 20 l5 6 M27 37 l7 5" stroke="#94a3b8" stroke-width="1.5"/></svg>`
    },
    {
      id: "muvozinat",
      num: 12,
      folder: "12-muvozinat",
      title: "Мувозинат ва оксидшавӣ",
      desc: "Реаксияи баръаксшаванда, принсипи Ле Шателе ва интиқоли электронҳо.",
      minGrade: 10, maxGrade: 11,
      accent: "#14b8a6",
      emoji: "⇄",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#134e4a"/><path d="M16 26 h26 M38 20 l6 6 -6 6" stroke="#5eead4" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M48 40 H22 M26 34 l-6 6 6 6" stroke="#fbbf24" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><circle cx="32" cy="33" r="4" fill="#99f6e4"/></svg>`
    },
    {
      id: "organiki",
      num: 13,
      folder: "13-organiki",
      title: "Химияи органикӣ",
      desc: "Карбогидридҳо, спиртҳо, кислотаҳо ва полимерҳо — моделҳо ва хосиятҳо.",
      minGrade: 9, maxGrade: 11,
      accent: "#65a30d",
      emoji: "🧬",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#365314"/><path d="M18 20 L32 12 L46 20 V36 L32 44 L18 36 Z" fill="none" stroke="#bef264" stroke-width="3"/><path d="M18 20 L32 28 L46 20 M32 28 V44" stroke="#bef264" stroke-width="2" stroke-dasharray="4 3"/><circle cx="32" cy="12" r="3.5" fill="#d9f99d"/><circle cx="18" cy="20" r="3.5" fill="#d9f99d"/><circle cx="46" cy="20" r="3.5" fill="#d9f99d"/><circle cx="32" cy="44" r="3.5" fill="#d9f99d"/><circle cx="18" cy="36" r="3.5" fill="#d9f99d"/><circle cx="46" cy="36" r="3.5" fill="#d9f99d"/></svg>`
    },
    {
      id: "formulaho",
      num: 14,
      folder: "14-formulaho",
      title: "Формулаҳо ва ҳисобкунак",
      desc: "Массаи молярӣ, миқдори модда, консентратсия — ҳалл бо қадамҳо.",
      minGrade: 7, maxGrade: 11,
      accent: "#6366f1",
      emoji: "📐",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#312e81"/><text x="32" y="28" text-anchor="middle" fill="#c7d2fe" font-size="14" font-weight="bold">n = m / M</text><text x="32" y="46" text-anchor="middle" fill="#a5b4fc" font-size="13" font-weight="bold">w = m₁ / m</text></svg>`
    },
    {
      id: "boziho",
      num: 15,
      folder: "15-boziho",
      title: "Санҷишҳои химия",
      desc: "Элементро ёб, муодила баробар кун, асбобро шинос — санҷиши дониш.",
      minGrade: 5, maxGrade: 11,
      accent: "#a855f7",
      emoji: "🎮",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#581c87"/><circle cx="32" cy="24" r="11" fill="#c084fc"/><text x="32" y="29" text-anchor="middle" fill="#581c87" font-size="14" font-weight="bold">?</text><rect x="16" y="42" width="14" height="10" rx="3" fill="#a78bfa"/><rect x="34" y="42" width="14" height="10" rx="3" fill="#f0abfc"/></svg>`
    },
    {
      id: "javon-ximik",
      num: 16,
      folder: "16-javon-ximik",
      title: "Ҷавон химик",
      desc: "Масъала → фарзия → таҷриба → хулоса: роҳи ҳақиқии муҳаққиқ.",
      minGrade: 7, maxGrade: 11,
      accent: "#0891b2",
      emoji: "🧑‍🔬",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#155e75"/><circle cx="32" cy="22" r="9" fill="#a5f3fc"/><path d="M32 15 v3 M25 18 l2 2 M39 18 l-2 2" stroke="#155e75" stroke-width="2"/><rect x="24" y="36" width="16" height="16" rx="4" fill="none" stroke="#a5f3fc" stroke-width="2.5"/><path d="M28 44 h8" stroke="#22d3ee" stroke-width="2.5" stroke-linecap="round"/></svg>`
    }
  ];

  function groupForGrade(g){
    const n = Number(g) || 7;
    if(n <= 4) return "1-4";
    if(n <= 7) return "5-7";
    if(n <= 9) return "8-9";
    return "10-11";
  }

  function themeForGrade(g){
    const gid = groupForGrade(g);
    const grp = GRADE_GROUPS.find(x => x.id === gid);
    return grp ? grp.theme : "theme-junior";
  }

  global.OXCatalog = { GRADE_GROUPS, GAMES: MODULES, MODULES, groupForGrade, themeForGrade };
})(window);
