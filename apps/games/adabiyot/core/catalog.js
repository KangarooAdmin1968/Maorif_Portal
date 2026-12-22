(function(global){
  "use strict";

  // ---------- Гурӯҳҳои синфӣ ва мавзӯъҳои таълимӣ ----------
  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Афсонаҳо, шеърҳои кӯтоҳ, ҳикояҳо ва шиносоӣ бо китоб",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Афсонаҳо ва ҳикояҳои кӯдакона",
        "Шеърҳои кӯтоҳ ва фаҳмо",
        "Шиносоӣ бо китоб ва муаллиф",
        "Фарҳанги китобхонӣ ва одоб",
        "Дӯстӣ ва эҳтиром",
        "Ватан ва оила дар адабиёт",
        "Бозиҳои мувофиқкунӣ",
        "Саволҳои одӣ аз рӯи матн"
      ]
    },
    {
      id: "5-9",
      title: "Синфҳои 5–9",
      subtitle: "Ҳаёт ва эҷодиёти адибон, жанрҳо ва таҳлили асар",
      grades: [5, 6, 7, 8, 9],
      theme: "theme-middle",
      badge: "📗 Синфҳои миёна",
      topics: [
        "Адабиёти классикии тоҷик",
        "Айнӣ ва асосгузории адабиёти муосир",
        "Жанрҳои адабӣ: шеър, достон, ҳикоя",
        "Таҳлили шеър ва наср",
        "Қаҳрамонҳои асарҳо",
        "Адабиёти ҷаҳон",
        "Луғати адабӣ",
        "Навиштани ҳикоя ва иншо"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Таҳлили амиқ, равияҳо ва таърихи адабиёт",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Таҳлили амиқи асар ва образҳо",
        "Мактабҳо ва равияҳои адабӣ",
        "Таърихи адабиёти тоҷик",
        "Услуб ва воситаҳои бадеӣ",
        "Муқоисаи асарҳо",
        "Адабиёти муосири ҷаҳон",
        "Иншо ва таҳлили мустақилона",
        "Тестҳои мураккаб"
      ]
    }
  ];

  // ---------- Категорияҳо ----------
  const CATEGORIES = [
    { id: "all",     label: "Ҳама",              emoji: "🌍" },
    { id: "tj",      label: "Адабиёти тоҷик",    emoji: "📚" },
    { id: "world",   label: "Адабиёти ҷаҳон",    emoji: "🌐" },
    { id: "library", label: "Китобхона",         emoji: "📖" },
    { id: "art",     label: "Шеър ва жанр",      emoji: "🎭" },
    { id: "lab",     label: "Озмоишгоҳ",         emoji: "🔬" },
    { id: "test",    label: "Тестҳо",            emoji: "📝" },
    { id: "game",    label: "Бозиҳо",            emoji: "🎮" }
  ];

  // ---------- Иконкаҳои содда барои кортҳо ----------
  function ic(emoji, c1, c2){
    return `<svg viewBox="0 0 64 64"><defs><linearGradient id="g${emoji.codePointAt(0)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="6" y="6" width="52" height="52" rx="14" fill="url(#g${emoji.codePointAt(0)})"/><text x="32" y="44" font-size="32" text-anchor="middle">${emoji}</text></svg>`;
  }

  // ---------- Модулҳо ----------
  const MODULES = [
    {
      id: "adibon-tj",
      num: 1,
      folder: "01-adibon-tj",
      title: "Адибони тоҷик",
      desc: "Рӯдакӣ, Фирдавсӣ, Айнӣ, Турсунзода, Лоиқ — аз классик то муосир.",
      minGrade: 3, maxGrade: 11,
      cat: "tj",
      accent: "#6d28d9",
      emoji: "✍️",
      isNew: true,
      ready: true,
      keys: "адиб тоҷик рӯдакӣ фирдавсӣ айнӣ турсунзода лоиқ adibon tj",
      icon: ic("✍️", "#6d28d9", "#a78bfa")
    },
    {
      id: "adibon-jahon",
      num: 2,
      folder: "02-adibon-jahon",
      title: "Адибони ҷаҳон",
      desc: "Ҳомер, Шекспир, Пушкин, Толстой, Сент-Экзюпери, Жюл Верн ва дигарон.",
      minGrade: 5, maxGrade: 11,
      cat: "world",
      accent: "#0e7490",
      emoji: "🌍",
      isNew: true,
      ready: true,
      keys: "адиб ҷаҳон шекспир пушкин толстой adibon jahon world",
      icon: ic("🌍", "#0e7490", "#38bdf8")
    },
    {
      id: "kitobxona",
      num: 3,
      folder: "03-kitobxona",
      title: "Китобхонаи электронӣ",
      desc: "Китобҳо, шеърҳо ва ҳикояҳо — ҷустуҷӯ, филтр ва дӯстдоштаҳо.",
      minGrade: 1, maxGrade: 11,
      cat: "library",
      accent: "#047857",
      emoji: "📖",
      isNew: true,
      ready: true,
      keys: "китоб китобхона хондан kitobxona library books",
      icon: ic("📖", "#047857", "#34d399")
    },
    {
      id: "sherxoni",
      num: 4,
      folder: "04-sherxoni",
      title: "Шеърхонӣ",
      desc: "Шеърҳои тоҷикро хонед ва гӯш кунед — бо андозаи ҳарф ва қироати овозӣ.",
      minGrade: 1, maxGrade: 11,
      cat: "art",
      accent: "#be185d",
      emoji: "🎤",
      isNew: true,
      ready: true,
      keys: "шеър шеърхонӣ мисраъ байт sherxoni poem",
      icon: ic("🎤", "#be185d", "#f472b6")
    },
    {
      id: "muzey",
      num: 5,
      folder: "05-muzey",
      title: "Музейи адабӣ",
      desc: "Дастнависҳо, китобҳои нодир, хона-музейҳо ва ҷойҳои таърихӣ.",
      minGrade: 3, maxGrade: 11,
      cat: "library",
      accent: "#b45309",
      emoji: "🏛️",
      isNew: true,
      ready: true,
      keys: "музей дастнавис китоби нодир muzey museum",
      icon: ic("🏛️", "#b45309", "#f59e0b")
    },
    {
      id: "janrho",
      num: 6,
      folder: "06-janrho",
      title: "Жанрҳои адабӣ",
      desc: "Шеър, ғазал, рубоӣ, достон, ҳикоя, роман, драма ва дигар жанрҳо.",
      minGrade: 4, maxGrade: 11,
      cat: "art",
      accent: "#7c2d12",
      emoji: "🎭",
      isNew: true,
      ready: true,
      keys: "жанр шеър ғазал рубоӣ достон ҳикоя роман janrho genre",
      icon: ic("🎭", "#7c2d12", "#ea580c")
    },
    {
      id: "adab-zindagi",
      num: 7,
      folder: "07-adab-zindagi",
      title: "Адабиёт ва зиндагӣ",
      desc: "Дӯстӣ, ватандӯстӣ, ростқавлӣ ва эҳтиром — ҳикояҳои ҳаётӣ.",
      minGrade: 1, maxGrade: 9,
      cat: "tj",
      accent: "#0f766e",
      emoji: "❤️",
      isNew: true,
      ready: true,
      keys: "аҳлоқ дӯстӣ ватан ҳикоя adab zindagi morals",
      icon: ic("❤️", "#0f766e", "#14b8a6")
    },
    {
      id: "ozmoishgoh",
      num: 8,
      folder: "08-ozmoishgoh",
      title: "Озмоишгоҳи адабӣ",
      desc: "Сохтори асар, ҷойи холӣ, тартиби ҷумлаҳо ва таҳлили шеър — худат иҷро кун!",
      minGrade: 3, maxGrade: 11,
      cat: "lab",
      accent: "#1d4ed8",
      emoji: "🔬",
      isNew: true,
      ready: true,
      keys: "озмоиш лаборатория таҳлил машқ ozmoishgoh lab",
      icon: ic("🔬", "#1d4ed8", "#60a5fa")
    },
    {
      id: "taqvim",
      num: 9,
      folder: "09-taqvim",
      title: "Тақвими адабӣ",
      desc: "Санаҳои таваллуд, вафот ва нашри асарҳои муҳим дар хати замон.",
      minGrade: 4, maxGrade: 11,
      cat: "library",
      accent: "#991b1b",
      emoji: "📅",
      isNew: true,
      ready: true,
      keys: "тақвим сана таваллуд нашр taqvim calendar",
      icon: ic("📅", "#991b1b", "#ef4444")
    },
    {
      id: "boziho",
      num: 10,
      folder: "10-boziho",
      title: "Бозиҳои адабӣ",
      desc: "«Муаллифро ёб», «Асарро шинос», «Қаҳрамон кист?» ва викторинаҳои дигар.",
      minGrade: 3, maxGrade: 11,
      cat: "game",
      accent: "#a16207",
      emoji: "🎮",
      isNew: true,
      ready: true,
      keys: "бозӣ викторина муаллиф асар boziho games",
      icon: ic("🎮", "#a16207", "#eab308")
    },
    {
      id: "testho",
      num: 11,
      folder: "11-testho",
      title: "Тестҳои адабиёт",
      desc: "Саволҳо аз адибон, асарҳо, жанрҳо ва иқтибосҳо — се сатҳи душворӣ.",
      minGrade: 3, maxGrade: 11,
      cat: "test",
      accent: "#4338ca",
      emoji: "📝",
      isNew: false,
      ready: true,
      keys: "тест савол адабиёт testho quiz",
      icon: ic("📝", "#4338ca", "#818cf8")
    },
    {
      id: "ejod",
      num: 12,
      folder: "12-ejod",
      title: "Асари ман",
      desc: "Ҳикояи кӯтоҳ ё шеър эҷод кунед — сарлавҳа, матн ва нигоҳдорӣ.",
      minGrade: 3, maxGrade: 11,
      cat: "lab",
      accent: "#065f46",
      emoji: "🖋️",
      isNew: true,
      ready: true,
      keys: "эҷод навиштан ҳикоя шеър ejod write create",
      icon: ic("🖋️", "#065f46", "#34d399")
    }
  ];

  // ---------- Машқҳои озмоишгоҳ ----------
  const LABS = [
    { num: 1,  mod: "08-ozmoishgoh", exp: "structure", title: "Сохтори асар",            goal: "Қисмҳои асарро аз муқаддима то анҷом гузоред.",        minGrade: 4, maxGrade: 11, emoji: "🧩" },
    { num: 2,  mod: "08-ozmoishgoh", exp: "blank",     title: "Ҷойи холиро пур кун",    goal: "Калимаҳои гумшудаи матнро дуруст интихоб кунед.",        minGrade: 3, maxGrade: 9,  emoji: "✏️" },
    { num: 3,  mod: "08-ozmoishgoh", exp: "order",     title: "Ҷумлаҳоро ба тартиб гузор", goal: "Қисмҳои ҳикояро ба тартиби дуруст бароред.",         minGrade: 3, maxGrade: 9,  emoji: "🔀" },
    { num: 4,  mod: "08-ozmoishgoh", exp: "words",     title: "Калимаҳои бадеӣ",        goal: "Маънои ибора ва маҷозҳоро муайян кунед.",              minGrade: 5, maxGrade: 11, emoji: "📖" },
    { num: 5,  mod: "08-ozmoishgoh", exp: "poem",      title: "Таҳлили шеър",           goal: "Мавзӯъ, ғоя ва эҳсосоти шеърро муайян кунед.",         minGrade: 6, maxGrade: 11, emoji: "🎤" },
    { num: 6,  mod: "08-ozmoishgoh", exp: "hero",      title: "Қаҳрамонро таҳлил кун",  goal: "Хислат ва рафтори қаҳрамони асарро бинед.",            minGrade: 4, maxGrade: 11, emoji: "🦸" },
    { num: 7,  mod: "06-janrho",     exp: "match",     title: "Жанрро муайян кун",      goal: "Намунаи матнро ба жанри мувофиқ пайваст кунед.",       minGrade: 5, maxGrade: 11, emoji: "🎭" },
    { num: 8,  mod: "10-boziho",     exp: "author",    title: "Муаллифро ёб",           goal: "Асарро ба муаллифаш пайваст кунед.",                   minGrade: 4, maxGrade: 11, emoji: "✍️" },
    { num: 9,  mod: "12-ejod",       exp: "write",     title: "Асари хурд навис",       goal: "Ҳикоя ё шеъри худро эҷод кунед.",                      minGrade: 3, maxGrade: 11, emoji: "🖋️" }
  ];

  // ---------- Китобхона ва музей ----------
  const ATLAS = [
    { id: "at-lib",     title: "Китобхонаи электронӣ",    sub: "Китобҳо, ҳикояҳо ва шеърҳо барои ҳар синф",     mod: "03-kitobxona",  exp: "explore",  emoji: "📖" },
    { id: "at-poem",    title: "Шеърхонӣ",                sub: "Шеърҳои тоҷикро хонед ва гӯш кунед",            mod: "04-sherxoni",   exp: "explore",  emoji: "🎤" },
    { id: "at-muzey",   title: "Музейи адабӣ",            sub: "Дастнависҳо ва хона-музейҳои адибон",           mod: "05-muzey",      exp: "explore",  emoji: "🏛️" },
    { id: "at-taqvim",  title: "Тақвими адабӣ",           sub: "Санаҳои муҳими адабиёт дар хати замон",         mod: "09-taqvim",     exp: "explore",  emoji: "📅" },
    { id: "at-ayni",    title: "Садриддин Айнӣ",          sub: "Асосгузори адабиёти муосири тоҷик",             mod: "01-adibon-tj",  exp: "ayni",     emoji: "📚" },
    { id: "at-rudaki",  title: "Рӯдакӣ",                  sub: "Бобои шеъри форсӣ-тоҷикӣ",                      mod: "01-adibon-tj",  exp: "rudaki",   emoji: "🎵" }
  ];

  // ---------- Мавзӯъҳои тест ----------
  const TESTS = [
    { id: "t-tj",     title: "Адибони тоҷик",      topic: "tj",     emoji: "📚", desc: "Рӯдакӣ то Лоиқ ва муосирон." },
    { id: "t-world",  title: "Адибони ҷаҳон",      topic: "world",  emoji: "🌍", desc: "Ҳомер, Шекспир, Пушкин ва дигарон." },
    { id: "t-genre",  title: "Жанрҳо ва истилоҳот", topic: "genre",  emoji: "🎭", desc: "Шеър, достон, роман, ғазал…" },
    { id: "t-quote",  title: "Иқтибосҳо",          topic: "quote",  emoji: "💬", desc: "Кӣ гуфтааст? Муаллифро ёбед." },
    { id: "t-hero",   title: "Қаҳрамонҳои асар",   topic: "hero",   emoji: "🦸", desc: "Қаҳрамон ва китобашро пайваст кунед." },
    { id: "t-mixed",  title: "Омехта (ҳама)",       topic: "mixed",  emoji: "🏆", desc: "Саволҳои умумии адабиёт." }
  ];

  // ---------- Бозиҳо ----------
  const GAMES = [
    { id: "g-author", title: "Муаллифро ёб",           g: "author", emoji: "✍️", desc: "Асарро ба муаллифаш пайваст кунед.",        minGrade: 4 },
    { id: "g-work",   title: "Асарро шинос",           g: "work",   emoji: "📖", desc: "Аз рӯи тавсиф асарро муайян кунед.",        minGrade: 5 },
    { id: "g-hero",   title: "Қаҳрамон кист?",          g: "hero",   emoji: "🦸", desc: "Қаҳрамонро ба асараш пайваст кунед.",      minGrade: 5 },
    { id: "g-quote",  title: "Кӣ гуфтааст?",            g: "quote",  emoji: "💬", desc: "Соҳиби иқтибосро муайян кунед.",           minGrade: 6 },
    { id: "g-genre",  title: "Жанрро муайян кун",       g: "genre",  emoji: "🎭", desc: "Намунаи матнро ба жанраш пайваст кунед.",  minGrade: 5, mod: "06-janrho", exp: "match" },
    { id: "g-blank",  title: "Ибораро пур кун",         g: "blank",  emoji: "✏️", desc: "Ҷойи холии матнро пур кунед.",             minGrade: 3, mod: "08-ozmoishgoh", exp: "blank" }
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

  global.OACatalog = {
    GRADE_GROUPS, CATEGORIES, MODULES, LABS, ATLAS, TESTS, MINIGAMES: GAMES,
    groupForGrade, themeForGrade, moduleByFolder
  };
})(window);
