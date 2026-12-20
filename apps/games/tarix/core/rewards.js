(function(global){
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_step",   title: "Оғози сафар",         desc: "Аввалин таҳқиқот ё озмоишро ба анҷом расондед",      icon: "🌱", check: p => p.totalSessions >= 1 },
    { id: "active_5",     title: "Кошифи таърих",       desc: "5 таҳқиқот ё озмоишро анҷом додед",                  icon: "🔥", check: p => p.totalSessions >= 5 },
    { id: "active_15",    title: "Дӯстдори таърих",     desc: "15 таҳқиқот ё озмоишро анҷом додед",                 icon: "🎓", check: p => p.totalSessions >= 15 },
    { id: "perfect_100",  title: "Аълочӣ (100%)",       desc: "Дар як озмоиш бе ягон хато ҷавоб додед",             icon: "💯", check: (p, r) => r && r.accuracy === 100 && r.total >= 5 },
    { id: "antique",      title: "Бостоншиноси ҷавон",  desc: "Модули «Давраҳои қадим»-ро анҷом додед",             icon: "🏺", check: (p, r) => r && r.gameId === "davraho-qadim" },
    { id: "somoni",       title: "Вориси Сомониён",     desc: "Модули «Давлатҳои бостон»-ро анҷом додед",           icon: "👑", check: (p, r) => r && r.gameId === "davlatho-boston" },
    { id: "silkroad",     title: "Саёҳи Роҳи Абрешим",  desc: "Модули «Роҳи Абрешим»-ро анҷом додед",               icon: "🐫", check: (p, r) => r && r.gameId === "rohi-abreshim" },
    { id: "geographer",   title: "Хариташинос",         desc: "«Харитаи таърихӣ»-ро анҷом додед",                   icon: "🗺️", check: (p, r) => r && r.gameId === "xarita-tarixi" },
    { id: "chronolog",    title: "Устоди хронология",   desc: "«Хати замони таърих»-ро анҷом додед",                icon: "⏳", check: (p, r) => r && r.gameId === "xronologiya" },
    { id: "curator",      title: "Нигаҳбони осорхона",  desc: "«Осорхонаи виртуалӣ»-ро анҷом додед",                icon: "🏛️", check: (p, r) => r && r.gameId === "osorxona" },
    { id: "researcher",   title: "Муҳаққиқи ҷавон",     desc: "«Таҳқиқоти таърихӣ»-ро анҷом додед",                 icon: "🔎", check: (p, r) => r && r.gameId === "tahqiqot" },
    { id: "stars_10",     title: "Ситорачин",           desc: "10 ситора ҷамъ кардед",                              icon: "⭐", check: p => p.totalStars >= 10 },
    { id: "stars_25",     title: "Ситораи тиллоӣ",      desc: "25 ситора ҷамъ кардед",                              icon: "🌟", check: p => p.totalStars >= 25 },
    { id: "score_500",    title: "Қаҳрамони холҳо",     desc: "Беш аз 500 хол ба даст овардед",                     icon: "🏆", check: p => p.totalScore >= 500 },
    { id: "explorer_3",   title: "Кошиф",               desc: "Дар 3 модули гуногун машқ кардед",                   icon: "🧭", check: p => Object.keys(p.games).length >= 3 },
    { id: "explorer_8",   title: "Таърихшинос",         desc: "Дар 8 модули гуногун машқ кардед",                   icon: "🦉", check: p => Object.keys(p.games).length >= 8 },
    { id: "master_16",    title: "Устоди Олами таърих", desc: "Ҳамаи 16 модулро санҷидед",                          icon: "👑", check: p => Object.keys(p.games).length >= 16 },
    { id: "lab_master",   title: "Устоди таҳқиқот",     desc: "Дар як модул 5 маротиба таҳқиқот гузарондед",        icon: "🧪", check: p => Object.values(p.games).some(g => g.plays >= 5) }
  ];

  function calcStars(accuracy, won){
    if(won === false){
      return accuracy >= 60 ? 1 : 0;
    }
    if(accuracy >= 90) return 3;
    if(accuracy >= 65) return 2;
    return accuracy >= 35 ? 1 : 0;
  }

  function medalForAccuracy(accuracy){
    if(accuracy >= 92) return { icon: "🥇", name: "Медали тиллоӣ" };
    if(accuracy >= 75) return { icon: "🥈", name: "Медали нуқрагӣ" };
    if(accuracy >= 55) return { icon: "🥉", name: "Медали биринҷӣ" };
    return { icon: "🌱", name: "Қадами хуб" };
  }

  function recommendation(res){
    if(res.tip) return res.tip;
    if(res.accuracy >= 92){
      if(res.diff === "easy") return "Олиҷаноб! Акнун дараҷаи «Миёна»-ро санҷед.";
      if(res.diff === "med") return "Баробар! Ба дараҷаи «Душвор» гузаред.";
      return "Офарин! Шумо ин мавзӯъро аъло аз худ кардед — модули навро санҷед!";
    }
    if(res.accuracy >= 70){
      return "Натиҷаи хуб! Боз як таҳқиқоти кӯтоҳ гузаронед, то дурустиро ба 90%+ расонед.";
    }
    return "Офарин барои кӯшиш! Воқеаҳоро боз бинед ва такрор кунед — таърих аз фаҳмидан оғоз мешавад.";
  }

  function evaluateAchievements(profile, lastResult){
    const unlocked = [];
    for(const a of ACHIEVEMENTS){
      if(!profile.achievements.includes(a.id) && a.check(profile, lastResult)){
        profile.achievements.push(a.id);
        unlocked.push(a);
      }
    }
    return unlocked;
  }

  global.OTRewards = { ACHIEVEMENTS, calcStars, medalForAccuracy, recommendation, evaluateAchievements };
})(window);
