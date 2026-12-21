(function(global){
  "use strict";

  // ---------- Гурӯҳҳои синфӣ ва мавзӯъҳои таълимӣ ----------
  const GRADE_GROUPS = [
    {
      id: "1-4",
      title: "Синфҳои 1–4",
      subtitle: "Гузашта, оила, шаҳри мо, ёдгориҳо ва қаҳрамонҳо",
      grades: [1, 2, 3, 4],
      theme: "theme-junior",
      badge: "🌱 Синфҳои ибтидоӣ",
      topics: [
        "Оила ва таърихи хонавода",
        "Шаҳр ва деҳаи мо",
        "Ёдгориҳои таърихии наздик",
        "Ҳикояҳо ва афсонаҳои қадим",
        "Қаҳрамонҳои таърихӣ",
        "Рамзҳои давлатии Тоҷикистон",
        "Айём ва ҷашнҳои миллӣ",
        "Таърихи мактаб ва маҳалла"
      ]
    },
    {
      id: "5-9",
      title: "Синфҳои 5–9",
      subtitle: "Таърихи қадим, тамаддунҳо, Сомониён ва асрҳои миёна",
      grades: [5, 6, 7, 8, 9],
      theme: "theme-middle",
      badge: "📗 Синфҳои миёна",
      topics: [
        "Ҷомеаи ибтидоӣ",
        "Тамаддунҳои қадими ҷаҳон",
        "Саразм ва таърихи қадимаи минтақа",
        "Суғд, Бохтар ва Хуталон",
        "Ҳахоманишиён ва Мақдуния",
        "Давлати Сомониён",
        "Роҳи Абрешим",
        "Шаҳрҳои қадимаи Осиёи Марказӣ",
        "Асрҳои миёна ва Темуриён",
        "Таърихи ҷаҳон"
      ]
    },
    {
      id: "10-11",
      title: "Синфҳои 10–11",
      subtitle: "Таърихи нав ва муосир, Шӯравӣ, Истиқлол ва ҷаҳонишавӣ",
      grades: [10, 11],
      theme: "theme-senior",
      badge: "🎓 Синфҳои болоӣ",
      topics: [
        "Таърихи давлатдории тоҷикон",
        "Осиёи Марказӣ дар асри XIX",
        "Тоҷикистони Шӯравӣ",
        "Ҷанги Бузурги Ватанӣ",
        "Истиқлолияти Ҷумҳурии Тоҷикистон",
        "Таърихи асри XX",
        "Сарчашмашиносии таърихӣ",
        "Сабаб ва натиҷаи воқеаҳои таърихӣ",
        "Ҷаҳонишавӣ ва ҳамкории байналмилалӣ"
      ]
    }
  ];

  // ---------- Категорияҳо ----------
  const CATEGORIES = [
    { id: "all",    label: "Ҳама",                emoji: "🌍" },
    { id: "tj",     label: "Таърихи Тоҷикистон",  emoji: "🇹🇯" },
    { id: "ca",     label: "Осиёи Марказӣ",       emoji: "🏔️" },
    { id: "world",  label: "Таърихи ҷаҳон",       emoji: "🌐" },
    { id: "people", label: "Шахсиятҳо",           emoji: "👤" },
    { id: "heroes", label: "Қаҳрамонон",          emoji: "🎖️" },
    { id: "symbols",label: "Рамзҳои давлатӣ",     emoji: "🇹🇯" },
    { id: "map",    label: "Харита ва хронология",emoji: "🗺️" },
    { id: "museum", label: "Осорхона ва сарчашма",emoji: "🏛️" },
    { id: "lab",    label: "Таҳқиқот",            emoji: "🔎" },
    { id: "test",   label: "Тестҳо",              emoji: "📝" },
    { id: "game",   label: "Бозиҳо",              emoji: "🎮" }
  ];

  // ---------- Иконкаҳои содда барои кортҳо ----------
  function ic(emoji, c1, c2){
    return `<svg viewBox="0 0 64 64"><defs><linearGradient id="g${emoji.codePointAt(0)}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect x="6" y="6" width="52" height="52" rx="14" fill="url(#g${emoji.codePointAt(0)})"/><text x="32" y="44" font-size="32" text-anchor="middle">${emoji}</text></svg>`;
  }

  // ---------- Модулҳо ----------
  const MODULES = [
    {
      id: "davraho-qadim",
      num: 1,
      folder: "01-davraho-qadim",
      title: "Давраҳои қадим",
      desc: "Саразм, Суғд, Бохтар ва Хуталон — аз ҷамъоварӣ то шаҳрҳои аввалин дар сарзамини мо.",
      minGrade: 4, maxGrade: 9,
      cat: "tj",
      accent: "#b45309",
      emoji: "🏺",
      isNew: true,
      ready: true,
      keys: "саразм суғд бохтар хуталон қадим davraho qadim",
      icon: ic("🏺", "#b45309", "#d97706")
    },
    {
      id: "davlatho-boston",
      num: 2,
      folder: "02-davlatho-boston",
      title: "Давлатҳои бостон",
      desc: "Ҳахоманишиён, Кӯшониён, Сосониён, Тоҳириён, Саффориён ва Сомониён.",
      minGrade: 5, maxGrade: 11,
      cat: "tj",
      accent: "#92400e",
      emoji: "👑",
      isNew: true,
      ready: true,
      keys: "ҳахоманишӣ кӯшониён сосониён тоҳириён саффориён сомониён davlatho boston",
      icon: ic("👑", "#92400e", "#b45309")
    },
    {
      id: "rohi-abreshim",
      num: 3,
      folder: "03-rohi-abreshim",
      title: "Роҳи Абрешим",
      desc: "Роҳи тиҷоратии бузург аз Чин то Рум — шаҳрҳо, робитаҳо ва фарҳанги Осиёи Марказӣ.",
      minGrade: 5, maxGrade: 11,
      cat: "ca",
      accent: "#0f766e",
      emoji: "🐫",
      isNew: true,
      ready: true,
      keys: "роҳи абрешим тиҷорат осиёи марказӣ rohi abreshim silk road",
      icon: ic("🐫", "#0f766e", "#14b8a6")
    },
    {
      id: "shahrho-qadim",
      num: 4,
      folder: "04-shahrho-qadim",
      title: "Шаҳрҳои қадима",
      desc: "Самарқанд, Бухоро, Хуҷанд, Панҷакент, Ҳисор ва Мерв — шаҳрҳои ҳазорсола.",
      minGrade: 3, maxGrade: 9,
      cat: "ca",
      accent: "#0e7490",
      emoji: "🕌",
      isNew: true,
      ready: true,
      keys: "самарқанд бухоро хуҷанд панҷакент ҳисор мерв shahrho qadim",
      icon: ic("🕌", "#0e7490", "#22d3ee")
    },
    {
      id: "tamaddunho",
      num: 5,
      folder: "05-tamaddunho",
      title: "Тамаддунҳои қадим",
      desc: "Миср, Байнаннаҳрайн, Ҳинд, Чин, Юнон ва Рим — ҷаҳони бостон.",
      minGrade: 5, maxGrade: 9,
      cat: "world",
      accent: "#a16207",
      emoji: "🗿",
      isNew: true,
      ready: true,
      keys: "миср юнон рим чин ҳинд тамаддун tamaddunho qadim",
      icon: ic("🗿", "#a16207", "#eab308")
    },
    {
      id: "asrho-miyona",
      num: 6,
      folder: "06-asrho-miyona",
      title: "Асрҳои миёна ва нав",
      desc: "Византия, хилофат, муғулҳо, Эҳё ва инқилоби саноатӣ.",
      minGrade: 6, maxGrade: 11,
      cat: "world",
      accent: "#7c2d12",
      emoji: "⚔️",
      isNew: false,
      ready: true,
      keys: "асрҳои миёна византия хилофат муғул эҳё инқилоб asrho miyona",
      icon: ic("⚔️", "#7c2d12", "#b45309")
    },
    {
      id: "xarita-tarixi",
      num: 7,
      folder: "07-xarita-tarixi",
      title: "Харитаи таърихӣ",
      desc: "Харитаи интерактивии Осиёи Марказӣ — давлатҳо, шаҳрҳо ва тағйирёбии ҳудудҳо.",
      minGrade: 5, maxGrade: 11,
      cat: "map",
      accent: "#166534",
      emoji: "🗺️",
      isNew: true,
      ready: true,
      keys: "харита ҳудуд давлат минтақа xarita tarixi map",
      icon: ic("🗺️", "#166534", "#22c55e")
    },
    {
      id: "xronologiya",
      num: 8,
      folder: "08-xronologiya",
      title: "Хати замони таърих",
      desc: "Хронологияи интерактивӣ аз Саразм то рӯзҳои мо — Тоҷикистон ва ҷаҳон якҷо.",
      minGrade: 4, maxGrade: 11,
      cat: "map",
      accent: "#1d4ed8",
      emoji: "⏳",
      isNew: true,
      ready: true,
      keys: "хронология хати замон сана воқеа xronologiya timeline",
      icon: ic("⏳", "#1d4ed8", "#60a5fa")
    },
    {
      id: "shaxsiyatho",
      num: 9,
      folder: "09-shaxsiyatho",
      title: "Шахсиятҳои таърихӣ",
      desc: "Исмоили Сомонӣ, Рӯдакӣ, Фирдавсӣ, Ибни Сино, Улуғбек, Темур, Айнӣ ва дигарон.",
      minGrade: 4, maxGrade: 11,
      cat: "people",
      accent: "#6d28d9",
      emoji: "👤",
      isNew: true,
      ready: true,
      keys: "шахсият сомонӣ рӯдакӣ фирдавсӣ ибни сино улуғбек темур айнӣ shaxsiyatho",
      icon: ic("👤", "#6d28d9", "#a78bfa")
    },
    {
      id: "osorxona",
      num: 10,
      folder: "10-osorxona",
      title: "Осорхонаи виртуалӣ",
      desc: "Саразм, Панҷакенти қадим, Ҳисор, Муғ, Пирамидаҳо, Акропол ва Колизей.",
      minGrade: 3, maxGrade: 11,
      cat: "museum",
      accent: "#b45309",
      emoji: "🏛️",
      isNew: true,
      ready: true,
      keys: "осорхона музей ёдгорӣ саразм панҷакент ҳисор osorxona museum",
      icon: ic("🏛️", "#b45309", "#f59e0b")
    },
    {
      id: "sarchashma",
      num: 11,
      folder: "11-sarchashma",
      title: "Сарчашмаҳои таърихӣ",
      desc: "Ҳуҷҷатҳо, катибаҳо, тангаҳо ва осори таърихӣ — мисли муҳаққиқ таҳлил кунед.",
      minGrade: 7, maxGrade: 11,
      cat: "museum",
      accent: "#713f12",
      emoji: "📜",
      isNew: false,
      ready: true,
      keys: "сарчашма ҳуҷҷат катиба танга муҳаққиқ sarchashma source",
      icon: ic("📜", "#713f12", "#a16207")
    },
    {
      id: "tahqiqot",
      num: 12,
      folder: "12-tahqiqot",
      title: "Таҳқиқоти таърихӣ",
      desc: "Тартиби воқеаҳо, муайян кардани давра ва сабаб-натиҷа — мисли муҳаққиқ кор кунед!",
      minGrade: 5, maxGrade: 11,
      cat: "lab",
      accent: "#0e7490",
      emoji: "🔎",
      isNew: true,
      ready: true,
      keys: "таҳқиқот тартиб давра сабаб натиҷа tahqiqot research",
      icon: ic("🔎", "#0e7490", "#38bdf8")
    },
    {
      id: "tj-shuravi",
      num: 13,
      folder: "13-tj-shuravi",
      title: "Тоҷикистони Шӯравӣ",
      desc: "1924, 1929, Ҷанги Бузурги Ватанӣ, маориф, саноат ва фарҳанг.",
      minGrade: 6, maxGrade: 11,
      cat: "tj",
      accent: "#991b1b",
      emoji: "⭐",
      isNew: false,
      ready: true,
      keys: "шӯравӣ 1924 1929 ҷанги бузург tj shuravi soviet",
      icon: ic("⭐", "#991b1b", "#ef4444")
    },
    {
      id: "tj-istiqlol",
      num: 14,
      folder: "14-tj-istiqlol",
      title: "Тоҷикистони соҳибистиқлол",
      desc: "9 сентябри 1991, Конститутсия, рамзҳои давлатӣ ва дастовардҳои истиқлол.",
      minGrade: 5, maxGrade: 11,
      cat: "tj",
      accent: "#b91c1c",
      emoji: "🇹🇯",
      isNew: true,
      ready: true,
      keys: "истиқлол 1991 конститутсия рамз tj istiqlol",
      icon: ic("🇹🇯", "#b91c1c", "#f59e0b")
    },
    {
      id: "testho",
      num: 15,
      folder: "15-testho",
      title: "Тестҳои таърих",
      desc: "Саволҳо аз ҳамаи мавзӯъҳо — аз Тоҷикистон то таърихи ҷаҳон.",
      minGrade: 3, maxGrade: 11,
      cat: "test",
      accent: "#1d4ed8",
      emoji: "📝",
      isNew: false,
      ready: true,
      keys: "тест савол ҷавоб testho quiz",
      icon: ic("📝", "#1d4ed8", "#60a5fa")
    },
    {
      id: "boziho",
      num: 16,
      folder: "16-boziho",
      title: "Бозиҳои таърих",
      desc: "«Санаи дурустро ёб», «Шахсияти шинос», «Пештар ё баъдтар?» ва бозиҳои дигар.",
      minGrade: 3, maxGrade: 11,
      cat: "game",
      accent: "#047857",
      emoji: "🎮",
      isNew: false,
      ready: true,
      keys: "бозӣ омӯзишӣ boziho game",
      icon: ic("🎮", "#047857", "#34d399")
    },
    {
      id: "qahramonon",
      num: 17,
      folder: "17-qahramonon",
      title: "Қаҳрамонони Тоҷикистон",
      desc: "Соҳибони унвони «Қаҳрамони Тоҷикистон», қаҳрамонони ҶБВ, муборизон ва хизматнишондодаҳо.",
      minGrade: 1, maxGrade: 11,
      cat: "heroes",
      accent: "#92400e",
      emoji: "🎖️",
      isNew: true,
      ready: true,
      keys: "қаҳрамон тоҷикистон айнӣ ғафуров турсунзода темурмалик спитамен qahramonon heroes",
      icon: ic("🎖️", "#92400e", "#d97706")
    },
    {
      id: "ramzho",
      num: 18,
      folder: "18-ramzho",
      title: "Рамзҳои давлатӣ",
      desc: "Парчам, Нишон ва Суруди миллии Тоҷикистон — маъно, таърих ва омӯзиши интерактивӣ.",
      minGrade: 1, maxGrade: 11,
      cat: "symbols",
      accent: "#b91c1c",
      emoji: "🇹🇯",
      isNew: true,
      ready: true,
      keys: "парчам нишон суруд миллӣ рамз давлатӣ ramzho symbols flag emblem anthem",
      icon: ic("🇹🇯", "#b91c1c", "#f59e0b")
    }
  ];

  // ---------- Таҳқиқоти таърихӣ (лаборатория) ----------
  const LABS = [
    { num: 1,  mod: "12-tahqiqot", exp: "order",  title: "Тартиби воқеаҳо",            goal: "Воқеаҳои таърихиро аз қадим ба нав гузоред.",          minGrade: 5, maxGrade: 11, emoji: "⏳" },
    { num: 2,  mod: "12-tahqiqot", exp: "era",    title: "Давраро муайян кун",         goal: "Аз рӯи тавсиф давраи таърихиро муайян кунед.",        minGrade: 6, maxGrade: 11, emoji: "🏺" },
    { num: 3,  mod: "07-xarita-tarixi", exp: "map", title: "Харитаи таърихӣ",          goal: "Давлатҳо ва шаҳрҳои қадимро дар харита омӯзед.",       minGrade: 5, maxGrade: 11, emoji: "🗺️" },
    { num: 4,  mod: "11-sarchashma", exp: "doc",  title: "Таҳлили ҳуҷҷати таърихӣ",   goal: "Ҳуҷҷатро мисли муҳаққиқ таҳлил кунед.",               minGrade: 8, maxGrade: 11, emoji: "📜" },
    { num: 5,  mod: "10-osorxona", exp: "game",   title: "Ёдгориро шинос",            goal: "Ёдгории таърихиро аз рӯи тавсиф муайян кунед.",       minGrade: 4, maxGrade: 9,  emoji: "🏛️" },
    { num: 6,  mod: "11-sarchashma", exp: "sort", title: "Аввалия ё дуюмдараҷа?",     goal: "Намуди сарчашмаро фарқ кунед.",                        minGrade: 8, maxGrade: 11, emoji: "🔍" },
    { num: 7,  mod: "12-tahqiqot", exp: "cause",  title: "Сабаб ва натиҷа",           goal: "Сабаб ва оқибати воқеаҳоро пайваст кунед.",           minGrade: 7, maxGrade: 11, emoji: "🔗" },
    { num: 8,  mod: "09-shaxsiyatho", exp: "game", title: "Шахсиятро шинос",          goal: "Аз рӯи маълумот шахсияти таърихиро муайян кунед.",    minGrade: 4, maxGrade: 11, emoji: "👤" },
    { num: 9,  mod: "08-xronologiya", exp: "line", title: "Хронография соз",          goal: "Воқеаҳоро дар хати замон ҷойгир кунед.",              minGrade: 6, maxGrade: 11, emoji: "📈" },
    { num: 10, mod: "04-shahrho-qadim", exp: "quiz", title: "Шаҳри кадом давра?",     goal: "Шаҳр ва давраи мувофиқро пайваст кунед.",             minGrade: 5, maxGrade: 9,  emoji: "🕌" },
    { num: 11, mod: "03-rohi-abreshim", exp: "map", title: "Роҳи Абрешим",            goal: "Шаҳрҳо ва роҳҳои тиҷоратии қадимро омӯзед.",          minGrade: 6, maxGrade: 11, emoji: "🐫" },
    { num: 12, mod: "12-tahqiqot", exp: "before", title: "Пештар ё баъдтар?",         goal: "Муайян кунед, кадом воқеа пештар рӯй дод.",           minGrade: 5, maxGrade: 11, emoji: "⚖️" }
  ];

  // ---------- Харитаҳо ва ёдгориҳо (атлас) ----------
  const ATLAS = [
    { id: "at-map-tj",   title: "Харитаи таърихии минтақа",  sub: "Давлатҳо ва шаҳрҳои Осиёи Марказӣ",        mod: "07-xarita-tarixi",  exp: "map",      emoji: "🗺️" },
    { id: "at-silkroad", title: "Роҳи Абрешим",              sub: "Роҳи тиҷоратии бузург аз Чин то Рум",      mod: "03-rohi-abreshim",  exp: "map",      emoji: "🐫" },
    { id: "at-sarazm",   title: "Саразм",                    sub: "Шаҳри 5500-сола — мероси ЮНЕСКО",          mod: "10-osorxona",       exp: "sarazm",   emoji: "🏺" },
    { id: "at-panjikent",title: "Панҷакенти қадим",          sub: "Шаҳри суғдиён бо нигораҳои машҳур",        mod: "10-osorxona",       exp: "panjikent",emoji: "🎨" },
    { id: "at-hisor",    title: "Қалъаи Ҳисор",              sub: "Қалъаи 3000-сола дар соҳили Лучоб",        mod: "10-osorxona",       exp: "hisor",    emoji: "🏰" },
    { id: "at-mug",      title: "Ҳуҷҷатҳои кӯҳи Муғ",        sub: "Навиштаҷоти суғдии асри VIII",             mod: "11-sarchashma",     exp: "mug",      emoji: "📜" },
    { id: "at-cities",   title: "Шаҳрҳои қадима",            sub: "Самарқанд, Бухоро, Хуҷанд, Панҷакент",     mod: "04-shahrho-qadim",  exp: "explore",  emoji: "🕌" },
    { id: "at-pyramid",  title: "Пирамидаҳои Миср",          sub: "Ёдгории тамаддуни қадимаи ҷаҳон",          mod: "10-osorxona",       exp: "pyramid",  emoji: "🔺" }
  ];

  // ---------- Мавзӯъҳои тест ----------
  const TESTS = [
    { id: "t-tj",      title: "Таърихи Тоҷикистон",   topic: "tj",     emoji: "🇹🇯", desc: "Давраҳои қадим то Истиқлол." },
    { id: "t-ca",      title: "Осиёи Марказӣ",        topic: "ca",     emoji: "🏔️", desc: "Роҳи Абрешим ва шаҳрҳои минтақа." },
    { id: "t-world",   title: "Таърихи ҷаҳон",        topic: "world",  emoji: "🌐", desc: "Тамаддунҳо, асрҳои миёна ва нав." },
    { id: "t-people",  title: "Шахсиятҳо",            topic: "people", emoji: "👤", desc: "Олимон, шоирон ва ҳокимон." },
    { id: "t-era",     title: "Санаҳо ва давраҳо",    topic: "era",    emoji: "⏳", desc: "Хронология ва санаҳои муҳим." },
    { id: "t-mixed",   title: "Омехта (ҳама мавзӯъҳо)",topic: "mixed", emoji: "🏆", desc: "Саволҳои умумии таърих." }
  ];

  // ---------- Бозиҳо ----------
  const GAMES = [
    { id: "g-sana",   title: "Санаи дурустро ёб",        g: "sana",   emoji: "📅", desc: "Санаи дурусти воқеаро интихоб кунед.",       minGrade: 5 },
    { id: "g-person", title: "Шахсияти таърихиро шинос", g: "person", emoji: "👤", desc: "Аз рӯи маълумот шахсиятро муайян кунед.",    minGrade: 4 },
    { id: "g-order",  title: "Пештар ё баъдтар?",        g: "order",  emoji: "⏳", desc: "Кадом воқеа пештар рӯй дод?",              minGrade: 5 },
    { id: "g-state",  title: "Давлат дар куҷо?",         g: "state",  emoji: "🗺️", desc: "Давлатро ба давра ва ҳудудаш пайваст кунед.",minGrade: 6, mod: "07-xarita-tarixi", exp: "map" },
    { id: "g-era",    title: "Давраро шинос",            g: "era",    emoji: "🏺", desc: "Аз рӯи тавсиф давраро муайян кунед.",       minGrade: 5, mod: "12-tahqiqot", exp: "era" },
    { id: "g-sort",   title: "Воқеаҳоро ба тартиб гузор",g: "order",  emoji: "🔀", desc: "Воқеаҳоро аз қадим ба нав гузоред.",        minGrade: 6, mod: "12-tahqiqot", exp: "order" }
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

  global.OTCatalog = {
    GRADE_GROUPS, CATEGORIES, MODULES, LABS, ATLAS, TESTS, MINIGAMES: GAMES,
    groupForGrade, themeForGrade, moduleByFolder
  };
})(window);
