# -*- coding: utf-8 -*-
"""
Генератори файли Word барои силсилаи «Портали Маориф дар 30 сония».

Ҳар функсия — як саҳифаи алоҳида бо:
  - Номи YouTube
  - Тавсиф ва ҳештегҳо
  - 4 рамкаи визуалӣ (сахна): рақам, вақт, чӣ скриншот гиред + кадом route/шаблон
  - Зери ҳар рамка — катакча бо матни овозӣ барои нусхабардорӣ ба Fliki
"""

from pathlib import Path

from docx import Document
from docx.shared import Pt, RGBColor, Inches
from docx.enum.text import WD_ALIGN_PARAGRAPH
from docx.oxml.ns import qn
from docx.oxml import OxmlElement

OUTPUT = "maorif_portal_fliki_scripts.docx"
SCREEN_DIR = Path("fliki_screenshots")   # аксҳо аз capture_screenshots.py

GRAY = RGBColor(0x59, 0x59, 0x59)
BLUE = RGBColor(0x1F, 0x4E, 0x79)
SHOT_FILL = "FFF2CC"   # зард — ҷои скриншот
VOICE_FILL = "D9EAF7"  # кабуд — матни овозӣ

TIMES = ["0:00–0:07", "0:07–0:15", "0:15–0:23", "0:23–0:30"]

# ----------------------------------------------------------------------------
# МАЪЛУМОТ: 20 функсия × 4 саҳна
# Ҳар саҳна: shot = чӣ скриншот/навор гиред,
#            where = route/шаблони лоиҳа,
#            voice = матни овозӣ барои Fliki
# ----------------------------------------------------------------------------

