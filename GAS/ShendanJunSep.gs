const SETTINGS = {
  timezone: "Asia/Taipei",
  idempotencyTtlSeconds: 21600,
  months: {
    "六月聖誕": {
      sheetIdProperty: "SHEET_JUNE_SHENDAN_ID",
      sheetTabProperty: "SHEET_JUNE_SHENDAN_TAB",
      defaultTab: "六月聖誕",
      eventTitle: "六月聖誕補運／補財庫",
      buyunSpecification: "六月補運",
      buchaikuSpecification: "六月補財庫"
    },
    "九月聖誕": {
      sheetIdProperty: "SHEET_SEPTEMBER_SHENDAN_ID",
      sheetTabProperty: "SHEET_SEPTEMBER_SHENDAN_TAB",
      defaultTab: "九月聖誕",
      eventTitle: "九月聖誕補運／補財庫",
      buyunSpecification: "九月補運",
      buchaikuSpecification: "九月補財庫"
    }
  }
};

const INCOME_HEADERS = [
  "收據編號", "開立時間", "姓名", "地址", "辦理項目", "科目", "規格",
  "金額(元)", "選項人數", "系統備註", "經手人備註", "PDF連結", "收入日期",
  "經手人"
];
const REGISTRATION_HEADERS = [
  "時間", "聯絡人", "電話", "補運", "補財庫", "新增/更新", "總金額"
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
          unitAmounts: getRegistrationUnitAmounts_(
            getMonthSettings_(parameters.sheetName)
          )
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
            `jun-sep-registration:${requestId}`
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
  if (!receiptNo) return ContentService.createTextOutput("Apps Script OK");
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
    const scriptPdfUrl = JSON.stringify(pdfUrl).replace(/</g, "\\u003c");
    return HtmlService.createHtmlOutput(
      `<!doctype html><html><head><meta charset="utf-8">` +
      `<meta name="viewport" content="width=device-width,initial-scale=1">` +
      `<title>開啟龍天宮收據</title></head><body>` +
      `<p>正在以整頁開啟龍天宮收據 PDF；若沒有自動開啟，` +
      `<a target="_top" rel="noopener" href="${safePdfUrl}">請點此查看 PDF</a>。</p>` +
      `<script>window.top.location.replace(${scriptPdfUrl});</script>` +
      `</body></html>`
    );
  } catch (error) {
    return HtmlService.createHtmlOutput(
      `讀取收據失敗：${htmlEscape_(error.message || String(error))}`
    );
  }
}

