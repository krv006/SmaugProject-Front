# Smaug · Phase 03 · UI/UX tadqiqoti

13.12.2026 · [25 manba va 54 original rasm](REFERENCE-INDEX.md) · [MVP](../MVP-SCOPE.md) · [Backend tahlili](../BACKEND-ANALYSIS.md) · [Arxitektura](../../ARCHITECTURE.md)

## 1. Qisqa xulosa

Smaug’da asosiy ish birligi **Question** bo‘lsin. Analyst sotuv jadvalidan boshlab, “Har oy hududlar bo‘yicha qancha sotdik?” savoliga javob olishi, hisobni tekshirishi va grafik bilan saqlashi kerak. Eng muhim qaror — query, oxirgi natija va chart orasidagi bog‘lanishni ko‘rsatish. Masalan, sana o‘zgarganida eski summani yangidek ko‘rsatish moliyaviy xulosani buzadi.

## 2. Mahsulot va maqsad

On-premise, 1280 px va kengroq desktop. Tablet uchun dashboard o‘qish. Taxminan 10 daqiqada o‘z ma’lumotidan dashboardgacha borish maqsadini keyin bosqichlar bo‘yicha o‘lchash kerak. Hozir statik tahlilda isbotlangan zanjir saqlangan Question bilan tugaydi. Mijozning ketma-ket to‘rt hafta o‘z dashboardini ochishi alohida mahsulot mezoni.

## 3. Rollar

| Rol | Eng muhim ehtiyoj | Chegara |
|---|---|---|
| Admin | Ulanish ishlashi va kim nimani ko‘rishini tekshirish | Test, sync va ruxsat alohida natija beradi |
| Analyst | Manbadan tekshiriladigan natijaga tez o‘tish | Builder va SQL grantlari farq qiladi. Fayl mutatsiyasi egasiga bog‘liq |
| Viewer | Ulashilgan javobni tushunish | Ad hoc query, manba va SQL ochilmaydi. Dashboard huquqlari kutilmoqda |

## 4. Umumiy oqim

Admin bazani sinaydi → saqlaydi → schema sync. Yoki Analyst fayl yuklaydi → preview tekshiradi → import job tugaydi. Ikkala yo‘l jadval tanlashda tutashadi. Builder yoki SQL → Run → Table orqali tekshirish → chart → Save Question. Keyingi maqsadlar — dashboardga joylash, filter bilan o‘qish va export. Ularning API chegaralari §10 da.

**Dalil kaliti.** M/A/S/T kodlari indeksdagi rasmiy sahifalar, V kodlari original rasmlar. Har oilaning birinchi jumlasi kuzatuv. **Tavsiya** va handoff INFERRED. **API** backend tahlili §8, §11–13 dagi statik holat. **FE** frontend mas’uliyati. **Kutiladi** ochiq kontrakt. Har bir oilada §9 dagi umumiy holatlar ham amal qiladi.

## 5. Metabase

A9 va T2 da topish yoki yaratishdan boshlangan ish Question atrofida davom etadi. M3 da manba, filter, summarize va sort ketma-ket joylashgan. Qadam yonidagi preview dastlabki 10 qatorni ko‘rsatadi. V04–05 da foydalanuvchi formula yozmay shart va guruhni qayta o‘qiy oladi. M4 da SQL bilan ham natijaga kelish mumkin. M5 da chart turidan keyin maxsus sozlama ochiladi. T2 da collectionga saqlangan savol bir necha dashboardga qo‘shilishi mumkin. M7 da filter kartadagi maydon bilan bog‘lanadi.

**Zaif nuqtalar.** Kichik preview belgisi va chart sozlamasining tishli belgisi yangi foydalanuvchi uchun yashirin qolishi mumkin. M7 da joriy tabga ulanmagan filter ko‘rinmaydi. Smaug edit rejimida bog‘lanmagan filter va sababini ochiq qoldirsin. Metabase’dagi qo‘shimcha query bosqichlari, dashboard ichidagi alohida saqlash modeli va murakkab filter qamrovlarini ko‘chirish shart emas.

## 6. Qo‘shimcha manbalar

