(function(global){
  "use strict";

  const ACHIEVEMENTS = [
    { id: "first_step", title: "Оғози нек", desc: "Аввалин машқро ба анҷом расондед", icon: "🌱", check: p => p.totalSessions >= 1 },
    { id: "active_5", title: "Машқгари фаъол", desc: "5 машқро ба анҷом расондед", icon: "🔥", check: p => p.totalSessions >= 5 },
    { id: "active_15", title: "Дӯстдори математика", desc: "15 машқро ба анҷом расондед", icon: "🎓", check: p => p.totalSessions >= 15 },
    { id: "perfect_100", title: "Аълочӣ (100%)", desc: "Дар як машқ бе ягон хато ҷавоб додед", icon: "💯", check: (p, r) => r && r.accuracy === 100 && r.total >= 5 },
    { id: "stars_10", title: "Ситорачин", desc: "10 ситора ҷамъ кардед", icon: "⭐", check: p => p.totalStars >= 10 },
    { id: "stars_25", title: "Ситораи тиллоӣ", desc: "25 ситора ҷамъ кардед", icon: "🌟", check: p => p.totalStars >= 25 },
    { id: "score_500", title: "Қаҳрамони холҳо", desc: "Беш аз 500 хол ба даст овардед", icon: "🏆", check: p => p.totalScore >= 500 },
    { id: "explorer_3", title: "Кошиф", desc: "Дар 3 модули гуногун машқ кардед", icon: "🧭", check: p => Object.keys(p.games).length >= 3 },
    { id: "explorer_6", title: "Донишманди ҷавон", desc: "Дар 6 модули гуногун машқ кардед", icon: "🦉", check: p => Object.keys(p.games).length >= 6 },
    { id: "master_12", title: "Устоди Олами математика", desc: "Ҳамаи 12 модулро санҷидед", icon: "👑", check: p => Object.keys(p.games).length >= 12 }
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
      return "Офарин! Шумо ин мавзӯъро аъло аз худ кардед — мавзӯи навро санҷед!";
    }
    if(res.accuracy >= 70){
      return "Натиҷаи хуб! Як даври кӯтоҳи дигар машқ кунед, то дурустиро ба 90%+ расонед.";
    }
    return "Офарин барои кӯшиш! Дараҷаи «Осон»-ро интихоб карда, ором ва бодиққат машқ кунед.";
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

  global.OMRewards = { ACHIEVEMENTS, calcStars, medalForAccuracy, recommendation, evaluateAchievements };
})(window);
