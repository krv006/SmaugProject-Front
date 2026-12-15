# Smaug · Phase 04 · Ekranlar inventari

## 1. Executive Summary

Maqsad — Admin yoki Analyst o‘z ma’lumotidan taxminan 10 daqiqada tekshirilgan Question va dashboard tayyorlashi. Viewer kerakli davrni tanlab, qaysi natijalar yangilanganini ko‘ra olishi kerak. Muvaffaqiyat mezoni — kamida bir mijoz o‘z dashboardini to‘rt hafta ketma-ket har hafta ochishi.

Dizayner avval §11 dan bosqichni, §5 dan kirish va rolni, §6–9 dan kadr va o‘tishlarni, §12 dan lokal rasmlarni oladi. §13 integratsiya chegarasini belgilaydi. [MVP](MVP-SCOPE.md) talablarni, [backend tahlili](BACKEND-ANALYSIS.md) §8–12 statik imkoniyatlarni, [tadqiqot](research/UI-UX-RESEARCH.md) va [indeks](research/REFERENCE-INDEX.md) vizual dalillarni beradi. Phase 04 raqamlari joriy topshiriq bo‘yicha. Tadqiqot R13 → bu yerda R11, R11 → R12, R12 → R13.

## 2. Product Model

Data Source ulanishi schema ichidagi table va view’larni ochadi. Uploaded File importi ham jadval beradi. Data Explorer namuna va ustunlarni tekshirish joyi. Visual Query Builder va SQL Editor bir xil tahlil jarayonining ikki kirishi. Draft o‘zgaradi → Run uning aniq nusxasidan Query Results oladi → Table qiymatlarni tekshiradi → Visualization shu natijani chizadi → Save Question query ta’rifi va ko‘rinishni birga saqlaydi. Keyingi Refresh saqlangan ta’rifni qayta bajaradi.

**Question** qayta ishlatiladi. Collection savol va dashboardlarni tartiblaydi. Dashboard Card savolga murojaat qiladi yoki Markdown saqlaydi. Global Filter karta maydonlariga bog‘lanadi. View rejimidagi tanlov asl Question’ni o‘zgartirmaydi. User roli amal turini, Groups orqali Permissions manba va kontent doirasini belgilaydi.

## 3. User Roles and Permissions

|Belgi|Kirish va amal chegarasi|
|---|---|
|A · Admin|Tashkilot ichida users, groups, manba, fayl, savol va grantlar. Boshqalarning job va cancel amallari mumkin, History faqat o‘ziniki.|
|N · Analyst|Tashkilot fayllarini ko‘rish, inspect va upload. Import, replace, append, delete faqat egasiga. Job va cancel o‘ziniki. Ichki files manbasida SQL kirishi B08 tekshiruviga bog‘liq.|
|V · Viewer|Collection orqali ruxsatli savol va results. SQL matni, history, cancel, yaratish, Data, Files va Admin menyulari yopiq. Dashboard view rejalashtirilgan.|
|U · A/N/V|Profil va sessiya. Savol uchun server view tekshiruvi. N uchun collection view/edit yoki egasi va source huquqi.|
|B / S|A yoki N tegishlicha kamida query_builder / sql bilan. Guruhlarda eng yuqori none < query_builder < sql ishlaydi.|
|E|A/N uchun Question can_edit. N da egasi va source yoki collection edit. Query o‘zgarsa tegishli B/S qayta tekshiriladi.|
|O / T|Kelajakdagi obyekt view huquqli U / edit huquqli A yoki N. ACL va meros ochiq.|

Har bir ichki havolada ham server qarori ustun. Grant yo‘qolsa eski qiymat va yopiq navigatsiya tozalanadi. Source granti bilan collection huquqi alohida tekshiriladi.

## 4. Information Architecture

- Chap sidebar yuqoridan Home, Questions, Dashboards, Collections (Personal, Shared va joriy shox), so‘ng Data Explorer va Files. Torayganda icon, accessible name, tooltip va faol belgi qoladi. Daraxtni ochish sidebarni kengaytiradi. Header joriy nom va breadcrumbni saqlaydi.
- Headerda ota yo‘liga qaytish, nom qidiruvi, New va user menyusi. New grantga qarab Visual Question, SQL Question, Upload, Connect, keyin Dashboard va Collection. Viewerda New yo‘q. Lokal schema va Questions qidiruvi o‘z kontekstida qoladi. Header bugun Questions doirasini yozadi, global rejim keyin.
- User menyusi profil, til, chiqish va A uchun Administration. Admin ichida Sources, People, Groups, Permissions bir darajada va workspace’ga qaytish. Source detail ichidan Permissions tegishli manbaga ochiladi.
- Mustaqil manzil kerak bo‘lsa page, ro‘yxat obyektiga nested page. Preview/Columns va Table/Chart tab. Editor, preview va mapping bir workspace panelida. Info/history drawer, qisqa qaror dialog, maydon qiymati popover, amallar dropdown, chipni olib tashlash va validatsiya inline. Back tanlov va ro‘yxat kontekstini qaytaradi. Dirty chiqish SYS-09 orqali.
- 1280 px dan boshlab markaziy natijaga ustuvorlik, bir vaqtda bitta yordamchi panel. Tablet’da dashboard o‘qiladi. URL’da faqat ulashiladigan tanlovlar. SQL, parol va token URL’ga tushmaydi.

## 5. Proposed Route Map

Taklif etilgan SPA yo‘llari. Har qator §6 dagi shu ID spetsifikatsiyasining bir qismi. Atributlar qo‘shni kadrga o‘tadi, amal chegarasi §3 bo‘yicha torayadi. Holat kodi §6 da. Oxirgi ustun asosiy rasmni beradi, yordamchilar va aniq yo‘llar §12 da.

|Yo‘l|ID va maqsad|Rol|Kirish → bog‘liq ekran|Holat|Rasm|
|---|---|---|---|---|---|
|/setup|AUTH-01 Birinchi Admin|Ochiq, setup kerak|Start → HOME-01 yoki AUTH-02|A|V17|
|/login|AUTH-02 Kirish|Sessiyasiz|Start, logout → HOME-01 yoki oldingi joy|A|V17|
|/|HOME-01 Ishni boshlash|U|Login, logo → QST-02, DS-02, FILE-03, EXP-01, DBV-01|P|V21|
|/admin/sources|DS-01 Ulanishlar|A|Admin → DS-02, DS-04|A|V37|
|/admin/sources/:id|DS-04 Manba nazorati|A|DS-01, Save → EXP-01, ADM-08|A|V18|
|/data|EXP-01 Jadvalni tekshirish|B|Data, DS-04, FILE-02 → QB-01, SQL-01|A|V36|
|/files|FILE-01 Fayllar|A,N|Sidebar → FILE-02, FILE-03|A|V21|
|/files/:id|FILE-02 Import natijasi|A,N|FILE-01, FILE-03 → EXP-01|A|V26|
|/files/import|FILE-03 Import tayyorlash|A,N egasi|New, FILE-01 → FILE-02|A|V26|
|/questions/new|QB-01 Vizual savol|B|New, EXP-01 → SQL-01, VIZ-01, QST-03|A|V01|
|/questions/sql|SQL-01 SQL yozish|S|New, EXP-01, QB-08 → VIZ-01, QST-03|A|V07|
|/questions|QST-01 Savol topish|U|Home, sidebar → QST-02|A|V21|
|/questions/:id|QST-02 Natijani ochish|U view|QST-01, COL-01, Save → QST-06, QST-07|A|V49|
|/questions/:id/edit|QST-06 Mavjud draft|E va B/S|QST-02 → QB-01 yoki SQL-01 → QST-02|A|V14|
|/collections/:id|COL-01 Papkani ko‘rish|O|Sidebar root yoki child → QST-02, DBV-01|K|V21|
|/search|COL-05 Global natija|U view|Header → QST-02, DBV-01|K|V19|
|/dashboards|DBE-01 Hisobot topish|O, yaratish T|Sidebar → DBV-01, DBE-02|K|V21|
|/dashboards/new|DBE-03 Yangi layout|T|DBE-02, QST-07 → DBV-01|K|V24|
|/dashboards/:id/edit|DBE-03 Layout tahriri|T|DBV-01, QST-07 → DBV-01|K|V13|
|/dashboards/:id|DBV-01 Hisobotni o‘qish|O|Home, COL-01, DBE-01 → DBE-03 (T)|K|V22|
|/admin/users|ADM-01 People|A|Admin → ADM-02, ADM-05|A|V44|
|/admin/groups|ADM-05 Groups|A|Admin, ADM-01 → ADM-07, ADM-08|A|V45|
|/admin/permissions|ADM-08 Access|A|Admin, DS-04 → ADM-09, ADM-10|P|V54|

Explorer source/table tanlovi URL parametrida, VIZ-01 QB-01, SQL-01 yoki QST-06 ichida (V30). N manba tafsilotini Explorer ichida o‘qiydi. Noma’lum manzil SYS-05 orqali Home’ga qaytaradi. Fallback texnik yo‘l sifatida sanoqdan tashqarida.

## 6. Complete Screen Inventory

A = AVAILABLE_STATIC (kodda dalil bor, runtime sinalmagan), P = PARTIAL (qisman), K = PENDING_CONTRACT (kelishuv kerak), F = FRONTEND_ONLY (yangi endpoint talab qilmaydi), U = UNVERIFIED (dalil yetarli emas). Kodlar faqat holat ustuniga tegishli. Har ID bitta dizayn birligi. Bir xil qator ichidagi kichik holatlar shu kadrdagi izoh yoki komponent misollari. ★ mustaqil Stitch frame. Qolganlari oila ichidagi asosiy kadr yoki §9 kutubxonasiga joylanadi. Har oila raqami Stitch bosqichiga mos, R15 kutubxonasi 00 da chiziladi va 15 da tekshiriladi.

