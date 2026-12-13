# Smaug — Backend & Product Analysis

## 1. Executive Summary

Smaug korxona ma’lumotlarini SQL bazasi yoki fayldan olib, tahliliy savol va dashboardga aylantirish uchun mo‘ljallangan. Ushbu snapshotda setup, sessiya, foydalanuvchi va guruh, SQL manbasi, fayl importi, builder/SQL bajarilishi hamda Question saqlash mavjud. Dashboard, kolleksiya boshqaruvi va server exporti hal qilinmagani sababli butun MVP zanjiri ochilmagan.

**Statik natija:** 9 router, 52 biznes/servis operatsiyasi, OpenAPI’da xuddi shu 52 operatsiya (37 path), roadmap bilan jami 63 hujjatlashtirilgan operatsiya. §9 da 11 ta tafovut guruhi, shundan 4 guruhda jami 11 ta faqat hujjatdagi operatsiya bor. Testlar va xizmatlar ishga tushirilmagan.

## 2. Analysis Scope and Branch References

| Ref | Commit | Commit vaqti | Ishlatilishi |
|---|---|---|---|
| `refs/heads/main` | `e43a83bee13b5d92ebca671e323370e65298c207` | 2026-12-13 20:11:56 +05:00 | Runtime source, deployment, migration, test source |
| `refs/heads/api-docs` | `f2607325bdd5c3e2a756b66bc51ea5601605a8a1` | 2026-12-13 20:12:05 +05:00 | API guide, OpenAPI va roadmap |

Quyida `app/`, `tests/`, `deploy/` va `alembic/` havolalari main commitiga, backend `docs/` havolalari api-docs commitiga tegishli. Tasdiqlangan talablar uchun frontend `docs/MVP-SCOPE.md` ishlatildi. Git obyektlari read-only o‘qildi; api-docs working tree branchi saqlandi. Server, test, migration, seed, DB query, network fetch yoki Orval ishlatilmadi. Driver va platformalar kesimidagi amaliy natijalar noma’lum.

## 3. Product Understanding

Maqsad ishlab chiqarish, distribyutsiya va o‘rta biznesda tayyor hisobotga bo‘lgan qaramlikni kamaytirish: jamoa o‘z ma’lumotidan taxminan 10 daqiqada savol, vizual natija va dashboard tayyorlashi kerak. Keyinroq moliyaviy analytics bo‘limlari ham mo‘ljallangan. MVP muvaffaqiyati — kamida bitta real mijoz o‘z ma’lumotidan tuzgan dashboardni ketma-ket to‘rt hafta haftasiga bir marta ochishi. On-premise degani server, saqlash va ma’lumotga kirish mijoz infratuzilmasida boshqariladi; frontend va analitik ish muhiti internetga majburiy bog‘lanmasligi kerak. CRM mijoz operatsiyalarini yuritadi, admin panel resurslarni boshqaradi, Smaug esa mavjud ma’lumotdan savollarga javob chiqaradi.

**Connect/upload → Explore → Build → Run → Configure visualization → Save → Dashboard → Filter/analyze/export.** Birinchi to‘rt bosqichda route mavjud (upload bitta multipart). Backend viz turi, sozlama va qatorlarni qaytaradi; chizish frontend vazifasi. Question saqlanadi; dashboard, global filter, keng qidiruv va export yo‘llari hozirgi commitda mavjud emas. Source jadvallarni beradi; Question query ta’rifi va viz sozlamasini saqlaydi; dashboard talab bo‘yicha savollar va matn kartalarini to‘playdi; collection tarkib va guruh ruxsatini tartiblaydi. Admin tizim/manbalarni boshqaradi, Analyst savol va hisobot tayyorlaydi, Viewer ulashilgan natijani ko‘radi. ETL, AI, streaming, SaaS multitenancy, mobil app, embedding/public link, drill-down, PDF, SSO/LDAP, RLS, bildirishnoma/alert, yangi connectorlar, join builder, hisoblangan maydon va SQL parametrlar keyingi scope.

## 4. Backend Architecture

`requirements.txt`: FastAPI/Pydantic Settings, SQLAlchemy/Alembic/PostgreSQL (psycopg), JWT/Argon2/cryptography, Redis/RQ, PyMySQL, pyodbc, DuckDB, openpyxl/xlrd, charset-normalizer va SQLGlot. API, worker, scheduler, PostgreSQL, Redis va Nginx compose orqali joylashtiriladi; Certbot ham konfiguratsiyada bor (`deploy/docker-compose.yml:23–146`). Standart API prefix `/api/v1`, sozlanadi. `app/main.py:20–70` FastAPI, CORS (konfiguratsiyada originlar bo‘lsa), security headers, request log va 9 routerni ulaydi. Oqim: middleware → Pydantic body/param → DB va auth dependencies → handler/service → ORM/driver yoki queue → response schema/standard error. `app/core/database.py` DB session; `app/core/logs.py` request ID, xato logi va 500 envelope. `deploy/` on-premise konfiguratsiyasi mavjud; offline image tarqatish, TLS va xizmatga kirish amalda tasdiqlanmagan. FastAPI Swagger UI CDN ishlatishi mumkin; bu frontend asset talabi bilan alohida ko‘rib chiqiladi.

Migrationlar: `alembic/versions/20261213_0001_initial_foundation.py` asosiy metadata/auth, `20261213_0002_data_sources_files_jobs.py` manba/fayl/job, `20261213_0003_queries_questions.py` query va Question. `tests/test_auth.py`, `test_users.py`, `test_audit_api.py`, `test_datasources.py`, `test_files.py`, `test_query_api.py`, `test_query_compiler.py`, `test_query_validator.py`, `test_docs.py` tarkibi test niyatini ko‘rsatadi; integratsiya va SLA isboti emas. `app/core/export_openapi.py` sxema eksporti uchun mavjud.

## 5. Domain Models and Relationships

UUID va timestamp mixinlari `app/db/base.py:34–40`. Diagrammada asosiy FK lar berilgan; jadval nomidan farqli ORM class nomlari ishlatilgan.

```mermaid
erDiagram
    Organization ||--o{ User : org_id
    Organization ||--o{ Group : org_id
    Organization ||--o{ Collection : org_id
    Organization ||--o{ DataSource : org_id
    Organization ||--o{ UploadedFile : org_id
    Organization ||--o{ Question : org_id
    Organization ||--o{ QueryExecution : org_id
    Organization ||--o{ Job : org_id
    Group ||--o{ GroupMember : group_id
    User ||--o{ GroupMember : user_id
    Collection |o--o{ Collection : parent_id
    User |o--o{ Collection : owner_id
    Collection ||--o{ CollectionPermission : collection_id
    Group ||--o{ CollectionPermission : group_id
    Group ||--o{ DataSourcePermission : group_id
    DataSource ||--o{ DataSourcePermission : data_source_id
    DataSource ||--o{ DbTable : data_source_id
    DbTable ||--o{ DbColumn : table_id
    DbColumn |o--o{ DbColumn : fk_column_id
    DataSource |o--o{ UploadedFile : data_source_id
    DbTable |o--o{ UploadedFile : table_id
    User |o--o{ UploadedFile : uploaded_by
    Collection |o--o{ Question : collection_id
    DataSource |o--o{ Question : data_source_id
    User |o--o{ Question : created_by
    User |o--o{ QueryExecution : user_id
    DataSource |o--o{ QueryExecution : data_source_id
    Question |o--o{ QueryExecution : question_id
    User |o--o{ Job : created_by
```

