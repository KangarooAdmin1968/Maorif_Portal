# Дастури техникии интегратсияи «Олами география» ба портали «Маориф» (Django)

Ин ҳуҷҷат барои агенти барномасозӣ (**Devin / Windsurf**) омода шудааст, то платформаи мустақили **«Олами география»** ба портали **Django** (`https://maorif-zafarobod.tj`) бе паст кардани суръати портал ва бе ихтилофи рамзҳо пайваст карда шавад.

---

## 1. Тарзи ҷойгир кардани файлҳои статикӣ

Тамоми папкаи `geografiya/` ҳамчун бастаи статикӣ дар `apps/games/geografiya/` ҷойгир мешавад. nginx дар сервер `location /apps/` аллакай дорад — нусхаи папка кифоя аст, тағйири конфиг лозим нест.

```text
apps/games/geografiya/
├── assets/
│   └── css/
│       ├── platform.css
│       ├── theme-junior.css     — синфҳои 1–4
│       ├── theme-middle.css     — синфҳои 5–8
│       └── theme-senior.css     — синфҳои 9–11
├── core/
│   ├── config.js       — OG_CONFIG + OGPath
│   ├── catalog.js      — GRADE_GROUPS (1–4 / 5–8 / 9–11) + 9 MODULES (OGCatalog)
│   ├── storage.js      — localStorage «og_platform_v1» (OGStorage)
│   ├── rewards.js      — 12 дастовард (OGRewards)
│   ├── audio.js        — садои WebAudio (OGAudio)
│   ├── bridge.js       — PlatformBridge (saveResult → local/api)
│   ├── reference.js    — OGReference — маълумотномаи географӣ
│   ├── messages.js     — OGMessages — паёмҳои устод
│   └── app.js          — мантиқи саҳифаи асосӣ
├── data/               — маълумоти локалӣ (давлатҳо, Тоҷикистон, тестҳо)
├── lib/                — китобхонаҳои маҳаллӣ (d3-geo, topojson-client, …)
├── modules/
│   ├── shared/
│   │   ├── lab-shell.css   — услуби топбар/HUD/модал (gs-)
│   │   ├── lab-shell.js    — OGLabShell.init (ҳамон API-и game-shell)
│   │   ├── quiz.js         — OGQuiz — муҳаррики савол-ҷавоб
│   │   └── sim-core.js     — OGSim — ҳалқаи rAF
│   └── NN-slug/            — index.html + lab.js + style.css
└── docs/INTEGRATION_DJANGO.md, SOURCES_AND_LICENSES.md
```

## 2. Модулҳо (catalog.js)

| # | id | folder | Ном |
|---|---|---|---|
| 1 | globus-3d | 01-globus-3d | Глобуси интерактивӣ |
| 2 | xarita-jahon | 02-xarita-jahon | Харитаи интерактивии ҷаҳон |
| 3 | tojikiston | 03-tojikiston | Тоҷикистон, Суғд ва Зафаробод |
| 4 | qitaho | 04-qitaho | Қитъаҳо ва давлатҳо |
| 5 | geografiya-tabiiy | 05-geografiya-tabiiy | Географияи табиӣ |
| 6 | iqlim | 06-iqlim | Иқлим ва обу ҳаво |
| 7 | mashqho | 07-mashqho | Машқҳо ва бозиҳои таълимӣ |
| 8 | sayohatho | 08-sayohatho | Саёҳатҳои виртуалӣ |
| 9 | testho | 09-testho | Тестҳо ва викторинаҳо |

## 3. Конфигуратсия ҳангоми ҳамгироӣ

Пеш аз `core/config.js`:

```html
<script>
  window.OG_CONFIG = {
    mode: "local", // Пас аз сохтани API ба "api" иваз кунед
    basePath: "/apps/games/geografiya/",
    storageKey: "og_platform_v1",
    user: { id: "{{ request.user.id|default:'' }}", name: "{{ request.user.get_full_name|escapejs }}" },
    csrfToken: "{{ csrf_token }}",
    endpoints: {
      saveResult: "/api/olami-geografiya/save-result/",
      profile: "/api/olami-geografiya/profile/"
    }
  };
</script>
```

## 4. Lazy Loading ва сабукӣ

* Дар саҳифаи асосӣ **ҳеҷ яке аз 9 модул бор намешавад** — танҳо `core/*.js`.
* Ҳангоми клик «Оғоз кардан ▶» танҳо файлҳои ҳамон модул бор мешаванд.
* Китобхонаҳои вазнин (d3-geo, topojson, маълумоти харита) танҳо дар дохили модули дахлдор бор мешаванд.
* CSS префиксҳо: `om-` (платформа), `gs-`/`lb-` (shell) — ҳамон намунаи дигар оламҳо; storage ҷудо аст: `og_platform_v1`.
* Саҳифаҳои дигари портал ҳеҷ чизи ин лоиҳаро бор намекунанд.

## 5. Сабти натиҷаҳо

`PlatformBridge.saveResult(entry)` ҳамон формати «Олами физика»-ро месозад (`gameId`, `grade`, `topic`, `diff`, `total`, `correct`, `wrong`, `accuracy`, `score`, `stars`, `seconds`, `won`, `date`). Дар реҷаи `local` — танҳо LocalStorage.

## 6. Офлайн-корӣ

* Ҳамаи `core/`, `assets/`, `modules/` — пурра офлайн.
* `lib/` — китобхонаҳои маҳаллӣ; CDN истифода намешавад.
* Маълумоти давлатҳо ва харитаҳо — файлҳои локалӣ дар `data/`.
* Эзоҳ: service worker-и портал (`sw.js`) танҳо `/static/`-ро кеш мекунад; `/apps/` ба HTTP-кеши браузер вобаста аст — бори аввал боркунӣ бо интернет зарур аст.

## 7. Талаботи техникӣ

* Ягон бастаи иловагӣ лозим нест; танҳо статика.
* Тавсия: `Cache-Control` барои `geografiya/`.
* Роҳи ҷойгиркунӣ: `location /apps/` дар nginx — нусхаи папка кифоя аст.
