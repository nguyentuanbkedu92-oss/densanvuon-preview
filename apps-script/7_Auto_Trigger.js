// ================================================================
// 7_Auto_Trigger.gs — TỰ ĐỘNG HÓA (BẢN ỔN ĐỊNH)
// THIẾT KẾ:
//  - Mỗi lượt chạy = ĐÚNG 1 VIỆC (1 bài viết HOẶC 1 sản phẩm), luân phiên: bài -> sản phẩm -> bài -> sản phẩm...
//    (nhớ trong Script Properties: LAST_JOB). Loại nào hết hàng đợi thì tự làm loại kia.
//  - Trang chủ + giới thiệu + danh mục + danh sách bài + sitemap + robots (25 file) KHÔNG dựng ở mỗi lượt.
//    Chúng chạy riêng 1 lần/ngày (autoPublishCore), chỉ khi có nội dung mới (cờ CORE_DIRTY).
//  - Dòng lỗi 3 lần thì bị bỏ qua (không chặn hàng đợi). Hết key AI/quota KHÔNG tính là lỗi của dòng.
// CONFIG (tab CONFIG):
//  - Gio_chay_tu_dong : giờ chạy các lượt viết, ví dụ  6;9;12;15;18;21  (6 lượt = 3 bài + 3 sản phẩm). Hỗ trợ phút: 6:30
//  - Gio_tong_hop     : giờ chạy lượt tổng hợp mỗi ngày, ví dụ  22:30  (mặc định 22:30)
// Trigger của Google chỉ nhận phút 0/15/30/45 và chạy lệch khoảng ±15 phút.
// ================================================================

var RUN_START_MS = 0;                 // = 0 khi chạy tay ngoài luồng tự động -> không giới hạn thời gian
var JOB_START_DEADLINE_SEC = 170;     // quá mốc này thì KHÔNG bắt đầu thêm lần gọi AI mới (callGemini kiểm tra qua timeUp)

function isOutOfTime(limitSec) {
  return RUN_START_MS > 0 && (Date.now() - RUN_START_MS) / 1000 > (limitSec || 230);
}
function timeUp() { return isOutOfTime(JOB_START_DEADLINE_SEC); }
function elapsedSec_() { return RUN_START_MS ? Math.round((Date.now() - RUN_START_MS) / 1000) : 0; }

function jobLabel_(j) { return j === 'article' ? 'bài viết' : 'sản phẩm'; }

function hasPendingJob_(job) {
  return job === 'article' ? findNextPendingArticleRow_([]) > 0 : findNextPendingProductRow_([]) > 0;
}

// ---------------- LƯỢT VIẾT: 1 việc, luân phiên ----------------
function autoPublishNext() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(10000)) { Logger.log('⏭ Lượt trước chưa xong, bỏ qua lượt này.'); return 'Lượt trước chưa xong, bỏ qua.'; }
  try { return autoPublishNextInner_(); }
  catch (e) { Logger.log('❌ autoPublishNext lỗi: ' + e); return '❌ Lỗi: ' + e; }
  finally { RUN_CACHE_ON_ = false; try { lock.releaseLock(); } catch (e2) {} }
}

// Giữ tên cũ để các trigger/menu cũ nếu còn sót vẫn chạy được theo cách mới
function autoPublishAllContent() { return autoPublishNext(); }

