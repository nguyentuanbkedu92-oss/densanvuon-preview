/**
 * 10_telegram_tong_hop.gs — TAB TONG_HOP + THONG BAO TELEGRAM (BAN MOI)
 * Bao cao: trong tung khoang thoi gian (hom qua / hom nay / 7 ngay) da viet duoc bao nhieu san pham, bai viet, bao nhieu bi loi.
 *
 * MENU "📣 Telegram": Gui tin thu | Bao cao sang ngay | Bao cao toi ngay | Tong ket 7 ngay |
 *                     Cap nhat tab TONG_HOP | Cai lai lich Telegram
 *
 * CAU HINH:
 *  - Token bot: tab API, dòng TELEGRAM_BOT_TOKEN, cột B dán token
 *  - Chat id, topic, gio bao cao: tab CONFIG (chay tkCaiDat de tu them cac dong nay)
 *  - Project Settings > Time zone phai la (GMT+07:00) Ho Chi Minh
 *
 * CACH DEM:
 *  - "Da viet" trong 1 ngay = so o co chu "Đã viết AI - dd/MM" (dd/MM la ngay do).
 *  - "Loi" trong 1 ngay = so o bat dau bang ❌ co ghi ngay dd/MM trong noi dung o. O loi KHONG ghi ngay thi
 *    khong biet loi ngay nao: van tinh vao "dang loi" (hien o dong ton kho va muc Can lam).
 */

var TK_TAB = 'TONG_HOP';
var TK_TZ = 'Asia/Ho_Chi_Minh';
var TK_KHOA = [
  ['TELEGRAM_CHAT_ID', '-1004411938818', 'Chat id nhóm Telegram (dạng -100...). Lấy từ link topic hoặc hàm tkLayTopicId'],
  ['TELEGRAM_TOPIC_ID', '37', 'Id topic dành cho site này trong nhóm (để trống nếu nhóm không bật Topics)'],
  ['TELEGRAM_TEN_HE_THONG', 'DENNHAXUONG', 'Tên hiện đầu mỗi tin Telegram'],
  ['TELEGRAM_GIO_SANG', '8', 'Giờ gửi báo cáo sáng (0-23, giờ Việt Nam). Đổi xong chạy lại tkCaiDat'],
  ['TELEGRAM_GIO_TOI', '21', 'Giờ gửi báo cáo tối (0-23, giờ Việt Nam). Đổi xong chạy lại tkCaiDat'],
  ['TELEGRAM_CANH_BAO_GIO', '4', 'Cảnh báo lỗi Telegram chạy mỗi mấy giờ (chỉ nhận 1, 2, 4, 6, 8 hoặc 12). Đổi xong chạy lại tkCaiDat'],
  ['NGUONG_NGAY_SAP_HET', '3', 'Nhắc khi số sản phẩm/bài chưa viết chỉ đủ chạy dưới số ngày này']
];

/* ================= MENU ================= */
function tkMenu() {
  SpreadsheetApp.getUi().createMenu('📣 Telegram')
    .addItem('Gửi tin thử', 'tkTest')
    .addItem('Báo cáo sáng ngay', 'tkBaoCaoSang')
    .addItem('Báo cáo tối ngay', 'tkBaoCaoToi')
    .addItem('Tổng kết 7 ngày', 'tkBaoCaoTuan')
    .addItem('Cập nhật tab TONG_HOP', 'tkCapNhatTongHop')
    .addItem('Cài lại lịch Telegram', 'tkCaiDat')
    .addToUi();
}

function tkCaiMenu() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'tkMenu') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('tkMenu').forSpreadsheet(SpreadsheetApp.getActive()).onOpen().create();
  tkMenu();
}

