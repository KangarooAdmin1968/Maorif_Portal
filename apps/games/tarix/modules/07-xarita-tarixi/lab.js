(function(global){
  "use strict";
  const $ = id => document.getElementById(id);
  let shell;
  let state = { diff: "easy", mode: "map", era: 0 };
  let selRegion = null;

  // РњРёРЅС‚Р°Т›Р°ТіРѕ вЂ” РїРѕР»РёРіРѕРЅТіРѕРё СЃС…РµРјР°РІУЈ [x,y, ...]
  const REGIONS = [
    { id: "xorezm", nm: "РҐРѕСЂР°Р·Рј", poly: [[90,110],[220,90],[250,170],[190,230],[100,210]] },
    { id: "sughd", nm: "РЎСѓТ“Рґ / Р—Р°СЂР°С„С€РѕРЅ", poly: [[400,140],[540,110],[560,200],[460,240],[390,200]] },
    { id: "fargona", nm: "Р¤Р°СЂТ“РѕРЅР°", poly: [[560,110],[720,90],[780,160],[700,220],[560,200]] },
    { id: "bactria", nm: "Р‘РѕС…С‚Р°СЂ / Р‘Р°Р»С…", poly: [[190,230],[390,200],[460,240],[430,340],[240,350],[160,290]] },
    { id: "khuttal", nm: "РҐСѓС‚Р°Р»РѕРЅ / Р’Р°С…С€", poly: [[430,340],[560,300],[640,340],[600,420],[460,420]] },
    { id: "badax", nm: "Р‘Р°РґР°С…С€РѕРЅ / РџРѕРјРёСЂ", poly: [[640,340],[780,290],[860,360],[800,430],[600,420]] },
    { id: "sirdarya", nm: "Р’РѕРґРёРё РЎРёСЂРґР°СЂС‘", poly: [[560,200],[700,220],[640,340],[560,300],[460,240]] },
    { id: "khurasan", nm: "РҐСѓСЂРѕСЃРѕРЅ", poly: [[60,290],[160,290],[240,350],[200,430],[80,430]] }
  ];

  // Р”Р°РІСЂР°ТіРѕ: label + СЂР°РЅРіРё РґР°РІР»Р°С‚ Р±Р°СЂРѕРё ТіР°СЂ РјРёРЅС‚Р°Т›Р°
  const ERAS = [
    { nm: "~500 Рї.Рј. вЂ” ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ", map: {
        xorezm: ["#c9a76f","РҐРѕСЂР°Р·Рј вЂ” РІРёР»РѕСЏС‚Рё ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ"],
        sughd: ["#c9a76f","РЎСѓТ“Рґ вЂ” РІРёР»РѕСЏС‚Рё ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ"],
        fargona: ["#d4bc86","Р¤Р°СЂТ“РѕРЅР° вЂ” ТіР°РјС€Р°С„Р°С‚Рё С€РёРјРѕР»УЈ"],
        bactria: ["#c9a76f","Р‘РѕС…С‚Р°СЂ вЂ” СЃР°С‚СЂР°РїРёРё Р±РѕРЅСѓС„СѓР·Рё ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ"],
        khuttal: ["#c9a76f","РҐСѓС‚Р°Р»РѕРЅ вЂ” Т·СѓР·СЉРё Р‘РѕС…С‚Р°СЂ"],
        badax: ["#d4bc86","Р‘Р°РґР°С…С€РѕРЅ вЂ” Т›Р°Р±РёР»Р°ТіРѕРё РјСѓСЃС‚Р°Т›РёР»"],
        sirdarya: ["#c9a76f","РЎРёСЂРґР°СЂС‘ вЂ” РјР°СЂР·Рё С€РёРјРѕР»РёРё РёРјРїРµСЂРёСЏ"],
        khurasan: ["#c9a76f","РҐСѓСЂРѕСЃРѕРЅ вЂ” Т›РёСЃРјРё РёРјРїРµСЂРёСЏ"]
      },
      desc: "Р”Р°РІР»Р°С‚Рё ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ С‚Р°РјРѕРјРё РћСЃРёС‘Рё РњР°СЂРєР°Р·РёСЂРѕ РґР°СЂ Р±Р°СЂ РјРµРіРёСЂРёС„С‚. РљСѓСЂСѓС€Рё РљР°Р±РёСЂ РёРјРїРµСЂРёСЏРё Р±СѓР·СѓСЂРі СЃРѕС…С‚." },
    { nm: "~900 Рј. вЂ” РЎРѕРјРѕРЅРёС‘РЅ", map: {
        xorezm: ["#b45309","РҐРѕСЂР°Р·Рј вЂ” РІРёР»РѕСЏС‚Рё С€РёРјРѕР»УЈ"],
        sughd: ["#b45309","РЎСѓТ“Рґ вЂ” РјР°СЂРєР°Р·Рё РґР°РІР»Р°С‚"],
        fargona: ["#b45309","Р¤Р°СЂТ“РѕРЅР° вЂ” РІРёР»РѕСЏС‚Рё С€Р°СЂТ›УЈ"],
        bactria: ["#b45309","Р‘РѕС…С‚Р°СЂ вЂ” Т·Р°РЅСѓР±Рё РґР°РІР»Р°С‚"],
        khuttal: ["#b45309","РҐСѓС‚Р°Р»РѕРЅ вЂ” Т·Р°РЅСѓР±Сѓ С€Р°СЂТ›"],
        badax: ["#8a5a2b","Р‘Р°РґР°С…С€РѕРЅ вЂ” РјР°СЂР·Рё РєУЇТіУЈ"],
        sirdarya: ["#b45309","РЎРёСЂРґР°СЂС‘ вЂ” РјР°СЂРєР°Р·Рё С‚РёТ·РѕСЂР°С‚"],
        khurasan: ["#b45309","РҐСѓСЂРѕСЃРѕРЅ вЂ” Т“Р°СЂР±Рё РґР°РІР»Р°С‚"]
      },
      desc: "Р”Р°РІР»Р°С‚Рё РЎРѕРјРѕРЅРёС‘РЅ (819вЂ“999) Р±Рѕ РїРѕР№С‚Р°С…С‚ Р‘СѓС…РѕСЂРѕ вЂ” Р°ТіРґРё С‚РёР»Р»РѕРёРё РёР»Рј, Р°РґР°Р± РІР° Р·Р°Р±РѕРЅРё С„РѕСЂСЃУЈ." },
    { nm: "~1600 вЂ” РҐРѕРЅРёРіР°СЂРёТіРѕ", map: {
        xorezm: ["#7c5a3a","РҐРѕРЅРёРіР°СЂРёРё РҐРёРІР°"],
        sughd: ["#b45309","РђРјРѕСЂР°С‚Рё Р‘СѓС…РѕСЂРѕ"],
        fargona: ["#6b8e23","РҐРѕРЅРёРіР°СЂРёРё ТљУЇТ›Р°РЅРґ"],
        bactria: ["#b45309","РђРјРѕСЂР°С‚Рё Р‘СѓС…РѕСЂРѕ вЂ” Т·Р°РЅСѓР±"],
        khuttal: ["#b45309","РђРјРѕСЂР°С‚Рё Р‘СѓС…РѕСЂРѕ вЂ” Р’Р°С…С€"],
        badax: ["#8a5a2b","Р‘Р°РґР°С…С€РѕРЅ вЂ” РјСѓСЃС‚Р°Т›РёР»"],
        sirdarya: ["#6b8e23","РҐРѕРЅРёРіР°СЂРёРё ТљУЇТ›Р°РЅРґ"],
        khurasan: ["#96608a","Р”Р°РІР»Р°С‚Рё РЎР°С„Р°РІУЈ (Р­СЂРѕРЅ)"]
      },
      desc: "Р”Р°СЂ Р°СЃСЂРё XVIвЂ“XIX РјРёРЅС‚Р°Т›Р° СЃРµ С…РѕРЅРёРіР°СЂУЈ РґРѕС€С‚: РђРјРѕСЂР°С‚Рё Р‘СѓС…РѕСЂРѕ, РҐРёРІР° РІР° ТљУЇТ›Р°РЅРґ." },
    { nm: "~1940 вЂ” РЁУЇСЂР°РІУЈ", map: {
        xorezm: ["#b91c1c","Т¶РЁРЎ У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        sughd: ["#c0392b","Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ (Р°Р· 1929)"],
        fargona: ["#b91c1c","Т¶РЁРЎ У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        bactria: ["#8a5a2b","РђС„Т“РѕРЅРёСЃС‚РѕРЅ"],
        khuttal: ["#c0392b","Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ вЂ” Р’Р°С…С€"],
        badax: ["#c0392b","Р’РњРљР‘ вЂ” Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ"],
        sirdarya: ["#b91c1c","Т¶РЁРЎ У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        khurasan: ["#96608a","Р­СЂРѕРЅ"]
      },
      desc: "РЎРѕР»Рё 1929 Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ С‚Р°С€РєРёР» С‘С„С‚. РўРѕ РѕРЅ вЂ” Т¶РњРЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ РґР°СЂ ТіР°Р№Р°С‚Рё У®Р·Р±РµРєРёСЃС‚РѕРЅ (1924)." },
    { nm: "1991 вЂ” РСЃС‚РёТ›Р»РѕР»РёСЏС‚", map: {
        xorezm: ["#3b82a0","У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        sughd: ["#b45309","РўРѕТ·РёРєРёСЃС‚РѕРЅ (Р—Р°СЂР°С„С€РѕРЅ)"],
        fargona: ["#3b82a0","У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        bactria: ["#8a5a2b","РђС„Т“РѕРЅРёСЃС‚РѕРЅ"],
        khuttal: ["#b45309","РўРѕТ·РёРєРёСЃС‚РѕРЅ (РҐР°С‚Р»РѕРЅ)"],
        badax: ["#b45309","Р’РњРљР‘ вЂ” РўРѕТ·РёРєРёСЃС‚РѕРЅ"],
        sirdarya: ["#3b82a0","У®Р·Р±РµРєРёСЃС‚РѕРЅ"],
        khurasan: ["#96608a","Р­СЂРѕРЅ"]
      },
      desc: "9 СЃРµРЅС‚СЏР±СЂРё 1991 РўРѕТ·РёРєРёСЃС‚РѕРЅ РёСЃС‚РёТ›Р»РѕР»РёСЏС‚Рё РґР°РІР»Р°С‚РёСЂРѕ СЌСЉР»РѕРЅ РєР°СЂРґ." }
  ];

  const REGION_INFO = {
    xorezm: "РҐРѕСЂР°Р·Рј вЂ” РјРёРЅС‚Р°Т›Р°Рё Р±РѕСЃС‚РѕРЅ РґР°СЂ РїРѕС‘РЅРѕР±Рё РђРјСѓРґР°СЂС‘. РљУЇТіРЅР° С€Р°ТіСЂТіРѕ: РҐРёРІР°, РЈСЂРіР°РЅТ·.",
    sughd: "РЎСѓТ“Рґ вЂ” РјР°СЂРєР°Р·Рё Р РѕТіРё РђР±СЂРµС€РёРј. РЁР°ТіСЂТіРѕ: РЎР°РјР°СЂТ›Р°РЅРґ, Р‘СѓС…РѕСЂРѕ, РџР°РЅТ·Р°РєРµРЅС‚.",
    fargona: "Р¤Р°СЂТ“РѕРЅР° вЂ” РІРѕРґРёРё СЃРµСЂРѕР± Р±Р°Р№РЅРё РєУЇТіТіРѕ; Т›Р°РґРёРј Р±Рѕ Р°СЃРїТіРѕРё Р°СЃР»РёР» РјР°С€ТіСѓСЂ.",
    bactria: "Р‘РѕС…С‚Р°СЂ вЂ” РјРёРЅС‚Р°Т›Р°Рё С‚Р°СЉСЂРёС…РёРё Т·Р°РЅСѓР±УЈ; РїРѕР№С‚Р°С…С‚Р°С€ Р‘Р°Р»С… вЂ” В«РјРѕРґР°СЂРё С€Р°ТіСЂТіРѕВ».",
    khuttal: "РҐСѓС‚Р°Р»РѕРЅ вЂ” РІРѕРґРёРё Р’Р°С…С€; РїРѕР№С‚Р°С…С‚Рё С‚Р°СЉСЂРёС…РёР°С€ ТІСѓР»Р±СѓРє.",
    badax: "Р‘Р°РґР°С…С€РѕРЅ вЂ” РєУЇТіТіРѕРё РџРѕРјРёСЂ; С…Р°Р»Т›Рё РїРѕРјРёСЂУЈ Р±Рѕ С„Р°СЂТіР°РЅРіРё РјСѓСЃС‚Р°СЉРј.",
    sirdarya: "РЎРёСЂРґР°СЂС‘ вЂ” СЃР°СЂТіР°РґРё С€РёРјРѕР»РёРё РњРѕРІР°СЂРѕСѓРЅРЅР°ТіСЂ; РҐСѓТ·Р°РЅРґ РґР°СЂ СЃРѕТіРёР»Рё РѕРЅ.",
    khurasan: "РҐСѓСЂРѕСЃРѕРЅ вЂ” РјРёРЅС‚Р°Т›Р°Рё С‚Р°СЉСЂРёС…РёРё Т“Р°СЂР±УЈ; С€Р°ТіСЂТіРѕ: РќРёС€РѕРїСѓСЂ, РњРµСЂРІ."
  };

  const BANK = [
    { d: 0, q: "РЎРѕРјРѕРЅРёС‘РЅ РїРѕР№С‚Р°С…С‚Р°С€РѕРЅ РєР°РґРѕРј С€Р°ТіСЂ Р±СѓРґ?", a: "Р‘СѓС…РѕСЂРѕ", o: ["РҐРёРІР°", "ТљУЇТ›Р°РЅРґ", "Р”СѓС€Р°РЅР±Рµ"], e: "Р‘СѓС…РѕСЂРѕ РїРѕР№С‚Р°С…С‚Рё РЎРѕРјРѕРЅРёС‘РЅ Р±СѓРґ." },
    { d: 0, q: "РљР°РґРѕРј РґР°РІР»Р°С‚ РЎСѓТ“РґСЂРѕ 500 Рї.Рј. СЃРѕТіРёР±УЈ РјРµРєР°СЂРґ?", a: "ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ", o: ["РЎРѕРјРѕРЅРёС‘РЅ", "РЁУЇСЂР°РІУЈ", "РўРµРјСѓСЂРёС‘РЅ"], e: "ТІР°С…РѕРјР°РЅРёС€РёС‘РЅ С‚Р°РјРѕРјРё РћСЃРёС‘Рё РњР°СЂРєР°Р·РёСЂРѕ С„Р°СЂРѕ РіРёСЂРёС„С‚." },
    { d: 0, q: "РўРѕТ·РёРєРёСЃС‚РѕРЅ РєР°Р№ РёСЃС‚РёТ›Р»РѕР» С€СѓРґ?", a: "1991", o: ["1929", "1945", "1989"], e: "9 СЃРµРЅС‚СЏР±СЂРё 1991 вЂ” РСЃС‚РёТ›Р»РѕР»РёСЏС‚Рё РґР°РІР»Р°С‚УЈ." },
    { d: 0, q: "РҐСѓС‚Р°Р»РѕРЅ РґР°СЂ РєР°РґРѕРј РІРѕРґУЈ Р±СѓРґ?", a: "Р’Р°С…С€", o: ["Р—Р°СЂР°С„С€РѕРЅ", "Р¤Р°СЂТ“РѕРЅР°", "РЎРёСЂРґР°СЂС‘"], e: "РҐСѓС‚Р°Р»РѕРЅ РґР°СЂ РІРѕРґРёРё Р’Р°С…С€ Т·РѕР№РіРёСЂ Р±СѓРґ." },
    { d: 1, q: "РђСЃСЂРё XVIвЂ“XIX РјРёРЅС‚Р°Т›Р° С‡Р°РЅРґ С…РѕРЅРёРіР°СЂУЈ РґРѕС€С‚?", a: "3 вЂ” Р‘СѓС…РѕСЂРѕ, РҐРёРІР°, ТљУЇТ›Р°РЅРґ", o: ["1 вЂ” С„Р°Т›Р°С‚ Р‘СѓС…РѕСЂРѕ", "2", "5"], e: "РЎРµ С…РѕРЅРёРіР°СЂУЈ ТіСѓРєРјСЂРѕРЅУЈ РјРµРєР°СЂРґ." },
    { d: 1, q: "Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ РєР°Р№ С‚Р°С€РєРёР» С‘С„С‚?", a: "1929", o: ["1924", "1936", "1991"], e: "16 РѕРєС‚СЏР±СЂРё 1929 Т¶РЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ С‚Р°С€РєРёР» С€СѓРґ." },
    { d: 1, q: "Р‘РѕС…С‚Р°СЂ РјР°СЂРєР°Р·Рё С‚Р°СЉСЂРёС…РёР°С€ РєР°РґРѕРј С€Р°ТіСЂ Р±СѓРґ?", a: "Р‘Р°Р»С…", o: ["РҐРёРІР°", "РЎР°РјР°СЂТ›Р°РЅРґ", "РќРёС€РѕРїСѓСЂ"], e: "Р‘Р°Р»С… вЂ” В«РјРѕРґР°СЂРё С€Р°ТіСЂТіРѕВ» вЂ” РїРѕР№С‚Р°С…С‚Рё Р‘РѕС…С‚Р°СЂ." },
    { d: 2, q: "Т¶РњРЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ РґР°СЂ ТіР°Р№Р°С‚Рё РєР°РґРѕРј Т·СѓРјТіСѓСЂУЈ Р±СѓРґ?", a: "Т¶РЁРЎ У®Р·Р±РµРєРёСЃС‚РѕРЅ", o: ["Т¶РЁРЎ Р СѓСЃРёСЏ", "Т¶РЁРЎ ТљР°Р·РѕТ›РёСЃС‚РѕРЅ", "Т¶РЁРЎ РўСѓСЂРєРјР°РЅРёСЃС‚РѕРЅ"], e: "РЎРѕР»Рё 1924вЂ“1929 Т¶РњРЁРЎ РўРѕТ·РёРєРёСЃС‚РѕРЅ Т·СѓР·СЉРё У®Р·Р±РµРєРёСЃС‚РѕРЅ Р±СѓРґ." },
    { d: 2, q: "Р’РњРљР‘ С‡УЈ РјР°СЉРЅУЈ РґРѕСЂР°Рґ?", a: "Р’РёР»РѕСЏС‚Рё РњСѓС…С‚РѕСЂРё РљУЇТіРёСЃС‚РѕРЅРё Р‘Р°РґР°С…С€РѕРЅ", o: ["Р’РёР»РѕСЏС‚Рё РњР°СЃРєР°РІ", "Р’РѕРґРёРё РњСѓСЂРіРѕР±", "Р’РёР»РѕСЏС‚Рё РњР°СЂРєР°Р·УЈ"], e: "Р’РњРљР‘ РІРёР»РѕСЏС‚Рё РјСѓС…С‚РѕСЂРё РўРѕТ·РёРєРёСЃС‚РѕРЅ РґР°СЂ РєУЇТіТіРѕРё РџРѕРјРёСЂ." },
    { d: 2, q: "РҐРѕСЂР°Р·Рј РґР°СЂ РєР°РґРѕРј Т›РёСЃРј Т·РѕР№РіРёСЂ Р°СЃС‚?", a: "РџРѕС‘РЅРѕР±Рё РђРјСѓРґР°СЂС‘ вЂ” С€РёРјРѕР»Сѓ Т“Р°СЂР±", o: ["ТІР°РјР°Р»РєУЇТіРё РџРѕРјРёСЂ", "Р’РѕРґРёРё Р’Р°С…С€", "Р’РѕРґРёРё Р—Р°СЂР°С„С€РѕРЅ"], e: "РҐРѕСЂР°Р·Рј РґР°СЂ РїРѕС‘РЅРѕР±Рё РђРјСѓРґР°СЂС‘ вЂ” РЅР°Р·РґРё Р±Р°ТіСЂРё РђСЂР°Р»." }
  ];

  function feedback(txt, good){
    const f = $("xmFeedback");
    f.textContent = txt;
    f.className = "ots-feedback" + (good === true ? " good" : good === false ? " bad" : "");
  }

  const cv = $("xmCanvas");
  const c = cv.getContext("2d");

  function inPoly(px, py, poly){
    let inside = false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const xi=poly[i][0],yi=poly[i][1],xj=poly[j][0],yj=poly[j][1];
      if(((yi>py)!==(yj>py)) && (px < (xj-xi)*(py-yi)/(yj-yi)+xi)) inside=!inside;
    }
    return inside;
  }

  function draw(){
    const era = ERAS[state.era];
    c.clearRect(0,0,cv.width,cv.height);
    // bg
    c.fillStyle="#e8dcc0";c.fillRect(0,0,cv.width,cv.height);
    // rivers (СЃС…РµРјР°С‚РёРєУЈ)
    c.strokeStyle="#7fb3d5";c.lineWidth=5;
    c.beginPath();c.moveTo(60,80);c.quadraticCurveTo(300,180,60,300);c.stroke(); // РђРјСѓРґР°СЂС‘
    c.beginPath();c.moveTo(840,70);c.quadraticCurveTo(700,130,560,160);c.stroke(); // РЎРёСЂРґР°СЂС‘
    c.fillStyle="#5b8db8";c.font="italic 12px 'Segoe UI',sans-serif";
    c.fillText("РђРјСѓРґР°СЂС‘",70,140);
    c.fillText("РЎРёСЂРґР°СЂС‘",700,110);
    // regions
    for(const r of REGIONS){
      const info = era.map[r.id];
      c.beginPath();
      c.moveTo(r.poly[0][0],r.poly[0][1]);
      for(let i=1;i<r.poly.length;i++) c.lineTo(r.poly[i][0],r.poly[i][1]);
      c.closePath();
      c.fillStyle = info[0];
      c.globalAlpha = selRegion===r.id ? 0.95 : 0.75;
      c.fill();
      c.globalAlpha = 1;
      c.strokeStyle = selRegion===r.id ? "#fff" : "#5c422a";
      c.lineWidth = selRegion===r.id ? 4 : 2;
      c.setLineDash([6,4]); // СЃР°СЂТіР°РґРё С‚Р°С…РјРёРЅУЈ
      c.stroke();
      c.setLineDash([]);
      // label
      const cx = r.poly.reduce((s,p)=>s+p[0],0)/r.poly.length;
      const cy = r.poly.reduce((s,p)=>s+p[1],0)/r.poly.length;
      c.fillStyle="#fff";c.font="bold 12px 'Segoe UI',sans-serif";c.textAlign="center";
      c.fillText(r.nm,cx,cy);
    }
    // title
    c.fillStyle="#3f2f14";c.font="bold 15px 'Segoe UI',sans-serif";c.textAlign="center";
    c.fillText(era.nm, cv.width/2, 24);
  }

  function showRegion(r){
    selRegion = r.id;
    const era = ERAS[state.era];
    const d = $("xmDetail");
    d.innerHTML = `
      <div style="font-size:18px;font-weight:900;">рџ“Ќ ${r.nm}</div>
      <div style="font-size:13px;font-weight:700;color:var(--ots-muted);margin:2px 0 6px;">Р”Р°РІСЂР°: ${era.nm}</div>
      <div><strong>Р”Р°РІР»Р°С‚:</strong> ${era.map[r.id][1]}</div>
      <div style="margin-top:6px;">рџ’Ў ${REGION_INFO[r.id]}</div>
    `;
    d.style.display = "block";
    global.OTAudio.pop(3);
    draw();
  }

  cv.addEventListener("click", e => {
    const r = cv.getBoundingClientRect();
    const x=(e.clientX-r.left)*(cv.width/r.width), y=(e.clientY-r.top)*(cv.height/r.height);
    for(const reg of REGIONS) if(inPoly(x,y,reg.poly)){ showRegion(reg); return; }
  });
  cv.addEventListener("touchstart", e => {
    e.preventDefault();
    const t=e.touches[0];
    const r = cv.getBoundingClientRect();
    const x=(t.clientX-r.left)*(cv.width/r.width), y=(t.clientY-r.top)*(cv.height/r.height);
    for(const reg of REGIONS) if(inPoly(x,y,reg.poly)){ showRegion(reg); return; }
  }, {passive:false});

  function renderEras(){
    const box = $("xmEras");
    box.innerHTML = "";
    ERAS.forEach((era,i) => {
      const b = document.createElement("button");
      b.className = "xm-era" + (i===state.era ? " active" : "");
      b.textContent = era.nm;
      b.onclick = () => {
        state.era = i; selRegion = null;
        $("xmDetail").style.display = "none";
        renderEras(); draw();
        feedback(era.desc, null);
        global.OTAudio.click();
      };
      box.appendChild(b);
    });
  }

  function pickQs(){
    const maxD = state.diff === "hard" ? 2 : state.diff === "med" ? 1 : 0;
    let pool = BANK.filter(x => x.d <= maxD);
    return global.OTQuiz.shuffle(pool.slice()).slice(0, 8).map(x => ({
      q: x.q, opts: global.OTQuiz.optsWith(x.a, x.o), correct: x.a, expl: x.e
    }));
  }

  function startQuiz(){
    state.mode = "quiz";
    $("xmMapCard").style.display = "none";
    $("xmQuizCard").style.display = "block";
    $("xmStatus").textContent = "рџ“ќ РўРµСЃС‚";
    $("xmScore").textContent = "РҐРѕР»: вЂ¦";
    feedback("Р‘Р° СЃР°РІРѕР»ТіРѕ Т·Р°РІРѕР± РґРёТіРµРґ вЂ” ТіР°СЂ Т·Р°РІРѕР± С€Р°СЂТі РґРѕСЂР°Рґ!", null);
    global.OTQuiz.create({
      prog: $("xmQuizProg"), q: $("xmQuizQ"), opts: $("xmQuizOpts"),
      questions: pickQs(),
      feedback: (ok, expl) => feedback(ok ? "вњ… Р”СѓСЂСѓСЃС‚! " + expl : "вќЊ РќРѕРґСѓСЂСѓСЃС‚! " + expl, ok),
      onDone: r => {
        const acc = Math.round(r.correct / r.total * 100);
        shell.finish({ total: r.total, correct: r.correct, wrong: r.wrong,
          score: r.correct * 10 + (acc >= 90 ? 20 : 0), won: r.correct >= r.total / 2,
          topic: "РҐР°СЂРёС‚Р°Рё С‚Р°СЉСЂРёС…УЈ" });
      }
    });
  }

  function setMode(m){
    state.mode = m;
    document.querySelectorAll(".lb-mode-btn").forEach(b => b.classList.toggle("active", b.dataset.mode === m));
    global.OTAudio.click();
    if(m === "quiz") startQuiz();
    else {
      state.mode = "map";
      $("xmQuizCard").style.display = "none";
      $("xmMapCard").style.display = "block";
      $("xmStatus").textContent = "рџ—єпёЏ РҐР°СЂРёС‚Р°";
      $("xmScore").textContent = "РҐРѕР»: вЂ”";
      feedback("Р”Р°РІСЂР°РµСЂРѕ РёРЅС‚РёС…РѕР± РєСѓРЅРµРґ РІР° РјРёРЅС‚Р°Т›Р°ТіРѕСЂРѕ РґР°СЂ С…Р°СЂРёС‚Р° РїР°С…С€ РєСѓРЅРµРґ!", null);
    }
  }

  document.querySelectorAll(".lb-mode-btn").forEach(b => {
    b.onclick = () => setMode(b.dataset.mode);
  });

  shell = global.OTLabShell.init({
    gameId: "xarita-tarixi",
    title: "РҐР°СЂРёС‚Р°Рё С‚Р°СЉСЂРёС…УЈ",
    emoji: "рџ—єпёЏ",
    minGrade: 5, maxGrade: 11,
    onStart(s){ state.diff = s.diff; if(state.mode === "quiz") startQuiz(); }
  });

  renderEras();
  draw();
  feedback(ERAS[0].desc, null);

  const _q = new URLSearchParams(location.search).get("exp");
  if(_q === "quiz" || _q === "game") setMode("quiz");
})(window);
