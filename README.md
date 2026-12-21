# 中壢龍天宮官方網站

中壢龍天宮官方網站的靜態網頁原始碼，提供宮廟沿革、公告、年度法會與進香資訊，以及線上報名入口。

- 正式網站：<https://longtiangong.github.io/homepage/>
- 宮址：桃園市中壢區月眉里圓光路一段582巷38號
- 電話：03-498-7977

## 網站功能

- 首頁列出年度法會、進香與友宮拜訪活動，並依日期顯示最近的公告。
- 提供祭改、點燈、補運補財庫、普度與進香等活動報名頁。
- 提供宮廟沿革、最新消息、管委會及值年人員等資訊頁。
- 首頁連結至農民曆、社群媒體、地圖導航、電話及行政系統等外部服務。
- 報名頁使用 JavaScript 呼叫 Google Apps Script 網頁應用程式處理資料；相關服務須另外維護及部署。

## 技術與預覽

網站以 HTML、CSS 與原生 JavaScript 製作，沒有前端套件或建置流程。共用樣式位於 `style.css`，部分頁面另有自己的內嵌樣式與腳本。

在專案根目錄執行以下指令，可於本機預覽：

```bash
python3 -m http.server 8000
```

接著開啟 <http://localhost:8000/>。使用本機伺服器預覽可避免部分瀏覽器對本機檔案的限制；報名資料送出仍需仰賴已部署的 Apps Script 服務。

## 頁面與檔案

### 首頁及資訊頁

| 檔案 | 內容 | Google Sheet |
| --- | --- |
| `index.html` | 首頁、年度活動列表、近期活動公告、聯絡方式與主要導覽 |
| `Yange.html` | 龍天宮沿革 |
| `New_News.html` | 宮內公告與友宮拜訪消息 |
| `Committee.html` | 管理委員會名單 |
| `YearLeaders.html` | 值年爐主、副爐主及頭家 |
| `Join.html` | 社群與 LINE 聯絡方式；目前首頁導覽中的連結已停用 |
| `FoundingDeities.html` | 開基神明資訊；目前未連結於首頁 |
| `OilLamp.html` | 油燈介紹；目前未連結於首頁 |
| `InternalAffairs.html` | 宮內業務及庫存管理系統連結；目前未連結於首頁 | 行政系統密碼及AdminPortal |

### 活動報名頁

| 檔案 | 活動 |
| --- | --- |
| `1Jigai.html` | 祭改 |
| `2Guangming.html` | 光明燈、太歲與平安年斗 |
| `3Jinxiang_South.html` | 南巡進香 |
| `4Shendanfamily.html` | 三月聖誕全家補運及補財庫 |
| `5Shendan_June.html` | 六月聖誕補運及補財庫 |
| `6Pudu.html` | 七月普度 |
| `7Jinxiang_North.html` | 北巡進香 |
| `8Shendan_September.html` | 九月聖誕補運及補財庫 |

### 對應GAS和Google Sheet檔案

| 檔案 | 活動 |`GAS.gs` | Google Sheet |
| --- | --- | --- | --- | 
| `1Jigai.html` | 祭改 | `Jigaisu.gs` | Jigai祭改報名表 |
| `2Guangming.html` | 光明燈、太歲與平安年斗 | `GMTSND.gs` | Guangming光明燈太歲年斗報名表 |
| `3Jinxiang_South.html` | 南巡進香 | `JinxiangSN.gs` | Jinxiang進香報名表 |
| `4Shendanfamily.html` | 三月聖誕全家補運及補財庫 | `Shendanfamily.gs` | Shendan三月全家補運補財庫報名表 |
| `5Shendan_June.html` | 六月聖誕補運及補財庫 | `ShendanJunSep.gs` | Shendan個人補運補財庫報名表 |
| `6Pudu.html` | 七月普度 | `Pudu.gs` | Pudu普度報名表 |
| `7Jinxiang_North.html` | 北巡進香 | `JinxiangSN.gs` | Jinxiang進香報名表 |
| `8Shendan_September.html` | 九月聖誕補運及補財庫 | `ShendanJunSep.gs` | Shendan個人補運補財庫報名表 |

