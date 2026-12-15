// ================================================================
// 1_Config_Data.gs — CONFIG + TIỆN ÍCH + ĐỌC DỮ LIỆU SHEET
// (Gồm: Config, Tiện ích, Đọc dữ liệu Sheet)
// ================================================================

// Model dự phòng — chỉ dùng khi tab API chưa có cột "Model" hoặc ô model bị để trống.
const GEMINI_MODEL = 'gemini-3.5-flash-lite';

// Thứ tự model lấy đúng từ cột Model của từng dòng key trong tab API.
// Key/token quản lý tập trung ở tab API: A=Tên Key, B=Giá trị, C=Trạng thái, D=Model.

// ---------------- BỘ NHỚ ĐỆM THEO TỪNG LƯỢT CHẠY ----------------
// Chỉ bật (RUN_CACHE_ON_ = true) trong các lượt tự động. Giúp đọc CONFIG/CATEGORY/PRODUCT đúng 1 lần
// thay vì hàng trăm lần (nguyên nhân làm lượt cũ mất hàng chục giây vô ích).
var RUN_CACHE_ON_ = false;
var CONFIG_CACHE_ = null, CATEGORIES_CACHE_ = null, PRODUCTS_CACHE_ = null;
function clearRunCache_() { CONFIG_CACHE_ = null; CATEGORIES_CACHE_ = null; PRODUCTS_CACHE_ = null; }

function getProps() {
  return PropertiesService.getScriptProperties();
}

// Đọc key/token từ tab API (A=Tên Key, B=Giá trị). Script Properties chỉ là dự phòng nếu ô Sheet trống.
function getSheetSecret_(name) {
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('API');
    if (!sheet || sheet.getLastRow() < 2) return '';
    const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 2).getValues();
    for (let i = 0; i < data.length; i++) {
      if (String(data[i][0] || '').trim().toUpperCase() === String(name).toUpperCase()) {
        const value = String(data[i][1] || '').trim();
        if (value && !/^(DAN_|KEY_CUA_BAN|YOUR_)/i.test(value)) return value;
      }
    }
  } catch (e) {}
  return '';
}
function getManagedSecret_(name) {
  return getSheetSecret_(name) || String(getProps().getProperty(name) || '').trim();
}

function getConfig() {
  if (RUN_CACHE_ON_ && CONFIG_CACHE_) return CONFIG_CACHE_;
  const out = readConfig_();
  if (RUN_CACHE_ON_) CONFIG_CACHE_ = out;
  return out;
}

function readConfig_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('CONFIG');
  if (!sheet) return {};
  const data = sheet.getDataRange().getValues();
  const config = {};
  data.forEach(row => { if (row[0]) config[row[0]] = row[1]; });
  return config;
}

// ---------------- Chọn model Gemini từ tab API ----------------
// Cách dùng: tab API, dòng 1 có ô tiêu đề "Model" (mặc định là cột D), ô ngay bên dưới (D2) ghi tên model,
// ví dụ: gemini-3.5-flash-lite | gemini-3.5-flash
// - Tìm cột theo tiêu đề "Model" ở dòng 1; nếu không thấy tiêu đề thì dùng ô D2.
// - Ô trống / không có tab API -> dùng GEMINI_MODEL mặc định ở đầu file.
function getGeminiModel() {
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('API');
    if (sheet && sheet.getLastColumn() >= 1) {
      const headers = sheet.getRange(1, 1, 1, Math.max(sheet.getLastColumn(), 4)).getValues()[0];
      let col = 4; // cột D
      for (let i = 0; i < headers.length; i++) {
        if (String(headers[i]).trim().toLowerCase() === 'model') { col = i + 1; break; }
      }
      const m = String(sheet.getRange(2, col).getValue()).trim();
      if (m) return m;
    }
  } catch (e) {}
  return GEMINI_MODEL;
}

// ---------------- Hàm tiện ích văn bản/HTML ----------------

function escapeHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function stripHtmlTags(str) {
  return String(str || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();
}

function sanitizeSeoFields(seo, fallbackTitle) {
  seo.seo_title = stripHtmlTags(seo.seo_title) || fallbackTitle || '';
  seo.meta_description = stripHtmlTags(seo.meta_description) || '';
  seo.short_description = stripHtmlTags(seo.short_description || seo.excerpt || '');
  seo.image_alts = Array.isArray(seo.image_alts) ? seo.image_alts.map(function (x) { return stripHtmlTags(x); }).filter(Boolean) : [];
  seo.image_captions = Array.isArray(seo.image_captions) ? seo.image_captions.map(function (x) { return stripHtmlTags(x); }).filter(Boolean) : [];
  return seo;
}

// Chuẩn hoá mảng FAQ do AI trả về — chấp nhận nhiều dạng key khác nhau (question/answer, q/a, cau_hoi/tra_loi...)
// Loại bỏ các mục thiếu câu hỏi hoặc câu trả lời để tránh hiện chữ "undefined" ngoài trang.
function normalizeFaqArray(faqRaw) {
  if (!Array.isArray(faqRaw)) return [];
  const pickQuestion = (item) => item.question || item.Question || item.cau_hoi || item.cauHoi || item.q || item.Q || '';
  const pickAnswer = (item) => item.answer || item.Answer || item.tra_loi || item.traLoi || item.a || item.A || '';

  const result = [];
  faqRaw.forEach(item => {
    let question = '', answer = '';
    if (typeof item === 'string') {
      // Nếu AI trả về dạng chuỗi "Câu hỏi? Trả lời..." thử tách bằng dấu ? đầu tiên
      const idx = item.indexOf('?');
      if (idx > -1) {
        question = item.substring(0, idx + 1).trim();
        answer = item.substring(idx + 1).trim();
      }
    } else if (item && typeof item === 'object') {
      question = stripHtmlTags(pickQuestion(item));
      answer = stripHtmlTags(pickAnswer(item));
    }
    if (question && answer) result.push({ question, answer });
  });
  return result;
}

// Loại bỏ mọi thẻ <a href="..."> trỏ về chính domain của mình trong nội dung AI viết
// (AI hay ghép sai URL nội bộ) — giữ lại phần chữ, chỉ bỏ đường link hỏng.
// Link nội bộ đúng sẽ được code tự chèn riêng ở khối "Sản phẩm liên quan".
function stripInternalLinks(html, domain) {
  if (!html || !domain) return html;
  try {
    const escapedDomain = domain.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp('<a\\b[^>]*href=(["\']).*?' + escapedDomain + '.*?\\1[^>]*>([\\s\\S]*?)<\\/a>', 'gi');
    return html.replace(regex, '$2');
  } catch (e) {
    return html;
  }
}

// Sản phẩm liên quan: ưu tiên related_sku/Sản phẩm liên quan dạng SKU, sau đó mới cùng danh mục.
function getRelatedProducts(currentProduct, categorySlug, limit) {
  limit = limit || 4;
  const all = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published' && p['Slug'] && p['Slug'] !== currentProduct['Slug']);
  const wanted = String(currentProduct['related_sku'] || currentProduct['Sản phẩm liên quan'] || '')
    .split(/[,|;\n]+/).map(s => s.trim().toLowerCase()).filter(Boolean);
  const picked = [];
  wanted.forEach(function (sku) {
    const found = all.find(p => String(p['SKU'] || '').trim().toLowerCase() === sku);
    if (found && !picked.some(p => p['Slug'] === found['Slug'])) picked.push(found);
  });
  if (categorySlug) {
    all.filter(p => getProductCategorySlugs(p).includes(categorySlug))
      .forEach(function (p) { if (picked.length < limit && !picked.some(x => x['Slug'] === p['Slug'])) picked.push(p); });
  }
  return picked.slice(0, limit);
}

function formatMoneyVN(priceStr) {
  if (!priceStr) return '';
  const num = parseInt(String(priceStr).replace(/[^0-9]/g, ''), 10);
  if (isNaN(num)) return escapeHtml(priceStr);
  return num.toLocaleString('vi-VN');
}

function extractYouTubeId(url) {
  if (!url || typeof url !== 'string') return '';
  url = url.trim();
  if (url.length === 11) return url;
  const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|watch\?v=|\&v=)([^#\&\?]*).*/;
  const match = url.match(regExp);
  return (match && match[2] && match[2].length === 11) ? match[2] : '';
}

function createSlug(str) {
  if (!str) return '';
  str = String(str).toLowerCase();
  str = str.replace(/à|á|ạ|ả|ã|â|ầ|ấ|ậ|ẩ|ẫ|ă|ằ|ắ|ặ|ẳ|ẵ/g, "a");
  str = str.replace(/è|é|ẹ|ẻ|ẽ|ê|ề|ế|ệ|ể|ễ/g, "e");
  str = str.replace(/ì|í|ị|ỉ|ĩ/g, "i");
  str = str.replace(/ò|ó|ọ|ỏ|õ|ô|ồ|ố|ộ|ổ|ỗ|ơ|ờ|ớ|ợ|ở|ỡ/g, "o");
  str = str.replace(/ù|ú|ụ|ủ|ũ|ư|ừ|ứ|ự|ử|ữ/g, "u");
  str = str.replace(/ỳ|ý|ỵ|ỷ|ỹ/g, "y");
  str = str.replace(/đ/g, "d");
  str = str.replace(/([^0-9a-z-\s])/g, '');
  str = str.replace(/(\s+)/g, '-');
  str = str.replace(/-+/g, '-');
  str = str.replace(/^-+|-+$/g, '');
  return str;
}

// ---------------- Quản lý API Key (Gemini, Groq, OpenRouter, ...) ----------------

// Dòng nào được coi là 1 key AI:
//  - Tên dòng bắt đầu bằng GEMINI_KEY, GROQ, OPENROUTER, AI_KEY hoặc API_KEY, HOẶC
//  - Key bắt đầu bằng AQ. / AIza (Gemini), gsk_ (Groq), sk-or- (OpenRouter)
// Nhà cung cấp khác chuẩn OpenAI: đặt tên dòng bắt đầu bằng AI_KEY (ví dụ AI_KEY_TOGETHER).
function isKeyRow_(nameUpper, key) {
  if (!key || /KEY_CUA_BAN|^DAN_|^YOUR_/i.test(key)) return false;
  if (/^(GITHUB_TOKEN|TELEGRAM_BOT_TOKEN)$/.test(nameUpper)) return false;
  if (/^(GEMINI_KEY|GROQ|OPENROUTER|AI_KEY|API_KEY)/.test(nameUpper)) return true;
  return /^(AQ\.|AIza|gsk_|sk-or-)/.test(key);
}

function getAllApiKeysFromSheet() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('API');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const keys = [];
  for (let i = 1; i < data.length; i++) {
    const rowName = String(data[i][0]).trim().toUpperCase();
    const keyValue = String(data[i][1]).trim();
    if (isKeyRow_(rowName, keyValue)) keys.push(keyValue);
  }
  return keys;
}

function updateKeyStatusOnSheet(targetKey, statusText) {
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('API');
    if (!sheet) return;
    const data = sheet.getDataRange().getValues();
    for (let i = 1; i < data.length; i++) {
      if (String(data[i][1]).trim() === targetKey) {
        sheet.getRange(i + 1, 3).setValue(statusText);
        break;
      }
    }
  } catch (e) {}
}