FK dalillari: `app/users/models.py:23–72`, `app/collections/models.py:15–36`, `app/datasources/models.py:54–122`, `app/files/models.py:24–52`, `app/questions/models.py:22–50`, `app/query/models.py:28–36`, `app/jobs/models.py:24–45`. Manba o‘chirilsa Question va history FK null bo‘lishi mumkin; table/column va source permission bog‘lari cascade. Collection parent/permissions cascade, Question.collection_id null. User admin API orqali deactivate qilinadi. Group o‘chirilsa a’zolik va permission bog‘lari cascade. `Job.target_id` job turiga qarab talqin qilinadi; FK emas. Collection parent mavjud, ammo parent permission inheritance topilmadi. `viz_settings` — Question JSON, alohida model yo‘q. Dashboard va Card modeli topilmadi. Public `QuestionOut` queryni maskalashi mumkin; `DataSourceOut` parol o‘rniga `has_password` beradi; public `FileOut`, `JobOut`, `RunOut`, `UserOut` ORM maydonlarining to‘liq nusxasi emas.

## 6. Backend Module Analysis

| Domen | Ro‘yxatga olingan yo‘l va bajarilishi | Chegara |
|---|---|---|
| Auth | `auth/router.py:57–146` count → Organization/Admin → audit/commit → cookies; login limiter va password hash, refresh/logout/me | Birinchi setupning parallel urinishlari, refresh rotatsiyasi/race va deployment cookie xatti-harakati uchun §18 |
| Users/Groups | `users/router.py:36–248` Admin, org scope; rol/parol/faollik, last-admin himoyasi, guruh a’zoligi va audit | Organization settings API topilmadi; email reset scope tashqarisida |
| Sources | `datasources/router.py:110–390`, `drivers.py`, `service.py:61–85`, `sync.py`: postgres, mysql (MariaDB ulanish varianti), mssql; file source ichki. Test/read-only check; encrypted password; save → sync; schema/view/preview va cache | SSH body/driver yo‘li topilmadi; dvigatel versiya matritsasi runtime tekshirilmagan. Source holati va inactive table ni ajrating; eski schema qayta synckacha qolishi mumkin |
| Files | `files/router.py:104–438` va `files/parse.py`: upload → inspect → import, storage va sheet job; worker DuckDB jadvali/metadata yaratadi, replace/append va delete bor | Resumable transport yo‘q; variant va natijalar §11 |
| Query | `query/router.py:21–65`, `service.py:121–385`: org/rank → validator yoki compiler → executor → QueryExecution, cache va RunOut | Cross-worker cancel Redisga bog‘liq; frontend AbortSignal bilan server cancel alohida |
| Questions | `questions/router.py:99–215` va `service.py:37–72`: CRUD, search, can_view/can_edit, source access → validation/save; results → RunOut | Viz renderer frontendda; server export va runtime filter bindings yo‘q |
| Dashboards | Router, model, card, layout, filter mapping, auto-refresh va export topilmadi (`app/main.py:61–69`, migration tree) | Roadmap shartnomasi; Viewer/Builder end-to-end bloklangan |
| Collections/search | Collection va CollectionPermission mavjud; Question policy ularni ishlatadi. GET questions?search nom qidiruvi mavjud | Kolleksiya tree/CRUD/ACL boshqarish va global search yo‘q; parent inheritance topilmadi |
| Jobs/audit/health | `jobs/router.py:16–37`, `tasks.py:32–154`, `scheduler.py:51–108`, `audit/router.py:21–69`, `health/router.py:45–66` | Job retry/cancel API yo‘q; scheduler DB sync/scan qiladi, dashboard refresh emas; health degraded 503 envelope o‘rniga HealthOut |

## 7. API Documentation Analysis

`docs/API.md` (1–3-bosqich) aniq browser cookie/header, JSON payload, UUID, UTC vaqt, status, schema, file/job/query protokollarini beradi. `docs/openapi.json` JSON, OpenAPI 3.1.0, 37 path / 52 method; route set main bilan bir xil. Request/response schema va ko‘p parametrlar generatsiyaga boshlang‘ich asos; cookie/SameSite, role, dinamik `details` va barcha aniq error statuslarni typed clientdan tashqari qo‘lda tekshirish kerak. `docs/10-api-endpoints.md` va `docs/TZ.md` keng roadmap; 01–16 sahifalari scope, role, source/upload/query, dashboards, arxitektura, metadata, security, NFR, deploy, acceptance va xavflarni tushuntiradi. Branchda Postman collection yoki ikkinchi machine-readable spec ko‘rinmadi. api-docs branchidagi minimal app main kontrakti sifatida ishlatilmadi.

Default base `http://localhost:8000/api/v1` misoli; frontendda same-site/same-origin deployment afzal. Swagger `/docs`, `/redoc`, `/openapi.json` servis marshrutlari 52 sanoqqa kirmaydi. Ko‘p listlar plain array, cursor yo‘q. Audit `limit/offset`, query history `limit`, users `include_inactive`, questions `search` ishlatadi; universal sort/filter yo‘q. Error `{error:{code,message,details}}`; validation `details.errors[].{loc,msg,type}`. Auth 401 `AUTH_INVALID`, 403 `FORBIDDEN`, 404 `NOT_FOUND`, 409 `CONFLICT`, 429 `RATE_LIMITED`, 500 `INTERNAL_ERROR`; 400 va 422 kontekstga bog‘liq. `X-Request-ID` log correlation, CORS cross-origin JS uchun header exposure alohida (§9). Dalil: `app/core/errors.py:14–110`, `app/core/logs.py`, `app/main.py:35–44`.

## 8. Complete API Endpoint Inventory

