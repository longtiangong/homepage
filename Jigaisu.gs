const SETTINGS = {
  registrationSheetName: "祭改",
  historySheetName: "2026年正月祭改",
  subject: "祭改",
  specification: "祭改",
  timezone: "Asia/Taipei",
  idempotencyTtlSeconds: 21600
};

const INCOME_HEADERS = [
  "收據編號",
  "開立時間",
  "姓名",
  "地址",
  "辦理項目",
  "科目",
  "規格",
  "金額(元)",
  "選項人數",
  "系統備註",
  "經手人備註",
  "PDF連結",
  "收入日期",
  "經手人"
];

function doGet(e) {
  const parameters = e && e.parameter ? e.parameter : {};
  const action = String(parameters.action || "");
  if (action) {
    try {
      let result;
      if (action === "getRegistrationConfig") {
        result = {
          status: "success",
          unitAmount: getJigaiUnitAmount_()
        };
      } else if (action === "lookupAddress") {
        result = lookupBelieverAddress_(parameters);
      } else if (action === "checkSubmission") {
        const requestId = String(parameters.requestId || "");
        if (!/^[\w-]{16,80}$/.test(requestId)) {
          throw new Error("送出識別碼無效。");
        }
        result = JSON.parse(
          CacheService.getScriptCache().get(
            `jigai-registration:${requestId}`
          ) || '{"status":"pending"}'
        );
      } else {
        throw new Error("不支援的查詢操作。");
      }
      return respondToGet_(result, parameters.callback);
    } catch (error) {
      return respondToGet_({
        status: "error",
        message: error.message || String(error)
      }, parameters.callback);
    }
  }

  const receiptNo = String(parameters.receipt || "");
  if (!receiptNo) {
    return ContentService.createTextOutput("Apps Script OK");
  }

  try {
    const config = getScriptConfig_();
    const incomeSheet = getIncomeSheet_(config);
    const receiptCell = incomeSheet
      .getRange("A:A")
      .createTextFinder(receiptNo)
      .matchEntireCell(true)
      .findNext();
    const pdfUrl = receiptCell
      ? String(incomeSheet.getRange(receiptCell.getRow(), 12).getValue() || "")
      : "";

    if (!pdfUrl) {
      return HtmlService.createHtmlOutput("找不到此收據或收據 PDF。");
    }

    const safePdfUrl = htmlEscape_(pdfUrl);
    return HtmlService.createHtmlOutput(
      `<!doctype html><html><head><meta charset="utf-8">` +
      `<meta http-equiv="refresh" content="0;url=${safePdfUrl}"></head>` +
      `<body><p>正在開啟龍天宮收據；若未自動開啟，` +
      `<a target="_top" href="${safePdfUrl}">請點此查看 PDF</a>。</p></body></html>`
    );
  } catch (error) {
    return HtmlService.createHtmlOutput(
      `讀取收據失敗：${htmlEscape_(error.message || String(error))}`
    );
  }
}

function doPost(e) {
  const data = e && e.parameter ? e.parameter : {};
  try {
    const action = String(data.action || "submitRegistration");

    if (action === "getRegistrationConfig") {
      return responseJSON_({
        status: "success",
        unitAmount: getJigaiUnitAmount_()
      });
    }
    if (action === "lookupAddress") {
      return responseJSON_(lookupBelieverAddress_(data));
    }
    if (action === "submitRegistration") {
      return responseJSON_(submitRegistration_(data));
    }

    return responseJSON_({
      status: "error",
      message: "不支援的報名操作。"
    });
  } catch (error) {
    console.error(error);
    const requestId = String(data.requestId || "");
    if (/^[\w-]{16,80}$/.test(requestId)) {
      CacheService.getScriptCache().put(
        `jigai-registration:${requestId}`,
        JSON.stringify({
          status: "error",
          message: error.message || String(error)
        }),
        SETTINGS.idempotencyTtlSeconds
      );
    }
    return responseJSON_({
      status: "error",
      message: error.message || String(error)
    });
  }
}

