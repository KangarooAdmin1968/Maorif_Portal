(function(global){
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_step", title: "Оғози нек", desc: "Аввалин таҷриба ё бозиро ба анҷом расондед", icon: "🌱", check: p => p.totalSessions >= 1 },
    { id: "active_5", title: "Химики навкор", desc: "5 таҷриба ё бозиро анҷом додед", icon: "🔥", check: p => p.totalSessions >= 5 },
    { id: "active_15", title: "Дӯстдори лаборатория", desc: "15 таҷриба ё бозиро анҷом додед", icon: "🧪", check: p => p.totalSessions >= 15 },
    { id: "perfect_100", title: "Аълочӣ (100%)", desc: "Дар як бозӣ бе ягон хато ҷавоб додед", icon: "💯", check: (p, r) => r && r.accuracy === 100 && r.total >= 5 },
    { id: "mendeleev", title: "Дӯсти Менделеев", desc: "Ҷадвали давриро кушоед ва бо элементҳо машқ кунед", icon: "🧬", check: (p, r) => r && r.gameId === "mendeleyev" },
    { id: "atomist", title: "Устоди молекула", desc: "Молекулаҳо созед ва дар конструктор машқ кунед", icon: "🔗", check: (p, r) => r && (r.gameId === "molekula" || r.gameId === "atom-lab") },
    { id: "stars_10", title: "Ситорачин", desc: "10 ситора ҷамъ кардед", icon: "⭐", check: p => p.totalStars >= 10 },
    { id: "stars_25", title: "Ситораи тиллоӣ", desc: "25 ситора ҷамъ кардед", icon: "🌟", check: p => p.totalStars >= 25 },
    { id: "score_500", title: "Қаҳрамони холҳо", desc: "Беш аз 500 хол ба даст овардед", icon: "🏆", check: p => p.totalScore >= 500 },
    { id: "explorer_3", title: "Кошиф", desc: "Дар 3 лаборатория ё бозии гуногун машқ кардед", icon: "🧭", check: p => Object.keys(p.games).length >= 3 },
    { id: "explorer_6", title: "Мутахассиси реаксияҳо", desc: "Дар 6 лаборатория ё бозии гуногун машқ кардед", icon: "⚗️", check: p => Object.keys(p.games).length >= 6 },
    { id: "master_16", title: "Ҷавон химик", desc: "Ҳамаи 16 қисмро санҷидед", icon: "👑", check: p => Object.keys(p.games).length >= 16 },
    { id: "lab_master", title: "Устоди таҷрибаҳо", desc: "Дар як лаборатория 5 маротиба таҷриба гузарондед", icon: "🥼", check: p => Object.values(p.games).some(g => g.plays >= 5) }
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
      return "Офарин! Шумо ин мавзӯъро аъло аз худ кардед — лабораторияи навро санҷед!";
    }
    if(res.accuracy >= 70){
      return "Натиҷаи хуб! Боз як таҷрибаи кӯтоҳ гузаронед, то дурустиро ба 90%+ расонед.";
    }
    return "Офарин барои кӯшиш! Параметрҳоро тағйир дода, таҷрибаро такрор кунед — химия аз мушоҳида оғоз мешавад.";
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

  global.OXRewards = { ACHIEVEMENTS, calcStars, medalForAccuracy, recommendation, evaluateAchievements };
})(window);
