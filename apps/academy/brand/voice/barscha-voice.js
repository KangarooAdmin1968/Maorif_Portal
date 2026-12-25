/* Barscha voice — shared module for Академияи дониш.
   Plays ONLY the approved final recordings (MP3_Final set).
   NAMES maps a logical name to the approved file stem — the old
   pitch-shifted expression files are never requested anymore.
   Gates on the existing OMAudio sound flag, never autoplays,
   never overlaps, 30s per-name cooldown, loads lazily. */
(function(global){
  "use strict";

  var BASE = new URL(".", document.currentScript.src).href;
  // logical name -> approved file stem (barscha-<stem>.mp3)
  var NAMES = {
    // legacy expression names → closest approved recording
    happy:"well-done", thinking:"think-carefully", encouraging:"its-okay",
    victory:"victory", reward:"reward", resting:"short-break",
    // approved MP3_Final set — phrase-level recordings
    hello:"hello", "welcome-back":"welcome-back", introduction:"introduction",
    correct:"correct", "well-done":"well-done", brilliant:"brilliant",
    proud:"proud", understood:"understood", believe:"believe",
    "its-okay":"its-okay", "try-again":"try-again", "mistakes-help":"mistakes-help",
    "never-give-up":"never-give-up", continue:"continue", "take-your-time":"take-your-time",
    "think-carefully":"think-carefully", "read-task":"read-task",
    "read-explanation":"read-explanation", example:"example",
    "new-lesson":"new-lesson", "lesson-complete":"lesson-complete",
    "new-level":"new-level", "new-record":"new-record",
    "next-step":"next-step", progress:"progress", today:"today",
    "todays-progress":"todays-progress", "daily-learning":"daily-learning",
    challenge:"challenge", "find-solution":"find-solution",
    ready:"ready", "your-turn":"your-turn", knowledge:"knowledge",
    goodbye:"goodbye", "see-you":"see-you", rest:"rest", "short-break":"short-break"
  };
  var COOLDOWN_MS = 30000;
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
    el.src = BASE + "barscha-" + NAMES[name] + ".mp3";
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