function lookupBelieverAddress_(data) {
  const config = getScriptConfig_();
  const name = String(data.contactName || "").trim();
  const phone = normalizePhone_(data.phone);
  if (!name || !/^09\d{8}$/.test(phone)) {
    return { status: "error", message: "請提供正確姓名及 09 開頭的 10 碼手機號碼。" };
  }

  const believerSheet = getBelieverSheet_(config);
  const believerRows = believerSheet.getDataRange().getDisplayValues();
  if (believerRows.length < 2) {
    return { status: "success", addresses: [] };
  }

  const addressColumn = findHeaderColumn_(
    believerRows[0],
    ["地址", "住址"],
    -1
  );
  if (addressColumn < 0) {
    throw new Error("信徒資料總表找不到「地址」或「住址」欄位標題。");
  }
  const familyNames = new Set();
  const directAddresses = [];

  for (let rowIndex = 1; rowIndex < believerRows.length; rowIndex += 1) {
    const row = believerRows[rowIndex];
    if (normalizePhone_(row[0]) !== phone) {
      continue;
    }

    const believerName = String(row[3] || "").trim();
    if (!believerName) {
      continue;
    }
    familyNames.add(believerName);
    if (believerName === name) {
      addUnique_(directAddresses, row[addressColumn]);
    }
  }

  if (!familyNames.has(name)) {
    return { status: "success", addresses: [] };
  }

  if (directAddresses.length > 0) {
    return { status: "success", addresses: directAddresses };
  }

  const historySpreadsheet = SpreadsheetApp.openById(config.historySheetId);
  const historySheet = getConfiguredSheet_(
    historySpreadsheet,
    config.historySheetTab,
    SETTINGS.historySheetName
  );
  const historyRows = historySheet.getDataRange().getDisplayValues();
  const historyAddresses = [];

  for (let rowIndex = 1; rowIndex < historyRows.length; rowIndex += 1) {
    const row = historyRows[rowIndex];
    const historyName = String(row[3] || "").trim();
    if (familyNames.has(historyName)) {
      addUnique_(historyAddresses, row[1]);
    }
  }

  return { status: "success", addresses: historyAddresses };
}

function getJigaiUnitAmount_() {
  const config = getScriptConfig_();
  const categorySheet = getConfiguredSheet_(
    SpreadsheetApp.openById(config.categorySheetId),
    config.categorySheetTab,
    "收入科目金額"
  );
  const rows = categorySheet.getDataRange().getDisplayValues();
  const header = findCategoryHeader_(rows);
  const subjectColumn = findHeaderColumn_(
    header.values,
    ["科目", "主選項"],
    -1
  );
  const specificationColumn = findHeaderColumn_(
    header.values,
    ["規格", "次選項"],
    -1
  );
  const amountColumn = findHeaderColumn_(
    header.values,
    ["金額", "金額(元)", "金額（元）"],
    -1
  );
  if (subjectColumn < 0 || specificationColumn < 0 || amountColumn < 0) {
    throw new Error("收入科目金額工作表缺少「科目、規格、金額」欄位。");
  }

  for (let rowIndex = header.rowIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (
      String(row[subjectColumn] || "").trim() === SETTINGS.subject &&
      String(row[specificationColumn] || "").trim() === SETTINGS.specification
    ) {
      return parseUnitAmount_(row[amountColumn]);
    }
  }

  throw new Error("收入科目金額工作表找不到「祭改／祭改」金額。");
}