### R01 · SH Application Shell

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|SH-01|COMPONENT ★|F|Shell · keng sidebar, header, breadcrumb va faol bo‘lim. Logo Home’ga qaytaradi.|
|SH-02|VARIANT ★|F|Tor sidebar · nom headerda qoladi, fokus bilan icon izohi ochiladi.|
|SH-03|POPOVER ★|P|New dropdown · ruxsatli amallar va manzil §4, bo‘sh menyu yashiriladi.|
|SH-04|POPOVER ★|P|Search · scope va nom, klaviaturada natija tanlash, Enter ro‘yxatga, Escape ortga.|
|SH-05|POPOVER ★|A|User · ism, rol, profil, Admin va barcha sessiyalardan chiqish.|
|SH-06|DIALOG ★|A|Profil · ism va UZ/RU/EN, Save bilan header yangilanadi.|
|SH-07|VARIANT ★|F|Viewer va Admin navini yonma-yon tekshirish, Admin ichidan ishga qaytish.|
|SH-08|STATE|F|Bootstrap · neytral skelet, setup va me aniqlanguncha yopiq linklar chiqmaydi.|

### R02 · AUTH Authentication & Setup

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|AUTH-01|PAGE ★|A|Setup · markazda tashkilot, to‘liq ism, email, parol va ko‘rsatish. Yaratish → sessiya. 403 da statusni tekshirib Login.|
|AUTH-02|PAGE ★|A|Login · email va parol, ko‘rsatish, Kirish, reset uchun Admin izohi. Muvaffaqiyatda ruxsatli joy ochiladi.|
|AUTH-03|STATE ★|A|Status · tekshirish va xato kartasi, qayta tekshirishgacha forma yopiq.|
|AUTH-04|STATE ★|A|422 maydonlarda, 401 umumiy xabar, 429 kutish va mavjud bo‘lsa Retry-After. Parol qayta chiqarilmaydi.|
|AUTH-05|STATE|A|Expired · SYS-06 orqali AUTH-02, qaytish manzili saqlanadi.|

### R03 · HOME Home & Getting Started

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|HOME-01|PAGE ★|P|Workspace · tepada grantli tezkor amallar, pastda ruxsatli Questions nomi va mavjud joyi, keyin Dashboards. Qator detail ochadi. Yuklash xatosida Retry.|
|HOME-02|VARIANT ★|A|Birinchi Admin · manba yo‘q bo‘lsa Connect, muqobil Upload. DS-02 ochiladi.|
|HOME-03|VARIANT ★|A|Birinchi Analyst · Upload yoki grantli jadvalni tanlash. EXP-01 ga o‘tadi.|
|HOME-04|VARIANT ★|P|Viewer · ulashilgan natijalarni ochish. Bo‘sh bo‘lsa Admin bilan bog‘lanish izohi. Yaratish yo‘q.|
|HOME-05|STATE|F|Empty · faqat bo‘sh listdan so‘ng rolga mos boshlash. KPI va tasdiqlanmagan recents yo‘q.|

### R04 · DS Data Sources

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|DS-01|PAGE ★|A|Sources · nom, engine, holat, mavjud oxirgi sync jadvali. Connect yoki qatorni ochish. Bo‘shda birinchi ulanish.|
|DS-02|DIALOG ★|F|Engine · PostgreSQL 12+, MySQL 8 / MariaDB 10.5+, MSSQL 2016+ → DS-03. Versiyalar MVP maqsadi.|
|DS-03|DRAWER ★|A|Connection · nom, host, port, baza, login, parol, SSL. Advanced ichida pool, timeout, row limit. Test, Save yoki ortga.|
|DS-04|PAGE ★|A|Detail · sarlavha va status, rekvizitlar xulosasi, sync paneli. Explore, manual Sync, Edit, Access, Delete. Sync tugagach schema yangilanadi.|
|DS-05|VARIANT ★|A|Edit · DS-03 mavjud qiymatlar bilan. has_password belgisi, yangi secret ixtiyorini aniq ajratish. PATCH dan so‘ng job bo‘lsa kuzatish.|
|DS-06|STATE ★|A|Test · kutish, muvaffaqiyat, alohida read-only warning, ulanish xatosida input qoladi. Parametr o‘zgarsa test eskiradi.|
|DS-07|STATE ★|A|Sync · queued/running, 409 da kutish, failure da avvalgi schema sanasi va manual Sync. Scan natijasi EXP-03 da.|
|DS-08|DIALOG ★|A|Delete · nom va bog‘liq savollar manbasiz qolishi haqida izoh. Tasdiq → DS-01. Ichki files himoyalangan.|
|DS-09|STATE|K|SSH · kelajakdagi Advanced joyi qayd etilsin, faol forma kontraktga bog‘liq.|

### R05 · EXP Data Explorer

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|EXP-01|WORKSPACE ★|A|Explorer · chapda grantli source tanlovi, schema → table/view → column, o‘ngda nom va Preview/Columns. Jadval tanlansa 100 tagacha qator. B → QB-01, S → SQL-01.|
|EXP-02|COMPONENT|F|Qidiriladigan daraxt · mos nomning ota yo‘li saqlanadi, clear ochilgan shoxni qaytaradi. SQL ham ishlatadi.|
|EXP-03|VARIANT ★|A|Columns · physical va semantic type, mavjud statistika, cached values. Null stats va hali scan qilinmagan qiymat alohida izohlanadi.|
|EXP-04|STATE ★|A|Schema yo‘q yoki inactive table → qayta olish, A uchun DS-04. Preview xatosi yoki timeout → Retry. Bo‘sh jadvalda ustunlar qoladi.|

### R06 · FILE File Management & Import

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|FILE-01|PAGE ★|A|Files · nom, format, import holati bo‘yicha jadval. Upload yoki detail. Bo‘sh ro‘yxatda tanlash va drop.|
|FILE-02|PAGE ★|A|Detail · fayl nomi, holati, jadval va warnings, job natijalari. Tayyor jadval → Explore. Egasi/A uchun Replace, Append, Delete.|
|FILE-03|WORKSPACE ★|A|Import · qadamlar, fayl zonasi, namuna va Back/Next. Tanlashdan review va importgacha §7.1.|
|FILE-04|STATE ★|F|Drop · drag-over va mos kelmaydigan tur/hajm. Klaviaturada file picker.|
|FILE-05|STATE ★|A|Multipart progress · baytlar, tugagach inspect. 413, 422 yoki uzilishda faylni qayta tanlash.|
|FILE-06|VARIANT ★|A|Excel · sheet ro‘yxati va faol preview, tanlanganlar soni. Bo‘sh sheetda tanlovga qaytish.|
|FILE-07|VARIANT ★|A|CSV/TSV · delimiter, encoding, header va skip ustida, preview pastda. Qayta inspect.|
|FILE-08|VARIANT ★|A|Mapping · asl nom, namuna, yangi nom, type, date format, skip va table name.|
|FILE-09|VARIANT ★|A|Review · sheet → table, faol va chiqarilgan ustunlar, sozlamaga qaytish yoki Import.|
|FILE-10|STATE ★|A|Jobs · sheet bo‘yicha queued/running, progress, terminaldan keyin detail yangilanadi.|
|FILE-11|STATE ★|A|Success va partial · tayyor jadval linklari, warnings sonlari, muvaffaqiyatsiz sheet sababi.|
|FILE-12|STATE ★|A|Failed · parse yoki worker xatosi. Sozlamani tekshirish yoki yangi upload, mavjud statusni qayta olish.|
|FILE-13|DIALOG ★|A|Replace/Append · amalga qarab almashtirish yoki qator qo‘shish oqibati, joriy jadval, yangi fayl va aniq tasdiq.|
|FILE-14|STATE ★|A|Schema mismatch · missing va extra ikki ro‘yxatda, tuzatilgan fayl bilan FILE-13 ga qaytish.|
|FILE-15|DIALOG ★|A|Delete · fayl, jadval va Question ta’siri. 409 da kutish, muvaffaqiyatda FILE-01.|

### R07 · QB Visual Query Builder

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|QB-01|WORKSPACE ★|A|Builder · bo‘sh draftda source birinchi. Keyin tahrirlanadigan qadamlar, Run va pastda natija.|
|QB-02|DIALOG ★|A|Source picker · manba → schema/table yoki import jadvali, Saved Questions tabida mos savolni qidirish.|
|QB-03|POPOVER ★|A|Columns · nom, tur, tanlov va son. Raw va Summary almashganda ziddiyatni ko‘rsatish.|
|QB-04|POPOVER ★|A|Filter · field → operator → typed value. Sana, interval, list va null misollari §7.2.|
|QB-05|COMPONENT|F|Condition group · AND qatori va bir daraja OR qavsi. Chipni tahrirlash yoki olib tashlash.|
|QB-06|POPOVER ★|A|Summarize · bir nechta hisob, grouping va date step. Natija nomlari ko‘rinadi.|
|QB-07|POPOVER ★|A|Sort va limit · output ustuvorligi, yo‘nalish va qator chegarasi.|
|QB-08|DRAWER ★|A|Generated SQL · compile, nusxani o‘qish, S bilan SQL-01 ga o‘tkazish. Draft qoladi.|
|QB-09|VARIANT ★|A|To‘liq draft · Run → natija jadvali → VIZ-01 yoki QST-03. QST-06 da nom va saqlash maqsadi qoladi.|
|QB-10|STATE ★|A|Invalid · 422 tegishli qadamda, chain yoki ustun xatosini tuzatish, Run qayta ochiladi.|
|QB-11|STATE|A|Running, zero, failed, timeout va stale uchun SYS-02, SYS-04, SYS-10, SYS-11.|

### R08 · SQL SQL Workspace

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|SQL-01|WORKSPACE ★|A|SQL · database, read-only toolbar, chap EXP-02, Monaco va pastki natija. Bo‘shda Run yopiq.|
|SQL-02|POPOVER ★|F|Autocomplete · schema asosida jadval va ustun, Enter bilan kursorga kiritish.|
|SQL-03|VARIANT ★|F|Selection · ajratilgan matn, Run selected va Ctrl+Enter, editor/result splitter va yig‘ilgan schema.|
|SQL-04|DRAWER ★|A|History · oxirgi 100 tagacha shaxsiy urinish, vaqt, status. Bo‘sh izoh, mavjud SQLni tanlash draftni himoyalaydi.|
|SQL-05|STATE ★|A|Running · elapsed, Cancel → cancelling. Terminal, 404/409 va uzilish §7.3.|
|SQL-06|VARIANT ★|A|Results · Table/Chart, vaqt, qator soni, cached va truncated, Save → QST-03.|
|SQL-07|STATE ★|A|Read-only rad etilishi, SQL xatosi va timeout. Matn qoladi, zero SYS-02, stale SYS-11.|

