const SETTINGS = {
  registrationSheetName: "光明燈太歲年斗",
  timezone: "Asia/Taipei",
  idempotencyTtlSeconds: 21600,
  fiveMainTypes: ["大上帝", "二上帝", "中殿", "天上聖母", "財神爺"],
  categories: {
    light: {
      subject: "光明燈",
      specification: "300元",
      registrationColumn: "lightItems"
    },
    light500: {
      subject: "光明燈",
      specification: "500元",
      registrationColumn: "light500Items"
    },
    taisui: {
      subject: "太歲",
      specification: "300元",
      registrationColumn: "taisuiItems"
    },
    taisui500: {
      subject: "太歲",
      specification: "500元",
      registrationColumn: "taisui500Items"
    },
    petLight: {
      subject: "光明燈",
      specification: "寵物平安燈",
      registrationColumn: "petLightItems"
    },
    peace5M: {
      subject: "五大主斗",
      specificationFromType: true,
      registrationColumn: "peace5MItems"
    },
    peace6T: {
      subject: "年斗",
      specification: "6000元",
      registrationColumn: "peace6TItems"
    },
    peace5T: {
      subject: "年斗",
      specification: "5000元",
      registrationColumn: "peace5TItems"
    },
    peace3T: {
      subject: "年斗",
      specification: "3000元",
      registrationColumn: "peace3TItems"
    },
    peace1T: {
      subject: "年斗",
      specification: "1000元",
      registrationColumn: "peace1TItems"
    }
  }
};