function autoPublishNextInner_() {
  RUN_START_MS = Date.now();
  RUN_CACHE_ON_ = true; clearRunCache_();
  URLFETCH_DEAD = false;
  const config = getConfig();
  requireConfig(config, ['Domain', 'GitHub_Repo']);

  if (urlfetchBlocked_()) { const m = '⏸ Bỏ qua lượt: đang tạm dừng vì Google báo hết quota urlfetch (tự thử lại sau).'; Logger.log(m); return m; }
  if (!urlfetchBudgetOk_()) { const m = '⏸ Bỏ qua lượt: đã đạt mức Gioi_han_urlfetch_ngay hôm nay (' + getFetchCountToday_() + ').'; Logger.log(m); return m; }

  const props = getProps();
  const last = props.getProperty('LAST_JOB') || 'product';          // lần đầu tiên -> bắt đầu bằng bài viết
  const order = last === 'article' ? ['product', 'article'] : ['article', 'product'];

  let job = null;
  for (let i = 0; i < order.length; i++) { if (hasPendingJob_(order[i])) { job = order[i]; break; } }
  if (!job) { const m = 'ℹ️ Không còn bài viết/sản phẩm nào chờ viết (hoặc tất cả đã lỗi đủ ' + MAX_FAILS + ' lần).'; Logger.log(m); return m; }

  const n = job === 'article' ? generateAllArticles(1) : generateAllProducts(1);
  props.setProperty('LAST_JOB', job);                               // luôn đổi loại cho lượt sau, kể cả khi lượt này lỗi
  const msg = (n > 0 ? '✅ Đã đăng 1 ' : '⚠️ Chưa đăng được ') + jobLabel_(job) + ' sau ' + elapsedSec_() + ' giây. Số lần gọi urlfetch hôm nay: ' + getFetchCountToday_() + (n > 0 ? '. Trang chủ/sitemap sẽ cập nhật ở lượt tổng hợp.' : '. Xem cột "Nội dung" của dòng đó để biết lý do.');
  Logger.log(msg);
  return msg;
}

// ---------------- LƯỢT TỔNG HỢP: trang chủ + giới thiệu + danh mục + danh sách bài + sitemap + robots ----------------
function autoPublishCore() { return autoPublishCoreRun_(false); }
function autoPublishCoreForce() { return autoPublishCoreRun_(true); }   // dùng cho chạy tay / chạy thử, bất kể cờ CORE_DIRTY

function autoPublishCoreRun_(force) {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) { Logger.log('⏭ Đang có lượt khác chạy, bỏ qua lượt tổng hợp.'); return 'Đang có lượt khác chạy.'; }
  try {
    RUN_START_MS = Date.now();
    RUN_CACHE_ON_ = true; clearRunCache_();
    URLFETCH_DEAD = false;
    if (!force && !isCoreDirty_()) { const m = 'ℹ️ Không có nội dung mới nên không cần cập nhật trang chủ/sitemap.'; Logger.log(m); return m; }
    if (!canFetch_()) { const m = '⏸ Bỏ qua lượt tổng hợp: hết hạn mức/đang tạm dừng urlfetch.'; Logger.log(m); return m; }
    const code = publishCoreFilesBatch();
    if (code < 300) { clearCoreDirty_(); const m = '✅ Tổng hợp xong sau ' + elapsedSec_() + ' giây.'; Logger.log(m); return m; }
    const m2 = '❌ Tổng hợp thất bại (mã ' + code + '), giữ cờ để thử lại lượt sau.'; Logger.log(m2); return m2;
  } catch (e) {
    Logger.log('❌ autoPublishCore lỗi: ' + e); return '❌ Lỗi: ' + e;
  } finally { RUN_CACHE_ON_ = false; try { lock.releaseLock(); } catch (e2) {} }
}

// ---------------- Chạy tay từ menu ----------------
function alertSafe_(msg) { try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); } }

function chayTay1Viec() { alertSafe_(autoPublishNext()); }
function chayTongHopNgay() { alertSafe_(autoPublishCoreForce()); }

function runOnlyArticles() {
  RUN_START_MS = Date.now(); RUN_CACHE_ON_ = true; clearRunCache_();
  const n = generateAllArticles(1);
  RUN_CACHE_ON_ = false;
  alertSafe_('✅ Đã chạy xong: chỉ tạo Bài viết (' + n + ' bài).');
}

function runOnlyProducts() {
  RUN_START_MS = Date.now(); RUN_CACHE_ON_ = true; clearRunCache_();
  const n = generateAllProducts(1);
  RUN_CACHE_ON_ = false;
  alertSafe_('✅ Đã chạy xong: chỉ tạo Sản phẩm (' + n + ' sản phẩm).');
}