### R09 · VIZ Visualization Builder

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|VIZ-01|WORKSPACE ★|P|Natija paneli · Table, taklif, manual tanlov, Data/Format va live preview. Apply draftga qaytaradi, Save → QST-03.|
|VIZ-02|POPOVER ★|F|Chart picker · mos turlar va mos kelmaslik sababi, tanlovda preview qoladi.|
|VIZ-03|VARIANT ★|F|Table · ustunlar tartibi, visibility, kamida bitta ustun va format namunasi.|
|VIZ-04|VARIANT ★|F|KPI · bitta qiymat, birlik, null holati.|
|VIZ-05|VARIANT ★|P|Vertical bar va horizontal bar · bir mapping, yo‘nalish varianti.|
|VIZ-06|VARIANT ★|F|Stacked bar · turkum va series, legend bilan solishtirish.|
|VIZ-07|VARIANT ★|F|Line va area · vaqt tartibi, uzilgan interval va bir nechta series.|
|VIZ-08|VARIANT ★|P|Pie va donut · ulush, legend, yaroqsiz qiymatda Table.|
|VIZ-09|VARIANT ★|F|Pivot · row, column, value, takroriy katak ogohlantirishi.|
|VIZ-10|COMPONENT|P|Mapping va Format paneli · axis, label, series, legend, son, foiz, valyuta va ranglar.|
|VIZ-11|DIALOG ★|P|Conditional formatting · column, chegara va natija namunasi, qoida qo‘llash yoki bekor qilish.|
|VIZ-12|STATE ★|F|Missing field, invalid mapping, noma’lum settings yoki empty → qayta bog‘lash, Table yoki queryga qaytish.|

### R10 · QST Saved Questions

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|QST-01|PAGE ★|A|Questions · nom qidiruvi, mavjud metadata va ruxsatli qatorlar. Ochish yoki grant bilan New. No-match → clear.|
|QST-02|PAGE ★|A|Question · nom, Refresh, natija Table/Chart, Info. E uchun Edit va Delete, T uchun keyin Dashboard. Maskalangan SQL yashirin.|
|QST-03|DIALOG ★|A|Save Question · nom, query manbasi, viz xulosasi va cache TTL. Save → detail, 422 da draft saqlanadi.|
|QST-04|DRAWER ★|A|Info · mavjud metadata, ruxsatli manba, joy va tahrir huquqi. Yopilganda natija pozitsiyasi qoladi.|
|QST-05|DIALOG ★|A|Delete · nomni tasdiqlash va qaytish QST-01. Rad etilsa ro‘yxatni yangilash.|
|QST-06|VARIANT ★|A|Edit · original turdagi workspace va VIZ-01. Run, Save changes yoki Discard → QST-02.|
|QST-07|DIALOG ★|K|Add to Dashboard · ruxsatli dashboard tanlash yoki yaratish, editor ichida kartani tasdiqlash.|
|QST-08|STATE ★|A|Missing source · ko‘rinadigan savol nomi va E uchun qayta tanlash. Restricted → SYS-05, ro‘yxatga qaytish.|
|QST-09|STATE|K|Collection tanlash · QST-03 ichida COL-04 manzil tanlovi keyin. Mavjud collection_id saqlanadi.|

### R11 · COL Collections & Search

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|COL-01|PAGE ★|K|Collection · chapda Personal/Shared va nested tree, tepada yo‘l, markazda tur, nom va joy. Qator → child, Question yoki Dashboard.|
|COL-02|DIALOG ★|K|Create/Rename · parent yo‘li, nom, Save → joriy shox yangilanadi.|
|COL-03|DIALOG ★|K|Delete · papka nomi va tarkib oqibati tasdiqlangach o‘chirish → ota papka.|
|COL-04|DRAWER ★|K|Move · ruxsatli manzil daraxti, yangi yo‘l preview, tasdiqdan so‘ng yangi joyga o‘tish.|
|COL-05|PAGE ★|K|Search · header matni, nom bo‘yicha Question/Dashboard natijalari, tur va yo‘l. Ochish yoki tozalash.|
|COL-06|STATE ★|K|Empty → T uchun New. Restricted → ota yoki Home. No-match → clear. Yopiq obyekt nomi yashirin.|

### R12 · DBE Dashboard Builder

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|DBE-01|PAGE ★|K|Dashboards · nom va joy ro‘yxati, view ochish, T uchun Create va Edit. Bo‘shda ruxsatga mos yo‘l.|
|DBE-02|DIALOG ★|K|Create · nom va ruxsatli joy → bo‘sh editor.|
|DBE-03|WORKSPACE ★|K|Editor · toolbar, 12 ustunli grid, bo‘shda Add Question yoki Markdown. Save va Discard.|
|DBE-04|VARIANT ★|K|To‘la grid · visualization va matn kartalari, drag, resize, klaviatura muqobili.|
|DBE-05|DRAWER ★|K|Add Question · nom qidiruvi, tanlangan natija preview, Add → grid. No-match va preview xatosi.|
|DBE-06|VARIANT ★|F|Markdown · yangi yoki mavjud kartada inline matn va render preview.|
|DBE-07|POPOVER ★|F|Card dropdown · tahrir, siljitish, o‘lcham, kartani olib tashlash. Asl Question saqlanadi.|
|DBE-08|DRAWER ★|K|Global Filter · nom, sana/category/numeric range sozlamalari, keyin mapping.|
|DBE-09|VARIANT ★|K|Mapping · karta ustida mos field, unmapped sababi, invalid tip va qamrov soni.|
|DBE-10|POPOVER ★|K|Auto-refresh · off, 1, 5, 15, 60 daqiqa. Tanlov draftga tushadi.|
|DBE-11|STATE ★|K|Saving va xato · draft va individual karta xatosi saqlanadi, Discard SYS-09, Save → View.|
|DBE-12|DIALOG ★|K|Delete dashboard · T tasdiqlasa ro‘yxatga qaytish, savollar mustaqil qoladi.|

### R13 · DBV Dashboard Viewer

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|DBV-01|PAGE ★|K|Dashboard · nom, oxirgi yangilanish, Refresh, faol filterlar, KPI, chart, table va matn. T bo‘lsa Edit.|
|DBV-02|COMPONENT|K|Filter toolbar · o‘zgargan qiymatlar, Apply, Reset va URL holati.|
|DBV-03|POPOVER ★|K|Date · boshlanish va tugash, tozalash, teskari oraliq xatosi.|
|DBV-04|POPOVER ★|K|Category · ruxsatli qiymat qidiruvi, tanlov va bo‘sh natija.|
|DBV-05|POPOVER ★|K|Numeric range · min/max, chegarani tekshirish.|
|DBV-06|STATE ★|K|Initial va card loading · skeleton, qo‘lda yoki interval bilan yangilash, vaqt belgisi.|
|DBV-07|STATE ★|K|Partial failure · bir karta Retry, boshqasida 0 qator yoki restricted, sog‘lom kartalar ochiq.|
|DBV-08|POPOVER ★|K|Export · ruxsatli natija uchun CSV/XLSX, joriy filter qamrovi. QST-02 ham ishlatadi.|
|DBV-09|VARIANT ★|K|Tablet · o‘qish tartibi, yig‘iluvchi filtrlar va jadval ichki scroll, edit handle yo‘q.|

### R14 · ADM Administration

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|ADM-01|PAGE ★|A|People · ism, email, role, active va inactive, Create, qatorni ochish va guruhlarga o‘tish.|
|ADM-02|DRAWER ★|A|Create/Edit user · ism, email, rol, yaratishda parol. Save → People, so‘ng membership. Duplicate emailda forma qoladi.|
|ADM-03|DIALOG ★|A|Activate/Deactivate · foydalanuvchi va sessiya oqibati, last Admin rad etilsa ro‘yxat yangilanadi.|
|ADM-04|DIALOG ★|A|Password reset · Admin yangi parolni tasdiqlaydi, eski sessiyalar tugashi aytiladi.|
|ADM-05|PAGE ★|A|Groups · nom va a’zolar, Create, Rename, Members, Delete. Bo‘shda birinchi guruh.|
|ADM-06|DIALOG ★|A|Group · yaratish yoki nom almashtirish, conflict → nomga fokus.|
|ADM-07|DRAWER ★|A|Membership · a’zolar, bo‘shda user tanlash, qo‘shish va chiqarish. Scope yangilanadi.|
|ADM-08|PAGE ★|P|Permissions · chapda manba, o‘ngda guruh × daraja. Source va kelajakdagi Collection tablari. Save, Discard.|
|ADM-09|POPOVER ★|P|Effective access · guruhlar va maksimal grant, ma’lumot to‘liq bo‘lmasa yakuniy daraja noma’lum.|
|ADM-10|VARIANT ★|K|Collection matrix · papka daraxti, guruhlar va view/edit. Parent merosi ochiq.|
|ADM-11|DIALOG ★|A|Delete group · a’zolik va grantlar yo‘qolishini tasdiqlash → ADM-05.|
|ADM-12|STATE ★|A|Last Admin, 409, maydon xatosi va takroriy submit himoyasi. Begona rol SYS-05.|

### R15 · SYS Shared Interaction Patterns

|ID|Tur|Holat|Tarkib, amal va qabul mezoni|
|---|---|---|---|
|SYS-01|COMPONENT ★|F|Loading va skeleton · birinchi yuklash va refetch.|
|SYS-02|COMPONENT|F|Empty, no-match, zero rows, null va bo‘sh matn namunalari.|
|SYS-03|COMPONENT|F|Form field · inline validation, pending va focus.|
|SYS-04|COMPONENT|F|Server error · request ID, timeout va tiklanish.|
|SYS-05|COMPONENT|F|Access · denied va yashirilgan 404.|
|SYS-06|STATE ★|A|Session expired · login va qaytish.|
|SYS-07|COMPONENT|F|Job va transfer · progress, terminal, ogohlantirish.|
|SYS-08|DIALOG ★|F|Confirm · nom, oqibat, xavfsiz fokus va aniq amal.|
|SYS-09|DIALOG ★|F|Unsaved changes · Qolish yoki tashlash.|
|SYS-10|COMPONENT|F|Execution strip · uzoq Run, metadata, cache, truncation.|
|SYS-11|COMPONENT|F|Stale · avvalgi natija, o‘zgargan draft va Run.|
|SYS-12|COMPONENT ★|F|Data table · header, row, scroll, type va focus.|
|SYS-13|COMPONENT|F|Overlay oilasi · dropdown, popover, drawer, tooltip va keyboard focus.|
|SYS-14|COMPONENT|F|Toast va persistent alert · qisqa tasdiq va joyida tiklanish.|

