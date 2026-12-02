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

| 檔案 | 內容 |
| --- | --- |
| `index.html` | 首頁、年度活動列表、近期活動公告、聯絡方式與主要導覽 |
| `Yange.html` | 龍天宮沿革 |
| `New_News.html` | 宮內公告與友宮拜訪消息 |
| `Committee.html` | 管理委員會名單 |
| `YearLeaders.html` | 值年爐主、副爐主及頭家 |
| `Join.html` | 社群與 LINE 聯絡方式；目前首頁導覽中的連結已停用 |
| `FoundingDeities.html` | 開基神明資訊；目前未連結於首頁 |
| `OilLamp.html` | 油燈介紹；目前未連結於首頁 |
| `InternalAffairs.html` | 宮內業務及庫存管理系統連結；目前未連結於首頁 |

### 活動報名頁

| 檔案 | 活動 |
| --- | --- |
| `1Jigai.html` | 祭改及補財庫 |
| `2Guangming.html` | 光明燈、太歲與平安年斗 |
| `3Jinxiang_South.html` | 南巡進香 |
| `4Shendanfamily.html` | 三月聖誕全家補運及補財庫 |
| `5Shendan_June.html` | 六月聖誕補運及補財庫 |
| `6Pudu.html` | 七月普度 |
| `7Jinxiang_North.html` | 北巡進香 |
| `8Shendan_September.html` | 九月聖誕補運及補財庫 |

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