| Mahsulot | Kuzatuv va qo‘llash chegarasi |
|---|---|
| Superset S0, S2, T1 | SQL Lab explorer, editor va natija zonalarini ajratadi. Explore’da sozlama va grafik birga ko‘rinadi. V41 dagi panel zichligini 1280 px da qisqartirish kerak |
| Redash S3 | Chap schema browser jadvalni ustunlargacha ochadi, autocomplete alohida boshqariladi. V36 dagi uzun ro‘yxat uchun qidiruv zarur |
| Power BI S5–6 | Fields, Visualizations va Filters alohida vazifada. V42–43 qoida va natijani solishtirishga yordam beradi |
| Domo | Support kompaniya domenini talab qildi. Import bo‘yicha tasdiqlangan xulosa yo‘q |
| Power Query S11–12 | Excel Navigator tanlovni preview bilan, CSV esa delimiter va encodingni namuna bilan bog‘laydi. Faqat import qismi olindi |
| Linear T0 | Qidiruv va kontekst bo‘yicha toraytirish. V46 kichik taklif ro‘yxati uchun mos. Maxsus sintaksis talab qilinmasin |

## 7. Interfeys oilalari

### R01 · Shell va navigatsiya

A9, T0, V19, V21, V46 da sidebar, qidiruv va natijani toraytirish turli vazifalarni bajaradi.

**Tavsiya.** Barcha rollar Home’dan boshlaydi. Chapda Home va Questions, grant bo‘lsa Data va Files. Dashboard va Collections kelgach kontent yoniga kiradi. Yuqorida breadcrumb, nom bo‘yicha qidiruv va ruxsatli New amallari. User menyusida profil, chiqish va Admin kirishi. Sidebar yopilganda faol joy nomi headerda qolsin, iconlarda keyboard label bo‘lsin.

**API/FE.** Session tekshirilguncha neytral shell. Viewer uchun yaratish menyusi yo‘q. Qidiruv hozir Questions bilan cheklangan. Bo‘sh natijada queryni tozalash, xatoda ayni matn bilan qayta olish. Admin menyusini ish maydonida takrorlamaslik.

### R02 · Setup va login

A1, V17–18 da birinchi account va ulanish alohida qadamlar.

**Tavsiya.** Setup status tekshirilgach birinchi Admin tashkilot, ism, email va parolni kiritadi. Keyingi kirishda faqat email va parol, ko‘rsatish tugmasi va Admin orqali reset izohi. Muvaffaqiyatda Home yoki oldingi ruxsatli sahifa ochiladi. Ochiq registration va majburiy DB ulash yo‘q.

**API.** Tekshiruv xatosida qayta tekshirish. 403 setup yakunlangan bo‘lsa login, 422 maydon yonida, 401 umumiy xabar, 429 kutish. Sessiya tugaganda bir marta umumiy refresh, keyin login. Parolni tiklab ko‘rsatmaslik.

### R03 · Home

A9 va T0 tez qaytish vositalarini, V21 mavjud kontent ro‘yxatini ko‘rsatadi. Home kompozitsiyasi taxminiy.

**Tavsiya.** Birinchi Admin uchun “Baza ulash”, Analyst uchun “Fayl yuklash” yoki ruxsatli jadvaldan boshlash. Viewerga ulashilgan savollar, bo‘sh bo‘lsa kimdan kirish so‘rash tushuntiriladi. Qaytgan foydalanuvchi nom va joy orqali savolni ochadi. Soxta KPI va majburiy turdan qochish.

**API/FE.** Question list yuklanishi, ro‘yxat xatosi va bo‘sh workspace farqlansin. Recently viewed server tarixi tasdiqlanmagan. Lokal variant tanlansa user bo‘yicha ajratish va ochishda huquq tekshirish. Dashboard qismi kutiladi.

### R04 · Data sources

A2, V37 va V18 da engine tanlash va ulanish parametrlari ajratilgan. A2 metadata sync va qiymat scanini ham ajratadi.

**Tavsiya.** Admin Sources ro‘yxatida nom, engine, holat va oxirgi syncni ko‘radi. Yangi manba → PostgreSQL, MySQL/MariaDB yoki MSSQL → host, port, baza, login, parol. SSL holati ko‘rinsin, pool, timeout va limit Advanced ichida. Test natijasida ulanish va read-only ogohlantirishi alohida. Parametr o‘zgarsa test eskiradi. Save → sync → Explore. Edit, manual sync va oqibatlari yozilgan Delete ikkilamchi.

**API.** Bo‘sh ro‘yxatdan ulash. Test xatosida parametrlar qolsin, saqlangan parol o‘rniga mavjudlik belgisi. Sync 409 da takror boshlamaslik. Xatoda eski schema sanasini saqlash. Analyst faqat grant doirasida o‘qiydi. SSH kutiladi.

### R05 · Explorer

A9, S3, V20, V36, V38–39 manbani toraytirish va ustun xususiyatlarini tekshirishga misol.