const REGISTRATION_HEADERS = [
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
];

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
          unitAmounts: getGuangmingUnitAmounts_()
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
            `gm-ts-nd-registration:${requestId}`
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
    const incomeSheet = getIncomeSheet_(getScriptConfig_());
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
  try {
    const action = String(data.action || "submitRegistration");
    if (action === "submitRegistration") {
      return responseJSON_(submitRegistration_(data));
    }
    if (action === "getRegistrationConfig") {
      return responseJSON_({
        status: "success",
        unitAmounts: getGuangmingUnitAmounts_()
      });
    }
    if (action === "lookupAddress") {
      return responseJSON_(lookupBelieverAddress_(data));
    }
    return responseJSON_({ status: "error", message: "不支援的報名操作。" });
  } catch (error) {
    console.error(error);
    const requestId = String(data.requestId || "");
    if (/^[\w-]{16,80}$/.test(requestId)) {
      CacheService.getScriptCache().put(
        `gm-ts-nd-registration:${requestId}`,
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
    believerSheetTab: properties.getProperty("SHEET_BELIEVER_TAB") || ""
  };
}

function getRequiredSubmissionConfig_() {
  const config = getScriptConfig_();
  const required = [
    ["SHEET_INCOME_ID", config.incomeSheetId],
    ["SHEET_CATEGORY_ID", config.categorySheetId],
    ["RECEIPT_PDF_FOLDER_ID", config.receiptFolderId],
    ["GAS_WEB_APP_URL_GM_TS_ND", config.webAppUrl]
  ];
  const missing = required.filter(([, value]) => !value).map(([key]) => key);
  if (missing.length) {
    throw new Error(`Apps Script 指令碼屬性尚未設定：${missing.join("、")}`);
  }
  return config;
}

function authorizeGmTsNdDriveAccess() {
  const folderId = PropertiesService.getScriptProperties()
    .getProperty("RECEIPT_PDF_FOLDER_ID");
  if (!folderId) {
    throw new Error("Apps Script 指令碼屬性尚未設定：RECEIPT_PDF_FOLDER_ID");
  }
  const testFile = DriveApp
    .getFolderById(folderId)
    .createFile(Utilities.newBlob(
      "Guangming receipt authorization test",
      "text/plain",
      "GM-TS-ND-Drive-authorization.txt"
    ));
  testFile.setTrashed(true);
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

function getCategorySheet_(config) {
  const spreadsheet = SpreadsheetApp.openById(config.categorySheetId);
  return getConfiguredSheet_(
    spreadsheet,
    config.categorySheetTab,
    "收入科目金額"
  );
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
  if (rows.length < 2) {
    return { status: "success", addresses: [] };
  }
  const addressColumn = findHeaderColumn_(rows[0], ["地址", "住址"], -1);
  if (addressColumn < 0) {
    throw new Error("信徒資料總表找不到「地址」或「住址」欄位標題。");
  }

  const addresses = [];
  for (let rowIndex = 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (
      normalizePhone_(row[0]) === phone &&
      String(row[3] || "").trim() === name
    ) {
      addUnique_(addresses, row[addressColumn]);
    }
  }
  return { status: "success", addresses };
}

function getGuangmingUnitAmounts_() {
  const config = getScriptConfig_();
  if (!config.categorySheetId) {
    throw new Error("Apps Script 指令碼屬性尚未設定：SHEET_CATEGORY_ID");
  }
  const rows = getCategorySheet_(config).getDataRange().getDisplayValues();
  const header = findCategoryHeader_(rows);
  const subjectColumn = findHeaderColumn_(header.values, ["科目", "主選項"], -1);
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
    throw new Error("收入科目金額工作表找不到「科目、規格、金額」標題。");
  }

  const unitAmounts = {};
  Object.entries(SETTINGS.categories).forEach(([categoryId, category]) => {
    if (categoryId === "peace5M") {
      unitAmounts[categoryId] = {};
      SETTINGS.fiveMainTypes.forEach(type => {
        unitAmounts[categoryId][type] = findCategoryAmount_(
          rows,
          header.rowIndex,
          subjectColumn,
          specificationColumn,
          amountColumn,
          category.subject,
          type,
          true
        );
      });
      return;
    }
    unitAmounts[categoryId] = findCategoryAmount_(
      rows,
      header.rowIndex,
      subjectColumn,
      specificationColumn,
      amountColumn,
      category.subject,
      category.specification,
      false
    );
  });
  return unitAmounts;
}

function findCategoryAmount_(
  rows,
  headerRowIndex,
  subjectColumn,
  specificationColumn,
  amountColumn,
  subject,
  specification,
  allowZero
) {
  const matches = [];
  for (let rowIndex = headerRowIndex + 1; rowIndex < rows.length; rowIndex += 1) {
    const row = rows[rowIndex];
    if (
      String(row[subjectColumn] || "").trim() === subject &&
      String(row[specificationColumn] || "").trim() === specification
    ) {
      matches.push(row[amountColumn]);
    }
  }
  if (matches.length !== 1) {
    throw new Error(
      `收入科目金額工作表「${subject}／${specification}」需恰有一筆設定。`
    );
  }
  return parseUnitAmount_(matches[0], allowZero, subject, specification);
}

function findCategoryHeader_(rows) {
  for (let rowIndex = 0; rowIndex < Math.min(rows.length, 10); rowIndex += 1) {
    const row = rows[rowIndex];
    if (
      findHeaderColumn_(row, ["科目", "主選項"], -1) >= 0 &&
      findHeaderColumn_(row, ["規格", "次選項"], -1) >= 0 &&
      findHeaderColumn_(row, ["金額", "金額(元)", "金額（元）"], -1) >= 0
    ) {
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

function parseUnitAmount_(value, allowZero, subject, specification) {
  const text = String(value || "")
    .replace(/NT\$/gi, "")
    .replace(/[,\s元$]/g, "")
    .trim();
  if (!text && allowZero) {
    return 0;
  }
  const amount = Number(text);
  if (
    !Number.isFinite(amount) ||
    !Number.isInteger(amount) ||
    amount < 0 ||
    (!allowZero && amount === 0)
  ) {
    throw new Error(
      `收入科目金額「${subject}／${specification}」必須是${allowZero ? "非負" : "正"}整數。`
    );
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

function parseRegistrationItems_(value) {
  let items;
  try {
    items = JSON.parse(String(value || "[]"));
  } catch (error) {
    throw new Error("報名項目資料格式錯誤。");
  }
  if (!Array.isArray(items) || !items.length) {
    throw new Error("請至少填寫一位報名參加者。");
  }

  return items.map(item => {
    const categoryId = String(item && item.categoryId || "");
    const category = SETTINGS.categories[categoryId];
    const name = String(item && item.name || "").trim();
    const year = String(item && item.year || "").trim();
    const type = String(item && item.type || "").trim();
    if (
      !category ||
      !name ||
      name.length > 100 ||
      !/^\d{1,3}$/.test(year) ||
      Number(year) < 1
    ) {
      throw new Error("參加者姓名、出生年或報名項目無效。");
    }
    if (type.length > 100) {
      throw new Error("報名類型文字過長。");
    }
    if (
      (categoryId === "peace5M" && !SETTINGS.fiveMainTypes.includes(type)) ||
      (categoryId === "petLight" && !type)
    ) {
      throw new Error("五大主斗或寵物平安燈類型無效。");
    }
    return { categoryId, name, year, type };
  });
}

function getCategoryUnitPrice_(categoryId, type, unitAmounts) {
  const amount = categoryId === "peace5M"
    ? unitAmounts.peace5M[type]
    : unitAmounts[categoryId];
  if (!Number.isInteger(amount) || amount < 0) {
    throw new Error(`找不到「${categoryId}」的有效金額設定。`);
  }
  return amount;
}

function formatGanZhiYear_(year) {
  const stems = ["甲", "乙", "丙", "丁", "戊", "己", "庚", "辛", "壬", "癸"];
  const branches = ["子", "丑", "寅", "卯", "辰", "巳", "午", "未", "申", "酉", "戌", "亥"];
  const westernYear = Number(year) + 1911;
  return `${stems[(westernYear - 4) % 10]}${branches[(westernYear - 4) % 12]}年`;
}

function buildRegistrationDetails_(items) {
  const groupedItems = {};
  Object.keys(SETTINGS.categories).forEach(categoryId => {
    groupedItems[categoryId] = [];
  });
  const detailLines = [];

  items.forEach(item => {
    const category = SETTINGS.categories[item.categoryId];
    const itemIndex = groupedItems[item.categoryId].length + 1;
    const type = item.type ? `【${item.type}】` : "";
    const detail =
      `${itemIndex}. ${item.name} 民國${item.year} ${formatGanZhiYear_(item.year)}${type}`;
    groupedItems[item.categoryId].push(detail);
    detailLines.push(`${category.subject} ${detail}`);
  });
  return { groupedItems, detailLines };
}

function buildReceiptCategories_(items, unitAmounts) {
  const categories = [];
  const categoriesByKey = {};
  items.forEach(item => {
    const category = SETTINGS.categories[item.categoryId];
    const specification = category.specificationFromType
      ? item.type
      : category.specification;
    const key = `${category.subject}\u0000${specification}`;
    if (!categoriesByKey[key]) {
      categoriesByKey[key] = {
        subject: category.subject,
        specification,
        count: 0,
        amount: 0
      };
      categories.push(categoriesByKey[key]);
    }
    categoriesByKey[key].count += 1;
    categoriesByKey[key].amount += getCategoryUnitPrice_(
      item.categoryId,
      item.type,
      unitAmounts
    );
  });
  return categories;
}

function submitRegistration_(data) {
  const config = getRequiredSubmissionConfig_();
  const contactName = String(data.contactName || "").trim();
  const phone = normalizePhone_(data.phone);
  const address = String(data.address || "").trim();
  const newbieItems = String(data.newbieItems || "").trim();
  const requestId = String(data.requestId || "").trim();
  const items = parseRegistrationItems_(data.participants);

  if (!contactName || contactName.length > 100 || !/^09\d{8}$/.test(phone)) {
    throw new Error("聯絡人姓名或手機號碼格式不正確。");
  }
  if (!address) {
    throw new Error("請填寫聯絡人地址。");
  }
  if (!/^[\w-]{16,80}$/.test(requestId)) {
    throw new Error("送出識別碼無效，請重新整理頁面後再試。");
  }

  const unitAmounts = getGuangmingUnitAmounts_();
  const totalAmount = items.reduce(
    (total, item) =>
      total + getCategoryUnitPrice_(item.categoryId, item.type, unitAmounts),
    0
  );
  if (Number(data.total) !== totalAmount) {
    throw new Error("報名金額與收入科目金額工作表不一致，請重新確認後送出。");
  }

  const lock = LockService.getScriptLock();
  lock.waitLock(30000);
  try {
    const cache = CacheService.getScriptCache();
    const cacheKey = `gm-ts-nd-registration:${requestId}`;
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

    const { groupedItems, detailLines } = buildRegistrationDetails_(items);
    const receiptCategories = buildReceiptCategories_(items, unitAmounts);
    const subjects = receiptCategories.map(category => category.subject);
    const specifications = receiptCategories.map(category => category.specification);
    const categoryCounts = receiptCategories.map(category => category.count).join("\n");
    const receiptNo = createReceiptNo_(incomeSheet, now);
    const qrUrl = buildReceiptQrUrl_(config.webAppUrl, receiptNo);
    const systemNote = receiptCategories.map(category =>
      `${category.subject}${category.specification}人數${category.count}人金額為${category.amount.toLocaleString("en-US")}元`
    ).join("\n");
    const details = [
      ...detailLines,
      newbieItems ? `新增/更新：${newbieItems}` : ""
    ].filter(Boolean).join("\n");
    const pdfFile = createRegistrationPdf_(config.receiptFolderId, {
      receiptNo,
      issuedAt,
      primaryName: items[0].name,
      address,
      subjects: subjects.join("\n"),
      specifications: specifications.join("\n"),
      details,
      totalAmount,
      count: categoryCounts,
      systemNote,
      qrUrl
    });

    let registrationRow = 0;
    let incomeRow = 0;
    try {
      registrationSheet.appendRow([
        now,
        contactName,
        phone,
        groupedItems.light.join(" ｜ "),
        groupedItems.light500.join(" ｜ "),
        groupedItems.taisui.join(" ｜ "),
        groupedItems.taisui500.join(" ｜ "),
        groupedItems.petLight.join(" ｜ "),
        groupedItems.peace5M.join(" ｜ "),
        groupedItems.peace6T.join(" ｜ "),
        groupedItems.peace5T.join(" ｜ "),
        groupedItems.peace3T.join(" ｜ "),
        groupedItems.peace1T.join(" ｜ "),
        newbieItems,
        totalAmount
      ]);
      registrationRow = registrationSheet.getLastRow();

      incomeSheet.appendRow([
        receiptNo,
        issuedAt,
        items[0].name,
        address,
        "收入",
        subjects.join("\n"),
        specifications.join("\n"),
        totalAmount,
        categoryCounts,
        systemNote,
        "未收",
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
          cleanupErrors.push(`光明燈報名表回復失敗：${cleanupError.message}`);
        }
      }
      try {
        pdfFile.setTrashed(true);
      } catch (cleanupError) {
        cleanupErrors.push(`收據 PDF 清理失敗：${cleanupError.message}`);
      }
      if (cleanupErrors.length) {
        throw new Error(
          `${error.message || error}；${cleanupErrors.join("；")}，請檢查試算表及收據資料夾。`
        );
      }
      throw error;
    }

    const formattedTime = now.toLocaleString("zh-TW", {
      timeZone: SETTINGS.timezone
    });
    const telegramResult = sendTelegramMessage_(
      config.telegramBotToken,
      config.telegramChatId,
      [
        "🔔 【光明燈太歲年斗 - 收到新報名】",
        `填單時間：${formattedTime}`,
        `聯絡人：${contactName}`,
        `電話：${phone}`,
        `光明燈項目：${groupedItems.light.join(" ｜ ")}`,
        `光明燈_500元項目：${groupedItems.light500.join(" ｜ ")}`,
        `太歲項目：${groupedItems.taisui.join(" ｜ ")}`,
        `太歲_500元項目：${groupedItems.taisui500.join(" ｜ ")}`,
        `寵物平安燈項目：${groupedItems.petLight.join(" ｜ ")}`,
        `五大主斗項目：${groupedItems.peace5M.join(" ｜ ")}`,
        ...(groupedItems.peace5M.length
          ? ["(此次金額未計算，詳細請洽宮𥚃確認)"]
          : []),
        `平安主斗陸仟項目：${groupedItems.peace6T.join(" ｜ ")}`,
        `平安主斗伍仟項目：${groupedItems.peace5T.join(" ｜ ")}`,
        `平安主斗參仟項目：${groupedItems.peace3T.join(" ｜ ")}`,
        `平安主斗壹仟項目：${groupedItems.peace1T.join(" ｜ ")}`,
        `新增/更新：${newbieItems}`,
        `💰 總金額：${totalAmount} 元`,
        `收據編號：${receiptNo}`,
        `收據 PDF：${pdfFile.getUrl()}`
      ].join("\n")
    );
    const result = {
      status: "success",
      receiptNo,
      qrUrl,
      pdfUrl: pdfFile.getUrl(),
      count: items.length,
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
    sheet.appendRow(REGISTRATION_HEADERS);
    return;
  }
  const headers = sheet
    .getRange(1, 1, 1, REGISTRATION_HEADERS.length)
    .getDisplayValues()[0]
    .map(normalizeHeader_);
  const expected = REGISTRATION_HEADERS.map(normalizeHeader_);
  if (expected.some((value, index) => headers[index] !== value)) {
    throw new Error("光明燈報名表標題欄與既有欄位不符，未寫入報名資料。");
  }
}

function buildReceiptQrUrl_(webAppUrl, receiptNo) {
  const baseUrl = String(webAppUrl || "").trim();
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[^/]+\/exec$/.test(baseUrl)) {
    throw new Error("GAS_WEB_APP_URL_GM_TS_ND 必須是有效的 Apps Script /exec 網址。");
  }
  return `${baseUrl}?receipt=${encodeURIComponent(receiptNo)}`;
}

function createReceiptNo_(incomeSheet, date) {
  const datePrefix = formatDate_(date).replace(/-/g, "");
  const lastRow = incomeSheet.getLastRow();
  let latestSerial = 0;
  if (lastRow > 1) {
    const receiptNumbers = incomeSheet
      .getRange(2, 1, lastRow - 1, 1)
      .getDisplayValues();
    const prefix = `LTG-${datePrefix}-`;
    receiptNumbers.forEach(row => {
      const receiptNo = String(row[0] || "");
      if (!receiptNo.startsWith(prefix)) {
        return;
      }
      const match = receiptNo.match(/^LTG-\d{8}-(\d{3})$/);
      if (match) {
        latestSerial = Math.max(latestSerial, Number(match[1]));
      }
    });
  }
  if (latestSerial >= 999) {
    throw new Error("今日收據流水號已達 999 筆上限。");
  }
  return `LTG-${datePrefix}-${String(latestSerial + 1).padStart(3, "0")}`;
}

function createRegistrationPdf_(folderId, receipt) {
  const fields = [
    ["開立時間", receipt.issuedAt],
    ["收據編號", receipt.receiptNo],
    ["信徒姓名", receipt.primaryName],
    ["地址", receipt.address || "無"],
    ["辦理項目", "收入"],
    ["科目", receipt.subjects],
    ["規格", receipt.specifications],
    ["詳細內容", receipt.details || "無"],
    ["收到金額", `NT$ ${Number(receipt.totalAmount).toLocaleString("en-US")}`],
    ["選項人數", receipt.count],
    ["系統備註", receipt.systemNote || "無"],
    ["經手人", "LTG官方Line"],
    ["經手人備註", "未收款"]
  ];
  const fieldMarkup = fields.map(([label, value]) =>
    `<p><b>${htmlEscape_(label)}：</b>${htmlEscape_(value).replace(/\n/g, "；")}</p>`
  ).join("");
  const qrSvg = createQrSvg_(receipt.qrUrl);
  const copyMarkup = title => `
    <section class="receipt-copy">
      <h1>龍天宮 ${title}</h1>
      <div class="copy-content">
        <div class="receipt-fields">${fieldMarkup}</div>
        ${qrSvg}
      </div>
      <div class="signature">
        <span><b>收訖/蓋章：</b><i></i></span>
        <span class="seal">龍天宮<br>管委會</span>
      </div>
    </section>`;
  const html = `<!doctype html><html><head><meta charset="utf-8"><style>
    @page{size:A5 portrait;margin:0}
    *{box-sizing:border-box}
    html,body{width:148mm;height:210mm;margin:0;padding:0}
    body{font-family:Arial,"Noto Sans CJK TC","Microsoft JhengHei",sans-serif;color:#333}
    .page{width:148mm;height:210mm;padding:7mm;display:grid;grid-template-rows:minmax(0,1fr) 4mm minmax(0,1fr);page-break-inside:avoid}
    .receipt-copy{position:relative;min-height:0;padding:5mm 4mm 18mm;border:1px solid #8B0000;background:#FFFDF0;overflow:hidden}
    h1{margin:0 0 3mm;text-align:center;color:#8B0000;font-size:13pt;font-weight:normal}
    .copy-content{display:flex;align-items:flex-start;justify-content:space-between;gap:2mm}
    .receipt-fields{min-width:0;flex:1}
    .receipt-fields p{margin:0 0 1mm;font-size:7.5pt;line-height:1.15;overflow-wrap:anywhere;word-break:break-word}
    .qr-code{width:34mm;height:34mm;flex:0 0 34mm}
    .signature{position:absolute;right:4mm;bottom:3mm;left:4mm;display:flex;justify-content:space-between;align-items:flex-end;font-size:8pt}
    .signature i{display:inline-block;width:29mm;margin-left:2mm;border-bottom:1px solid #8B0000}
    .seal{display:flex;width:16mm;height:16mm;align-items:center;justify-content:center;border:3px double #B22222;color:#B22222;font-size:8pt;font-weight:bold;text-align:center}
    .cut-line{border-top:1px dashed #8B0000}
  </style></head><body><main class="page">
    ${copyMarkup("光明燈太歲年斗收執聯")}
    <div class="cut-line"></div>
    ${copyMarkup("光明燈太歲年斗存根聯")}
  </main></body></html>`;
  const pdfBlob = Utilities
    .newBlob(html, "text/html", `${receipt.receiptNo}.html`)
    .getAs(MimeType.PDF)
    .setName(`${receipt.receiptNo}.pdf`);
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
  while (bits.length % 8) {
    bits.push(0);
  }
  const dataCodewords = [];
  for (let index = 0; index < bits.length; index += 8) {
    dataCodewords.push(bitsToNumber_(bits, index, 8));
  }
  for (let pad = 0; dataCodewords.length < 154; pad += 1) {
    dataCodewords.push(pad % 2 === 0 ? 0xEC : 0x11);
  }

  const blocks = [
    dataCodewords.slice(0, 38),
    dataCodewords.slice(38, 76),
    dataCodewords.slice(76, 115),
    dataCodewords.slice(115, 154)
  ];
  const errorBlocks = blocks.map(block => qrErrorCorrection_(block, 22));
  const codewords = [];
  for (let index = 0; index < 39; index += 1) {
    blocks.forEach(block => {
      if (index < block.length) {
        codewords.push(block[index]);
      }
    });
  }
  for (let index = 0; index < 22; index += 1) {
    errorBlocks.forEach(block => codewords.push(block[index]));
  }
  if (codewords.length !== 242) {
    throw new Error("QR Code 編碼長度不正確。");
  }

  const matrix = Array.from({ length: size }, () => Array(size).fill(null));
  const setFunction = (x, y, dark) => {
    matrix[y][x] = Boolean(dark);
  };
  for (let index = 0; index < size; index += 1) {
    if (matrix[6][index] === null) {
      setFunction(index, 6, index % 2 === 0);
    }
    if (matrix[index][6] === null) {
      setFunction(6, index, index % 2 === 0);
    }
  }

  [6, 24, 42].forEach(centerY => {
    [6, 24, 42].forEach(centerX => {
      if (
        (centerX === 6 && centerY === 6) ||
        (centerX === 42 && centerY === 6) ||
        (centerX === 6 && centerY === 42)
      ) {
        return;
      }
      for (let dy = -2; dy <= 2; dy += 1) {
        for (let dx = -2; dx <= 2; dx += 1) {
          setFunction(
            centerX + dx,
            centerY + dy,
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
        if (x < 0 || y < 0 || x >= size || y >= size) {
          continue;
        }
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
    if (right === 6) {
      right -= 1;
    }
    for (let vert = 0; vert < size; vert += 1) {
      const y = upward ? size - 1 - vert : vert;
      for (let offset = 0; offset < 2; offset += 1) {
        const x = right - offset;
        if (matrix[y][x] !== null) {
          continue;
        }
        let dark = bitIndex < dataBits.length && dataBits[bitIndex] === 1;
        bitIndex += 1;
        if ((x + y) % 2 === 0) {
          dark = !dark;
        }
        matrix[y][x] = dark;
      }
    }
    upward = !upward;
  }
  if (bitIndex < dataBits.length) {
    throw new Error("QR Code 矩陣空間不足。");
  }

  const path = [];
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (matrix[y][x]) {
        path.push(`M${x + 4} ${y + 4}h1v1h-1z`);
      }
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
