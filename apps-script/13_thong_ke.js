// 13_thong_ke.gs — Tạo tab THONG_KE: số sản phẩm theo từng danh mục (tổng, đã đăng, chờ đăng). Chạy lúc nào cũng được.
function thongKeSanPham() {
  const ss = SpreadsheetApp.getActive();
  function readTab(name) {
    const sh = ss.getSheetByName(name);
    if (!sh || sh.getLastRow() < 2) return { h: [], rows: [] };
    const d = sh.getDataRange().getValues();
    return { h: d[0].map(function (x) { return String(x).trim(); }), rows: d.slice(1) };
  }
  const P = readTab('PRODUCT'), C = readTab('CATEGORY');
  const cSlug = C.h.indexOf('Slug'), cName = C.h.indexOf('Tên danh mục');
  const pName = P.h.indexOf('Tên sản phẩm'), pSku = P.h.indexOf('SKU'), pCat = P.h.indexOf('Danh mục'), pSt = P.h.indexOf('Trạng thái');
  if (cSlug < 0 || pCat < 0 || pSt < 0) { SpreadsheetApp.getUi().alert('❌ Thiếu cột Slug (CATEGORY) hoặc Danh mục / Trạng thái (PRODUCT).'); return; }

  const stat = {}, order = [];
  C.rows.forEach(function (r) {
    const s = String(r[cSlug] || '').trim();
    if (s) { stat[s] = { name: String(r[cName] || ''), total: 0, pub: 0 }; order.push(s); }
  });

  let total = 0, pub = 0, orphan = 0;
  P.rows.forEach(function (r) {
    if (!String(r[pName] || r[pSku] || '').trim()) return;     // bỏ hàng trống
    total++;
    const isPub = String(r[pSt] || '').trim() === 'Published';
    if (isPub) pub++;
    let hit = false;
    String(r[pCat] || '').split(',').forEach(function (x) {
      const s = x.trim();
      if (stat[s]) { stat[s].total++; if (isPub) stat[s].pub++; hit = true; }
    });
    if (!hit) orphan++;
  });

  const out = [['Slug', 'Tên danh mục', 'Số sản phẩm', 'Đã đăng', 'Chờ đăng']];
  order.forEach(function (s) { const t = stat[s]; out.push([s, t.name, t.total, t.pub, t.total - t.pub]); });
  out.push(['', 'TỔNG (không trùng lặp)', total, pub, total - pub]);
  out.push(['', 'Sản phẩm chưa có danh mục / sai slug', orphan, '', '']);

  let sh = ss.getSheetByName('THONG_KE');
  if (!sh) sh = ss.insertSheet('THONG_KE'); else sh.clear();
  sh.getRange(1, 1, out.length, 5).setValues(out);
  sh.getRange(1, 1, 1, 5).setFontWeight('bold').setBackground('#2e7d32').setFontColor('#ffffff');
  sh.getRange(out.length - 1, 1, 2, 5).setFontWeight('bold');
  sh.setFrozenRows(1);
  sh.autoResizeColumns(1, 5);
  ss.setActiveSheet(sh);
}