**Tavsiya.** Admin yoki grantli Analyst Data → source → schema → table/view. Chap daraxtda qidiruv va mos jadvalning ota yo‘li. O‘ngda avval 100 tagacha qator, keyin Columns ichida physical/semantic type, statistika va cached values. “Shu jadvaldan savol” tanlovni R07 ga uzatadi. SQL grantida editor ham ochiladi.

**API/FE.** Sticky header, gorizontal scroll va virtual qatorlar. Preview umumiy sonni bildirmaydi. Bo‘sh schema, 0 qator, hisoblanmagan statistika va timeout uchun alohida matn. Syncdan so‘ng tanlovni qayta tekshirish. Viewerga daraxt yo‘q.

### R06 · Fayl importi

S11–12, V26–28 va V32–35 tanlov natijasini importdan oldin ko‘rsatadi. A7 CSV uchun qo‘shimcha dalil.

**Tavsiya va kontrakt.**

1. Admin/Analyst Files’dan CSV, TSV, XLSX yoki XLS tanlaydi yoki tashlaydi. Hajm va transfer progress ko‘rinsin. 200 MB konfiguratsion maqsad. 413 da kichikroq fayl, uzilishda qayta yuklash. API bitta multipart.
2. Inspect → Excel sheet yoki CSV encoding va delimiter → header_row (0 sarlavhasiz), skip_rows. Parametr almashsa eski namunani eskirgan deb belgilang. 100 qatorgacha preview, bo‘sh sheetda tanlovga qaytish.
3. Har sheetga table_name. Ustunda asl nom, yangi nom, namuna, number/text/date/datetime/boolean, skip. Sana uchun DD.MM.YYYY, YYYY-MM-DD yoki MM/DD/YYYY. Barcha ustun chiqarilsa sababini ko‘rsatish. CSV bitta, Excel 1–50 sheet. 422 da xato parametr yoniga qaytish.
4. Import 202 → har bir job alohida queued/running/success/failed. Yuklash foizi bilan aralashtirmaslik. Terminaldan keyin FileOut yangilanadi. Qisman natijada tayyor jadvalni ochish va parse qilinmagan qiymatlar, tushirilgan bo‘sh ustunlar, ortiqcha kataklar soni mavjud bo‘lsa ko‘rsatish.
5. Faqat egasi yoki Admin Replace/Append tanlaydi. Almashtirish va qo‘shish oqibatlarini oldindan aytish. Bir xil format va avvalgi config. Mismatchda missing/extra ro‘yxatlari, faylni tuzatib qaytish. 409 da mavjud ishni kutish. Delete oldidan saqlangan savollarga ta’sirni tushuntirish. Chunk resume va job cancel va’da qilinmaydi.

### R07 · Visual Query Builder

M3, T4, V01–06 va V47 da manba, shart, hisob va SQL alohida o‘qiladi. Metabase previewni har qadamga bog‘laydi. Smaug’da bu qo‘shimcha Run xarajatini tug‘diradi.

**Tavsiya.** Admin yoki QB grantli Analyst New, Explorer yoki tahrirlanadigan Question’dan kiradi. Dastlab faqat manba va keyingi amal ochiq. Har tasdiqlangan tanlov tahrirlanadigan matn bo‘ladi. Masalan, Sotuvlar → Sana shu yil → Hudud Toshkent YOKI Samarqand → Summa yig‘indisi → oy va hudud → oy o‘sish tartibida → Run. Natijada oy, hudud va summa tekshirilgach R09.

| UI qarori | QuerySpec chegarasi | Oldini olinadigan xato |
|---|---|---|
| Manba tanlash | source ichida table_id yoki question_id. Import ham table_id. Bir xil data source, SQL Question uchun natija ustunlari kerak | Yangi manbaga o‘tishda mos kelmaydigan tanlovlarni sanash. Cycle/depth xatosida manbaga qaytish |
| Qatorlar yoki xulosa | columns ≤200. Aggregation/group bilan birga ketmaydi | Rejim almashganda oldingi tanlovni ogohlantirmay yo‘qotmaslik |
| Filter | filters ichida ≤20 AND, har any_of ichida ≤20 shart, faqat bir OR daraja | Guruh chegarasini qavs va VA/YOKI yozuvi bilan ko‘rsatish |
| Operator | Son/id eq, ne, gt, gte, lt, lte, between, in. Matn/category eq, ne, in, contains, starts_with. Boolean eq/ne. Sana taqqoslash va last_days, last_months, this_month, this_year. Hammasida is_null/not_null | between ikki input, in ro‘yxat, null uchun input yo‘q. Ustun almashsa operatorni tekshirish |
| Hisob | aggregations ≤10. count, count_distinct, sum, avg, min, max, median. Faqat count ustunsiz | Mos bo‘lmagan maydonni sababi bilan o‘chirish |
| Guruh | group_by ≤2. Sana step day/week/month/quarter/year | Matnga vaqt birligi chiqmasin |
| Tartib va hajm | order_by ≤5, output nomi, asc/desc. limit 1–10 000 | O‘chgan output bo‘yicha sortni qayta tanlatish |

