(function(global){
  "use strict";

  const KEY = (global.OG_CONFIG && global.OG_CONFIG.storageKey) || "og_platform_v1";

  function defaultProfile(){
    return {
      selectedGrade: 7,
      sound: true,
      favorites: ["xarita-jahon"],
      totalScore: 0,
      totalStars: 0,
      totalSessions: 0,
      games: {},
      history: [],
      achievements: []
    };
  }

  function load(){
    try{
      const raw = JSON.parse(localStorage.getItem(KEY));
      if(raw && typeof raw === "object"){
        return Object.assign(defaultProfile(), raw);
      }
    }catch(e){}
    return defaultProfile();
  }

  function save(profile){
    try{
      localStorage.setItem(KEY, JSON.stringify(profile));
    }catch(e){}
  }

  function getParams(){
    const out = {};
    try{
      const sp = new URLSearchParams(global.location.search);
      sp.forEach((v, k) => { out[k] = v; });
    }catch(e){}
    return out;
  }

  global.OGStorage = { load, save, defaultProfile, getParams };
})(window);