function doPost(e) {
  const data = e && e.parameter ? e.parameter : {};
  const requestId = String(data.requestId || "");
  try {
    if (String(data.action || "submitRegistration") !== "submitRegistration") {
      throw new Error("不支援的報名操作。");
    }
    return responseJSON_(submitRegistration_(data));
  } catch (error) {
    console.error(error);
    if (/^[\w-]{16,80}$/.test(requestId)) {
      CacheService.getScriptCache().put(
        `jun-sep-registration:${requestId}`,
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

function getMonthSettings_(sheetName) {
  const name = String(sheetName || "").trim();
  const month = SETTINGS.months[name];
  if (!month) throw new Error("報名月份無效，請選擇六月聖誕或九月聖誕。");
  return { ...month, sheetName: name };
}

function getScriptConfig_() {
  const properties = PropertiesService.getScriptProperties();
  return {
    incomeSheetId: properties.getProperty("SHEET_INCOME_ID") || "",
    categorySheetId: properties.getProperty("SHEET_CATEGORY_ID") || "",
    believerSheetId: properties.getProperty("SHEET_BELIEVER_ID") || "",
    receiptFolderId: properties.getProperty("RECEIPT_PDF_FOLDER_ID") || "",
    webAppUrl: properties.getProperty("GAS_WEB_APP_URL_GM_TS_ND") || "",
    telegramBotToken: properties.getProperty("TELEGRAM_BOT_TOKEN") || "",
    telegramChatId: properties.getProperty("TELEGRAM_CHAT_ID") || "",
    incomeSheetTab: properties.getProperty("SHEET_INCOME_TAB") || "",
    categorySheetTab: properties.getProperty("SHEET_CATEGORY_TAB") || "",
    believerSheetTab: properties.getProperty("SHEET_BELIEVER_TAB") || "",
    months: Object.fromEntries(
      Object.entries(SETTINGS.months).map(([name, month]) => [
        name,
        {
          spreadsheetId: properties.getProperty(month.sheetIdProperty) || "",
          sheetTab: properties.getProperty(month.sheetTabProperty) || ""
        }
      ])
    )
  };
}

function getRequiredSubmissionConfig_(month) {
  const config = getScriptConfig_();
  const missing = [];
  [
    ["SHEET_INCOME_ID", config.incomeSheetId],
    ["SHEET_CATEGORY_ID", config.categorySheetId],
    ["RECEIPT_PDF_FOLDER_ID", config.receiptFolderId],
    ["GAS_WEB_APP_URL_GM_TS_ND", config.webAppUrl],
    [month.sheetIdProperty, config.months[month.sheetName].spreadsheetId]
  ].forEach(([name, value]) => {
    if (!value) missing.push(name);
  });
  if (missing.length) {
    throw new Error(`Apps Script 指令碼屬性尚未設定：${missing.join("、")}`);
  }
  return config;
}

function authorizeJunSepDriveAccess() {
  const folderId = PropertiesService.getScriptProperties()
    .getProperty("RECEIPT_PDF_FOLDER_ID");
  if (!folderId) {
    throw new Error("Apps Script 指令碼屬性尚未設定：RECEIPT_PDF_FOLDER_ID");
  }
  const testFile = DriveApp.getFolderById(folderId).createFile(
    Utilities.newBlob(
      "June and September receipt authorization test",
      "text/plain",
      "JunSep-Drive-authorization.txt"
    )
  );
  testFile.setTrashed(true);
}

function testTelegram() {
  const config = getScriptConfig_();
  const result = sendTelegramMessage_(
    config.telegramBotToken,
    config.telegramChatId,
    "龍天宮六月／九月聖誕報名通知測試"
  );
  if (result.status !== "success") {
    throw new Error(result.message || "Telegram 測試通知失敗。");
  }
  console.log("Telegram 測試通知已送出。");
}

function lookupBelieverAddress_(data) {
  const config = getScriptConfig_();
  const name = String(data.contactName || "").trim();
  const phone = normalizePhone_(data.phone);
  if (!name || !/^09\d{8}$/.test(phone)) {
    return {
      status: "error",
      message: "請提供正確姓名及 09 開頭的 10 碼手機號碼。"
    };
  }
  if (!config.believerSheetId) {
    throw new Error("Apps Script 指令碼屬性尚未設定：SHEET_BELIEVER_ID");
  }
  const rows = getBelieverSheet_(config).getDataRange().getDisplayValues();
  if (rows.length < 2) return { status: "success", addresses: [] };
  const addressColumn = findHeaderColumn_(rows[0], ["地址", "住址"], -1);
  if (addressColumn < 0) {
    throw new Error("信徒資料總表找不到「地址」或「住址」欄位標題。");
  }
  const addresses = [];
  for (let index = 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (
      normalizePhone_(row[0]) === phone &&
      String(row[3] || "").trim() === name
    ) {
      addUnique_(addresses, row[addressColumn]);
    }
  }
  return { status: "success", addresses };
}

function getRegistrationUnitAmounts_(month) {
  const config = getScriptConfig_();
  if (!config.categorySheetId) {
    throw new Error("Apps Script 指令碼屬性尚未設定：SHEET_CATEGORY_ID");
  }
  const sheet = getConfiguredSheet_(
    SpreadsheetApp.openById(config.categorySheetId),
    config.categorySheetTab,
    "收入科目金額"
  );
  const rows = sheet.getDataRange().getDisplayValues();
  const header = findCategoryHeader_(rows);
  const subjectColumn = findHeaderColumn_(header.values, ["科目", "主選項"], -1);
  const specificationColumn = findHeaderColumn_(
    header.values, ["規格", "次選項"], -1
  );
  const amountColumn = findHeaderColumn_(
    header.values, ["金額", "金額(元)", "金額（元）"], -1
  );
  return {
    Buyun: findCategoryAmount_(
      rows, header.rowIndex, subjectColumn, specificationColumn, amountColumn,
      "補運", month.buyunSpecification
    ),
    Buchaiku: findCategoryAmount_(
      rows, header.rowIndex, subjectColumn, specificationColumn, amountColumn,
      "補財庫", month.buchaikuSpecification
    )
  };
}

function findCategoryAmount_(
  rows, headerRowIndex, subjectColumn, specificationColumn, amountColumn,
  subject, specification
) {
  const matches = [];
  for (let index = headerRowIndex + 1; index < rows.length; index += 1) {
    const row = rows[index];
    if (
      String(row[subjectColumn] || "").trim() === subject &&
      String(row[specificationColumn] || "").trim() === specification
    ) matches.push(row[amountColumn]);
  }
  if (matches.length !== 1) {
    throw new Error(
      `收入科目金額工作表「${subject}／${specification}」需恰有一筆設定。`
    );
  }
  return parseUnitAmount_(matches[0], `${subject}／${specification}`);
}

function findCategoryHeader_(rows) {
  for (let index = 0; index < Math.min(rows.length, 10); index += 1) {
    const row = rows[index];
    if (
      findHeaderColumn_(row, ["科目", "主選項"], -1) >= 0 &&
      findHeaderColumn_(row, ["規格", "次選項"], -1) >= 0 &&
      findHeaderColumn_(row, ["金額", "金額(元)", "金額（元）"], -1) >= 0
    ) return { rowIndex: index, values: row };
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

function parseUnitAmount_(value, label) {
  const text = String(value || "").replace(/NT\$/gi, "")
    .replace(/[,\s元$]/g, "").trim();
  const amount = Number(text);
  if (!Number.isFinite(amount) || !Number.isInteger(amount) || amount <= 0) {
    throw new Error(`收入科目金額「${label}」必須是正整數。`);
  }
  return amount;
}

function parseParticipants_(value, label) {
  let people;
  try {
    people = JSON.parse(String(value || "[]"));
  } catch (error) {
    throw new Error(`${label}參加者資料格式錯誤。`);
  }
  if (!Array.isArray(people)) throw new Error(`${label}參加者資料格式錯誤。`);
  return people.map(person => {
    const name = String(person && person.name || "").trim();
    const year = String(person && person.year || "").trim();
    if (!name || name.length > 100 || !/^\d{1,3}$/.test(year) || Number(year) < 1) {
      throw new Error(`${label}參加者必須填寫姓名及有效的民國出生年。`);
    }
    return { name, year };
  });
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
  if (normalized && !values.includes(normalized)) values.push(normalized);
}

function getConfiguredSheet_(spreadsheet, configuredName, defaultName) {
  if (configuredName) {
    const sheet = spreadsheet.getSheetByName(configuredName);
    if (!sheet) throw new Error(`找不到指定工作表「${configuredName}」。`);
    return sheet;
  }
  return (defaultName && spreadsheet.getSheetByName(defaultName)) ||
    spreadsheet.getActiveSheet();
}

function getIncomeSheet_(config) {
  return getConfiguredSheet_(
    SpreadsheetApp.openById(config.incomeSheetId),
    config.incomeSheetTab,
    ""
  );
}

function getBelieverSheet_(config) {
  return getConfiguredSheet_(
    SpreadsheetApp.openById(config.believerSheetId),
    config.believerSheetTab,
    "信徒資料總表"
  );
}

function getRegistrationSheet_(config, month) {
  const monthConfig = config.months[month.sheetName];
  return getConfiguredSheet_(
    SpreadsheetApp.openById(monthConfig.spreadsheetId),
    monthConfig.sheetTab,
    month.defaultTab
  );
}

function submitRegistration_(data) {
  const month = getMonthSettings_(data.sheetName);
  const config = getRequiredSubmissionConfig_(month);
  const contactName = String(data.contactName || "").trim();
  const phone = normalizePhone_(data.phone);
  const address = String(data.address || "").trim();
  const requestId = String(data.requestId || "").trim();
  const buyunPeople = parseParticipants_(data.buyunNames, "補運");
  const buchaikuPeople = parseParticipants_(data.buchaikuNames, "補財庫");
  const buyunItems = String(data.BuyunItems || "").trim();
  const buchaikuItems = String(data.BuchaikuItems || "").trim();
  const newbieItems = String(data.newbieItems || "").trim();
  const unitAmounts = getRegistrationUnitAmounts_(month);
  const totalAmount =
    buyunPeople.length * unitAmounts.Buyun +
    buchaikuPeople.length * unitAmounts.Buchaiku;

  if (!contactName || contactName.length > 100 || !/^09\d{8}$/.test(phone)) {
    throw new Error("聯絡人姓名或手機號碼格式不正確。");
  }
  if (!address) throw new Error("請填寫聯絡人地址。");
  if (
    (!buyunPeople.length && !buchaikuPeople.length) ||
    (buyunPeople.length && !buyunItems) ||
    (buchaikuPeople.length && !buchaikuItems)
  ) {
    throw new Error("請至少填寫一位補運或補財庫參加者的姓名及出生年。");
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
    const cacheKey = `jun-sep-registration:${requestId}`;
    const priorResult = cache.get(cacheKey);
    if (priorResult) return JSON.parse(priorResult);

    const now = new Date();
    const issuedAt = formatDateTime_(now);
    const incomeSheet = getIncomeSheet_(config);
    const registrationSheet = getRegistrationSheet_(config, month);
    ensureIncomeHeaders_(incomeSheet);
    ensureRegistrationHeaders_(registrationSheet);

    const participants = buyunPeople.concat(buchaikuPeople);
    const details = [];
    if (buyunItems) details.push(`補運：${buyunItems}`);
    if (buchaikuItems) details.push(`補財庫：${buchaikuItems}`);
    if (newbieItems) details.push(`新增/更新：${newbieItems}`);
    const receiptCategories = [
      {
        subject: "補運",
        specification: month.buyunSpecification,
        count: buyunPeople.length,
        amount: buyunPeople.length * unitAmounts.Buyun
      },
      {
        subject: "補財庫",
        specification: month.buchaikuSpecification,
        count: buchaikuPeople.length,
        amount: buchaikuPeople.length * unitAmounts.Buchaiku
      }
    ].filter(category => category.count > 0);
    const subjects = receiptCategories.map(category => category.subject);
    const specifications = receiptCategories.map(category => category.specification);
    const categoryCounts = receiptCategories.map(category => category.count).join("\n");
    const receiptNo = createReceiptNo_(incomeSheet, now);
    const qrUrl = buildReceiptQrUrl_(config.webAppUrl, receiptNo);
    const systemNote = receiptCategories.map(category =>
      `${category.subject}${category.specification}人數${category.count}人金額為${category.amount.toLocaleString("en-US")}元`
    ).join("\n");
    const pdfFile = createRegistrationPdf_(config.receiptFolderId, {
      eventTitle: month.eventTitle,
      receiptNo,
      issuedAt,
      primaryName: participants[0].name,
      address,
      subjects: subjects.join("\n"),
      specifications: specifications.join("\n"),
      details: details.join("\n"),
      totalAmount,
      count: categoryCounts,
      systemNote,
      qrUrl
    });

    let registrationRow = 0;
    let incomeRow = 0;
    try {
      registrationSheet.appendRow([
        now, contactName, phone, buyunItems, buchaikuItems, newbieItems, totalAmount
      ]);
      registrationRow = registrationSheet.getLastRow();
      incomeSheet.appendRow([
        receiptNo, issuedAt, participants[0].name, address, "收入",
        subjects.join("\n"), specifications.join("\n"), totalAmount,
        categoryCounts, systemNote,
        "未收", pdfFile.getUrl(), formatDate_(now), "LTG官方Line"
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
          cleanupErrors.push(`報名表回復失敗：${cleanupError.message}`);
        }
      }
      try {
        pdfFile.setTrashed(true);
      } catch (cleanupError) {
        cleanupErrors.push(`收據 PDF 清理失敗：${cleanupError.message}`);
      }
      if (cleanupErrors.length) {
        throw new Error(
          `${error.message || error}；${cleanupErrors.join("；")}，請檢查報名表及收入表。`
        );
      }
      throw error;
    }

    const telegramResult = sendTelegramMessage_(
      config.telegramBotToken,
      config.telegramChatId,
      [
        `🔔 【${month.eventTitle} - 收到新報名】`,
        `填單時間：${issuedAt}`,
        `收據編號：${receiptNo}`,
        `聯絡人：${contactName}`,
        `電話：${phone}`,
        `補運項目：${buyunItems || "無"}`,
        `補財庫項目：${buchaikuItems || "無"}`,
        `新增/更新：${newbieItems || "無"}`,
        `💰 總金額：${totalAmount} 元`,
        `收據 PDF：${pdfFile.getUrl()}`
      ].join("\n")
    );
    const result = {
      status: "success",
      receiptNo,
      pdfUrl: pdfFile.getUrl(),
      count: participants.length,
      totalAmount,
      telegramStatus: telegramResult.status,
      telegramError: telegramResult.message || ""
    };
    cache.put(cacheKey, JSON.stringify(result), SETTINGS.idempotencyTtlSeconds);
    return result;
  } finally {
    lock.releaseLock();
  }
}

function ensureIncomeHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(INCOME_HEADERS);
    return;
  }
  const actual = sheet.getRange(1, 1, 1, INCOME_HEADERS.length)
    .getDisplayValues()[0].map(normalizeHeader_);
  const expected = INCOME_HEADERS.map(normalizeHeader_);
  if (expected.some((value, index) => actual[index] !== value)) {
    throw new Error("收入表標題欄與收據系統格式不符，未寫入報名資料。");
  }
}

function ensureRegistrationHeaders_(sheet) {
  if (sheet.getLastRow() === 0) {
    sheet.appendRow(REGISTRATION_HEADERS);
    return;
  }
  const actual = sheet.getRange(1, 1, 1, REGISTRATION_HEADERS.length)
    .getDisplayValues()[0].map(normalizeHeader_);
  const expected = REGISTRATION_HEADERS.map(normalizeHeader_);
  if (expected.some((value, index) => actual[index] !== value)) {
    throw new Error("六月／九月聖誕報名表標題欄與既有欄位不符。");
  }
}

function buildReceiptQrUrl_(webAppUrl, receiptNo) {
  const baseUrl = String(webAppUrl || "").trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(baseUrl)) {
    throw new Error(
      "GAS_WEB_APP_URL_GM_TS_ND 必須是有效的 Apps Script /exec 網址。"
    );
  }
  return `${baseUrl}?receipt=${encodeURIComponent(receiptNo)}`;
}

function createReceiptNo_(incomeSheet, date) {
  const datePrefix = formatDate_(date).replace(/-/g, "");
  let latestSerial = 0;
  const lastRow = incomeSheet.getLastRow();
  if (lastRow > 1) {
    incomeSheet.getRange(2, 1, lastRow - 1, 1).getDisplayValues().forEach(row => {
      const match = String(row[0] || "").match(/^LTG-(\d{8})-(\d{3})$/);
      if (match && match[1] === datePrefix) {
        latestSerial = Math.max(latestSerial, Number(match[2]));
      }
    });
  }
  if (latestSerial >= 999) throw new Error("今日收據流水號已達 999 筆上限。");
  return `LTG-${datePrefix}-${String(latestSerial + 1).padStart(3, "0")}`;
}

function createRegistrationPdf_(folderId, receipt) {
  const fields = [
    ["開立時間", receipt.issuedAt], ["收據編號", receipt.receiptNo],
    ["信徒姓名", receipt.primaryName], ["地址", receipt.address || "無"],
    ["辦理項目", "收入"], ["科目", receipt.subjects],
    ["規格", receipt.specifications], ["詳細內容", receipt.details || "無"],
    ["收到金額", `NT$ ${Number(receipt.totalAmount).toLocaleString("en-US")}`],
    ["選項人數", receipt.count], ["系統備註", receipt.systemNote],
    ["經手人", "LTG官方Line"], ["經手人備註", "未收款"]
  ];
  const fieldMarkup = fields.map(([label, value]) =>
    `<p><b>${htmlEscape_(label)}：</b>${htmlEscape_(value).replace(/\n/g, "；")}</p>`
  ).join("");
  const qrSvg = createQrSvg_(receipt.qrUrl);
  const copyMarkup = title => `
    <section class="receipt-copy">
      <h1>龍天宮 ${receipt.eventTitle}${title}</h1>
      <div class="copy-content"><div class="receipt-fields">${fieldMarkup}</div>${qrSvg}</div>
      <div class="signature"><span><b>收訖/蓋章：</b><i></i></span><span class="seal">龍天宮<br>管委會</span></div>
    </section>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A5 portrait;margin:0}*{box-sizing:border-box}
    html,body{width:148mm;height:210mm;margin:0;padding:0}
    body{font-family:Arial,"Noto Sans CJK TC","Microsoft JhengHei",sans-serif;color:#333}
    .page{width:148mm;height:210mm;padding:7mm;display:grid;grid-template-rows:minmax(0,1fr) 4mm minmax(0,1fr);page-break-inside:avoid}
    .receipt-copy{position:relative;min-height:0;padding:5mm 4mm 18mm;border:1px solid #8B0000;background:#FFFDF0;overflow:hidden}
    h1{margin:0 0 3mm;text-align:center;color:#8B0000;font-size:12pt;font-weight:normal}
    .copy-content{display:flex;align-items:flex-start;justify-content:space-between;gap:2mm}
    .receipt-fields{min-width:0;flex:1}
    .receipt-fields p{margin:0 0 1mm;font-size:7.5pt;line-height:1.15;overflow-wrap:anywhere;word-break:break-word}
    .qr-code{width:34mm;height:34mm;flex:0 0 34mm}
    .signature{position:absolute;right:4mm;bottom:3mm;left:4mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:8pt}
    .signature i{display:inline-block;width:29mm;margin-left:2mm;border-bottom:1px solid #8B0000}
    .seal{display:flex;width:16mm;height:16mm;align-items:center;justify-content:center;border:3px double #B22222;color:#B22222;font-size:8pt;font-weight:bold;text-align:center}
    .cut-line{border-top:1px dashed #8B0000}
  </style></head><body><main class="page">
    ${copyMarkup("收執聯")}<div class="cut-line"></div>${copyMarkup("存根聯")}
  </main></body></html>`;
  const pdfBlob = Utilities.newBlob(html, "text/html", `${receipt.receiptNo}.html`)
    .getAs(MimeType.PDF).setName(`${receipt.receiptNo}.pdf`);
  const file = DriveApp.getFolderById(folderId).createFile(pdfBlob);
  file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  return file;
}

function createQrSvg_(text) {
  const version = 8;
  const size = version * 4 + 17;
  const bytes = String(text).split("").map(character => character.charCodeAt(0));
  if (bytes.some(byte => byte > 127) || bytes.length > 152) {
    throw new Error("收據 QR Code 連結長度超出目前可產生的範圍。");
  }
  const bits = [];
  appendQrBits_(bits, 0x4, 4);
  appendQrBits_(bits, bytes.length, 8);
  bytes.forEach(byte => appendQrBits_(bits, byte, 8));
  const dataBitCapacity = 154 * 8;
  for (let index = 0; index < Math.min(4, dataBitCapacity - bits.length); index += 1) {
    bits.push(0);
  }
  while (bits.length % 8) bits.push(0);
  const dataCodewords = [];
  for (let index = 0; index < bits.length; index += 8) {
    dataCodewords.push(bitsToNumber_(bits, index, 8));
  }
  for (let pad = 0; dataCodewords.length < 154; pad += 1) {
    dataCodewords.push(pad % 2 === 0 ? 0xEC : 0x11);
  }
  const blocks = [
    dataCodewords.slice(0, 38), dataCodewords.slice(38, 76),
    dataCodewords.slice(76, 115), dataCodewords.slice(115, 154)
  ];
  const errorBlocks = blocks.map(block => qrErrorCorrection_(block, 22));
  const codewords = [];
  for (let index = 0; index < 39; index += 1) {
    blocks.forEach(block => { if (index < block.length) codewords.push(block[index]); });
  }
  for (let index = 0; index < 22; index += 1) {
    errorBlocks.forEach(block => codewords.push(block[index]));
  }
  if (codewords.length !== 242) throw new Error("QR Code 編碼長度不正確。");

  const matrix = Array.from({ length: size }, () => Array(size).fill(null));
  const setFunction = (x, y, dark) => { matrix[y][x] = Boolean(dark); };
  for (let index = 0; index < size; index += 1) {
    if (matrix[6][index] === null) setFunction(index, 6, index % 2 === 0);
    if (matrix[index][6] === null) setFunction(6, index, index % 2 === 0);
  }
  [6, 24, 42].forEach(centerY => {
    [6, 24, 42].forEach(centerX => {
      if ((centerX === 6 && centerY === 6) ||
          (centerX === 42 && centerY === 6) ||
          (centerX === 6 && centerY === 42)) return;
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          setFunction(
            centerX + dx, centerY + dy,
            Math.max(Math.abs(dx), Math.abs(dy)) !== 1
          );
        }
      }
    });
  });
  const drawFinder = (centerX, centerY) => {
    for (let dy = -1; dy <= 7; dy += 1) {
      for (let dx = -1; dx <= 7; dx += 1) {
        const x = centerX + dx;
        const y = centerY + dy;
        if (x < 0 || y < 0 || x >= size || y >= size) continue;
        const inside = dx >= 0 && dx <= 6 && dy >= 0 && dy <= 6;
        const distance = Math.max(Math.abs(dx - 3), Math.abs(dy - 3));
        setFunction(x, y, inside && distance !== 2);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(size - 7, 0);
  drawFinder(0, size - 7);
  const formatData = 0;
  let formatRemainder = formatData;
  for (let index = 0; index < 10; index += 1) {
    formatRemainder =
      (formatRemainder << 1) ^ (((formatRemainder >>> 9) & 1) * 0x537);
  }
  const formatBits = ((formatData << 10) | formatRemainder) ^ 0x5412;
  for (let index = 0; index <= 5; index += 1) {
    setFunction(8, index, ((formatBits >>> index) & 1) !== 0);
  }
  setFunction(8, 7, ((formatBits >>> 6) & 1) !== 0);
  setFunction(8, 8, ((formatBits >>> 7) & 1) !== 0);
  setFunction(7, 8, ((formatBits >>> 8) & 1) !== 0);
  for (let index = 9; index < 15; index += 1) {
    setFunction(14 - index, 8, ((formatBits >>> index) & 1) !== 0);
  }
  for (let index = 0; index < 8; index += 1) {
    setFunction(size - 1 - index, 8, ((formatBits >>> index) & 1) !== 0);
  }
  for (let index = 8; index < 15; index += 1) {
    setFunction(8, size - 15 + index, ((formatBits >>> index) & 1) !== 0);
  }
  setFunction(8, size - 8, true);
  let versionRemainder = version;
  for (let index = 0; index < 12; index += 1) {
    versionRemainder =
      (versionRemainder << 1) ^ (((versionRemainder >>> 11) & 1) * 0x1F25);
  }
  const versionBits = (version << 12) | versionRemainder;
  for (let index = 0; index < 18; index += 1) {
    const bit = ((versionBits >>> index) & 1) !== 0;
    const x = size - 11 + (index % 3);
    const y = Math.floor(index / 3);
    setFunction(x, y, bit);
    setFunction(y, x, bit);
  }
  const dataBits = [];
  codewords.forEach(codeword => appendQrBits_(dataBits, codeword, 8));
  let bitIndex = 0;
  let upward = true;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right -= 1;
    for (let vert = 0; vert < size; vert += 1) {
      const y = upward ? size - 1 - vert : vert;
      for (let offset = 0; offset < 2; offset += 1) {
        const x = right - offset;
        if (matrix[y][x] !== null) continue;
        let dark = bitIndex < dataBits.length && dataBits[bitIndex] === 1;
        bitIndex += 1;
        if ((x + y) % 2 === 0) dark = !dark;
        matrix[y][x] = dark;
      }
    }
    upward = !upward;
  }
  if (bitIndex < dataBits.length) throw new Error("QR Code 矩陣空間不足。");
  const path = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (matrix[y][x]) path.push(`M${x + 4} ${y + 4}h1v1h-1z`);
    }
  }
  return `<svg class="qr-code" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size + 8} ${size + 8}" shape-rendering="crispEdges" role="img" aria-label="收據 QR Code"><rect width="100%" height="100%" fill="#fff"/><path d="${path.join("")}" fill="#000"/></svg>`;
}

function appendQrBits_(bits, value, length) {
  for (let index = length - 1; index >= 0; index -= 1) {
    bits.push((value >>> index) & 1);
  }
}

function bitsToNumber_(bits, offset, length) {
  let value = 0;
  for (let index = 0; index < length; index += 1) {
    value = (value << 1) | bits[offset + index];
  }
  return value;
}

function qrMultiply_(left, right) {
  let product = 0;
  for (let index = 7; index >= 0; index -= 1) {
    product = (product << 1) ^ ((product >>> 7) * 0x11D);
    product ^= ((right >>> index) & 1) * left;
  }
  return product;
}

function qrErrorCorrection_(data, degree) {
  let generator = [1];
  let root = 1;
  for (let rootIndex = 0; rootIndex < degree; rootIndex += 1) {
    const next = Array(generator.length + 1).fill(0);
    generator.forEach((coefficient, index) => {
      next[index] ^= coefficient;
      next[index + 1] ^= qrMultiply_(coefficient, root);
    });
    generator = next;
    root = qrMultiply_(root, 2);
  }
  const result = Array(degree).fill(0);
  data.forEach(value => {
    const factor = value ^ result.shift();
    result.push(0);
    for (let index = 0; index < degree; index += 1) {
      result[index] ^= qrMultiply_(generator[index + 1], factor);
    }
  });
  return result;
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
  return ContentService.createTextOutput(JSON.stringify(value))
    .setMimeType(ContentService.MimeType.JSON);
}

function respondToGet_(value, callback) {
  const callbackName = String(callback || "");
  if (!callbackName) return responseJSON_(value);
  if (!/^[A-Za-z_$][A-Za-z0-9_$]{0,80}$/.test(callbackName)) {
    return responseJSON_({ status: "error", message: "查詢回呼名稱無效。" });
  }
  return ContentService.createTextOutput(
    `${callbackName}(${JSON.stringify(value)});`
  ).setMimeType(ContentService.MimeType.JAVASCRIPT);
}
