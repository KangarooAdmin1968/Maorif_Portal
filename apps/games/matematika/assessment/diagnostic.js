/* OMDiagBank — authored diagnostic assessment content.
   IMPORTANT: these strands and questions are ORIGINAL assessment items
   written for the placement test — they are NOT official curriculum
   topics and are registered as kind:"enrichment", status:"draft".
   Loaded as a script (not fetch) so it also works over file://. */
(function(global){
  "use strict";

  // Skill strands — doubles as OMCurriculum topics (world:"diag").
  const STRANDS = [
    { id:"diag-counting", title:"Ададҳо ва ҳисоб",    prereq:[],                lvl:1 },
    { id:"diag-addsub",   title:"Ҷамъ ва тарҳ",       prereq:["diag-counting"], lvl:2 },
    { id:"diag-mult",     title:"Зарб",               prereq:["diag-addsub"],   lvl:3 },
    { id:"diag-div",      title:"Тақсим",             prereq:["diag-mult"],     lvl:3 },
    { id:"diag-frac",     title:"Касрҳои оддӣ",       prereq:["diag-div"],      lvl:4 },
    { id:"diag-eq",       title:"Муодилаҳои оддӣ",    prereq:["diag-addsub"],   lvl:4 },
    { id:"diag-geo",      title:"Шаклҳои геометрӣ",   prereq:["diag-counting"], lvl:2 }
  ];

  // type:"choice" → opts[] + ans = index; type:"input" → ans = number.
  const QUESTIONS = [
    // counting — lvl 1
    { id:"q-c1", strand:"diag-counting", lvl:1, type:"choice", q:"Адади пас аз 7 кадом аст?",                     opts:["6","8","9","5"],                 ans:1, viz:{t:"seq", tiles:[5,6,7,"?"]} },
    { id:"q-c2", strand:"diag-counting", lvl:1, type:"choice", q:"5, 6, ?, 8 — кадом адад гумшуда аст?",          opts:["7","9","4","10"],                ans:0, viz:{t:"seq", tiles:[5,6,"?",8]} },
    { id:"q-c3", strand:"diag-counting", lvl:1, type:"choice", q:"Кадом адад аз ҳама хурд аст?",                  opts:["3","7","1","9"],                 ans:2 },
    { id:"q-c4", strand:"diag-counting", lvl:1, type:"input",  q:"Ҳисобро идома диҳед: 1, 2, 3, 4, ?",            ans:5, viz:{t:"seq", tiles:[1,2,3,4,"?"]} },
    // add/sub — lvl 2
    { id:"q-a1", strand:"diag-addsub", lvl:2, type:"choice", q:"3 + 4 = ?",                                        opts:["6","7","8","5"],                 ans:1, viz:{t:"objects", op:"+", rows:[{e:"🍏",n:3},{e:"🍏",n:4}]} },
    { id:"q-a2", strand:"diag-addsub", lvl:2, type:"choice", q:"9 − 5 = ?",                                        opts:["3","4","5","6"],                 ans:1, viz:{t:"objects", rows:[{e:"🍎",n:9,dim:5}]} },
    { id:"q-a3", strand:"diag-addsub", lvl:2, type:"choice", q:"7 + 8 = ?",                                        opts:["14","15","16","13"],             ans:1, viz:{t:"objects", op:"+", rows:[{e:"🍓",n:7},{e:"🍓",n:8}]} },
    { id:"q-a4", strand:"diag-addsub", lvl:2, type:"input",  q:"15 − 6 = ?",                                       ans:9, viz:{t:"objects", rows:[{e:"🍊",n:15,dim:6}]} },
    { id:"q-a5", strand:"diag-addsub", lvl:2, type:"choice", q:"Аня 6 себ дошт, 2-тояшро хӯрд. Чанд себ монд?",    opts:["4","5","3","8"],                 ans:0, viz:{t:"objects", rows:[{e:"🍎",n:6,dim:2}]} },
    // multiplication — lvl 3
    { id:"q-m1", strand:"diag-mult", lvl:3, type:"choice", q:"6 × 3 = ?",                                          opts:["18","12","21","9"],              ans:0, viz:{t:"objects", op:"×", rows:[{e:"🍏",n:6},{e:"🍏",n:6},{e:"🍏",n:6}]} },
    { id:"q-m2", strand:"diag-mult", lvl:3, type:"choice", q:"7 × 8 = ?",                                          opts:["54","56","48","63"],             ans:1 },
    { id:"q-m3", strand:"diag-mult", lvl:3, type:"choice", q:"9 × 4 = ?",                                          opts:["36","32","45","27"],             ans:0 },
    { id:"q-m4", strand:"diag-mult", lvl:3, type:"input",  q:"5 × 5 = ?",                                          ans:25 },
    // division — lvl 3
    { id:"q-d1", strand:"diag-div", lvl:3, type:"choice", q:"12 ÷ 3 = ?",                                          opts:["4","3","6","9"],                 ans:0, viz:{t:"objects", rows:[{e:"🍏",n:12},{e:"🧺",n:3}]} },
    { id:"q-d2", strand:"diag-div", lvl:3, type:"choice", q:"45 ÷ 9 = ?",                                          opts:["6","4","5","7"],                 ans:2 },
    { id:"q-d3", strand:"diag-div", lvl:3, type:"choice", q:"24 себро байни 6 кӯдак баробар тақсим кунанд — ба ҳар кӯдак чанд себ мерасад?", opts:["4","6","3","8"], ans:0, viz:{t:"objects", rows:[{e:"🧺",n:6}]} },
    // fractions — lvl 4
    { id:"q-f1", strand:"diag-frac", lvl:4, type:"choice", q:"1/2 + 1/2 = ?",                                      opts:["1","1/4","2","1/3"],             ans:0, viz:{t:"pie", op:"+", parts:[{n:2,k:1,l:"1/2"},{n:2,k:1,l:"1/2"}]} },
    { id:"q-f2", strand:"diag-frac", lvl:4, type:"choice", q:"Кадом каср калонтар аст?",                           opts:["1/3","1/4","Баробар","Номаълум"], ans:0, viz:{t:"pie", parts:[{n:3,k:1,l:"1/3"},{n:4,k:1,l:"1/4"}]} },
    { id:"q-f3", strand:"diag-frac", lvl:4, type:"input",  q:"0.5 + 0.5 = ?",                                      ans:1, viz:{t:"pie", op:"+", parts:[{n:2,k:1,l:"0.5"},{n:2,k:1,l:"0.5"}]} },
    // equations — lvl 4
    { id:"q-e1", strand:"diag-eq", lvl:4, type:"choice", q:"x + 5 = 12. x чанд аст?",                              opts:["7","6","8","17"],                ans:0 },
    { id:"q-e2", strand:"diag-eq", lvl:4, type:"choice", q:"2 · x = 14. x чанд аст?",                              opts:["6","7","12","28"],               ans:1 },
    // geometry — lvl 2
    { id:"q-g1", strand:"diag-geo", lvl:2, type:"choice", q:"Секунҷа чанд тараф дорад?",                            opts:["3","4","5","2"],                 ans:0, viz:{t:"shape", s:"tri"} },
    { id:"q-g2", strand:"diag-geo", lvl:2, type:"choice", q:"Чоркунҷа чанд кунҷ дорад?",                            opts:["4","3","5","6"],                 ans:0, viz:{t:"shape", s:"sq"} },
    { id:"q-g3", strand:"diag-geo", lvl:3, type:"choice", q:"Периметри чоркунҷа бо тарафи 3 см чанд аст?",          opts:["12 см","9 см","6 см","3 см"],    ans:0, viz:{t:"shape", s:"sq", l:"3 см"} }
  ];

  global.OMDiagBank = { STRANDS, QUESTIONS };
})(window);
