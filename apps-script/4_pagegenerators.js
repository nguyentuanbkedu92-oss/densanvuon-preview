// ================================================================
// 4_PageGenerators.gs — TẠO TRANG CHỦ, DANH MỤC, SẢN PHẨM
// (Gồm: tạo trang chủ, danh mục, sản phẩm)
// ĐÃ SỬA: generateOneProduct() tự động tạo Slug và ghi lại vào Sheet
// nếu cột "Slug" đang trống, thay vì bỏ qua sản phẩm trong im lặng.
// ĐÃ SỬA (mới): generateAllProducts() bỏ qua các hàng trống hoàn toàn
// (không có SKU lẫn Tên sản phẩm) — tránh ghi lỗi rác vào các hàng
// chỉ dính định dạng/border thừa phía dưới danh sách sản phẩm thật.
// ĐÃ SỬA (mới): Breadcrumb JSON-LD ở trang danh mục dựng bằng object
// JS thật rồi JSON.stringify() 1 lần, thay vì gõ tay JSON — tránh lỗi
// "Thiếu ',' hoặc ']' trong khai báo mảng" nếu cột "Tên danh mục" trống.
// ĐÃ SỬA (mới nhất): generateAllProducts() có kiểm tra isOutOfTime(230)
// để dừng sớm khi chạy tự động sắp hết 6 phút (hàm nằm ở file 7).
// ================================================================

// ---------------- Trang chủ ----------------
// Tách riêng phần "tạo HTML" (trả về {html, url}) khỏi phần "đẩy GitHub",
// để publishCoreFilesBatch() ở file 5 có thể lấy HTML này gộp chung 1 commit.

// Đổi text nhiều dòng trong CONFIG thành các đoạn <p>
function textToParagraphs(text) {
  return String(text || '').split('\n').map(s => s.trim()).filter(s => s)
    .map(s => '<p>' + escapeHtml(s) + '</p>').join('<br>');
}

