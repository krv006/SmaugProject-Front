# Smaug · Phase 03 · Reference index

13.12.2026 · [Tadqiqot va handoff](UI-UX-RESEARCH.md)

54 original rasm. V raqami doimiy ID. Birinchi havola lokal nusxa, ikkinchisi rasmiy sahifa, CDN esa original fayl. Metabase /latest/ hujjatlari o‘zgaruvchan. Rasmlardagi aniq build raqamlari tasdiqlanmadi. OFFICIAL_SCREENSHOT faqat ko‘rinayotgan holatga dalil. Purpose ustuni Smaug uchun talqin. Ko‘rinadigan qo‘shimcha mahsulot imkoniyatlari MVPga kirmaydi. V46 AVIF formatida. V27–28 avtomatik table detection talabi emas. V31 report filter qamroviga tegishli. V52–54 Smaug uchun kelajakdagi ACL holatlari.

## Ishlatilgan 25 manba

OFFICIAL_DOCUMENTATION, S0 mahsulot sahifasi. Hisobga faqat quyidagi takrorlanmas sahifalar kiritildi. CDN, kirish sahifalari va topilmagan materiallar qo‘shilmadi.

- M3 [Query Builder va preview](https://www.metabase.com/docs/latest/questions/query-builder/editor)
- M4 [SQL editor va tanlangan matn](https://www.metabase.com/docs/latest/questions/native-editor/writing-sql)
- M5 [Visualization](https://www.metabase.com/docs/latest/questions/visualizations/visualizing-results)
- M6 [Dashboard va Markdown](https://www.metabase.com/docs/latest/dashboards/introduction)
- M7 [Filter va mapping](https://www.metabase.com/docs/latest/dashboards/filters)
- A1 [Admin setup](https://www.metabase.com/docs/latest/configuring-metabase/setting-up-metabase)
- A2 [Ulanish va sync](https://www.metabase.com/docs/latest/databases/connecting)
- A3 [Collections](https://www.metabase.com/docs/latest/exploration-and-organization/collections)
- A4 [Data permissions](https://www.metabase.com/docs/latest/permissions/data)
- A5 [People va groups](https://www.metabase.com/docs/latest/people-and-groups/managing)
- A7 [CSV upload](https://www.metabase.com/docs/latest/databases/uploads)
- A9 [Navigation va browse](https://www.metabase.com/docs/latest/exploration-and-organization/exploration)
- T2 [Question lifecycle](https://www.metabase.com/docs/latest/questions/introduction)
- T4 [Typed filters](https://www.metabase.com/docs/latest/questions/query-builder/filters)
- T5 [Collection ACL](https://www.metabase.com/docs/latest/permissions/collections)
- S0 [Superset SQL Lab taqdimoti](https://superset.apache.org/)
- S2 [Superset Explore tutorial](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/)
- T1 [SQL Lab panel tuzilishi](https://superset.apache.org/developer-docs/extensions/extension-points/sqllab/)
- S3 [Redash schema va autocomplete](https://redash.io/help/user-guide/querying/writing-queries/)
- T0 [Linear search](https://linear.app/docs/search)
- S5 [Power BI report editor](https://learn.microsoft.com/en-us/power-bi/create-reports/service-the-report-editor-take-a-tour)
- S6 [Power BI conditional formatting](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-conditional-table-formatting)
- S11 [Power Query CSV](https://learn.microsoft.com/en-us/power-query/connectors/text-csv)
- S12 [Power Query Excel](https://learn.microsoft.com/en-us/power-query/connectors/excel)
- T9 [W3C dialog focus](https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/)

## Tekshiruv chegarasi

[Domo Support](https://domo-support.domo.com/) kompaniya domenini so‘radi. [Metabase demo](https://www.metabase.com/demo) sahifasida video tur ko‘rindi. Bu ikki havola LIVE_DEMO sifatida hisoblanmadi.

## R01 · app-shell

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V19 | Metabase | search | [metabase-search.png](references/01-app-shell/metabase-search.png) | [A9](https://www.metabase.com/docs/latest/exploration-and-organization/exploration) · [CDN](https://cdn.metabase.com/docs/b2d3cad19f08a1c71e551990ceb2b85b3aa1b97d2dfa7f8213f2f5e617ac3e67/search-results.png) | OFFICIAL_SCREENSHOT | Natija ro‘yxati va toraytirish paneli |
| V46 | Linear | quick-search | [linear-quick-search.avif](references/01-app-shell/linear-quick-search.avif) | [T0](https://linear.app/docs/search) · [CDN](https://webassets.linear.app/images/ornj730p/production/3079a62c088cf8b137d4d02c19a50f63780f26da-2108x1030.png?w=1440&q=95&auto=format&dpr=2) | OFFICIAL_SCREENSHOT | Qidiruvda ixcham ro‘yxat iyerarxiyasi |

## R02 · authentication

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V17 | Metabase | account | [metabase-account.png](references/02-authentication/metabase-account.png) | [A1](https://www.metabase.com/docs/latest/configuring-metabase/setting-up-metabase) · [CDN](https://cdn.metabase.com/docs/c4a6bb0e8056d5f18dd85b355ba4f10c135e673fee5760a56f8b4ee818cc9559/AccountSetup.png) | OFFICIAL_SCREENSHOT | Birinchi foydalanuvchi uchun qisqa forma |

## R03 · home

Home uchun mustaqil kadr yo‘q. [V21](references/13-collections/metabase-contents.png) va [V46](references/01-app-shell/linear-quick-search.avif) faqat tarkib va topish uchun.

## R04 · data-sources

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V18 | Metabase | connection | [metabase-connection.png](references/04-data-sources/metabase-connection.png) | [A1](https://www.metabase.com/docs/latest/configuring-metabase/setting-up-metabase) · [CDN](https://cdn.metabase.com/docs/b4d7d8fafe3d381390594e46e5ff0ebf5a1dbb930738effa159c0f957fa1409f/AddDatabaseInfo.png) | OFFICIAL_SCREENSHOT | Ulanish rekvizitlarini guruhlash |
| V37 | Superset | engine | [superset-engine.png](references/04-data-sources/superset-engine.png) | [S2](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/) · [CDN](https://superset.apache.org/img/tutorial/tutorial_02_select_database.png) | OFFICIAL_SCREENSHOT | Ulanishdan oldin engine tanlash |

## R05 · data-explorer

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V20 | Metabase | browse | [metabase-browse.png](references/05-data-explorer/metabase-browse.png) | [A9](https://www.metabase.com/docs/latest/exploration-and-organization/exploration) · [CDN](https://cdn.metabase.com/docs/24b4825dc66a30cce25e666d827b8db7b81917768df75b6b31c43d9391f55fb8/browse-data.png) | OFFICIAL_SCREENSHOT | Baza tanlashdan jadvalga o‘tish |
| V38 | Superset | table-picker | [superset-table-picker.png](references/05-data-explorer/superset-table-picker.png) | [S2](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/) · [CDN](https://superset.apache.org/img/tutorial/tutorial_09_add_new_table.png) | OFFICIAL_SCREENSHOT | Baza, schema va jadval ketma-ketligi |
| V39 | Superset | metadata | [superset-metadata.png](references/05-data-explorer/superset-metadata.png) | [S2](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/) · [CDN](https://superset.apache.org/img/tutorial/tutorial_column_properties.png) | OFFICIAL_SCREENSHOT | Ustun atributlarini jadvalda solishtirish |

## R06 · file-import

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V26 | Power Query | sheet-picker | [power-query-sheet-picker.png](references/06-file-import/power-query-sheet-picker.png) | [S12](https://learn.microsoft.com/en-us/power-query/connectors/excel) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/excel/desktop-navigator-view.png) | OFFICIAL_SCREENSHOT | Sheet va preview orasidagi bog‘lanish |
| V27 | Power Query | whole-sheet | [power-query-whole-sheet.png](references/06-file-import/power-query-whole-sheet.png) | [S12](https://learn.microsoft.com/en-us/power-query/connectors/excel) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/excel/entire-workbook-sheet.png) | OFFICIAL_SCREENSHOT | To‘liq sheetdagi ortiqcha bo‘sh joylar |
| V28 | Power Query | selected-table | [power-query-selected-table.png](references/06-file-import/power-query-selected-table.png) | [S12](https://learn.microsoft.com/en-us/power-query/connectors/excel) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/excel/table-three-only.png) | OFFICIAL_SCREENSHOT | Torroq tanlov natijasini solishtirish |
| V32 | Power Query | csv-preview | [power-query-csv-preview.png](references/06-file-import/power-query-csv-preview.png) | [S11](https://learn.microsoft.com/en-us/power-query/connectors/text-csv) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/text-csv/text-csv-navigator.png) | OFFICIAL_SCREENSHOT | Ajratgich bilan namunani birga tekshirish |
| V33 | Power Query | online-preview | [power-query-online-preview.png](references/06-file-import/power-query-online-preview.png) | [S11](https://learn.microsoft.com/en-us/power-query/connectors/text-csv) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/text-csv/csv-navigator-online.png) | OFFICIAL_SCREENSHOT | Keng ustunlar uchun preview maydoni |
| V34 | Power Query | encoding | [power-query-encoding.png](references/06-file-import/power-query-encoding.png) | [S11](https://learn.microsoft.com/en-us/power-query/connectors/text-csv) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/text-csv/text-file-origin-dropdown.png) | OFFICIAL_SCREENSHOT | Kodlash tanlovi va belgilarni tekshirish |
| V35 | Power Query | csv-settings | [power-query-csv-settings.png](references/06-file-import/power-query-csv-settings.png) | [S11](https://learn.microsoft.com/en-us/power-query/connectors/text-csv) · [CDN](https://learn.microsoft.com/en-us/power-query/connectors/media/text-csv/csv-edit-source.png) | OFFICIAL_SCREENSHOT | Fayl parametrlarini qayta ko‘rib chiqish |

## R07 · query-builder

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V01 | Metabase | notebook | [metabase-notebook.png](references/07-query-builder/metabase-notebook.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/da2ff2b73fcec58440d71b99b0af8ab0d075f214470eeca9f4b0ba815d5331ad/notebook-editor.png) | OFFICIAL_SCREENSHOT | Qadamlar tartibi va asosiy amal |
| V02 | Metabase | preview | [metabase-preview.png](references/07-query-builder/metabase-preview.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/c47029fc7e32917fc700ab774b3ec1d1d2b5e169e146b839f4f428baa71f187f/preview-table.png) | OFFICIAL_SCREENSHOT | Oraliq natijani draft yonida ko‘rsatish |
| V03 | Metabase | source-picker | [metabase-source-picker.png](references/07-query-builder/metabase-source-picker.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/ca2b2e6e566332d0e95b49044ca1349d431272924c85dd8266c2b3ca2de4e1be/data-picker.png) | OFFICIAL_SCREENSHOT | Manbani nom yoki papka orqali topish |
| V04 | Metabase | filter | [metabase-filter.png](references/07-query-builder/metabase-filter.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/f5443b8207cb2c7a7aa60a12127250682df8f58a1d63b4ada9d40cf8ec94a401/filter.png) | OFFICIAL_SCREENSHOT | Shartni bitta o‘qiladigan chipga yig‘ish |
| V05 | Metabase | summarize | [metabase-summarize.png](references/07-query-builder/metabase-summarize.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/8c643b2ef7801fb2ab69380904cd8b182598c6adbaffa674c4014f933283c27e/summarize.png) | OFFICIAL_SCREENSHOT | O‘lchov va guruhni ajratish |
| V06 | Metabase | sort | [metabase-sort.png](references/07-query-builder/metabase-sort.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/53638a213f3c83f63b70ddd9e75fd2b90b008e9d88c0c3b9922cd831a5697a52/sort-step.png) | OFFICIAL_SCREENSHOT | Saralash yo‘nalishi va ustunlar ustuvorligi |
| V47 | Metabase | generated-sql | [metabase-generated-sql.png](references/07-query-builder/metabase-generated-sql.png) | [M3](https://www.metabase.com/docs/latest/questions/query-builder/editor) · [CDN](https://cdn.metabase.com/docs/d24496adccb987e2e8eab6a314be7b96ece802a38cf23d089a962d182e4d6b51/view-the-sql.png) | OFFICIAL_SCREENSHOT | Vizual qadamlar bilan SQLni taqqoslash |

## R08 · sql-editor

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V07 | Metabase | sql-results | [metabase-sql-results.png](references/08-sql-editor/metabase-sql-results.png) | [M4](https://www.metabase.com/docs/latest/questions/native-editor/writing-sql) · [CDN](https://cdn.metabase.com/docs/eb4358dd64a92e38d8f05d0a8ef0a430eb5d619124d9a4b22c26c0feeb3520de/SQLInterface.png) | OFFICIAL_SCREENSHOT | Kod ostida bajarish natijasi |
| V08 | Metabase | sql-chart | [metabase-sql-chart.png](references/08-sql-editor/metabase-sql-chart.png) | [M5](https://www.metabase.com/docs/latest/questions/visualizations/visualizing-results) · [CDN](https://cdn.metabase.com/docs/d67b345168cf15764c6d9262b70eec859a76c692752619a6acf2672ba7435b43/visualize-native.png) | OFFICIAL_SCREENSHOT | SQL natijasidan chartga o‘tish |
| V36 | Redash | schema-browser | [redash-schema-browser.png](references/08-sql-editor/redash-schema-browser.png) | [S3](https://redash.io/help/user-guide/querying/writing-queries/) · [CDN](https://redash.io/assets/images/docs/gitbook/schema-browser.png) | OFFICIAL_SCREENSHOT | Ustunlarni SQL yonida topish |
| V50 | Metabase | native-editor | [metabase-native-editor.png](references/08-sql-editor/metabase-native-editor.png) | [T2](https://www.metabase.com/docs/latest/questions/introduction) · [CDN](https://cdn.metabase.com/docs/b39e95c1340957d8e8eb842f059ece013f949c2801b00753b3683ab4f7e41265/native-editor.png) | OFFICIAL_SCREENSHOT | SQL yozish maydonining ustuvorligi |

## R09 · visualization

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V09 | Metabase | chart-picker | [metabase-chart-picker.png](references/09-visualization/metabase-chart-picker.png) | [M5](https://www.metabase.com/docs/latest/questions/visualizations/visualizing-results) · [CDN](https://cdn.metabase.com/docs/783458f219b833aa50d52b4d9f02d3276805d80e6e10806761f50c69ccce227e/VisualizeChoices.png) | OFFICIAL_SCREENSHOT | Tur tanlashda natijani ko‘rinadigan saqlash |
| V10 | Metabase | chart-options | [metabase-chart-options.png](references/09-visualization/metabase-chart-options.png) | [M5](https://www.metabase.com/docs/latest/questions/visualizations/visualizing-results) · [CDN](https://cdn.metabase.com/docs/5aad10c499a6d51bbd35568a25cd6666030c491ca901e5230c90b9ca54115be1/viz-options.png) | OFFICIAL_SCREENSHOT | Sozlama va grafikni yonma-yon tekshirish |
| V29 | Power BI | report-canvas | [power-bi-report-canvas.png](references/09-visualization/power-bi-report-canvas.png) | [S5](https://learn.microsoft.com/en-us/power-bi/create-reports/service-the-report-editor-take-a-tour) · [CDN](https://learn.microsoft.com/en-us/power-bi/create-reports/media/service-the-report-editor-take-a-tour/power-bi-report-editor-overview-2.png) | OFFICIAL_SCREENSHOT | Chart va konfiguratsiya egallagan joy |
| V30 | Power BI | field-mapping | [power-bi-field-mapping.png](references/09-visualization/power-bi-field-mapping.png) | [S5](https://learn.microsoft.com/en-us/power-bi/create-reports/service-the-report-editor-take-a-tour) · [CDN](https://learn.microsoft.com/en-us/power-bi/create-reports/media/service-the-report-editor-take-a-tour/power-bi-report-editor-panes-2.png) | OFFICIAL_SCREENSHOT | Ustun va chart rollarini yonma-yon ko‘rish |
| V41 | Superset | explore | [superset-explore.jpg](references/09-visualization/superset-explore.jpg) | [S2](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/) · [CDN](https://superset.apache.org/img/tutorial/tutorial_explore_settings.jpg) | OFFICIAL_SCREENSHOT | Grafik bilan birga manba va sozlamalar zichligi |
| V42 | Power BI | rule | [power-bi-rule.png](references/09-visualization/power-bi-rule.png) | [S6](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-conditional-table-formatting) · [CDN](https://learn.microsoft.com/en-us/power-bi/create-reports/media/desktop-conditional-table-formatting/table-formatting-1-color-by-rules-if-value.png) | OFFICIAL_SCREENSHOT | Shart chegaralari va formatni juftlash |
| V43 | Power BI | rule-result | [power-bi-rule-result.png](references/09-visualization/power-bi-rule-result.png) | [S6](https://learn.microsoft.com/en-us/power-bi/create-reports/desktop-conditional-table-formatting) · [CDN](https://learn.microsoft.com/en-us/power-bi/create-reports/media/desktop-conditional-table-formatting/table-formatting-1-color-by-rules-table.png) | OFFICIAL_SCREENSHOT | Qoida natijasini qiymat bilan tekshirish |

## R10 · questions

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V14 | Metabase | explore-result | [metabase-explore-result.png](references/10-questions/metabase-explore-result.png) | [M4](https://www.metabase.com/docs/latest/questions/native-editor/writing-sql) · [CDN](https://cdn.metabase.com/docs/56ffd1039e9da1a22d36106afc5f348370ad21206061468819b74d72fb7ddd62/explore-results.png) | OFFICIAL_SCREENSHOT | Saqlangan natijadan keyingi tahlilga o‘tish |
| V40 | Superset | save-chart | [superset-save-chart.png](references/10-questions/superset-save-chart.png) | [S2](https://superset.apache.org/docs/using-superset/creating-your-first-dashboard/) · [CDN](https://superset.apache.org/img/tutorial/tutorial_save_slice.png) | OFFICIAL_SCREENSHOT | Nomlash va dashboardga qo‘shish qarori |
| V49 | Metabase | question | [metabase-question.png](references/10-questions/metabase-question.png) | [T2](https://www.metabase.com/docs/latest/questions/introduction) · [CDN](https://cdn.metabase.com/docs/3a572dd55d699b5ebe1c3ae5ea589f53d982863daf7f8724752e2cdf5628b4a5/question.png) | OFFICIAL_SCREENSHOT | Savol natijasi va sarlavha amallari |
| V51 | Metabase | info | [metabase-info.png](references/10-questions/metabase-info.png) | [T2](https://www.metabase.com/docs/latest/questions/introduction) · [CDN](https://cdn.metabase.com/docs/19eee8d96a71091c516559695bbc846354c17ee903fc976037024c7d79881752/info-sidesheet.png) | OFFICIAL_SCREENSHOT | Metadata uchun alohida yon panel |

## R11 · dashboard-builder

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V12 | Metabase | filter-location | [metabase-filter-location.png](references/11-dashboard-builder/metabase-filter-location.png) | [M7](https://www.metabase.com/docs/latest/dashboards/filters) · [CDN](https://cdn.metabase.com/docs/edaa24453eb351d54dfabb6ac866b6bd8a5a38341669386cbc674d06331f8a0b/filter-location.png) | OFFICIAL_SCREENSHOT | Filter qamrovini joylashuv orqali tushuntirish |
| V13 | Metabase | card-binding | [metabase-card-binding.png](references/11-dashboard-builder/metabase-card-binding.png) | [M7](https://www.metabase.com/docs/latest/dashboards/filters) · [CDN](https://cdn.metabase.com/docs/4bb445072e58027d388d77af8b7a83d7a28dd71d50d077887a4ca339b264b98a/wiring-cards.png) | OFFICIAL_SCREENSHOT | Kartada ustun tanlash va yon panel |
| V23 | Metabase | markdown | [metabase-markdown.png](references/11-dashboard-builder/metabase-markdown.png) | [M6](https://www.metabase.com/docs/latest/dashboards/introduction) · [CDN](https://cdn.metabase.com/docs/86e69fa9d468734d872808d2981c6330cad6e7721e049265017e49c3b9618e67/markdown.png) | OFFICIAL_SCREENSHOT | Matnni karta ichida yozish |
| V24 | Metabase | add-text | [metabase-add-text.png](references/11-dashboard-builder/metabase-add-text.png) | [M6](https://www.metabase.com/docs/latest/dashboards/introduction) · [CDN](https://cdn.metabase.com/docs/b3d625ec2245f78293b4630aac524d883ebf85566fd0e3d4e457462bb7d1e36a/text-card-button.png) | OFFICIAL_SCREENSHOT | Toolbar orqali izoh qo‘shish |
| V25 | Metabase | rendered-text | [metabase-rendered-text.png](references/11-dashboard-builder/metabase-rendered-text.png) | [M6](https://www.metabase.com/docs/latest/dashboards/introduction) · [CDN](https://cdn.metabase.com/docs/90758fd2f201400651338669ee302e8d9049473fa7ed424c33c985e8d8c39eb3/result.png) | OFFICIAL_SCREENSHOT | Tahrirdan keyin matnni tekshirish |

## R12 · dashboard-viewer

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V11 | Metabase | filters | [metabase-filters.png](references/12-dashboard-viewer/metabase-filters.png) | [M7](https://www.metabase.com/docs/latest/dashboards/filters) · [CDN](https://cdn.metabase.com/docs/15fcfe7968b241ce69109f6aa5025da9415123eb380f1454897069bb4f6445bd/filters.png) | OFFICIAL_SCREENSHOT | Bir necha kartaga umumiy tanlov |
| V15 | Metabase | apply | [metabase-apply.png](references/12-dashboard-viewer/metabase-apply.png) | [M7](https://www.metabase.com/docs/latest/dashboards/filters) · [CDN](https://cdn.metabase.com/docs/5a867c33f90762f4159fd7f84528e0b4106d5143bef710cdea38de8a13004ced/apply-button.png) | OFFICIAL_SCREENSHOT | O‘zgarishlarni birga qo‘llash |
| V16 | Metabase | date-chip | [metabase-date-chip.png](references/12-dashboard-viewer/metabase-date-chip.png) | [M7](https://www.metabase.com/docs/latest/dashboards/filters) · [CDN](https://cdn.metabase.com/docs/61b2d9ae4e53601df34ff92753cefb3de0d6aecb03711690cef178acd954bd50/use-filter.png) | OFFICIAL_SCREENSHOT | Sana oralig‘ini tozalash |
| V22 | Metabase | overview | [metabase-overview.png](references/12-dashboard-viewer/metabase-overview.png) | [M6](https://www.metabase.com/docs/latest/dashboards/introduction) · [CDN](https://cdn.metabase.com/docs/7878a860dac07739d575629c96f8220fbbd4161c5dd48c92f854cc42fce99f3a/interactive-dashboard.png) | OFFICIAL_SCREENSHOT | KPI va trendlarni bir qarashda o‘qish |
| V31 | Power BI | filter-scope | [power-bi-filter-scope.png](references/12-dashboard-viewer/power-bi-filter-scope.png) | [S5](https://learn.microsoft.com/en-us/power-bi/create-reports/service-the-report-editor-take-a-tour) · [CDN](https://learn.microsoft.com/en-us/power-bi/create-reports/media/service-the-report-editor-take-a-tour/power-bi-filters-pane-2.png) | OFFICIAL_SCREENSHOT | Filtr qamrovini farqlash |

## R13 · collections

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V21 | Metabase | contents | [metabase-contents.png](references/13-collections/metabase-contents.png) | [A9](https://www.metabase.com/docs/latest/exploration-and-organization/exploration) · [CDN](https://cdn.metabase.com/docs/3b004c30c3cce03c4147851f6cfc073d8e05a99511739c7b2c5228e201107ff3/collection-detail.png) | OFFICIAL_SCREENSHOT | Papka konteksti va tarkib jadvali |
| V48 | Metabase | new-collection | [metabase-new-collection.png](references/13-collections/metabase-new-collection.png) | [A3](https://www.metabase.com/docs/latest/exploration-and-organization/collections) · [CDN](https://cdn.metabase.com/docs/194ee5b11f346fe34a82415a97dbbca131a7c75e8d6a406b201a8faad7d28efa/create-new-collection.png) | OFFICIAL_SCREENSHOT | Yangi papka amalini daraxtga yaqin qo‘yish |

## R14 · administration

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V44 | Metabase | people | [metabase-people.png](references/14-administration/metabase-people.png) | [A5](https://www.metabase.com/docs/latest/people-and-groups/managing) · [CDN](https://cdn.metabase.com/docs/8e1be1c6c02f32263455eefc4de64b16ccbf645ed4f5108da076b4a3018ea284/AdminBar.png) | OFFICIAL_SCREENSHOT | Foydalanuvchilar va boshqaruv navigatsiyasi |
| V45 | Metabase | groups | [metabase-groups.png](references/14-administration/metabase-groups.png) | [A5](https://www.metabase.com/docs/latest/people-and-groups/managing) · [CDN](https://cdn.metabase.com/docs/5166681e64fe335ec553bc65067846539f2e7a8474ec061f42f404381d189066/groups.png) | OFFICIAL_SCREENSHOT | Guruh va a’zolar sonini ko‘rish |
| V52 | Metabase | collection-access | [metabase-collection-access.png](references/14-administration/metabase-collection-access.png) | [T5](https://www.metabase.com/docs/latest/permissions/collections) · [CDN](https://cdn.metabase.com/docs/f4e14181197bc55d862b0e265cb9bd3c40d5888ffb9ea23e3167ef2ee8eb102f/collection-permissions.png) | OFFICIAL_SCREENSHOT | Guruh bo‘yicha collection huquqlarini solishtirish |
| V54 | Metabase | collection-tree | [metabase-collection-tree.png](references/14-administration/metabase-collection-tree.png) | [T5](https://www.metabase.com/docs/latest/permissions/collections) · [CDN](https://cdn.metabase.com/docs/7644ba6e4ec0e483351c4261f83298e7c68f7490760aac6a4e192d5092babe5f/admin-panel-collections.png) | OFFICIAL_SCREENSHOT | ACL tahririda papka konteksti |

## R15 · shared-patterns

| ID | Product | Interface | Local file | Source URL | Evidence | Purpose |
|---|---|---|---|---|---|---|
| V53 | Metabase | denied-card | [metabase-denied-card.png](references/15-shared-patterns/metabase-denied-card.png) | [T5](https://www.metabase.com/docs/latest/permissions/collections) · [CDN](https://cdn.metabase.com/docs/8f81390dfee3b54f788f99bebf73b77f17da95e94db9dcc7c31122bf5bf1ed03/dashboard-no-permissions.png) | OFFICIAL_SCREENSHOT | Bir kartada ruxsat yo‘qligini ajratish |
