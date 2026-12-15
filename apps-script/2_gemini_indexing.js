// ================================================================
// 2_Gemini_Indexing.gs — GỌI AI VIẾT CONTENT (ĐA NHÀ CUNG CẤP) + GOOGLE INDEXING
// ----------------------------------------------------------------
// CÁCH DÙNG: tab API, cột B = key, cột D = model của key đó.
//   Nhà cung cấp TỰ NHẬN theo đầu key:
//     AQ. / AIza  -> Gemini
//     gsk_        -> Groq        (https://api.groq.com/openai/v1)
//     sk-or-      -> OpenRouter  (https://openrouter.ai/api/v1)
//   Nhà cung cấp khác chuẩn OpenAI: ghi ở cột D dạng  https://host/v1|ten-model
//   Cột D nhập được NHIỀU model, cách nhau dấu phẩy: model đầu lỗi thì thử model kế.
//   Cột D trống: dùng model mặc định của nhà cung cấp đó.
// THỨ TỰ DÙNG: key Gemini được ưu tiên; key Groq/OpenRouter/khác là dự phòng khi Gemini lỗi.
// ================================================================


// ================================================================
// BỘ BẢO VỆ HẠN MỨC urlfetch — dùng chung cho mọi lệnh gọi mạng
// ================================================================
var URLFETCH_DEAD = false;

function todayKey_() { return Utilities.formatDate(new Date(), 'Asia/Bangkok', 'yyyyMMdd'); }

function isUrlfetchQuotaError_(e) {
  return /urlfetch|too many times|quá nhiều lần/i.test(String(e));
}

function markUrlfetchDead_() {
  URLFETCH_DEAD = true;
  try { getProps().setProperty('URLFETCH_BLOCK_UNTIL', String(Date.now() + 3 * 3600 * 1000)); } catch (e) {}
}

function urlfetchBlocked_() {
  const until = parseInt(getProps().getProperty('URLFETCH_BLOCK_UNTIL') || '0', 10);
  return Date.now() < until;
}

function getFetchCountToday_() {
  return parseInt(getProps().getProperty('FETCH_COUNT_' + todayKey_()) || '0', 10) || 0;
}

function urlfetchBudgetOk_() {
  const cap = parseInt(getConfig().Gioi_han_urlfetch_ngay || '3000', 10) || 3000;
  return getFetchCountToday_() < cap;
}

// true = còn được phép gọi mạng
function canFetch_() {
  return !URLFETCH_DEAD && !urlfetchBlocked_() && urlfetchBudgetOk_();
}

function fetchCounted_(url, opt) {
  try {
    const p = getProps();
    const k = 'FETCH_COUNT_' + todayKey_();
    p.setProperty(k, String((parseInt(p.getProperty(k) || '0', 10) || 0) + 1));
  } catch (e) {}
  try {
    return UrlFetchApp.fetch(url, opt);
  } catch (e) {
    if (isUrlfetchQuotaError_(e)) markUrlfetchDead_();
    throw e;
  }
}

function viewFetchCount() {
  const cap = parseInt(getConfig().Gioi_han_urlfetch_ngay || '3000', 10) || 3000;
  const until = parseInt(getProps().getProperty('URLFETCH_BLOCK_UNTIL') || '0', 10);
  const blocked = Date.now() < until;
  SpreadsheetApp.getUi().alert(
    'Số lần gọi urlfetch của site này hôm nay: ' + getFetchCountToday_() + ' / mức tự đặt ' + cap +
    '\nTrạng thái: ' + (blocked ? '🔴 Đang tạm dừng do Google báo hết quota (tới ' + Utilities.formatDate(new Date(until), 'Asia/Bangkok', 'HH:mm dd/MM') + ')' : '🟢 Bình thường') +
    '\n\n(Chỉ đếm lệnh gọi của project này. Hạn mức thật của Google tính chung cho cả tài khoản: 20.000/ngày Gmail thường, 100.000/ngày Workspace.)');
}

function clearUrlfetchBlock() {
  getProps().deleteProperty('URLFETCH_BLOCK_UNTIL');
  URLFETCH_DEAD = false;
  try { SpreadsheetApp.getUi().alert('✅ Đã mở khóa tạm dừng urlfetch.'); } catch (e) {}
}

