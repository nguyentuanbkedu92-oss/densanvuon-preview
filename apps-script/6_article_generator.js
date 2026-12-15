// ================================================================
// 6_Article_Generator.gs — TỰ ĐỘNG VIẾT BÀI VIẾT (TAB ARTICLE)
// Người dùng chỉ cần điền: Title, Ảnh, YouTube (Keyword & Sản phẩm
// liên quan là tùy chọn) → hệ thống tự tạo Slug, tự gọi AI viết bài,
// tự đẩy lên GitHub, tự đánh dấu Status = Published.
// ĐÃ SỬA (mới nhất): generateAllArticles() có kiểm tra isOutOfTime(120)
// để dừng sớm khi chạy tự động (hàm nằm ở file 7).
// ================================================================

function getDefaultArticlePrompt() {
  return `Bạn là chuyên gia SEO đồng thời là biên tập viên Website cho thương hiệu {THUONG_HIEU}.

Nhiệm vụ: Viết một bài viết chuẩn SEO chất lượng cao để đăng lên website.

Thông tin đầu vào:
- Tiêu đề: {TIEU_DE}
- Từ khóa chính: {TU_KHOA}
- Sản phẩm nên nhắc tới trong bài (chỉ nhắc TÊN, không tự chèn link): {SAN_PHAM_LIEN_QUAN}
- Website: {DOMAIN}

Thông tin thương hiệu chính thức (bắt buộc dùng chính xác, không được tự đổi số khác):
- Tên thương hiệu: {THUONG_HIEU}
- Hotline tư vấn kỹ thuật và báo giá duy nhất: {HOTLINE}
- Website chính thức: {DOMAIN}

YÊU CẦU NỘI DUNG:
- Viết từ 1.000-1.500 từ, nội dung hoàn toàn mới, không sao chép.
- Giọng văn chuyên nghiệp, đi thẳng vào vấn đề, viết cho người đọc trước, tối ưu SEO sau.
- Chỉ có duy nhất 1 tiêu đề chính (H1).
- Có từ 4-8 mục lớn (H2), mỗi H2 có thể có 0-5 mục nhỏ (H3) nếu cần.
- Mỗi đoạn văn tối đa 4 dòng. Có danh sách gạch đầu dòng khi phù hợp.
- Có ví dụ thực tế, lời khuyên thực tế, có thể dùng tình huống cụ thể (công trình, khách hàng, dự án) thay vì nói chung chung.
- Từ khóa chính xuất hiện tự nhiên, không nhồi nhét, rải đều hợp lý trong toàn bài.
- Đoạn kết bài phải tóm tắt lại 2-3 ý chính của bài, không lặp nguyên văn câu đã viết ở trên.

QUY TẮC CHỐNG VĂN SÁO RỖNG (BẮT BUỘC TUÂN THỦ):
- TUYỆT ĐỐI KHÔNG mở đầu bài hoặc mở đầu bất kỳ mục nào bằng các cụm sáo rỗng kiểu: "Trong thế giới hiện đại...", "Trong bối cảnh...", "Không thể phủ nhận rằng...", "đóng vai trò quan trọng/quyết định...", "ngày càng trở nên phổ biến...". Nếu định viết câu dạng này, hãy thay bằng 1 câu nêu thẳng vấn đề, số liệu, hoặc tình huống cụ thể.
- Câu mở đầu bài viết (ngay sau H1) phải chứa 1 con số, 1 vấn đề cụ thể, hoặc 1 câu hỏi thực tế người đọc đang gặp — không viết câu giới thiệu chung chung về ngành/lĩnh vực.
- Mỗi H2 phải mở đầu bằng ý chính trực tiếp liên quan tên mục đó, không diễn giải lại tên mục bằng câu văn hoa mỹ trước khi vào nội dung.
- Tránh lặp cấu trúc câu "X đóng vai trò... trong việc Y" hoặc "X là yếu tố quan trọng giúp Y" quá 1 lần trong toàn bài.

QUY TẮC SỐ LIỆU (TĂNG CƯỜNG):
- Mỗi H2 nên có số liệu kỹ thuật khi dữ liệu đầu vào hoặc công thức tính cho phép; không tự bịa thông số, dự án hay khách hàng liên quan trực tiếp đến nội dung mục đó — không dồn hết số liệu vào 1-2 mục rồi các mục khác chỉ toàn văn miêu tả.
- Ưu tiên các loại số liệu: công suất (W), chip LED, loại nguồn, tuổi thọ (giờ), hiệu suất phát quang (lm/W), góc chiếu (độ), IP chống nước, khoảng cách lắp đặt (m), công thức/ví dụ tính chi phí điện thực tế (đơn vị: VNĐ/tháng).
- Khi so sánh 2 lựa chọn (ví dụ 2 công suất, 2 loại đèn), trình bày dạng gạch đầu dòng đối chiếu trực tiếp, không viết văn xuôi dài dòng để so sánh.
QUY TẮC NHẮC SẢN PHẨM TRONG THÂN BÀI:
- Với mỗi sản phẩm trong danh sách "Sản phẩm nên nhắc tới" ở trên, bắt buộc nhắc đến ĐÚNG NGUYÊN VĂN tên sản phẩm (không viết tắt, không đổi từ, không thêm/bớt chữ) ít nhất 1 lần trong phần thân bài, ở đoạn H2 nói về loại sản phẩm/chủ đề liên quan.
- Chỉ nhắc tên sản phẩm dưới dạng văn bản thường trong câu văn tự nhiên, KHÔNG tự chèn link, KHÔNG bọc trong dấu "**".
- Không liệt kê tên sản phẩm khô khan, phải lồng vào câu có ngữ cảnh (ví dụ khi nói về ưu điểm, cách chọn, ứng dụng thực tế).
- Nếu không có sản phẩm nào được cung cấp (ghi "không có"), bỏ qua quy tắc này.

TỐI ƯU GEO (SEO ĐỊA PHƯƠNG): Thỉnh thoảng lồng ghép tự nhiên tên tỉnh/thành trọng điểm (Hà Nội, TP.HCM, Đà Nẵng, Bình Dương, Đồng Nai, Quảng Ninh, Hải Phòng, miền Bắc, miền Nam...) vào các ví dụ thi công thực tế, tư vấn lắp đặt hoặc khu vực giao hàng.

TỐI ƯU AIO (AI OPTIMIZATION): Bắt buộc đưa vào số liệu kỹ thuật thực tế, chính xác (công suất W, loại chip LED, loại nguồn, tuổi thọ theo giờ, hiệu suất phát quang lm/W, công thức tính chi phí điện năng hàng tháng...) — các mô hình AI ưu tiên trích xuất và đề xuất bài viết có số liệu so sánh rõ ràng.

QUY TẮC HOTLINE TUYỆT ĐỐI: Mọi số điện thoại xuất hiện trong bài (kể cả trong FAQ) BẮT BUỘC là duy nhất số {HOTLINE}. Tuyệt đối không dùng bất kỳ số nào khác.

ĐỊNH DẠNG BẮT BUỘC CHO TRƯỜNG "content" TRONG JSON TRẢ VỀ:
- KHÔNG dùng thẻ HTML (không <h1><h2><p>...), KHÔNG dùng \`\`\` hay bất kỳ dấu backtick nào.
- Chỉ dùng các ký hiệu sau, mỗi ký hiệu ở đầu dòng riêng:
  # Tiêu đề chính (chỉ 1 dòng duy nhất, đây là H1)
  ## Tên mục lớn (H2) — BẮT BUỘC có ký hiệu "## " ở đầu dòng, không viết tiêu đề chay
  ### Tên mục nhỏ (H3) nếu cần
  - Nội dung gạch đầu dòng (nếu là danh sách)
  Các dòng còn lại là đoạn văn bình thường, không thêm ký hiệu gì phía trước.
- Dùng cặp dấu hai sao "**" để bọc cụm từ cần in đậm, ví dụ: **Tuổi thọ cao:**. Tuyệt đối KHÔNG viết ba dấu sao liền nhau "***" ở đầu dòng.
- KHÔNG tự chèn ảnh, KHÔNG tự chèn video, KHÔNG viết câu "xem ảnh/video minh họa" — hệ thống sẽ tự động chèn ảnh và video vào đúng vị trí phù hợp.
- KHÔNG chèn bất kỳ thẻ <a href> hay đường link nào — hệ thống sẽ tự chèn link sản phẩm liên quan riêng.
- Không thêm bất kỳ chữ nào khác ngoài nội dung bài viết (không lời chào, không ghi chú).

TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON HỢP LỆ (KHÔNG bọc trong markdown code fence \`\`\`json ... \`\`\`, không thêm chữ nào khác ngoài JSON):
{
  "seo_title": "Tiêu đề SEO hấp dẫn, chứa từ khóa chính, dưới 60 ký tự",
  "meta_description": "Mô tả SEO thu hút, chứa từ khóa chính và hotline {HOTLINE}, dưới 155 ký tự",
  "content": "Toàn bộ nội dung bài viết đúng định dạng quy định ở trên, dùng \\n để xuống dòng giữa các đoạn/mục",
  "image_alts": ["Alt ảnh hero 25-125 ký tự", "Alt ảnh trong bài 2", "Alt ảnh trong bài 3"],
  "image_captions": ["Caption ảnh hero", "Caption ảnh 2", "Caption ảnh 3"],
  "faq": [
    {"q": "Câu hỏi dạng hội thoại tự nhiên của người dùng thật, ví dụ: Mua ... ở đâu uy tín tại Hà Nội?", "a": "Trả lời trực diện, ngắn gọn, có tên {THUONG_HIEU} và hotline {HOTLINE}."},
    {"q": "Câu hỏi 2?", "a": "Trả lời trực diện, ngắn gọn."},
    {"q": "Câu hỏi 3?", "a": "Trả lời trực diện, ngắn gọn."},
    {"q": "Câu hỏi 4?", "a": "Trả lời trực diện, ngắn gọn."},
    {"q": "Câu hỏi 5?", "a": "Trả lời, kêu gọi hành động liên hệ hotline {HOTLINE}."}
  ]
}`;
}