Quyidagi barcha 52 operatsiya main’da ro‘yxatga olingan va `docs/API.md` hamda OpenAPI’da bor; Δ keng roadmap yoki runtime cheklovi bilan farqni bildiradi. MATCH route va ko‘rilgan asosiy shartnomaga tegishli, barcha deployment holatlari tekshirilganini anglatmaydi. U — cookie yoki Bearer bilan joriy foydalanuvchi; A+ — Analyst/Admin; QB — kamida `query_builder`; SQL — `sql`. Pathdagi barcha ID UUID. Jadvaldagi xatolarga himoyalangan yo‘llar uchun umumiy 401/403, UUID/body/query validation 422 va manbani topishdagi 404 qo‘llanadi; 204 javob body’siz. Schema symboli OpenAPI’dan, request va kirish main handlerdan olingan. Har bo‘lim sarlavhasiga `app/<bo‘lim>/router.py` mos keladi.


### audit

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/audit-log` | Admin | `user_id`, `action`, `entity_type`, `date_from`, `date_to`, `limit`, `offset` | 200 AuditLogPage | MATCH | 21 `list_audit_log` — Audit yozuvlarini filtrlash; sahifalash |

### auth

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/setup/status` | Ochiq | — | 200 SetupStatus | MATCH | 57 `setup_status` — Birinchi ishga tushirish holati |
| `POST /api/v1/setup` | Ochiq | SetupRequest | 201 TokenResponse; 403 | MATCH | 64 `setup` — Tashkilot va birinchi Admin; sessiya ochiladi |
| `POST /api/v1/auth/login` | Ochiq | LoginRequest | 200 TokenResponse; 401, 429 | MATCH | 83 `login` — Sessiya ochish; 429 da Retry-After |
| `POST /api/v1/auth/refresh` | refresh cookie | — | 200 TokenResponse; 401 | MATCH | 118 `refresh` — Sessiyani yangilash |
| `POST /api/v1/auth/logout` | U | — | 204 — | MATCH | 124 `logout` — Cookie va barcha sessiyalarni bekor qilish |
| `GET /api/v1/me` | U | — | 200 UserOut | MATCH | 136 `me` — Profil va rol |
| `PATCH /api/v1/me` | U | MeUpdate | 200 UserOut | MATCH | 141 `update_me` — Ism va tilni yangilash |

### datasources

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/data-sources` | A+; ruxsati bor manbalar | — | 200 DataSourceOut[] | Δ D02 | 110 `list_data_sources` — Ruxsatli manbalar ro‘yxati |
| `POST /api/v1/data-sources/test` | Admin | DataSourceTest | 200 ConnectionCheckOut; 400 CONNECTION_FAILED | MATCH | 122 `test_connection` — Saqlamasdan tekshirish; read-only ogohlantirish |
| `POST /api/v1/data-sources` | Admin | DataSourceCreate | 201 DataSourceSaved; 400 CONNECTION_FAILED, 409 | MATCH | 132 `create_data_source` — Manba yaratish va sync job |
| `GET /api/v1/data-sources/{ds_id}` | A+; QB | — | 200 DataSourceOut | Δ D03 | 167 `read_data_source` — Ruxsatli manba tafsiloti |
| `PATCH /api/v1/data-sources/{ds_id}` | Admin | DataSourceUpdate | 200 DataSourceSaved; 400, 404, 409 | MATCH | 177 `update_data_source` — Manbani tahrirlash; qayta sync mumkin |
| `DELETE /api/v1/data-sources/{ds_id}` | Admin | — | 204 —; 404, 409 | MATCH | 229 `delete_data_source` — Manbani o‘chirish; files manbasi himoyalangan |
| `POST /api/v1/data-sources/{ds_id}/sync` | Admin | — | 202 JobAccepted; 400, 404, 409 | MATCH | 248 `sync_data_source` — Qo‘lda sync va polling |
| `GET /api/v1/data-sources/{ds_id}/schema` | A+; QB | — | 200 SchemaTreeOut | MATCH | 271 `read_schema` — Schema, jadval, view va ustun daraxti |
| `GET /api/v1/data-sources/{ds_id}/permissions` | Admin | — | 200 PermissionOut[] | MATCH | 315 `read_permissions` — Guruh huquqlarini o‘qish |
| `PUT /api/v1/data-sources/{ds_id}/permissions` | Admin | PermissionsUpdate | 200 PermissionOut[]; 400, 404 | MATCH | 320 `replace_permissions` — Ruxsatlar ro‘yxatini to‘liq almashtirish |
| `GET /api/v1/tables/{table_id}/preview` | A+; QB | — | 200 TablePreviewOut; 400 QUERY_FAILED / QUERY_TIMEOUT, 404 | MATCH | 356 `preview_table` — 100 tagacha qator va ustun metadata |
| `GET /api/v1/columns/{column_id}/values` | U; QB | — | 200 ColumnValuesOut | Δ D04 | 384 `column_values` — Keshlangan qiymatlar; null mumkin |

### files

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `POST /api/v1/files/upload` | A+ | multipart `file` | 201 FileOut; 413 FILE_TOO_LARGE, 422 FILE_PARSE_ERROR | Δ D01 | 104 `upload_file` — Bir martalik upload; id keyingi bosqichga |
| `GET /api/v1/files` | A+ | — | 200 FileOut[] | MATCH | 149 `list_files` — Tashkilot fayllari |
| `GET /api/v1/files/{file_id}` | A+ | — | 200 FileOut | MATCH | 158 `read_file` — Holat, warnings va import natijasi |
| `GET /api/v1/files/{file_id}/inspect` | A+ | `sheet`, `header_row`, `skip_rows`, `delimiter`, `encoding` | 200 InspectOut; 400 VALIDATION_ERROR, 422 FILE_PARSE_ERROR | MATCH | 171 `inspect_upload` — Sheet va preview, import qilmaydi |
| `POST /api/v1/files/{file_id}/import` | A+; egasi/Admin | ImportRequest | 202 ImportAccepted; 400 VALIDATION_ERROR, 409, 422 FILE_PARSE_ERROR | Δ D05 | 236 `import_file` — Har bir sheet uchun job |
| `POST /api/v1/files/{file_id}/replace` | A+; egasi/Admin | multipart `file` | 202 JobAccepted; 409, 413, 422 | MATCH | 402 `replace_file` — Eski jadvalni almashtirish |
| `POST /api/v1/files/{file_id}/append` | A+; egasi/Admin | multipart `file` | 202 JobAccepted; 409, 413, 422 | MATCH | 410 `append_file` — Eski jadvalga qator qo‘shish |
| `DELETE /api/v1/files/{file_id}` | A+; egasi/Admin | — | 204 —; 409 | MATCH | 418 `delete_file` — Fayl va jadvalni olib tashlash |

### health

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/health` | Ochiq | — | 200 HealthOut, 503 HealthOut | MATCH | 45 `health` — DB, Redis, worker holati |