**API/FE.** Compile faqat SQL beradi. SQL previewni natija sifatida ko‘rsatmaslik. Grant bo‘lsa R08 ga nusxa o‘tkazish, builder draftini saqlash. Run vaqtida takror bosishni cheklash. 422 da tegishli qadamga fokus, 0 qatorda oxirgi shartni tahrirlash, timeoutda davrni qisqartirish. Oldingi natija qolsa uning eskirganini ko‘rsatish. Join, custom field va cheksiz nesting yo‘q.

### R08 · SQL Editor

M4, T1, S3 va V07–08, V36, V50. Metabase tanlangan matnni Ctrl+Enter bilan bajaradi. Redash chapdagi browserdan ustun kiritishni qo‘llaydi. SQL Lab zonalari editor va natijani mustaqil saqlashga mos.

**Tavsiya.** SQL grantli Analyst/Admin New SQL, R07 yoki Question’dan kiradi. Chapda yig‘iluvchi schema qidiruvi, markazda Monaco, pastda balandligi o‘zgaradigan Table va Chart. Toolbar’da source, read-only, Run va selection bo‘lsa “Tanlangan qismini bajarish”. Ustun kiritish va autocomplete bir schema bilan ishlasin. History yon panelida o‘zining oxirgi 100 tagacha so‘rovi, holati va vaqti. Tanlov matnni ochadi, avtomatik bajarmaydi.

| Voqea | Feedback va qaytish |
|---|---|
| Bo‘sh editor → Run | Bo‘sh matnda Run yopiq. Har urinishga yangi execution_id. Tanlangan SQL nusxasini natijaga bog‘lash |
| Running → Cancel | O‘tgan vaqt ko‘rinsin. 202 dan keyin “Bekor qilinmoqda”. Erta 404 yoki yakunlangan 409 da dastlabki javobni kutish |
| Yakun | duration_ms, row_count, cached, truncated. 0 qator muvaffaqiyat. Limitdagi sonni jami deb yozmaslik |
| Xato | QUERY_FAILED reason cancelled alohida. QUERY_TIMEOUT uchun filtr yoki limitni qayta ko‘rish. Xato joyi kelgandagina aniq qatorni belgilash. SQL qolsin |
| Chart → Save | Buffer o‘zgargan bo‘lsa eski chart va yangi SQLni aralashtirmaslik. Selection bajarilganda qaysi matn saqlanishini tasdiqlash |

**API/FE.** Run sinxron HTTP, Cancel alohida. HTTP uzilishi server to‘xtaganini bildirmaydi. Yashirin retry yo‘q. Viewerga editor, SQL va history berilmaydi.

### R09 · Visualization Builder

M5, S2, S5–6, V09–10, V29–30, V41–43. Metabase tur va maxsus sozlamani, Power BI maydonlar va formatni ajratadi. Superset bir vaqtning o‘zida ko‘proq parametr ko‘rsatadi.

**Tavsiya.** R07/R08 natijasidan Analyst/Admin Table bilan qiymatni tekshiradi. suggested_viz taklif sifatida ko‘rinadi. Manual tanlov ustuvor. Bir panelda avval Data, keyin Format. Har o‘zgarishda mavjud natijadan preview. Maydon nomlari bilan birga tipni ko‘rsatish. Drag bilan birga select ham bo‘lsin.

| Tanlov | Minimal mapping | Tekshiruv |
|---|---|---|
| Table | Ustun tartibi va visibility | Kamida bitta ko‘rinsin. Format qoidasi qiymatni berkitmasin |
| KPI | Bitta aniq qiymat | Bir necha qatorda birinchisini jim tanlamaslik |
| Bar, horizontal, stacked | Kategoriya va son. Stack uchun series | Uzun nomda horizontal. Series va legend mosligi |
| Line, area | Tartibli X, bir yoki ko‘p sonli Y | Sana tartibi va null oralig‘ini ko‘rsatish |
| Pie, donut | Kategoriya va ulush | Manfiy yoki jami nol bo‘lsa Table variantini berish |
| Pivot | Row, column, value | Takroriy katakni yashirin jamlamaslik, R07 da hisobni aniqlash |