// ---------------- Giờ chạy (hỗ trợ phút) ----------------
function parseTimes_(raw, defaultRaw) {
  raw = String(raw || defaultRaw);
  const map = {};
  raw.split(/[;,\s]+/).forEach(function (part) {
    const m = String(part).trim().match(/^(\d{1,2})(?:[:hH](\d{1,2})?)?$/);
    if (!m) return;
    const h = parseInt(m[1], 10);
    let min = m[2] ? parseInt(m[2], 10) : 0;
    if (h < 0 || h > 23 || min < 0 || min > 59) return;
    min = [0, 15, 30, 45].reduce(function (a, b) { return Math.abs(b - min) < Math.abs(a - min) ? b : a; });
    map[h * 60 + min] = { hour: h, minute: min };
  });
  return Object.keys(map).map(Number).sort(function (a, b) { return a - b; }).map(function (k) { return map[k]; });
}
function getAutoPublishTimes() { return parseTimes_(getConfig().Gio_chay_tu_dong, '6;9;12;15;18;21'); }
function getCoreTimes() { return parseTimes_(getConfig().Gio_tong_hop, '22:30'); }

function formatTimes(times) {
  return times.map(function (t) { return t.hour + 'h' + (t.minute ? ('0' + t.minute).slice(-2) : ''); }).join(', ');
}

var AUTO_HANDLERS_ = ['autoPublishAllContent', 'autoPublishNext', 'autoPublishCore', 'autoPublishProducts', 'autoPublishArticles', 'autoPublishNextTest', 'autoPublishCoreTest'];
var TRIGGER_LIMIT_ = 20;   // Google: tối đa 20 trigger mỗi người dùng trong 1 project

function removeAutoPublishTriggersSilently() {
  let n = 0;
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (AUTO_HANDLERS_.indexOf(t.getHandlerFunction()) > -1) { ScriptApp.deleteTrigger(t); n++; }
  });
  return n;
}

function setupDailyAutoPublishTrigger() {
  const times = getAutoPublishTimes();
  const coreTimes = getCoreTimes();
  if (times.length === 0 || coreTimes.length === 0) {
    alertSafe_('❌ CONFIG "Gio_chay_tu_dong" hoặc "Gio_tong_hop" không hợp lệ. Nhập giờ 0-23 (có thể kèm phút), cách nhau bằng dấu chấm phẩy, ví dụ: 6;9;12;15;18;21');
    return;
  }
  removeAutoPublishTriggersSilently();   // xóa luôn trigger cũ/mồ côi (autoPublishProducts, autoPublishArticles...)
  times.forEach(function (t) {
    let b = ScriptApp.newTrigger('autoPublishNext').timeBased().everyDays(1).atHour(t.hour);
    if (t.minute) b = b.nearMinute(t.minute);
    b.create();
  });
  coreTimes.forEach(function (t) {
    let b = ScriptApp.newTrigger('autoPublishCore').timeBased().everyDays(1).atHour(t.hour);
    if (t.minute) b = b.nearMinute(t.minute);
    b.create();
  });
  alertSafe_('✅ Đã bật tự động:\n• ' + times.length + ' lượt viết/ngày lúc: ' + formatTimes(times) + ' (mỗi lượt 1 việc, luân phiên bài viết ↔ sản phẩm)\n• Tổng hợp trang chủ/danh mục/sitemap lúc: ' + formatTimes(coreTimes) + '\nGoogle chạy lệch khoảng ±15 phút.\nĐổi giờ: sửa CONFIG rồi bấm lại menu này.');
}

function removeDailyAutoPublishTrigger() {
  const n = removeAutoPublishTriggersSilently();
  alertSafe_(n > 0 ? '⏹️ Đã tắt tự động (' + n + ' trigger).' : 'ℹ️ Hiện chưa có trigger tự động nào đang bật.');
}