/* ================= CAI DAT ================= */
function tkCaiDat() {
  var ss = SpreadsheetApp.getActive(), cf = ss.getSheetByName('CONFIG');
  if (!cf) throw new Error('Khong thay tab CONFIG');

  var co = {};
  cf.getDataRange().getValues().forEach(function (r) { if (r[0]) co[String(r[0]).trim()] = true; });
  var them = TK_KHOA.filter(function (k) { return !co[k[0]]; });
  if (them.length) {
    var r0 = cf.getLastRow() + 1;
    cf.getRange(r0, 1, them.length, 3).setNumberFormat('@').setValues(them);
  }

  var c = tkCfg_(), gs = Number(c.TELEGRAM_GIO_SANG || 8), gt = Number(c.TELEGRAM_GIO_TOI || 21);
  var gcb = Number(c.TELEGRAM_CANH_BAO_GIO || 4);
  if ([1, 2, 4, 6, 8, 12].indexOf(gcb) < 0) gcb = 4;   // Google chỉ nhận các giá trị này cho everyHours()
  var cu = ['tkBaoCaoSang', 'tkBaoCaoToi', 'tkCanhBao'];
  ScriptApp.getProjectTriggers().forEach(function (t) { if (cu.indexOf(t.getHandlerFunction()) >= 0) ScriptApp.deleteTrigger(t); });
  ScriptApp.newTrigger('tkBaoCaoSang').timeBased().atHour(gs).everyDays(1).create();
  ScriptApp.newTrigger('tkBaoCaoToi').timeBased().atHour(gt).everyDays(1).create();
  ScriptApp.newTrigger('tkCanhBao').timeBased().everyHours(gcb).create();
  tkCaiMenu();
  tkCapNhatTongHop();

  var thieu = [];
  if (!tkToken_()) thieu.push('Thêm dòng TELEGRAM_BOT_TOKEN ở tab API, cột B dán token bot');
  if (!String(c.TELEGRAM_CHAT_ID || '').trim()) thieu.push('Điền TELEGRAM_CHAT_ID trong tab CONFIG');
  if (thieu.length) {
    tkHop_('Đã cài lịch tự chạy và tạo tab ' + TK_TAB + '. Còn thiếu:\n- ' + thieu.join('\n- ') + '\n\nĐiền xong chạy hàm tkTest.');
    return;
  }
  tkGui('ok', 'Đã kết nối Telegram', ['Báo cáo ' + gs + 'h và ' + gt + 'h · cảnh báo lỗi mỗi ' + gcb + ' giờ']);
  tkHop_('✅ Đã cài xong và gửi tin kết nối. Kiểm tra topic trong Telegram.');
}

function tkTest() { tkGui('info', 'Tin thử', ['Kết nối OK 👍']); }

function tkLayTopicId() {
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + tkToken_() + '/getUpdates', { muteHttpExceptions: true });
  var j = JSON.parse(res.getContentText());
  if (!j.ok) { Logger.log('Loi: ' + res.getContentText()); return; }
  var seen = {}, chat = '';
  (j.result || []).forEach(function (u) {
    var m = u.message; if (!m) return;
    chat = m.chat.id;
    var t = m.message_thread_id || 'General', rp = m.reply_to_message;
    var ten = rp && rp.forum_topic_created ? rp.forum_topic_created.name : '';
    if (!seen[t] || ten) seen[t] = ten || seen[t] || ('tin: ' + String(m.text || '').slice(0, 25));
  });
  Logger.log('CHAT ID: ' + chat + '\nTOPIC (id: ten): ' + JSON.stringify(seen));
}

/* ================= DOC DU LIEU ================= */
function tkCfg_() {
  var o = {}, cf = SpreadsheetApp.getActive().getSheetByName('CONFIG');
  if (!cf) return o;
  cf.getDataRange().getValues().forEach(function (r) {
    if (r[0] && String(r[1]).trim() !== '') o[String(r[0]).trim()] = r[1];
  });
  return o;
}

function tkChuan_(s) { return String(s == null ? '' : s).trim().toLowerCase(); }

function tkCot_(h, cands) {
  var i, c;
  for (c = 0; c < cands.length; c++) { i = h.indexOf(tkChuan_(cands[c])); if (i >= 0) return i; }
  for (i = 0; i < h.length; i++) if (h[i] && h[i].indexOf(tkChuan_(cands[0])) >= 0) return i;
  return -1;
}

function tkNgay_(lech) { return Utilities.formatDate(new Date(Date.now() + lech * 86400000), TK_TZ, 'dd/MM'); }