### 其他檔案

| 檔案／目錄 | 用途 |
| --- | --- |
| `style.css` | 共用樣式 |
| `logo.jpg`、`bg43.jpg`、`background.png`、`bg.png` | 網站圖像素材 |
| `LTG_Homepage_QR code.png` | 網站 QR Code 圖檔 |
| `Homepage製作.xlsx` | 網站製作相關工作簿 |
| `google63ec8d5fb259da75.html` | Google 網站驗證檔，請保留 |
| `Obsolete_2Guangming copy.html` | 舊版光明燈報名頁備份，不是首頁使用的正式頁面 |
| `apps-script/` | 行政系統登入入口的 Apps Script 程式及部署說明 |

## 維護與部署

網站為靜態檔案，可透過 GitHub Pages 發佈。請在 GitHub Pages 設定中選擇存放網站根目錄的來源分支與根目錄，並確認 `index.html` 位於發佈根目錄。HTML 頁面使用相對路徑連結，請保留頁面與共用素材的檔名及目錄結構。

更新年度活動時，請一併檢查：

1. `index.html` 的活動清單及 JavaScript 近期公告資料。
2. 對應報名頁的年度、活動日期、項目與金額。
3. `New_News.html` 的最新公告，以及必要時的值年人員資訊。
4. 所有頁面連結、圖片路徑及報名服務的 Apps Script 部署狀態。

## Apps Script 行政入口

`apps-script/README.md` 說明行政入口的部署方式及限制。入口以 Apps Script 驗證管理密碼後顯示行政系統連結；登入只保護入口頁面，並不會限制連結目標服務本身的直接存取。

修改 `apps-script/AdminPortal.html` 後，還必須將變更同步至 Google Apps Script 專案中的 `AdminPortal` HTML 檔案，並依 Apps Script 部署流程更新網頁應用程式；只修改此儲存庫中的檔案不會自動更新已部署入口。管理密碼應設定在 Apps Script 指令碼屬性中，切勿提交密碼或其他私密憑證。

## 祭改報名、收入表與收據整合

`1Jigai.html` 會使用 `Jigaisu.gs` 查詢信徒地址與祭改金額，送出時寫入原本綁定試算表的「祭改」工作表及收入表，並建立收據 PDF/連結。收據 PDF 為 A5 直式「收執聯／存根聯」上下雙聯，含 QR Code、收訖欄及龍天宮印章；收據編號採每日三碼流水號（如 `LTG-20261208-001`，每日由 `001` 起，最多 `999` 筆）。部署前請將 `Jigaisu.gs` 同步到原祭改 Apps Script 專案，並在 Apps Script「專案設定 → 指令碼屬性」設定以下屬性；屬性值只放在 Apps Script，不要提交至 Git 或寫入 HTML：

