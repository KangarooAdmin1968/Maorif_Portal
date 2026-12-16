# Дастури техникии интегратсияи «Олами физика» ба портали «Маориф» (Django)

Ин ҳуҷҷат барои агенти барномасозӣ (**Devin / Windsurf**) омода шудааст, то платформаи мустақили **«Олами физика»** ба портали **Django** (`https://maorif-zafarobod.tj`) бе паст кардани суръати портал ва бе ихтилофи рамзҳо пайваст карда шавад.

---

## 1. Тарзи ҷойгир кардани файлҳои статикӣ

Тамоми папкаи `olami-fizika/` ҳамчун бастаи статикӣ нусхабардорӣ мешавад (ё ҳамчун `apps/games/fizika/` дар наҳияи `/apps/`, мисли «Олами математика»):

```text
apps/games/fizika/
├── assets/
│   └── css/
│       ├── platform.css
│       ├── theme-junior.css
│       ├── theme-middle.css
│       └── theme-senior.css
├── core/
│   ├── config.js       — OF_CONFIG + OFPath
│   ├── catalog.js      — GRADE_GROUPS + 15 MODULES (OFCatalog)
│   ├── storage.js      — localStorage «of_platform_v1» (OFStorage)
│   ├── rewards.js      — 12 дастовард (OFRewards)
│   ├── audio.js        — садои WebAudio (OFAudio)
│   ├── bridge.js       — PlatformBridge (saveResult → local/api)
│   ├── formulas.js     — OFFormulas — феҳристи формулаҳо
│   ├── messages.js     — OFMessages — паёмҳои устод
│   └── app.js          — мантиқи саҳифаи асосӣ
└── labs/
    ├── shared/
    │   ├── lab-shell.css   — услуби топбар/HUD/модал (gs-)
    │   ├── lab-shell.js    — OFLabShell.init (ҳамон API-и game-shell)
    │   └── sim-core.js     — OFSim — ҳалқаи rAF барои симулятсия
    └── 07-zanjir-barq/     — index.html + lab.js + style.css (модули намунавӣ)
        (01…15 бо ҳамин сохтор илова мешаванд)
```

---

## 2. Конфигуратсия ҳангоми ҳамгироӣ

Пеш аз `core/config.js`:

```html
<script>
  window.OF_CONFIG = {
    mode: "local", // Пас аз сохтани API ба "api" иваз кунед
    basePath: "/apps/games/fizika/",
    storageKey: "of_platform_v1",
    user: { id: "{{ request.user.id|default:'' }}", name: "{{ request.user.get_full_name|escapejs }}" },
    csrfToken: "{{ csrf_token }}",
    endpoints: {
      saveResult: "/api/olami-fizika/save-result/",
      profile: "/api/olami-fizika/profile/"
    }
  };
</script>
```

---

## 3. Lazy Loading ва сабукӣ

* Дар саҳифаи асосӣ **ҳеҷ яке аз 15 модул бор намешавад** — танҳо `core/catalog.js`.
* Ҳангоми клик «Оғоз кардан ▶» танҳо файлҳои ҳамон модул бор мешаванд.
* Ҳар модул IIFE мебошад ва танҳо фазои `OF_CONFIG`, `OFCatalog`, `OFStorage`, `OFRewards`, `OFAudio`, `OFMessages`, `OFFormulas`, `PlatformBridge`, `OFLabShell`, `OFSim`-ро истифода мебарад.
* CSS префиксҳо: `om-` (платформа), `gs-`/`lb-` (shell), `zb-` (занҷири барқӣ) — мустақил аз ҳамдигар ва аз лоиҳаи математика (`om_*` storage ҷудо аст: `of_platform_v1`).
* Саҳифаҳои дигари портал ҳеҷ чизи ин лоиҳаро бор намекунанд.

---

## 4. Сабти натиҷаҳо

`PlatformBridge.saveResult(entry)` ҳамон формати «Олами математика»-ро месозад (`gameId`, `grade`, `topic`, `diff`, `total`, `correct`, `wrong`, `accuracy`, `score`, `stars`, `seconds`, `won`, `date`). Дар реҷаи `local` — танҳо LocalStorage; пас аз сохтани `POST /api/olami-fizika/save-result/` (`@login_required`) танҳо `OF_CONFIG.mode="api"` гузошта мешавад — 1 дархост пас аз анҷоми ҳар таҷриба.

---

## 5. Талаботи техникӣ

* Django 3.2+ / 4.x / 5.x — ягон бастаи иловагӣ лозим нест; танҳо статика.
* Тавсия: `Cache-Control` барои `fizika/`.
* Офлайн-корӣ: ягон истиноди беруна вуҷуд надорад.
* Роҳи ҷойгиркунии амалӣ: `location /apps/` дар nginx аллакай вуҷуд дорад — нусхаи папка кифоя аст.