function getApiKeys() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('API');
  const active = [];
  if (!sheet || sheet.getLastRow() < 2) return active;
  const props = getProps();
  const now = Date.now();
  const data = sheet.getRange(2, 1, sheet.getLastRow() - 1, 3).getValues();

  // Đọc sheet 1 lần, ghi trạng thái 1 lần (bản cũ ghi từng key -> rất chậm)
  const statuses = data.map(row => {
    const name = String(row[0]).trim().toUpperCase();
    const key = String(row[1]).trim();
    if (!isKeyRow_(name, key)) return [row[2]];
    const blockUntil = parseInt(props.getProperty('BLOCK_KEY_' + md5Short_(key)) || '0', 10);
    if (now < blockUntil) return [props.getProperty('BLOCK_REASON_' + md5Short_(key)) || '❌ Đang khóa'];
    active.push(key);
    return ['✅ Hoạt động'];
  });
  sheet.getRange(2, 3, statuses.length, 1).setValues(statuses);
  return active;
}

function markKeyAsExhausted(key) {
  const props = getProps();
  props.setProperty('BLOCK_KEY_' + md5Short_(key), String(new Date().getTime() + 3600000));
  updateKeyStatusOnSheet(key, `❌ Hết token`);
}

function checkAllKeysStatus() {
  const keys = getAllApiKeysFromSheet();
  const active = getApiKeys();
  SpreadsheetApp.getUi().alert(
    'Model đang dùng: ' + getGeminiModel() +
    '\nTổng số key: ' + keys.length +
    '\nKey đang hoạt động: ' + active.length +
    '\nKey đang bị khóa: ' + (keys.length - active.length)
  );
}

// ---------------- Chẩn đoán / sửa GOOGLE_SERVICE_ACCOUNT_JSON ----------------

