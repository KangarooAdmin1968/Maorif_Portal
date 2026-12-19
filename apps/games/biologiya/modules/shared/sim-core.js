(function(global){
  "use strict";

  // Ҳалқаи ягонаи аниматсия барои симулятсияҳо.
  // Истифода: const sim = OBSim.create(cb => { cb(dt, t); }); sim.start(); sim.pause(); sim.reset();
  function create(onTick){
    let raf = null;
    let running = false;
    let last = 0;
    let elapsed = 0;

    function frame(now){
      if(!running) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      try{ onTick(dt, elapsed); }catch(e){}
      raf = requestAnimationFrame(frame);
    }

    function start(){
      if(running) return;
      running = true;
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }

    function pause(){
      running = false;
      if(raf !== null){ cancelAnimationFrame(raf); raf = null; }
    }

    function reset(){
      elapsed = 0;
    }

    let pausedByHidden = false;
    // Ҳангоми кушодани варақаи дигар аниматсия мехобад — ҳифзи батарея,
    // вале ҳангоми баргаштан бояд дубора сар шавад
    document.addEventListener("visibilitychange", () => {
      if(document.hidden){
        if(running){ pausedByHidden = true; pause(); }
      }else if(pausedByHidden){
        pausedByHidden = false;
        start();
      }
    });

    return {
      start,
      pause,
      reset,
      isRunning: () => running,
      time: () => elapsed
    };
  }

  global.OBSim = { create };
})(window);