**FE/API.** Axis label, legend, palette, per-series color, son, valyuta, foiz va conditional formatda namunaviy qiymat ko‘rinsin. 0 qator va null KPI farqli. Yo‘qolgan ustunga qayta mapping, noma’lum konfiguratsiyada Table fallback. Viewerga faqat o‘qish. viz_type table/kpi/bar/stacked_bar/line/area/pie/pivot. Horizontal va donut variantlari uchun alohida enum yo‘q. viz_settings JSON uzunligi ≤20 000, ichki kelishuv kutiladi.

### R10 · Saved Questions

T2, M4, V14, V40, V49, V51. Metabase info paneli natijadan chiqmay metadata ko‘rishga imkon beradi. Superset saqlashda dashboard tanlovini taklif qiladi.

**Tavsiya.** Analyst/Admin Run → Save → mazmunli nom, mavjud ruxsatli joy → detail. Sarlavha, natija, yangilash ko‘rinadi. Info ichida manba va mavjud metadata. Edit → qayta Run → Save. O‘chirishda nom va ta’sir. 422 da draft qolsin. Manba yo‘qolsa savol nomini saqlab, ruxsat bo‘lsa manbani almashtirishga yo‘naltirish. 0 qatorni o‘chgan manba bilan tenglashtirmaslik.

**API.** Question CRUD, results va nom qidiruvi bor. can_edit va source grantini tekshirish. Viewerga SQL oshkor qilinmaydi. Collection ID mavjud bo‘lsa ishlatiladi. Picker, Add to dashboard va Save as mustaqil imkoniyat sifatida tasdiqlanmagan.

### R11 · Dashboard Builder

M6–7, V12–13 va V23–25. Metabase matnni karta ichida yozib, fokus ketganda render qiladi. Filter maydoni tegishli kartada tanlanadi.

**Tavsiya, barcha persistence kutiladi.**

1. Edit huquqi bo‘lgan muallif New Dashboard yoki saqlangan Question’dan kiradi. Nom va joy → bo‘sh 12 ustunli grid. Toolbar’da Add Question, Text, Filter, Save, Discard.
2. Ruxsatli savolni topish → preview → joylash. Natija topilmasa qidiruvni tozalash. Markdown yozish → preview. Kartani ko‘chirish, resize va klaviatura orqali o‘lchamni o‘zgartirish. Menyuda “Kartani olib tashlash” asl savolni o‘chirmaydi.
3. Global sana, kategoriya yoki son oralig‘ini tanlash → nomlash → har karta uchun mos field yoki ataylab bog‘lamaslik. Masalan, Oy → Sotuv.sana va Qaytim.sana. Ombor KPI bog‘lanmasa bu aniq ko‘rinsin. “2/3 bog‘langan” xulosasi. Tip mos kelmasa sabab va qayta tanlash.
4. Filter bilan sinash → ayrim karta xatosini joyida tuzatish → refresh intervalini tanlash → Save → View. Saqlashda draft saqlansin. Discard yoki chiqishda o‘zgarish bo‘lsagina tasdiq. Konflikt strategiyasi ochiq.

**Chegara.** Layout, card ID, mapping, refresh, permission va atomic save sxemasi yo‘q. SQL parametrlarini taxmin qilmaslik. Viewerga edit toolbar chiqmaydi.

### R12 · Dashboard Viewer

V11, V15–16, V22, V31, V53 va M7. Filter qiymati, Apply va ruxsat berilmagan karta uchun alohida dalillar mavjud.

**Tavsiya.** Viewer ulashilgan dashboardni ochadi. Sarlavha, oxirgi muvaffaqiyatli yangilanish, faol filterlar va Refresh yuqorida. Sana, category, min–max → Apply → URL holati → faqat bog‘langan kartalar yangilanadi. Reset boshlang‘ich tanlovga qaytaradi. Auto-refresh o‘chiq yoki 1/5/15/60 daqiqa. Kutayotgan ish ustiga yangi ish boshlamaslik.

**Kutiladi.** KPI, chart, table mustaqil parallel yuklanadi. 0 qator uchun filterlarni ko‘rish, xatoda faqat shu kartani qayta olish, 403 da qiymatni yashirish. Tablet’da o‘qish tartibi saqlansin, faqat jadval ichki scroll olsin. CSV/XLSX ruxsat va filter qamrovi aniqlangach. Edit handle, drill-down va public link yo‘q.