| 指令碼屬性 | 用途 |
| --- | --- |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_2026_JIGAI_ID` | 2026 年祭改歷史資料試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |
| `GAS_WEB_APP_URL` | 此 Apps Script 網頁應用程式 `/exec` 網址 |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |

若試算表含多個分頁，可另外設定 `SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB`、`SHEET_2026_JIGAI_TAB` 指定分頁名稱；未設定時收入表使用作用中的分頁，其餘資料表優先使用上述預設分頁名稱，找不到時才使用作用中的分頁。

試算表欄位與工作表需求：

- 原祭改 Apps Script 必須有「祭改」工作表；此頁沿用原本寫入欄位：時間、聯絡人、電話、祭改內容、新增/更新內容、總金額。
- 收入表目標工作表的第一列需依序為：`收據編號、開立時間、姓名、地址、辦理項目、科目、規格、金額(元)、選項人數、系統備註、經手人備註、PDF連結、收入日期、經手人`。若工作表有標題，程式會核對欄位後才寫入。祭改與南北巡進香報名新增收入記錄時，「經手人備註」初始為「未收」；確認收款後再更新狀態。
- 收入科目金額工作表需有 `科目、規格、金額(元)` 標題，並有「祭改／祭改」項目；報名頁顯示金額及後端計算都以此表為準。
- 信徒資料表使用「信徒資料總表」工作表（若不存在則使用目前作用中的工作表）；A 欄為手機、D 欄為姓名，地址欄標題需為「地址」或「住址」。地址查詢會用姓名與手機比對。
- 2026 歷史表使用「2026年正月祭改」工作表（若不存在則使用目前作用中的工作表）；依 B 欄地址、D 欄姓名作為同手機家庭的歷史地址備援。

請確認 Apps Script 執行身分有上述試算表的讀寫權限及 PDF 資料夾的建立檔案權限，再部署為網頁應用程式並更新 `/exec` 部署版本。`GAS_WEB_APP_URL` 也必須與 `1Jigai.html` 內的 `GAS_WEB_APP_URL` 完全相同；若部署網址改變，兩處都要更新。收據 PDF 目前設定為「知道連結的任何人可檢視」，因 QR/收據連結需能由信徒開啟；PDF 含姓名與地址，若不接受此存取方式，請先勿啟用，改採登入或其他受限收據交付方式。

地址查詢是提供靜態報名頁使用的公開端點，以姓名及手機精確比對後回傳地址；知道兩項資料的人可直接呼叫此端點。若此存取模型不符合信徒資料的隱私要求，請勿部署公開報名頁，應先改成具登入/驗證的後端查詢。

祭改頁會在送出按鈕的同步點擊期間先開啟暫存分頁，待 GAS 確認資料寫入成功後，再將該分頁導向官方 LINE OA 預填訊息；等待期間顯示手機自適應的大字脈動提示（支援減少動態效果設定），原頁按鈕會顯示「報名已成功，請回首頁」。若瀏覽器封鎖彈出視窗，需允許此網站開啟彈出視窗後再送出。使用者仍需在 LINE 中確認傳送，這不是伺服器直接推播；電腦或手機是否能進一步開啟 LINE App，取決於裝置及瀏覽器的連結處理設定。此頁不會把 Google Sheet ID、Telegram token 或 API key 放入瀏覽器；`receipt.py` 既有的 Streamlit secrets/API 設定仍由該服務自行使用。

LINE和TELEGRAM傳送部份移除收據 QR Code 連結但保留收據 PDF連結

> **⚠️ 注意（祭改收據 QR Code）：** 掃描收據 PDF 上的 QR Code 會先進入 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器封鎖自動轉址，請點「請點此查看 PDF」連結。修改 GAS 後須同步至原 Apps Script 專案並更新 `/exec` 部署版本。

## 南巡／北巡進香報名、收入表與收據整合

`3Jinxiang_South.html` 與 `7Jinxiang_North.html` 共用 `GAS/JinxiangSN.gs`。
送出時會依南巡／北巡類別寫入對應進香工作表及收入表，建立收據編號與 A5 雙聯 PDF，
並在 LINE 訊息與 Telegram 通知中附上收據編號及收據 PDF 連結，不附 QR Code 連結。
南巡與北巡頁會在送出按鈕的同步點擊期間先開啟暫存分頁，待 GAS 確認報名成功後再將該分頁導向官方 LINE OA 預填訊息；等待期間顯示手機自適應的大字脈動提示（支援減少動態效果設定），原頁送出按鈕會顯示「報名已成功，請回首頁」。若瀏覽器封鎖彈出視窗，需允許此網站開啟彈出視窗後再送出。此作法可提高瀏覽器交接至 LINE 的成功率，但無法保證自動開啟 LINE App；LINE 訊息仍須由使用者確認傳送。

部署前請將 `GAS/JinxiangSN.gs` 同步至共用進香 Apps Script 專案，並在
Apps Script「專案設定 → 指令碼屬性」設定：

| 指令碼屬性 | 用途 |
| --- | --- |
| `GAS_WEB_APP_URL_JINXIANG` | 此進香 Apps Script 的 `/exec` 網址 |
| `GAS_API_KEY` | API 金鑰保留設定；進香網頁公開報名端點不會將金鑰放入瀏覽器 |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_SOUTH_JINXIANG_ID` | 南巡進香報名試算表 ID |
| `SHEET_NORTH_JINXIANG_ID` | 北巡進香報名試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |

