(function(global){
  "use strict";
  const defaults = {
    mode: "local", // "local" | "api" (барои интегратсияи оянда бо Django)
    basePath: "./",
    homeUrl: null,
    storageKey: "ob_platform_v1",
    user: null,
    csrfToken: null,
    endpoints: {
      saveResult: null,
      profile: null
    }
  };
  const cfg = Object.assign({}, defaults, global.OB_CONFIG || {});
  global.OB_CONFIG = cfg;

  global.OBPath = function(rel){
    const base = (cfg.basePath || "./").replace(/\/+$/, "");
    const clean = String(rel || "").replace(/^\/+/, "");
    return base + "/" + clean;
  };
})(window);