## 7. Detailed Complex Workspace Specifications

### 7.1 FILE-03 · Import va yangilash

1. FILE-04/05 da CSV, TSV, XLSX, XLS va sozlanadigan 200 MB standart chegarani ko‘rsating. Bitta multipart `file` → 201 FileOut.id. Progress ma’lum bo‘lmasa noaniq indikator. Aloqa uzilsa avval Files holatini tekshirish. Chunked upload talabi B03 da.
2. Inspect parametrlari sheet, header_row (0 sarlavhasiz, maksimum 1000), skip_rows (0–100000), delimiter, encoding. FILE-06/07 da tanlov chapda yoki jadval ustida, 100 qatorgacha preview markazda. O‘zgarishda eski preview belgilanadi, faqat so‘nggi javob Next’ni ochadi. CSV bitta, Excel 1–50 sheet. Har sheet konfiguratsiyasi alohida qoladi.
3. FILE-08 da table_name, column index, name, type (number/text/date/datetime/boolean), skip, sana uchun DD.MM.YYYY, YYYY-MM-DD yoki MM/DD/YYYY. Auto uchun columns=null. Qo‘lda kamida bitta faol ustun. FILE-09 dan xato sheetga bevosita qaytish.
4. Import 202 jobs[] → FILE-10, har ID uchun SYS-07. Har terminaldan keyin FileOut yangilanadi. FILE-11 da values_not_parsed, empty_columns_dropped, extra_cells_ignored sonlari mavjud bo‘lsa yoziladi. FILE-12 da faqat xato sheetni ajrating. Job cancel, resume va avtomatik takrorlash boshqaruvi yo‘q.
5. FILE-13 bir xil format va eski config bilan bitta multipart yuboradi. Replace jadval tarkibini almashtiradi, Append qator qo‘shadi. Schema tekshiruvi job natijasida ham xato berishi mumkin. FILE-14 da result.details.missing/extra dan foydalaning. 409 da joriy ish tugashini kuting.

**Qabul testi.** Ikki sheetdan biri ishlamasa tayyor jadval ochiladi, ikkinchisining sababi saqlanadi. 100% transferda import hali boshlanmagan bo‘lishi mumkin.

### 7.2 QB-01 · Visual Query Builder

Manba satri → Filter → Columns yoki Summarize → Sort/Limit → Run. Har qadam qayta ochiladi. QB-09 misoli — Sotuv, shu yil VA (Toshkent YOKI Samarqand), summa yig‘indisi, oy va hudud, oy o‘sishi. Natija panelida SYS-10 va SYS-12, so‘ng Table/Chart.

|ID|QuerySpec va boshqaruv|Tekshiruv|
|---|---|---|
|QB-02|source aynan table_id yoki question_id. Import table_id bilan. Saved Question bir xil data_source_id, ruxsat va SQL savolda result_columns talab qiladi.|Cycle/depth xatosida qayta tanlash. Manba almashsa yo‘qoladigan tanlovlarni avval ko‘rsatish.|
|QB-03|columns ≤200. group_by yoki aggregations bilan qo‘shilmaydi.|Summaryga o‘tishdan oldin tasdiq.|
|QB-04/05|filters ≤20 AND element. Har biri column, op, value yoki any_of ichida ≤20 oddiy OR shart.|Ichma-ich OR, join, calculated field va erkin spec kalitlari yopiq.|
|QB-04|Son/id eq, ne, gt, gte, lt, lte, between, in. Matn/category eq, ne, in, contains, starts_with. Boolean eq, ne.|between ikki qiymat, in ro‘yxat. Field o‘zgarsa operator va qiymat qayta tekshiriladi.|
|QB-04|Date/datetime taqqoslash, last_days, last_months, this_month, this_year. Barchasida is_null, not_null, other faqat shu ikkisi.|Nisbiy davrda son, joriy davr va null uchun inputsiz chip.|
|QB-06|aggregations ≤10, count, count_distinct, sum, avg, min, max, median. Faqat count ustunsiz.|Mos bo‘lmagan turga sabab. group_by ≤2, column va sana uchun step day/week/month/quarter/year.|
|QB-07|order_by ≤5, by output nomi, direction asc (default) yoki desc. limit 1–10000.|O‘chgan output sortini qayta tanlamaguncha Run yopiq.|
|QB-08/09|Compile data_source_id va query_spec dan sql qaytaradi. Run mode builder va ayni manba/spec bilan bajariladi.|Preview ishga tushirmaydi. SQLga nusxa o‘tganda asl draft qoladi. Teskari avtomatik konversiya yo‘q.|

**Qabul testi.** Uchinchi group va ikkinchi daraja OR kiritilmaydi. Filter o‘zgarsa SYS-11, timeoutda davrni toraytirish, 0 qatorda oxirgi filterga qaytish mumkin. Har qadamda yashirin Run yo‘q.

### 7.3 SQL-01 · SQL Workspace va umumiy Run

Manba va Run tepada. Chapda schema search va ustun qo‘shish, markazda lokal Monaco syntax highlighting, pastda balandligi o‘zgaradigan results. History ochilganda schema yig‘iladi. Tanlov bo‘lsa Ctrl+Enter aynan selectionni, aks holda butun matnni bajaradi. Har urinishda manba, bajarilgan matn va yangi execution_id UUID bog‘lanadi. mode sql, use_cache standart true. Read-only tekshiruv serverda.

|Voqea|Kutiladigan ko‘rinish|
|---|---|
|Run|Sinxron HTTP javobi kutiladi, vaqt yuradi. Takror Run yopiq. Default 60 s, yuqori 300 s. SQL 10 000 qator, maksimum 100 000.|
|Cancel|A yoki egasi N alohida server so‘rovi yuboradi. 202 → Bekor qilinmoqda. Erta 404 yoki yakunlangan 409 da asl javobni kutish. Dublikat Run ID 409 da avtomatik takrorlamaslik.|
|Yakun|QUERY_FAILED va details.reason cancelled → Bekor qilindi. QUERY_TIMEOUT → davr/limitni qisqartirish. QUERY_NOT_ALLOWED → read-only izohi. Boshqa xatoda joy ma’lum bo‘lsagina qator belgilanadi.|
|Transport uzildi|HTTP abort serverda to‘xtashni tasdiqlamaydi. Yakun noma’lum, History orqali mavjud holat tekshiriladi. History limit 1–100, yangi birinchi, running/success/failed/cancelled/timeout.|
|RunOut|columns name/type tartibida rows, row_count, duration_ms, cached, truncated, suggested_viz. Cheklangan son yoniga limit belgisi. 0 qator muvaffaqiyat. SQL faqat ruxsat bilan.|

**Qabul testi.** Selection bajarilgach Save oldidan aynan qaysi matn ishlatilishi ko‘rinadi. Buffer o‘zgarsa eski chart yangi SQL bilan saqlanmaydi. Cancel bilan bir vaqtda success kelsa haqiqiy terminal ko‘rsatiladi.

### 7.4 VIZ-01 va QST-02 · Natijadan Question’gacha

Data tabida typed field → rol, select yoki drag. Format tabida axis label, series, legend, palette, per-series rang, birlik, valyuta, foiz va namunaviy son. Yonida live preview. suggested_viz boshlang‘ich taklif, manual tanlov ustun. Format o‘zgarishi Run chaqirmaydi.

|Kadr|Minimal mapping va qabul sharti|
|---|---|
|VIZ-03/11|Table’da reorder, hide va conditional rule chegarasi qiymat bilan tekshiriladi. Rang o‘chirilsa son o‘qiladi.|
|VIZ-04|KPI bitta aniq qiymat. Ko‘p qatorda foydalanuvchini hisobni aniqlashga qaytarish.|
|VIZ-05/06|Category + numeric. Uzun nomda horizontal. Stack uchun series va mos legend.|
|VIZ-07|Tartibli X va bir yoki ko‘p sonli Y. Null segmentda chiziq uziladi.|
|VIZ-08|Kategoriya va ulush. Manfiy yoki jami nol bo‘lsa Table.|
|VIZ-09|Row × column → value. Dublikatda yashirin yig‘indi o‘rniga hisobni aniqlash talab qilinadi.|

viz_type table/kpi/bar/stacked_bar/line/area/pie/pivot. Horizontal va donut variantlari uchun alohida enum yo‘q. viz_settings JSON serializatsiyasi ≤20 000, ichki shakli ochiq. Noma’lum settings yoki yo‘qolgan ustunda Table va qayta mapping. QST-03 da cache_ttl null standart, 0 keshsiz, maksimum 86400 s. Save muvaffaqiyatidan so‘ng QST-02, Refresh saqlangan ta’rif bilan results oladi. Edit original rejimni ochadi. Save as alohida oqimga kiritilmagan.

**Qabul testi.** QST-04 ni yopganda grafik saqlanadi. Mavjud Question qayta ochilganda ustun o‘zgargan bo‘lsa noto‘g‘ri o‘qqa avtomatik ulanmaydi. Viewer uchun faqat ruxsatli natija.

### 7.5 DBE-03 va DBV-01 · Dizayn talabi, K

- Toolbar Add Question, Markdown, Filter, refresh interval, Save va Discard. 12 ustunda siljitish va resize paytida yangi joy chegarasi ko‘rinadi. Keyboard menyusida yo‘nalish va o‘lcham, Escape eski joyga. Kartalar ustma-ust qolmaydi. DBE-05 dagi tanlovdan preview → Add. DBE-06 matn va render o‘rtasida qaytadi.
- DBE-08 da sana oralig‘i, kategoriya qiymatlari yoki son min/max uchun nom va mos tur. DBE-09 da masalan Davr → Sotuv.sana va Qaytim.sana, Ombor KPI bog‘lanmagan. “3 kartadan 2 tasi bog‘langan” va sabab. Markdown hisobga kirmaydi. Invalid fieldni almashtirish yoki bog‘lanishni olib tashlash. SQL parameter taxmin qilinmaydi.
- Sinov tanlovi → kartalarni tekshirish → interval → Save → View. Xatoda draft ochiq qoladi. Dirty Discard → SYS-09 → avvalgi View yoki list. Edit rejimida avtomatik yangilash bilan konflikt §14 da.
- Viewerda draft qiymatlar bilan amaldagi tanlov ajraladi. Apply → URL va bog‘langan kartalar, Reset → boshlang‘ich holat. Manual Refresh joriy filterlarni saqlaydi. Off yoki 1/5/15/60 daqiqada oldingi ish tugagach yangilash. Parallel kartalar mustaqil, kechikkan eski javob yangi filter natijasini bosmaydi.
- DBV-07 da 403 qiymatni tozalaydi, zero filterlarni ochadi, Retry faqat xato kartaga tegadi. Tablet’da tartib yuqoridan pastga, filterlar bir joyda, jadval o‘z ichida siljiydi. Export qaysi natija va filterga tegishli ekanini ko‘rsatadi.