首次啟用 PDF 產生前，請在 Apps Script 編輯器選取 `authorizeJinxiangDriveAccess` 並按「執行」，以部署帳號完成 Google Drive 建立檔案授權。此檢查會在指定資料夾建立一個測試檔並立即移至垃圾桶。網頁應用程式部署設定需選擇「以我執行」，讓報名者不必自行授權 Drive。

可選分頁名稱屬性：
`SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB`、
`SHEET_SOUTH_JINXIANG_TAB`、`SHEET_NORTH_JINXIANG_TAB`。

收入科目金額工作表需包含科目、規格及金額欄位。程式會依據「南巡」或「北巡」及「進香」字樣辨識對應列，收入表及收據沿用該列的科目與規格。建議使用：

- 科目：`進香`，規格：`南巡進香`，金額：`2500`
- 科目：`進香`，規格：`北巡進香`，金額：`1500`

南北巡報名試算表可分別使用「南巡進香」及「北巡進香」分頁；若未設定分頁名稱，
程式會優先使用對應預設分頁，找不到時使用作用中的分頁。但保留收據 PDF連結

> **⚠️ 注意（南巡／北巡收據 QR Code）：** 掃描收據 PDF 上的 QR Code 會先進入 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器封鎖自動轉址，請點「請點此查看 PDF」連結。修改 GAS 後須同步至共用 Apps Script 專案並更新 `/exec` 部署版本。

## 七月普度報名、收入表與收據整合

`6Pudu.html` 使用 `GAS/Pudu.gs`。Apps Script 專案需綁定原普度報名試算表，並包含「七月普度」工作表；送出後會同時寫入該表與收入表，建立每日流水號收據及 A5 直式「收執聯／存根聯」PDF，兩聯均含可開啟收據 PDF 的 QR Code。LINE 訊息與 Telegram 通知附收據編號及 PDF 連結，不附 QR Code 連結；LINE 訊息仍須由報名者確認傳送。

部署前，請將 `GAS/Pudu.gs` 同步至普度 Apps Script 專案，在「專案設定 → 指令碼屬性」設定下列值。屬性值勿提交至 Git 或寫入 HTML：

| 指令碼屬性 | 用途 |
| --- | --- |
| `GAS_WEB_APP_URL_PUDU` | 普度 Apps Script 的 `/exec` 網址 |
| `GAS_API_KEY` | 依需求保存在指令碼屬性；目前公開報名流程不使用此金鑰驗證請求，勿放入 HTML |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |

`6Pudu.html` 是靜態頁面，無法直接讀取 Apps Script 指令碼屬性；頁面中的 `GAS_WEB_APP_URL_PUDU` 網址必須與上方屬性一致。收入科目金額工作表需有 `科目、規格、金額(元)` 標題列及以下資料列，報名頁顯示金額與後端驗證均以此表為準：

- 科目：`普度`，規格：`七月普度`，金額：`800`

普度表需有「七月普度」工作表，欄位為時間、聯絡人、電話、普度、新增/更新、總金額。收入表需使用既有收據系統欄位順序：`收據編號、開立時間、姓名、地址、辦理項目、科目、規格、金額(元)、選項人數、系統備註、經手人備註、PDF連結、收入日期、經手人`；初始經手人備註為「未收」。信徒資料總表使用 A 欄手機、D 欄姓名，並有「地址」或「住址」標題；報名頁依姓名及手機精確比對後查址，也可手動填寫。公開地址查詢端點會回傳符合姓名及手機的地址，知道這兩項資料的人可直接查詢，部署前請確認此存取方式符合信徒資料的隱私需求。

可選分頁名稱屬性：`SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB`。
首次建立 PDF 前，在 Apps Script 編輯器以部署帳號執行 `authorizePuduDriveAccess` 以授予 Drive 建立檔案權限；網頁應用程式部署時選「以我執行」。PDF 設為「知道連結的任何人可檢視」，內容含姓名與地址，請確認接受此存取方式。