function submitRegistration_(data) {
  const config = getRequiredSubmissionConfig_();
  const contactName = String(data.contactName || "").trim();
  const phone = normalizePhone_(data.phone);
  const address = String(data.address || "").trim();
  const jigaiItems = String(data.JigaiItems || "").trim();
  const newbieItems = String(data.newbieItems || "").trim();
  const requestId = String(data.requestId || "").trim();
  const count = Number(data.count);
  const names = parseNames_(data.jigaiNames);
  const unitAmount = getJigaiUnitAmount_();
  const totalAmount = count * unitAmount;

  if (!contactName || !/^09\d{8}$/.test(phone)) {
    throw new Error("聯絡人姓名或手機號碼格式不正確。");
  }
  if (!address) {
    throw new Error("請填寫聯絡人地址。");
  }
  if (!Number.isInteger(count) || count < 1 || names.length !== count || !jigaiItems) {
    throw new Error("請至少填寫一位祭改參加者的姓名及出生年。");
  }
  if (Number(data.total) !== totalAmount) {
    throw new Error("報名金額與收入科目金額工作表不一致，請重新確認後送出。");
  }
  if (!/^[\w-]{16,80}$/.test(requestId)) {
    throw new Error("送出識別碼無效，請重新整理頁面後再試。");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const cache = CacheService.getScriptCache();
    const cacheKey = `jigai-registration:${requestId}`;
    const priorResult = cache.get(cacheKey);
    if (priorResult) {
      return JSON.parse(priorResult);
    }

    const now = new Date();
    const issuedAt = formatDateTime_(now);
    const incomeSheet = getIncomeSheet_(config);
    const registrationSheet = getRegistrationSheet_();
    ensureIncomeHeaders_(incomeSheet);
    ensureRegistrationHeaders_(registrationSheet);

    const receiptNo = createReceiptNo_(incomeSheet, now);
    const qrUrl = buildReceiptQrUrl_(config.webAppUrl, receiptNo);
    const primaryName = names[0];
    const systemNote = `祭改祭改人數${count}人金額為${totalAmount}元`;
    const pdfFile = createRegistrationPdf_(
      config.receiptFolderId,
      {
        receiptNo,
        issuedAt,
        primaryName,
        address,
        count,
        totalAmount,
        systemNote,
        qrUrl
      }
    );

    let registrationRow = 0;
    let incomeRow = 0;
    try {
      registrationSheet.appendRow([
        now,
        contactName,
        phone,
        jigaiItems,
        newbieItems,
        totalAmount
      ]);
      registrationRow = registrationSheet.getLastRow();

      incomeSheet.appendRow([
        receiptNo,
        issuedAt,
        primaryName,
        address,
        "收入",
        SETTINGS.subject,
        SETTINGS.specification,
        totalAmount,
        count,
        systemNote,
        "已收",
        pdfFile.getUrl(),
        formatDate_(now),
        "LTG官方Line"
      ]);
      incomeRow = incomeSheet.getLastRow();
    } catch (error) {
      const cleanupErrors = [];
      if (incomeRow) {
        try {
          incomeSheet.deleteRow(incomeRow);
        } catch (cleanupError) {
          cleanupErrors.push(`收入表回復失敗：${cleanupError.message}`);
        }
      }
      if (registrationRow) {
        try {
          registrationSheet.deleteRow(registrationRow);
        } catch (cleanupError) {
          cleanupErrors.push(`祭改表回復失敗：${cleanupError.message}`);
        }
      }
      try {
        pdfFile.setTrashed(true);
      } catch (cleanupError) {
        cleanupErrors.push(`收據 PDF 清理失敗：${cleanupError.message}`);
      }
      if (cleanupErrors.length) {
        throw new Error(
          `${error.message || error}；${cleanupErrors.join("；")}，請檢查兩份工作表。`
        );
      }
      throw error;
    }

    const telegramResult = sendTelegramMessage_(
      config.telegramBotToken,
      config.telegramChatId,
      [
        "【龍天宮 116(2027)年 正月祭改報名】",
        `收據編號：${receiptNo}`,
        `聯絡人：${contactName}`,
        `電話：${phone}`,
        `地址：${address}`,
        `報名人員：${names.join("、")}`,
        `祭改人數：${count} 人，金額：${totalAmount} 元`,
        `收據 QR Code 連結：${qrUrl}`,
        `收據 PDF：${pdfFile.getUrl()}`
      ].join("\n")
    );
    const result = {
      status: "success",
      receiptNo,
      qrUrl,
      pdfUrl: pdfFile.getUrl(),
      count,
      totalAmount,
      telegramStatus: telegramResult.status,
      telegramError: telegramResult.message || ""
    };
    cache.put(
      cacheKey,
      JSON.stringify(result),
      SETTINGS.idempotencyTtlSeconds
    );
    return result;
  } finally {
    lock.releaseLock();
  }
}

