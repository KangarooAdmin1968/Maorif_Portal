(function(global){
  "use strict";
  const defaults = {
    mode: "local", // "local" | "api" (барои интегратсияи оянда бо Django)
    basePath: "./",
    homeUrl: null,
    storageKey: "ox_platform_v1",
    user: null,
    csrfToken: null,
    endpoints: {
      saveResult: null,
      profile: null
    }
  };
  const cfg = Object.assign({}, defaults, global.OX_CONFIG || {});
  global.OX_CONFIG = cfg;

  global.OXPath = function(rel){
    const base = (cfg.basePath || "./").replace(/\/+$/, "");
    const clean = String(rel || "").replace(/^\/+/, "");
    return base + "/" + clean;
  };
})(window);