// Số mili-giây còn lại tới 0h giờ Thái Bình Dương (lúc quota ngày của Gemini reset) + 5 phút đệm
function msUntilGeminiDailyReset() {
  const t = Utilities.formatDate(new Date(), 'America/Los_Angeles', 'HH:mm:ss').split(':');
  const secsToday = parseInt(t[0], 10) * 3600 + parseInt(t[1], 10) * 60 + parseInt(t[2], 10);
  return (86400 - secsToday) * 1000 + 5 * 60 * 1000;
}

// Khóa 1 key trong ms mili-giây và ghi trạng thái lên tab API
function blockKeyFor(key, ms, label) {
  const props = getProps();
  props.setProperty('BLOCK_KEY_' + md5Short_(key), String(Date.now() + ms));
  props.setProperty('BLOCK_REASON_' + md5Short_(key), label);
  updateKeyStatusOnSheet(key, label);
}

// Rút gọn kết quả 1 lần gọi thành "mã HTTP + lý do" để hiển thị
function briefGeminiResult_(resp) {
  const code = resp.getResponseCode();
  if (code === 200) return '✅ 200 OK';
  let msg = '';
  try {
    const e = JSON.parse(resp.getContentText()).error || {};
    msg = (e.status || e.code || '') + ' ' + (e.message || '');
  } catch (x) { msg = resp.getContentText(); }
  return '❌ ' + code + ' ' + String(msg).replace(/\s+/g, ' ').substring(0, 110);
}

// Bỏ key trùng nhau
function uniqueKeys_(arr) {
  const seen = {};
  return arr.filter(function (k) { if (!k || seen[k]) return false; seen[k] = true; return true; });
}

