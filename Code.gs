/** Google Apps Script: deploy as a Web App, Execute as: Me, Who has access: Anyone.
 * Keep the linked Google Spreadsheet private to the owner. Anonymous submissions are not authenticated. */
const SHEET_NAME = 'Usage Log';
function doPost(e) {
  try {
    if (!e || !e.postData || e.postData.contents.length > 5000) throw Error('Bad request');
    const v = JSON.parse(e.postData.contents);
    if (v.kind !== 'profile_open') throw Error('Unknown event');
    const profile = String(v.profileName || '').trim().slice(0,70);
    const dev = String(v.deviceId || '').slice(0,90);
    const eventId = String(v.eventId || '').slice(0,90);
    const occurredAt = String(v.occurredAt || '').slice(0,40);
    if (!profile || !/^[\w-]{8,90}$/.test(dev) || !/^[\w-]{8,90}$/.test(eventId)) throw Error('Invalid payload');
    const lock = LockService.getScriptLock();
    lock.waitLock(10000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      let sheet = ss.getSheetByName(SHEET_NAME);
      if (!sheet) {sheet = ss.insertSheet(SHEET_NAME);sheet.appendRow(['เวลาที่รับบันทึก','เวลาเข้าใช้งาน','ชื่อโปรไฟล์','รหัสอุปกรณ์สุ่ม','Event ID']);}
      // Escape spreadsheet formulas even if the submitted profile starts with = + - @
      const safeProfile = /^[=+\-@]/.test(profile) ? "'" + profile : profile;
      // Deduplicate recent event IDs in case a device retries a submission.
      const last = sheet.getLastRow();
      if (last > 1) {const start = Math.max(2,last-99);const ids = sheet.getRange(start,5,last-start+1,1).getValues();if(ids.some(row => row[0] === eventId))return ContentService.createTextOutput('ok');}
      sheet.appendRow([new Date(),occurredAt,safeProfile,dev,eventId]);
      return ContentService.createTextOutput('ok');
    } finally {lock.releaseLock();}
  } catch(err) {return ContentService.createTextOutput('error');}
}