// Doc 1 tab: tong / da dang (Published) / chua / loi / tam hoan / SO BAI VIET THEO NGAY / SO LOI THEO NGAY
function tkDocTab_(tab, cTen, cTT, cND) {
  var sh = SpreadsheetApp.getActive().getSheetByName(tab);
  var o = { co: !!sh, tab: tab, tong: 0, done: 0, chua: 0, loi: [], hoan: [], theoNgay: {}, loiNgay: {}, loiKhongNgay: 0, thieuCot: false };
  if (!sh || sh.getLastRow() < 2) return o;
  var v = sh.getDataRange().getValues(), h = v[0].map(tkChuan_);
  var iT = tkCot_(h, cTen), iS = tkCot_(h, cTT), iN = tkCot_(h, cND);
  if (iT < 0 || iS < 0) { o.thieuCot = true; return o; }
  for (var r = 1; r < v.length; r++) {
    var ten = String(v[r][iT]).trim();
    if (!ten) continue;
    o.tong++;
    var st = String(v[r][iS]).trim(), nd = iN >= 0 ? String(v[r][iN]) : '';
    var ndDau = nd.replace(/^\s+/, '');
    if (st === 'Published') o.done++;
    else {
      o.chua++;
      if (ndDau.indexOf('❌') === 0) {
        o.loi.push(ten);
        var ml = /(\d{2}\/\d{2})/.exec(nd);
        if (ml) o.loiNgay[ml[1]] = (o.loiNgay[ml[1]] || 0) + 1;
        else o.loiKhongNgay++;
      } else if (ndDau.indexOf('⚠') === 0) o.hoan.push(ten);
    }
    var m = /Đã viết AI\s*-\s*(\d{2}\/\d{2})/.exec(nd);
    if (m) o.theoNgay[m[1]] = (o.theoNgay[m[1]] || 0) + 1;
  }
  return o;
}

function tkThongKe_() {
  var cfg = tkCfg_();
  // Mới: mỗi lượt chỉ viết 1 việc, luân phiên bài viết <-> sản phẩm. Hiểu được cả giờ dạng 6:30 / 6h30.
  var gio = String(cfg.Gio_chay_tu_dong || '6;9;12;15;18;21').split(/[;,\s]+/)
    .map(function (s) { return s.trim(); }).filter(function (s) { return s !== ''; })
    .map(function (s) { return parseInt(s.split(/[:hH]/)[0], 10); }).filter(function (n) { return !isNaN(n); });
  var nowH = Number(Utilities.formatDate(new Date(), TK_TZ, 'H'));
  var perBV = 1, perSP = 1;
  var daChay = gio.filter(function (g) { return g < nowH; }).length;

  var sp = tkDocTab_('PRODUCT', ['Tên sản phẩm'], ['Trạng thái', 'Trang thai', 'Status'], ['Nội dung AI']);
  var bv = tkDocTab_('ARTICLE', ['Title'], ['Status', 'Trạng thái'], ['Nội dung']);
  [sp, bv].forEach(function (t) {
    t.hnay = t.theoNgay[tkNgay_(0)] || 0;
    t.hqua = t.theoNgay[tkNgay_(-1)] || 0;
    t.loiHnay = t.loiNgay[tkNgay_(0)] || 0;
    t.loiHqua = t.loiNgay[tkNgay_(-1)] || 0;
    t.tuan = 0; t.loiTuan = 0;
    for (var i = 0; i < 7; i++) { t.tuan += t.theoNgay[tkNgay_(-i)] || 0; t.loiTuan += t.loiNgay[tkNgay_(-i)] || 0; }
  });
  return { cfg: cfg, sp: sp, bv: bv,
           toc: { sp: Math.floor(gio.length / 2), bv: Math.ceil(gio.length / 2), spNay: Math.floor(daChay / 2), bvNay: Math.ceil(daChay / 2), luot: gio.length } };
}