### R13 · Collections va search

A3, A9, V19, V21, V48. Sidebar daraxti, joriy papka va qidiruv natijalari bir-birini to‘ldiradi.

**Tavsiya.** Barcha rollar ruxsatli shaxsiy yoki umumiy collection → breadcrumb → nom, tur va joy bo‘yicha Question yoki Dashboard ochadi. Faqat joriy shoxni yoyish. Move uchun manzil va yangi yo‘l preview. Bo‘sh papkada edit bo‘lsa yaratish, no-matchda filterlarni tozalash. Restricted holatda yashirilgan nomlar chiqmasin.

**API.** Faqat Question nom qidiruvi va mavjud collection_id bilan ishlash tasdiqlangan. Tree, move picker, global search, ACL va parent inheritance kutiladi. Hamma kontent bo‘yicha qidiruv deb belgilamaslik.

### R14 · Administration

A4–5, T5, V44–45, V52, V54. People, Groups va collection huquqlari alohida ko‘rinadi. Guruh nomi bilan access darajasi bir qatorda.

**Tavsiya.** Admin → People → yaratish yoki tahrirlash → rol, guruh, faollik → saqlash. Reset va deactivate alohida tasdiq. Groups → a’zolar → source bo‘yicha none/query_builder/sql. Masalan, A guruhi QB, B guruhi SQL bersa yakuniy daraja SQL. A ni pasaytirish B grantini bekor qilmasligini ko‘rsatish. Effective access faqat to‘liq ma’lumot bilan hisoblansin.

**API.** Bo‘sh guruhga a’zo qo‘shish. Duplicate email va last Admin xatosida forma qolsin. Saqlash vaqtida takroriy submit yopiq. Boshqa rollarga 403. Collection view/edit boshqaruvi kutiladi. Parentdan meros yoki deny override taxmin qilinmasin.

### R15 · Umumiy holatlar

T9 fokusni modal ichida boshqarishni tavsiflaydi. V53 da bitta cheklangan karta yonida boshqa natija ochiq. V02 va V43 jadval feedbackiga yordamchi misol.

**Tavsiya.** Barcha rollarda operatsiya boshlangan joyda feedback, shu joyda tiklanish. Toast faqat qisqa tasdiq uchun. Fon ishining yakuni sahifada ham qoladi. Keng jadvalda sticky header, aniq ustun nomi, sonlar o‘ngda. Server pagination faqat kontraktda bor joyda. Virtual scroll to‘liq dataset yuklanganini anglatmaydi.

**API/FE.** Jobni egasi yoki Admin tekshiradi. Huquq yo‘qolsa eski natijani olib tashlash. Destructive dialogda eng xavfsiz amalga fokus. §9 barcha oilalar uchun qo‘llanadi.

## 8. Smaug uchun yo‘nalish

Explorer, Builder, SQL va Question’da manba nomi, Run holati, oxirgi bajarilgan vaqt va Table/Chart almashinuvi bir xil joyda tursin. 1280 px da bir vaqtning o‘zida bitta yordamchi panelni ochish tavsiya etiladi. Query o‘zgarsa qayta Run so‘raladi. Rang yoki label o‘zgarsa mavjud natija qayta chiziladi. Shu farq foydalanuvchiga ham, server yukiga ham muhim.

## 9. Standartlashtiriladigan interactionlar

| Holat | Ko‘rsatish va tiklash |
|---|---|
| Birinchi yuklash / refetch | Barqaror skeleton / avvalgi ruxsatli natija va yangilanish belgisi. Fokusni olib qo‘ymaslik |
| Empty / no-match / zero rows | Yaratish yoki ruxsat so‘rash / qidiruvni tozalash / shartni tahrirlash. Null, 0 va bo‘sh matn alohida |
| Input / server error | Label va inline sabab, birinchi xatoga fokus. Maxfiy tafsilotlarsiz request ID. Faqat xavfsiz read uchun Retry |
| 401 / 403 / yashirin 404 | Sessiyani tiklash / ruxsat izohi / “Topilmadi yoki kirish cheklangan”. Maxfiy obyekt mavjudligini oshkor qilmaslik |
| Uzoq ish | Transfer, job progress va query elapsed alohida. Job terminalda polling to‘xtaydi. Transport xatosida statusni qayta olish, importni takrorlamaslik |
| Modal / chiqish | Tab fokusni ichkarida saqlaydi, Escape xavfsiz yopadi, fokus chaqiruvchiga qaytadi. Dirty draftda qolish yoki tashlash. Delete uchun obyekt nomi va oqibat |
| Klaviatura / accessibility | Ko‘rinadigan fokus, drag uchun tugma muqobili, statusni screen readerga bildirish, rangga qo‘shimcha matn. Chart uchun Table. Qidiruvda Escape tanlovni bekor qiladi |
| Lokalizatsiya | UZ Latin, RU, EN uzun label va birliklar. 1 250 000,50 · DD.MM.YYYY · Asia/Tashkent. Offline assetlar, tashqi CDN runtimega kirmaydi |

