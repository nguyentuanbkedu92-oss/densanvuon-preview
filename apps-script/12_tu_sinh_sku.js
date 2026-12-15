// 12_tu_sinh_sku.gs — Tự điền cột SKU (chỉ ô đang TRỐNG) theo dạng TDL-<MÃ HÃNG>-<MÃ MODEL>
// Mã hãng lấy từ slug danh mục đầu tiên trong cột "Danh mục". Mã model lấy từ "Tên sản phẩm";
// nếu tên không có mã model thì dùng số thứ tự: TDL-MW-0001.

const SKU_HANG = {
  'nguon-meanwell': 'MW', 'nguon-philips': 'PL', 'nguon-done': 'DN', 'nguon-inventronics': 'IV',
  'nguon-osram': 'OS', 'nguon-lifud': 'LF', 'nguon-eaglerise': 'ER', 'nguon-moso': 'MS'
};

function tuDongTaoSKU() {
  const sh = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  if (!sh || sh.getLastRow() < 2) return 0;
  const data = sh.getDataRange().getValues();
  const h = data[0].map(function (x) { return String(x).trim(); });
  const iSku = h.indexOf('SKU'), iName = h.indexOf('Tên sản phẩm'), iCat = h.indexOf('Danh mục');
  if (iSku < 0 || iName < 0) { try { SpreadsheetApp.getUi().alert('❌ Thiếu cột SKU hoặc Tên sản phẩm.'); } catch (e) {} return 0; }

  const used = {};
  const seq = {};               // số thứ tự lớn nhất đã dùng theo từng tiền tố
  data.slice(1).forEach(function (r) {
    const s = String(r[iSku] || '').trim().toUpperCase();
    if (!s) return;
    used[s] = true;
    const m = s.match(/^(TDL-[A-Z]+)-(\d{4})$/);
    if (m) seq[m[1]] = Math.max(seq[m[1]] || 0, parseInt(m[2], 10));
  });

  const out = [];
  let filled = 0;
  for (let i = 1; i < data.length; i++) {
    const r = data[i];
    let sku = String(r[iSku] || '').trim();
    const name = String(r[iName] || '').trim();
    if (!sku && name) {
      const firstCat = iCat >= 0 ? String(r[iCat] || '').split(',')[0].trim() : '';
      const hang = SKU_HANG[firstCat] || 'XX';
      const prefix = 'TDL-' + hang;
      const model = layMaModel_(name);
      let cand = model ? prefix + '-' + model : '';
      if (!cand || used[cand]) {
        seq[prefix] = (seq[prefix] || 0) + 1;
        cand = prefix + '-' + ('000' + seq[prefix]).slice(-4);
      }
      while (used[cand]) { seq[prefix] = (seq[prefix] || 0) + 1; cand = prefix + '-' + ('000' + seq[prefix]).slice(-4); }
      sku = cand;
      used[sku] = true;
      filled++;
    }
    out.push([sku]);
  }
  if (filled > 0) sh.getRange(2, iSku + 1, out.length, 1).setValues(out);
  Logger.log('SKU: đã điền ' + filled + ' ô');
  return filled;
}

// Tìm mã model trong tên: ưu tiên chuỗi có chữ + số + gạch ngang (HLG-240H-48A), bỏ qua dạng chỉ là công suất (240W)
function layMaModel_(name) {
  const toks = name.split(/\s+/).map(function (t) { return t.replace(/[^A-Za-z0-9\-]/g, ''); }).filter(function (t) { return t.length >= 4; });
  const ok = function (t) { return /[A-Za-z]/.test(t) && /\d/.test(t) && !/^\d+(\.\d+)?(W|V|A|MA|KW)$/i.test(t); };
  const found = toks.filter(function (t) { return ok(t) && t.indexOf('-') > -1; })[0] || toks.filter(ok)[0];
  return found ? found.toUpperCase().replace(/-+/g, '-').replace(/^-|-$/g, '') : '';
}