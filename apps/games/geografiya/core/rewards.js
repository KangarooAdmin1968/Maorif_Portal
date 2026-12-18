(function(global){
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_step", title: "Оғози нек", desc: "Аввалин машқро ба анҷом расондед", icon: "🌱", check: p => p.totalSessions >= 1 },
    { id: "active_5", title: "Кошифи навкор", desc: "5 машқро анҷом додед", icon: "🔥", check: p => p.totalSessions >= 5 },
    { id: "active_15", title: "Дӯстдори география", desc: "15 машқро анҷом додед", icon: "🎓", check: p => p.totalSessions >= 15 },
    { id: "perfect_100", title: "Аълочӣ (100%)", desc: "Дар як машқ бе ягон хато ҷавоб додед", icon: "💯", check: (p, r) => r && r.accuracy === 100 && r.total >= 5 },
    { id: "vatan", title: "Дӯстдори Ватан", desc: "Бахши «Тоҷикистон, Суғд ва Зафаробод»-ро анҷом додед", icon: "⛰️", check: (p, r) => r && r.gameId === "tojikiston" },
    { id: "stars_10", title: "Ситорачин", desc: "10 ситора ҷамъ кардед", icon: "⭐", check: p => p.totalStars >= 10 },
    { id: "stars_25", title: "Ситораи тиллоӣ", desc: "25 ситора ҷамъ кардед", icon: "🌟", check: p => p.totalStars >= 25 },
    { id: "score_500", title: "Қаҳрамони холҳо", desc: "Беш аз 500 хол ба даст овардед", icon: "🏆", check: p => p.totalScore >= 500 },
    { id: "explorer_3", title: "Кошиф", desc: "Дар 3 модули гуногун машқ кардед", icon: "🧭", check: p => Object.keys(p.games).length >= 3 },
    { id: "explorer_6", title: "Сайёҳи ҷаҳон", desc: "Дар 6 модули гуногун машқ кардед", icon: "🦉", check: p => Object.keys(p.games).length >= 6 },
    { id: "master_9", title: "Устоди Олами география", desc: "Ҳамаи 9 модулро санҷидед", icon: "👑", check: p => Object.keys(p.games).length >= 9 },
    { id: "lab_master", title: "Машқгари фаъол", desc: "Дар як модул 5 маротиба машқ кардед", icon: "🧪", check: p => Object.values(p.games).some(g => g.plays >= 5) }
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
      return "Натиҷаи хуб! Боз як машки кӯтоҳ гузаронед, то дурустиро ба 90%+ расонед.";
    }
    return "Офарин барои кӯшиш! Харитаро боре дигар омӯзед ва машқро такрор кунед — география аз кашфиёт оғоз мешавад.";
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

  global.OGRewards = { ACHIEVEMENTS, calcStars, medalForAccuracy, recommendation, evaluateAchievements };
})(window);
