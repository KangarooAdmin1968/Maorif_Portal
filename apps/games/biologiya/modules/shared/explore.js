(function(global){
  "use strict";

  // OBExplore — модели кликшаванда: қисмҳои [data-part]-ро пайваст мекунад.
  //
  // init({
  //   root,              // элементи SVG ё div, ки дар он [data-part] ҳаст
  //   parts,             // {id: {name, role, desc}}
  //   info: {name, role, desc, found},   // элементҳои DOM ё id-и онҳо
  //   emptyText,         // матни ҳолати ибтидоӣ
  //   onSelect(id)       // ихтиёрӣ
  // })
  //
  // Баргардонад: { learn(), findQuiz(names, {onDone, onStatus}), reset(), foundCount() }
  function init(cfg){
    const $el = x => typeof x === "string" ? document.getElementById(x) : x;
    const root = $el(cfg.root);
    const parts = cfg.parts || {};
    const els = {
      name: $el(cfg.info && cfg.info.name),
      role: $el(cfg.info && cfg.info.role),
      desc: $el(cfg.info && cfg.info.desc),
      found: $el(cfg.info && cfg.info.found)
    };
    const found = new Set();
    let quizState = null;

    function partEls(id){
      return Array.from(root.querySelectorAll(`[data-part="${id}"]`));
    }

    function setInfo(p){
      if(els.name) els.name.textContent = p ? p.name : (cfg.emptyText || "Қисмро интихоб кунед");
      if(els.role) els.role.textContent = p ? (p.role || "") : "";
      if(els.desc) els.desc.textContent = p ? (p.desc || "") : (cfg.emptyDesc || "");
      updateFound();
    }

    function updateFound(){
      if(els.found) els.found.textContent = `Ёфтшуда: ${found.size} / ${Object.keys(parts).length}`;
    }

    function markFound(id){
      found.add(id);
      partEls(id).forEach(el => {
        el.classList.remove("hit");
        void el.offsetWidth;
        el.classList.add("found", "hit");
      });
      updateFound();
    }

    function clickPart(id){
      const p = parts[id];
      if(!p) return;
      if(quizState){
        quizState.answer(id);
        return;
      }
      markFound(id);
      setInfo(p);
      global.OBAudio.pop(2);
      if(cfg.onSelect) cfg.onSelect(id, p);
    }

    function bindAll(){
      root.querySelectorAll("[data-part]").forEach(el => {
        el.style.pointerEvents = "auto";
        el.addEventListener("click", () => clickPart(el.getAttribute("data-part")));
        el.addEventListener("touchstart", e => { e.preventDefault(); clickPart(el.getAttribute("data-part")); }, { passive: false });
      });
    }

    function reset(){
      found.clear();
      quizState = null;
      root.querySelectorAll("[data-part]").forEach(el => el.classList.remove("found", "hit"));
      setInfo(null);
    }

    // Бозии «ёб»: names — массиви id-ҳо ё {id, hint}
    function findQuiz(items, hooks){
      const list = global.OBQuiz.shuffle(items.slice());
      let i = 0, correct = 0, wrong = 0;
      const h = hooks || {};

      function ask(){
        const it = list[i];
        const id = typeof it === "string" ? it : it.id;
        const p = parts[id];
        const target = p ? p.name : id;
        if(h.onStatus) h.onStatus(`🔍 Ёб: «${target}» — дар расм пахш кунед! (${i + 1} / ${list.length})`);
        setInfo(null);
        quizState = {
          answer(clicked){
            if(clicked === id){
              correct++;
              global.OBAudio.good();
              markFound(id);
              setInfo(p);
              if(h.onStatus) h.onStatus(`✅ Дуруст! «${target}» ин ҳамон қисм аст.`);
            } else {
              wrong++;
              global.OBAudio.wrong();
              const cp = parts[clicked];
              if(h.onStatus) h.onStatus(`❌ Не — шумо «${cp ? cp.name : clicked}»-ро интихоб кардед. «${target}»-ро ҷустуҷӯ кунед!`);
              return; // ҳамон савол мемонад
            }
            quizState = null;
            setTimeout(() => {
              i++;
              if(i < list.length){ ask(); }
              else {
                quizState = null;
                if(h.onDone) h.onDone({ total: list.length, correct, wrong });
              }
            }, 1100);
          }
        };
      }
      ask();
    }

    bindAll();
    setInfo(null);

    return { reset, findQuiz, foundCount: () => found.size, stop: () => { quizState = null; } };
  }

  global.OBExplore = { init };
})(window);