function getArticlePromptTemplate() {
  return getPromptTemplate('ARTICLE_SEO_PROMPT') || getDefaultArticlePrompt();
}

// ---------------- Đọc dữ liệu ARTICLE ----------------

function getAllArticles() {
  const sheet = SpreadsheetApp.getActive().getSheetByName('ARTICLE');
  if (!sheet) return [];
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const titleIdx = headers.indexOf('Title');
  if (titleIdx === -1) return [];
  const list = [];
  for (let i = 1; i < data.length; i++) {
    if (!data[i][titleIdx]) continue; // bỏ dòng không có Title
    const a = {};
    headers.forEach((h, idx) => { if (h) a[h] = data[i][idx]; });
    if (!a['Slug']) a['Slug'] = createSlug(a['Title']);
    list.push(a);
  }
  return list;
}

function findRelatedProductsByText(text) {
  if (!text) return [];
  const fragments = String(text).split(/[,|;\n]+/).map(s => s.trim().toLowerCase()).filter(s => s);
  if (fragments.length === 0) return [];
  const allProducts = getAllProducts();
  const matched = [];
  fragments.forEach(frag => {
    const found = allProducts.find(p => {
      const sku = String(p['SKU'] || '').toLowerCase();
      const name = String(p['Tên sản phẩm'] || '').toLowerCase();
      const slug = String(p['Slug'] || '').toLowerCase();
      return sku.includes(frag) || name.includes(frag) || slug.includes(frag) || frag.includes(sku);
    });
    if (found && !matched.some(m => m['Slug'] === found['Slug'])) matched.push(found);
  });
  return matched;
}

