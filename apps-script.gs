/**
 * Astha & Neel: RSVP + wall + song requests (Google Apps Script)
 *
 * Paste this into Extensions → Apps Script of your Google Sheet, then
 * Deploy → New deployment → Web app → Execute as: Me, Who has access: Anyone.
 * Copy the /exec URL into config.js → RSVP_ENDPOINT.
 *
 * Tabs (created automatically with header rows):
 *   RSVPs  – one row per RSVP (name, coming yes/no, plus one)
 *   Wall   – messages for the wall. Untick "Show" to hide one from the site.
 *   Songs  – Sangeet DJ requests
 */

const RSVP_HEADERS = ['Timestamp', 'Code', 'Name', 'Group', 'Invited to', 'Coming', 'Plus one', 'Plus one name'];
const WALL_HEADERS = ['Timestamp', 'Code', 'Name', 'Message', 'Show'];
const SONG_HEADERS = ['Timestamp', 'Code', 'Name', 'Group', 'Song'];
const WALL_LIMIT = 200;

/* Leave empty if this script was opened from the Sheet (Extensions → Apps Script).
   If you created it separately at script.google.com, paste the Sheet's ID here:
   the long part of the Sheet URL between /d/ and /edit. */
const SHEET_ID = '';

function book() {
  return SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const ss = book();
    const now = new Date();

    if (data.type === 'rsvp') {
      const invited = Array.isArray(data.invited) ? data.invited : [];
      sheet(ss, 'RSVPs', RSVP_HEADERS).appendRow([
        now, clip(data.code, 60), clip(data.name, 120), clip(data.group, 30),
        invited.join(', '), data.coming === 'yes' ? 'yes' : 'no',
        data.coming === 'yes' && data.plusOne === 'yes' ? 'yes' : 'no',
        clip(data.plusOneName, 120)
      ]);
      return json({ ok: true });
    }

    if (data.type === 'wall') {
      const msg = clip(data.message, 400).trim();
      if (!msg) return json({ ok: false, error: 'Empty message' });
      const sh = sheet(ss, 'Wall', WALL_HEADERS);
      sh.appendRow([now, clip(data.code, 60), clip(data.name, 120), msg, true]);
      sh.getRange(sh.getLastRow(), 5).insertCheckboxes().check();
      return json({ ok: true });
    }

    if (data.type === 'song') {
      const song = clip(data.song, 140).trim();
      if (!song) return json({ ok: false, error: 'Empty song' });
      sheet(ss, 'Songs', SONG_HEADERS).appendRow([now, clip(data.code, 60), clip(data.name, 120), clip(data.group, 30), song]);
      return json({ ok: true });
    }

    return json({ ok: false, error: 'Unknown type' });
  } catch (err) {
    return json({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

/**
 * GET ?action=wall → visible wall messages, newest first.
 * GET with no action → health check (open the /exec URL in a browser).
 */
function doGet(e) {
  if (e && e.parameter && e.parameter.action === 'wall') {
    const sh = book().getSheetByName('Wall');
    if (!sh || sh.getLastRow() < 2) return json({ ok: true, messages: [] });
    const rows = sh.getRange(2, 1, sh.getLastRow() - 1, WALL_HEADERS.length).getValues();
    const messages = rows
      .filter((r) => r[3] && r[4] !== false && String(r[4]).toUpperCase() !== 'FALSE')
      .reverse()
      .slice(0, WALL_LIMIT)
      .map((r) => ({ name: String(r[2]), message: String(r[3]) }));
    return json({ ok: true, messages: messages });
  }
  return json({ ok: true, message: 'Astha & Neel endpoint is live.' });
}

function clip(v, n) {
  return String(v == null ? '' : v).slice(0, n || 500);
}

function sheet(ss, name, headers) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.appendRow(headers);
    sh.getRange(1, 1, 1, headers.length).setFontWeight('bold').setBackground('#FFE7C2');
    sh.setFrozenRows(1);
  }
  return sh;
}

function json(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