function checkAutoPublishTriggerStatus() {
  const all = ScriptApp.getProjectTriggers();
  const jobs = all.filter(function (t) { return t.getHandlerFunction() === 'autoPublishNext' || t.getHandlerFunction() === 'autoPublishAllContent'; });
  const cores = all.filter(function (t) { return t.getHandlerFunction() === 'autoPublishCore'; });
  const stale = all.filter(function (t) { return ['autoPublishProducts', 'autoPublishArticles'].indexOf(t.getHandlerFunction()) > -1; });
  const props = getProps();
  alertSafe_((jobs.length ? '🟢 Tự động ĐANG BẬT' : '🔴 Tự động ĐANG TẮT') +
    '\n• Trigger viết: ' + jobs.length + ' (CONFIG đặt: ' + formatTimes(getAutoPublishTimes()) + ')' +
    '\n• Trigger tổng hợp: ' + cores.length + ' (CONFIG đặt: ' + formatTimes(getCoreTimes()) + ')' +
    (stale.length ? '\n⚠️ Còn ' + stale.length + ' trigger cũ mồ côi — bấm "Bật tự động" để dọn.' : '') +
    '\n• Lượt kế tiếp sẽ viết: ' + ((props.getProperty('LAST_JOB') || 'product') === 'article' ? 'sản phẩm' : 'bài viết') +
    '\n• Cần cập nhật trang chủ/sitemap: ' + (isCoreDirty_() ? 'CÓ (chờ lượt tổng hợp)' : 'không') +
    '\n(Nếu số trigger khác số giờ trong CONFIG, bấm lại "Bật tự động" để đồng bộ.)');
}

// ---------------- Chạy thử sau ~1 phút ----------------
// Trigger thử dùng hàm riêng (…Test) và TỰ XÓA ngay sau khi chạy xong, nên không làm đầy giới hạn 20 trigger của Google.
// Xem kết quả: script.google.com -> Executions (Loại = Time-driven), dòng log "Đã đăng 1 ..." và cột "Nội dung" trong Sheet.
function xoaTriggerTheoUid_(e) {
  try {
    if (!e || !e.triggerUid) return;
    ScriptApp.getProjectTriggers().forEach(function (t) { if (t.getUniqueId() === e.triggerUid) ScriptApp.deleteTrigger(t); });
  } catch (x) {}
}
function autoPublishNextTest(e) { try { return autoPublishNext(); } finally { xoaTriggerTheoUid_(e); } }
function autoPublishCoreTest(e) { try { return autoPublishCoreForce(); } finally { xoaTriggerTheoUid_(e); } }

function xoaTriggerThuCu_() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (['autoPublishNextTest', 'autoPublishCoreTest'].indexOf(t.getHandlerFunction()) > -1) ScriptApp.deleteTrigger(t);
  });
}

function taoTriggerThu_(handler, moTa) {
  xoaTriggerThuCu_();                                   // dọn trigger thử còn sót từ lần trước
  const n = ScriptApp.getProjectTriggers().length;
  if (n >= TRIGGER_LIMIT_) {
    alertSafe_('❌ Project đang có ' + n + '/' + TRIGGER_LIMIT_ + ' trigger — Google không cho thêm.\nBấm menu "📋 Xem tất cả trigger" để biết trigger nào đang chiếm chỗ, hoặc vào Apps Script > biểu tượng đồng hồ (Triggers) để xóa trigger thừa. Hoặc bấm "⏹️ Tắt tự động" rồi "⏰ Bật tự động" để dọn các trigger của hệ thống này.');
    return;
  }
  ScriptApp.newTrigger(handler).timeBased().after(60 * 1000).create();
  alertSafe_(moTa);
}

function testChayLichSau1Phut() {
  taoTriggerThu_('autoPublishNextTest', '🧪 Đã hẹn 1 lượt viết thử (1 việc: bài viết hoặc sản phẩm, luân phiên) sau khoảng 1 phút (Google có thể lệch vài phút).\nXem kết quả ở Executions (Loại = Time-driven) và cột "Nội dung" của dòng vừa được viết.\nTrigger thử tự xóa sau khi chạy; không ảnh hưởng các giờ chạy hàng ngày.');
}

function testTongHopSau1Phut() {
  taoTriggerThu_('autoPublishCoreTest', '🧪 Đã hẹn 1 lượt tổng hợp thử (trang chủ + giới thiệu + danh mục + danh sách bài + sitemap + robots) sau khoảng 1 phút.\nXem Executions: dòng log "Tổng hợp xong sau ... giây". Trigger thử tự xóa sau khi chạy.');
}

