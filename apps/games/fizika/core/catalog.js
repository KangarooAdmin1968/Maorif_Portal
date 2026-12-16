(function(global){
  "use strict";

  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Мушоҳидаи ҳодисаҳои табиат ва озмоишҳои оддӣ",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Ҳодисаҳои табиат",
        "Садо ва мавҷ",
        "Магнит ва хосиятҳои он",
        "Рӯшноӣ ва соя",
        "Ҷисмҳои шинокунанда ва ғарқшаванда",
        "Афтидани ҷисмҳо",
        "Об, буғ ва ях",
        "Асбобҳои оддии ченкунӣ"
      ]
    },
    {
      id: "5-9",
      title: "Синфҳои 5–9",
      subtitle: "Механика, гармӣ, барқ ва оптика",
      grades: [5, 6, 7, 8, 9],
      theme: "theme-middle",
      badge: "📘 Синфҳои миёна",
      topics: [
        "Ҳаракат ва суръат",
        "Қувва ва қонунҳои Нютон",
        "Афтиши озод",
        "Энергия ва кори механикӣ",
        "Фишор ва моеъҳо",
        "Қувваи Архимед",
        "Гармӣ ва ҳарорат",
        "Ҷараёни барқ ва занҷири барқӣ",
        "Қонуни Ом",
        "Магнетизм",
        "Рӯшноӣ ва оптика",
        "Мавҷҳо ва садо",
        "Асбобҳои ченкунӣ"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Физикаи муосир ва таҷрибаҳои пешрафта",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Динамика ва қонунҳои Нютон",
        "Импульс ва қонуни бақои импульс",
        "Қонуни бақои энергия",
        "Майдони магнитӣ",
        "Индуксияи электромагнитӣ",
        "Ҷараёни тағйирёбанда",
        "Оптикаи геометрӣ ва физикӣ",
        "Мавҷҳо ва интерференсия",
        "Физикаи атомӣ ва ҳаста"
      ]
    }
  ];

  const MODULES = [
    {
      id: "harakat-jism",
      num: 1,
      folder: "01-harakat-jism",
      title: "Ҳаракати ҷисмҳо",
      desc: "Мошини виртуалӣ: суръат, вақт, масофа ва графики ҳаракат.",
      minGrade: 4, maxGrade: 9,
      accent: "#3b82f6",
      emoji: "🚗",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e3a8a"/><rect x="14" y="30" width="36" height="12" rx="6" fill="#3b82f6"/><circle cx="22" cy="46" r="6" fill="#0f172a" stroke="#93c5fd" stroke-width="2"/><circle cx="42" cy="46" r="6" fill="#0f172a" stroke="#93c5fd" stroke-width="2"/><path d="M18 30 L26 20 H38 L46 30" fill="#60a5fa"/><path d="M10 22 H26 M14 16 H30" stroke="#fde047" stroke-width="3" stroke-linecap="round"/></svg>`
    },
    {
      id: "quvva-dinamika",
      num: 2,
      folder: "02-quvva-dinamika",
      title: "Қувва ва ҳаракат",
      desc: "Қонунҳои Нютон, масса, соиш ва векторҳои қувва.",
      minGrade: 5, maxGrade: 9,
      accent: "#ef4444",
      emoji: "🏋️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7f1d1d"/><rect x="14" y="38" width="22" height="14" rx="4" fill="#f87171"/><path d="M14 45 H4 M40 45 H60 M32 45 H18" stroke="#fecaca" stroke-width="3"/><path d="M40 45 l6 -4 v8 z" fill="#fde047"/><circle cx="25" cy="32" r="7" fill="#fca5a5"/></svg>`
    },
    {
      id: "aftishi-ozod",
      num: 3,
      folder: "03-aftishi-ozod",
      title: "Озмоишгоҳи афтиши озод",
      desc: "Тӯбро аз баландӣ партоед — вақт, суръат ва энергияро чен кунед.",
      minGrade: 5, maxGrade: 9,
      accent: "#8b5cf6",
      emoji: "⬇️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#4c1d95"/><circle cx="32" cy="18" r="7" fill="#c4b5fd"/><path d="M32 30 V50" stroke="#a78bfa" stroke-width="3" stroke-dasharray="5 4"/><path d="M32 50 l-5 -7 M32 50 l5 -7" stroke="#a78bfa" stroke-width="3" stroke-linecap="round"/><rect x="12" y="52" width="40" height="4" rx="2" fill="#6d28d9"/></svg>`
    },
    {
      id: "energiya-kor",
      num: 4,
      folder: "04-energiya-kor",
      title: "Энергия ва кор",
      desc: "Энергияи кинетикӣ ва потенсиалӣ, кори механикӣ ва қонуни бақо.",
      minGrade: 5, maxGrade: 9,
      accent: "#f59e0b",
      emoji: "🎢",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#713f12"/><path d="M12 44 Q24 44 28 28 T44 16" fill="none" stroke="#fbbf24" stroke-width="4" stroke-linecap="round"/><circle cx="44" cy="16" r="5" fill="#fde047"/><rect x="12" y="48" width="40" height="4" rx="2" fill="#92400e"/></svg>`
    },
    {
      id: "fishor-moe",
      num: 5,
      folder: "05-fishor-moe",
      title: "Озмоишгоҳи фишор ва моеъҳо",
      desc: "Қонуни Паскал, қувваи Архимед, шиноварӣ ва ғарқшавӣ.",
      minGrade: 5, maxGrade: 9,
      accent: "#06b6d4",
      emoji: "🌊",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#164e63"/><rect x="18" y="16" width="28" height="36" rx="4" fill="none" stroke="#a5f3fc" stroke-width="3"/><rect x="20" y="30" width="24" height="20" fill="#22d3ee" opacity=".8"/><circle cx="32" cy="38" r="6" fill="#0e7490"/><path d="M24 22 Q32 18 40 22" fill="none" stroke="#a5f3fc" stroke-width="2.5"/></svg>`
    },
    {
      id: "garmi",
      num: 6,
      folder: "06-garmi",
      title: "Озмоишгоҳи гармӣ",
      desc: "Ҳарорат, интиқоли гармӣ ва тағйирёбии ҳолати модда.",
      minGrade: 5, maxGrade: 9,
      accent: "#f97316",
      emoji: "🌡️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7c2d12"/><rect x="27" y="12" width="10" height="28" rx="5" fill="none" stroke="#fdba74" stroke-width="3"/><circle cx="32" cy="46" r="9" fill="#fb923c"/><rect x="30" y="26" width="4" height="20" fill="#fb923c"/><path d="M46 16 v8 M50 20 v4 M42 20 v4" stroke="#fdba74" stroke-width="2.5" stroke-linecap="round"/></svg>`
    },
    {
      id: "zanjir-barq",
      num: 7,
      folder: "07-zanjir-barq",
      title: "Занҷири барқӣ",
      desc: "Занҷирро ҷамъ кунед: батарея, калид, лампа, амперметр — қонуни Ом дар амал.",
      minGrade: 5, maxGrade: 11,
      accent: "#eab308",
      emoji: "💡",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#713f12"/><circle cx="32" cy="26" r="11" fill="#fde047"/><path d="M32 14 v4 M20 20 l3 3 M44 20 l-3 3" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/><rect x="28" y="38" width="8" height="6" fill="#a16207"/><rect x="18" y="44" width="28" height="4" fill="#b45309"/><rect x="30" y="46" width="4" height="8" fill="#713f12" stroke="#fde047" stroke-width="1.5"/><path d="M14 50 H30 M34 50 H50" stroke="#fbbf24" stroke-width="2.5"/></svg>`
    },
    {
      id: "magnetizm",
      num: 8,
      folder: "08-magnetizm",
      title: "Магнетизм ва электромагнит",
      desc: "Майдони магнитӣ, қутбҳо ва электромагнити сохташуда.",
      minGrade: 5, maxGrade: 10,
      accent: "#dc2626",
      emoji: "🧲",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e293b"/><path d="M22 14 v18 a10 10 0 0 0 20 0 V14" fill="none" stroke="#f8fafc" stroke-width="6"/><rect x="20" y="12" width="9" height="12" fill="#ef4444"/><rect x="35" y="12" width="9" height="12" fill="#3b82f6"/><path d="M14 48 Q32 40 50 48" fill="none" stroke="#94a3b8" stroke-width="2" stroke-dasharray="4 3"/></svg>`
    },
    {
      id: "optika",
      num: 9,
      folder: "09-optika",
      title: "Оптика ва рӯшноӣ",
      desc: "Инъикос ва шикасти нур, оинаҳо, линзаҳо ва фокус.",
      minGrade: 5, maxGrade: 11,
      accent: "#0ea5e9",
      emoji: "🔦",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#082f49"/><line x1="10" y1="22" x2="34" y2="34" stroke="#fde047" stroke-width="3"/><line x1="34" y1="34" x2="12" y2="48" stroke="#fbbf24" stroke-width="3"/><ellipse cx="44" cy="34" rx="5" ry="18" fill="none" stroke="#7dd3fc" stroke-width="3"/><line x1="50" y1="30" x2="58" y2="30" stroke="#38bdf8" stroke-width="2"/><line x1="50" y1="38" x2="58" y2="38" stroke="#38bdf8" stroke-width="2"/></svg>`
    },
    {
      id: "mavj-sado",
      num: 10,
      folder: "10-mavj-sado",
      title: "Мавҷ ва садо",
      desc: "Басомад, амплитуда ва дарозии мавҷ дар экрани зинда.",
      minGrade: 5, maxGrade: 11,
      accent: "#14b8a6",
      emoji: "🔊",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#134e4a"/><path d="M10 32 Q18 16 26 32 T42 32 T58 32" fill="none" stroke="#5eead4" stroke-width="3.5" stroke-linecap="round"/><circle cx="14" cy="32" r="3" fill="#fde047"/><line x1="10" y1="48" x2="54" y2="48" stroke="#2dd4bf" stroke-width="1.5" stroke-dasharray="4 3"/></svg>`
    },
    {
      id: "asbobho",
      num: 11,
      folder: "11-asbobho",
      title: "Асбобҳои ченкунӣ",
      desc: "Линейка, термометр, амперметр — шкалаҳоро хондан биомӯзед.",
      minGrade: 3, maxGrade: 11,
      accent: "#64748b",
      emoji: "📏",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e293b"/><rect x="10" y="24" width="44" height="12" rx="3" fill="#e2e8f0"/><path d="M16 24 v5 M22 24 v5 M28 24 v5 M34 24 v5 M40 24 v5 M46 24 v5" stroke="#334155" stroke-width="2"/><circle cx="32" cy="47" r="7" fill="none" stroke="#94a3b8" stroke-width="3"/><path d="M32 47 L36 43" stroke="#f8fafc" stroke-width="2.5" stroke-linecap="round"/></svg>`
    },
    {
      id: "formulaho",
      num: 12,
      folder: "12-formulaho",
      title: "Формулаҳои физика",
      desc: "Феҳристи формулаҳо бо шарҳ ва ҳисобкунаки интерактивӣ.",
      minGrade: 5, maxGrade: 11,
      accent: "#6366f1",
      emoji: "📐",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#312e81"/><text x="32" y="28" text-anchor="middle" fill="#c7d2fe" font-size="15" font-weight="bold">F = m·a</text><text x="32" y="46" text-anchor="middle" fill="#a5b4fc" font-size="13" font-weight="bold">I = U / R</text></svg>`
    },
    {
      id: "fizika-zehni",
      num: 13,
      folder: "13-fizika-zehni",
      title: "Физикаи зеҳнӣ",
      desc: "Масъалаҳои мантиқӣ: қонунро ёб, хаторо пайдо кун.",
      minGrade: 5, maxGrade: 11,
      accent: "#a855f7",
      emoji: "🧠",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#581c87"/><circle cx="32" cy="26" r="12" fill="#c084fc"/><path d="M27 24 q5 -8 10 0 q-3 8 -10 0" fill="none" stroke="#581c87" stroke-width="2.5"/><rect x="27" y="38" width="10" height="10" rx="3" fill="#e9d5ff"/><text x="32" y="46" text-anchor="middle" fill="#581c87" font-size="10" font-weight="bold">?</text></svg>`
    },
    {
      id: "fizikaro-kashf-kun",
      num: 14,
      folder: "14-fizikaro-kashf-kun",
      title: "Физикаро кашф кун",
      desc: "Саволҳои интерактивӣ: асбобро шинос, натиҷаро пешгӯӣ кун.",
      minGrade: 1, maxGrade: 11,
      accent: "#10b981",
      emoji: "🔬",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#064e3b"/><circle cx="28" cy="28" r="13" fill="none" stroke="#6ee7b7" stroke-width="4"/><line x1="37" y1="37" x2="50" y2="50" stroke="#6ee7b7" stroke-width="5" stroke-linecap="round"/><circle cx="28" cy="28" r="5" fill="#34d399"/></svg>`
    },
    {
      id: "muhaqqiq-javon",
      num: 15,
      folder: "15-muhaqqiq-javon",
      title: "Муҳаққиқи ҷавон",
      desc: "Лабораторияи мустақил: таҷриба, ҷадвал, график ва хулоса.",
      minGrade: 7, maxGrade: 11,
      accent: "#0891b2",
      emoji: "🧑‍🔬",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#155e75"/><path d="M26 12 v14 L16 46 a4 4 0 0 0 4 6 h24 a4 4 0 0 0 4 -6 L38 26 V12" fill="none" stroke="#a5f3fc" stroke-width="3"/><path d="M21 40 h22 l4 8 a3 3 0 0 1 -3 4 H20 a3 3 0 0 1 -3 -4 z" fill="#22d3ee"/><circle cx="30" cy="46" r="2" fill="#164e63"/><circle cx="38" cy="48" r="1.6" fill="#164e63"/></svg>`
    }
  ];

  function groupForGrade(g){
    const n = Number(g) || 7;
    if(n <= 4) return "1-4";
    if(n <= 9) return "5-9";
    return "10-11";
  }

  function themeForGrade(g){
    const gid = groupForGrade(g);
    const grp = GRADE_GROUPS.find(x => x.id === gid);
    return grp ? grp.theme : "theme-junior";
  }

  global.OFCatalog = { GRADE_GROUPS, GAMES: MODULES, MODULES, groupForGrade, themeForGrade };
})(window);