function getScriptConfig_() {
  const properties = PropertiesService.getScriptProperties();
  return {
    incomeSheetId: properties.getProperty("SHEET_INCOME_ID") || "",
    categorySheetId: properties.getProperty("SHEET_CATEGORY_ID") || "",
    historySheetId: properties.getProperty("SHEET_2026_JIGAI_ID") || "",
    believerSheetId: properties.getProperty("SHEET_BELIEVER_ID") || "",
    receiptFolderId: properties.getProperty("RECEIPT_PDF_FOLDER_ID") || "",
    webAppUrl: properties.getProperty("GAS_WEB_APP_URL") || "",
    incomeSheetTab: properties.getProperty("SHEET_INCOME_TAB") || "",
    categorySheetTab: properties.getProperty("SHEET_CATEGORY_TAB") || "",
    believerSheetTab: properties.getProperty("SHEET_BELIEVER_TAB") || "",
    historySheetTab: properties.getProperty("SHEET_2026_JIGAI_TAB") || "",
    telegramBotToken: properties.getProperty("TELEGRAM_BOT_TOKEN") || "",
    telegramChatId: properties.getProperty("TELEGRAM_CHAT_ID") || ""
  };
}

function getRequiredSubmissionConfig_() {
  const config = getScriptConfig_();
  const required = [
    ["SHEET_INCOME_ID", config.incomeSheetId],
    ["SHEET_CATEGORY_ID", config.categorySheetId],
    ["SHEET_2026_JIGAI_ID", config.historySheetId],
    ["SHEET_BELIEVER_ID", config.believerSheetId],
    ["RECEIPT_PDF_FOLDER_ID", config.receiptFolderId],
    ["GAS_WEB_APP_URL", config.webAppUrl],
    ["TELEGRAM_BOT_TOKEN", config.telegramBotToken],
    ["TELEGRAM_CHAT_ID", config.telegramChatId]
  ];
  const missing = required.filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) {
    throw new Error(`Apps Script 指令碼屬性尚未設定：${missing.join("、")}`);
  }
  return config;
}

function getBelieverSheet_(config) {
  const spreadsheet = SpreadsheetApp.openById(config.believerSheetId);
  return getConfiguredSheet_(
    spreadsheet,
    config.believerSheetTab,
    "信徒資料總表"
  );
}

function getIncomeSheet_(config) {
  const spreadsheet = SpreadsheetApp.openById(config.incomeSheetId);
  return getConfiguredSheet_(spreadsheet, config.incomeSheetTab, "");
}

function getConfiguredSheet_(spreadsheet, configuredName, defaultName) {
  if (configuredName) {
    const sheet = spreadsheet.getSheetByName(configuredName);
    if (!sheet) {
      throw new Error(`找不到指定工作表「${configuredName}」。`);
    }
    return sheet;
  }
  return (defaultName && spreadsheet.getSheetByName(defaultName)) ||
    spreadsheet.getActiveSheet();
}

function getRegistrationSheet_() {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet &&
    spreadsheet.getSheetByName(SETTINGS.registrationSheetName);
  if (!sheet) {
    throw new Error(`找不到報名工作表「${SETTINGS.registrationSheetName}」。`);
  }
  return sheet;
}

function ensureIncomeHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(INCOME_HEADERS);
    return;
  }
  const headers = sheet
    .getRange(1, 1, 1, INCOME_HEADERS.length)
    .getDisplayValues()[0]
    .map(normalizeHeader_);
  const expected = INCOME_HEADERS.map(normalizeHeader_);
  if (expected.some((value, index) => headers[index] !== value)) {
    throw new Error("收入表標題欄與收據系統格式不符，未寫入報名資料。");
  }
}

function ensureRegistrationHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow([
      "時間",
      "聯絡人",
      "電話",
      "祭改",
      "新增/更新",
      "總金額"
    ]);
  }
}

function findCategoryHeader_(rows) {
  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 10); rowIndex += 1) {
    const row = rows[rowIndex];
    const subjectColumn = findHeaderColumn_(row, ["科目", "主選項"], -1);
    const specificationColumn = findHeaderColumn_(
      row,
      ["規格", "次選項"],
      -1
    );
    const amountColumn = findHeaderColumn_(
      row,
      ["金額", "金額(元)", "金額（元）"],
      -1
    );
    if (subjectColumn >= 0 && specificationColumn >= 0 && amountColumn >= 0) {
      return { rowIndex, values: row };
    }
  }
  throw new Error("收入科目金額工作表找不到「科目、規格、金額」標題列。");
}

function findHeaderColumn_(headers, aliases, fallback) {
  const normalizedAliases = aliases.map(normalizeHeader_);
  const index = headers.findIndex(header =>
    normalizedAliases.includes(normalizeHeader_(header))
  );
  return index >= 0 ? index : fallback;
}

function normalizeHeader_(value) {
  return String(value || "")
    .replace(/\s/g, "")
    .replace(/[()（）]/g, "")
    .toLowerCase();
}

function parseUnitAmount_(value) {
  const text = String(value || "")
    .replace(/NT\$/gi, "")
    .replace(/[,\s元$]/g, "")
    .trim();
  const amount = Number(text);
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
    throw new Error("收入科目金額中的「祭改／祭改」不是有效的正整數。");
  }
  return amount;
}

function normalizePhone_(value) {
  let phone = String(value || "").replace(/\D/g, "");
  if (phone.startsWith("8869") && phone.length === 12) {
    phone = `0${phone.slice(3)}`;
  } else if (phone.length === 9 && phone.startsWith("9")) {
    phone = `0${phone}`;
  }
  return phone;
}

function addUnique_(values, value) {
  const normalized = String(value || "").trim();
  if (normalized && !values.includes(normalized)) {
    values.push(normalized);
  }
}

function parseNames_(value) {
  let names;
  try {
    names = JSON.parse(String(value || "[]"));
  } catch (error) {
    throw new Error("祭改參加者資料格式錯誤。");
  }
  if (!Array.isArray(names)) {
    throw new Error("祭改參加者資料格式錯誤。");
  }
  return names.map(name => String(name || "").trim()).filter(Boolean);
}

function createReceiptNo_(incomeSheet, date) {
  const datePrefix = formatDate_(date).replace(/-/g, "");
  const receiptColumn = incomeSheet.getRange("A:A");
  for (let attempt = 0; attempt < 20; attempt += 1) {
    const randomNumber = Utilities.getUuid().replace(/-/g, "").toUpperCase();
    const receiptNo = `LTG-${datePrefix}-${randomNumber}`;
    if (!receiptColumn.createTextFinder(receiptNo).matchEntireCell(true).findNext()) {
      return receiptNo;
    }
  }
  throw new Error("無法產生唯一收據編號，請稍後再試。");
}

function buildReceiptQrUrl_(webAppUrl, receiptNo) {
  const separator = webAppUrl.indexOf("?") >= 0 ? "&" : "?";
  return `${webAppUrl}${separator}receipt=${encodeURIComponent(receiptNo)}`;
}

