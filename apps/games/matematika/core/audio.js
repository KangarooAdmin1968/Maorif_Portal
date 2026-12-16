(function(global){
  "use strict";

  let actx = null;
  let enabled = true;

  function ctx(){
    if(!actx){
      const AC = global.AudioContext || global.webkitAudioContext;
      if(AC) actx = new AC();
    }
    if(actx && actx.state === "suspended") actx.resume();
    return actx;
  }

  function setEnabled(v){ enabled = !!v; }
  function isEnabled(){ return enabled; }

  function tone(f, { t=0, d=0.16, type="sine", g=0.12, slide=null } = {}){
    if(!enabled) return;
    try{
      const c = ctx();
      if(!c) return;
      const o = c.createOscillator();
      const gn = c.createGain();
      o.type = type;
      o.frequency.setValueAtTime(f, c.currentTime + t);
      if(slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, slide), c.currentTime + t + d);
      gn.gain.setValueAtTime(0.0001, c.currentTime + t);
      gn.gain.exponentialRampToValueAtTime(g, c.currentTime + t + 0.015);
      gn.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + t + d);
      o.connect(gn).connect(c.destination);
      o.start(c.currentTime + t);
      o.stop(c.currentTime + t + d + 0.04);
    }catch(e){}
  }

  global.OMAudio = {
    setEnabled,
    isEnabled,
    unlock: () => { try{ ctx(); }catch(e){} },
    click: () => tone(660, { d: 0.06, type: "triangle", g: 0.08 }),
    good: () => [523, 659, 784].forEach((f, i) => tone(f, { t: i*0.06, d: 0.16, type: "triangle", g: 0.13 })),
    wrong: () => tone(230, { d: 0.22, type: "sawtooth", g: 0.08, slide: 120 }),
    win: () => [523, 659, 784, 1046, 1318].forEach((f, i) => tone(f, { t: i*0.08, d: 0.28, type: "triangle", g: 0.14 })),
    shoot: () => tone(420, { d: 0.09, type: "triangle", g: 0.12, slide: 780 }),
    pop: combo => {
      const base = 460 + Math.min(combo || 0, 10) * 38;
      tone(base, { d: 0.14, type: "triangle", g: 0.15, slide: base*1.35 });
      tone(base*1.5, { t: 0.04, d: 0.14, type: "sine", g: 0.09 });
    },
    freeze: () => [880, 1046, 1318, 1568].forEach((f, i) => tone(f, { t: i*0.05, d: 0.18, type: "sine", g: 0.1 })),
    boom: () => { tone(160, { d: 0.3, type: "triangle", g: 0.2, slide: 55 }); [523,659,784].forEach((f,i)=>tone(f,{t:i*0.05,d:0.2,g:0.11})); },
    hurt: () => { tone(280, { d: 0.24, type: "sawtooth", g: 0.13, slide: 90 }); tone(180, { t: 0.08, d: 0.24, type: "sine", g: 0.12, slide: 70 }); }
  };
})(window);
