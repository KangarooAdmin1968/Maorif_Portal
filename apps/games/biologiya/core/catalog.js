(function(global){
  "use strict";

  // ---------- Гурӯҳҳои синфӣ ва мавзӯъҳои таълимӣ ----------
  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Мушоҳидаи табиат, растаниҳо, ҳайвонот ва гигиена",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Табиати зинда ва беҷон",
        "Қисмҳои растанӣ",
        "Растаниҳои хонагӣ ва боғӣ",
        "Ҳайвоноти хонагӣ ва ваҳшӣ",
        "Фаслҳои сол ва табиат",
        "Бадани инсон ва гигиена",
        "Ҳифзи табиат",
        "Муҳити зисти ҳайвонот"
      ]
    },
    {
      id: "5-9",
      title: "Синфҳои 5–9",
      subtitle: "Ҳуҷайра, наботот, ҳайвонот, анатомия ва экология",
      grades: [5, 6, 7, 8, 9],
      theme: "theme-middle",
      badge: "📗 Синфҳои миёна",
      topics: [
        "Ҳуҷайра ва сохти он",
        "Ҳуҷайраи растанӣ ва ҳайвонӣ",
        "Сохти растанӣ ва фотосинтез",
        "Нашъунамо ва афзоиши растанӣ",
        "Гурӯҳбандии ҳайвонот",
        "Системаҳои узвҳои инсон",
        "Гардиши хун ва нафаскашӣ",
        "Системаи ҳозима",
        "Экосистема ва занҷири ғизо",
        "Микроорганизмҳо",
        "Ирсияти ибтидоӣ",
        "Экологияи Тоҷикистон"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Биологияи молекулавӣ, генетика ва эволютсия",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "ДНК, РНК ва сохти молекулавӣ",
        "Ген, хромосома ва ирсият",
        "Қонунҳои Мендел",
        "Митоз ва мейоз",
        "Эволютсия ва интихоби табиӣ",
        "Физиологияи инсон",
        "Биотехнология",
        "Микробиология",
        "Гуногунии биологӣ"
      ]
    }
  ];

  // ---------- Категорияҳо ----------
  const CATEGORIES = [
    { id: "all",      label: "Ҳама",              emoji: "🌿" },
    { id: "plants",   label: "Наботот",           emoji: "🌱" },
    { id: "animals",  label: "Ҳайвонот",          emoji: "🦁" },
    { id: "human",    label: "Инсон",             emoji: "🧍" },
    { id: "cell",     label: "Ҳуҷайра",           emoji: "🔬" },
    { id: "genetics", label: "Генетика",          emoji: "🧬" },
    { id: "ecology",  label: "Экология",          emoji: "🌍" },
    { id: "micro",    label: "Микроорганизмҳо",   emoji: "🦠" },
    { id: "test",     label: "Тестҳо",            emoji: "📝" },
    { id: "game",     label: "Бозиҳо",            emoji: "🎮" }
  ];

  // ---------- Модулҳо ----------
  const MODULES = [
    {
      id: "rastani-qismho",
      num: 1,
      folder: "01-rastani-qismho",
      title: "Сохти растанӣ",
      desc: "Реша, поя, барг, гул, мева ва тухм — қисмҳоро интихоб карда, вазифаи онҳоро омӯзед.",
      minGrade: 1, maxGrade: 7,
      cat: "plants",
      accent: "#16a34a",
      emoji: "🌻",
      isNew: true,
      ready: true,
      keys: "растанӣ реша поя барг гул мева тухм наботот qism qismho",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#14532d"/><path d="M32 46 V26" stroke="#86efac" stroke-width="4" stroke-linecap="round"/><ellipse cx="23" cy="32" rx="8" ry="4.5" fill="#4ade80" transform="rotate(-25 23 32)"/><ellipse cx="41" cy="28" rx="8" ry="4.5" fill="#22c55e" transform="rotate(25 41 28)"/><circle cx="32" cy="18" r="7" fill="#fbbf24"/><path d="M32 46 q-8 2 -10 8 M32 46 q8 2 10 8" stroke="#bbf7d0" stroke-width="2.5" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      id: "photosintez",
      num: 2,
      folder: "02-photosintez",
      title: "Фотосинтез",
      desc: "Озмоишгоҳи фотосинтез: нур, об ва CO₂-ро тағйир диҳед ва натиҷаро тамошо кунед.",
      minGrade: 5, maxGrade: 11,
      cat: "plants",
      accent: "#65a30d",
      emoji: "☀️",
      isNew: true,
      ready: true,
      keys: "фотосинтез нур об газ кислород барг хлорофилл",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#365314"/><circle cx="20" cy="20" r="7" fill="#fde047"/><path d="M20 9 v3 M20 28 v3 M9 20 h3 M28 20 h3" stroke="#fde047" stroke-width="2.5" stroke-linecap="round"/><ellipse cx="36" cy="40" rx="14" ry="8" fill="#4ade80" transform="rotate(-15 36 40)"/><path d="M26 44 Q36 38 48 38" stroke="#166534" stroke-width="2" fill="none"/><circle cx="46" cy="22" r="3" fill="#bae6fd"/><circle cx="51" cy="16" r="2.4" fill="#bae6fd"/></svg>`
    },
    {
      id: "tuxm-sabzish",
      num: 3,
      folder: "03-tuxm-sabzish",
      title: "Сабзиши тухм",
      desc: "Таҷрибаи виртуалӣ: об, ҳарорат ва рӯшноӣ чӣ таъсир доранд? Тухмро сабзонед!",
      minGrade: 1, maxGrade: 9,
      cat: "plants",
      accent: "#84cc16",
      emoji: "🌱",
      ready: true,
      keys: "тухм сабзиш нашъунамо об ҳарорат рӯшноӣ ҷиниҳ",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#3f6212"/><rect x="14" y="30" width="36" height="22" rx="4" fill="#a16207" opacity=".85"/><ellipse cx="32" cy="40" rx="9" ry="6" fill="#eab308"/><path d="M32 40 q-2 -14 0 -20" stroke="#4ade80" stroke-width="3.5" fill="none" stroke-linecap="round"/><ellipse cx="27" cy="22" rx="5" ry="3" fill="#4ade80" transform="rotate(-20 27 22)"/><ellipse cx="37" cy="20" rx="5" ry="3" fill="#22c55e" transform="rotate(20 37 20)"/></svg>`
    },
    {
      id: "hayvonot",
      num: 4,
      folder: "04-hayvonot",
      title: "Ҷаҳони ҳайвонот",
      desc: "Гурӯҳҳои ҳайвонот, хусусиятҳои онҳо ва ҳайвоноти Тоҷикистон. Бозии ҷудокунӣ!",
      minGrade: 1, maxGrade: 7,
      cat: "animals",
      accent: "#f59e0b",
      emoji: "🦁",
      ready: true,
      keys: "ҳайвонот ширхӯрон паррандаҳо моҳӣ хазандагон обхокиҳо ҳашарот",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#78350f"/><circle cx="32" cy="32" r="13" fill="#fbbf24"/><circle cx="23" cy="20" r="4" fill="#f59e0b"/><circle cx="41" cy="20" r="4" fill="#f59e0b"/><circle cx="27" cy="30" r="2.2" fill="#451a03"/><circle cx="37" cy="30" r="2.2" fill="#451a03"/><ellipse cx="32" cy="38" rx="4" ry="3" fill="#451a03"/><path d="M44 16 q8 -4 10 2 M44 24 q9 0 12 4" stroke="#fbbf24" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`
    },
    {
      id: "zanjir-gizo",
      num: 5,
      folder: "05-zanjir-gizo",
      title: "Занҷири ғизо",
      desc: "Организмҳоро ба тартиби дуруст ҷойгир кунед: кӣ кӣ-ро мехӯрад?",
      minGrade: 2, maxGrade: 9,
      cat: "ecology",
      accent: "#0d9488",
      emoji: "🔗",
      ready: true,
      keys: "занҷири ғизо истеҳсолкунанда истеъмолкунанда таҳлилгар экосистема",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#134e4a"/><circle cx="17" cy="40" r="7" fill="#4ade80"/><circle cx="32" cy="30" r="7" fill="#fbbf24"/><circle cx="47" cy="20" r="7" fill="#f87171"/><path d="M23 36 L26 34 M38 26 L41 24" stroke="#a7f3d0" stroke-width="2.5" stroke-linecap="round"/><path d="M24 38 L28 33 M39 28 L42 23" stroke="#134e4a" stroke-width="2"/></svg>`
    },
    {
      id: "muhit-zist",
      num: 6,
      folder: "06-muhit-zist",
      title: "Муҳити зист",
      desc: "Кӣ дар куҷо зиндагӣ мекунад? Ҳайвонотро ба муҳити зисти дуруст ҷойгир кунед.",
      minGrade: 2, maxGrade: 9,
      cat: "animals",
      accent: "#0ea5e9",
      emoji: "🏞️",
      ready: true,
      keys: "муҳити зист ҷангал саҳро кӯл кӯҳ хона ҳайвонот",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#0c4a6e"/><path d="M10 46 L26 26 L36 40 L44 30 L54 46 Z" fill="#38bdf8"/><circle cx="46" cy="18" r="5" fill="#fde047"/><rect x="16" y="34" width="4" height="10" fill="#065f46"/><circle cx="18" cy="32" r="6" fill="#10b981"/></svg>`
    },
    {
      id: "inson-anatomiya",
      num: 7,
      folder: "07-inson-anatomiya",
      title: "Бадани инсон",
      desc: "Модели интерактивӣ: узвҳо, скелет ва мушакҳо. Ҳар узвро пахш кунед ва омӯзед.",
      minGrade: 3, maxGrade: 11,
      cat: "human",
      accent: "#e11d48",
      emoji: "🧍",
      isNew: true,
      ready: true,
      keys: "инсон анатомия узвҳо скелет мушакҳо магз дил шуш меъда гурда",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#881337"/><circle cx="32" cy="17" r="6" fill="#fda4af"/><path d="M32 24 v16" stroke="#fda4af" stroke-width="5" stroke-linecap="round"/><path d="M24 30 h16 M27 40 v12 M37 40 v12" stroke="#fda4af" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="33" r="4" fill="#f43f5e"/></svg>`
    },
    {
      id: "dil-nafas",
      num: 8,
      folder: "08-dil-nafas",
      title: "Дил ва нафаскашӣ",
      desc: "Аниматсияи зинда: тапиши дил, гардиши хун ва кори шушҳо. Набзи худро чен кунед!",
      minGrade: 5, maxGrade: 11,
      cat: "human",
      accent: "#dc2626",
      emoji: "❤️",
      ready: true,
      keys: "дил шуш нафаскашӣ гардиши хун набз артерия вена",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7f1d1d"/><path d="M32 46 C20 36 16 30 16 24 a8 8 0 0 1 16 -2 a8 8 0 0 1 16 2 c0 6 -4 12 -16 22 z" fill="#f87171"/><path d="M18 32 h7 l3 -6 4 10 3 -4 h11" stroke="#fde047" stroke-width="2.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: "hozima",
      num: 9,
      folder: "09-hozima",
      title: "Системаи ҳозима",
      desc: "Сафари хӯрок: даҳон, меъда, рӯдаҳо. Ҳаракати хӯрокро тамошо кунед.",
      minGrade: 6, maxGrade: 11,
      cat: "human",
      accent: "#f97316",
      emoji: "🍎",
      ready: true,
      keys: "ҳозима меъда рӯда ҷигар панкреас даҳон хӯрок",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#7c2d12"/><path d="M32 16 v8" stroke="#fdba74" stroke-width="4" stroke-linecap="round"/><path d="M32 24 c-10 0 -12 8 -8 12 c4 4 12 2 12 8 c0 4 -4 6 -8 6" stroke="#fb923c" stroke-width="5" fill="none" stroke-linecap="round"/><circle cx="46" cy="44" r="7" fill="#fdba74"/></svg>`
    },
    {
      id: "hujayra",
      num: 10,
      folder: "10-hujayra",
      title: "Ҳуҷайра ва тақсимшавӣ",
      desc: "Ҳуҷайраи растанӣ ва ҳайвонӣ, органоидҳо, митоз ва таҷрибаи осмос.",
      minGrade: 5, maxGrade: 11,
      cat: "cell",
      accent: "#7c3aed",
      emoji: "🧫",
      isNew: true,
      ready: true,
      keys: "ҳуҷайра ядро мембрана ситоплазма хлоропласт митохондрия митоз осмос",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#4c1d95"/><ellipse cx="32" cy="32" rx="18" ry="14" fill="#c4b5fd" opacity=".4"/><ellipse cx="32" cy="32" rx="16" ry="12" fill="none" stroke="#c4b5fd" stroke-width="2.5"/><circle cx="32" cy="32" r="6" fill="#8b5cf6"/><circle cx="44" cy="26" r="3" fill="#4ade80"/><circle cx="22" cy="36" r="3" fill="#4ade80"/></svg>`
    },
    {
      id: "mikroskop",
      num: 11,
      folder: "11-mikroskop",
      title: "Микроскопи виртуалӣ",
      desc: "Намунаҳоро бо калонкунӣ, фокус ва равшанӣ мушоҳида кунед — мисли микроскопи воқеӣ!",
      minGrade: 5, maxGrade: 11,
      cat: "cell",
      accent: "#0891b2",
      emoji: "🔬",
      ready: true,
      keys: "микроскоп калонкунӣ фокус намуна пиёз бактерия",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#164e63"/><rect x="28" y="12" width="8" height="14" rx="3" fill="#67e8f9"/><path d="M32 26 q-8 6 -6 16" stroke="#a5f3fc" stroke-width="5" fill="none" stroke-linecap="round"/><rect x="18" y="42" width="28" height="5" rx="2" fill="#67e8f9"/><rect x="24" y="49" width="16" height="4" rx="2" fill="#0e7490"/></svg>`
    },
    {
      id: "dna-irsiyat",
      num: 12,
      folder: "12-dnk-irsiyat",
      title: "ДНК ва ирсият",
      desc: "Модели ДНК, ҷуфти асосҳо ва таҷрибаи Мендел: аломатҳои ирсӣ чӣ гуна мегузаранд?",
      minGrade: 9, maxGrade: 11,
      cat: "genetics",
      accent: "#2563eb",
      emoji: "🧬",
      ready: true,
      keys: "днк ген хромосома ирсият мендел аденин тимин генотип фенотип",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#1e3a8a"/><path d="M24 14 q16 8 0 18 q-16 10 0 18 M40 14 q-16 8 0 18 q16 10 0 18" stroke="#93c5fd" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M26 20 h12 M26 32 h12 M26 44 h12" stroke="#fbbf24" stroke-width="2.5" stroke-linecap="round"/></svg>`
    },
    {
      id: "ekologiya",
      num: 13,
      folder: "13-ekologiya",
      title: "Экология ва ҳифзи табиат",
      desc: "Модели экосистемаи кӯл: ифлосшавӣ, шикор ва дарахтбурӣ натиҷаро тағйир медиҳанд.",
      minGrade: 5, maxGrade: 11,
      cat: "ecology",
      accent: "#059669",
      emoji: "🌍",
      ready: true,
      keys: "экология экосистема ифлосшавӣ иқлим ҳифзи табиат тоҷикистон суғд",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#064e3b"/><circle cx="32" cy="32" r="15" fill="#34d399"/><path d="M20 30 q6 -8 12 0 q-6 2 -12 0 M30 40 q8 -6 14 0 q-7 3 -14 0" fill="#065f46"/><path d="M18 40 a15 15 0 0 0 28 -2" stroke="#a7f3d0" stroke-width="2" fill="none"/></svg>`
    },
    {
      id: "mikroorganizm",
      num: 14,
      folder: "14-mikroorganizm",
      title: "Олами микроорганизмҳо",
      desc: "Бактерия, вирус ва занбӯруғ: муқоиса, сохт ва таҷрибаи шустани дастҳо.",
      minGrade: 4, maxGrade: 11,
      cat: "micro",
      accent: "#db2777",
      emoji: "🦠",
      ready: true,
      keys: "бактерия вирус занбӯруғ микроб гигиена даст сироят",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#831843"/><circle cx="32" cy="32" r="12" fill="#f9a8d4"/><path d="M32 14 v6 M32 44 v6 M14 32 h6 M44 32 h6 M19 19 l4 4 M41 41 l4 4 M45 19 l-4 4 M23 41 l-4 4" stroke="#f9a8d4" stroke-width="3" stroke-linecap="round"/><circle cx="28" cy="30" r="2.5" fill="#831843"/><circle cx="37" cy="35" r="2" fill="#831843"/></svg>`
    },
    {
      id: "testho",
      num: 15,
      folder: "15-testho",
      title: "Санҷиши дониш",
      desc: "Тестҳои мавзӯӣ: наботот, ҳайвонот, инсон, ҳуҷайра, генетика ва экология.",
      minGrade: 1, maxGrade: 11,
      cat: "test",
      accent: "#4f46e5",
      emoji: "📝",
      ready: true,
      keys: "тест санҷиш савол имтиҳон дониш",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#312e81"/><rect x="18" y="14" width="28" height="36" rx="3" fill="#e0e7ff"/><path d="M23 22 h14 M23 28 h18 M23 34 h12" stroke="#6366f1" stroke-width="2.5" stroke-linecap="round"/><path d="M22 42 l4 4 8 -8" stroke="#16a34a" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`
    },
    {
      id: "boziho",
      num: 16,
      folder: "16-boziho",
      title: "Бозиҳои биологӣ",
      desc: "«Ҳайвонро шинос», «Узвро ёб», «ДНК-ро ҷамъ кун» ва дигар бозиҳои омӯзишӣ.",
      minGrade: 1, maxGrade: 11,
      cat: "game",
      accent: "#c026d3",
      emoji: "🎮",
      ready: true,
      keys: "бозӣ викторина ҳайвон узв днк растанӣ",
      icon: `<svg viewBox="0 0 64 64"><rect x="8" y="8" width="48" height="48" rx="10" fill="#701a75"/><rect x="14" y="24" width="36" height="18" rx="9" fill="#e879f9"/><path d="M22 30 v6 M19 33 h6" stroke="#701a75" stroke-width="3" stroke-linecap="round"/><circle cx="41" cy="30" r="2.5" fill="#701a75"/><circle cx="46" cy="35" r="2.5" fill="#701a75"/><circle cx="32" cy="16" r="4" fill="#fbbf24"/></svg>`
    }
  ];

  // ---------- Лабораторияи виртуалӣ (12 таҷриба) ----------
  const LABS = [
    { id: "lab-cell-plant",   num: 1,  title: "Мушоҳидаи ҳуҷайраи растанӣ",   goal: "Ҳуҷайраҳои эпидермиси пиёзро зерҳои микроскоп бинем.",     mod: "11-mikroskop",       exp: "onion",  emoji: "🧅", minGrade: 5, maxGrade: 11 },
    { id: "lab-cell-compare", num: 2,  title: "Муқоисаи ҳуҷайраҳо",           goal: "Ҳуҷайраи растанӣ ва ҳайвониро муқоиса карда, фарқиятҳоро ёбем.", mod: "10-hujayra",        exp: "cells",  emoji: "⚖️", minGrade: 5, maxGrade: 11 },
    { id: "lab-photo",        num: 3,  title: "Таҷрибаи фотосинтез",          goal: "Нур, об ва CO₂ ба ҷудошавии оксиген чӣ таъсир доранд?",      mod: "02-photosintez",     exp: "lab",    emoji: "☀️", minGrade: 5, maxGrade: 11 },
    { id: "lab-seed",         num: 4,  title: "Сабзиши тухм",                 goal: "Шартҳои зарурӣ барои сабзиши тухмро муайян кунем.",         mod: "03-tuxm-sabzish",    exp: "germ",   emoji: "🌱", minGrade: 1, maxGrade: 9 },
    { id: "lab-light",        num: 5,  title: "Таъсири рӯшноӣ ба растанӣ",    goal: "Растании торик ва равшанро муқоиса кунем.",                mod: "03-tuxm-sabzish",    exp: "light",  emoji: "💡", minGrade: 3, maxGrade: 9 },
    { id: "lab-osmos",        num: 6,  title: "Таҷрибаи осмос",               goal: "Ҳаракати об аз ҳуҷайра дар маҳлули гуногунро бинем.",      mod: "10-hujayra",         exp: "osmos",  emoji: "💧", minGrade: 8, maxGrade: 11 },
    { id: "lab-mitoz",        num: 7,  title: "Тақсимшавии ҳуҷайра",          goal: "Марҳилаҳои митозро дар аниматсия мушоҳида кунем.",          mod: "10-hujayra",         exp: "mitoz",  emoji: "🧫", minGrade: 8, maxGrade: 11 },
    { id: "lab-mendel",       num: 8,  title: "Таҷрибаи ирсият",              goal: "Омезиши аломатҳоро бо ҷадвали Пеннет ҳисоб кунем.",         mod: "12-dna-irsiyat",     exp: "mendel", emoji: "🧬", minGrade: 9, maxGrade: 11 },
    { id: "lab-heart",        num: 9,  title: "Модели гардиши хун",           goal: "Боғчаи хурд ва калони гардиши хунро омӯзем.",               mod: "08-dil-nafas",       exp: "heart",  emoji: "❤️", minGrade: 6, maxGrade: 11 },
    { id: "lab-breath",       num: 10, title: "Модели нафаскашӣ",             goal: "Диафрагма ва шушҳо ҳангоми нафаскашӣ чӣ кор мекунанд?",     mod: "08-dil-nafas",       exp: "breath", emoji: "🫁", minGrade: 5, maxGrade: 11 },
    { id: "lab-chain",        num: 11, title: "Ташаккули занҷири ғизо",       goal: "Дар экосистемаи гуногун занҷири ғизо созем.",               mod: "05-zanjir-gizo",     exp: "chain",  emoji: "🔗", minGrade: 2, maxGrade: 9 },
    { id: "lab-eco",          num: 12, title: "Таҷрибаи экосистема",          goal: "Тавозуни экосистемаро тағйир дода, натиҷаро бинем.",        mod: "13-ekologiya",       exp: "eco",    emoji: "🌍", minGrade: 5, maxGrade: 11 }
  ];

  // ---------- Атласи биология ----------
  const ATLAS = [
    { id: "at-body",    title: "Бадани инсон",       sub: "Узвҳо ва ҷойгиршавии онҳо",      mod: "07-inson-anatomiya", exp: "organs",   emoji: "🧍" },
    { id: "at-skeleton",title: "Скелет",             sub: "Устухонҳои асосии бадан",        mod: "07-inson-anatomiya", exp: "skeleton", emoji: "🦴" },
    { id: "at-heart",   title: "Дил",                sub: "Тапиш ва гардиши хун",           mod: "08-dil-nafas",       exp: "heart",    emoji: "❤️" },
    { id: "at-brain",   title: "Мағзи сар",          sub: "Маркази идоракунии бадан",       mod: "07-inson-anatomiya", exp: "brain",    emoji: "🧠" },
    { id: "at-lungs",   title: "Шушҳо",              sub: "Мубодилаи газҳо дар бадан",      mod: "08-dil-nafas",       exp: "breath",   emoji: "🫁" },
    { id: "at-cell-p",  title: "Ҳуҷайраи растанӣ",   sub: "Органоидҳои ҳуҷайраи растанӣ",   mod: "10-hujayra",         exp: "plant",    emoji: "🟢" },
    { id: "at-cell-a",  title: "Ҳуҷайраи ҳайвонӣ",   sub: "Органоидҳои ҳуҷайраи ҳайвонӣ",   mod: "10-hujayra",         exp: "animal",   emoji: "🔵" },
    { id: "at-dna",     title: "Молекулаи ДНК",      sub: "Печи дукарата ва асосҳо",        mod: "12-dna-irsiyat",     exp: "dna",      emoji: "🧬" },
    { id: "at-flower",  title: "Сохти гул",          sub: "Гулбарг, косабарг, парчам, маюғ",mod: "01-rastani-qismho",  exp: "flower",   emoji: "🌸" },
    { id: "at-leaf",    title: "Сохти барг",         sub: "Лавҳа, дамбарг ва нафасгоҳҳо",   mod: "01-rastani-qismho",  exp: "leaf",     emoji: "🍃" },
    { id: "at-seed",    title: "Сохти тухм",         sub: "Пӯст, ҷиниҳ ва захираи ғизо",    mod: "03-tuxm-sabzish",    exp: "seed",     emoji: "🫘" },
    { id: "at-animals", title: "Гурӯҳҳои ҳайвонот",  sub: "Ширхӯрон то ҳашарот",            mod: "04-hayvonot",        exp: "explore",  emoji: "🦁" },
    { id: "at-eco",     title: "Экосистема",         sub: "Пайвасти олами зинда",           mod: "13-ekologiya",       exp: "eco",      emoji: "🏞️" }
  ];

  // ---------- Мавзӯъҳои тест ----------
  const TESTS = [
    { id: "t-plants",   title: "Наботот",          topic: "plants",   emoji: "🌿", desc: "Сохти растанӣ, фотосинтез ва сабзиш." },
    { id: "t-animals",  title: "Ҳайвонот",         topic: "animals",  emoji: "🦁", desc: "Гурӯҳҳо, муҳити зист ва хусусиятҳо." },
    { id: "t-human",    title: "Инсон",            topic: "human",    emoji: "🧍", desc: "Узвҳо, системаҳо ва гигиена." },
    { id: "t-cell",     title: "Ҳуҷайра",          topic: "cell",     emoji: "🔬", desc: "Сохти ҳуҷайра ва органоидҳо." },
    { id: "t-genetics", title: "Генетика",         topic: "genetics", emoji: "🧬", desc: "ДНК, ген ва ирсият." },
    { id: "t-ecology",  title: "Экология",         topic: "ecology",  emoji: "🌍", desc: "Экосистема ва ҳифзи табиат." },
    { id: "t-micro",    title: "Микроорганизмҳо",  topic: "micro",    emoji: "🦠", desc: "Бактерия, вирус, занбӯруғ." },
    { id: "t-mixed",    title: "Омехта (ҳама мавзӯъҳо)", topic: "mixed", emoji: "🏆", desc: "Саволҳои умумии биология." }
  ];

  // ---------- Бозиҳо ----------
  const GAMES = [
    { id: "g-animal",  title: "Ҳайвонро шинос",          g: "animal",  emoji: "🦁", desc: "Аз рӯи тасвир номи ҳайвонро гӯед.", minGrade: 1 },
    { id: "g-organ",   title: "Узви баданро ёб",         g: "organ",   emoji: "🧍", desc: "Номи узвро дар модели бадан ёбед.", minGrade: 3 },
    { id: "g-plant",   title: "Растаниро шинос",         g: "plant",   emoji: "🌻", desc: "Қисми растаниро аз рӯи нишона муайян кунед.", minGrade: 1 },
    { id: "g-habitat", title: "Кӣ дар куҷо зиндагӣ мекунад?", g: "habitat", emoji: "🏞️", desc: "Ҳайвонро ба муҳити зисташ пайваст кунед.", minGrade: 2 },
    { id: "g-dna",     title: "ДНК-ро ҷамъ кун",         g: "dna",     emoji: "🧬", desc: "Ҷуфти асосҳоро дуруст интихоб кунед.", minGrade: 9 },
    { id: "g-micro",   title: "Микроскопшинос",          g: "micro",   emoji: "🔬", desc: "Намунаро дар микроскоп шиносед.", minGrade: 5 },
    { id: "g-chain",   title: "Занҷири ғизоро соз",      g: "chain",   emoji: "🔗", desc: "Организмҳоро ба тартиби дуруст гузоред.", minGrade: 3, mod: "05-zanjir-gizo" }
  ];

  function groupForGrade(g){
    const n = Number(g) || 5;
    if(n <= 4) return "1-4";
    if(n <= 9) return "5-9";
    return "10-11";
  }

  function themeForGrade(g){
    const gid = groupForGrade(g);
    const grp = GRADE_GROUPS.find(x => x.id === gid);
    return grp ? grp.theme : "theme-junior";
  }

  function moduleByFolder(folder){
    return MODULES.find(m => m.folder === folder) || null;
  }

  global.OBCatalog = {
    GRADE_GROUPS, CATEGORIES, MODULES, GAMES: MODULES, LABS, ATLAS, TESTS, MINIGAMES: GAMES,
    groupForGrade, themeForGrade, moduleByFolder
  };
})(window);
