// ================================================================
// 14_Image_SEO_UI_Patch.gs — Thành Đạt LED
// Thêm file này vào Apps Script. Chưa tự thay đổi trang đang chạy:
// gọi các hàm dưới đây tại điểm render ảnh / kiểm tra chất lượng.
// ================================================================

/**
 * Tách danh sách ảnh an toàn hơn split(','):
 * chấp nhận xuống dòng, dấu phẩy, dấu | hoặc khoảng trắng giữa các URL.
 * Loại URL trùng, giữ nguyên thứ tự.
 */
function parseImageList_(raw) {
  const urls = String(raw || '').match(/https?:\/\/[^\s,|]+/g) || [];
  const seen = {};
  return urls.filter(function (url) {
    const clean = url.trim().replace(/[)"']+$/, '');
    if (!clean || seen[clean]) return false;
    seen[clean] = true;
    return true;
  });
}

function cleanAltText_(text, maxLen) {
  let s = String(text || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/\s+/g, ' ')
    .replace(/^(ảnh|hình ảnh|image of|picture of)\s+/i, '')
    .trim();
  const limit = maxLen || 125;
  if (s.length > limit) {
    s = s.slice(0, limit + 1);
    const cut = s.lastIndexOf(' ');
    s = (cut > 60 ? s.slice(0, cut) : s.slice(0, limit)).trim();
  }
  return s;
}

/**
 * Alt sản phẩm: mô tả đúng ảnh, không nhồi từ khóa, không dùng "ảnh 1/2/3".
 * viewLabel nên lấy từ dữ liệu thật: "góc nghiêng", "mặt sau và đầu nối",
 * "lắp thực tế tại sân vườn", "kích thước trên bản vẽ"...
 */
function buildProductAlt_(product, index, viewLabel) {
  const name = product['Tên sản phẩm'] || product['SKU'] || 'Đèn LED Thành Đạt';
  const views = [
    'góc nhìn tổng thể',
    'góc nghiêng thân đèn',
    'chi tiết đầu đèn và khớp nối',
    'mặt sau và vị trí đấu nối',
    'hình ảnh lắp đặt thực tế',
    'chi tiết hoàn thiện bề mặt'
  ];
  const view = viewLabel || views[index] || ('góc nhìn bổ sung ' + (index + 1));
  return cleanAltText_(name + ' - ' + view);
}

function buildArticleAlt_(articleTitle, heading, index) {
  const base = heading
    ? articleTitle + ' - ' + heading
    : articleTitle;
  return cleanAltText_(base, 125);
}

/**
 * Render ảnh chuẩn SEO + Core Web Vitals.
 * Ảnh hero/main: priority=true (không lazy, fetchpriority=high).
 * Ảnh còn lại: lazy + decoding async.
 * Nếu R2/Cloudflare có biến thể resize, truyền srcset/sizes qua opts.
 */
function renderSeoFigure_(src, alt, caption, opts) {
  opts = opts || {};
  const width = opts.width || 1200;
  const height = opts.height || 900;
  const loading = opts.priority ? 'eager' : 'lazy';
  const priority = opts.priority ? ' fetchpriority="high"' : '';
  const srcset = opts.srcset ? ' srcset="' + escapeHtml(opts.srcset) + '"' : '';
  const sizes = opts.sizes ? ' sizes="' + escapeHtml(opts.sizes) + '"' : '';
  const cap = caption
    ? '<figcaption>' + escapeHtml(caption) + '</figcaption>'
    : '';
  return '<figure class="seo-figure">' +
    '<img src="' + escapeHtml(src) + '"' + srcset + sizes +
    ' alt="' + escapeHtml(cleanAltText_(alt)) + '"' +
    ' width="' + width + '" height="' + height + '"' +
    ' loading="' + loading + '" decoding="async"' + priority + '>' +
    cap + '</figure>';
}

/**
 * Giá hiển thị: tránh hộp giá chỉ còn chữ "đ" khi chưa có giá.
 */
function renderPriceText_(product) {
  const raw = product['Giá bán'] || product['Giá ban'] || '';
  const num = parseInt(String(raw).replace(/[^0-9]/g, ''), 10);
  if (!num) return 'Liên hệ báo giá sỉ';
  return num.toLocaleString('vi-VN') + ' đ';
}

/**
 * Schema Offer chỉ thêm khi có giá thật > 0.
 * Dùng: productSchema.offers = buildOfferSchema_(product, productUrl);
 * Nếu hàm trả null thì xóa offers khỏi schema thay vì để price:"".
 */
function buildOfferSchema_(product, productUrl) {
  const num = parseInt(String(product['Giá bán'] || '').replace(/[^0-9]/g, ''), 10);
  if (!num) return null;
  return {
    '@type': 'Offer',
    url: productUrl,
    priceCurrency: 'VND',
    price: String(num),
    availability: 'https://schema.org/InStock'
  };
}

/**
 * Cổng chất lượng trước khi publish. Trả về mảng lỗi; rỗng = đạt.
 * Mục tiêu: AI viết nhanh nhưng không đăng bài mỏng/bịa thông số.
 */
function validateProductSeo_(product, seo) {
  const errors = [];
  const specs = String(product['Thông số kỹ thuật'] || '');
  const images = parseImageList_(product['Ảnh R2']);
  const introText = String(seo.intro || '').replace(/<[^>]*>/g, ' ');
  const wordCount = introText.trim().split(/\s+/).filter(Boolean).length;

  if (!product['SKU']) errors.push('Thiếu SKU');
  if (!product['Tên sản phẩm']) errors.push('Thiếu tên sản phẩm');
  if (images.length < 2) errors.push('Cần tối thiểu 2 ảnh sản phẩm');
  if (specs.length < 80) errors.push('Thông số quá ngắn (<80 ký tự), bổ sung dữ liệu thật trước khi viết');
  if (!seo.seo_title || seo.seo_title.length < 25 || seo.seo_title.length > 65) {
    errors.push('SEO title nên dài 25-65 ký tự');
  }
  if (!seo.meta_description || seo.meta_description.length < 110 || seo.meta_description.length > 160) {
    errors.push('Meta description nên dài 110-160 ký tự');
  }
  if (wordCount < 180) errors.push('Intro sản phẩm quá mỏng (<180 từ)');
  if (!Array.isArray(seo.faq) || seo.faq.length < 3) errors.push('Cần tối thiểu 3 FAQ');
  if (!Array.isArray(seo.image_alts) || seo.image_alts.length < Math.min(images.length, 4)) {
    errors.push('Thiếu image_alts cho ảnh sản phẩm');
  } else {
    const alts = seo.image_alts.map(function (a) { return cleanAltText_(a).toLowerCase(); });
    if (new Set(alts).size !== alts.length) errors.push('Alt ảnh đang trùng nhau');
    if (alts.some(function (a) { return a.length < 25 || a.length > 125; })) {
      errors.push('Mỗi alt nên dài 25-125 ký tự');
    }
  }
  return errors;
}

function validateArticleSeo_(article, seo, imageList) {
  const errors = [];
  const content = String(seo.content || '');
  const words = content.replace(/[#>*\-]/g, ' ').trim().split(/\s+/).filter(Boolean).length;
  const h2Count = (content.match(/^##\s+/gm) || []).length;

  if (!article['Title']) errors.push('Thiếu Title');
  if (!article['Keyword']) errors.push('Thiếu cột Keyword riêng (không dùng nguyên Title làm từ khóa)');
  if (!article['Sản phẩm liên quan']) errors.push('Thiếu SKU sản phẩm liên quan');
  if (!imageList || imageList.length < 3) errors.push('Bài viết cần tối thiểu 3 ảnh');
  if (words < 900) errors.push('Bài viết dưới 900 từ');
  if (h2Count < 4) errors.push('Bài viết cần tối thiểu 4 H2');
  if (!seo.seo_title || seo.seo_title.length > 65) errors.push('SEO title quá dài hoặc trống');
  if (!seo.meta_description || seo.meta_description.length < 110 || seo.meta_description.length > 160) {
    errors.push('Meta description nên dài 110-160 ký tự');
  }
  if (!Array.isArray(seo.image_alts) || seo.image_alts.length < Math.min((imageList || []).length, 5)) {
    errors.push('Thiếu image_alts theo từng ảnh trong bài');
  }
  return errors;
}

/**
 * CSS bổ sung: gọi sau SHARED_CSS() trong <style>.
 * Không đổi cấu trúc HTML hiện tại, chỉ nâng cấp card/ảnh/bài viết.
 */
function SHARED_CSS_V2_PATCH() {
  return `
  :root{
    --navy:#0b1f3a; --navy-2:#123a6b; --amber:#ffb800;
    --ink:#172033; --muted:#64748b; --line:#e2e8f0;
    --surface:#ffffff; --surface-2:#f8fafc;
    --radius-lg:16px; --shadow:0 10px 30px rgba(15,23,42,.08);
  }
  body{font-family:"Be Vietnam Pro","Segoe UI",Arial,sans-serif;color:var(--ink);background:#f3f6fa}
  h1,h2,h3{letter-spacing:-.02em}
  .container{max-width:1200px}
  .product-card,.article-card{
    border-radius:var(--radius-lg)!important;overflow:hidden;
    transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease;
  }
  .product-card:hover,.article-card:hover{
    transform:translateY(-3px);box-shadow:var(--shadow);border-color:#cbd5e1!important;
  }
  .product-card img,.article-card img{
    aspect-ratio:4/3;height:auto!important;background:linear-gradient(180deg,#fff,var(--surface-2));
  }
  .product-card h3,.article-card h3{
    display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;
  }
  .seo-figure{margin:22px 0}
  .seo-figure img{
    width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;
    border-radius:14px;background:var(--surface-2);
  }
  .seo-figure figcaption{
    margin-top:8px;text-align:center;color:var(--muted);font-size:13.5px;line-height:1.55;
  }
  .article-body{font-size:17px;line-height:1.78}
  .article-body p{margin-bottom:16px}
  .article-body h2{margin-top:34px;padding-top:4px}
  .article-body table{display:block;overflow-x:auto;border-collapse:collapse}
  .spec-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}
  .spec-chips span{
    padding:6px 10px;border:1px solid var(--line);border-radius:999px;
    background:var(--surface-2);font-size:13px;font-weight:650;color:#334155;
  }
  @media(max-width:768px){
    .article-body{font-size:16px;line-height:1.72}
    .seo-figure{margin:18px 0}
  }
  @media(prefers-reduced-motion:reduce){
    .product-card,.article-card{transition:none}
    .product-card:hover,.article-card:hover{transform:none}
  }`;
}