**Qabul testi.** Ikki bog‘langan karta yangilanadi, uchinchisi sababi bilan o‘z holida qoladi. Bitta xato butun layoutni yopmaydi. V uchun edit, drag va resize ko‘rinmaydi.

### 7.6 ADM-08 · Grantni tekshirish

Manbani tanlash → barcha group grantlarini o‘qish → none/query_builder/sql o‘zgarishlarini ko‘rib chiqish → to‘liq ro‘yxatni saqlash → qayta o‘qish. Qidiruvda yashiringan qatorlar ham ro‘yxatda qoladi. To‘liq ma’lumotsiz Save yopiq. A guruh QB, B guruh SQL bersa yakuniy source darajasi SQL. A ni pasaytirish B ni bekor qilmaydi. ADM-10 uchun collection view/edit alohida. Membership amali user yaratishdan keyin xato bersa mavjud userdan davom etiladi.

## 8. End-to-End User Flows

|№|Yo‘l|Uzilish va qaytish|
|---|---|---|
|1|SH-08 → AUTH-03 → AUTH-01 → HOME-02 → SH-05 logout → AUTH-02 → HOME-01|Setup 201 sessiya ochadi. Keyingi kirishda Login. 403 da statusni qayta olish.|
|2|A DS-01 → DS-02 → DS-03 → DS-06 → Save → DS-04 → DS-07 → EXP-01|Warningni o‘qish, testni qaytarish, sync xatosida manual Sync.|
|3|N FILE-01 → FILE-03 → FILE-05 → FILE-06 yoki FILE-07 → FILE-08 → FILE-09 → FILE-10 → FILE-11 → FILE-02 → EXP-01|FILE-12 dan sozlamaga, partialda tayyor jadvalga.|
|4|EXP-01 → QB-01 → QB-04 → QB-06 → QB-09 Run → VIZ-01 → QST-03 → QST-02|QB-10 → xato qadam. QB-08 dan S uchun SQL-01.|
|5|SQL-01 → SQL-03 → SQL-05 → SQL-06 → VIZ-01 → QST-03 → QST-02|SQL-07 dan kodga. Selection Save qarori §14.|
|6|QST-01 → QST-02 → QST-06 → QB-09 yoki SQL-06 → VIZ-01 → Save → QST-02|QST-08 da grant bilan manbani tuzatish, aks holda list.|
|7|QST-02 → QST-07 → DBE-02 yoki mavjud DBE-03 → DBE-05 → DBE-04 → Save → DBV-01|K. Bekor qilinsa original savolga.|
|8|DBE-03 → DBE-08 → DBE-09 → DBE-10 → DBE-11 → DBV-01|K. Mos kelmagan mappingga qaytish, xatoda draft qoladi.|
|9|V HOME-04 → DBV-01 → DBV-03/04/05 → DBV-02 Apply → DBV-06 Refresh → Reset|K. DBV-07 dan bitta kartani tiklash.|
|10|A ADM-01 → ADM-02 → ADM-05 → kerak bo‘lsa ADM-06 → ADM-07 → ADM-08 → ADM-09|ADM-12 dan tegishli maydonga. ADM-10 K.|
|11|FILE-02 → FILE-13 → schema tekshiruvi va FILE-10 → FILE-11 → FILE-02|FILE-14 → tuzatish → FILE-13. 409 da statusni olish.|
|12|Run yoki Save → SYS-04 → 401 da SYS-06 → AUTH-02 → ruxsat qayta tekshirilgan manzil|403/404 → SYS-05. Noma’lum mutation natijasini qayta o‘qish, avtomatik takrorlamaslik.|
|13|SH-04 → QST-01 yoki keyin COL-05 → COL-01 dagi kontent → QST-02 / DBV-01|COL-06 da clear yoki ota papka. Move COL-04 orqali, K.|

## 9. Shared Interaction States

|ID|Barcha oilalarda qo‘llash|
|---|---|
|SYS-01/02|Skeleton kelajak layout joyini ushlaydi. Refetch paytida faqat ruxsatli eski natija qoladi. Empty yaratishga, no-match clear’ga, zero filterga olib boradi. NULL, 0 va bo‘sh satrning o‘qiladigan belgilari turlicha.|
|SYS-03/04/05|Label yonida sabab, birinchi xatoga fokus. Xavfsiz xabar, mavjud request ID. Faqat xavfsiz o‘qishda Retry. 403 da ruxsat izohi, yashirilgan 404 da “Topilmadi yoki kirish cheklangan”.|
|SYS-06|401 da umumiy bitta refresh. Login/setup/refresh bu sikldan tashqarida. Tiklanmasa maxfiy natijalarni yopish, Login. Boshqa userga draft o‘tmaydi. Logout barcha sessiyalarni tugatadi.|
|SYS-07|Transfer baytlari, sync/scan/import job progressi va Run vaqti alohida. Egasi/A statusni kuzatadi, success/failed da polling tugaydi. Uzilishda status qayta olinadi. 401/403/404 da polling to‘xtaydi.|
|SYS-08/09|Destructive dialogda nom va oqibat, fokus xavfsiz tugmada. Dirty holatda qolish yoki tashlash. Dirty bo‘lmasa to‘g‘ridan-to‘g‘ri chiqish.|
|SYS-10/11|Manba, oxirgi bajarilish, vaqt va qatorlar bir joyda. Query almashsa natija eskirgan belgisi va Run. Yangi javob kelguncha eski qiymat bilan Save yopiq.|
|SYS-12|Sticky header, virtual rows, son o‘ngda, uzun nom to‘liq ochiladi. Gorizontal scroll jadval ichida. Server pagination faqat kontrakt bilan.|
|SYS-13/14|Tab modal ichida, Escape xavfsiz yopadi, fokus triggerga qaytadi. Dropdown strelka/Enter bilan, tooltip hover va fokusda. Toast qisqa tasdiq uchun. Xato va job yakuni joyida qoladi, status screen readerga e’lon qilinadi.|

## 10. Design System Requirements

- **Foundations.** Surface, text, muted, border, action, focus, success, warning, danger, disabled va chart uchun semantic tokenlar. Page title, section, body, label, metadata, tabular number va code iyerarxiyasi. Spacing shkalasi, border, radius va elevation panel, overlay va jadvalni ajratsin. Icon + label, aniq focus ring, compact table va odatiy forma zichligi. Shell, split workspace va 12-column dashboard grid. Brend, rang qiymati, shrift va theme Phase 05 da.
- **Application.** SH-01–07 sidebar, header, breadcrumb, search, user va New. SYS-01–14 bilan button (primary, secondary, destructive, icon, pending), input, password, checkbox, select, combobox, tabs, badge, alert, progress, skeleton, empty/error, dropdown, dialog, drawer, popover va tooltip uchun default, hover, focus, disabled, invalid misollari.
- **BI.** DS-02 engine selector, EXP-02 schema tree, EXP-03 type va metadata, SYS-12 preview, FILE-08 mapping, QB-04–07 chip, condition group, aggregation va step container. SQL-01 toolbar va splitter, SYS-10 execution metadata, VIZ-02/10 picker, config va legend, VIZ-04 KPI, DBE-04 card, DBV-02 filterlar, ADM-08 permission matrix.
- **Chart.** Categorical palitrada series ranglari barqaror, sequential palitrada qiymat tartibi seziladi. Semantic warning va error ranglariga matn yoki belgi qo‘shiladi. Farqlash uchun chiziq uslubi va marker. Axis label va birlik kesilmasin, gridline ma’lumotdan sustroq. Tooltip fokusda ham series, aniq qiymat va davrni beradi. Null oralig‘i, empty izohi va Table fallback majburiy.
- **Muhit.** 1280 px va kengroq desktop, tablet View. UZ Latin default, RU, EN uzun sarlavha va tugmalar bilan sinov. 1 250 000,50 · DD.MM.YYYY · Asia/Tashkent. Aktivlar, icon, Monaco worker va chartlar lokal. Arxitektura [ARCHITECTURE.md](../ARCHITECTURE.md) bo‘yicha shadcn/ui, TanStack Table/Virtual, ECharts, Monaco, React Grid Layout. Server holati TanStack Query’da, draft lokal yoki zarur bo‘lsa Zustand’da. Bezakli KPI Home’da ishlatilmaydi.

## 11. Stitch Design Execution Plan

Stitch 00 — loyiha Phase 05. 01–14 da avval ko‘rsatilgan tayanch kadrdan boshlang, keyin §6 dagi diapazonning barcha ★ kadrlarini va ichki holatlarini yoping. Har bosqich 00 komponentlari va tasdiqlangan shellni qayta ishlatadi, Auth faqat foundation oladi. §10 komponentlari va §9 interaction qoidalari har qatorga tegishli. Tayyorlik sharti — kirish, asosiy amal, xato va qaytish o‘zaro bog‘langan, K qismlar handoffda belgilangan. Birinchi V asosiy, qolganlari yordamchi. §12 da har birining aniq yo‘li bor.