function getArticleImageList(article, relatedProducts) {
  const raw = article['Ảnh'] || '';
  let list = parseImageList_(raw);
  if (list.length === 0 && relatedProducts && relatedProducts.length > 0) {
    relatedProducts.forEach(p => {
      const first = parseImageList_(p['Ảnh R2'])[0] || '';
      if (first) list.push(first);
    });
  }
  return list;
}

function buildArticlePrompt(article, relatedProducts, config) {
  let template = getArticlePromptTemplate();
  const relatedNames = relatedProducts.map(p => p['Tên sản phẩm']).join(', ');
  return template
    .replace(/\{TIEU_DE\}/g, article['Title'] || '')
    .replace(/\{TU_KHOA\}/g, article['Keyword'] || article['Title'] || '')
    .replace(/\{SAN_PHAM_LIEN_QUAN\}/g, relatedNames || 'không có')
    .replace(/\{DOMAIN\}/g, config['Domain'] || '')
    .replace(/\{THUONG_HIEU\}/g, config['Ten_thuong_hieu'] || '')
    .replace(/\{HOTLINE\}/g, config['Hotline'] || '');
}

function convertArticleMarkdown(raw) {
  if (!raw) return { html: '', h1: '' };
  const lines = String(raw).replace(/\r\n/g, '\n').split('\n');
  let h1 = '';
  const htmlParts = [];
  let listBuffer = [];

  function inlineBold(text) {
    const escaped = escapeHtml(text);
    return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }
  function flushList() {
    if (listBuffer.length) {
      htmlParts.push('<ul>' + listBuffer.map(li => '<li>' + li + '</li>').join('') + '</ul>');
      listBuffer = [];
    }
  }

  lines.forEach(rawLine => {
    const line = rawLine.trim();
    if (!line) { flushList(); return; }
    if (line.startsWith('### ')) { flushList(); htmlParts.push('<h3>' + inlineBold(line.slice(4).trim()) + '</h3>'); return; }
    if (line.startsWith('## ')) { flushList(); htmlParts.push('<h2>' + inlineBold(line.slice(3).trim()) + '</h2>'); return; }
    if (line.startsWith('# ')) { if (!h1) h1 = stripHtmlTags(line.slice(2).trim()); return; }
    if (line.startsWith('- ') || line.startsWith('* ')) { listBuffer.push(inlineBold(line.slice(2).trim())); return; }
    flushList();
    htmlParts.push('<p>' + inlineBold(line) + '</p>');
  });
  flushList();
  return { html: htmlParts.join('\n'), h1: h1 };
}