普度頁會在送出按鈕的同步點擊期間先開啟暫存分頁，待 GAS 確認資料寫入成功後再導向官方 LINE OA 預填訊息；等待期間顯示手機自適應的大字脈動提示（支援減少動態效果設定）。若瀏覽器封鎖彈出視窗，需允許後重送。此作法不保證每台裝置都會自動開啟 LINE App。

> **⚠️ 注意（普度收據 QR Code）：** 掃描收據 PDF 上的 QR Code 會先進入 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器封鎖自動轉址，請點「請點此查看 PDF」連結。修改 GAS 後須同步至普度 Apps Script 專案並更新 `/exec` 部署版本。

## 正月光明燈、太歲、五大主斗與平安年斗報名、收入表與收據整合

`2Guangming.html` 使用原有綁定試算表的 `GAS/GMTSND.gs`。報名會保留原「光明燈太歲年斗」工作表及欄位順序，並新增收入表紀錄、每日流水號收據及 A5 直式「收執聯／存根聯」PDF，兩聯都含可開啟 PDF 的 QR Code。報名確認成功後才會導向官方 LINE 預填訊息；Telegram 通知狀態也會明確回報。

部署時請**更新既有 Apps Script 專案中的 `GMTSND.gs` 原檔內容，不要另建替代 `.gs` 檔案**；專案須綁定原報名試算表，並保留「光明燈太歲年斗」工作表。於 Apps Script「專案設定 → 指令碼屬性」設定下列值，實際 ID 與憑證只放在 Apps Script，不要提交至 Git：

| 指令碼屬性 | 用途 |
| --- | --- |
| `GAS_WEB_APP_URL_GM_TS_ND` | 正月光明燈 Apps Script 的 `/exec` 網址 |
| `GAS_API_KEY` | 可保存在指令碼屬性；此公開報名流程不以此金鑰驗證請求，也不會傳至瀏覽器 |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |

若試算表含多個分頁，可設定 `SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB` 指定分頁名稱；未設定時收入表使用作用中的分頁，其餘分頁優先使用「收入科目金額」、「信徒資料總表」，找不到時才使用作用中的分頁。

收入科目金額工作表需有 `科目、規格、金額(元)` 標題列及以下資料列。報名頁顯示金額、GAS 後端驗證金額及收據金額均依此表計算：

| 科目 | 規格 | 金額 |
| --- | --- | ---: |
| 光明燈 | 300元 | 300 |
| 光明燈 | 500元 | 500 |
| 光明燈 | 寵物平安燈 | 300 |
| 太歲 | 300元 | 300 |
| 太歲 | 500元 | 500 |
| 五大主斗 | 大上帝 | 0 或留白 |
| 五大主斗 | 二上帝 | 0 或留白 |
| 五大主斗 | 中殿 | 0 或留白 |
| 五大主斗 | 天上聖母 | 0 或留白 |
| 五大主斗 | 財神爺 | 0 或留白 |
| 年斗 | 1000元 | 1000 |
| 年斗 | 3000元 | 3000 |
| 年斗 | 5000元 | 5000 |
| 年斗 | 6000元 | 6000 |

五大主斗目前依指定資料以零元計算；若廟方日後設定金額，請更新科目表，報名頁與 GAS 會自動採用新金額。收入表需使用既有收據系統欄位順序：`收據編號、開立時間、姓名、地址、辦理項目、科目、規格、金額(元)、選項人數、系統備註、經手人備註、PDF連結、收入日期、經手人`。報名工作表沿用既有欄位：`時間、聯絡人、電話、光明燈、光明燈_500元、太歲、太歲_500元、寵物平安燈、五大主斗、平安主斗陸仟、平安主斗伍仟、平安主斗參仟、平安主斗壹仟、新增/更新、總金額`。

