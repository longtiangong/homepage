// 11171145 增加六月聖誕和九月聖誕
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
  return ContentService
    .createTextOutput("Apps Script OK");
}

function doPost(e) {
  const params = e.parameter;

  // *11171145 增加六月聖誕和九月聖誕：取得前端傳入的工作表名稱，若無則預設為 "六月聖誕"
  const targetSheetName = params.sheetName || "六月聖誕";

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName(targetSheetName);

  // ===== 若第一列沒有標題，自動建立 =====
  if(sheet.getLastRow() == 0){
    sheet.appendRow([
      "時間",
      "聯絡人",
      "電話",
      "補運",
      "補財庫",
      "新增/更新",
      "總金額"
    ]);
  }

  // ===== 準備新增的資料 =====
  const now = new Date();
  const contactName = params.contactName || '';
  const phone = params.phone || '';
  const buyunItems = params.BuyunItems || '';
  const buchaikuItems = params.BuchaikuItems || '';
  const newbieItems = params.newbieItems || '';
  const total = params.total || '0';

  const row = [
    now,
    contactName,
    phone,
    buyunItems,
    buchaikuItems,
    newbieItems,
    total
  ];

  // ===== 新增資料到試算表 =====
  sheet.appendRow(row);


  // ========================================================
  // 🔽 核心：新增資料成功後，順便發送 Telegram 通知 🔽
  // ========================================================
  try {
    const formattedTime = now.toLocaleString('zh-TW', { timeZone: 'Asia/Taipei' });
    
    // *11171145 增加六月聖誕和九月聖誕：根據工作表名稱動態切換 Telegram 標題
    let titleName = "六月聖誕補運/補財庫";
    if (targetSheetName === "九月聖誕") {
      titleName = "九月聖誕補運/補財庫";
    }

    // 組合給 Telegram 的訊息內容
    let message = `🔔 【${titleName} - 收到新報名】\n`;
    message += `填單時間：${formattedTime}\n`;
    message += `聯絡人：${contactName}\n`;
    message += `電話：${phone}\n`;
    message += `補運項目：${buyunItems}\n`;
    message += `補財庫項目：${buchaikuItems}\n`;
    message += `新增/更新：${newbieItems}\n`;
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