function autoLinkProductsInHtml(html, relatedProducts, config, maxLinksPerProduct) {
  if (!html || !relatedProducts || relatedProducts.length === 0) return html;
  maxLinksPerProduct = maxLinksPerProduct || 1;
  let result = html;

  relatedProducts.forEach(function (p) {
    const name = p['Tên sản phẩm'];
    const slug = p['Slug'];
    if (!name || !slug) return;

    const url = `https://${config.Domain}/san-pham/${slug}/`;
    const escapedName = String(name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const nameRegex = new RegExp(escapedName, 'i');
    let linksInserted = 0;

    result = result.replace(/(<p>|<li>)([\s\S]*?)(<\/p>|<\/li>)/g, function (match, openTag, inner, closeTag) {
      if (linksInserted >= maxLinksPerProduct) return match;
      if (/<a\s/i.test(inner)) return match;
      if (!nameRegex.test(inner)) return match;

      inner = inner.replace(nameRegex, function (m) {
        linksInserted++;
        return `<a href="${url}" title="${escapeHtml(name)}">${m}</a>`;
      });
      return openTag + inner + closeTag;
    });
  });

  return result;
}

// ---------------- Tạo 1 bài viết (Đã kiểm soát lỗi triệt để) ----------------

// Trả về: 'ok' | 'fail' (lỗi của bài này, tính vào 3 lần) | 'defer' (lỗi hạ tầng: hết key/quota — không tính lần lỗi)
function generateOneArticle(rowIndex) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('ARTICLE');
  if (!sheet) return 'defer';
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0].map(h => String(h).trim());
  const row = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
  const article = {};
  headers.forEach((h, i) => article[h] = row[i]);

  if (!article['Title']) return 'defer'; // bắt buộc phải có Tiêu đề

  const slugIdx = headers.indexOf('Slug') + 1;
  const statusIdx = headers.indexOf('Status') + 1;
  const contentIdx = headers.indexOf('Nội dung') + 1;
  const linkIdx = headers.indexOf('Link bài viết') + 1;

  if (!article['Slug']) {
    article['Slug'] = createSlug(article['Title']);
    if (slugIdx) sheet.getRange(rowIndex, slugIdx).setValue(article['Slug']);
  }

  const stamp = function () { return Utilities.formatDate(new Date(), 'GMT+7', 'dd/MM HH:mm'); };
  const note = function (txt) { if (contentIdx) sheet.getRange(rowIndex, contentIdx).setValue(txt); };
  const failId = article['Slug'];
  const fail = function (reason) {
    const n = addFail_('A', failId);
    note(n >= MAX_FAILS
      ? '❌ Bỏ qua sau ' + MAX_FAILS + ' lần lỗi (' + reason + ') - ' + stamp()
      : '⚠️ Tạm hoãn lần ' + n + '/' + MAX_FAILS + ': ' + reason + ' - ' + stamp());
    return 'fail';
  };

  const config = getConfig();
  const relatedProducts = findRelatedProductsByText(article['Sản phẩm liên quan']);

  try {
    const prompt = buildArticlePrompt(article, relatedProducts, config);
    const raw = callGemini(prompt, 'ARTICLE');

    // Hết key AI / lỗi API: lỗi hạ tầng, KHÔNG tính vào 3 lần lỗi của bài này
    if (raw.trim() === getFallbackJson().trim()) {
      note('⚠️ Tạm hoãn: Hết key AI / Lỗi API, chờ viết lại lượt sau - ' + stamp());
      return 'defer';
    }

    let seo;
    try { seo = parseAiJson(raw); }
    catch (parseErr) { return fail('Lỗi JSON ' + String(parseErr).substring(0, 70) + '; dài ' + raw.length + ' ký tự'); }

    seo = sanitizeSeoFields(seo, article['Title']);
    seo.faq = normalizeFaqArray(seo.faq);

    const rawContentText = String(seo.content || '');
    if (!rawContentText || rawContentText.length < 200 || rawContentText.includes("Nội dung đang được cập nhật")) {
      return fail('Nội dung AI quá ngắn hoặc lỗi');
    }

    const cleanYouTubeId = extractYouTubeId(article['YouTube']);
    const imageList = getArticleImageList(article, relatedProducts);
    if (!seo.image_alts.length) seo.image_alts = imageList.map(function (_, i) { return buildArticleAlt_(article['Title'], '', i); });
    const qualityErrors = validateArticleSeo_(article, seo, imageList);
    const strictGate = String(config.Che_do_chat_luong || 'balanced').toLowerCase() === 'strict';
    if (qualityErrors.length) Logger.log('⚠️ Quality gate bài viết ' + article['Slug'] + ': ' + qualityErrors.join(' | '));
    if (strictGate && qualityErrors.length) {
      note('🛑 Chưa đăng (strict): ' + qualityErrors.join('; ') + ' - ' + stamp());
      return 'defer';
    }
    const converted = convertArticleMarkdown(rawContentText);
    seo.h1 = converted.h1 || article['Title'];
    let bodyHtml = stripInternalLinks(converted.html, config.Domain);
    bodyHtml = autoLinkProductsInHtml(bodyHtml, relatedProducts, config, 1);
    bodyHtml = insertImagesIntoArticleHtml(bodyHtml, imageList, article['Title'], seo.image_alts, seo.image_captions);
    seo.content = bodyHtml;

    const html = renderArticleHTML(article, seo, config, relatedProducts, imageList, cleanYouTubeId);
    const code = pushToGitHub(`bai-viet/${article['Slug']}/index.html`, html, 'Update article');

    if (code === 429) { note('⏸ Tạm dừng (hết hạn mức gọi mạng), chờ lượt sau - ' + stamp()); return 'defer'; }
    if (code < 300) {
      if (statusIdx) sheet.getRange(rowIndex, statusIdx).setValue('Published');
      note('✅ Đã viết AI - ' + stamp());
      const articleUrl = `https://${config['Domain']}/bai-viet/${article['Slug']}/`;
      if (linkIdx) sheet.getRange(rowIndex, linkIdx).setValue(articleUrl);
      clearFail_('A', failId);
      markCoreDirty_();
      sendUrlToGoogleIndex(articleUrl);
      return 'ok';
    }
    return fail('Lỗi đẩy GitHub HTTP ' + code);
  } catch (e) {
    if (isUrlfetchQuotaError_(e)) { markUrlfetchDead_(); note('⏸ Hết hạn mức urlfetch trong ngày, chờ lượt sau - ' + stamp()); return 'defer'; }
    return fail('Lỗi ngoại lệ: ' + String(e).substring(0, 100));
  }
}