function testGoogleServiceAccountJson() {
  const jsonString = PropertiesService.getScriptProperties().getProperty('GOOGLE_SERVICE_ACCOUNT_JSON');
  const ui = SpreadsheetApp.getUi();
  if (!jsonString) {
    ui.alert('Chưa có GOOGLE_SERVICE_ACCOUNT_JSON trong Script Properties.\nVào Project Settings > Script Properties để thêm.');
    return;
  }
  try {
    const sa = JSON.parse(jsonString);
    if (!sa.private_key || !sa.client_email) {
      ui.alert('⚠️ JSON parse được nhưng thiếu trường private_key hoặc client_email.');
      return;
    }
    ui.alert('✅ JSON hợp lệ!\nclient_email: ' + sa.client_email);
  } catch (e) {
    const match = String(e).match(/position (\d+)/);
    let detail = String(e);
    if (match) {
      const pos = parseInt(match[1], 10);
      const start = Math.max(0, pos - 25);
      const end = Math.min(jsonString.length, pos + 25);
      const snippet = jsonString.substring(start, end);
      detail += '\n\nĐoạn văn bản quanh vị trí lỗi (25 ký tự mỗi bên):\n"' + snippet + '"';
    }
    ui.alert('❌ JSON bị lỗi cú pháp:\n\n' + detail + '\n\nThử dùng chức năng "🔧 Tự sửa JSON Service Account" trong menu.');
  }
}

function repairGoogleServiceAccountJson() {
  const props = PropertiesService.getScriptProperties();
  const ui = SpreadsheetApp.getUi();
  let jsonString = props.getProperty('GOOGLE_SERVICE_ACCOUNT_JSON');
  if (!jsonString) {
    ui.alert('Chưa có GOOGLE_SERVICE_ACCOUNT_JSON trong Script Properties.');
    return;
  }
  try {
    JSON.parse(jsonString);
    ui.alert('✅ JSON đã hợp lệ, không cần sửa.');
    return;
  } catch (e) {}

  let fixed = jsonString.replace(/\r\n/g, '\\n').replace(/\r/g, '\\n').replace(/\n/g, '\\n');
  try {
    const sa = JSON.parse(fixed);
    if (!sa.private_key || !sa.client_email) throw new Error('Thiếu private_key hoặc client_email sau khi sửa');
    props.setProperty('GOOGLE_SERVICE_ACCOUNT_JSON', fixed);
    ui.alert('✅ Đã tự động sửa và lưu lại JSON hợp lệ!\nclient_email: ' + sa.client_email);
  } catch (e2) {
    ui.alert('❌ Không thể tự động sửa.\nLỗi: ' + e2 + '\n\nCách khắc phục thủ công:\n1. Vào Google Cloud Console > IAM & Admin > Service Accounts > tải lại key JSON (tạo key mới nếu cần).\n2. Mở file bằng Notepad hoặc VS Code (KHÔNG dùng Word, Zalo, Notion vì chúng tự đổi dấu ngoặc kép/backslash).\n3. Copy toàn bộ nội dung, dán lại vào Script Properties > GOOGLE_SERVICE_ACCOUNT_JSON, ghi đè giá trị cũ.\n4. Chạy lại "🔍 Kiểm tra JSON Service Account".');
  }
}

// ---------------- Đọc dữ liệu từ Sheet (CATEGORY, PRODUCT, PROMPT) ----------------

function getCategories() {
  if (RUN_CACHE_ON_ && CATEGORIES_CACHE_) return CATEGORIES_CACHE_;
  const out = readCategories_();
  if (RUN_CACHE_ON_) CATEGORIES_CACHE_ = out;
  return out;
}

function readCategories_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('CATEGORY');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const list = [];
  for (let i = 1; i < data.length; i++) {
    if (!data[i][0]) continue;
    const cat = {};
    headers.forEach((h, idx) => cat[h] = data[i][idx]);
    if (!cat['Slug']) cat['Slug'] = createSlug(data[i][0]);
    list.push(cat);
  }
  return list;
}

function getCategoryBySlug(slug) {
  return getCategories().find(c => c['Slug'] === slug) || null;
}

function getAllProducts() {
  if (RUN_CACHE_ON_ && PRODUCTS_CACHE_) return PRODUCTS_CACHE_;
  const out = readAllProducts_();
  if (RUN_CACHE_ON_) PRODUCTS_CACHE_ = out;
  return out;
}

function readAllProducts_() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const list = [];
  const nameIdx = headers.findIndex(h => String(h).trim() === 'Tên sản phẩm');
  for (let i = 1; i < data.length; i++) {
    if (!data[i][0] && !(nameIdx > -1 && data[i][nameIdx])) continue;
    const p = {};
    headers.forEach((h, idx) => p[h] = data[i][idx]);
    if (!p['Slug']) p['Slug'] = createSlug(data[i][0]);
    list.push(p);
  }
  return list;
}

function getProductCategorySlugs(product) {
  const raw = product['Danh mục'] || '';
  return String(raw).split(/[,|;]+/).map(s => s.trim()).filter(s => s);
}