/* ================= NHAC NHO ================= */
function tkViec_(d, toi) {
  var v = [], nguong = Number(d.cfg.NGUONG_NGAY_SAP_HET || 3);
  [['sản phẩm', 'PRODUCT', d.sp, d.toc.sp, d.toc.spNay, 'nhập thêm sản phẩm vào tab PRODUCT'],
   ['bài viết', 'ARTICLE', d.bv, d.toc.bv, d.toc.bvNay, 'thêm tiêu đề vào tab ARTICLE']].forEach(function (x) {
    var t = x[2], toc = x[3], ten = x[0];
    if (!t.co) { v.push('⚠️ Không thấy tab ' + x[1]); return; }
    if (t.thieuCot) { v.push('⚠️ Tab ' + x[1] + ' thiếu cột Tên/Title hoặc Trạng thái/Status'); return; }
    if (t.chua === 0) v.push('🔴 Hết ' + ten + ' chưa viết: ' + x[5]);
    else if (toc > 0 && t.chua / toc < nguong) v.push('🟠 Sắp hết ' + ten + ': còn ' + t.chua + ' (~' + (t.chua / toc).toFixed(1) + ' ngày), ' + x[5]);
    if (t.loi.length) v.push('⛔ ' + t.loi.length + ' ' + ten + ' lỗi (' + tkRut_(t.loi) + '): hệ thống tự thử lại, nếu lặp nhiều lượt hãy kiểm tra key Gemini và token GitHub');
    if (t.hoan.length) v.push('🔁 ' + t.hoan.length + ' ' + ten + ' tạm hoãn chờ viết lại (' + tkRut_(t.hoan) + ')');
    if (toi && t.chua > 0 && t.hnay < x[4]) v.push('🔍 Hôm nay mới viết ' + t.hnay + '/' + x[4] + ' ' + ten + ' theo lịch: kiểm tra trigger, key Gemini, quota');
  });
  return v;
}

function tkRut_(arr) {
  var s = arr.slice(0, 2).map(function (t) { return String(t).slice(0, 35); }).join('; ');
  return s + (arr.length > 2 ? '; ...' : '');
}

/* ================= TAB TONG_HOP ================= */
function tkCapNhatTongHop() { tkGhiTab_(tkThongKe_()); }

function tkDong_(ten, t, toc) {
  if (!t.co) return [ten, 'Không thấy tab', '', '', '', '', '', '', '', ''];
  return [ten, t.tong, t.done, t.chua, t.loi.length + t.hoan.length, t.hnay, t.hqua, t.tuan, toc, toc > 0 ? Math.round(t.chua / toc * 10) / 10 : ''];
}

function tkGhiTab_(d) {
  var ss = SpreadsheetApp.getActive(), sh = ss.getSheetByName(TK_TAB) || ss.insertSheet(TK_TAB);
  var ten = d.cfg.TELEGRAM_TEN_HE_THONG || 'DENNHAXUONG';
  var now = Utilities.formatDate(new Date(), TK_TZ, 'dd/MM/yyyy HH:mm');
  var trong = ['', '', '', '', '', '', '', '', '', ''];
  var rows = [
    ['TỔNG HỢP ' + ten + ' · cập nhật ' + now].concat(trong.slice(1)),
    ['Hạng mục', 'Tổng', 'Đã đăng', 'Chưa đăng', 'Lỗi / tạm hoãn', 'Viết hôm nay', 'Viết hôm qua', 'Viết 7 ngày', 'Tốc độ / ngày', 'Còn đủ (ngày)'],
    tkDong_('Sản phẩm', d.sp, d.toc.sp),
    tkDong_('Bài viết', d.bv, d.toc.bv),
    trong,
    ['NHẮC NHỞ'].concat(trong.slice(1))
  ];
  var viec = tkViec_(d, false);
  if (!viec.length) viec = ['Không có việc gấp 👍'];
  viec.forEach(function (s) { rows.push([s].concat(trong.slice(1))); });

  sh.clear();
  sh.getRange(1, 1, rows.length, 10).setValues(rows);
  sh.getRange(1, 1).setFontWeight('bold').setFontSize(13);
  sh.getRange(2, 1, 1, 10).setBackground('#1b5e20').setFontColor('#ffffff').setFontWeight('bold').setHorizontalAlignment('center');
  sh.getRange(3, 1, 2, 10).setHorizontalAlignment('center').setFontSize(11);
  sh.getRange(3, 1, 2, 1).setFontWeight('bold').setHorizontalAlignment('left');
  [[3, d.sp], [4, d.bv]].forEach(function (x) {
    if (x[1].co && x[1].chua === 0) sh.getRange(x[0], 4).setBackground('#f8d7da');
    else if (x[1].co) sh.getRange(x[0], 4).setBackground('#fff3cd');
    if (x[1].co && (x[1].loi.length + x[1].hoan.length) > 0) sh.getRange(x[0], 5).setBackground('#f8d7da');
  });
  sh.getRange(6, 1).setFontWeight('bold');
  sh.setColumnWidth(1, 150);
  for (var c = 2; c <= 10; c++) sh.setColumnWidth(c, 105);
  sh.setFrozenRows(2);
}