function renderArticleHTML(article, seo, config, relatedProducts, imageList, cleanYouTubeId) {
  const template = HtmlService.createTemplateFromFile('template-article');
  template.article = article;
  template.seo = seo;
  template.config = config;
  template.headAssets = renderHeadAssets(config);
  template.headerHtml = renderHeader(config);
  template.footerHtml = renderFooter(config);
  template.relatedProducts = relatedProducts || [];
  template.allCategories = getCategories().filter(function (c) {
    return getAllProducts().some(function (p) { return String(p['Trạng thái']).trim() === 'Published' && getProductCategorySlugs(p).includes(c['Slug']); });
  });
  template.imageList = imageList || [];
  template.cleanYouTubeId = cleanYouTubeId;
  return template.evaluate().getContent();
}

// Tìm bài viết kế tiếp cần viết (có Title, chưa Published, chưa lỗi quá MAX_FAILS lần). Trả về số dòng (1-based) hoặc 0.
function findNextPendingArticleRow_(skipRows) {
  skipRows = skipRows || [];
  const sheet = SpreadsheetApp.getActive().getSheetByName('ARTICLE');
  if (!sheet || sheet.getLastRow() < 2) return 0;
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const titleIdx = headers.indexOf('Title'), statusIdx = headers.indexOf('Status'), slugIdx = headers.indexOf('Slug');
  if (titleIdx === -1 || statusIdx === -1) return 0;
  const props = getProps().getProperties();
  for (let r = 1; r < data.length; r++) {
    if (skipRows.indexOf(r + 1) > -1) continue;
    const title = String(data[r][titleIdx] || '').trim();
    if (!title) continue;
    if (String(data[r][statusIdx]).trim() === 'Published') continue;
    let slug = slugIdx > -1 ? String(data[r][slugIdx]).trim() : '';
    if (!slug) slug = createSlug(title);
    if ((parseInt(props[failKey_('A', slug)] || '0', 10) || 0) >= MAX_FAILS) continue;   // đã lỗi đủ 3 lần -> bỏ qua
    return r + 1;
  }
  return 0;
}