收入表與收據會依「科目＋規格」彙總選項人數，並以換行對應科目、規格及人數；「系統備註」逐項列出各組人數及金額，例如 `光明燈500元人數8人金額為4,000元`。收據金額仍為整筆報名總額，個別參加者資料則列在收據 PDF 的「詳細內容」。

部署前，請在 Apps Script 編輯器以部署帳號執行 `authorizeGmTsNdDriveAccess`，授予指定 PDF 資料夾建立檔案權限；網頁應用程式部署選「以我執行」，並更新 `/exec` 部署版本。`GAS_WEB_APP_URL_GM_TS_ND` 指令碼屬性需與 `2Guangming.html` 內的網址完全相同。若 Telegram 屬性尚未設定或發送失敗，報名及收據仍會完成，但頁面會告知通知未成功。

送出後，報名頁會透過送出識別碼確認 GAS 的處理結果。若頁面顯示「報名未確認成功」但報名表或收入表已新增資料，請先核對兩張表及收據，勿直接重送，以免重複建立報名；確認已將修正同步到既有 Apps Script 專案並更新 `/exec` 部署版本後，再進行後續測試。

> **⚠️ 注意（光明燈地址查詢、報名與收據）：** 地址查詢是公開報名頁可呼叫的端點，會以姓名及手機精確比對信徒資料總表並回傳地址；知道這兩項資料的人可直接查詢，請先確認此隱私風險符合廟方要求。收據 PDF 設為「知道連結的任何人可檢視」，且含姓名與地址，請確認接受此存取方式。`GAS_API_KEY` 不會傳給瀏覽器，也不會驗證公開報名端點，不能視為存取控制。選擇五大主斗時，LINE 預填訊息與 Telegram 通知都會在五大主斗項目後加註「(此次金額未計算，詳細請洽宮𥚃確認)」，表示此項不計入本次總額，實際金額請洽宮方確認。送出時需允許瀏覽器開啟暫存分頁；GAS 確認報名及收據成功後才會導向 LINE，LINE 訊息仍須由報名者確認傳送。

> **⚠️ 注意（光明燈收據 QR Code）：** 掃描收據 PDF 上的 QR Code 會先進入 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器封鎖自動轉址，請點「請點此查看 PDF」連結。修改 GAS 後須同步至原 Apps Script 專案並更新 `/exec` 部署版本。

## 三月聖誕全家補運報名、收入表與收據整合

`4Shendanfamily.html` 使用既有的 `GAS/Shendanfamily.gs`，提交後會寫入原本綁定試算表的「三月聖誕全家補運」工作表及收入表，並產生每日流水號收據與 A5 直式「收執聯／存根聯」PDF。PDF 兩聯皆含可開啟 PDF 的 QR Code；收入表保存 PDF 連結。LINE 訊息與 Telegram 通知附收據編號及 PDF 連結，不附 QR Code 連結。

部署前，請用此處更新後的 `GAS/Shendanfamily.gs` **取代原 Apps Script 專案中同名檔案的內容**，不要把它另加成新 `.gs` 檔案；同一 Apps Script 專案只能保留一組 `doGet`／`doPost` 入口。再於「專案設定 → 指令碼屬性」設定下列值。屬性值勿提交至 Git 或寫入 HTML：

| 指令碼屬性 | 用途 |
| --- | --- |
| `GAS_WEB_APP_URL_BYBCK_MARCH` | 三月聖誕 Apps Script 的 `/exec` 網址 |
| `GAS_API_KEY` | 存放 API 金鑰；目前公開報名端點不以此金鑰驗證請求，也不會傳至瀏覽器 |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |

`4Shendanfamily.html` 是靜態頁面，無法直接讀取 Apps Script 指令碼屬性；頁面中的 `GAS_WEB_APP_URL_BYBCK_MARCH` 網址必須與指令碼屬性完全相同。報名金額由收入科目金額工作表讀取並由 GAS 再驗證，工作表需有 `科目、規格、金額(元)` 標題列及以下資料列：

- 科目：`補運`，規格：`三月補運`，金額：`1500`
- 科目：`補財庫`，規格：`三月補財庫`，金額：`300`

