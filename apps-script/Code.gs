const SHEET_NAME = "Visszajelzések";
const LOG_NAME = "Napló";
const DEADLINE = new Date("2027-07-31T23:59:59+02:00");
const HEADERS = ["Azonosító", "Első válasz", "Utolsó módosítás", "Család", "Részt vesz", "Létszám", "Hagyományos", "Vegetáriánus", "Gyerekmenü", "Vendégek", "Éjszakára marad", "Allergia", "Üzenet", "Zenekérés"];
const LOG_HEADERS = ["Időpont", "Azonosító", "Család", "Részt vesz", "Létszám", "Hagyományos", "Vegetáriánus", "Gyerekmenü", "Vendégek", "Éjszakára marad", "Allergia", "Üzenet", "Zenekérés"];

function doGet() {
  return ContentService.createTextOutput("A visszajelzés-szolgáltatás működik.");
}

function doPost(e) {
  if (new Date() > DEADLINE) {
    return reply({ ok: false, closed: true });
  }

  const data = JSON.parse(e.postData.contents);
  const now = new Date();
  const answer = [
    asText(data.family),
    asText(data.attending),
    data.headcount,
    data.traditional,
    data.vegetarian,
    data.kids,
    asText(data.guests),
    asText(data.overnight),
    asText(data.allergies),
    asText(data.message),
    asText(data.song)
  ];

  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  const sheet = getSheet(SHEET_NAME, HEADERS);
  const log = getSheet(LOG_NAME, LOG_HEADERS);
  const id = asText(data.id);

  const ids = sheet.getRange(1, 1, sheet.getLastRow(), 1).getValues().map(row => String(row[0]));
  const rowIndex = ids.indexOf(id) + 1;

  if (rowIndex > 1) {
    const firstAnswer = sheet.getRange(rowIndex, 2).getValue();
    sheet.getRange(rowIndex, 1, 1, HEADERS.length).setValues([[id, firstAnswer, now].concat(answer)]);
  } else {
    sheet.appendRow([id, now, now].concat(answer));
  }
  log.appendRow([now, id].concat(answer));

  lock.releaseLock();
  return reply({ ok: true });
}

function getSheet(name, headers) {
  const spreadsheet = SpreadsheetApp.getActiveSpreadsheet();
  const sheet = spreadsheet.getSheetByName(name) || spreadsheet.insertSheet(name);
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  return sheet;
}

function reply(body) {
  return ContentService
    .createTextOutput(JSON.stringify(body))
    .setMimeType(ContentService.MimeType.JSON);
}

function asText(value) {
  const text = String(value || "");
  return /^[=+\-@]/.test(text) ? "'" + text : text;
}