function generateHomepageHtml(config) {
  config = config || getConfig();
  const brand = config.Ten_thuong_hieu || '';
  const soLuongSanPhamHienThi = parseInt(config.So_san_pham_trang_chu || '12', 10) || 12;
  const allProducts = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published')
    .sort((a,b) => (parseFloat(b['Ưu tiên'] || b['priority'] || 0) || 0) - (parseFloat(a['Ưu tiên'] || a['priority'] || 0) || 0))
    .slice(0, soLuongSanPhamHienThi);
  const publishedForCats = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published');
  const categories = getCategories().filter(c => publishedForCats.some(p => getProductCategorySlugs(p).includes(c['Slug'])));

  const title = config.SEO_title_trang_chu || `${brand} - Đèn LED Chính Hãng, Giá Sỉ Toàn Quốc`;
  const desc = config.Meta_description_trang_chu || `${brand} chuyên cung cấp đèn LED chiếu sáng chính hãng, giá sỉ, bảo hành dài hạn, giao hàng nhanh toàn quốc. Tư vấn miễn phí 24/7.`;
  const url = `https://${config.Domain}/`;
  const ogImage = config.Logo || '';

  // Nội dung trang chủ — có thể ghi đè từ CONFIG, không điền thì dùng mặc định bên dưới
  const heroTitle = config.Hero_tieu_de || `${brand} - Đèn LED Chiếu Sáng Chính Hãng, Giá Sỉ Toàn Quốc`;
  const categorySub = config.Danh_muc_mo_ta || 'Đa dạng chủng loại đèn LED cho mọi nhu cầu chiếu sáng gia đình, công trình và công nghiệp';
  const introTitle = config.Trang_chu_tieu_de_gioi_thieu || `Tại sao chọn ${brand}?`;
  const introHtml = config.Trang_chu_gioi_thieu
    ? textToParagraphs(config.Trang_chu_gioi_thieu)
    : `<p>${escapeHtml(brand)} là đơn vị chuyên cung cấp các dòng đèn LED chiếu sáng chính hãng, đa dạng mẫu mã từ đèn dân dụng, đèn công nghiệp đến đèn trang trí cao cấp. Với nhiều năm kinh nghiệm trong lĩnh vực chiếu sáng, chúng tôi cam kết mang đến sản phẩm chất lượng cao, giá thành cạnh tranh cùng chế độ bảo hành minh bạch, rõ ràng.</p>
    <br>
    <p>Đội ngũ tư vấn của ${escapeHtml(brand)} luôn sẵn sàng hỗ trợ khách hàng lựa chọn giải pháp chiếu sáng phù hợp nhất, từ công trình dân dụng, nhà xưởng đến các dự án chiếu sáng quy mô lớn. Liên hệ ngay hotline <strong>${escapeHtml(config.Hotline)}</strong> hoặc nhắn Zalo để được báo giá sỉ và tư vấn miễn phí.</p>`;

  const categoryShowcase = categories.map(c => {
    const items = publishedForCats.filter(p => getProductCategorySlugs(p).includes(c['Slug']));
    const img = c['Ảnh'] || c['Ảnh danh mục'] || parseImageList_((items[0]||{})['Ảnh R2'])[0] || '';
    return `<a class="category-card" href="/danh-muc/${escapeHtml(c['Slug'])}/">${img?`<img src="${escapeHtml(img)}" alt="${escapeHtml(c['Tên danh mục'])} Thành Đạt LED" width="640" height="400" loading="lazy" decoding="async">`:''}<div><strong>${escapeHtml(c['Tên danh mục'])}</strong><span>${items.length} sản phẩm · Xem danh mục →</span></div></a>`;
  }).join('');
  const heroProduct = allProducts.find(p => parseImageList_(p['Ảnh R2']).length) || {};
  const heroImage = parseImageList_(heroProduct['Ảnh R2'])[0] || '';
  const trustBadges = `<div class="trust-grid">
      <div class="trust-item"><strong>Giá sỉ tận xưởng</strong><span>Báo giá nhanh theo số lượng</span></div>
      <div class="trust-item"><strong>Tư vấn đúng nhu cầu</strong><span>Chọn công suất theo không gian</span></div>
      <div class="trust-item"><strong>Bảo hành rõ ràng</strong><span>Hỗ trợ kỹ thuật sau bán hàng</span></div>
      <div class="trust-item"><strong>Giao hàng toàn quốc</strong><span>Đóng gói cẩn thận, gửi nhanh</span></div>
    </div>`;
  const soLuongFaq = parseInt(config.So_faq_trang_chu || '20', 10) || 20;
  const faqs = getHomepageFaqs(soLuongFaq);
  const faqHtml = faqs.map(f => `
    <div class="faq-item">
      <h3>${escapeHtml(f.question)}</h3>
      <p>${escapeHtml(f.answer)}</p>
    </div>`).join('');
  const faqSchema = faqs.length > 0 ? `
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[${faqs.map(f => `{"@type":"Question","name":${JSON.stringify(f.question)},"acceptedAnswer":{"@type":"Answer","text":${JSON.stringify(f.answer)}}}`).join(',')}]}
</script>` : '';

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
<meta property="og:image" content="${escapeHtml(ogImage)}">
<meta property="og:url" content="${url}">
<script type="application/ld+json">
{"@context":"https://schema.org","@type":"Organization","name":${JSON.stringify(brand)},"url":${JSON.stringify(url)},"logo":${JSON.stringify(ogImage)},"contactPoint":{"@type":"ContactPoint","telephone":${JSON.stringify(config.Hotline || '')},"contactType":"customer service"}}
</script>
${faqSchema}
${renderHeadAssets(config)}
<style>
.hero { background:radial-gradient(circle at 85% 20%,rgba(255,184,0,.28),transparent 34%),linear-gradient(135deg,#07172e 0%,#123a6b 100%); color:#fff; padding:64px 20px; } .hero-inner{max-width:1200px;margin:auto;display:grid;grid-template-columns:1.05fr .95fr;gap:42px;align-items:center}.hero-media img{width:100%;aspect-ratio:4/3;object-fit:cover;border-radius:24px;box-shadow:0 24px 60px rgba(0,0,0,.32)}
.hero h1 { font-size:32px; font-weight:800; margin-bottom:14px; letter-spacing:-0.5px; }
.hero p { font-size:16px; color:#cbd5e1; max-width:640px; margin:0 0 26px; }
.hero .hero-actions { display:flex; gap:14px; flex-wrap:wrap; }
.hero .hero-actions a { padding:13px 26px; border-radius:8px; font-weight:700; font-size:15px; display:inline-flex; align-items:center; gap:8px; }
.hero .btn-primary { background:#ffcc00; color:#0b1f3a; }
.hero .btn-secondary { background:rgba(255,255,255,0.12); color:#fff; border:1px solid rgba(255,255,255,0.3); }
.section-title { font-size:22px; font-weight:800; color:#111; margin-bottom:6px; }
.section-sub { font-size:14.5px; color:#666; margin-bottom:24px; }
.section-block { padding:48px 20px; max-width:1200px; margin:0 auto; }
.section-block.alt { background:#fff; }
.category-grid { display:grid; grid-template-columns:repeat(auto-fit,minmax(150px,1fr)); gap:16px; }
.intro-seo { background:#fff; border-radius:14px; padding:32px; border:1px solid #e2e8f0; line-height:1.8; color:#444; font-size:15px; }
.intro-seo h2 { font-size:20px; color:#111; margin-bottom:14px; }
@media (max-width:768px) {
  .hero { padding:40px 16px; } .hero-inner{grid-template-columns:1fr;gap:26px}
  .hero h1 { font-size:24px; }
  .hero p { font-size:14.5px; }
  .section-block { padding:32px 16px; }
  .intro-seo { padding:20px; }
}
</style>
</head>
<body>
${renderHeader(config)}

<section class="hero"><div class="hero-inner"><div>
  <h1>${escapeHtml(heroTitle)}</h1>
  <p>${escapeHtml(desc)}</p>
  <div class="hero-actions">
    <a class="btn-primary" href="tel:${escapeHtml(config.Hotline)}">Gọi tư vấn: ${escapeHtml(config.Hotline)}</a>
    <a class="btn-secondary" href="https://zalo.me/${escapeHtml(config.Zalo)}" target="_blank" rel="noopener">Nhận báo giá Zalo</a>
  </div></div>
  ${heroImage?`<div class="hero-media"><img src="${escapeHtml(heroImage)}" alt="${escapeHtml(heroProduct['Tên sản phẩm']||brand)}" width="960" height="720" loading="eager" fetchpriority="high" decoding="async"></div>`:''}
</div></section>

<div class="section-block" style="padding-top:36px; padding-bottom:0;">
  ${trustBadges}
</div>

<section class="section-block">
  <h2 class="section-title">Danh mục sản phẩm</h2>
  <p class="section-sub">${escapeHtml(categorySub)}</p>
  <div class="category-grid">${categoryShowcase}</div>
</section>

<section class="section-block alt">
  <h2 class="section-title">Sản phẩm nổi bật</h2>
  <p class="section-sub">Những sản phẩm bán chạy nhất được khách hàng tin dùng</p>
  <div class="card-grid">${allProducts.map(renderProductCard).join('')}</div>
</section>

<section class="section-block">
  <div class="intro-seo">
    <h2>${escapeHtml(introTitle)}</h2>
    ${introHtml}
  </div>
</section>
${faqs.length ? `<section class="section-block"><div class="intro-seo"><h2>Câu hỏi thường gặp</h2>${faqHtml}</div></section>` : ''}

${renderFooter(config)}
</body>
</html>`;

  return { html: html, url: url };
}

// Giữ hàm này để menu / trigger cũ gọi riêng lẻ (push 1 mình trang chủ) vẫn hoạt động y như trước.
function generateHomepage() {
  const config = getConfig();
  const result = generateHomepageHtml(config);
  const code = pushToGitHub('index.html', result.html, 'Update homepage');
  if (code < 300) sendUrlToGoogleIndex(result.url);
}

// ---------------- Danh mục ----------------

function generateCategoryPageHtml(category, config) {
  config = config || getConfig();
  const matched = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published' && getProductCategorySlugs(p).includes(category['Slug']));
  const title = `${category['Tên danh mục']} - Giá Tốt Nhất | ${config.Ten_thuong_hieu || ''}`;
  const desc = category['Meta Description'] || category['Meta description'] || `Danh sách ${category['Tên danh mục']} chính hãng, giá sỉ, giao hàng toàn quốc.`;
  const url = `https://${config.Domain}/danh-muc/${category['Slug']}/`;
  const robots = matched.length >= 3 ? 'index, follow' : 'noindex, follow';

  // Dựng Breadcrumb bằng object JS thật rồi JSON.stringify() 1 lần — luôn ra JSON hợp lệ
  // kể cả khi category['Tên danh mục'] bị trống (trước đây gõ tay JSON nên
  // JSON.stringify(undefined) in ra chữ "undefined" không ngoặc kép -> vỡ cú pháp mảng).
  const breadcrumbSchema = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    "itemListElement": [
      { "@type": "ListItem", "position": 1, "name": "Trang chủ", "item": `https://${config.Domain}/` },
      { "@type": "ListItem", "position": 2, "name": category['Tên danh mục'] || '', "item": url }
    ]
  };

  const html = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(desc)}">
<link rel="canonical" href="${url}">
<link rel="icon" href="${escapeHtml(config.Logo)}" type="image/x-icon">
<meta name="robots" content="${robots}">
<meta property="og:type" content="website">
<meta property="og:title" content="${escapeHtml(title)}">
<meta property="og:description" content="${escapeHtml(desc)}">
<meta property="og:url" content="${url}">
<script type="application/ld+json">
${JSON.stringify(breadcrumbSchema)}
</script>
${renderHeadAssets(config)}
</head>
<body>
${renderHeader(config)}
<div class="breadcrumb"><a href="https://${config.Domain}/">Trang chủ</a> &raquo; ${escapeHtml(category['Tên danh mục'])}</div>
<div class="container">
  <h1 style="margin-bottom:10px; font-size:26px;">${escapeHtml(category['H1'] || category['Tên danh mục'])}</h1>
  <p style="color:#475569;max-width:820px">${escapeHtml(category['Mô tả ngắn'] || desc)}</p>
  <div class="category-tools"><input id="categorySearch" type="search" placeholder="Tìm theo tên, công suất, SKU..." aria-label="Tìm sản phẩm trong danh mục"></div>
  <p style="color:#64748b;margin-bottom:14px">${matched.length} sản phẩm</p><div id="categoryGrid" class="card-grid" data-card-grid="24" data-search="categorySearch">${matched.map(renderProductCard).join('')}</div><button class="load-more" data-load-more="categoryGrid" type="button">Xem thêm sản phẩm</button>
  ${category['Mô tả dài'] ? `<section class="intro-seo" style="margin-top:28px"><h2>Hướng dẫn chọn ${escapeHtml(category['Tên danh mục'])}</h2>${textToParagraphs(category['Mô tả dài'])}</section>` : ''}
</div>
${renderFooter(config)}
</body>
</html>`;

  return { html: html, url: url };
}

// Giữ hàm này để menu / trigger cũ gọi riêng lẻ (push 1 mình 1 danh mục) vẫn hoạt động y như trước.
function generateCategoryPage(category) {
  const config = getConfig();
  const result = generateCategoryPageHtml(category, config);
  const code = pushToGitHub(`danh-muc/${category['Slug']}/index.html`, result.html, 'Update category');
  if (code < 300) sendUrlToGoogleIndex(result.url);
}

function generateAllCategoryPages() { getCategories().forEach(cat => generateCategoryPage(cat)); }

// ---------------- Sản phẩm ----------------

// Tìm dòng sản phẩm kế tiếp cần viết (chưa Published, có ảnh, chưa lỗi quá MAX_FAILS lần).
// skipRows: các dòng đã thử trong lượt này (để không thử lại đúng dòng vừa lỗi). Trả về số dòng (1-based) hoặc 0.
function findNextPendingProductRow_(skipRows) {
  skipRows = skipRows || [];
  const sheet = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  if (!sheet || sheet.getLastRow() < 2) return 0;
  const data = sheet.getRange(1, 1, sheet.getLastRow(), sheet.getLastColumn()).getValues();
  const headers = data[0].map(h => String(h).trim());
  const find = name => headers.findIndex(h => h.toLowerCase() === name.toLowerCase());
  const statusIdx = find('Trạng thái'), skuIdx = find('SKU'), nameIdx = find('Tên sản phẩm');
  const imgIdx = find('Ảnh R2'), slugIdx = headers.indexOf('Slug');
  if (statusIdx === -1) return 0;
  const props = getProps().getProperties();
  for (let r = 1; r < data.length; r++) {
    if (skipRows.indexOf(r + 1) > -1) continue;
    const row = data[r];
    const sku = skuIdx > -1 ? String(row[skuIdx]).trim() : '';
    const name = nameIdx > -1 ? String(row[nameIdx]).trim() : '';
    if (!sku && !name) continue;                                   // hàng trống
    if (String(row[statusIdx]).trim() === 'Published') continue;   // đã xong
    if (imgIdx > -1 && !String(row[imgIdx]).trim()) continue;      // thiếu ảnh -> bỏ qua
    let slug = slugIdx > -1 ? String(row[slugIdx]).trim() : '';
    if (!slug) slug = createSlug(name || sku) || ('row' + (r + 1));
    if ((parseInt(props[failKey_('P', slug)] || '0', 10) || 0) >= MAX_FAILS) continue;   // đã lỗi đủ 3 lần -> bỏ qua
    return r + 1;
  }
  return 0;
}

// Viết tối đa `limit` sản phẩm THÀNH CÔNG trong lượt này (mặc định 1). Trả về số sản phẩm đã đăng thành công.
// - Thử tối đa 2 dòng khác nhau (dòng thứ 2 chỉ thử khi dòng đầu lỗi quá nhanh, còn dư thời gian).
// - 'defer' (hết key AI / hết quota urlfetch) -> dừng ngay, không đốt thêm lượt gọi.
function generateAllProducts(limit) {
  const max = limit || 1;
  let processed = 0, tries = 0;
  const tried = [];
  while (processed < max && tries < 2) {
    if (tries > 0 && isOutOfTime(90)) break;
    if (!canFetch_()) { Logger.log('⏹ Dừng viết sản phẩm: hết hạn mức urlfetch'); break; }
    const row = findNextPendingProductRow_(tried);
    if (!row) break;
    tried.push(row);
    tries++;
    let res = 'fail';
    try {
      res = generateOneProduct(row);
    } catch (e) {
      Logger.log('❌ Lỗi khi tạo sản phẩm ở dòng ' + row + ': ' + e);
    }
    if (res === 'ok') processed++;
    else if (res === 'defer') break;
  }
  return processed;
}

// Trả về: 'ok' | 'fail' (lỗi của dòng này, tính vào 3 lần) | 'defer' (lỗi hạ tầng: hết key/quota — không tính lần lỗi)
function generateOneProduct(rowIndex) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  if (!sheet) return 'defer';
  const headers = sheet.getRange(1, 1, 1, sheet.getLastColumn()).getValues()[0];
  const statusIdx = headers.findIndex(h => String(h).trim().toLowerCase() === 'trạng thái') + 1;
  const aiContentIdx = headers.findIndex(h => String(h).trim().toLowerCase() === 'nội dung ai') + 1;
  const slugIdx = headers.findIndex(h => String(h).trim() === 'Slug') + 1;
  const row = sheet.getRange(rowIndex, 1, 1, sheet.getLastColumn()).getValues()[0];
  const product = {};
  headers.forEach((h, i) => product[h] = row[i]);

  const stamp = function () { return Utilities.formatDate(new Date(), 'GMT+7', 'dd/MM HH:mm'); };
  const note = function (txt) { if (aiContentIdx) sheet.getRange(rowIndex, aiContentIdx).setValue(txt); };

  // Tự tạo Slug nếu cột Slug trống (ghi lại vào Sheet để các lần sau khớp)
  if (!product['Slug']) {
    const newSlug = createSlug(product['Tên sản phẩm'] || product['SKU'] || '');
    if (!newSlug) {
      const n0 = addFail_('P', 'row' + rowIndex);
      note('❌ Lỗi: Thiếu "Tên sản phẩm"/"SKU" nên không thể tự tạo Slug (lần ' + n0 + '/' + MAX_FAILS + ') - ' + stamp());
      return 'fail';
    }
    product['Slug'] = newSlug;
    if (slugIdx) sheet.getRange(rowIndex, slugIdx).setValue(newSlug);
  }
  const failId = product['Slug'];
  const fail = function (reason) {
    const n = addFail_('P', failId);
    note(n >= MAX_FAILS
      ? '❌ Bỏ qua sau ' + MAX_FAILS + ' lần lỗi (' + reason + ') - ' + stamp()
      : '⚠️ Tạm hoãn lần ' + n + '/' + MAX_FAILS + ': ' + reason + ' - ' + stamp());
    return 'fail';
  };

  const config = getConfig();
  const cats = getProductCategorySlugs(product).map(s => getCategoryBySlug(s)).filter(c => c);
  try {
    const prompt = buildProductPrompt(product, cats.map(c => c['Tên danh mục']));
    const raw = callGemini(prompt, 'PRODUCT');

    // Hết key AI / lỗi API: lỗi hạ tầng, KHÔNG tính vào 3 lần lỗi của dòng này
    if (raw.trim() === getFallbackJson().trim()) {
      note('⚠️ Tạm hoãn: Hết key AI / Lỗi API, chờ viết lại lượt sau - ' + stamp());
      return 'defer';
    }

    let seo;
    try { seo = parseAiJson(raw); }
    catch (parseErr) { return fail('Lỗi JSON ' + String(parseErr).substring(0, 70) + '; dài ' + raw.length + ' ký tự'); }

    seo = sanitizeSeoFields(seo, product['Tên sản phẩm']);
    seo.faq = normalizeFaqArray(seo.faq);
    const productImages = parseImageList_(product['Ảnh R2']);
    if (!seo.image_alts.length) seo.image_alts = productImages.map(function (_, i) { return buildProductAlt_(product, i); });
    const qualityErrors = validateProductSeo_(product, seo);
    const strictGate = String(config.Che_do_chat_luong || 'balanced').toLowerCase() === 'strict';
    if (qualityErrors.length) Logger.log('⚠️ Quality gate sản phẩm ' + product['Slug'] + ': ' + qualityErrors.join(' | '));
    if (strictGate && qualityErrors.length) {
      note('🛑 Chưa đăng (strict): ' + qualityErrors.join('; ') + ' - ' + stamp());
      return 'defer';
    }

    const introText = String(seo.intro || '');
    if (!introText || introText.length < 50 || introText.includes("Nội dung đang được cập nhật")) {
      return fail('Nội dung AI quá ngắn hoặc lỗi');
    }

    seo.intro = stripInternalLinks(seo.intro, config.Domain);
    seo.advantages = stripInternalLinks(seo.advantages, config.Domain);
    seo.applications = stripInternalLinks(seo.applications, config.Domain);

    const relatedProducts = getRelatedProducts(product, cats[0] ? cats[0]['Slug'] : null, 4);
    const html = renderProductHTML(product, seo, config, cats[0], relatedProducts);
    const code = pushToGitHub(`san-pham/${product['Slug']}/index.html`, html, 'Update product');

    if (code === 429) { note('⏸ Tạm dừng (hết hạn mức gọi mạng), chờ lượt sau - ' + stamp()); return 'defer'; }
    if (code < 300) {
      sheet.getRange(rowIndex, statusIdx).setValue('Published');
      note('✅ Đã viết AI - ' + stamp());
      clearFail_('P', failId);
      markCoreDirty_();
      sendUrlToGoogleIndex(`https://${config['Domain']}/san-pham/${product['Slug']}/`);
      return 'ok';
    }
    return fail('Lỗi đẩy GitHub HTTP ' + code);
  } catch (e) {
    if (isUrlfetchQuotaError_(e)) { markUrlfetchDead_(); note('⏸ Hết hạn mức urlfetch trong ngày, chờ lượt sau - ' + stamp()); return 'defer'; }
    return fail('Lỗi ngoại lệ: ' + String(e).substring(0, 100));
  }
}

function renderProductHTML(product, seo, config, primaryCat, relatedProducts) {
  const template = HtmlService.createTemplateFromFile('template-product');
  template.product = product; template.seo = seo; template.config = config;
  template.headAssets = renderHeadAssets(config); template.headerHtml = renderHeader(config);
  template.footerHtml = renderFooter(config); template.primaryCategory = primaryCat;
  template.relatedProducts = relatedProducts || [];
  // Nhiều dòng Sheet chỉ ghi lại tên sản phẩm trong ô thông số. Dòng đó
  // không phải thông số, nên phải loại trước khi quyết định dùng bảng dự phòng.
  // Chỉ dùng dữ liệu đã có (SKU/công suất/danh mục/thương hiệu), không tự
  // thêm điện áp, chuẩn IP hay bảo hành khi Sheet chưa có.
  const normalizeSpec_ = function (s) {
    return String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  };
  const productNameNorm_ = normalizeSpec_(product['Tên sản phẩm']);
  const rawSpecLines_ = (product['Thông số kỹ thuật'] || '').split('\n')
    .map(s => s.trim()).filter(Boolean)
    .filter(s => normalizeSpec_(s) !== productNameNorm_);
  const hasSpecPair_ = rawSpecLines_.some(s => /[:：]\s*\S/.test(s));
  if (hasSpecPair_) {
    template.specLines = rawSpecLines_;
  } else {
    const powerFromName_ = String(product['Tên sản phẩm'] || '').match(/(\d+(?:[.,]\d+)?)\s*w\b/i);
    template.specLines = [
      product['SKU'] ? 'Mã sản phẩm: ' + product['SKU'] : '',
      product['power_w'] ? 'Công suất: ' + product['power_w'] + 'W'
        : (powerFromName_ ? 'Công suất: ' + powerFromName_[1].replace(',', '.') + 'W' : ''),
      (product['brand'] || config.Ten_thuong_hieu) ? 'Thương hiệu: ' + (product['brand'] || config.Ten_thuong_hieu) : '',
      (primaryCat && primaryCat['Tên danh mục']) ? 'Danh mục: ' + primaryCat['Tên danh mục']
        : (product['Danh mục'] ? 'Danh mục: ' + product['Danh mục'] : ''),
      'Thông số chi tiết: Liên hệ Thành Đạt LED để được tư vấn đúng phiên bản và báo giá sỉ'
    ].filter(Boolean).concat(rawSpecLines_);
  }
  template.imageList = parseImageList_(product['Ảnh R2']);
  template.imageAlts = (seo.image_alts && seo.image_alts.length) ? seo.image_alts : template.imageList.map(function (_, i) { return buildProductAlt_(product, i); });
  template.specChips = buildSpecChips_(product);
  template.cleanYouTubeId = extractYouTubeId(product['YouTube']);
  return template.evaluate().getContent();
}

function regenerateProductBySlug(slug) {
  const sheet = SpreadsheetApp.getActive().getSheetByName('PRODUCT');
  const data = sheet.getDataRange().getValues();
  const headers = data[0];
  const slugIdx = headers.indexOf('Slug');
  const ui = SpreadsheetApp.getUi();
  for (let i = 1; i < data.length; i++) {
    if (String(data[i][slugIdx]).trim() === slug) {
      generateOneProduct(i + 1);
      ui.alert('✅ Đã tạo lại trang cho: ' + slug + '\nĐã gửi lại yêu cầu index cho URL mới.');
      return;
    }
  }
  ui.alert('❌ Không tìm thấy sản phẩm với Slug: ' + slug);
}

function regenerateOneProductPrompt() {
  const ui = SpreadsheetApp.getUi();
  const resp = ui.prompt('Tạo lại 1 trang sản phẩm', 'Nhập Slug sản phẩm cần tạo lại (ví dụ: den-pha-led-module-500w-khung-hop):', ui.ButtonSet.OK_CANCEL);
  if (resp.getSelectedButton() !== ui.Button.OK) return;
  const slug = resp.getResponseText().trim();
  if (!slug) return;
  regenerateProductBySlug(slug);
}


// ---------------- Trang Giới thiệu (About Us) — Đọc hoàn toàn động từ tab CONFIG ----------------

function generateAboutPageHtml(config) {
  config = config || getConfig();
  const brand = config.Ten_thuong_hieu || 'Thành Đạt LED';
  const tenCongTy = config.Ten_cong_ty || brand;
  const mst = config.Ma_so_thue || config.Ma_so_thuhe || '';
  const title = `Giới thiệu về ${brand} - Uy Tín, Chất Lượng Hàng Đầu`;
  const desc = config.Gioi_thieu_chi_tiet ? config.Gioi_thieu_chi_tiet.substring(0, 160) : `${brand} chuyên cung cấp thiết bị chiếu sáng LED chính hãng, giải pháp chiếu sáng công nghiệp và dân dụng uy tín hàng đầu.`;
  const url = `https://${config.Domain}/gioi-thieu/`;
  const ogImage = config.Logo || '';
  
  const diaChiCongTy = config.Dia_chi || '';
  const namThanhLap = config.Nam_thanh_lap || '2018';
  
  const sameAsList = [];
  if (config.Facebook_Url) sameAsList.push(config.Facebook_Url);
  if (config.Youtube_Url) sameAsList.push(config.Youtube_Url);
  if (config.Zalo) sameAsList.push(`https://zalo.me/${config.Zalo}`);

  const localBusinessSchema = `
<script type="application/ld+json">
{
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": ${JSON.stringify(tenCongTy)},
  ${mst ? `"taxID": ${JSON.stringify(mst)},` : ''}
  "url": ${JSON.stringify(url)},
  "logo": ${JSON.stringify(ogImage)},
  "image": ${JSON.stringify(ogImage)},
  "telephone": ${JSON.stringify(config.Hotline || '')},
  "address": {
    "@type": "PostalAddress",
    "streetAddress": ${JSON.stringify(diaChiCongTy)}
  },
  "foundingDate": ${JSON.stringify(namThanhLap)},
  "sameAs": ${JSON.stringify(sameAsList)},
  "priceRange": "$$"
}
</script>`;

  const introContent = config.Gioi_thieu_chi_tiet ? config.Gioi_thieu_chi_tiet.replace(/\n/g, '<br>') : '';
  const tamNhinContent = config.Tam_nhin ? config.Tam_nhin.replace(/\n/g, '<br>') : '';
  const suMenhContent = config.Su_menh ? config.Su_menh.replace(/\n/g, '<br>') : '';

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
<meta property="og:image" content="${escapeHtml(ogImage)}">
<meta property="og:url" content="${url}">
${localBusinessSchema}
<style>
</style>
${renderHeadAssets(config)}
<style>
.about-container { background:#fff; border-radius:14px; padding:40px; border:1px solid #e2e8f0; line-height:1.8; color:#333; font-size:15.5px; margin-top:20px; }
.about-container h1 { font-size:26px; color:#111; margin-bottom:20px; border-left:5px solid var(--brand-red); padding-left:14px; }
.about-container h2 { font-size:20px; color:#111; margin-top:24px; margin-bottom:12px; }
.info-box { background:#f8fafc; border:1px solid #e2e8f0; border-radius:10px; padding:20px; margin-top:24px; }
@media (max-width:768px) {
  .about-container { padding:20px; }
}
</style>
</head>
<body>
${renderHeader(config)}

<div class="breadcrumb">
  <a href="https://${config.Domain}/">Trang chủ</a> &raquo; Giới thiệu
</div>

<div class="container">
  <div class="about-container">
    <h1>Về Chúng Tôi - ${escapeHtml(brand)}</h1>
    <div>${introContent}</div>

    ${tamNhinContent ? `<h2>Tầm Nhìn Của ${escapeHtml(brand)}</h2><div>${tamNhinContent}</div>` : ''}

    ${suMenhContent ? `<h2>Sứ Mệnh Của ${escapeHtml(brand)}</h2><div>${suMenhContent}</div>` : ''}

    <div class="info-box">
      <h3 style="margin-bottom:10px; color:#111;">Thông Tin Đơn Vị & Hợp Tác:</h3>
      <p>🏢 <strong>Đơn vị:</strong> ${escapeHtml(tenCongTy)}</p>
      ${mst ? `<p>📄 <strong>Mã số thuế:</strong> ${escapeHtml(mst)}</p>` : ''}
      <p>📍 <strong>Địa chỉ:</strong> ${escapeHtml(diaChiCongTy)}</p>
      <p>📞 <strong>Hotline/Zalo:</strong> ${escapeHtml(config.Hotline || '')} - ${escapeHtml(config.Zalo || '')}</p>
      <p>🌐 <strong>Website chính thức:</strong> https://${escapeHtml(config.Domain)}</p>
    </div>
  </div>
</div>

${renderFooter(config)}
</body>
</html>`;

  return { html: html, url: url };
}

function generateAboutPage() {
  const config = getConfig();
  const result = generateAboutPageHtml(config);
  const code = pushToGitHub('gioi-thieu/index.html', result.html, 'Update about page');
  if (code < 300) sendUrlToGoogleIndex(result.url);
}

function buildSpecChips_(product) {
  const chips = [];
  const add = function (label, value) { if (value) chips.push(label + ': ' + value); };
  add('SKU', product['SKU']);
  add('Công suất', product['power_w'] ? product['power_w'] + 'W' : '');
  add('Điện áp', product['voltage']);
  add('Chuẩn IP', product['ip_rating']);
  add('Chip', product['chip_led']);
  add('Nguồn', product['driver']);
  add('Bảo hành', product['warranty_months'] ? product['warranty_months'] + ' tháng' : '');
  return chips.slice(0, 6);
}
