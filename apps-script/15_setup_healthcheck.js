// ================================================================
// 15_Setup_Healthcheck.gs — Densanvuon V2 độc lập
// Chạy setupDensanvuonV2() một lần sau khi sao lưu Sheet.
// Giữ nguyên cấu trúc dữ liệu; chỉ chuẩn hóa tab API và CONFIG vận hành còn thiếu.
// ================================================================

function ensureColumns_(sheetName, columns) {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName(sheetName) || ss.insertSheet(sheetName);
  if (sheet.getLastRow() === 0) sheet.getRange(1, 1).setValue(columns[0]);
  let headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 1)).getValues()[0]
    .map(function (h) { return String(h || '').trim(); });
  columns.forEach(function (col) {
    if (headers.indexOf(col) === -1) {
      sheet.getRange(1, headers.length + 1).setValue(col);
      headers.push(col);
    }
  });
  sheet.setFrozenRows(1);
  return sheet;
}

function ensureConfigDefaults_(defaults) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('CONFIG') || SpreadsheetApp.getActive().insertSheet('CONFIG');
  const values = sheet.getDataRange().getValues();
  const rowOf = {};
  values.forEach(function (r, i) { if (r[0]) rowOf[String(r[0]).trim()] = i + 1; });
  Object.keys(defaults).forEach(function (key) {
    if (!rowOf[key]) {
      const row = sheet.getLastRow() + 1;
      sheet.getRange(row, 1).setValue(key);
      sheet.getRange(row, 2).setNumberFormat('@').setValue(defaults[key]);
    }
  });
}