三月聖誕報名表需有「三月聖誕全家補運」工作表，欄位為時間、聯絡人、電話、全家補運、補財庫、新增/更新、總金額。收入表需使用既有收據系統欄位順序：`收據編號、開立時間、姓名、地址、辦理項目、科目、規格、金額(元)、選項人數、系統備註、經手人備註、PDF連結、收入日期、經手人`；初始經手人備註為「未收」。同一筆報名會合併寫成一張收入收據，科目、規格及各組選項人數依補運／補財庫項目以換行分列；「系統備註」逐組列出人數及金額，整筆金額仍列於「金額(元)」，參加者資料保留在收據 PDF 的「詳細內容」。

信徒資料總表使用 A 欄手機、D 欄姓名，並須有「地址」或「住址」標題；報名頁以姓名及手機精確比對後帶入地址，也可手動修改。此地址查詢端點供公開報名頁使用，知道姓名及手機的人可直接查詢地址，部署前請確認此存取方式符合信徒資料隱私要求。此公開報名端點不使用 `GAS_API_KEY` 驗證，金鑰不會放入 HTML 或傳給瀏覽器；請勿把金鑰當作公開端點的存取控制。

可選分頁名稱屬性：`SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB`。首次建立 PDF 前，在 Apps Script 編輯器以部署帳號執行 `authorizeMarchDriveAccess` 以授予 Drive 建立檔案權限；網頁應用程式部署時選「以我執行」。PDF 設為「知道連結的任何人可檢視」，內容含姓名及地址，請確認接受此存取方式。報名送出後先由 GAS 確認工作表與收據成功建立，再開啟官方 LINE 預填訊息；LINE 訊息仍須由報名者確認傳送。若頁面顯示未確認成功但報名表或收入表已有資料，請先核對資料及收據、勿直接重送，以免重複建立報名。

> **⚠️ 注意（三月聖誕報名與 LINE）：** 三月聖誕採用祭改頁（`1Jigai.html`）相同的流程，手機與網頁版都會在送出時立即開啟暫存分頁，顯示 24px 至 36px 的自適應大字及輕微脈動等待提示（尊重系統的「減少動態效果」設定）；GAS 確認成功後，該分頁再導向 LINE 預填訊息，原報名頁的按鈕會顯示「報名已成功，請回首頁」。若瀏覽器封鎖彈出視窗，需允許此網站開啟彈出視窗後再送出；彈窗被封鎖時不會提交報名。LINE App 是否自動開啟取決於裝置及瀏覽器設定，訊息仍須由報名者確認傳送。

> **⚠️ 注意（三月聖誕收據 QR Code）：** 掃描收據 PDF 上的 QR Code 會先進入 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器封鎖自動轉址，請點「請點此查看 PDF」連結。修改 GAS 後須同步至三月聖誕 Apps Script 專案並更新 `/exec` 部署版本。

## 六月、九月聖誕報名、收入表與收據整合

`5Shendan_June.html` 與 `8Shendan_September.html` 共用既有 `GAS/ShendanJunSep.gs`，以報名月份分別寫入 `SHEET_JUNE_SHENDAN_ID`、`SHEET_SEPTEMBER_SHENDAN_ID` 指定的試算表及其「六月聖誕」／「九月聖誕」工作表。每筆報名依參加者人數和收入科目表金額計算，寫入收入表、建立每日流水號收據及 A5 直式收執聯／存根聯 PDF；PDF 含 QR Code，可開啟該收據 PDF。LINE 預填訊息與 Telegram 通知都會帶收據編號及 PDF 連結。

部署時請**更新既有六月／九月聖誕 Apps Script 專案中的 `ShendanJunSep.gs` 原檔內容，不要另建替代 `.gs` 檔案**；同一 Apps Script 專案只能保留一組 `doGet`／`doPost` 入口。於「專案設定 → 指令碼屬性」設定下列值，實際 ID 與憑證只放在 Apps Script，不要提交至 Git：

