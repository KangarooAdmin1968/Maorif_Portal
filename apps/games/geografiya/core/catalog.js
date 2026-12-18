(function(global){
  "use strict";

  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Шиносоӣ бо ҷаҳон, самтҳо ва табиати гирду атроф",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Замин ва осмон",
        "Самтҳои асосӣ: шимол, ҷануб, шарқ, ғарб",
        "Кӯҳ, дарё, кӯл ва биёбон чист?",
        "Шиносоӣ бо харита ва глобус",
        "Муҳити зисти гирду атроф",
        "Фаслҳои сол",
        "Ҷаҳони наботот ва ҳайвонот"
      ]
    },
    {
      id: "5-8",
      title: "Синфҳои 5–8",
      subtitle: "Қитъаҳо, уқёнусҳо, давлатҳо ва географияи Тоҷикистон",
      grades: [5, 6, 7, 8],
      theme: "theme-middle",
      badge: "📘 Синфҳои миёна",
      topics: [
        "Қитъаҳо ва уқёнусҳои Замин",
        "Давлатҳо ва пойтахтҳо",
        "Харита, масштаб ва координатаҳо",
        "Релеф ва минтақаҳои табиӣ",
        "Иқлим ва обу ҳаво",
        "Географияи материкҳо",
        "Тоҷикистон: вилоятҳо, кӯҳҳо ва дарёҳо",
        "Аҳолӣ ва шаҳрҳо"
      ]
    },
    {
      id: "9-11",
      title: "Синфҳои 9–11",
      subtitle: "Географияи иқтисодӣ, демографӣ ва таҳлили харита",
      grades: [9, 10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Географияи иқтисодӣ ва иҷтимоӣ",
        "Демография ва аҳолии ҷаҳон",
        "Захираҳои табиӣ ва иқтисодиёти давлатҳо",
        "Инсон ва муҳити зист",
        "Координатаҳо ва таҳлили мураккаби харита",
        "Тағйирёбии иқлим",
        "Супоришҳои олимпиадавӣ"
      ]
    }
  ];

  const MODULES = [
    {
      id: "globus-3d",
      num: 1,
      folder: "01-globus-3d",
      title: "Глобуси интерактивӣ",
      desc: "Заминро бо муш гардонед, давлатҳоро пайдо кунед ва маълумоти онҳоро бинед.",
      minGrade: 1, maxGrade: 11,
      accent: "#0ea5e9",
      emoji: "🌍",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#075985"/><circle cx="32" cy="32" r="17" fill="#38bdf8"/><path d="M15 32 h34 M32 15 c8 8 8 26 0 34 M32 15 c-8 8 -8 26 0 34" stroke="#e0f2fe" stroke-width="1.6" fill="none"/><path d="M20 24 q6 -4 12 -2 q4 -6 10 -3" stroke="#22c55e" stroke-width="2.6" fill="none" stroke-linecap="round"/><path d="M22 40 q6 3 12 1 q4 5 9 2" stroke="#22c55e" stroke-width="2.6" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      id: "xarita-jahon",
      num: 2,
      folder: "02-xarita-jahon",
      title: "Харитаи интерактивии ҷаҳон",
      desc: "195 давлат: пойтахт, парчам, аҳолӣ, масоҳат ва ҳамсарҳадон — бо ҷустуҷӯ ва филтр.",
      minGrade: 1, maxGrade: 11,
      accent: "#10b981",
      emoji: "🗺️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#064e3b"/><path d="M12 18 l13 -4 14 4 13 -4 v32 l-13 4 -14 -4 -13 4 z" fill="#34d399"/><path d="M25 14 v32 M39 18 v32" stroke="#065f46" stroke-width="1.6"/><circle cx="44" cy="28" r="3.4" fill="#f43f5e"/><path d="M44 31.4 l0 6" stroke="#f43f5e" stroke-width="2"/></svg>`
    },
    {
      id: "tojikiston",
      num: 3,
      folder: "03-tojikiston",
      title: "Тоҷикистон, Суғд ва Зафаробод",
      desc: "Вилоятҳо, ноҳияҳо, кӯҳҳо, дарёҳо ва иқлими Ватани азизам.",
      minGrade: 1, maxGrade: 11,
      accent: "#ef4444",
      emoji: "⛰️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7f1d1d"/><path d="M14 44 L26 22 L34 34 L40 26 L52 44 Z" fill="#fca5a5"/><path d="M22 26 L26 22 L30 27 L26 30 Z" fill="#fef3c7"/><path d="M37 30 L40 26 L44 31 L40 33 Z" fill="#fef3c7"/><rect x="16" y="46" width="32" height="4" rx="2" fill="#fbbf24"/></svg>`
    },
    {
      id: "qitaho",
      num: 4,
      folder: "04-qitaho",
      title: "Қитъаҳо ва давлатҳо",
      desc: "Ҳафт минтақаи ҷаҳон: харита, давлатҳо, пойтахтҳо ва далелҳои ҷолиб.",
      minGrade: 3, maxGrade: 11,
      accent: "#8b5cf6",
      emoji: "🧭",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#4c1d95"/><circle cx="32" cy="32" r="16" fill="#a78bfa"/><path d="M32 18 L38 32 L32 46 L26 32 Z" fill="#fef3c7"/><path d="M32 18 L38 32 L32 32 Z" fill="#f43f5e"/><circle cx="32" cy="32" r="3" fill="#4c1d95"/></svg>`
    },
    {
      id: "geografiya-tabiiy",
      num: 5,
      folder: "05-geografiya-tabiiy",
      title: "Географияи табиӣ",
      desc: "Кӯҳҳо, дарёҳо, уқёнусҳо, вулқонҳо, зилзила ва гардиши об дар табиат.",
      minGrade: 3, maxGrade: 11,
      accent: "#f59e0b",
      emoji: "🌋",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#713f12"/><path d="M18 46 L32 20 L46 46 Z" fill="#fbbf24"/><path d="M28 26 L32 20 L36 26 L33 29 L32 27 L31 29 Z" fill="#ef4444"/><path d="M14 50 q6 -4 12 0 t12 0 t12 0" stroke="#38bdf8" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      id: "iqlim",
      num: 6,
      folder: "06-iqlim",
      title: "Иқлим ва обу ҳаво",
      desc: "Минтақаҳои иқлимӣ, ҳарорат, боришот, шамол ва фаслҳои сол.",
      minGrade: 4, maxGrade: 11,
      accent: "#06b6d4",
      emoji: "🌦️",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#164e63"/><circle cx="26" cy="24" r="8" fill="#fde047"/><path d="M20 42 a8 8 0 0 1 2 -15 a9 9 0 0 1 17 -2 a7 7 0 0 1 4 13 l-2 4 H22 Z" fill="#e0f2fe"/><path d="M24 48 l-2 4 M32 48 l-2 4 M40 48 l-2 4" stroke="#38bdf8" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    {
      id: "mashqho",
      num: 7,
      folder: "07-mashqho",
      title: "Машқҳо ва бозиҳои таълимӣ",
      desc: "Давлатро дар харита ёбед, пойтахтро муайян кунед, координата ва масофа ҳисоб кунед.",
      minGrade: 2, maxGrade: 11,
      accent: "#ec4899",
      emoji: "🎯",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#831843"/><circle cx="32" cy="32" r="15" fill="#f9a8d4"/><circle cx="32" cy="32" r="9" fill="#fce7f3"/><circle cx="32" cy="32" r="3.5" fill="#db2777"/><path d="M32 12 v6 M32 46 v6 M12 32 h6 M46 32 h6" stroke="#f9a8d4" stroke-width="2.4" stroke-linecap="round"/></svg>`
    },
    {
      id: "sayohatho",
      num: 8,
      folder: "08-sayohatho",
      title: "Саёҳатҳои виртуалӣ",
      desc: "Помир, Ҳимолой, Эверест, Амазонка ва Саҳро — кашфиёти ҷолиб аз ҷоятон нишаста!",
      minGrade: 1, maxGrade: 11,
      accent: "#14b8a6",
      emoji: "🧳",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#134e4a"/><rect x="18" y="22" width="28" height="24" rx="5" fill="#5eead4"/><rect x="26" y="16" width="12" height="6" rx="3" fill="#2dd4bf"/><rect x="28" y="28" width="8" height="8" rx="1.5" fill="#0f766e"/><path d="M20 30 h24" stroke="#0f766e" stroke-width="1.6"/><circle cx="24" cy="50" r="3" fill="#fde047"/><circle cx="40" cy="50" r="3" fill="#fde047"/></svg>`
    },
    {
      id: "testho",
      num: 9,
      folder: "09-testho",
      title: "Тестҳо ва викторинаҳо",
      desc: "Дониши худро санҷед: давлатҳо, пойтахтҳо, парчамҳо ва ҷуғрофии Тоҷикистон.",
      minGrade: 3, maxGrade: 11,
      accent: "#6366f1",
      emoji: "✅",
      ready: true,
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#312e81"/><rect x="18" y="14" width="28" height="36" rx="4" fill="#c7d2fe"/><path d="M24 26 l3 3 6 -7" stroke="#16a34a" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 38 h16 M24 44 h10" stroke="#6366f1" stroke-width="2.6" stroke-linecap="round"/></svg>`
    }
  ];

  function groupForGrade(g){
    const n = Number(g) || 7;
    if(n <= 4) return "1-4";
    if(n <= 8) return "5-8";
    return "9-11";
  }

  function themeForGrade(g){
    const gid = groupForGrade(g);
    const grp = GRADE_GROUPS.find(x => x.id === gid);
    return grp ? grp.theme : "theme-junior";
  }

  global.OGCatalog = { GRADE_GROUPS, GAMES: MODULES, MODULES, groupForGrade, themeForGrade };
})(window);