### jobs

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/jobs/{job_id}` | U; egasi/Admin | — | 200 JobOut | MATCH | 31 `read_job` — Job holati, progress va natija |

### query

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `POST /api/v1/query/run` | A+; QB yoki SQL | RunRequest | 200 RunOut; 400 QUERY_NOT_ALLOWED / QUERY_FAILED / QUERY_TIMEOUT, 404, 409 | MATCH | 21 `run_query` — Sinxron bajarish |
| `POST /api/v1/query/compile` | A+; QB | CompileRequest | 200 CompileOut; 404, 422 | MATCH | 34 `compile_query` — Bajarishsiz SQL preview |
| `POST /api/v1/query/{execution_id}/cancel` | A+; egasi/Admin | — | 202 CancelOut; 404, 409 | Δ D07 | 42 `cancel_query` — Cancel so‘rovi qabul qilindi |
| `GET /api/v1/query/history` | A+ | `limit` | 200 HistoryItem[] | MATCH | 54 `query_history` — O‘z tarixini yuklash, yangisi birinchi |

### questions

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/questions` | U; can_view | `search` | 200 QuestionOut[] | MATCH | 99 `list_questions` — Ko‘rinadigan savollar va nom bo‘yicha qidiruv |
| `POST /api/v1/questions` | A+; manba, kolleksiyada edit | QuestionCreate | 201 QuestionOut; 400, 404, 422 | MATCH | 112 `create_question` — Tasdiqlangan query va viz sozlamasini saqlash |
| `GET /api/v1/questions/{question_id}` | U; can_view | — | 200 QuestionOut | MATCH | 137 `read_question` — Savol va can_edit |
| `PATCH /api/v1/questions/{question_id}` | A+; can_edit | QuestionUpdate | 200 QuestionOut; 404, 422 | MATCH | 142 `update_question` — Qisman yangilash; yangi query uchun manba huquqi |
| `DELETE /api/v1/questions/{question_id}` | A+; can_edit | — | 204 —; 404 | MATCH | 179 `delete_question` — Savolni o‘chirish |
| `POST /api/v1/questions/{question_id}/results` | U; can_view | ResultsRequest | 200 RunOut; 400, 404, 409 | Δ D06 | 189 `question_results` — Saved query bajarish; SQL yashirilishi mumkin |

### users

| Metod va to‘liq path | Kirish | Query / body | Javob va qo‘shimcha xato | Holat | Source: satr va vazifa |
|---|---|---|---|---|---|
| `GET /api/v1/users` | Admin | `include_inactive` | 200 UserOut[] | MATCH | 36 `list_users` — Faol foydalanuvchilar, ixtiyoriy nofaollar |
| `POST /api/v1/users` | Admin | UserCreate | 201 UserOut; 409 | MATCH | 44 `add_user` — Foydalanuvchi yaratish |
| `GET /api/v1/users/{user_id}` | Admin | — | 200 UserOut | MATCH | 68 `read_user` — Foydalanuvchi tafsiloti |
| `PATCH /api/v1/users/{user_id}` | Admin | UserUpdate | 200 UserOut; 404, 409 | MATCH | 73 `edit_user` — Rol, faollik, parol va profilni tahrirlash |
| `DELETE /api/v1/users/{user_id}` | Admin | — | 204 —; 404, 409 | MATCH | 126 `deactivate_user` — Soft deactivate |
| `GET /api/v1/groups` | Admin | — | 200 GroupOut[] | MATCH | 144 `list_groups` — Guruhlarni ro‘yxatlash |
| `POST /api/v1/groups` | Admin | GroupCreate | 201 GroupOut; 409 | MATCH | 149 `add_group` — Guruh yaratish |
| `GET /api/v1/groups/{group_id}` | Admin | — | 200 GroupDetail | MATCH | 169 `read_group` — Guruh va a’zolar |
| `PATCH /api/v1/groups/{group_id}` | Admin | GroupUpdate | 200 GroupOut; 404, 409 | MATCH | 177 `edit_group` — Guruh nomini tahrirlash |
| `DELETE /api/v1/groups/{group_id}` | Admin | — | 204 — | MATCH | 196 `remove_group` — Guruhni o‘chirish |
| `POST /api/v1/groups/{group_id}/members` | Admin | GroupMemberAdd | 204 —; 404 | MATCH | 212 `add_member` — Guruhga foydalanuvchi qo‘shish |
| `DELETE /api/v1/groups/{group_id}/members/{user_id}` | Admin | — | 204 — | MATCH | 231 `remove_member` — Guruhdan chiqarish |


### Roadmap operatsiyalari

Barchasi **DOCUMENTED_NOT_IMPLEMENTED**; `docs/10-api-endpoints.md:80–95`, `docs/TZ.md:361–365`. Dashboard/collection edit yoki view va export Question view ruxsati roadmapda; search barcha autentifikatsiyalangan foydalanuvchiga. UUID ko‘zda tutilgan, schema/status/error va CRUD tafsilotlari noma’lum. Source: `app/main.py:61–69` router ro‘yxati, `app/questions/router.py:99–215` export yo‘qligi.

| Metod | Yo‘l | Kirish va frontend ta’siri |
|---|---|---|
| GET | `/api/v1/questions/{id}/export` | `format=csv` yoki `xlsx`; fayl shartnomasi kerak |
| GET | `/api/v1/dashboards` | Dashboard list; view |
| POST | `/api/v1/dashboards` | Yaratish; edit |
| GET | `/api/v1/dashboards/{id}` | Viewer; view |
| PATCH | `/api/v1/dashboards/{id}` | Layout/filter saqlash; edit |
| DELETE | `/api/v1/dashboards/{id}` | O‘chirish; edit |
| GET | `/api/v1/collections` | Tree; view |
| POST | `/api/v1/collections` | Yaratish; edit |
| PATCH | `/api/v1/collections` | Roadmap umumiy path; ID/body noma’lum; edit |
| DELETE | `/api/v1/collections` | Roadmap umumiy path; ID/body noma’lum; edit |
| GET | `/api/v1/search` | `q`; Question va Dashboard bo‘yicha, U |

## 9. Main vs API Docs Discrepancies