function cleanKey_(k) {
  return String(k || '').replace(/[\u200B-\u200D\uFEFF\u00A0\s"'`]/g, '');
}

// Chỉ dòng 2.5-flash mới gửi thinkingBudget = 0; model khác để mặc định
var CURRENT_AI_TASK_ = 'PRODUCT';
function aiTemperature_(task) {
  return ({ PRODUCT: 0.3, ARTICLE: 0.6, FAST: 0.3, QA: 0.2, VISION_ALT: 0.3 })[task] || 0.4;
}
function buildGenCfg_(model, withThinking) {
  const cfg = { responseMimeType: 'application/json', maxOutputTokens: CURRENT_AI_TASK_ === 'ARTICLE' ? 16384 : 8192, temperature: aiTemperature_(CURRENT_AI_TASK_) };
  return cfg;
}
function providerForModel_(model) {
  model = String(model || '');
  if (/^(openai|qwen)\//i.test(model)) return 'groq';
  if (/^gemini-/i.test(model)) return 'gemini';
  return '';
}
function getSecretApiKeys_() { return getAllApiKeysFromSheet().map(cleanKey_); }

// (giữ lại để các file khác nếu có gọi trực tiếp)
function fetchGemini_(key, model, prompt, withThinking, mode) {
  const base = 'https://generativelanguage.googleapis.com/v1beta/models/' + model + ':generateContent';
  const opt = {
    method: 'post', contentType: 'application/json', muteHttpExceptions: true,
    payload: JSON.stringify({ contents: [{ parts: [{ text: prompt }] }], generationConfig: buildGenCfg_(model, withThinking) })
  };
  let url = base;
  if (mode === 'query') url = base + '?key=' + encodeURIComponent(key);
  else opt.headers = { 'x-goog-api-key': key };
  return fetchCounted_(url, opt);
}

// Ghi tên model đang dùng của key vào cột E tab API
function updateKeyModelOnSheet_(key, model) {
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('API');
    if (!sheet || sheet.getLastRow() < 2) return;
    if (!String(sheet.getRange(1, 5).getValue()).trim()) sheet.getRange(1, 5).setValue('Model đang dùng');
    const vals = sheet.getRange(2, 2, sheet.getLastRow() - 1, 1).getValues();
    for (let i = 0; i < vals.length; i++) {
      if (cleanKey_(vals[i][0]) === key) { sheet.getRange(i + 2, 5).setValue(model); break; }
    }
  } catch (e) {}
}


// ================================================================
// ĐA NHÀ CUNG CẤP: nhận diện, dựng request, đọc kết quả
// ================================================================

// Đoán nhà cung cấp theo đầu key
function detectProvider_(key) {
  key = String(key || '');
  if (/^gsk_/i.test(key)) return 'groq';
  if (/^sk-or-/i.test(key)) return 'openrouter';
  return 'gemini';
}

// spec = "ten-model"  hoặc  "https://host/v1|ten-model" (nhà cung cấp tự khai báo, chuẩn OpenAI)
function parseModelSpec_(key, spec) {
  spec = String(spec || '').trim();
  if (/^https?:\/\//i.test(spec) && spec.indexOf('|') > 0) {
    const i = spec.indexOf('|');
    return { provider: 'custom', base: spec.substring(0, i).trim().replace(/\/+$/, ''), model: spec.substring(i + 1).trim() };
  }
  return { provider: detectProvider_(key), base: '', model: spec.replace(/^models\//, '').replace(/^penai\//i, 'openai/') };
}

// Dựng request cho đúng nhà cung cấp.
// strictJson = true: ép trả JSON | plain = true: câu hỏi test ngắn | mode: 'header' hoặc 'query' (chỉ Gemini)
function buildReq_(spec, key, prompt, strictJson, mode, plain) {
  const p = parseModelSpec_(key, spec);
  if (p.provider === 'gemini') {
    const base = 'https://generativelanguage.googleapis.com/v1beta/models/' + p.model + ':generateContent';
    const body = { contents: [{ parts: [{ text: prompt }] }] };
    if (!plain) body.generationConfig = buildGenCfg_(p.model, strictJson);
    const req = { method: 'post', contentType: 'application/json', muteHttpExceptions: true, payload: JSON.stringify(body) };
    if (mode === 'query') req.url = base + '?key=' + encodeURIComponent(key);
    else { req.url = base; req.headers = { 'x-goog-api-key': key }; }
    return req;
  }
  let url;
  if (p.provider === 'groq') url = 'https://api.groq.com/openai/v1/chat/completions';
  else if (p.provider === 'openrouter') url = 'https://openrouter.ai/api/v1/chat/completions';
  else url = p.base + '/chat/completions';

  const messages = [];
  if (!plain) messages.push({ role: 'system', content: 'Chỉ trả về MỘT đối tượng JSON hợp lệ, không kèm giải thích hay markdown.' });
  messages.push({ role: 'user', content: prompt });
  const body = { model: p.model, messages: messages, max_tokens: plain ? 20 : (CURRENT_AI_TASK_ === 'ARTICLE' ? 12000 : 8192), temperature: plain ? 0 : aiTemperature_(CURRENT_AI_TASK_) };
  if (!plain && strictJson) body.response_format = { type: 'json_object' };
  if (/^openai\/gpt-oss/i.test(p.model)) { body.reasoning_effort = 'low'; body.include_reasoning = false; }
  if (/^qwen\//i.test(p.model)) { body.reasoning_effort = 'none'; body.reasoning_format = 'hidden'; }
  return {
    url: url, method: 'post', contentType: 'application/json',
    headers: { 'Authorization': 'Bearer ' + key },
    payload: JSON.stringify(body), muteHttpExceptions: true
  };
}

// Gửi 1 request (đã có url bên trong) qua bộ đếm urlfetch
function sendReq_(req) {
  const o = {};
  Object.keys(req).forEach(function (k) { if (k !== 'url') o[k] = req[k]; });
  return fetchCounted_(req.url, o);
}

// Lấy phần chữ trả lời ra khỏi JSON của từng nhà cung cấp
function extractText_(provider, bodyText) {
  const j = JSON.parse(bodyText);
  if (provider === 'gemini') {
    const c = j.candidates;
    return (c && c[0] && c[0].content && c[0].content.parts)
      ? c[0].content.parts.map(function (p) { return p.text || ''; }).join('') : '';
  }
  const ch = j.choices;
  return (ch && ch[0] && ch[0].message && ch[0].message.content) || '';
}


// ================================================================
// CHỌN MODEL TRỰC TIẾP TRÊN SHEET (cột D "Model" của tab API)
// ================================================================

// Đọc cột D tab API -> { key: chuỗi model }
function getSheetModelMap_() {
  const map = {};
  try {
    const sheet = SpreadsheetApp.getActive().getSheetByName('API');
    if (!sheet || sheet.getLastRow() < 2) return map;
    const vals = sheet.getRange(2, 2, sheet.getLastRow() - 1, 3).getValues(); // cột B, C, D
    vals.forEach(function (r) {
      const k = cleanKey_(r[0]);
      const m = String(r[2] || '').trim().replace(/penai\//gi, 'openai/');
      if (k && m) map[k] = m;
    });
  } catch (e) {}
  return map;
}

// Danh sách model thử lần lượt cho 1 key
function getModelCandidates_(key, sheetModels) {
  const chosen = (key && sheetModels) ? sheetModels[key] : '';
  if (chosen) {
    const arr = chosen.split(/[,;\n]+/).map(function (s) { return s.trim(); }).filter(Boolean);
    if (arr.length) return arr;
  }
  const prov = detectProvider_(key);
  if (prov === 'groq') return ['openai/gpt-oss-120b', 'qwen/qwen3.8-27b'];
  if (prov === 'openrouter') return ['openrouter/auto'];
  return ['gemini-3.5-flash-lite', 'gemini-3.5-flash'];
}

// KIỂM TRA TỪNG KEY (song song, mọi nhà cung cấp). Kết quả ghi cột E, F. KHÔNG khóa key, KHÔNG đụng cột D.
function kiemTraTungKey() {
  const ss = SpreadsheetApp.getActive();
  const keys = uniqueKeys_(getAllApiKeysFromSheet().map(cleanKey_));
  const sheetModels = getSheetModelMap_();
  const lists = keys.map(function (k) { return getModelCandidates_(k, sheetModels); });
  const props = getProps();
  const result = keys.map(function () { return { text: '⏳', model: '' }; });
  let pending = keys.map(function (k, i) { return i; });

  for (let m = 0; pending.length > 0; m++) {
    pending = pending.filter(function (idx) { return m < lists[idx].length; });
    if (pending.length === 0) break;
    const reqs = pending.map(function (idx) {
      return buildReq_(lists[idx][m], keys[idx], 'Trả lời đúng 1 từ: OK', false, 'header', true);
    });
    let resps;
    try { resps = UrlFetchApp.fetchAll(reqs); } catch (e) { Logger.log('fetchAll lỗi: ' + e); break; }
    const next = [];
    resps.forEach(function (resp, n) {
      const idx = pending[n];
      const spec = lists[idx][m];
      const code = resp.getResponseCode();
      const prov = parseModelSpec_(keys[idx], spec).provider;
      if (code === 200) {
        result[idx] = { text: '✅ 200 OK (' + prov + ')', model: spec };
        props.setProperty('MODEL_OK_' + md5Short_(keys[idx]), spec);
      } else {
        result[idx] = { text: briefGeminiResult_(resp) + ' [' + prov + ': ' + spec + ']', model: '' };
        if (code === 404 || code >= 500) next.push(idx);   // model không có / quá tải -> thử model kế (nếu còn)
      }
    });
    pending = next;
  }

  let ok = 0;
  keys.forEach(function (k, i) { if (result[i].model) ok++; });

  try {
    const api = ss.getSheetByName('API');
    if (api && api.getLastRow() >= 2) {
      if (!String(api.getRange(1, 4).getValue()).trim()) api.getRange(1, 4).setValue('Model');
      if (!String(api.getRange(1, 5).getValue()).trim()) api.getRange(1, 5).setValue('Model đang dùng');
      if (!String(api.getRange(1, 6).getValue()).trim()) api.getRange(1, 6).setValue('Kết quả kiểm tra');
      const colB = api.getRange(2, 2, api.getLastRow() - 1, 1).getValues();
      const out = colB.map(function (r) {
        const idx = keys.indexOf(cleanKey_(r[0]));
        return idx >= 0 ? [result[idx].model || '', result[idx].text] : ['', ''];
      });
      api.getRange(2, 5, out.length, 2).setValues(out);
    }
    const old = ss.getSheetByName('KIEM_TRA_KEY');
    if (old) ss.deleteSheet(old);
  } catch (e) { Logger.log('Không ghi được kết quả vào tab API: ' + e); }

  const msg = 'Key dùng được: ' + ok + '/' + keys.length + '\nChi tiết từng key: cột E, F của tab API';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

// Mở khóa TẤT CẢ key đang bị khóa
function moKhoaTatCaKey() {
  const props = getProps();
  const all = props.getProperties();
  let n = 0;
  Object.keys(all).forEach(function (k) {
    if (k.indexOf('BLOCK_KEY_') === 0) { props.deleteProperty(k); n++; }
    if (k.indexOf('BLOCK_REASON_') === 0) props.deleteProperty(k);
  });
  getApiKeys(); // làm mới cột Trạng thái trên tab API
  Logger.log('Đã mở khóa ' + n + ' key.');
  try { SpreadsheetApp.getUi().alert('✅ Đã mở khóa ' + n + ' key.'); } catch (e) {}
}


// ================================================================
// GỌI AI (giữ tên callGemini để các file khác không phải sửa)
// ================================================================
function callAI(prompt, task) {
  CURRENT_AI_TASK_ = String(task || 'PRODUCT').toUpperCase();
  return callGeminiInternal_(prompt, CURRENT_AI_TASK_);
}
function callGemini(prompt, task) { return callAI(prompt, task || 'PRODUCT'); }
function callGeminiInternal_(prompt, task) {
  const props = getProps();
  const errors = [];
  if (!canFetch_()) {
    props.setProperty('LAST_GEMINI_ERROR', 'Tạm dừng: hết quota/giới hạn urlfetch');
    return getFallbackJson();
  }
  // Giữ nguyên cách quản lý cũ: key ở tab API, cột Model quyết định thứ tự ưu tiên của từng key.
  const keys = uniqueKeys_(getApiKeys().map(cleanKey_));
  const sheetModels = getSheetModelMap_();
  if (keys.length === 0) errors.push('Không có key AI đang hoạt động -> kiểm tra tab API hoặc chạy moKhoaTatCaKey()');


  // Ưu tiên: key Gemini trước, nhà cung cấp khác (Groq/OpenRouter/...) làm dự phòng.
  const allProps = props.getProperties();
  // Ưu tiên Gemini trước Groq; trong cùng nhà cung cấp giữ đúng thứ tự dòng ở tab API.
  const originalOrder = {};
  keys.forEach(function (k, i) { originalOrder[k] = i; });
  const rank = function (k) {
    return (detectProvider_(k) === 'gemini' ? 0 : 100) + (originalOrder[k] || 0);
  };
  keys.sort(function (a, b) { return rank(a) - rank(b); });

  const MAX_ATTEMPTS = 5;   // giới hạn số lần gọi mạng cho mỗi bài
  let attempts = 0;

  for (const key of keys) {
    if (typeof timeUp === 'function' && timeUp()) break;
    if (attempts >= MAX_ATTEMPTS || URLFETCH_DEAD) break;
    const fixed = sheetModels[key] || '';
    const cached = props.getProperty('MODEL_OK_' + md5Short_(key));
    let order = getModelCandidates_(key, sheetModels);
    if (!fixed && cached && order.indexOf(cached) >= 0) order = [cached].concat(order.filter(function (m) { return m !== cached; }));
    let keyBlocked = false, sawQuota = false, sawDaily = false, sawZero = false, n404 = 0, nTried = 0;

    for (let mi = 0; mi < order.length && !keyBlocked && attempts < MAX_ATTEMPTS && !(typeof timeUp === 'function' && timeUp()); mi++) {
      const model = order[mi];
      const prov = parseModelSpec_(key, model).provider;
      const tag = key.substring(0, 6) + '...[' + prov + ']';
      nTried++;
      attempts++;
      try {
        let resp = sendReq_(buildReq_(model, key, prompt, true, 'header', false));
        let code = resp.getResponseCode();
        let text = resp.getContentText();

        // Google chặn free tier của cả project (403) -> bỏ key ngay, KHÔNG tính vào giới hạn lần gọi
        if (prov === 'gemini' && code === 403 && /free tier|billing/i.test(text)) {
          attempts--;
          errors.push(tag + ': 403 project bị chặn free tier (cần bật billing hoặc đổi project)');
          blockKeyFor(key, 6 * 3600 * 1000, '⛔ Project bị Google chặn free tier (403) — cần billing/đổi project, khóa 6 giờ');
          keyBlocked = true;
          continue;
        }
        if (prov === 'gemini' && (code === 401 || code === 403)) {       // dự phòng ?key=
          attempts++;
          const r2 = sendReq_(buildReq_(model, key, prompt, true, 'query', false));
          if (r2.getResponseCode() === 200) { resp = r2; code = 200; text = resp.getContentText(); }
        }
        if (prov === 'gemini' && code === 400 && /thinking/i.test(text)) {   // model không nhận thinkingConfig
          attempts++;
          resp = sendReq_(buildReq_(model, key, prompt, false, 'header', false));
          code = resp.getResponseCode(); text = resp.getContentText();
        }
        if (prov !== 'gemini' && code === 400 && /response_format|json/i.test(text)) {   // model không hỗ trợ chế độ JSON
          attempts++;
          resp = sendReq_(buildReq_(model, key, prompt, false, 'header', false));
          code = resp.getResponseCode(); text = resp.getContentText();
        }

        if (code === 200) {
          let out = '';
          try { out = extractText_(prov, text); } catch (e) {}
          if (prov !== 'gemini') {
            // model ngoài Gemini hay bọc ```json ... ``` và đôi khi trả JSON hỏng -> làm sạch và kiểm tra
            out = String(out).replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/, '').trim();
            let okJson = false;
            try { JSON.parse(out); okJson = true; } catch (e) {}
            if (!okJson) { errors.push(tag + ' ' + model + ': 200 nhưng không phải JSON hợp lệ'); continue; }
          }
          if (out) {
            if (cached !== model) { props.setProperty('MODEL_OK_' + md5Short_(key), model); updateKeyModelOnSheet_(key, model); }
            return out;
          }
          errors.push(tag + ' ' + model + ': 200 nhưng không có nội dung: ' + text.substring(0, 150));
          continue;
        }
        errors.push(tag + ' ' + model + ': HTTP ' + code + ' ' + text.replace(/\s+/g, ' ').substring(0, 160));

        if (code === 404) {
          n404++;
          if (cached === model) props.deleteProperty('MODEL_OK_' + md5Short_(key));
          if (fixed) errors.push(tag + ': model "' + model + '" không tồn tại/không dùng được — kiểm tra lại tên model ở cột D');
          continue;
        }
        if (code === 429 || /RESOURCE_EXHAUSTED/.test(text)) {
          if (prov === 'gemini') {
            if (/limit:\s*0/i.test(text)) { sawQuota = true; sawZero = true; continue; }
            if (/perday|per day/i.test(text)) { sawQuota = true; sawDaily = true; continue; }
            blockKeyFor(key, 70 * 1000, '⏳ Vượt giới hạn/phút (khóa ~70 giây)'); keyBlocked = true; continue;
          }
          if (/per day|daily|TPD|RPD/i.test(text)) blockKeyFor(key, 3 * 3600 * 1000, '❌ Hết hạn mức ngày của ' + prov + ' (khóa 3 giờ)');
          else blockKeyFor(key, 70 * 1000, '⏳ ' + prov + ' vượt giới hạn/phút (khóa ~70 giây)');
          keyBlocked = true; continue;
        }
        if (code === 401) { blockKeyFor(key, prov === 'gemini' ? 10 * 60 * 1000 : 6 * 3600 * 1000, '❌ Key bị từ chối (401) — kiểm tra lại key'); keyBlocked = true; continue; }
        if (code === 403) { blockKeyFor(key, 10 * 60 * 1000, '❌ Key bị từ chối (403) — xem Logger'); keyBlocked = true; continue; }
        if (code >= 500) { continue; }   // nhà cung cấp quá tải tạm thời -> thử model kế / key kế
      } catch (e) {
        errors.push(tag + ' ' + model + ': ngoại lệ ' + e);
        if (isUrlfetchQuotaError_(e)) { markUrlfetchDead_(); break; }
      }
    }
    if (URLFETCH_DEAD) break;
    // Key tự chọn model ở cột D mà gõ sai tên thì KHÔNG khóa 12 giờ (sửa tên là chạy lại ngay)
    if (!fixed && !keyBlocked && nTried > 0 && n404 === nTried) blockKeyFor(key, 12 * 3600 * 1000, '⛔ Mọi model đều 404 với key này — bỏ qua 12 giờ');
    if (!keyBlocked && sawQuota) {
      if (sawDaily) blockKeyFor(key, msUntilGeminiDailyReset(), '❌ Hết quota ngày (tự mở sau khi Google reset ~14h-15h VN)');
      else if (sawZero) blockKeyFor(key, 6 * 3600 * 1000, '❌ Quota = 0 (key chưa được cấp quota, khóa 6 giờ)');
      else blockKeyFor(key, 30 * 60 * 1000, '❌ Hết quota (khóa 30 phút)');
    }
  }
  Logger.log('⚠️ callGemini THẤT BẠI (' + attempts + ' lần gọi):\n' + errors.join('\n'));
  props.setProperty('LAST_GEMINI_ERROR', errors.join(' | ').substring(0, 1500));
  return getFallbackJson();
}

function getFallbackJson() { return '__AI_FAILED__'; }


// ================================================================
// GOOGLE INDEXING API
// ================================================================

// Lấy access_token Indexing API và nhớ trong cache ~50 phút
function getIndexingToken_() {
  const cache = CacheService.getScriptCache();
  const cached = cache.get('INDEXING_TOKEN');
  if (cached) return cached;
  const jsonString = getProps().getProperty('GOOGLE_SERVICE_ACCOUNT_JSON');
  if (!jsonString) throw new Error('Thiếu GOOGLE_SERVICE_ACCOUNT_JSON trong Script Properties');
  const sa = JSON.parse(jsonString);
  const now = Math.floor(Date.now() / 1000);
  const header = { "alg": "RS256", "typ": "JWT" };
  const payload = { "iss": sa.client_email, "scope": "https://www.googleapis.com/auth/indexing", "aud": "https://oauth2.googleapis.com/token", "exp": now + 3600, "iat": now };
  const sigInput = Utilities.base64EncodeWebSafe(JSON.stringify(header)) + "." + Utilities.base64EncodeWebSafe(JSON.stringify(payload));
  const sig = Utilities.computeRsaSha256Signature(sigInput, sa.private_key);
  const jwt = sigInput + "." + Utilities.base64EncodeWebSafe(sig);
  const tokenResp = fetchCounted_("https://oauth2.googleapis.com/token", {
    method: "post", contentType: "application/x-www-form-urlencoded",
    payload: "grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer&assertion=" + jwt,
    muteHttpExceptions: true
  });
  const tokenData = JSON.parse(tokenResp.getContentText());
  if (!tokenData.access_token) throw new Error('Không lấy được access_token: ' + tokenResp.getContentText());
  cache.put('INDEXING_TOKEN', tokenData.access_token, 3000);
  return tokenData.access_token;
}

function sendUrlToGoogleIndex(url) {
  // MẶC ĐỊNH TẮT — chỉ chạy khi CONFIG Bat_Indexing_API = TRUE.
  if (String(getConfig().Bat_Indexing_API || '').toUpperCase() !== 'TRUE') return false;

  if (!url || String(url).includes('undefined')) {
    logIndexStatus(String(url), '❌ Lỗi', 'URL không hợp lệ (thiếu Domain trong CONFIG)');
    return false;
  }
  // URL đã index thành công trước đó thì KHÔNG gửi lại
  try { if (getAlreadyIndexedSet().has(String(url).trim())) return true; } catch (e) {}
  if (!canFetch_()) return false;

  try {
    const token = getIndexingToken_();
    const resp = fetchCounted_("https://indexing.googleapis.com/v3/urlNotifications:publish", {
      method: "post", contentType: "application/json",
      headers: { "Authorization": "Bearer " + token },
      payload: JSON.stringify({ "url": url, "type": "URL_UPDATED" }),
      muteHttpExceptions: true
    });
    const code = resp.getResponseCode();
    if (code >= 200 && code < 300) {
      logIndexStatus(url, '✅ Thành công', 'HTTP ' + code);
      markUrlIndexed(url);
      return true;
    }
    if (code === 401) CacheService.getScriptCache().remove('INDEXING_TOKEN');
    logIndexStatus(url, '❌ Lỗi', 'HTTP ' + code + ': ' + resp.getContentText());
    return false;
  } catch (e) {
    logIndexStatus(url, '❌ Lỗi', String(e));
    return false;
  }
}

function logIndexStatus(url, status, message) {
  try {
    const ss = SpreadsheetApp.getActive();
    let sheet = ss.getSheetByName('INDEX_LOG');
    if (!sheet) {
      sheet = ss.insertSheet('INDEX_LOG');
      sheet.appendRow(['Thời gian', 'URL', 'Trạng thái', 'Chi tiết']);
      sheet.getRange(1, 1, 1, 4).setFontWeight('bold');
    }
    sheet.appendRow([new Date(), url, status, message]);
  } catch (e) {}
}

function viewIndexLog() {
  const ss = SpreadsheetApp.getActive();
  const sheet = ss.getSheetByName('INDEX_LOG');
  if (!sheet) {
    SpreadsheetApp.getUi().alert('Chưa có log nào. Hãy publish ít nhất 1 trang trước.');
    return;
  }
  ss.setActiveSheet(sheet);
}

// ---------------- Hàng đợi index tự động: Danh mục + Sản phẩm + Bài viết (nếu có) ----------------

function getIndexQueueUrls() {
  const config = getConfig();
  const domain = config.Domain;
  const urls = [];

  getCategories().forEach(c => {
    if (c['Slug']) urls.push({ url: `https://${domain}/danh-muc/${c['Slug']}/`, type: 'Danh mục' });
  });

  getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published').forEach(p => {
    if (p['Slug']) urls.push({ url: `https://${domain}/san-pham/${p['Slug']}/`, type: 'Sản phẩm' });
  });

  // Tab ARTICLE — bài viết do AI viết (Status = Published mới được tính vào hàng đợi index).
  getAllArticles().filter(a => String(a['Status']).trim() === 'Published').forEach(a => {
    if (a['Slug']) urls.push({ url: `https://${domain}/bai-viet/${a['Slug']}/`, type: 'Bài viết' });
  });

  return urls;
}

function getAlreadyIndexedSet() {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName('INDEXED_URLS');
  if (!sheet) {
    sheet = ss.insertSheet('INDEXED_URLS');
    sheet.appendRow(['URL', 'Thời gian index thành công']);
    sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
    return new Set();
  }
  const data = sheet.getDataRange().getValues();
  const set = new Set();
  for (let i = 1; i < data.length; i++) {
    if (data[i][0]) set.add(String(data[i][0]).trim());
  }
  return set;
}

function markUrlIndexed(url) {
  const ss = SpreadsheetApp.getActive();
  let sheet = ss.getSheetByName('INDEXED_URLS');
  if (!sheet) {
    sheet = ss.insertSheet('INDEXED_URLS');
    sheet.appendRow(['URL', 'Thời gian index thành công']);
    sheet.getRange(1, 1, 1, 2).setFontWeight('bold');
  }
  const found = sheet.getRange('A:A').createTextFinder(url).matchEntireCell(true).findNext();
  if (!found) sheet.appendRow([url, new Date()]);
}

function dailyAutoIndex() {
  // Khi Indexing API đang tắt thì không làm gì
  if (String(getConfig().Bat_Indexing_API || '').toUpperCase() !== 'TRUE') return;

  const config = getConfig();
  const batchSize = parseInt(config.So_link_index_moi_ngay || '10', 10) || 10;

  const allUrls = getIndexQueueUrls();
  const doneSet = getAlreadyIndexedSet();
  const pending = allUrls.filter(item => !doneSet.has(item.url));

  if (pending.length === 0) {
    logIndexStatus('(Không có URL nào cần index)', 'ℹ️ Hoàn tất', 'Tất cả URL trong Danh mục/Sản phẩm/Bài viết đã được index trước đó');
    return;
  }

  const batch = pending.slice(0, batchSize);
  batch.forEach(item => {
    const success = sendUrlToGoogleIndex(item.url);
    if (success) markUrlIndexed(item.url);
    Utilities.sleep(300);
  });
}

function setupDailyIndexTrigger() {
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'dailyAutoIndex') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('dailyAutoIndex').timeBased().everyDays(1).atHour(3).create();
  SpreadsheetApp.getUi().alert('✅ Đã bật tự động index — mỗi ngày sẽ gửi tối đa 10 link (khoảng 3h sáng), bỏ qua link đã index rồi. Xem kết quả ở sheet INDEX_LOG và INDEXED_URLS.\n\nLưu ý: cần CONFIG Bat_Indexing_API = TRUE thì mới thực sự gửi.');
}

function removeDailyIndexTrigger() {
  let removed = 0;
  ScriptApp.getProjectTriggers().forEach(t => {
    if (t.getHandlerFunction() === 'dailyAutoIndex') { ScriptApp.deleteTrigger(t); removed++; }
  });
  SpreadsheetApp.getUi().alert(removed > 0 ? `✅ Đã tắt tự động index (${removed} lịch chạy).` : 'Hiện không có lịch tự động nào đang chạy.');
}

function debugKeys() {
  const a = getApiKeys();
  Logger.log('getApiKeys: ' + a.length + ' key -> ' + a.map(function (k) { return String(k).substring(0, 6); }).join(', '));
  const b = getAllApiKeysFromSheet();
  Logger.log('getAllApiKeysFromSheet: ' + b.length + ' key -> ' + b.map(function (k) { return String(k).substring(0, 6); }).join(', '));
}