// Liệt kê toàn bộ trigger của project theo từng hàm — để biết cái gì đang chiếm chỗ trong giới hạn 20
function xemTatCaTrigger() {
  const all = ScriptApp.getProjectTriggers();
  const count = {};
  all.forEach(function (t) { const h = t.getHandlerFunction(); count[h] = (count[h] || 0) + 1; });
  const lines = Object.keys(count).sort().map(function (h) { return '• ' + h + ': ' + count[h]; });
  alertSafe_('Tổng: ' + all.length + '/' + TRIGGER_LIMIT_ + ' trigger\n' + lines.join('\n') +
    '\n\nGợi ý: autoPublishNext = số giờ viết, autoPublishCore = số giờ tổng hợp (mỗi loại đúng bằng số giờ trong CONFIG). ' +
    'Hàm khác (…Test, autoPublishProducts, autoPublishArticles, autoPublishAllContent) là trigger thừa — bấm "Tắt tự động" rồi "Bật tự động" để dọn.');
}

// ---------------- Mở lại các dòng đã bị bỏ qua vì lỗi 3 lần ----------------
function moLaiDongBiBoQua() {
  const props = getProps();
  const all = props.getProperties();
  let n = 0;
  Object.keys(all).forEach(function (k) { if (k.indexOf('FAIL_A_') === 0 || k.indexOf('FAIL_P_') === 0) { props.deleteProperty(k); n++; } });
  alertSafe_('✅ Đã xóa bộ đếm lỗi của ' + n + ' dòng. Các dòng chưa Published sẽ được thử lại từ đầu (đủ 3 lần).');
}

// ---------------- Menu ----------------
function registerAutoTriggerMenu(ui) {
  ui.createMenu('⚙️ Tự động hóa')
    .addItem('▶️ Chạy tay: 1 việc kế tiếp (bài ↔ sản phẩm)', 'chayTay1Viec')
    .addItem('📝 Chạy tay: Chỉ 1 Bài viết', 'runOnlyArticles')
    .addItem('🛒 Chạy tay: Chỉ 1 Sản phẩm', 'runOnlyProducts')
    .addItem('🏠 Chạy tổng hợp ngay (trang chủ/danh mục/sitemap)', 'chayTongHopNgay')
    .addSeparator()
    .addItem('⏰ Bật tự động (đọc giờ từ CONFIG)', 'setupDailyAutoPublishTrigger')
    .addItem('⏹️ Tắt tự động', 'removeDailyAutoPublishTrigger')
    .addItem('❓ Kiểm tra trạng thái tự động', 'checkAutoPublishTriggerStatus')
    .addSeparator()
    .addItem('🧪 Thử 1 lượt viết sau 1 phút', 'testChayLichSau1Phut')
    .addItem('🧪 Thử lượt tổng hợp sau 1 phút', 'testTongHopSau1Phut')
    .addItem('📋 Xem tất cả trigger (đếm/20)', 'xemTatCaTrigger')
    .addSeparator()
    .addItem('🔁 Mở lại các dòng bị bỏ qua (lỗi 3 lần)', 'moLaiDongBiBoQua')
    .addItem('🧹 Đặt lại bài viết bị lỗi Domain', 'resetArticlesWithBadDomain')
    .addToUi();
}

// Đặt lại các bài viết đã tạo lúc CONFIG lỗi Domain (link chứa "undefined") để hệ thống viết lại đúng.
function resetArticlesWithBadDomain() {
  const ui = SpreadsheetApp.getUi();
  const sheet = SpreadsheetApp.getActive().getSheetByName('ARTICLE');
  if (!sheet || sheet.getLastRow() < 2) return;
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const linkIdx = headers.indexOf('Link bài viết');
  const statusIdx = headers.indexOf('Status');
  const contentIdx = headers.indexOf('Nội dung');
  if (linkIdx === -1 || statusIdx === -1) { ui.alert('Không tìm thấy cột "Link bài viết" hoặc "Status".'); return; }
  let count = 0;
  for (let r = 1; r < data.length; r++) {
    if (String(data[r][linkIdx]).includes('undefined')) {
      sheet.getRange(r + 1, statusIdx + 1).setValue('');
      sheet.getRange(r + 1, linkIdx + 1).setValue('');
      if (contentIdx > -1) sheet.getRange(r + 1, contentIdx + 1).setValue('🔄 Chờ viết lại (lỗi Domain)');
      count++;
    }
  }
  ui.alert(count > 0
    ? '✅ Đã đặt lại ' + count + ' bài. Chúng sẽ được viết lại ở các lượt tự động tới.'
    : 'Không có bài nào bị lỗi Domain.');
}