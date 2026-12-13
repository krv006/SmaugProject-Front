# Smaug · Backend o‘zgarishlari

[Oldingi tahlil](BACKEND-ANALYSIS.md) main e43a83b va api-docs f260732 dagi 52 operatsiyani qamragan. [Lokal OpenAPI](../openapi/smaug.json) manbasi `api-docs@81b4c173a516eedc082df2635da3ca58d5111690:docs/openapi.json`. `main@f45a3786452642794b5b3291507bdf98c9fc2015` routerlari bilan 69 metod va yo‘l mos. Quyidagi 17 qo‘shimcha operatsiya statik tasdiqlangan. Prefiks `/api/v1`.

|Yopilgan masala|Yangi yo‘llar|Frontend uchun oqibat|
|---|---|---|
|B02 · 7|GET/POST `/collections`, GET/PATCH/DELETE `/collections/{collection_id}`, GET/PUT shu obyektning `/permissions` yo‘li|Tekis ro‘yxatdan parent_id bilan daraxt quriladi. Personal ildiz va avlodlari egasi hamda Admin uchun. Shared’da eng yuqori guruh darajasi olinadi. Yaratishda ota grantlari nusxalanadi, keyin mustaqil. Admin PUT butun ro‘yxatni almashtiradi. Viewer edit qilmaydi.|
|B01 · 5|GET/POST `/dashboards`, GET/PATCH/DELETE `/dashboards/{dashboard_id}`|Collection kirishi va can_edit tekshiriladi. PATCH ichidagi cards to‘liq almashtiriladi. Layout va refresh_interval saqlanadi.|
|B01 · 2|Dashboard ostida POST `/cards/{card_id}/results`, GET `/filters/{filter_id}/values`|Date, category va numeric filtrlar filter_mappings orqali kartaga ulanadi. O‘tkazib yuborilgan filtr default oladi, null o‘chiradi. Values null bo‘lsa matn kiritiladi. Question results alohida qoladi.|
|B06 · 2|GET `/questions/{question_id}/export`, GET `/dashboards/{dashboard_id}/cards/{card_id}/export`|CSV/XLSX Blob. Kartada filters JSON query parametri. Eksportni avtomatik qayta bajarmaslik kerak.|
|B06 · 1|GET `/search`|q va limit bilan ko‘rinadigan Question, Dashboard va Collection nomlarini qidirish.|

Auth router, deps va users kodi ikki main snapshot orasida o‘zgarmagan. Setup va Login HttpOnly, SameSite Strict cookie juftligini beradi. Refresh cookie yo‘li `/api/v1/auth`. Logout access cookie talab qiladi va token_version orqali barcha sessiyalarni bekor qiladi. Question policy endi CollectionAccess ishlatadi. Source access_level, Question va Dashboard can_edit, Collection level hamda serverning 403/404 javoblari ustun.

Ochiq masalalar — real deploymentda cookie va parallel setup, refresh token rotatsiyasi, Viewer cancel cheklovi, multipart resume, SSH va viz_settings ichki sxemasi. Eski inventardagi K belgilarini yuqoridagi operatsiyalar uchun shu snapshot bilan solishtirish kerak. Statik moslik runtime sinovini talab qiladi.
