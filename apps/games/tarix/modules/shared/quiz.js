(function(global){
  "use strict";

  function shuffle(a){
    for(let i = a.length - 1; i > 0; i--){
      const j = Math.floor(Math.random() * (i + 1));
      const t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }

  // optsWith("дуруст", ["хато1","хато2","хато3"]) → массиви араласташуда
  function optsWith(correct, wrongs){
    return shuffle([correct].concat(wrongs));
  }

  // create({prog, q, opts, feedback, onDone})
  // prog/q/opts — элементҳои DOM; feedback(ok, expl) — ихтиёрӣ; onDone({total,correct,wrong})
  function create(opts){
    const qs = opts.questions;
    let i = 0, correct = 0, wrong = 0;
    function show(){
      const q = qs[i];
      if(opts.prog) opts.prog.textContent = `Савол: ${i + 1} / ${qs.length}`;
      opts.q.textContent = q.q;
      const box = opts.opts;
      box.innerHTML = "";
      q.opts.forEach(o => {
        const b = document.createElement("button");
        b.className = "ots-opt";
        b.textContent = o;
        b.onclick = () => {
          box.querySelectorAll(".ots-opt").forEach(x => { x.disabled = true; });
          const ok = o === q.correct;
          b.classList.add(ok ? "ok" : "no");
          if(!ok){
            // ҷавоби дурустро нишон медиҳем
            box.querySelectorAll(".ots-opt").forEach(x => { if(x.textContent === q.correct) x.classList.add("ok"); });
          }
          if(ok){ correct++; global.OTAudio.good(); }
          else { wrong++; global.OTAudio.wrong(); }
          if(opts.feedback) opts.feedback(ok, q.expl);
          setTimeout(() => {
            i++;
            if(i < qs.length) show();
            else opts.onDone({ total: qs.length, correct, wrong });
          }, ok ? 1100 : 2100);
        };
        box.appendChild(b);
      });
    }
    show();
  }

  global.OTQuiz = { create, shuffle, optsWith };
})(window);