function createRegistrationPdf_(folderId, receipt) {
  const escaped = {
    receiptNo: htmlEscape_(receipt.receiptNo),
    issuedAt: htmlEscape_(receipt.issuedAt),
    primaryName: htmlEscape_(receipt.primaryName),
    address: htmlEscape_(receipt.address),
    count: htmlEscape_(receipt.count),
    totalAmount: htmlEscape_(receipt.totalAmount),
    systemNote: htmlEscape_(receipt.systemNote),
    qrUrl: htmlEscape_(receipt.qrUrl)
  };
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    body{font-family:Arial,"Noto Sans TC",sans-serif;color:#222;padding:36px}
    h1{text-align:center;color:#7a1f24;margin-bottom:28px}
    table{width:100%;border-collapse:collapse}
    th,td{border:1px solid #999;padding:12px;text-align:left;font-size:15px}
    th{width:25%;background:#f7f2e9}
    .amount{font-size:22px;font-weight:bold;color:#7a1f24}
    .qr{margin-top:24px;word-break:break-all}
  </style></head><body>
    <h1>中壢龍天宮 收入收據</h1>
    <table>
      <tr><th>收據編號</th><td>${escaped.receiptNo}</td></tr>
      <tr><th>開立時間</th><td>${escaped.issuedAt}</td></tr>
      <tr><th>姓名</th><td>${escaped.primaryName}</td></tr>
      <tr><th>地址</th><td>${escaped.address}</td></tr>
      <tr><th>辦理項目</th><td>收入</td></tr>
      <tr><th>科目／規格</th><td>祭改／祭改</td></tr>
      <tr><th>選項人數</th><td>${escaped.count}</td></tr>
      <tr><th>系統備註</th><td>${escaped.systemNote}</td></tr>
      <tr><th>金額</th><td class="amount">NT$ ${escaped.totalAmount}</td></tr>
    </table>
    <p class="qr">收據 QR Code 連結：<br><a href="${escaped.qrUrl}">${escaped.qrUrl}</a></p>
    <p>繳款時請提供收據編號或出示收據 QR Code 連結。</p>
  </body></html>`;
  const pdfBlob = Utilities
    .newBlob(html, "text/html", `${receipt.receiptNo}.html`)
    .getAs(MimeType.PDF)
    .setName(`${receipt.receiptNo}.pdf`);
  const file = DriveApp.getFolderById(folderId).createFile(pdfBlob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file;
}

function sendTelegramMessage_(botToken, chatId, message) {
  if (!botToken || !chatId) {
    return {
      status: "error",
      message: "未設定 TELEGRAM_BOT_TOKEN 或 TELEGRAM_CHAT_ID。"
    };
  }

  try {
    const response = UrlFetchApp.fetch(
      `https://api.telegram.org/bot${botToken}/sendMessage`,
      {
        method: "post",
        contentType: "application/json",
        payload: JSON.stringify({ chat_id: chatId, text: message }),
        muteHttpExceptions: true
      }
    );
    const result = JSON.parse(response.getContentText());
    if (
      response.getResponseCode() < 200 ||
      response.getResponseCode() >= 300 ||
      !result.ok
    ) {
      return {
        status: "error",
        message: result.description || "Telegram API 傳送失敗。"
      };
    }
    return { status: "success" };
  } catch (error) {
    return { status: "error", message: error.message || String(error) };
  }
}

function formatDateTime_(date) {
  return Utilities.formatDate(date, SETTINGS.timezone, "yyyy-MM-dd HH:mm:ss");
}

function formatDate_(date) {
  return Utilities.formatDate(date, SETTINGS.timezone, "yyyy-MM-dd");
}

function htmlEscape_(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[character]));
}

function responseJSON_(value) {
  return ContentService
    .createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function respondToGet_(value, callback) {
  const callbackName = String(callback || "");
  if (!callbackName) {
    return responseJSON_(value);
  }
  if (!/^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(callbackName)) {
    return responseJSON_({
      status: "error",
      message: "查詢回呼名稱無效。"
    });
  }
  return ContentService
    .createTextOutput(`${callbackName}(${JSON.stringify(value)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}