|Stitch va maqsad|Majburiy ID · oldingi bosqich|Ketma-ket natija va komponentlar|Qabul testi va holat|Backend va istisno|Rasmlar|
|---|---|---|---|---|---|
|00 Design System|SYS-01–SYS-14 · —|SYS-12 jadval → maydon, overlay va feedback kutubxonasi|Focus, pending, denied va uzun RU label bir xil tizimda o‘qiladi|F, sessiya A. Yakuniy sahifalar kirmaydi|V43 · V53 · V02|
|01 Application Shell|SH-01–SH-08 · 00|SH-01 → tor nav → header va menyular to‘plami|V da New yashirin, collapse faol yo‘lni saqlaydi|P global search. Admin formalarisiz|V21 · V46 · V19|
|02 Authentication & Setup|AUTH-01–AUTH-05 · 00,01|AUTH-03 → setup va login formalari|403, 422, 401 va 429 dan qaytish ko‘rinadi|A, cookie muhiti ochiq. Signup va email reset yo‘q|V17 · V18|
|03 Home & Getting Started|HOME-01–HOME-05 · 01,02|HOME-01 → uch rol uchun boshlash variantlari|Empty va fetch error ajraladi, V kontentni ochadi|P dashboard. Recents va KPI yo‘q|V21 · V46|
|04 Data Sources|DS-01–DS-09 · 01,03|DS-01 → engine va connection → sync detail|Test eskirishi, warning va sync failed ajraladi|SSH K, qo‘shimcha connector yo‘q|V18 · V37|
|05 Data Explorer|EXP-01–EXP-04 · 04|EXP-01 → daraxt, preview va metadata tablari|100 qator chegarasi, missing schema va S gate ko‘rinadi|A, stats null. Schema tahriri yo‘q|V36 · V38 · V39 · V20|
|06 File Management & Import|FILE-01–FILE-15 · 03,05|FILE-03 → Excel/CSV preview → mapping/review → jobs → detail va mutation|Partial va mismatchdan tayyor jadval yoki tuzatishga o‘tiladi|A multipart. Resume, cancel va ETL yo‘q|V26 · V32 · V34 · V35 · V21|
|07 Visual Query Builder|QB-01–QB-11 · 05,06|QB-01 → picker va typed chips → hisob → compile va Run|§7.2 chegaralarida invalid, zero va stale tekshiriladi|A, chain ACL ochiq. Join va formula yo‘q|V01 · V03 · V04 · V05 · V06 · V47 · V02|
|08 SQL Workspace|SQL-01–SQL-07 · 05,07|SQL-01 → schema va selection → History, cancel va results|202 dan keyin kutish va terminal alohida, selection aniqlanadi|A, cancel race. Viewer va parametrlar yo‘q|V07 · V36 · V50 · V08|
|09 Visualization Builder|VIZ-01–VIZ-12 · 07,08|VIZ-03 → picker → mapping → chart variantlari va format|Missing field fallback, null va conditional format o‘qiladi|P settings. Qo‘shimcha chart yo‘q|V30 · V09 · V10 · V41 · V42 · V43|
|10 Saved Questions|QST-01–QST-09 · 07–09|QST-02 → list, Save, Info va mavjud editor varianti|Edit–Run–Save qaytadi, missing source va denied ajraladi|A, picker va Add K. Save as yo‘q|V49 · V51 · V14 · V40 · V21|
|11 Collections & Search|COL-01–COL-06 · 01,10|COL-01 → tree, move, global natija va header varianti|Restricted nom chiqmaydi, empty va no-match farqli|K. Meros va SQL ichida search yo‘q|V21 · V48 · V19|
|12 Dashboard Builder|DBE-01–DBE-12 · 09–11|DBE-03 → grid, picker, Markdown → mapping → Save va list|Keyboard resize, unmapped, dirty va failure §7.5 dan o‘tadi|K. Persist formati va SQL parametrlarisiz|V13 · V24 · V23 · V25 · V12 · V21|
|13 Dashboard Viewer|DBV-01–DBV-09 · 09,12|DBV-01 → filterlar → card states → tablet|Apply/Reset va bitta karta Retry, V da handle yo‘q|K, export ochiq. Public link, drill-down va PDF yo‘q|V22 · V11 · V15 · V16 · V53|
|14 Administration|ADM-01–ADM-12 · 01,04,11|ADM-01 → Groups va membership → source matrix → ACL varianti|Last Admin, bo‘sh guruh va to‘liq grant saqlash ko‘rinadi|Source A, collection K. Audit UI yo‘q|V44 · V45 · V54 · V52|
|15 Final Design Audit|Barcha ID · 00–14|SYS va barcha oilalar → §8 oqimlar bo‘yicha nuqsonlar ro‘yxati|Har ID, rol, til, tablet, keyboard va blocker qayta tekshiriladi|Runtime va SLA ochiq. Yangi kadr yoki kod yo‘q|V53 · V43 · V15|

00 da SYS-01 ichiga feedback namunalarini, SYS-12 ichiga data va keyboard misollarini joylang. 01 da SH-01 header va ikkala menyuga tayanch. 05 daraxti 07–08 da, 07 natija qismi 08–10 da, 09 renderer 10 va 12–13 da, 11 destination picker 10 va 12 da qayta ishlatiladi. Keyin tasdiqlanadigan panel uchun oldingi bosqichda faqat ochilish joyini belgilang. 15 da §8 o‘tishlari bo‘yicha bo‘shliqlarni mavjud ID ga qaytaring.

## 12. Reference Assignment

[Indeks](research/REFERENCE-INDEX.md) bilan lokal papka solishtirildi. 54 noyob ID, 54 fayl (52 PNG, 1 JPG, 1 AVIF), 54 tasi ochildi va vizual ko‘rildi. Yo‘q, yaroqsiz yoki indeksdan tashqari fayl 0. V20 da Models ro‘yxati bor, baza → table uchun V38 kuchliroq. V49 grafikni ko‘rsatadi, header amallari V14 bilan to‘ldiriladi. V48 yaratish triggerini ko‘rsatadi. V46 assignee taklifi faqat ixcham ro‘yxat uchun. V27/28 sheet hajmi, V33 keng preview, V29 report canvas va V31 filter paneli ko‘rildi. Ular qo‘shimcha majburiy kadr bermaydi. Tanlangan 49 rasmning yo‘li repo ildizidan, bosiladigan havola shu hujjatdan hisoblanadi.

|Dalil darajasi|Oila va cheklov|
|---|---|
|Bevosita tayanch yetarli|R07 qadamlar, R09 mapping/format, R10 natija va Info, R14 people/groups/matrix. Validation, saqlash va ruxsatlar §7–9 bo‘yicha tekshiriladi.|
|Qisman|R01 collapse, R02 login/expired, R04 test/sync, R05 stats, R06 jobs/mismatch, R08 cancel/history, R11 move, R12 keyboard resize, R13 tablet va R15 recovery uchun bevosita kadr yetishmaydi. Bu holatlar Smaug takliflari.|
|Analog|R03 uchun mustaqil rasm yo‘q. V21 tarkib iyerarxiyasi va V46 topish usuli rolga moslashtiriladi.|

§5 dagi asosiy rasmga §11 dagi oila to‘plamidan faqat tegishli nazorat misolini qo‘shing. Masalan, DS-01 va DBE-01 list tuzilishi V21, DS-02 tanlovi V37, DBE-03 mapping V13. VIZ-01 barcha hostlarda V30 bilan. Hech bir rasmning brendi yoki to‘liq kompozitsiyasi ko‘chirilmaydi.

