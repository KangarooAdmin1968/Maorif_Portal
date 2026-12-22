(function(global){
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_step",   title: "Оғози сафар",          desc: "Аввалин машқ ё озмоишро ба анҷом расондед",           icon: "🌱", check: p => p.totalSessions >= 1 },
    { id: "active_5",     title: "Кошифи адаб",          desc: "5 машқ ё озмоишро анҷом додед",                        icon: "🔥", check: p => p.totalSessions >= 5 },
    { id: "active_15",    title: "Дӯстдори китоб",       desc: "15 машқ ё озмоишро анҷом додед",                       icon: "📖", check: p => p.totalSessions >= 15 },
    { id: "perfect_100",  title: "Аълочӣ (100%)",        desc: "Дар як озмоиш бе ягон хато ҷавоб додед",               icon: "💯", check: (p, r) => r && r.accuracy === 100 && r.total >= 5 },
    { id: "tj_master",    title: "Шиносандаи адибон",    desc: "Модули «Адибони тоҷик»-ро анҷом додед",                icon: "📚", check: (p, r) => r && r.gameId === "adibon-tj" },
    { id: "world_master", title: "Саёҳи адаби ҷаҳон",    desc: "Модули «Адибони ҷаҳон»-ро анҷом додед",                icon: "🌍", check: (p, r) => r && r.gameId === "adibon-jahon" },
    { id: "librarian",    title: "Китобдори ҷавон",      desc: "«Китобхонаи электронӣ»-ро кушоед ва ҷустуҷӯ кунед",    icon: "📖", check: (p, r) => r && r.gameId === "kitobxona" },
    { id: "poet",         title: "Шеършинос",            desc: "«Шеърхонӣ»-ро оғоз кардед",                            icon: "🎤", check: (p, r) => r && r.gameId === "sherxoni" },
    { id: "museum",       title: "Нигаҳбони осорхона",   desc: "«Музейи адабӣ»-ро тамошо кардед",                      icon: "🏛️", check: (p, r) => r && r.gameId === "muzey" },
    { id: "genre",        title: "Жанршинос",            desc: "«Жанрҳои адабӣ»-ро анҷом додед",                       icon: "🎭", check: (p, r) => r && r.gameId === "janrho" },
    { id: "analyzer",     title: "Таҳлилгари ҷавон",     desc: "«Озмоишгоҳи адабӣ»-ро санҷидед",                       icon: "🔬", check: (p, r) => r && r.gameId === "ozmoishgoh" },
    { id: "creator",      title: "Эҷодкори наврас",      desc: "Аввалин асаратонро дар «Асари ман» сохтед",            icon: "🖋️", check: (p, r) => r && r.gameId === "ejod" },
    { id: "stars_10",     title: "Ситорачин",            desc: "10 ситора ҷамъ кардед",                                icon: "⭐", check: p => p.totalStars >= 10 },
    { id: "stars_25",     title: "Ситораи тиллоӣ",       desc: "25 ситора ҷамъ кардед",                                icon: "🌟", check: p => p.totalStars >= 25 },
    { id: "score_500",    title: "Қаҳрамони холҳо",      desc: "Беш аз 500 хол ба даст овардед",                       icon: "🏆", check: p => p.totalScore >= 500 },
    { id: "explorer_3",   title: "Кошиф",                desc: "Дар 3 модули гуногун машқ кардед",                     icon: "🧭", check: p => Object.keys(p.games).length >= 3 },
    { id: "explorer_8",   title: "Донишманди адаб",      desc: "Дар 8 модули гуногун машқ кардед",                     icon: "🦉", check: p => Object.keys(p.games).length >= 8 },
    { id: "master_12",    title: "Устоди Олами адабиёт", desc: "Ҳамаи 12 модулро санҷидед",                            icon: "👑", check: p => Object.keys(p.games).length >= 12 },
    { id: "lab_master",   title: "Устоди таҳқиқот",      desc: "Дар як модул 5 маротиба машқ кардед",                  icon: "🧪", check: p => Object.values(p.games).some(g => g.plays >= 5) }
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
      return "Натиҷаи хуб! Боз як машқи кӯтоҳ гузаронед, то дурустиро ба 90%+ расонед.";
    }
    return "Офарин барои кӯшиш! Асарҳоро боз хонед ва такрор кунед — адабиёт аз фаҳмидан оғоз мешавад.";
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

  global.OARewards = { ACHIEVEMENTS, calcStars, medalForAccuracy, recommendation, evaluateAchievements };
})(window);