// Viết tối đa `limit` bài THÀNH CÔNG trong lượt này (mặc định 1). Trả về số bài đã đăng thành công.
// KHÔNG còn dựng trang danh sách bài ở đây — việc đó gộp vào lượt "tổng hợp" chạy riêng (file 5/7).
function generateAllArticles(limit) {
  const max = limit || 1;
  let processed = 0, tries = 0;
  const tried = [];
  while (processed < max && tries < 2) {
    if (tries > 0 && isOutOfTime(90)) break;
    if (!canFetch_()) { Logger.log('⏹ Dừng viết bài: hết hạn mức urlfetch'); break; }
    const row = findNextPendingArticleRow_(tried);
    if (!row) break;
    tried.push(row);
    tries++;
    let res = 'fail';
    try {
      res = generateOneArticle(row);
    } catch (e) {
      Logger.log('❌ Lỗi khi tạo bài viết ở dòng ' + row + ': ' + e);
    }
    if (res === 'ok') processed++;
    else if (res === 'defer') break;
  }
  return processed;
}

function publishAllArticlesMenu() {
  RUN_START_MS = Date.now();
  const n = generateAllArticles(1);
  if (n > 0 && canFetch_()) generateArticleListPage();
  SpreadsheetApp.getUi().alert('✅ Đã chạy xong: ' + n + ' bài viết mới được đăng (mỗi lần bấm viết tối đa 1 bài để không bị quá thời gian). Bấm lại nếu muốn viết thêm.');
}

function regenerateArticleBySlug(slug) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('ARTICLE');
  if (!sheet) return;
  const data = sheet.getDataRange().getValues();
  const headers = data[0].map(h => String(h).trim());
  const slugIdx = headers.indexOf('Slug');
  const ui = SpreadsheetApp.getUi();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][slugIdx]).trim() === slug) {
      generateOneArticle(i + 1);
      generateArticleListPage();
      ui.alert('✅ Đã tạo lại bài viết: ' + slug);
      return;
    }
  }
  ui.alert('❌ Không tìm thấy bài viết với Slug: ' + slug);
}

function regenerateOneArticlePrompt() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt('Tạo lại 1 bài viết', 'Nhập Slug bài viết cần tạo lại:', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  const slug = resp.getResponseText().trim();
  if (!slug) return;
  regenerateArticleBySlug(slug);
}

function renderArticleCard(a) {
  const rawImages = a['Ảnh'] || '';
  const firstImg = String(rawImages).split(',')[0].trim();
  return `
  <a class="article-card" href="/bai-viet/${escapeHtml(a['Slug'])}/" style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:14px; display:flex; flex-direction:column;">
    ${firstImg ? `<img src="${escapeHtml(firstImg)}" alt="${escapeHtml(a['image_main_alt'] || buildArticleAlt_(a['Title'], '', 0))}" width="600" height="450" loading="lazy" decoding="async" style="width:100%; object-fit:cover; border-radius:8px; margin-bottom:12px;">` : ''}
    <h3 style="font-size:15px; color:#222; margin-bottom:6px; min-height:40px;">${escapeHtml(a['Title'])}</h3>
    <span style="margin-top:auto; color:#0068ff; font-weight:700; font-size:13px;">Đọc tiếp &rarr;</span>
  </a>`;
}