/* ================= BAO CAO TELEGRAM ================= */
function tkBaoCaoSang() { tkBaoCao_(false); }
function tkBaoCaoToi() { tkBaoCao_(true); }

// Mot khoang thoi gian: "Hôm qua: 🛒 SP viết 5/8 · ⛔2 lỗi | 📝 Bài viết 4/8 · ⛔0 lỗi"
function tkTomTat_(nhan, spViet, spKe, spLoi, bvViet, bvKe, bvLoi) {
  function mot(icon, ten, viet, ke, loi) {
    return icon + ' ' + ten + ' viết <b>' + viet + '/' + ke + '</b>' + (loi ? ' · ⛔<b>' + loi + '</b> lỗi' : ' · 0 lỗi');
  }
  return nhan + ': ' + mot('🛒', 'SP', spViet, spKe, spLoi) + ' | ' + mot('📝', 'Bài', bvViet, bvKe, bvLoi);
}

// Dong ton kho: so da dang, con chua dang, bao nhieu ngay, dang loi
function tkDongTin_(icon, ten, t, toc) {
  if (!t.co) return '⚠️ Không thấy tab ' + ten;
  var ngay = toc > 0 ? ' (~' + (t.chua / toc).toFixed(1) + ' ngày)' : '';
  var loi = t.loi.length + t.hoan.length;
  return icon + ' <b>' + ten + '</b>: đã đăng ' + t.done + '/' + t.tong + ' · còn <b>' + t.chua + '</b> chưa đăng' + ngay + (loi ? ' · ⛔ đang lỗi/hoãn ' + loi : '');
}

function tkBaoCao_(toi) {
  try {
    var d = tkThongKe_();
    tkGhiTab_(d);
    var viec = tkViec_(d, toi);
    var hq = tkTomTat_('Hôm qua', d.sp.hqua, d.toc.sp, d.sp.loiHqua, d.bv.hqua, d.toc.bv, d.bv.loiHqua);
    var hn = tkTomTat_(toi ? 'Hôm nay' : 'Hôm nay (đến giờ)', d.sp.hnay, d.toc.spNay, d.sp.loiHnay, d.bv.hnay, d.toc.bvNay, d.bv.loiHnay);
    var lines = (toi ? [hn] : [hq, hn]).concat(['', tkDongTin_('🛒', 'Sản phẩm', d.sp, d.toc.sp), tkDongTin_('📝', 'Bài viết', d.bv, d.toc.bv)]);
    lines = lines.concat(tkKhoiViec_(viec));
    tkGui(viec.length ? 'todo' : 'info', 'Báo cáo ' + (toi ? 'tối' : 'sáng') + ' ' + Utilities.formatDate(new Date(), TK_TZ, 'dd/MM'), lines);
  } catch (e) {
    Logger.log('tkBaoCao_: ' + e.message);
    throw e;
  }
}

function tkBaoCaoTuan() {
  var d = tkThongKe_();
  var lines = [
    tkTomTat_('7 ngày qua', d.sp.tuan, d.toc.sp * 7, d.sp.loiTuan, d.bv.tuan, d.toc.bv * 7, d.bv.loiTuan), '',
    tkDongTin_('🛒', 'Sản phẩm', d.sp, d.toc.sp), tkDongTin_('📝', 'Bài viết', d.bv, d.toc.bv)
  ].concat(tkKhoiViec_(tkViec_(d, false)));
  tkGui('info', 'Tổng kết 7 ngày', lines);
}

