// Nhận kết quả từ trang vòng quay và ghi vào tab "Lịch sử quay".
// Mỗi lượt chỉ ghi một lần. Chỉ nhận tên và ngày UNC có thật trong tab "Vòng quay may mắn".
const DATA_TAB = "Vòng quay may mắn", HIST_TAB = "Lịch sử quay", HEAD_ROW = 3;
const PRIZES = [0, 20000, 30000, 50000, 100000, 200000];

function doGet() { return reply({ ok: true }); }

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const ss = SpreadsheetApp.getActive(), tz = ss.getSpreadsheetTimeZone(), hist = ss.getSheetByName(HIST_TAB);
    const ngay = v => v instanceof Date ? Utilities.formatDate(v, tz, "dd/MM/yyyy") : String(v).trim();
    const team = {};
    ss.getSheetByName(DATA_TAB).getDataRange().getValues().slice(1).forEach(r => { if (r[2]) team[ngay(r[1]) + "|" + String(r[2]).trim()] = r[3]; });
    const last = hist.getLastRow(), done = {};
    if (last > HEAD_ROW) hist.getRange(HEAD_ROW + 1, 1, last - HEAD_ROW, 1).getValues().forEach(r => { if (r[0]) done[r[0]] = 1; });
    const saved = [], add = [];
    JSON.parse(e.postData.contents).rows.slice(0, 128).sort((a, b) => a.no - b.no).forEach(x => {
      const k = x.unc + "|" + x.name;
      if (!(Number.isInteger(x.no) && x.no >= 1 && x.no <= 1000) || !(k in team) || PRIZES.indexOf(x.prize) < 0 || typeof x.amt !== "number"
        || !/^\d\d\/\d\d\/\d{4}$/.test(x.day) || !/^\d\d:\d\d:\d\d$/.test(x.time)) return;
      saved.push(x.no);
      if (done[x.no]) return;
      done[x.no] = 1;
      add.push([x.no, x.day, x.time, x.name, team[k], x.unc, x.amt, x.prize]);
    });
    if (add.length) {
      const from = Object.keys(done).length - add.length + HEAD_ROW + 1;
      hist.getRange(from, 1, add.length, 8).setValues(add);
      SpreadsheetApp.flush();
    }
    return reply({ ok: true, saved: saved });
  } finally { lock.releaseLock(); }
}

function reply(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