| ID | Tasnif | Hujjat va source | Frontend qarori / backend savoli |
|---|---|---|---|
| D01 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:59` chunked va upload_id; `docs/API.md:311`, `app/files/router.py:64–146` bitta multipart, diskka bo‘laklab yozadi, `FileOut.id` | Transfer foizini client ko‘rsatishi mumkin; resumable MVP shartmi? |
| D02 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:46` source list Hamma; `app/datasources/router.py:110–119` AnalystUser va ACL | Viewer navigatsiyasida source list yo‘q |
| D03 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:48` source detail Admin bilan guruhlangan; `app/datasources/router.py:167–174` AnalystUser+ACL | Ruxsatli Analyst detail oladi; edit/delete Admin |
| D04 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:53` values Hamma; `app/datasources/router.py:384–393`, `service.py:61–84` source QB ACL | Viewer uchun to‘g‘ridan-to‘g‘ri values ishlamaydi |
| D05 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:109–112` import javobi `job_id`; `app/files/router.py:236–349`, `docs/API.md:345–356` `jobs[]` | Bir nechta job va qisman muvaffaqiyatni ko‘rsatish |
| D06 | CONTRACT_MISMATCH | `docs/10-api-endpoints.md:79` results dashboard filtrlarini oladi; `app/questions/schemas.py:70–72` faqat execution_id/use_cache | Filter qiymatini yuborish foyda bermaydi, kontrakt kerak |
| D07 | PARTIAL | `docs/API.md:445–447` owner/Admin; `app/query/router.py:42–51` AnalystUser qo‘shimcha gate; `app/questions/router.py:189–209` Viewer ham natijani boshlashi mumkin | Viewer uchun server cancel dizayni bloklangan; Analystda pre-record 404 race va 409ni hisobga olish |
| D08 | DOCUMENTED_NOT_IMPLEMENTED | Export (`docs/10-api-endpoints.md:80`; `app/questions/router.py:189–215`) | CSV/XLSX format, limit va faqat ruxsatli result scope tasdiqlansin |
| D09 | DOCUMENTED_NOT_IMPLEMENTED | Dashboard CRUD (`docs/10-api-endpoints.md:86–87`; `app/main.py:61–69`) | Editor/Viewer, layout, card va filter API kerak |
| D10 | DOCUMENTED_NOT_IMPLEMENTED | Collection CRUD (`docs/10-api-endpoints.md:88`; `app/collections/models.py:15–36`, `app/main.py:61–69`) | Tree, personal/shared va ACL mutation yo‘qligi sharingni bloklaydi |
| D11 | DOCUMENTED_NOT_IMPLEMENTED | Global search (`docs/10-api-endpoints.md:95`; `app/questions/router.py:99–109` Question-only search) | Global qidiruvni Question filteri bilan almashtirib va’da qilmaslik |

**Sanoq:** D01–D06 oltita CONTRACT_MISMATCH, D07 bitta PARTIAL, D08–D11 to‘rtta gap guruhi. 52 operatsiya ichida 7 ta Δ, qolgan 45 ta MATCH (asosiy kontrakt); OpenAPI va aniq guide bo‘yicha IMPLEMENTED_UNDOCUMENTED operatsiya topilmadi. Roadmapdagi users/groups shorthand item ID marshrutlariga ajratilgan aniq guide bilan talqin qilindi; roadmapdan faqat 11 ta qo‘shimcha operatsiya sanaldi. Cross-origin `Retry-After` va `X-Request-ID` exposure, barcha error tafsilotlari va runtime edge-case’lar UNVERIFIED; `app/main.py:36–44` da explicit expose_headers yo‘q.

## 10. MVP Coverage Matrix

**I** — statik implementatsiya; **P** — qisman; **D** — faqat hujjat; **M** — yo‘q; **U** — tasdiqlanmagan; **X** — MVP tashqarisi. Har qator bitta coverage birligi; API holati frontend tayyorligini anglatmaydi.

| MVP birligi | Status | API hujjati / dalil | Frontend tayyorligi va bo‘shliq |
|---|---|---|---|
| Setup, login, refresh, logout, profil | I | API 80–122; auth router 57–146 | Cookie deployment va concurrency smoke zarur |
| Admin users, guruhlar, password reset | I | API 124–178; users router 36–248 | Patch, soft deactivate, last admin state |
| Role va guruh source ACL | I | API 182–274; datasources service 61–85 | `access_level` va server qarori |
| Source CRUD, test, SSL/read-only, pool/options | I | API 182–254; datasources router 110–269 | SSH alohida; engine versiya E2E zarur |
| SSH tunnel | D | docs/04-data-sources.md; ConnectionFields | Forma kontrakti yo‘q |
| Schema, preview, stats, cached categories | I | API 252–290; datasources router 271–393, sync.py | Schema invalidation, stats/values null |
| CSV/TSV/XLSX/XLS, max 200 MB va progress | P | API 292–322; files router 64–146 | Multipart bor; resumable/chunk protokoli yo‘q |
| Excel sheet, encoding/delimiter/header, mapping/date/exclude | I | API 323–356; files schemas 34–92 | Wizard va preview qayta yuklanishi |
| Import job, warnings, replace/append/delete | I | API 345–368; files router 236–438 | Partial job/sxema mismatch UI |
| Builder operators/group/aggregation/source/order/limit, compile/run | I | API 370–459; query spec/compiler/service | Engine-specific cheklov va validation |
| SQL execution, read-only, timeout, rows, history, cancel | I | API 430–459; query router 21–65 | Monaco local; Ctrl+Enter, selection, autocomplete frontend; cancel race |
| Question CRUD, saved results, TTL | I | API 461–504; questions router 99–215 | `can_edit`, maskalangan SQL, yo‘q manba |
| Viz tur, default suggestion, axis/series/colors/format/pivot | P | API 461–480; Question schemas 12–68; compiler 392–398 | Enum va JSON bor; versiyali setting/renderer frontend |
| Dashboard CRUD, 12 grid, resize/drag, text/vis cards, view/edit | D | docs/07-visualization-dashboards.md; D09 | Persist API yo‘q |
| Dashboard date/category/range, binding, URL state | D | docs/07-visualization-dashboards.md; D06/D09 | Viewer va Editor filter kontrakti yo‘q |
| Dashboard refresh 0/1/5/15/60, parallel independent cards | D | docs/07-visualization-dashboards.md | Card isolation/cache/frontend invalidation kerak |
| CSV/XLSX result export | D | docs/10-api-endpoints.md:80; D08 | Server export yo‘q |
| Collections nesting/personal/shared/content move/ACL | P | docs/07 va API 461–489; models va Question policy | Tree, CRUD va ACL boshqaruvi yo‘q |
| Name/global search | P | API 481–484; D11 | Question search bor, dashboard/global yo‘q |
| Sync, scan, import jobs va job status | I | API 505–519; jobs router/tasks/scheduler | Poll status va error; job retry/cancel yo‘q |
| Query cache, scheduled background refresh | P | query/service.py:305–385; jobs/scheduler.py:51–87 | Query cache va schema/scan rejalash bor; dashboard yangilash yo‘q |
| Audit logging, health | I | API 521–547; audit/health routers | Audit UI MVP tashqarisida; 503 HealthOut |
| Organization settings API | M | Organization.settings ORM | Boshqaruv endpointi yo‘q; alohida settings UI MVPda belgilanmagan |
| UZ/RU/EN, format/timezone | P | users/schema/config va frontend i18n | Locale enum va timezone mantiqi bor; frontend Intl/date qoidalari kerak |
| Desktop/tablet/browser, virtualizatsiya va offline | U | frontend MVP; main deploy | Browser/product E2E, local Monaco va assets kerak |
| 10-card <2 s, 4 vCPU/8 GB, 20 users | U | docs/12-non-functional.md | Yuklama testi talab qilinadi |
| 10k/100k, 60/300 s server limitlari | I | query/service.py:45–85; datasources/schemas.py:13–19 | Builder 10k limit; konfiguratsiya va hard clamp farqi |
| Vitest/Playwright hamda backend test manbalari | I | frontend config; main `tests/` | Phase 02 da test ishga tushirilmadi |
| ETL, AI, SSO, RLS, audit UI va §3 tashqari imkoniyatlar | X | frontend docs/MVP-SCOPE.md | Tadqiqot/implementation scope tashqarisida |

**29 birlik:** I 14, P 6, D 5, M 1, U 2, X 1. Bu guruhlangan talablar soni; yetkazib berish foizi yoki runtime tayyorlik bahosi emas.

## 11. Critical Frontend Contracts

**Auth.** `SetupRequest` organization_name/email/full_name/password, `LoginRequest` email/password. `TokenResponse` access_token, token_type, expires_in (soniya), user. UserOut id/email/full_name/role/locale/is_active/last_login_at/created_at. Cookie nomlari `access_token` (15 daq, /), `refresh_token` (7 kun, /api/v1/auth), HTTP-only, SameSite Strict, Secure setting (production’da majburiy). Cookie Bearer’dan ustun. Refresh body talab qilmaydi; refresh cookie’dan auth va yangi cookie jufti. Token version logout/parol/role/deactivation’da avvalgi sessiyalarni yaroqsiz qiladi; refresh’da eski refresh tokenni bir martalik qilish topilmadi. `401` uchun bitta umumiy refresh, navbatdagi so‘rovlarga qaytarish, refresh/login/setupni retry interceptor’dan istisno qilish; `403` UI permission holati. Logout access talab qiladi; access eskirganida refresh-orqali logout UX siyosati kerak. `app/auth/router.py:25–146`, `deps.py:20–69`, `users/router.py:73–139`, `core/config.py`.

**Builder.** `QuerySpec`: `source` aynan bitta `table_id` yoki `question_id`; file import table ID orqali. Saved question bir xil source bo‘lishi va kirish sharti bajarilishi kerak; SQL savolga avval natija columnlari kerak, chaining uchun depth/cycle check bor. `columns` max 200, group/aggregation bilan birga yo‘q. `filters` max 20 AND element, har biri `{column,op,value}` yoki `{any_of:[...]}` (max 20, nested emas). `aggregations` max 10: count, count_distinct, sum, avg, min, max, median; faqat count kolonnasiz. `group_by` max 2, `{column,step?}`, step day/week/month/quarter/year sana uchun. `order_by` max 5, `{by,direction}` output nomi va asc/desc, default asc. `limit` 1–10000. Compile body `{data_source_id,query_spec}` → `{sql}`; Run body mode builder, source ID va spec. Unknown maydonlar spec ichida rad etiladi. Compiler numeric/id uchun eq/ne/gt/gte/lt/lte/between/in; string/category uchun eq/ne/in/contains/starts_with; date/datetime uchun compare va last_days/last_months/this_month/this_year; boolean eq/ne; other null check bilan chegaralanadi. Hamma turda is_null/not_null mavjud. `between` ikkita qiymat, `in` list; date/granularity cho‘ntaklari semantic typega bog‘liq. UI selector, operator, value editor, aggregation, output-sort va compile state kerak. `app/query/spec.py:10–108`, `compiler.py:23–41,195–234,280–398`, `service.py:155–233`.

**SQL.** `RunRequest` data_source_id, mode sql, sql, ixtiyoriy execution_id/use_cache (true). SQLGlot read-only validation, engine executor timeout va row cap; synchronously HTTP kutadi. `RunOut`: execution_id, columns [{name,type}], rows tuple ko‘rinishidagi massivlar, row_count, truncated, duration_ms, cached, sql (maskalangan bo‘lishi mumkin), suggested_viz. Frontend UUID yaratib, Cancel alohida POST qiladi; 202 so‘rov qabul qilingan, terminal natija emas. Running record commitidan oldin 404; yakunlangan/cache hitda 409 mumkin; original run cancel bo‘lsa 400 QUERY_FAILED, details.reason cancelled; timeout 400 QUERY_TIMEOUT. History own limit 1–100, started_at DESC; running/success/failed/cancelled/timeout. Dublikat execution ID 409; avtomatik qayta run xavfli. `app/query/router.py:21–65`, `service.py:305–385`, `models.py:16–21`, `executor.py`.

**File import.** Upload single multipart `file`, id -> inspect `sheet/header_row/skip_rows/delimiter/encoding` → `InspectOut` columns/types/preview (100), sheet list → import. Header 0 sarlavhasiz, max 1000; skip 0–100000. `ImportRequest.sheets` 1–50, har sheet uchun `sheet/table_name/header_row/skip_rows/columns`; column index, name, type, date_format, skip. Turlar number/text/date/datetime/boolean; date format DD.MM.YYYY, YYYY-MM-DD, MM/DD/YYYY. `columns=null` auto, bo‘sh array faol column nolsiz bo‘la olmaydi. CSV bitta sheet, Excel bir nechta; import 202 jobs[]; har job terminal holatidan keyin FileOut qayta olinadi. `warnings` values_not_parsed/empty_columns_dropped/extra_cells_ignored holatlari; katta fayl 413, parse 422, import ketmoqda 409. Replace/append bitta multipart, avvalgi config va bir xil file type; mismatch `result.details.missing/extra`; jadval ID barqarorligi va eski ma’lumotni saqlash oqimi workerda. `app/files/router.py:64–438`, `files/schemas.py:14–92`, `jobs/tasks.py:126–175`, `docs/API.md:292–368`.

**Visualization.** `QuestionCreate/Update`: `viz_type` table/kpi/bar/stacked_bar/line/area/pie/pivot, default table; `viz_settings` JSON object, serialized uzunlik limit 20000; `cache_ttl` null default, 0 keshsiz, max 86400 s. Backend `suggested_viz` va `result_columns` beradi; axis/series/legend/format/bar direction/donut/colors/column ordering/conditional formatting schema yoki renderer bermaydi. Versioned frontend JSON kelishuvi kerak; missing column va unknown settings fallback. `app/questions/schemas.py:12–72`, `models.py:11–19`, `app/query/compiler.py:392–398`.

**Dashboard.** 12-grid, text/card, layout persistence, filter binding, execution payload, refresh config, permission, save/update — roadmap `docs/07-visualization-dashboards.md:45–63`; main’da schema yo‘q. Question results faqat `execution_id/use_cache`; dashboard filter parametri yo‘q. UI design uchun mustaqil card pending/error va URL filter requirement, API contractga qadar persisted formatni belgilamaslik.

**Jobs.** `GET /jobs/{job_id}`, `JobOut` id/type/target_id/status/progress/result/error/created_at/started_at/finished_at. Type sync/scan/import; queued → running → success/failed. Progress int; worker limitlaydi va terminal holat beradi, hisoblash type’ga bog‘liq. `result` type-specific JSON, `error` string|null; egasi yoki Admin. Poll terminalda to‘xtaydi, 404/401/403 ni transport xatosidan ajratadi. Retry/cancel endpoint yo‘q. `app/jobs/models.py:11–45`, `router.py:16–37`, `tasks.py:32–154`.

## 12. Roles and Permission Matrix

| Amal | Admin | Analyst | Viewer |
|---|---|---|---|
| Profil, sessiya | Ha | Ha | Ha |
| User, Group, audit, source yaratish/test/edit/delete/sync/grant | Ha | — | — |
| Source list/detail/schema/preview, values | Ha | QB yoki SQL grant; files ichki manbasida SQL | — |
| Ad hoc builder / SQL | Ha | Tegishli QB yoki SQL grant | — |
| File read va upload | Org | Org | — |
| File import/replace/append/delete | Org | Egasi | — |
| Question list/detail/results | Org | Collection view/edit yoki egasi + source | Collection view/edit orqali; SQL maskalangan |
| Question create/edit/delete | Org, source validation | Create source ACL; edit/delete egasi + source yoki collection edit | — |
| Query cancellation/history | Org cancel; o‘z history | O‘z cancel/history | — |
| Job polling | Org | Egasi | Egasi bo‘lsa |
| Dashboard/exports/collection boshqaruvi | Kontrakt kutilmoqda | Kontrakt kutilmoqda | Kontrakt kutilmoqda |

Dalil: `app/auth/deps.py:52–69`, `app/datasources/service.py:61–85`, `app/files/router.py:45–55,149–161,236–246`, `app/questions/service.py:37–72`, `app/query/router.py:42–65`. Source rank `none < query_builder < sql`; guruhlar orasida maksimal rank. Collection permission bevosita guruh a’zosi bo‘yicha; parent merosi va deny override topilmadi. Button, nav va route ko‘rinishi uchun role, access_level, can_edit va owner ishlatiladi. Backend yakuniy qaror qiladi; permission yetishmasligi ayrim yo‘llarda 404. Orgdagi Analyst’ning xom fayl preview va ichki source SQL kirishi, hamda saved-question chain transitive policy tasdiqlanishi kerak (§18).

## 13. Product Workflows

| Oqim / rol / kirish | Input → API → output | Loading, empty, error va blok |
|---|---|---|
| 1. Setup, ochiq / birinchi kirish | setup/status → tashkilot, ism, email, parol → setup → user/cookie | Checking; 403 sozlangan, 422 field; parallel setup siyosati kerak |
| 2. Sessiya, barcha / login | Email/parol → auth/login → me/refresh/logout | Bootstrap pending, 401/429, refresh failure sessiya tugashi |
| 3. DB ulash, Admin / sources | Engine va credentials → test/create → source | Empty sources, ulanish xatosi; SSH yo‘q |
| 4. Test/save, Admin / connection form | Options → test/read-only → POST/PATCH → source va sync job | Checking/saving, warning, 409, saved parolni aks ettirmaslik |
| 5. Sync, Admin / source detail | POST sync → job → schema refetch | Queued/running/failed, 409, old schema mumkin |
| 6. Explorer, A+ QB / source | Schema → table/column → preview/values | Empty tree, no cached values, inactive 404, driver error |
| 7. Upload, A+ / files | Multipart → FileOut.id | Upload progress, empty list, 413/422; uzilsa qayta yuborish |
| 8. Import, owner/Admin / file detail | Inspect → sheet/columns/options → import → poll → FileOut | Preview/loading, empty sheet/parse, multi-job qisman natija |
| 9. Visual question, A+ QB / explorer | Source/table/condition/aggregate → compile/run → result | Empty draft/rows, 422 semantic, 400 timeout, permissions |
| 10. SQL run, A+ SQL / workspace | SQL yoki selected SQL + run ID → run/cancel/history | Pending, empty history/rows, truncated, 404 race/409 terminal |
| 11. Viz konfiguratsiya, Analyst/Admin / result | Columns va suggested_viz → renderer/settings draft | Empty data/mos kelmagan column; viz settings kelishuvi |
| 12. Save question, Analyst/Admin / composer | Name, query, viz/cache → questions POST/PATCH | Save pending, 422, collection provision blok |
| 13. Dashboard create, edit / dashboards | Title/collection → CRUD rejalashtirilgan | Empty list/saving; API blok |
| 14. Card joylash, edit / dashboard editor | Question/text, grid coords → layout persist | Empty grid, save conflict; API blok |
| 15. Dashboard filters, edit / editor | Date/category/range va mapping → save/run | Empty values/invalid mapping; API blok |
| 16. View va export, view / saved content | Question results bor; dashboard/filter/export rejalashtirilgan | 0 rows, card error, missing source; dashboard va export blok |
| 17. Collections, ACL / library | Tree va target → organize | Existing collection ID bilan Question patch bor; tree/ACL CRUD blok |
| 18. Admin / users & groups | Role, password, group member va source grant → admin routes | Bo‘sh list, duplicate va last Admin guard; collection grant API yo‘q |

Dalil va kontraktlar §8, §11, §12. Dashboard qatorlari product workflow sifatida berildi.

## 14. Frontend Architecture Recommendations

| Qatlam / kelajak chegarasi | Kontrakt, state va iste’molchi |
|---|---|
| shared | Axios same-origin base, typed error va request ID, AbortSignal, multipart transfer progress. Orval pinned OpenAPI; dinamik error va cookie qo‘lda. Poll helper faqat bir nechta real consumer bo‘lsa |
| core/auth | Setup/login/refresh/logout/me, single-flight va current user; app, source/files, query, Question, admin iste’mol qiladi. Cookie browserda qoladi; global store’da token yo‘q |
| modules/data-sources | Source CRUD/test/schema/preview/ACL; TanStack Query keys; public source selector va explorer |
| modules/files | Upload/inspect/import/jobs/file mutations; lokal wizard draft; public import entry va result; auth va source metadata |
| modules/query-builder | Compile/run, schema va saved-question options; public typed builder draft va SQL transfer; state lokaal yoki murakkab draftda Zustand |
| modules/sql-editor | Run/cancel/history, Monaco buffer va selected SQL; public workspace/result, schema metadata va auth |
| modules/questions | CRUD, list/search, result va viz settings; public Question picker/result. Server state TanStack Query, viz draft lokal |
| modules/admin | User/Group/member/source grant; public admin sections, auth ACL va server cache |
| app / pages / widgets | Provider/router app, route composition pages, haqiqiy reusable UI widgets; rolga mos nav |

Query lifecycle faqat builder, SQL va Question natijasida takroriy kod yuzaga kelgach core’ga ajratiladi. Dashboard va collections module public API’si backend kontraktidan keyin. TanStack Query server data/job/polling uchun; Zustand unsaved murakkab draft uchun; lokal state dialog/form/active sheet uchun. URL shareable filters/search uchun, credential va sessiondan xoli.

## 15. Preliminary Interface Requirements

Shell va role nav; auth/setup/session; source form/test; schema browser/preview; upload/import wizard; type-aware builder; SQL workspace; visualization settings; dashboard editor/viewer; collections/search; users/groups/permissions. Empty, loading, error va no-access barcha oilalarda ko‘rinishi kerak. Dashboard saqlash va ACL boshqaruvi API tasdiqlanishiga bog‘liq. Bu ro‘yxat final screen inventory yoki route dizayni emas.

## 16. UI/UX Research Handoff

| Oila | Keyingi research savoli |
|---|---|
| Auth/shell | Metabase setup va Viewer/Analyst navini qanday tushuntiradi? |
| Sources/explorer | Metabase va Superset read-only ogohlantirish, sync va previewni qanday bog‘laydi? |
| Upload wizard | Domo/Power BI sheet/column mapping, preview va partial failure qanday ko‘rsatiladi? |
| Builder/SQL | Metabase type-aware filters; Redash/Superset schema autocomplete, history, query stop va stale result holati |
| Viz | Power BI/Superset suggestion, axis/series, formatting va incompatible data patternlari |
| Dashboard | Metabase/Superset/Domo per-card error, filter mapping, edit va tablet view |
| Collection/admin | Metabase collection UI va Superset ACL’da bevosita va guruh huquqlarini tushuntirish |

Bu research savollari; tashqi raqobatchi tahlili va dizayn artefaktlari Phase 02 ishiga kirmagan.

## 17. Integration Risks

| Xavf | Ta’sir va tekshiruv |
|---|---|
| Katta natija | 10k default/100k hard cap; JSON hajmi va decode xotirasi. Virtualization scroll DOMini kamaytiradi, payloadni kamaytirmaydi |
| Long run/cancel | Sync HTTP, timeout 60/300 s, cancel race va Redis; reverse proxy deadline va real driver cancellation test kerak |
| Card concurrency/cache | Dashboard route yo‘q; 10-card <2 s, 20 users, 4 vCPU/8 GB o‘lchanmagan. Cache hit/missni ajratish |
| 200 MB upload/job | Multipart uzilishi, proxy max body, disk, worker; transfer va job foizi alohida, terminalda polling stop |
| Sessiya/authorization | Strict cookie, 401/403/yashirilgan 404; parallel refresh, multi-tab logout, shartli can_edit va permission cache invalidation |
| Schema/missing source | Source delete/inactive column va missing file; revalidate, stale query/draft va repair state |
| Visualization | Type/column o‘zgarishi, empty va null; versioned settings, fallback va semantic checks |
| API drift | Roadmap va current docs tafovuti, error status va CORS header visibility; pinned spec va compatibility check |
| Localization/offline/browser | Asia/Tashkent boundaries, local fonts/assets/Monaco, tablet va eng yangi ikki Chrome/Edge/Firefox/Safari |
| Security/recovery | Read-only DB credential va server authorization; audit correlation, sanitized error UI, re-run paytida yangi execution ID |

Hech bir SLA yoki production runtime xatti-harakati ushbu static review bilan isbotlanmagan.

## 18. Backend Questions and Blockers

| ID | Priority / feature | Dalil → frontend impact → aniq savol |
|---|---|---|
| B01 | P0 Dashboard | D06/D09, questions schemas 70–72: contract yo‘q → Editor/Viewer blok. Card ID/layout, atomic save, filter binding/result payload va refresh qanday? |
| B02 | P0 Collections | D10, collections models 15–36: ORM policy bor → sharing boshqaruvi blok. Tree/CRUD/group ACL, owner va parent inheritance qachon? |
| B03 | P1 Upload | D01/D05: single multipart, jobs[] → transfer resume yo‘q. Chunked shartmi, ingress size/timeout va retry policy qanday? |
| B04 | P1 Cancel | D07, query router 42–51: A+ gate va early 404 → Viewer stop yo‘q. Viewer cancellation, pre-record 404/409 policy qanday? |
| B05 | P1 Viz | questions schemas 12–25: opaque JSON → settings interoperability noaniq. Axis/series/format uchun versioned schema kimga tegishli? |
| B06 | P1 Export/search | D08/D11: faqat roadmap → export/global search UX blok. Filter/redaction/limit va qidiruv response schema qanday? |
| B07 | P1 Auth | auth router 25–146, main 35–44: Strict cookie → deploymentga bog‘liq. Same-origin standartmi, refresh rotation va setup concurrency policy qanday? |
| B08 | P1 ACL | files router 149–191, datasources service 61–78, query service 155–189: org file visibility va chain access → UI privacy talablari. Bu ruxsat qoidalari mahsulotda tasdiqlanganmi? |
| B09 | P1 Source | datasources schemas 13–29: SSH yo‘q → formaga kiritib bo‘lmaydi. SSH release qaysi, engine min-version va SSL compatibility qanday? |
| B10 | P2 Config/headers | query service 45–85, datasources schemas 13–19, main 36–44: 1M options va 100k clamp, explicit expose yo‘q. UI max va Retry-After/X-Request-ID exposure kelishuvi qanday? |
| B11 | P2 Jobs | jobs router 31–37, scheduler 51–87: owner/Admin polling, retry route yo‘q. Scheduled job diagnostikasi kimga ko‘rsatiladi? |

## 19. Frontend Readiness Assessment

Setup/auth, user/group admin, source CRUD/explorer, fayl import, builder/SQL va Question CRUD/results integratsiya loyihalashiga dalil bor. Deployment cookie, job failure va cancel kabi boundary holatlar runtime tasdiq kutmoqda. Dashboard, collection sharing/ACL, server export va global search implementatsiyasi bloklangan. Vizualizatsiya UI dastlabki tadqiqotga tayyor, persisted settings kelishuvi hali kerak.

## 20. Recommended Next Steps

1. Backend jamoasi bilan avval B01 va B02, so‘ng upload, auth va cancel qarorlarini commitga bog‘lab aniqlashtirish.
2. Phase 03 product/screen inventory’da ruxsatli va tasdiqlangan oqimlarni kataloglash, ochiq kontraktlarni alohida bog‘lash. §16 keyingi UI/UX research uchun kirish materiali.
3. Alohida tasdiqdan so‘ng runtime contract/deployment checks, keyin design va feature integration rejalashtiriladi. Phase 03 boshlanmadi.
