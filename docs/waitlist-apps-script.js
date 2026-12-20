// Waitlist endpoint for ribhus.si
// Opens the Google Sheet "Ribhus waitlist" by its id, so the script can live anywhere in the same Google account.
// Deploy > New deployment > Web app, Execute as: Me, Who has access: Anyone.
// The web app URL goes into data-endpoint on the two forms in index.html.

var SHEET_ID = '1SRVD_I_pCLm3P1X_FFkkkB7vRUKZFDvFIErEjWJSUe8';
var SHEET = 'Sheet1';

function doPost(e) {
  var p = (e && e.parameter) || {};
  var email = String(p.email || '').trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return reply({ ok: false, error: 'bad email' });
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET) || ss.getSheets()[0];
  sh.appendRow([new Date(), email, String(p.interest || ''), String(p.page || ''), String(p.referrer || '')]);
  return reply({ ok: true });
}

function doGet() {
  var ss = SpreadsheetApp.openById(SHEET_ID);
  var sh = ss.getSheetByName(SHEET) || ss.getSheets()[0];
  return reply({ ok: true, service: 'ribhus waitlist', spreadsheet: ss.getName(), id: ss.getId(), tab: sh.getName(), rows: sh.getLastRow() - 1 });
}

function reply(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
