function testTelegram() {
  // 這只是用來測試你的 Token 和 ID 能不能通
  const url = `https://api.telegram.org/bot我會提供/sendMessage`;
  const payload = { 'chat_id': '我會提供', 'text': '測試測試！看到這條代表設定成功！' };
  UrlFetchApp.fetch(url, { 'method': 'post', 'contentType': 'application/json', 'payload': JSON.stringify(payload) });
}

// 填入你的 Telegram 資訊
const TELEGRAM_TOKEN = '我會提供';
const CHAT_ID = '我會提供';

function doGet() {
  return ContentService.createTextOutput("Apps Script OK");
}

function doPost(e) {
  const params = e.parameter;

  // *11162255 增加南巡和北巡：取得前端傳入的工作表名稱，若無則預設為 "北巡進香"
  const targetSheetName = params.sheetName || "南巡進香";

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(targetSheetName);

  // ===== 建立標題（欄位重新校對，總共 6 個欄位） =====
  if (sheet.getLastRow() == 0) {
    sheet.appendRow([
      "時間",
      "聯絡人",
      "電話",
      "進香報名明細",    // 原本網頁傳過來的 JinxiangItems
      "資料新增/更新",    // 原本網頁傳過來的 newbieItems
      "總金額"
    ]);
  }

  // ===== 清除換行符號 =====
  const Jinxiang = (params.JinxiangItems || '').replace(/\n/g, ' ｜ ');
  const newbie = (params.newbieItems || '').replace(/\n/g, ' ｜ ');

  const now = new Date();
  const contactName = params.contactName || '';
  const phone = params.phone || '';
  const total = Number(params.total || 0);

  // ===== 依序寫入欄位（完全對齊上面的 6 個標題） =====
  sheet.appendRow([
    now,                               // A欄：時間
    contactName,                       // B欄：聯絡人
    phone,                             // C欄：電話
    Jinxiang,                          // D欄：進香報名明細 (包含姓名、生日、身分證)
    newbie,                            // E欄：資料新增/更新
    total                              // F欄：總金額
  ]);


  // ========================================================
  // 🔽 核心：新增資料成功後，順便發送 Telegram 通知 🔽
  // ========================================================
  try {
    const formattedTime = now.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' });
    
    // *11162255 增加南巡和北巡：根據工作表名稱動態切換 Telegram 標題
    let titleName = "北巡進香";
    if (targetSheetName === "南巡進香") {
      titleName = "南巡進香";
    }

    // 組合給 Telegram 的訊息內容
    let message = `🔔 【${titleName} - 收到新報名】\n`;
    message += `填單時間：${formattedTime}\n`;
    message += `聯絡人：${contactName}\n`;
    message += `電話：${phone}\n`;
    message += `進香報名明細：${Jinxiang}\n`;
    message += `資料新增/更新：${newbie}\n`;
    message += `💰 總金額：${total} 元`;

    // 設定發送給 Telegram API 的參數
    const url = `https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`;
    const payload = {
      'chat_id': CHAT_ID,
      'text': message
    };
    const options = {
      'method': 'post',
      'contentType': 'application/json',
      'payload': JSON.stringify(payload)
    };
    
    // 執行發送
    UrlFetchApp.fetch(url, options);

  } catch (error) {
    // 即使 Telegram 發送失敗，也不要影響原本 doPost 回傳 success 的流程
    Logger.log('Telegram 通知發送失敗: ' + error.toString());
  }
  // ========================================================


  return ContentService
    .createTextOutput("success")
    .setMimeType(ContentService.MimeType.TEXT);
}