function generateArticleListHtml_() {
  const config = getConfig();
  const brand = config.Ten_thuong_hieu || '';
  const articles = getAllArticles().filter(a => String(a['Status']).trim() === 'Published');
  const title = `Bài viết & Kiến thức chiếu sáng | ${brand}`;
  const desc = `Tổng hợp bài viết, kiến thức, hướng dẫn chọn đèn LED chiếu sáng từ ${brand}.`;
  const url = `https://${config.Domain}/bai-viet/`;

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(desc)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="${escapeHtml(config.Logo)}" type="image/x-icon">
<meta name="robots" content="index, follow">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(desc)}">
<meta property="og:url" content="${url}">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[
{"@type":"ListItem","position":1,"name":"Trang chủ","item":"https://${config.Domain}/"},
{"@type":"ListItem","position":2,"name":"Bài viết","item":${JSON.stringify(url)}}
]}
</script>
${renderHeadAssets(config)}
</head>
<body>
${renderHeader(config)}
<div class="breadcrumb"><a href="https://${config.Domain}/">Trang chủ</a> &raquo; Bài viết</div>
<div class="container">
  <h1 style="margin-bottom:10px; font-size:28px;">Bài viết &amp; Kiến thức chiếu sáng</h1><p style="color:#475569">${articles.length} bài viết hướng dẫn chọn đèn, lắp đặt và ứng dụng thực tế.</p><div class="category-tools"><input id="articleSearch" type="search" placeholder="Tìm bài viết theo nhu cầu, công suất, SKU..." aria-label="Tìm bài viết"></div>
  ${articles.length > 0
    ? `<div id="articleGrid" class="card-grid" data-card-grid="24" data-search="articleSearch">${articles.map(renderArticleCard).join('')}</div><button class="load-more" data-load-more="articleGrid" type="button">Xem thêm bài viết</button>`
    : `<p style="color:#666;">Chưa có bài viết nào được đăng.</p>`}
</div>
${renderFooter(config)}
</body>
</html>`;
  return { html: html, url: url };
}

// Đẩy riêng trang danh sách bài (dùng khi chạy tay). Lượt tổng hợp hằng ngày đã gộp trang này vào 1 commit chung.
function generateArticleListPage() {
  const r = generateArticleListHtml_();
  const code = pushToGitHub('bai-viet/index.html', r.html, 'Update article list page');
  if (code < 300) sendUrlToGoogleIndex(r.url);
}

function insertImagesIntoArticleHtml(html, imageList, articleTitle, imageAlts, imageCaptions) {
  if (!html || !imageList || imageList.length === 0) return html;
  const extraImages = imageList.length > 1 ? imageList.slice(1, 3) : imageList.slice(0, 1); 
  if (extraImages.length === 0) return html;

  const h2Regex = /<h2[^>]*>([\s\S]*?)<\/h2>/g;
  const h2List = [];
  let match;
  while ((match = h2Regex.exec(html)) !== null) {
    h2List.push({ index: match.index, text: stripHtmlTags(match[1]) });
  }
  const usable = h2List.length > 1 ? h2List.slice(1) : h2List; 
  const step = Math.max(1, Math.floor(usable.length / extraImages.length));
  let offset = 0;

  extraImages.forEach(function (imgUrl, idx) {
    const posIdx = Math.min(idx * step, usable.length - 1);
    const target = usable[posIdx];
    const insertAt = target.index + offset;
    const altIndex = imageList.length > 1 ? idx + 1 : 0;
    const altText = (imageAlts && imageAlts[altIndex]) || (articleTitle + ' - ' + target.text);
    const caption = (imageCaptions && imageCaptions[altIndex]) || articleTitle;
    const imgTag = renderSeoFigure_(imgUrl, altText, caption, { width: 1200, height: 800 });
    html = html.slice(0, insertAt) + imgTag + html.slice(insertAt);
    offset += imgTag.length;
  });

  return html;
}