## 10. Backend chegaralari

[Backend §18](../BACKEND-ANALYSIS.md) dagi main e43a83b va api-docs f260732 snapshotlari asos. Hujjatdagi roadmap runtime kafolati bermaydi.

- **P0 B01–02.** Dashboard, filter payload va collection boshqaruvi ochiq. Question results orqali dashboard parametrlarini uzatish tasdiqlanmagan.
- **B03–06.** Multipart, cancellation race, viz settings, server export va global search. 202 import ham, cancel ham yakuniy muvaffaqiyat emas.
- **B07–11.** Cookie deployment, setup concurrency, org fayllari va chained Question huquqlari, SSH, limit va job egasi aniqlashtiriladi.
- **Hajm.** Builder 10 000 gacha. SQL default 10 000, yuqori chegara 100 000. Timeout odatda 60 s, maksimal 300 s. Virtualization JSON hajmini kamaytirmaydi. 10 cached karta 2 soniyadan kam bo‘lishi maqsad, o‘lchov olinmagan.

## 11. Dalil bo‘shliqlari va qarorlar

- Ochiq ishlaydigan BI sessiyasi sinovdan o‘tmadi. Metabase demo video turini, Superset mahsulot taqdimotini ko‘rsatdi. SQL Lab tuzilishi T1 orqali tekshirildi. Superset va Redash’da history, cancel va error oqimi oxirigacha kuzatilmadi.
- Domo domen so‘radi. Power Query rasmlari import job, append, replace yoki mismatchni isbotlamaydi. Bular backend tahliliga tayangan tavsiyalar.
- Home uchun V21, login uchun V17 yaqin analog. Collapsed sidebar, expired session, tablet, drag keyboard, skeleton va xatodan tiklanish bevosita mahsulot sinovidan o‘tmadi. R03 uchun alohida rasm papkasi yaratilmagan.
- Mahsulot qarorlari ochiq — selectiondan Save semantikasi, yaqinda ko‘rilganlar saqlanishi, pivot dublikatlari, URL va default filter ustuvorligi, mapping qilinmagan kartalar, refresh va tahrir konflikti. Keyingi tadqiqotda Analystning birinchi savolgacha vaqti va Viewerning filter qamrovini to‘g‘ri tushunishi tekshirilsin.

## 12. Stitch uchun handoff

Asosiy va yordamchi havolalar lokal originalga olib boradi. Har qator §7 dagi shu raqamli talab, cheklov va chetlab o‘tiladigan patternlar bilan birga ishlatiladi. R02 va R03 analoglari §11 bilan chegaralangan. R11–13 mahsulot maqsadi doirasida. Brending va tokenlar ochiq.

