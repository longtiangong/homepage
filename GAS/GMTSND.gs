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

  const sheet = SpreadsheetApp
    .getActiveSpreadsheet()
    .getSheetByName("光明燈太歲年斗");

  // ===== 若第一列沒有標題，自動建立 =====
  if(sheet.getLastRow() == 0){
    sheet.appendRow([
      "時間",
      "聯絡人",
      "電話",
      "光明燈",
      "光明燈_500元",
      "太歲",
      "太歲_500元",
      "寵物平安燈",
      "五大主斗",
      "平安主斗陸仟",
      "平安主斗伍仟",
      "平安主斗參仟",
      "平安主斗壹仟",
      "新增/更新",
      "總金額"
    ]);
  }

  // ===== 準備新增的資料 =====
  const now = new Date();
  const contactName = params.contactName || '';
  const phone = params.phone || '';
  const lightItems = params.lightItems || '';
  const light500Items = params.light500Items || '';
  const taisuiItems = params.taisuiItems || '';
  const taisui500Items = params.taisui500Items || '';
  const petLightItems = params.petLightItems || '';
  const peace5MItems = params.peace5MItems || '';
  const peace6TItems = params.peace6TItems || '';
  const peace5TItems = params.peace5TItems || '';
  const peace3TItems = params.peace3TItems || '';
  const peace1TItems = params.peace1TItems || '';
  const newbieItems = params.newbieItems || '';
  const total = params.total || '0';

  const row = [
    now,
    contactName,
    phone,
    lightItems,
    light500Items,
    taisuiItems,
    taisui500Items,
    petLightItems,
    peace5MItems,
    peace6TItems,
    peace5TItems,
    peace3TItems,
    peace1TItems,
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
    
    // 組合給 Telegram 的訊息內容
    let message = `🔔 【光明燈太歲年斗 - 收到新報名】\n`;
    message += `填單時間：${formattedTime}\n`;
    message += `聯絡人：${contactName}\n`;
    message += `電話：${phone}\n`;
    message += `光明燈項目：${lightItems}\n`;
    message += `光明燈_500元項目：${light500Items}\n`;
    message += `太歲項目：${taisuiItems}\n`;
    message += `太歲_500元項目：${taisui500Items}\n`;
    message += `寵物平安燈項目：${petLightItems}\n`;
    message += `五大主斗項目：${peace5MItems}\n`;
    message += `平安主斗陸仟項目：${peace6TItems}\n`;
    message += `平安主斗伍仟項目：${peace5TItems}\n`;
    message += `平安主斗參仟項目：${peace3TItems}\n`;
    message += `平安主斗壹仟項目：${peace1TItems}\n`;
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