| 指令碼屬性 | 用途 |
| --- | --- |
| `GAS_WEB_APP_URL_GM_TS_ND` | 六月／九月聖誕 Apps Script `/exec` 網址 |
| `GAS_API_KEY` | 可依需要存放；目前公開報名端點不以此金鑰驗證請求，也不會傳至瀏覽器 |
| `SHEET_INCOME_ID` | 收入表試算表 ID |
| `SHEET_CATEGORY_ID` | 收入科目金額試算表 ID |
| `SHEET_JUNE_SHENDAN_ID` | 六月聖誕報名試算表 ID |
| `SHEET_SEPTEMBER_SHENDAN_ID` | 九月聖誕報名試算表 ID |
| `SHEET_BELIEVER_ID` | 信徒資料總表試算表 ID |
| `TELEGRAM_BOT_TOKEN` | Telegram Bot token |
| `TELEGRAM_CHAT_ID` | Telegram 通知對象 |
| `RECEIPT_PDF_FOLDER_ID` | 收據 PDF 存放資料夾 ID |

報名頁為靜態頁面，無法直接讀取 Apps Script 指令碼屬性；兩頁內的 `GAS_WEB_APP_URL_GM_TS_ND` 網址須與指令碼屬性相同。報名工作表分別使用七欄標題：`時間、聯絡人、電話、補運、補財庫、新增/更新、總金額`。收入科目金額工作表需有 `科目、規格、金額(元)` 標題列及下列資料，金額由該表載入並由 GAS 再驗證：

| 科目 | 規格 | 金額(元) |
| --- | --- | ---: |
| 補運 | 六月補運 | 300 |
| 補運 | 九月補運 | 300 |
| 補財庫 | 六月補財庫 | 300 |
| 補財庫 | 九月補財庫 | 300 |

收入表使用既有收據系統欄位順序：`收據編號、開立時間、姓名、地址、辦理項目、科目、規格、金額(元)、選項人數、系統備註、經手人備註、PDF連結、收入日期、經手人`。收入表與收據依「科目＋規格」分列各組人數；「系統備註」逐組列出人數及金額，整筆金額仍列於「金額(元)」，參加者資料保留在收據 PDF 的「詳細內容」。首次建立收據前，請在 Apps Script 編輯器以部署帳號執行 `authorizeJunSepDriveAccess` 授予指定資料夾建立檔案權限，再部署網頁應用程式（選「以我執行」）並更新 `/exec` 部署版本。可選擇以 `SHEET_INCOME_TAB`、`SHEET_CATEGORY_TAB`、`SHEET_BELIEVER_TAB`、`SHEET_JUNE_SHENDAN_TAB`、`SHEET_SEPTEMBER_SHENDAN_TAB` 指定各試算表分頁名稱；未設定時使用程式指定的預設分頁或目前分頁。信徒資料總表需使用 A 欄手機、D 欄姓名，並有「地址」或「住址」標題。

> **⚠️ 注意（六月／九月聖誕地址查詢、報名與收據）：** 地址查詢端點可由公開報名頁呼叫，會以姓名及手機精確比對信徒資料總表並回傳地址；知道這兩項資料的人可查詢地址，請先確認此隱私風險符合廟方要求。收據 PDF 設為「知道連結的任何人可檢視」，且含姓名與地址，請確認接受此存取方式。`GAS_API_KEY` 不會傳給瀏覽器，也不會驗證公開端點，不能視為存取控制。送出時瀏覽器會開啟暫存分頁，待 GAS 確認報名、收入紀錄及收據 PDF 建立後才切換至 LINE；若封鎖彈出視窗，報名不會送出。若頁面顯示未確認成功但報名表或收入表已有資料，請先核對資料及收據、勿直接重送，以免重複建立報名。LINE 訊息仍須由報名者確認傳送。Telegram 未設定或發送失敗時，報名及收據仍完成，但報名頁會提示通知未成功。掃描收據 QR Code 會先到 Apps Script 收據轉址頁，再嘗試以頂層頁面開啟 PDF；若瀏覽器未自動轉址，請點頁面上的「請點此查看 PDF」連結。