| Oila | Asosiy | Yordamchi | Oqim | Muhim holat va chegara |
|---|---|---|---|---|
| R01 | [V21 Metabase](references/13-collections/metabase-contents.png) | [V19 Metabase](references/01-app-shell/metabase-search.png) · [V46 Linear](references/01-app-shell/linear-quick-search.avif) | Rolga mos shell → qidirish → ochish | Collapse, no-match. Global search kutiladi |
| R02 | [V17 Metabase](references/02-authentication/metabase-account.png) | [V18 Metabase](references/04-data-sources/metabase-connection.png) | Status → setup yoki login → sessiya | 422, expired. Registration yo‘q |
| R03 | [V21 Metabase](references/13-collections/metabase-contents.png) | [V46 Linear](references/01-app-shell/linear-quick-search.avif) · [V49 Metabase](references/10-questions/metabase-question.png) | Birinchi amal → saqlangan savol | Bo‘sh Viewer. Recents faqat taklif |
| R04 | [V18 Metabase](references/04-data-sources/metabase-connection.png) | [V37 Superset](references/04-data-sources/superset-engine.png) | Engine → test → save → sync | Read-only warning, sync failed. SSH yo‘q |
| R05 | [V20 Metabase](references/05-data-explorer/metabase-browse.png) | [V36 Redash](references/08-sql-editor/redash-schema-browser.png) · [V39 Superset](references/05-data-explorer/superset-metadata.png) | Tree → preview → builder | Null stats. 100 qator jami emas |
| R06 | [V26 Power Query](references/06-file-import/power-query-sheet-picker.png) | [V32 Power Query](references/06-file-import/power-query-csv-preview.png) · [V34 Power Query](references/06-file-import/power-query-encoding.png) · [V35 Power Query](references/06-file-import/power-query-csv-settings.png) | Sheet → tekshirish → job → natija | Partial, mismatch. Resume yo‘q |
| R07 | [V01 Metabase](references/07-query-builder/metabase-notebook.png) | [V03 Metabase](references/07-query-builder/metabase-source-picker.png) · [V04 Metabase](references/07-query-builder/metabase-filter.png) · [V05 Metabase](references/07-query-builder/metabase-summarize.png) · [V06 Metabase](references/07-query-builder/metabase-sort.png) · [V02 Metabase](references/07-query-builder/metabase-preview.png) · [V47 Metabase](references/07-query-builder/metabase-generated-sql.png) | Manba → shart → hisob → Run | Invalid, stale. Faqat bir OR daraja |
| R08 | [V07 Metabase](references/08-sql-editor/metabase-sql-results.png) | [V36 Redash](references/08-sql-editor/redash-schema-browser.png) · [V50 Metabase](references/08-sql-editor/metabase-native-editor.png) · [V08 Metabase](references/08-sql-editor/metabase-sql-chart.png) | Schema → selection → run → chart | Cancel pending, timeout. Auto retry yo‘q |
| R09 | [V30 Power BI](references/09-visualization/power-bi-field-mapping.png) | [V09 Metabase](references/09-visualization/metabase-chart-picker.png) · [V10 Metabase](references/09-visualization/metabase-chart-options.png) · [V41 Superset](references/09-visualization/superset-explore.jpg) · [V42 Power BI](references/09-visualization/power-bi-rule.png) · [V43 Power BI](references/09-visualization/power-bi-rule-result.png) | Mapping → format → preview | Missing field. JSON kelishuvi ochiq |
| R10 | [V49 Metabase](references/10-questions/metabase-question.png) | [V51 Metabase](references/10-questions/metabase-info.png) · [V14 Metabase](references/10-questions/metabase-explore-result.png) · [V40 Superset](references/10-questions/superset-save-chart.png) | Nom → save → detail → edit | Missing source. Save as tasdiqlanmagan |
| R11 | [V13 Metabase](references/11-dashboard-builder/metabase-card-binding.png) | [V24 Metabase](references/11-dashboard-builder/metabase-add-text.png) · [V23 Metabase](references/11-dashboard-builder/metabase-markdown.png) · [V25 Metabase](references/11-dashboard-builder/metabase-rendered-text.png) · [V12 Metabase](references/11-dashboard-builder/metabase-filter-location.png) | Grid → card → mapping → save | Dirty, unmapped. Persist kutiladi |
| R12 | [V22 Metabase](references/12-dashboard-viewer/metabase-overview.png) | [V11 Metabase](references/12-dashboard-viewer/metabase-filters.png) · [V15 Metabase](references/12-dashboard-viewer/metabase-apply.png) · [V16 Metabase](references/12-dashboard-viewer/metabase-date-chip.png) · [V53 Metabase](references/15-shared-patterns/metabase-denied-card.png) | Filter → apply → reset → refresh | Partial, denied. Export kutiladi |
| R13 | [V21 Metabase](references/13-collections/metabase-contents.png) | [V48 Metabase](references/13-collections/metabase-new-collection.png) · [V19 Metabase](references/01-app-shell/metabase-search.png) | Papka → search → ochish | Restricted. Tree API yo‘q |
| R14 | [V54 Metabase](references/14-administration/metabase-collection-tree.png) | [V44 Metabase](references/14-administration/metabase-people.png) · [V45 Metabase](references/14-administration/metabase-groups.png) · [V52 Metabase](references/14-administration/metabase-collection-access.png) | User → group → access | Last Admin. Collection ACL kutiladi |
| R15 | [V53 Metabase](references/15-shared-patterns/metabase-denied-card.png) | [V02 Metabase](references/07-query-builder/metabase-preview.png) · [V43 Power BI](references/09-visualization/power-bi-rule-result.png) | Kutish → natija yoki tiklash | No access. Job retry yo‘q |

Keyingi tasdiqdan so‘ng screen inventory va design requirements uchun shu dalillardan foydalanish mumkin.