|ID|Lokal fayl|Olinadigan saboq|Ko‘chirilmaydi|
|---|---|---|---|
|V01|[docs/research/references/07-query-builder/metabase-notebook.png](research/references/07-query-builder/metabase-notebook.png)|Qadamlar va Run tartibi|join va custom column|
|V02|[docs/research/references/07-query-builder/metabase-preview.png](research/references/07-query-builder/metabase-preview.png)|Draft yonida kichik natija|avtomatik step Run|
|V03|[docs/research/references/07-query-builder/metabase-source-picker.png](research/references/07-query-builder/metabase-source-picker.png)|Qidiruvdan manba tanlash|begona papka turlari|
|V04|[docs/research/references/07-query-builder/metabase-filter.png](research/references/07-query-builder/metabase-filter.png)|Bir satrda o‘qiladigan shartlar|rangga to‘liq tayanish|
|V05|[docs/research/references/07-query-builder/metabase-summarize.png](research/references/07-query-builder/metabase-summarize.png)|Hisob va guruh yonma-yon|cheksiz guruh|
|V06|[docs/research/references/07-query-builder/metabase-sort.png](research/references/07-query-builder/metabase-sort.png)|Sort yo‘nalishi va ketma-ketligi|faqat icon|
|V07|[docs/research/references/08-sql-editor/metabase-sql-results.png](research/references/08-sql-editor/metabase-sql-results.png)|Editor ostidagi jadval|mayda toolbar|
|V08|[docs/research/references/08-sql-editor/metabase-sql-chart.png](research/references/08-sql-editor/metabase-sql-chart.png)|Koddan chartga o‘tish|ortiqcha turlar|
|V09|[docs/research/references/09-visualization/metabase-chart-picker.png](research/references/09-visualization/metabase-chart-picker.png)|Picker ochilganda preview qolishi|map va funnel|
|V10|[docs/research/references/09-visualization/metabase-chart-options.png](research/references/09-visualization/metabase-chart-options.png)|Data va axis yon paneli|begona defaultlar|
|V11|[docs/research/references/12-dashboard-viewer/metabase-filters.png](research/references/12-dashboard-viewer/metabase-filters.png)|Bir toolbar ostida ikki karta|qo‘shimcha grouping|
|V12|[docs/research/references/11-dashboard-builder/metabase-filter-location.png](research/references/11-dashboard-builder/metabase-filter-location.png)|Joylashuv orqali filter qamrovi|bir nechta scope modeli|
|V13|[docs/research/references/11-dashboard-builder/metabase-card-binding.png](research/references/11-dashboard-builder/metabase-card-binding.png)|Kartadagi field va o‘ng sozlama|linked filter zanjiri|
|V14|[docs/research/references/10-questions/metabase-explore-result.png](research/references/10-questions/metabase-explore-result.png)|Natijadan editorga qaytish|bookmark|
|V15|[docs/research/references/12-dashboard-viewer/metabase-apply.png](research/references/12-dashboard-viewer/metabase-apply.png)|O‘zgargan tanlovlar va Apply|suzuvchi panelni aynan olish|
|V16|[docs/research/references/12-dashboard-viewer/metabase-date-chip.png](research/references/12-dashboard-viewer/metabase-date-chip.png)|Sana chipini tozalash|AQSh sana formati|
|V17|[docs/research/references/02-authentication/metabase-account.png](research/references/02-authentication/metabase-account.png)|Vertikal account formasi|ko‘p bosqichli onboarding|
|V18|[docs/research/references/04-data-sources/metabase-connection.png](research/references/04-data-sources/metabase-connection.png)|Rekvizitlar ketma-ketligi|setupda majburiy baza|
|V19|[docs/research/references/01-app-shell/metabase-search.png](research/references/01-app-shell/metabase-search.png)|Nom va joy natijalari|murakkab sidebar filterlari|
|V20|[docs/research/references/05-data-explorer/metabase-browse.png](research/references/05-data-explorer/metabase-browse.png)|Sidebar va list aloqasi|Models navigatsiyasi|
|V21|[docs/research/references/13-collections/metabase-contents.png](research/references/13-collections/metabase-contents.png)|Faol papka va tarkib jadvali|pinned va bulk amallar|
|V22|[docs/research/references/12-dashboard-viewer/metabase-overview.png](research/references/12-dashboard-viewer/metabase-overview.png)|KPI va trend iyerarxiyasi|ortiqcha chart yoki tab|
|V23|[docs/research/references/11-dashboard-builder/metabase-markdown.png](research/references/11-dashboard-builder/metabase-markdown.png)|Grafik yonida matn tahriri|tashqi media|
|V24|[docs/research/references/11-dashboard-builder/metabase-add-text.png](research/references/11-dashboard-builder/metabase-add-text.png)|Edit toolbar va Save|faqat iconli amallar|
|V25|[docs/research/references/11-dashboard-builder/metabase-rendered-text.png](research/references/11-dashboard-builder/metabase-rendered-text.png)|Render qilingan matn|masofaviy GIF|
|V26|[docs/research/references/06-file-import/power-query-sheet-picker.png](research/references/06-file-import/power-query-sheet-picker.png)|Chap sheet va o‘ng preview|Transform Data|
|V30|[docs/research/references/09-visualization/power-bi-field-mapping.png](research/references/09-visualization/power-bi-field-mapping.png)|Field va rol yaqinligi|parallel ko‘p panel|
|V32|[docs/research/references/06-file-import/power-query-csv-preview.png](research/references/06-file-import/power-query-csv-preview.png)|Delimiter yonida CSV namunasi|ETL|
|V34|[docs/research/references/06-file-import/power-query-encoding.png](research/references/06-file-import/power-query-encoding.png)|Encoding tanlovi|tekshirilmagan kodlashlar|
|V35|[docs/research/references/06-file-import/power-query-csv-settings.png](research/references/06-file-import/power-query-csv-settings.png)|Fayl parametrlarini guruhlash|lokal path so‘rash|
|V36|[docs/research/references/08-sql-editor/redash-schema-browser.png](research/references/08-sql-editor/redash-schema-browser.png)|Schema search va ochilgan ustun|faqat uzun yassi list|
|V37|[docs/research/references/04-data-sources/superset-engine.png](research/references/04-data-sources/superset-engine.png)|Engine tanlov bloklari|boshqa driverlar|
|V38|[docs/research/references/05-data-explorer/superset-table-picker.png](research/references/05-data-explorer/superset-table-picker.png)|Source → schema → table|dataset yaratish|
|V39|[docs/research/references/05-data-explorer/superset-metadata.png](research/references/05-data-explorer/superset-metadata.png)|Type va metadata qatorlari|tahrir checkboxlari|
|V40|[docs/research/references/10-questions/superset-save-chart.png](research/references/10-questions/superset-save-chart.png)|Nom va joy qarori|Save as|
|V41|[docs/research/references/09-visualization/superset-explore.jpg](research/references/09-visualization/superset-explore.jpg)|Preview va data zichligi|uch zich panel|
|V42|[docs/research/references/09-visualization/power-bi-rule.png](research/references/09-visualization/power-bi-rule.png)|Qiymat chegarasi va qoida|ortiqcha aggregatsiya|
|V43|[docs/research/references/09-visualization/power-bi-rule-result.png](research/references/09-visualization/power-bi-rule-result.png)|Raqam ustidagi format|faqat qizil-yashil kod|
|V44|[docs/research/references/14-administration/metabase-people.png](research/references/14-administration/metabase-people.png)|People va faollik filtri|taklif emaili|
|V45|[docs/research/references/14-administration/metabase-groups.png](research/references/14-administration/metabase-groups.png)|Guruh va a’zolar soni|tayyor maxsus guruhlar|
|V46|[docs/research/references/01-app-shell/linear-quick-search.avif](research/references/01-app-shell/linear-quick-search.avif)|Ixcham takliflar|@ sintaksisi|
|V47|[docs/research/references/07-query-builder/metabase-generated-sql.png](research/references/07-query-builder/metabase-generated-sql.png)|Builder bilan yonma-yon SQL|custom column|
|V48|[docs/research/references/13-collections/metabase-new-collection.png](research/references/13-collections/metabase-new-collection.png)|Daraxt yonida Create|begona model bo‘limi|
|V49|[docs/research/references/10-questions/metabase-question.png](research/references/10-questions/metabase-question.png)|Trend va axis|aynan namunadagi qiymatlar|
|V50|[docs/research/references/08-sql-editor/metabase-native-editor.png](research/references/08-sql-editor/metabase-native-editor.png)|Kod va natija nisbati|yashirin Run|
|V51|[docs/research/references/10-questions/metabase-info.png](research/references/10-questions/metabase-info.png)|Info drawer ichidagi metadata|tasdiqlanmagan history|
|V52|[docs/research/references/14-administration/metabase-collection-access.png](research/references/14-administration/metabase-collection-access.png)|Guruh va huquq qatorlari|Curate semantikasi|
|V53|[docs/research/references/15-shared-patterns/metabase-denied-card.png](research/references/15-shared-patterns/metabase-denied-card.png)|Bitta denied karta izolyatsiyasi|xarita|
|V54|[docs/research/references/14-administration/metabase-collection-tree.png](research/references/14-administration/metabase-collection-tree.png)|Papka daraxti va matrix|meros qoidalari|

## 13. Backend Dependencies and Blockers