function tkKhoiViec_(viec) {
  return viec.length ? [''].concat(['<b>👉 Cần làm</b>'], viec.map(tkEsc_)) : ['', 'Không có việc gấp 👍'];
}

/* ================= CANH BAO MOI GIO ================= */
function tkCanhBao() {
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(20000)) return;
  try {
    var d = tkThongKe_();
    tkGhiTab_(d);
    var p = PropertiesService.getScriptProperties(), da = {}, hien = {}, moi = [];
    try { da = JSON.parse(p.getProperty('TK_DA_BAO') || '{}'); } catch (x) { da = {}; }
    var hom = Utilities.formatDate(new Date(), TK_TZ, 'yyyy-MM-dd');
    [['sản phẩm', d.sp], ['bài viết', d.bv]].forEach(function (x) {
      var t = x[1];
      if (!t.co) return;
      t.loi.forEach(function (ten) {
        var k = 'L#' + x[0] + '#' + String(ten).slice(0, 40);
        hien[k] = 1;
        if (!da[k]) moi.push('⛔ ' + x[0] + ' lỗi: ' + String(ten).slice(0, 60));
      });
      if (t.tong > 0 && t.chua === 0) {
        var k2 = 'H#' + x[0] + '#' + hom;
        hien[k2] = 1;
        if (!da[k2]) moi.push('🔴 Hết ' + x[0] + ' chưa viết');
      }
    });
    if (moi.length) {
      var dong = moi.slice(0, 8).map(tkEsc_);
      if (moi.length > 8) dong.push('… và ' + (moi.length - 8) + ' mục khác');
      dong.push('👉 Xem tab ' + TK_TAB);
      tkGui('err', 'CẢNH BÁO ' + moi.length + ' mục', dong);
    }
    var js = JSON.stringify(hien);
    p.setProperty('TK_DA_BAO', js.length > 8500 ? '{}' : js);
  } catch (e) {
    Logger.log('tkCanhBao: ' + e.message);
  } finally { lock.releaseLock(); }
}

/* ================= GUI TELEGRAM ================= */
function tkToken_() {
  var t = String(getManagedSecret_('TELEGRAM_BOT_TOKEN') || '').trim();
  return /^\d{6,}:[A-Za-z0-9_-]{30,}$/.test(t) ? t : '';
}

// muc: 'ok' | 'err' | 'warn' | 'todo' | 'info'
function tkGui(muc, tieuDe, dong) {
  var icon = { ok: '✅', err: '❌', warn: '⚠️', todo: '📋', info: '📊' }[muc] || '📊';
  var ten = tkCfg_().TELEGRAM_TEN_HE_THONG || 'DENNHAXUONG';
  var lines = [icon + ' <b>[' + tkEsc_(ten) + '] ' + tkEsc_(tieuDe) + '</b>'].concat(dong || []), buf = '';
  lines.forEach(function (l) {
    if ((buf + '\n' + l).length > 3800) { tkSend_(buf); buf = l; }
    else buf = buf ? buf + '\n' + l : l;
  });
  if (buf) tkSend_(buf);
}

function tkSend_(text) {
  var c = tkCfg_(), token = tkToken_(), chat = String(c.TELEGRAM_CHAT_ID || '').trim();
  if (!token) throw new Error('Chua co token: them Script Property TELEGRAM_BOT_TOKEN');
  if (!chat) throw new Error('Chua co TELEGRAM_CHAT_ID trong tab CONFIG');
  var payload = { chat_id: chat, text: text, parse_mode: 'HTML', disable_web_page_preview: true };
  var th = String(c.TELEGRAM_TOPIC_ID || '').trim();
  if (th) payload.message_thread_id = Number(th);
  var res = UrlFetchApp.fetch('https://api.telegram.org/bot' + token + '/sendMessage', {
    method: 'post', contentType: 'application/json', payload: JSON.stringify(payload), muteHttpExceptions: true
  });
  if (res.getResponseCode() !== 200) throw new Error('Telegram ' + res.getResponseCode() + ': ' + String(res.getContentText()).slice(0, 200));
}

/* ================= HAM PHU ================= */
function tkEsc_(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function tkHop_(msg) { try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); } }