FEATURES = [
    {
        "name": "Шиносоӣ бо Портали Маориф",
        "yt": "Портали Маориф дар 30 сония | Системаи электронии идораи мактаб #Shorts",
        "desc": ("Шиносоӣ бо Портали Маориф — журнали электронӣ, ҳисоботҳо ва "
                 "рейтингҳо дар як ҷо. maorif-zafarobod.tj\n"
                 "#Shorts #ПорталиМаориф #мактаб #Тоҷикистон"),
        "scenes": [
            ("Логотип ва намуди умумии Dashboard",
             "Саҳифаи асосӣ «/» — route name='dashboard', шаблон portal/dashboard.html",
             "Портали Маориф — системаи электронии идоракунии мактаб."),
            ("Навори экран: статистикаи Dashboard (мактабҳо, синфҳо, хонандагон)",
             "«/» — dashboard.html, блокҳои оморӣ",
             "Дар як саҳифа: мактабҳо, синфҳо, омӯзгорон ва хонандагон."),
            ("Менюи навигатсия бо ҳамаи бахшҳо",
             "Менюи болоӣ — шаблони пойдор portal/base.html",
             "Журнали электронӣ, ҳисоботҳо, рейтингҳо — ҳама дар як ҷо."),
            ("Логотип / CTA — саҳифаи Dashboard",
             "«/» — dashboard.html",
             "Портали Маориф — мактаби шумо дар рақам."),
        ],
    },
    {
        "name": "Ворид кардани баҳои рӯзона",
        "yt": "Портали Маориф дар 30 сония | Журнали электронӣ — баҳоҳо дар чанд сония #Shorts",
        "desc": ("Чӣ тавр баҳои рӯзонаро дар журнали электронӣ ворид кардан мумкин аст. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #журналиЭлектронӣ #омӯзгор"),
        "scenes": [
            ("Ҷадвали журнали электронӣ (ҳук)",
             "«/school/<id>/class/<синф>/grade/<фан>/» — route grade_entry, шаблон grade_entry.html",
             "Ворид кардани баҳоҳо чанд вақт мегирад? Бо ин журнал — сонияҳо."),
            ("Навор: интихоби синф ва фан",
             "«/school/<id>/classes/» — route class_list, шаблон class_list.html",
             "Синф ва фанро интихоб кунед."),
            ("Навор: гузоштани баҳо дар ячейкаи рӯз",
             "grade_entry.html — захира тавассути route save-grade-ajax",
             "Дар ячейкаи рӯз баҳоро гузоред — захира автоматӣ аст."),
            ("Натиҷаи пуршудаи журнал + CTA",
             "grade_entry.html",
             "Журнали электронӣ — дар Портали Маориф."),
        ],
    },
    {
        "name": "Журнали моҳона",
        "yt": "Портали Маориф дар 30 сония | Журнали моҳона + экспорт ба Excel #Shorts",
        "desc": ("Ҳамаи баҳоҳои моҳ дар як ҷадвал + экспорти Excel. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #журнал"),
        "scenes": [
            ("Ҷадвали журнали моҳона (ҳук)",
             "«/school/<id>/class/<синф>/grade/<фан>/month/» — route monthly_journal, шаблон monthly_journal.html",
             "Ҳама баҳоҳои моҳро якҷоя мехоҳед?"),
            ("Навор: кушодани варақаи «Моҳона»",
             "monthly_journal.html — санаҳо ва баҳоҳо дар як ҷадвал",
             "Варақаи «Моҳона»-ро кушоед — ҳамаи санаҳо ва баҳоҳо дар як ҷадвал."),
            ("Навор: тугмаи экспорт → файли Excel",
             "route export_journal_excel («.../month/export/»)",
             "Бо як клик ба Excel экспорт кунед ва чоп баред."),
            ("Файли Excel-и омода + CTA",
             "monthly_journal.html",
             "Портали Маориф — журнали шумо ҳамеша омода."),
        ],
    },
    {
        "name": "Навъҳои санҷиш ва назорат",
        "yt": "Портали Маориф дар 30 сония | НМД ва дигар корҳои назоратӣ #Shorts",
        "desc": ("Навъҳои гуногуни баҳогузорӣ ва корҳои назоратӣ дар портал. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #санҷиш #НМД"),
        "scenes": [
            ("Блоки навъҳои санҷиш дар журнал (ҳук)",
             "grade_entry.html — блоки санҷишҳо; мантиқ: portal/assessment_catalog.py",
             "НМД, назоратии моҳона, кори итогӣ — ҳама навъҳои баҳогузорӣ."),
            ("Навор: интихоби навъи санҷиш ва вориди баҳо",
             "grade_entry.html — routes assessment_save, assessment_toggle",
             "Навъи санҷишро интихоб кунед ва баҳоро ворид намоед."),
            ("Натиҷаи ҳисоб бо вазни навъҳо",
             "grade_entry.html / monthly_journal.html",
             "Система вазни ҳар навъро ҳангоми ҳисоби миёна медонад."),
            ("Намуди умумии журнал + CTA",
             "grade_entry.html",
             "Санҷишҳо — ташкилшуда ва шаффоф, дар Портали Маориф."),
        ],
    },
    {
        "name": "Ҳисоби худкори баҳои чорга",
        "yt": "Портали Маориф дар 30 сония | Баҳои чорга бо як клик #Shorts",
        "desc": ("Ҳисоби автоматии баҳои чорга аз баҳоҳои рӯзона. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #чорга"),
        "scenes": [
            ("Ҷадвали журнал бо баҳоҳои рӯзона (ҳук)",
             "grade_entry.html",
             "Баҳои чоргаро дастӣ ҳисоб мекунед? Зарур нест!"),
            ("Навор: пахши тугмаи «Ҳисоби чорга»",
             "grade_entry.html — route calc_quarter_from_daily («.../calc-quarter/»)",
             "Журнали фанро кушоед ва тугмаи «Ҳисоби чорга»-ро пахш кунед."),
            ("Навор: натиҷаи ҳисоб барои ҳамаи хонандагон",
             "grade_entry.html / monthly_journal.html — сутуни чорга",
             "Система аз ҳамаи баҳоҳои рӯзона натиҷаро мебарорад."),
            ("Ҷадвали пурра бо баҳои чорга + CTA",
             "grade_entry.html",
             "Барои ҳамаи хонандагон — бо як клик. Соатҳо сарфа кунед!"),
        ],
    },
    {
        "name": "Тақсими соатҳои таълимӣ",
        "yt": "Портали Маориф дар 30 сония | Тақсими фанҳо байни омӯзгорон #Shorts",
        "desc": ("Тақсимоти соатҳои таълимӣ ва таъини омӯзгорон ба синфҳо. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #тақсимот"),
        "scenes": [
            ("Ҷадвали тақсимот (ҳук)",
             "«/schools/allocation/» — route lesson_allocation, шаблон school/lesson_allocation.html",
             "Ки кадом фанро ва дар кадом синф мегузаронад?"),
            ("Навор: воридшавӣ ба бахши «Тақсимот»",
             "school/lesson_allocation.html",
             "Ба бахши «Тақсимот» ворид шавед."),
            ("Навор: таъини фан + омӯзгор ба синф",
             "route save_lesson_allocation — ҳисоби автоматии сарборӣ",
             "Фан ва омӯзгорро ба синф таъин кунед — сарборӣ автоматӣ ҳисоб мешавад."),
            ("Ҷадвали тақсимоти пурра + CTA",
             "school/lesson_allocation.html",
             "Тақсимоти соатҳо — бе ҷадвалҳои когозӣ."),
        ],
    },
    {
        "name": "Гурӯҳбандии синфҳо",
        "yt": "Портали Маориф дар 30 сония | Гурӯҳбандии синф барои фанҳо #Shorts",
        "desc": ("Тақсими синф ба зергурӯҳҳо барои фанҳои гурӯҳӣ. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф"),
        "scenes": [
            ("Рӯйхати синфи калон (ҳук)",
             "class_list.html / class_detail.html",
             "Синфи калонро барои фани муайян ба гурӯҳҳо тақсим кардан лозим аст?"),
            ("Навор: эҷоди гурӯҳ",
             "«/schools/allocation/<id>/groups/» — route class_groups, шаблон school/class_groups.html",
             "Дар бахши «Тақсимот» барои фан гурӯҳҳои синф эҷод кунед."),
            ("Ҷадвали гурӯҳҳо бо омӯзгорони худ",
             "school/class_groups.html — routes save_class_groups, delete_class_groups",
             "Ҳар гурӯҳ омӯзгор ва журнали махсуси худро дорад."),
            ("Намуди умумӣ + CTA",
             "school/class_groups.html",
             "Гурӯҳбандӣ — оддӣ ва зуд, дар Портали Маориф."),
        ],
    },
    {
        "name": "Рейтинги омӯзгорон",
        "yt": "Портали Маориф дар 30 сония | Рейтинги шаффофи омӯзгорон #Shorts",
        "desc": ("Рейтинги омӯзгорон аз рӯи натиҷаҳои воқеии хонандагон. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #рейтинг #омӯзгор"),
        "scenes": [
            ("Ҷадвали рейтинг (ҳук)",
             "«/school/<id>/teachers/» — route teacher_list, шаблон teacher_list.html; мантиқ: portal/teacher_rating.py",
             "Кадом омӯзгор беҳтарин меҳнат кард? Система медонад."),
            ("Навор: кушодани саҳифаи рейтинг",
             "teacher_list.html — ajax: class_rankings_ajax, top_students_ajax",
             "Рейтинг аз натиҷаҳои воқеии хонандагон ҳисоб мешавад."),
            ("Ҷойҳои рейтинг бо нишондиҳандаҳо",
             "teacher_list.html",
             "Шаффоф ва одилона — бе ҳисоби дастӣ ва бе ҷанҷол."),
            ("Ҷадвали рейтинг + CTA",
             "teacher_list.html",
             "Рейтинги омӯзгорон — дар Портали Маориф."),
        ],
    },
    {
        "name": "Табели сарборӣ",
        "yt": "Портали Маориф дар 30 сония | Табели электронии сарборӣ #Shorts",
        "desc": ("Табели соатҳои омӯзгорон — электронӣ, бо экспорти Excel. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #табел"),
        "scenes": [
            ("Табели когозӣ vs электронӣ (ҳук)",
             "«/schools/documents/tabel/» — route workload_tabel, шаблон workload_tabel.html",
             "Табели соатҳои омӯзгоронро когозӣ мепуронед?"),
            ("Навор: пур кардани табели электронӣ",
             "workload_tabel.html — route workload_tabel_save",
             "Табели электронӣ: соатҳо ва сарборӣ дар як ҷо."),
            ("Навор: экспорт ба Excel",
             "route workload_tabel_export («.../tabel/export/»)",
             "Ба Excel экспорт кунед ва бо роҳбарият созиш кунед."),
            ("Файли омода + CTA",
             "workload_tabel.html",
             "Табел — ҳамеша дуруст ва омода."),
        ],
    },
    {
        "name": "Хатми чорга ва архив",
        "yt": "Портали Маориф дар 30 сония | Хатми чорга бо як тугма #Shorts",
        "desc": ("Бастани чорга, архив ва кушодани дубора ҳангоми зарурӣ. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #чорга"),
        "scenes": [
            ("Саҳифаи солҳои таҳсил / календар (ҳук)",
             "«/schools/years/» — route academic_years, шаблон academic_years.html",
             "Чорга тамом шуд? Онро бо як тугма мебаред."),
            ("Навор: тугмаи «Хатми чорга»",
             "routes quarter_close, quarter_reopen — шаблон quarter_close.html; мантиқ: portal/quarter_close.py",
             "«Хатми чорга» — баҳоҳо қулф ва ба архив мераванд."),
            ("Менюи маъмур / кушодани дубора",
             "route quarter_reopen_all («/schools/years/reopen-all/»)",
             "Хато ёфтед? Маъмур метавонад чоргаро боз кушояд."),
            ("Навор: зеркашии архив",
             "route quarter_archive_download («/schools/years/archive/»)",
             "Архиви чоргаро ҳамчун Excel зеркашӣ кунед — ҳуҷҷат ҳамеша омода."),
        ],
    },
    {
        "name": "Ҳисоботи маърифат",
        "yt": "Портали Маориф дар 30 сония | Ҳисоботи маърифат бо як клик #Shorts",
        "desc": ("Ҳисоботҳои расмӣ аз рӯи мактабҳо, ноҳия ва фанҳо. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #ҳисобот"),
        "scenes": [
            ("Ҷадвали ҳисобот (ҳук)",
             "«/schools/documents/maorif-report/» — route maorif_reports, шаблон maorif_reports.html",
             "Ҳисобот барои ноҳия ё вазорат лозим аст?"),
            ("Навор: интихоби параметрҳои ҳисобот",
             "maorif_reports.html; мантиқ: portal/maorif_report.py",
             "Ҳисоботи маърифат — аз рӯи мактабҳо, ноҳия ва фанҳо."),
            ("Навор: экспорт → файлҳои Excel",
             "routes maorif_report_export, maorif_report_total_export, maorif_report_grades_export",
             "Як клик — ва файлҳои Excel омодаанд."),
            ("Файлҳои омода + CTA",
             "maorif_reports.html",
             "Ҳисоботи расмӣ — дар чанд дақиқа, на рӯзҳо."),
        ],
    },
    {
        "name": "Ҳисоботи завуч",
        "yt": "Портали Маориф дар 30 сония | Ҳисоботи таҳлилии завуч #Shorts",
        "desc": ("Таҳлили сифати таълим ва ҷадвали рақамӣ барои завуч. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #завуч"),
        "scenes": [
            ("Саҳифаи ҳуҷҷатҳо (ҳук)",
             "«/schools/documents/» — шаблон documents_landing.html",
             "Завуч! Таҳлили сифати таълим бе кори дастӣ."),
            ("Навор: ҳисоботи завуч",
             "routes zavuch_report_export, zavuch_grades_export; мантиқ: portal/zavuch_report.py",
             "Ҳисоботи завуч: ҷадвали рақамӣ, сифат ва пешрафти синфҳо."),
            ("Натиҷаи омода / файли Excel",
             "«/schools/documents/class-reports/» — шаблон class_reports.html",
             "Ҳуҷҷати тайёр барои пешниҳод ба роҳбарият."),
            ("Намуди умумӣ + CTA",
             "documents_landing.html",
             "Таҳлил — зуд ва дуруст, дар Портали Маориф."),
        ],
    },
    {
        "name": "Ҳаракати хонандагон",
        "yt": "Портали Маориф дар 30 сония | Қабул, хуруҷ ва гузариши хонандагон #Shorts",
        "desc": ("Сабти ҳамаи ҳаракати хонандагон бо сана ва асос. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф"),
        "scenes": [
            ("Рӯйхати ҳаракати хонандагон (ҳук)",
             "«/schools/documents/movements/» — route student_movements, шаблон movements.html",
             "Хонанда гузашт ё омад? Ҳама гузаришҳо сабт мешаванд."),
            ("Навор: иловаи ҳаракат (қабул/хуруҷ/гузариш)",
             "routes movement_add, movement_edit, movement_delete; мантиқ: portal/movements.py",
             "Қабул, хуруҷ, гузариш ба синфи дигар — бо сана ва асос."),
            ("Ҳисоботи ҳаракат",
             "route movements_export («.../movements/export/»)",
             "Ҳисоботи ҳаракат — дар як саҳифа ва дар Excel."),
            ("Ҷадвали пурра + CTA",
             "movements.html",
             "Контингент — ҳамеша дуруст ва нав."),
        ],
    },
    {
        "name": "Статистикаи сифати таълим",
        "yt": "Портали Маориф дар 30 сония | Мумтозҳо, бебаҳоҳо ва ғайбатҳо #Shorts",
        "desc": ("Ҳисоботҳои махсус: хонандагони мумтоз, бе баҳо ва ғайбатҳо. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф"),
        "scenes": [
            ("Се ҳисобот якҷоя (ҳук)",
             "«/schools/documents/excellent/», «.../ungraded/», «.../absences/»",
             "Хонандагони мумтоз, бе баҳо ва ғайбатҳо — дар як ҷой."),
            ("Навор: кушодани ҳар як ҳисобот",
             "шаблонҳо: excellent_students.html, ungraded_students.html, absences.html",
             "Ҳисоботҳои махсус ҳар гурӯҳро ҷудо нишон медиҳанд."),
            ("Натиҷа / экспорт ба Excel",
             "routes excellent_students_export, ungraded_students_export, absences_export",
             "Роҳбарият мушкилотро зуд мебинад ва вақтию чора меандешад."),
            ("Намуди умумӣ + CTA",
             "documents_landing.html",
             "Сифати таълим — зери назорат, дар Портали Маориф."),
        ],
    },
    {
        "name": "Мониторинг ва назорат",
        "yt": "Портали Маориф дар 30 сония | Мониторинги мактаб дар вақти воқеӣ #Shorts",
        "desc": ("Дашборди мониторинг ва бахши назорат барои роҳбарият. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #мониторинг"),
        "scenes": [
            ("Дашборди мониторинг (ҳук)",
             "«/monitoring-dashboard/» — route monitoring_dashboard, шаблон monitoring_dashboard.html",
             "Роҳбарият ҳолати мактабро дар вақти воқеӣ мебинад."),
            ("Навор: нишондиҳандаҳои дашборд",
             "monitoring_dashboard.html — route export_monitoring_excel",
             "Синфҳо, баҳогузорӣ, журналҳо — ҳама зинда ва нав."),
            ("Бахши «Назорат»",
             "«/nazorat/» — route nazorat, шаблон nazorat.html; мантиқ: portal/nazorat.py",
             "Бахши «Назорат» — барои санҷишҳои сохторӣ ва назорати иҷро."),
            ("Дашборд + CTA",
             "monitoring_dashboard.html",
             "Идоракунии шаффоф — аз экрани шумо оғоз мешавад."),
        ],
    },
    {
        "name": "Фикри волидон",
        "yt": "Портали Маориф дар 30 сония | Лавҳаи «Фикри волидон» #Shorts",
        "desc": ("Волидон пешниҳод ва савол менависанд — мактаб посух медиҳад. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #волидон"),
        "scenes": [
            ("Лавҳаи фикрҳои волидон (ҳук)",
             "«/fikri-volidon/» — route parent_feedback, шаблон parent_feedback.html",
             "Волидон метавонанд фикри худро расман нависанд."),
            ("Навор: навиштани паём",
             "parent_feedback.html — формаи паём",
             "Лавҳаи «Фикри волидон» — пешниҳодҳо, саволҳо ва шикоятҳо."),
            ("Посухи маъмурият",
             "parent_feedback.html",
             "Маъмурият посух медиҳад — шаффоф ва фаврӣ."),
            ("Лавҳа + CTA",
             "parent_feedback.html",
             "Алоқаи мактаб ва волидон — дар Портали Маориф."),
        ],
    },
    {
        "name": "Видеодарсҳо ва китобхонаи электронӣ",
        "yt": "Портали Маориф дар 30 сония | Китобхонаи электронӣ ва видеодарсҳо #Shorts",
        "desc": ("Видеодарсҳо, дастурҳо ва китобҳои методӣ барои зеркашӣ. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #видеодарс"),
        "scenes": [
            ("Саҳифаи китобхона (ҳук)",
             "«/video-lessons/» — route video_lessons, шаблон video_lessons.html",
             "Китобхонаи электронӣ — дар дохили портал."),
            ("Навор: рӯйхати видеодарсҳо",
             "video_lessons.html — route video_download («/video-dl/<file>»)",
             "Видеодарсҳо барои дидан ва зеркашӣ — барои хонанда ва омӯзгор."),
            ("Китобҳои методӣ",
             "«/textbooks/» — route textbooks, шаблон textbooks.html; routes book_download, lib_download",
             "Дастурҳо ва китобҳои методӣ — ҳамеша дастрас."),
            ("Китобхона + CTA",
             "video_lessons.html / textbooks.html",
             "Дониш дар як клик — Портали Маориф."),
        ],
    },
    {
        "name": "Воситаҳои таҳсил",
        "yt": "Портали Маориф дар 30 сония | Менделеев, формулаҳо ва атлас #Shorts",
        "desc": ("Воситаҳои таҳсилӣ: ҷадвали Менделеев, формулаҳо, кишварҳо. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #таҳсил"),
        "scenes": [
            ("Ҷадвали Менделеев (ҳук)",
             "«/study/mendeleev/» — route mendeleev, шаблон mendeleev.html",
             "Ҷадвали Менделеев, формулаҳо, атласы кишварҳо..."),
            ("Навор: бахши «Воситаҳои таҳсил»",
             "«/study/» — route study_tools, шаблон study_index.html",
             "Бахши «Воситаҳои таҳсил» — ҳама дар як ҷо ва ройгон."),
            ("Навор: формулаҳо / кишварҳо / воситаҳо",
             "шаблонҳо: formulas.html, countries.html, tools.html — routes formulas, countries, tools",
             "Барои хонанда ва омӯзгор — дар ҳар вақти лозим."),
            ("study_index + CTA",
             "study_index.html",
             "Омӯзишро осон кунед — дар Портали Маориф."),
        ],
    },
    {
        "name": "Импорти Excel",
        "yt": "Портали Маориф дар 30 сония | Импорти рӯйхатҳо аз Excel #Shorts",
        "desc": ("Ворид кардани хонандагон ва омӯзгорон аз файли Excel дар як дақиқа. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #Excel"),
        "scenes": [
            ("Рӯйхати дарози когозӣ / Excel (ҳук)",
             "«/school/<id>/import_excel/» — route import_excel",
             "Рӯйхати хонандагонро дастӣ ворид мекунед? Зарур нест!"),
            ("Навор: зеркашии шаблон",
             "route download_template («.../download-template/»); папка: portal/excel_templates",
             "Шаблони Excel-ро зеркашӣ кунед ва пур намоед."),
            ("Навор: бор кардани файл",
             "routes import_excel, import_teachers («/school/<id>/teachers/import/»)",
             "Файлро бор кунед — ҳамаи хонандагон дар як дақиқа ворид мешаванд."),
            ("Рӯйхати пуршуда дар портал + CTA",
             "class_detail.html / teacher_list.html",
             "Импорти Excel — сарфаи соатҳо кор."),
        ],
    },
    {
        "name": "Кор бе интернет (офлайн-навбат)",
        "yt": "Портали Маориф дар 30 сония | Кор бе интернет — навбати офлайн #Shorts",
        "desc": ("Баҳоҳо ҳангоми буридани интернет гум намешаванд — навбати офлайн. "
                 "maorif-zafarobod.tj\n#Shorts #ПорталиМаориф #офлайн"),
        "scenes": [
            ("Огоҳии «интернет нест» дар журнал (ҳук)",
             "grade_entry.html — service worker «/sw.js» (route service_worker)",
             "Интернет бурид? Портал корро идома медиҳад."),
            ("Навор: ворид кардани баҳо дар ҳолати офлайн",
             "grade_entry.html — навбати офлайн (route daily_save)",
             "Баҳоҳо дар навбати офлайн захира мешаванд."),
            ("Навор: барқароршавии интернет → синхронизатсия",
             "grade_entry.html — синхронизатсияи навбат",
             "Баъди барқароршавии интернет — ҳама автоматӣ мефиристад."),
            ("Журнали пуршуда + CTA",
             "grade_entry.html",
             "Ҳеҷ баҳо гум намешавад — Портали Маориф."),
        ],
    },
]