Statik asos main e43a83b va api-docs f260732. [B01–B11](BACKEND-ANALYSIS.md#18-backend-questions-and-blockers) bo‘yicha 52 ro‘yxatdagi operatsiya va 11 roadmap operatsiyasi ajratilgan. K kadrlar dizaynga kiradi. Implementatsiyadan oldin quyidagi dalillar kerak.

|Ustuvorlik|ID va bog‘liqlik|Yopish sharti|
|---|---|---|
|P0 B01|DBE, DBV, QST-07|Dashboard, card ID, layout, save yaxlitligi, refresh, ACL va mapping execution. Question results faqat execution_id/use_cache oladi.|
|P0 B02|COL, ADM-10, QST-09|Tree, personal/shared, CRUD, target, group ACL va inheritance. Mavjud collection_id va policy picker yaratish uchun yetmaydi.|
|P1 B03/B04|FILE-05/10, SQL-05|Chunked talabi va ingress qarori, jobs[] bilan partial. Cancel race, Redis va Viewer cheklovi.|
|P1 B05/B06|VIZ, DBV-08, SH-04, COL-05|Settings versiyasi, export scope/limit/redaction, global search. Hozir faqat Question nomi qidiriladi.|
|P1 B07/B08|AUTH, FILE, QB-02|SameSite/refresh, parallel setup, org fayl ko‘rinishi va chained Question grantlari.|
|P1 B09|DS-02/09|SSH maydonlari va driver, SSL va minimal versiyalarni amaliy tekshirish.|
|P2 B10/B11|DS-03, SYS-04/07|Source options va 100k hard cap, Retry-After/request ID ko‘rinishi, scheduled sync/scan egasi. Dashboard intervali alohida.|

## 14. Unresolved Product and Design Decisions

|Qaror egasi|Ochiq savol|Dizayn uchun vaqtinchalik qoida|
|---|---|---|
|Product va Analyst|Selectiondan qaysi SQL saqlanadi, tahrirdan keyin draft qanday tiklanadi?|Bajarilgan matnni ko‘rsatish, farq bo‘lsa qayta Run yoki aniq tanlov. Sessiyalararo draft tiklanishi va’da qilinmaydi.|
|Product va Data|Pivot dublikatlari va bir nechta KPI qatori qanday hisoblanadi?|Aniq aggregation so‘rash.|
|Product va Backend|URL va default ustuvorligi, hech qayerga ulanmagan filter, SQL kartalari, interval va parallel edit konflikti qanday ishlaydi?|Qamrov sonini ko‘rsatish, ziddiyatda draftni saqlab qolish. URL sxemasi ochiq.|
|Admin va Backend|Collection o‘chirilsa ichidagi obyektlar va merosga nima bo‘ladi? Export joriy kesimmi yoki to‘liq natijami?|Ta’sir va ruxsat aniqlanmaguncha yakuniy tasdiq matni ochiq.|
|Design va Product|Theme, branding, zichlik, tablet tartibi va recents zarurati qanday?|Phase 05 da tokenlar va uzun tarjimalarni tekshirish. Home’da ruxsatli ro‘yxat asosiy.|

## 15. Final Coverage Audit

**Sanoq usuli.** §5 dagi 23 path bir martadan. DBE-03 ikki manzilda, QST-06 mavjud workspace varianti, VIZ-01 ichki panel. §6 dagi IDlar bir martadan, ★ faqat alohida kadrlar uchun. Kichik holat va komponentlar hostda ko‘rsatiladi. Til, breakpoint, rol va qayta ishlatish faqat mustaqil ID olganda qo‘shimcha kadr beradi. SYS-08/09 umumiy dialog andozalari, obyektga xos tasdiqlar o‘z matni va oqibati bilan alohida kadr. §9 va §11 takror sanalmaydi.

|Tur|ID|★ kadr|K ID|
|---|---:|---:|---:|
|PAGE|16|16|4|
|WORKSPACE|6|6|1|
|DIALOG|20|20|5|
|DRAWER|9|9|3|
|POPOVER|16|16|5|
|COMPONENT|16|3|1|
|STATE|28|22|6|
|VARIANT|27|27|4|
|Jami|138|119|29|

**22 asosiy ekran** (16 PAGE + 6 WORKSPACE), **45 overlay** (20 + 9 + 16). 29 ta PENDING_CONTRACT birligi orasida 5 asosiy ekran va jami 26 mustaqil kadr bor. PARTIAL alohida hisoblanadi. 16 Stitch bosqichi bo‘yicha 00 dan 15 gacha kadrlar — 5, 7, 4, 4, 8, 3, 15, 9, 7, 11, 8, 6, 12, 8, 12, 0.

|Tekshiruv|Qamrov va natija|
|---|---|
|R01–03, R14|A/N/V, setup, sessiya, profile, Home va boshqaruv §3–6. Source grant va collection ACL ajratildi.|
|R04–06|Engine, SSL, sync/scan, table/view, stats, multipart, mapping, jobs, replace/append/delete. SSH va chunked §13 da ochiq.|
|R07–10|QuerySpec chegaralari, compile, selection, cancel, cache, chart turlari, Save va Refresh §7.2–4.|
|R11–13|Tree, search, 12 ustun, Markdown, URL, mapping, refresh, tablet va export K chegaralari bilan.|
|R15|Shared holatlar va overlaylar §9. Har bir oila §11 da ID, ketma-ketlik, rasmlar va qabul mezoniga ega.|
|Keyingi runtime audit|Chrome, Edge, Firefox, Safari so‘nggi ikki versiyasi, offline, Vitest va Playwright. 4 vCPU/8 GB, 20 parallel foydalanuvchi, 10 cached karta 2 soniyadan kam — o‘lchanadigan maqsadlar.|
|Fayl chegarasi|Phase 04 natijasi faqat docs/SCREEN-INVENTORY.md. Frontend, backend, dependency va mavjud research fayllariga o‘zgartirish kiritilmadi.|

### Goal 13 — Stitch Questions

| Stitch | Ilovadagi holat |
| --- | --- |
| QST-01–05 | Saqlangan savollar, yangi savol menyusi, qidiruv va filtrlar, bo‘sh ro‘yxat, yuklanish va so‘rov xatosi |
| QST-06–09 | Saqlangan grafik, jadval, KPI va pivot uchun umumiy Visualization Renderer |
| QST-10–12 | Qayta bajarish, kesh, qator limiti, bo‘sh natija va bajarish xatosi |
| QST-13–16 | Metadata, nusxalash, kolleksiyaga ko‘chirish va o‘chirish |
| QST-17–20 | Viewer, mavjud bo‘lmagan savol, ro‘yxat va detail uchun qorong‘i mavzu |

Backend main f45a378 va api-docs 3d72539 bo‘yicha ro‘yxat ruxsatli savollarni qaytaradi va sahifalash parametri yo‘q. Nom, tur, kolleksiya va vizualizatsiya filtrlari shu ro‘yxatga qo‘llanadi. API egasining identifikatorini beradi, ammo ro‘yxatda ko‘rsatish uchun egasining nomini bermaydi. Natijada bajarish vaqti millisekundlarda, kesh holati va qator limiti bor; bajarilgan sana mavjud emas. CSV va XLSX eksporti serverda manbaning qator limitiga amal qiladi. Server eksport qiymatlarini formula sifatida bajarilishdan himoya qiladi. Kirish taqiqlangan, o‘chirilgan va mavjud bo‘lmagan savollar uchun backend bir xil 404 javobini berishi mumkin. O‘chirishda bog‘langan panel kartalari qoladi, savol havolasi olib tashlanadi. Panelga qo‘shish Collections va Dashboard integratsiyasiga qoldirilgan.

### Goal 14 — Stitch Collections

| Stitch | Ilovadagi holat |
| --- | --- |
| COL-01–09 | Umumiy va shaxsiy kolleksiyalar, yon panel, breadcrumb, bevosita tarkib, qidiruv, filtr va xato holatlari |
| COL-10–14 | Yaratish, nomini o‘zgartirish, ko‘chirish va kontekst amallari |
| COL-15–17 | Guruh ruxsatlari, saqlanmagan o‘zgarishlar, o‘chirish va bog‘liqlik cheklovi |
| COL-18–20 | Rolga mos amallar, 403/404 va qorong‘i mavzu |

Backend main f45a378 va api-docs 3d72539. Kolleksiya yaratish va tahrirlashda tavsif maydoni yo‘q. Tarkib endpointi savol turini (Visual yoki SQL), egasining ism-sharifini va kolleksiya yangilangan sanasini bermaydi. Sahifalash va rekursiv qidiruv yo‘q. Ruxsatlar yangi ichki kolleksiyaga bir marta nusxalanadi. Keyingi o‘zgarishlar avtomatik tarqalmaydi. Admin yuqori darajadagi kolleksiyani yaratadi yoki umumiy kolleksiyani yuqori darajaga ko‘chiradi. Shaxsiy ildizni backend yaratadi va himoya qiladi. Faqat bo‘sh kolleksiya o‘chiriladi. Dashboard yaratish va batafsil ko‘rish Goal 15 doirasida qoladi.

### Goal 15 — Stitch Dashboard Builder

| Stitch | Ilovadagi holat |
| --- | --- |
| DBB-01–05 | Yaratish, bo‘sh canvas, editor, saqlash paneli va 12 ustunli grid |
| DBB-06–13 | Siljitish, o‘lcham, karta menyusi, savol tanlash, umumiy renderer va Markdown |
| DBB-14–20 | Faol qiymatlar, filtr ta’rifi, sana/kategoriya/son va karta ustuniga bog‘lash |
| DBB-21–28 | Yangilash oralig‘i, karta natijalari, xatolar, saqlash, draft himoyasi, sozlamalar va rol cheklovi |

Dashboard PATCH metadata, filtrlar va kartalarni bitta tranzaksiyada saqlaydi. Karta ro‘yxati berilganda u to‘liq almashtiriladi. Yangi kartalarda frontend kaliti faqat grid uchun, backend identifikatorni saqlaganda beradi. Saqlanmagan karta uchun Dashboard results endpointi mavjud emas: preview saqlagandan keyin olinadi. Har bir karta alohida so‘rovdan foydalanadi. Category qiymatlari faqat keshlangan manba ustunlaridan keladi; javob null bo‘lishi mumkin. SQL filtrlar oxirgi bajarilgan savolning natija ustunlariga, Visual filtrlar manba jadvali yoki manba savolining ustunlariga qo‘llanadi. Ruxsatli metadata bo‘lmasa bog‘lash ro‘yxati mavjud bo‘lmaydi. Card CSV/XLSX backendda mavjud, to‘liq dashboard eksporti yo‘q. Goal 16 uchun umumiy grid modeli, Markdown, karta ijrosi va yangilash sikli core/dashboard qatlamida, renderer kompozitsiyasi widgets/dashboard-workspace qatlamida.

## Goal 16 · Dashboard Viewer

| Stitch frames        | Route and implementation                                                                                                                                                      |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| DBV-01–03, 25        | `/dashboards` — authorized table, local name/description search, collection filter, name/date sorting, loading, error/retry and empty states.                                 |
| DBV-04–08, 16–18, 26 | `/dashboards/:id` — normalized 12-column grid, safe Markdown, shared visualization renderer, independent result and refresh states, and expanded cards using the same result. |
| DBV-09–15            | Viewer filter bar — saved defaults, date/category/number controls, partial mapping coverage, URL overrides, manual refresh and local auto-refresh.                            |
| DBV-19               | Card actions — expansion, refresh, permitted Question link and server-backed CSV/XLSX download.                                                                               |
| DBV-20–22            | Metadata, move, duplicate and delete dialogs — available when both the role and backend `can_edit` permit management.                                                         |
| DBV-23–24            | Viewer permissions, empty dashboard, and restricted/unavailable dashboard and card states.                                                                                    |
| DBV-27–28            | Landscape two-column reflow and portrait single-column reflow at tablet widths. Neither writes grid changes.                                                                  |

The routes `/dashboards/new` and `/dashboards/:id/edit` use the existing Builder. From the Viewer, editing preserves valid URL overrides for the return route. The Builder saves persisted definitions independently.

The local OpenAPI blob `c4d2313878e5853bd0c3972cb64973902dc8a7c4` matches backend `api-docs@3d72539`. Backend `main@f45a378` lists dashboards by view permission and permits writes for Admin or Analyst with collection edit access. It does not expose owner names, pagination, a whole-dashboard export, or a dedicated duplication operation. A single create request duplicates cards, mappings, and filters atomically. Card IDs are server-assigned and filter IDs are local to each dashboard. The backend can reject inaccessible Question references or invalid mappings. Deleting the dashboard removes its cards and preserves the Questions.

`GET /dashboards/{dashboard_id}/cards/{card_id}/export` receives `format=csv|xlsx` and the JSON override map in `filters`. It uses the same card execution and source row limit as on-screen results, with server-side CSV/XLSX formula protection. The generated client returns the binary body. The browser uses a sanitized Question name and the selected extension for the download.

URL overrides use one `filter.<id>` parameter per changed filter. Saved defaults apply when a parameter is absent, explicit JSON `null` clears a default, and invalid or obsolete values are ignored. URLs can contain chosen category values or ranges and may appear in browser history and shared links. Avoid sharing URLs containing confidential filter values.

## Goal 17 — Administration

The 26 Stitch HTML exports are under the supplied `docs/design/adminstration/` directory. The following maps the export ranges to the application routes and states.

| Stitch exports | Frontend coverage                                                                                                                                                                                    |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADM-01–06      | `/admin` redirects to `/admin/users`; list search, role and status filters, loading/retry and create form.                                                                                           |
| ADM-07–11      | `/admin/users/:id`; identity, metadata, role, password reset and account status actions. Group membership is viewed on demand from verified group detail responses and managed from the group route. |
| ADM-12–19      | `/admin/groups` and `/admin/groups/:id`; search, create, rename, membership addition/removal and deletion.                                                                                           |
| ADM-20–23      | `/admin/permissions`; select a resource and open its existing permission editor. Resource-native routes remain available.                                                                            |
| ADM-24–26      | `/profile` for authenticated users; admin guard and existing theme/localization systems.                                                                                                             |

Contract evidence: backend main at `f45a3786452642794b5b3291507bdf98c9fc2015`; API docs at `3d725393dd7a74a4acf2026f4a22f119e01fab18`. User PATCH does not accept email. DELETE deactivates, retains membership and content, and rejects self-deactivation. The final active admin cannot be deactivated or demoted. Role changes, password reset and deactivation increment the target token version. Reactivation PATCHes `is_active: true` and allows a fresh sign-in. Group membership mutations are individual requests and may partially succeed. The permission editors use the existing collection and data source grant contracts. Organization edits, self-service password changes and a user-wide effective access endpoint are unavailable. Audit API exists but the dedicated audit screen is outside MVP scope.
