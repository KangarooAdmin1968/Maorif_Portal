(function(global){
  "use strict";

  const KEY = (global.OM_CONFIG && global.OM_CONFIG.storageKey) || "om_platform_v1";

  function defaultProfile(){
    return {
      selectedGrade: 4,
      sound: true,
      favorites: ["zuma-zarb"],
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

  global.OMStorage = { load, save, defaultProfile, getParams };
})(window);