def shade(cell, fill):
    """Ранг фон кардани катакча."""
    tcPr = cell._tc.get_or_add_tcPr()
    shd = OxmlElement("w:shd")
    shd.set(qn("w:val"), "clear")
    shd.set(qn("w:fill"), fill)
    tcPr.append(shd)


def add_box(doc, fill):
    """Як ҷадвали 1×1 бо ҳошия — рамка."""
    table = doc.add_table(rows=1, cols=1)
    table.style = "Table Grid"
    cell = table.rows[0].cells[0]
    shade(cell, fill)
    return cell


def para(cell, text, bold=False, italic=False, size=None, color=None,
         align=None, first=False):
    p = cell.paragraphs[0] if first else cell.add_paragraph()
    run = p.add_run(text)
    run.bold = bold
    run.italic = italic
    if size:
        run.font.size = Pt(size)
    if color:
        run.font.color.rgb = color
    if align:
        p.alignment = align
    return p


def build(doc):
    # Шрифти пойдор
    style = doc.styles["Normal"]
    style.font.name = "Calibri"
    style.font.size = Pt(11)

    # ---- Саҳифаи унвон ----
    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("\nПортали Маориф дар 30 сония")
    r.bold = True
    r.font.size = Pt(28)
    r.font.color.rgb = BLUE

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    r = p.add_run("Скриптҳои омода барои Fliki → YouTube Shorts")
    r.font.size = Pt(16)
    r.font.color.rgb = GRAY

    p = doc.add_paragraph()
    p.alignment = WD_ALIGN_PARAGRAPH.CENTER
    p.add_run("\nmaorif-zafarobod.tj\n\n"
              "Чӣ тавр истифода бурдан:\n"
              "1. Ҳар саҳифа = як видеои 30-сония\n"
              "2. Дар рамкаи зард скриншоти нишондодашударо гузоред\n"
              "3. Матни катакчаи кабудро копироват карда ба Fliki гузоред\n"
              "4. Видеоро вертикалӣ (9:16) сохта ба YouTube Shorts бор кунед")
    doc.add_page_break()

    # ---- Қисматҳои функсияҳо ----
    for i, f in enumerate(FEATURES, start=1):
        doc.add_heading(f"Видео {i} — {f['name']}", level=1)

        p = doc.add_paragraph()
        p.add_run("Номи YouTube: ").bold = True
        p.add_run(f["yt"])

        p = doc.add_paragraph()
        p.add_run("Тавсиф ва ҳештегҳо:").bold = True
        doc.add_paragraph(f["desc"])

        for j, (shot, where, voice) in enumerate(f["scenes"], start=1):
            # Рамкаи визуалӣ
            box = add_box(doc, SHOT_FILL)
            para(box, f"САҲНА {j} · {TIMES[j-1]}", bold=True, size=12,
                 color=BLUE, first=True)
            para(box, f"Тасвир: {shot}")
            para(box, f"Аз куҷо гиред: {where}", italic=True, size=9,
                 color=GRAY)
            img = SCREEN_DIR / f"v{i:02d}_s{j}.png"
            if img.exists():
                pimg = box.add_paragraph()
                pimg.alignment = WD_ALIGN_PARAGRAPH.CENTER
                pimg.add_run().add_picture(str(img), width=Inches(2.1))
            else:
                para(box, f"[ СКРИНШОТ ДАР ИН ҶО — {img} ]",
                     size=9, color=GRAY, align=WD_ALIGN_PARAGRAPH.CENTER)

            # Катакчаи матни овозӣ
            vbox = add_box(doc, VOICE_FILL)
            para(vbox, "МАТНИ ОВОЗӢ (нусхабардорӣ ба Fliki):",
                 bold=True, size=8, color=GRAY, first=True)
            para(vbox, voice, size=12)

            doc.add_paragraph()

        if i < len(FEATURES):
            doc.add_page_break()

    # ---- Қоидаи илова ----
    doc.add_page_break()
    doc.add_heading("Қоидаи илова кардани видеои нав", level=1)
    doc.add_paragraph(
        "Барои илова кардани видеои нав ҳеҷ қисмати кӯҳнаро тағйир надиҳед — "
        "танҳо дар охири ҳуҷҷат, пас аз ин саҳифа, қисмати нав бо ҳамин сохтор "
        "илова кунед:"
    )
    steps = [
        "Heading 1: «Видео N — [Номи функсия]» (N = рақами навбатӣ)",
        "Сатри «Номи YouTube»: «Портали Маориф дар 30 сония | [ном] #Shorts»",
        "Сатри «Тавсиф ва ҳештегҳо»: 1–2 ҷумла + #Shorts #ПорталиМаориф",
        "4 рамкаи визуалӣ (САҲНА 1–4) бо вақт: 0:00–0:07 / 0:07–0:15 / "
        "0:15–0:23 / 0:23–0:30",
        "Дар ҳар рамка: чӣ скриншот гиред + route/шаблони лоиҳа "
        "(аз portal/urls.py ё portal/templates/)",
        "Зери ҳар рамка — катакчаи кабуд бо матни овозӣ (10–15 калима, ~5–8 сония)",
        "Саҳнаи 1 = ҳук (савол/иддоо), Саҳнаи 4 = CTA",
        "Ҳар видеои нав — аз саҳифаи нав (Page Break)",
    ]
    for s in steps:
        doc.add_paragraph(s, style="List Bullet")


def main():
    doc = Document()
    build(doc)
    doc.save(OUTPUT)
    print(f"Done: {OUTPUT} | {len(FEATURES)} videos x 4 scenes")


if __name__ == "__main__":
    main()
