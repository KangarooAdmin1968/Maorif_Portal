/* Barscha voice — shared module for Академияи дониш.
   Plays short Tajik voice lines from the APPROVED recordings.
   NAMES value: 1 = OGG+MP3 pair exists (expression set);
                0 = approved MP3-only recording (MP3_Final set).
   Gates on the existing OMAudio sound flag, never autoplays,
   never overlaps, 30s per-name cooldown, loads lazily. */
(function(global){
  "use strict";

  var BASE = new URL(".", document.currentScript.src).href;
  var NAMES = {
    // Expression set (OGG + MP3)
    happy:1, thinking:1, encouraging:1, victory:1, reward:1, resting:1,
    // Approved MP3_Final set — phrase-level recordings
    hello:0, "welcome-back":0, correct:0, "well-done":0, brilliant:0,
    "its-okay":0, "try-again":0, "mistakes-help":0, "think-carefully":0,
    "read-task":0, "new-lesson":0, "lesson-complete":0, proud:0
  };
  var COOLDOWN_MS = 30000;
  var ext = document.createElement("audio").canPlayType('audio/ogg; codecs="vorbis"') ? "ogg" : "mp3";
  var el = null;
  var lastAt = {};

  function play(name){
    if(!(name in NAMES)) return;
    if(global.OMAudio && !OMAudio.isEnabled()) return;
    var now = Date.now();
    if(now - (lastAt[name] || 0) < COOLDOWN_MS) return;
    lastAt[name] = now;
    el = el || new Audio();
    el.pause();
    el.src = BASE + "barscha-" + name + "." + (NAMES[name] ? ext : "mp3");
    el.play().catch(function(){});
  }

  function stop(){
    if(el) el.pause();
  }

  global.BarschaVoice = { play: play, stop: stop };

  // Wire existing expression events — originals still run unchanged.
  var wrap = function(fn, name){
    return function(){ var r = fn.apply(this, arguments); play(name); return r; };
  };
  if(global.OMAudio){
    if(OMAudio.good)  OMAudio.good  = wrap(OMAudio.good,  "happy");
    if(OMAudio.wrong) OMAudio.wrong = wrap(OMAudio.wrong, "encouraging");
    if(OMAudio.win)   OMAudio.win   = wrap(OMAudio.win,   "victory");
    if(OMAudio.setEnabled){
      var se = OMAudio.setEnabled;
      OMAudio.setEnabled = function(v){ if(!v) stop(); return se.apply(this, arguments); };
    }
  }
  if(global.OMRewards && OMRewards.evaluateAchievements){
    var ev = OMRewards.evaluateAchievements;
    OMRewards.evaluateAchievements = function(){
      var r = ev.apply(this, arguments);
      if(r && r.length) play("reward");
      return r;
    };
  }
})(window);