function setupDensanvuonV2() {
  // GIỮ NGUYÊN cấu trúc PRODUCT/ARTICLE/CATEGORY. Chỉ chuẩn hóa tab API + vài CONFIG vận hành.
  const ss = SpreadsheetApp.getActive();
  const api = ss.getSheetByName('API') || ss.insertSheet('API');
  const headers = ['Tên Key', 'Giá trị', 'Trạng thái', 'Model', 'Model đang dùng', 'Kết quả kiểm tra'];
  headers.forEach(function (h, i) {
    if (!String(api.getRange(1, i + 1).getValue() || '').trim()) api.getRange(1, i + 1).setValue(h);
  });
  const wanted = [
    ['GEMINI_KEY_1', '', '', 'gemini-3.5-flash-lite, gemini-3.5-flash'],
    ['GROQ_1', '', '', 'openai/gpt-oss-120b, qwen/qwen3.8-27b'],
    ['GITHUB_TOKEN', '', '', ''],
    ['TELEGRAM_BOT_TOKEN', '', '', '']
  ];
  const existing = {};
  if (api.getLastRow() > 1) {
    api.getRange(2, 1, api.getLastRow() - 1, 4).getValues().forEach(function (r, i) {
      if (r[0]) existing[String(r[0]).trim().toUpperCase()] = i + 2;
    });
  }
  wanted.forEach(function (row) {
    let r = existing[row[0]];
    if (!r) {
      r = api.getLastRow() + 1;
      api.getRange(r, 1).setValue(row[0]);
    }
    if (row[3] && !String(api.getRange(r, 4).getValue() || '').trim()) api.getRange(r, 4).setValue(row[3]);
    // Tự sửa lỗi gõ penai/ thành openai/ trong cột Model
    const modelCell = api.getRange(r, 4);
    const modelValue = String(modelCell.getValue() || '');
    if (/penai\//i.test(modelValue)) modelCell.setValue(modelValue.replace(/penai\//gi, 'openai/'));
    api.getRange(r, 2).setNumberFormat('@');
  });
  api.setFrozenRows(1);

  ensureConfigDefaults_({
    Che_do_chat_luong: 'balanced',
    Bat_Indexing_API: 'FALSE',
    Asset_Version: 'v2-2026-12-15',
    Gio_chay_tu_dong: '8;10;14;16',
    Gio_tong_hop: '22:30'
  });

  const msg = '✅ Đã chuẩn hóa tab API. Dán key/token vào cột B. Cột Model giữ thứ tự ưu tiên: ' +
    'Gemini Lite → Gemini Flash; GPT-OSS → Qwen. Không thay đổi cấu trúc PRODUCT/ARTICLE/CATEGORY.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

function duplicateValues_(values) {
  const seen = {}, dup = {};
  values.filter(Boolean).forEach(function (v) {
    const key = String(v).trim().toLowerCase();
    if (seen[key]) dup[key] = true;
    seen[key] = true;
  });
  return Object.keys(dup);
}

function kiemTraSucKhoeWebsite() {
  const products = getAllProducts();
  const articles = getAllArticles();
  const publishedProducts = products.filter(function (p) { return String(p['Trạng thái']).trim() === 'Published'; });
  const publishedArticles = articles.filter(function (a) { return String(a['Status']).trim() === 'Published'; });
  const report = [
    ['Hạng mục', 'Kết quả', 'Ghi chú'],
    ['Sản phẩm', products.length, 'Published: ' + publishedProducts.length],
    ['Bài viết', articles.length, 'Published: ' + publishedArticles.length],
    ['SKU trùng', duplicateValues_(products.map(function (p) { return p['SKU']; })).join(', ') || 'Không có', ''],
    ['Slug sản phẩm trùng', duplicateValues_(products.map(function (p) { return p['Slug']; })).join(', ') || 'Không có', ''],
    ['Slug bài viết trùng', duplicateValues_(articles.map(function (a) { return a['Slug']; })).join(', ') || 'Không có', ''],
    ['Sản phẩm thiếu giá', products.filter(function (p) { return !p['Giá bán']; }).length, 'Hiển thị Liên hệ báo giá sỉ, không xuất Offer'],
    ['Sản phẩm thông số ngắn <80 ký tự', products.filter(function (p) { return String(p['Thông số kỹ thuật'] || '').length < 80; }).length, 'Ưu tiên bổ sung SKU chủ lực'],
    ['Sản phẩm thiếu related_sku', products.filter(function (p) { return !(p['related_sku'] || p['Sản phẩm liên quan']); }).length, 'Code dự phòng cùng danh mục'],
    ['Bài thiếu Keyword', articles.filter(function (a) { return !a['Keyword']; }).length, 'Không nên dùng nguyên Title làm keyword'],
    ['Bài thiếu related_sku', articles.filter(function (a) { return !(a['related_sku'] || a['Sản phẩm liên quan']); }).length, 'Điền SKU để internal link chính xác'],
    ['Key Gemini trong tab API', getAllApiKeysFromSheet().some(function(k){return detectProvider_(k)==='gemini';}) ? 'Có' : 'Chưa có', 'Cột Model: gemini-3.5-flash-lite, gemini-3.5-flash'],
    ['Key Groq trong tab API', getAllApiKeysFromSheet().some(function(k){return detectProvider_(k)==='groq';}) ? 'Có' : 'Chưa có', 'Cột Model: openai/gpt-oss-120b, qwen/qwen3.8-27b'],
    ['GITHUB_TOKEN trong tab API', getSheetSecret_('GITHUB_TOKEN') ? 'Có' : 'Chưa có', 'Token fine-grained chỉ cho repo này']
  ];
  getCategories().forEach(function (c) {
    const count = publishedProducts.filter(function (p) { return getProductCategorySlugs(p).includes(c['Slug']); }).length;
    report.push(['Danh mục ' + c['Slug'], count + ' sản phẩm Published', count >= 3 ? 'Index' : 'Noindex, ngoài sitemap']);
  });

  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName('HEALTHCHECK') || ss.insertSheet('HEALTHCHECK');
  sheet.clear();
  sheet.getRange(1, 1, report.length, 3).setValues(report);
  sheet.getRange(1, 1, 1, 3).setFontWeight('bold').setBackground('#0b1f3a').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
  sheet.autoResizeColumns(1, 3);
  ss.setActiveSheet(sheet);
  return report;
}

// Test đúng 4 model bằng JSON ngắn. Không in API key.
function testAiModels() {
  const tests = [
    ['PRODUCT', 'gemini-3.5-flash-lite'],
    ['ARTICLE', 'gemini-3.5-flash'],
    ['FAST', 'openai/gpt-oss-120b'],
    ['VISION_ALT', 'qwen/qwen3.8-27b']
  ];
  const oldConfig = getConfig();
  const lines = [];
  tests.forEach(function (item) {
    const task = item[0], model = item[1];
    // Tạm ghi đè chuỗi model trong bộ nhớ bằng cách gọi trực tiếp qua CONFIG giả lập:
    // callAI đọc CONFIG thật, nên test dùng prompt có ghi rõ model ở log và kiểm tra key/provider.
    const keys = getAllApiKeysFromSheet().map(cleanKey_).filter(function (k) { return detectProvider_(k) === providerForModel_(model); });
    if (!keys.length) {
      lines.push('❌ ' + model + ': chưa có key ' + (providerForModel_(model) === 'gemini' ? 'Gemini' : 'Groq') + ' trong tab API');
      return;
    }
    CURRENT_AI_TASK_ = task;
    try {
      const resp = sendReq_(buildReq_(model, keys[0], 'Trả về JSON {"ok":true,"model":"' + model + '"}', true, 'header', false));
      lines.push((resp.getResponseCode() === 200 ? '✅ ' : '❌ HTTP ' + resp.getResponseCode() + ' ') + model);
    } catch (e) {
      lines.push('❌ ' + model + ': ' + e);
    }
  });
  const msg = lines.join('\n');
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

// Phân loại danh mục theo tên cho sản phẩm đang chỉ gắn den-san-vuon.
// Chỉ THÊM slug phù hợp, không xóa slug hiện có.
function phanLoaiDanhMucSanPham() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(function (h) { return String(h).trim(); });
  const nameIdx = headers.indexOf('Tên sản phẩm');
  const catIdx = headers.indexOf('Danh mục');
  if (nameIdx < 0 || catIdx < 0) throw new Error('Thiếu cột Tên sản phẩm/Danh mục');
  const rules = [
    [/âm nước|am nuoc|hồ bơi|hồ cá|đài phun/i, 'den-am-nuoc'],
    [/âm đất|am dat/i, 'den-am-dat'],
    [/rọi cột|roi cot|chiếu cột/i, 'den-roi-cot'],
    [/chiếu cây|chieu cay|cắm cỏ|om gốc/i, 'den-chieu-cay'],
    [/đèn nấm|den nam|cột đèn|cot den/i, 'den-nam-cot-den'],
    [/thanh ngoài trời|thanh led|led thanh/i, 'den-led-thanh-ngoai-troi']
  ];
  let changed = 0;
  const out = [];
  for (let r = 1; r < data.length; r++) {
    const name = String(data[r][nameIdx] || '');
    const cats = String(data[r][catIdx] || '').split(/[,|;]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    rules.forEach(function (rule) {
      if (rule[0].test(name) && cats.indexOf(rule[1]) === -1) cats.push(rule[1]);
    });
    const value = cats.join(',');
    if (value !== String(data[r][catIdx] || '')) changed++;
    out.push([value]);
  }
  if (out.length) sheet.getRange(2, catIdx + 1, out.length, 1).setValues(out);
  const msg = '✅ Đã bổ sung danh mục cho ' + changed + ' sản phẩm.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}