function getHomepageFaqs(limit) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('FAQ');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const list = [];
  for (let i = 1; i < data.length; i++) {
    const question = String(data[i][0] || '').trim();
    const answer = String(data[i][1] || '').trim();
    if (!question || !answer) continue;
    list.push({ question, answer });
    if (limit && list.length >= limit) break;
  }
  return list;
}

function getPromptTemplate(key) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('PROMPT');
  if (!sheet) return null;
  const data = sheet.getDataRange().getValues();
  for (let i = 0; i < data.length; i++) {
    if (String(data[i][0]).trim() === key) return data[i][1];
  }
  return null;
}

function buildProductPrompt(product, categoryNames) {
  let template = getPromptTemplate('PRODUCT_SEO_PROMPT');
  if (!template) return '';
  const config = getConfig();
  const rawImages = product['Ảnh R2'] || '';
  const list = rawImages.split(',').map(s => s.trim()).filter(s => s);
  return template.replace(/\{SKU\}/g, product['SKU'] || '')
                 .replace(/\{SO_ANH\}/g, String(list.length))
                 .replace(/\{TEN_SAN_PHAM\}/g, product['Tên sản phẩm'] || '')
                 .replace(/\{THONG_SO_KY_THUAT\}/g, product['Thông số kỹ thuật'] || '')
                 .replace(/\{GIA_BAN\}/g, product['Giá bán'] || '')
                 .replace(/\{DANH_MUC\}/g, categoryNames.join(', '))
                 .replace(/\{DOMAIN\}/g, config['Domain'] || '')
                 .replace(/\[LINK_ANH_1\]/g, list[0] || '')
                 .replace(/\[LINK_ANH_2\]/g, list[1] || list[0] || '');
}

// Kiểm tra CONFIG có đủ khóa bắt buộc — tránh lỗi URL "https://undefined/..."
function requireConfig(config, keys) {
  const missing = keys.filter(k => !config[k]);
  if (missing.length) throw new Error('Thiếu CONFIG: ' + missing.join(', '));
}

// Đọc JSON do AI trả về, có tự sửa các lỗi hay gặp (code fence, chữ thừa ngoài JSON, xuống dòng thật trong chuỗi)
function parseAiJson(raw) {
  let s = String(raw || '').replace(/```json|```/g, '').trim();
  try { return JSON.parse(s); } catch (e1) {}
  const a = s.indexOf('{'), b = s.lastIndexOf('}');
  if (a > -1 && b > a) s = s.substring(a, b + 1);
  try { return JSON.parse(s); } catch (e2) {}
  let out = '', inStr = false, esc = false;
  for (const ch of s) {
    if (inStr) {
      if (esc) { out += ch; esc = false; continue; }
      if (ch === '\\') { out += ch; esc = true; continue; }
      if (ch === '"') { inStr = false; out += ch; continue; }
      if (ch === '\n') { out += '\\n'; continue; }
      if (ch === '\r') { continue; }
      if (ch === '\t') { out += '\\t'; continue; }
      out += ch;
    } else {
      if (ch === '"') inStr = true;
      out += ch;
    }
  }
  return JSON.parse(out); // vẫn lỗi thì ném ra để nơi gọi ghi nguyên nhân vào sheet
}

// ---------------- ĐẾM LỖI TỪNG DÒNG (bỏ qua dòng sau MAX_FAILS lần lỗi) ----------------
const MAX_FAILS = 3;

function md5Short_(str) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, String(str), Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b < 0 ? b + 256 : b).toString(16)).slice(-2); }).join('').substring(0, 16);
}
// type: 'A' = bài viết, 'P' = sản phẩm
function failKey_(type, slugOrRow) { return 'FAIL_' + type + '_' + md5Short_(slugOrRow); }
function getFailCount_(type, slugOrRow) { return parseInt(getProps().getProperty(failKey_(type, slugOrRow)) || '0', 10) || 0; }
function addFail_(type, slugOrRow) {
  const n = getFailCount_(type, slugOrRow) + 1;
  getProps().setProperty(failKey_(type, slugOrRow), String(n));
  return n;
}
function clearFail_(type, slugOrRow) { try { getProps().deleteProperty(failKey_(type, slugOrRow)); } catch (e) {} }

// Cờ "cần dựng lại trang chủ/danh mục/sitemap/danh sách bài" — việc này chạy riêng 1 lần/ngày
function markCoreDirty_() { try { getProps().setProperty('CORE_DIRTY', '1'); } catch (e) {} }
function isCoreDirty_() { return getProps().getProperty('CORE_DIRTY') === '1'; }
function clearCoreDirty_() { try { getProps().deleteProperty('CORE_DIRTY'); } catch (e) {} }