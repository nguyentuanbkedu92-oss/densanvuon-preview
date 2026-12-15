// ================================================================
// 3_Layout_CSS.gs — CSS, HEADER, FOOTER
// (Gồm: CSS, Header, Footer)
// ================================================================

function SHARED_CSS() {
  return `
  :root { --brand-red:#d32f2f; --brand-blue:#0068ff; --text-dark:#222; --border:#e2e8f0; --radius:12px; }
  * { margin:0; padding:0; box-sizing:border-box; }
  html, body { overflow-x:hidden; max-width:100%; }
  img { max-width:100%; }
  body { font-family:'Be Vietnam Pro','Segoe UI',Arial,sans-serif; color:var(--text-dark); background:#f4f6f9; line-height:1.6; padding-bottom:70px; }
  a { text-decoration:none; color:var(--brand-blue); }
  h1,h2,h3 { line-height:1.35; }

  .site-header { position:sticky; top:0; z-index:1000; background:#fff; border-bottom:1px solid var(--border); padding:12px 24px; display:flex; align-items:center; justify-content:space-between; gap:16px; }
  .site-header .logo { display:flex; align-items:center; gap:10px; flex-shrink:1; min-width:0; overflow:hidden; }
  .site-header .logo img { height:44px; width:auto; object-fit:contain; flex-shrink:0; }
  .site-header .logo .brand-name { font-size:18px; font-weight:800; color:#0f172a; letter-spacing:-0.3px; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .site-header nav.desktop-nav { display:flex; gap:6px; font-weight:600; font-size:14.5px; align-items:center; flex-wrap:nowrap; white-space:nowrap; }
  .site-header nav a { padding:8px 12px; border-radius:6px; color:#222; }
  .site-header nav a:hover { background:#f4f6f9; }
  .site-header .contact { display:flex; gap:12px; align-items:center; flex-shrink:0; }
  .site-header .contact a { padding:8px 16px; border-radius:8px; font-weight:700; font-size:14px; display:flex; align-items:center; gap:6px; color:#fff; white-space:nowrap; }
  .site-header .contact .hotline { background:var(--brand-red); }
  .site-header .contact .zalo { background:var(--brand-blue); }

  /* DROPDOWN "DANH MỤC SẢN PHẨM" TRÊN DESKTOP */
  .nav-dropdown { position:relative; }
  .nav-dropdown-trigger { cursor:pointer; padding:8px 12px; border-radius:6px; color:#222; font-weight:600; font-size:14.5px; display:inline-flex; align-items:center; gap:4px; }
  .nav-dropdown-trigger:hover { background:#f4f6f9; }
  .nav-dropdown-panel { display:none; flex-direction:column; position:absolute; top:100%; left:0; background:#fff; border:1px solid var(--border); border-radius:10px; box-shadow:0 10px 28px rgba(0,0,0,0.14); padding:8px; min-width:230px; max-height:70vh; overflow-y:auto; z-index:1001; }
  .nav-dropdown-panel a { padding:9px 12px; border-radius:6px; font-size:14px; font-weight:600; color:#222; white-space:normal; }
  .nav-dropdown-panel a:hover { background:#f4f6f9; }
  .nav-dropdown:hover .nav-dropdown-panel,
  .nav-dropdown:focus-within .nav-dropdown-panel { display:flex; }

  /* CHATBOT NỔI GÓC PHẢI */
  .floating-chatbot-btn { position:fixed; bottom:24px; right:24px; z-index:9998; background:linear-gradient(135deg,#0b1f3a,#1a5fa8); color:#fff; display:flex; align-items:center; gap:10px; padding:10px 18px 10px 10px; border-radius:50px; box-shadow:0 4px 20px rgba(0,0,0,0.25); text-decoration:none; font-weight:600; font-size:14px; border:1px solid rgba(255,204,0,0.4); }
  .floating-chatbot-icon { width:36px; height:36px; background:#ffcc00; border-radius:50%; display:flex; align-items:center; justify-content:center; font-size:18px; color:#0b1f3a; }

  /* THANH DI ĐỘNG DƯỚI CÙNG */
  .mobile-cta-bar { display:none; position:fixed; bottom:0; left:0; right:0; background:#fff; border-top:1px solid var(--border); z-index:9999; padding:8px 10px; justify-content:space-around; align-items:center; box-shadow:0 -4px 12px rgba(0,0,0,0.1); }
  .mobile-cta-bar a { flex:1; min-width:0; text-align:center; padding:10px 4px; border-radius:8px; font-weight:700; font-size:13.5px; color:#fff; margin:0 3px; display:flex; align-items:center; justify-content:center; gap:5px; text-decoration:none; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .mobile-cta-bar .m-zalo { background:#0068ff; }
  .mobile-cta-bar .m-call { background:#d32f2f; }
  .mobile-cta-bar .m-chat { background:#0b1f3a; color:#ffcc00; border:1px solid rgba(255,204,0,0.4); }

  .menu-toggle { display:none; background:none; border:none; font-size:24px; line-height:1; cursor:pointer; color:#222; padding:4px 8px; }
  .mobile-nav { display:none; flex-direction:column; background:#fff; border-bottom:1px solid var(--border); position:sticky; top:70px; z-index:999; }
  .mobile-nav.open { display:flex; }
  .mobile-nav a { padding:14px 20px; border-bottom:1px solid #f0f0f0; color:#222; font-weight:600; font-size:15px; }

  @media (max-width:768px) {
    .site-header nav.desktop-nav { display:none; }
    .site-header .contact { display:none !important; }
    .floating-chatbot-btn { display:none !important; }
    .mobile-cta-bar { display:flex !important; }
    .menu-toggle { display:block; }
    .container { padding:16px 14px !important; }

    /* FIX: footer không ép cột tối thiểu 250px làm tràn ngang trên điện thoại nhỏ */
    .site-footer > div { grid-template-columns: 1fr !important; }
  }
  @media (min-width:769px) {
    .mobile-nav { display:none !important; }
  }
  @media (min-width:769px) {
    .mobile-cta-bar { display:none !important; }
    .floating-chatbot-btn { display:flex !important; }
  }

  .breadcrumb { max-width:1200px; margin:16px auto 0; padding:0 20px; font-size:13.5px; color:#666; }
  .breadcrumb a { color:#666; }
  .container { max-width:1200px; margin:0 auto; padding:24px 20px; }

  /* ICON MẠNG XÃ HỘI Ở FOOTER */
  .footer-social { display:flex; gap:10px; margin-top:14px; }
  .footer-social a { width:36px; height:36px; border-radius:50%; background:rgba(255,255,255,0.08); display:flex; align-items:center; justify-content:center; font-size:16px; color:#fff; }
  .footer-social a:hover { background:rgba(255,255,255,0.18); }
  :root{--navy:#0b1f3a;--amber:#ffb800;--ink:#172033;--muted:#64748b;--surface-2:#f8fafc;--radius-lg:16px;--shadow:0 10px 30px rgba(15,23,42,.08)}
  body{color:var(--ink);background:#f3f6fa}
  h1,h2,h3{letter-spacing:-.02em}
  .product-card,.article-card{border-radius:var(--radius-lg)!important;overflow:hidden;transition:transform .18s ease,box-shadow .18s ease,border-color .18s ease}
  .product-card:hover,.article-card:hover{transform:translateY(-3px);box-shadow:var(--shadow);border-color:#cbd5e1!important}
  .product-card img,.article-card img{aspect-ratio:4/3;height:auto!important;background:linear-gradient(180deg,#fff,var(--surface-2))}
  .product-card h3,.article-card h3{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}
  .seo-figure{margin:22px 0}.seo-figure img{width:100%;height:auto;aspect-ratio:4/3;object-fit:cover;border-radius:14px;background:var(--surface-2)}
  .seo-figure figcaption{margin-top:8px;text-align:center;color:var(--muted);font-size:13.5px;line-height:1.55}
  .article-body{font-size:17px;line-height:1.78}.article-body p{margin-bottom:16px}.article-body h2{margin-top:34px}
  .spec-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0}.spec-chips span{padding:6px 10px;border:1px solid var(--border);border-radius:999px;background:var(--surface-2);font-size:13px;font-weight:650;color:#334155}
  .category-tools{display:flex;gap:10px;flex-wrap:wrap;margin:18px 0}.category-tools input{flex:1;min-width:220px;padding:12px 14px;border:1px solid var(--border);border-radius:10px;font:inherit}
  @media(max-width:768px){.article-body{font-size:16px;line-height:1.72}}
  .card-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:20px}.load-more{display:block;margin:28px auto 0;padding:13px 28px;border:0;border-radius:999px;background:var(--navy);color:#fff;font:inherit;font-weight:750;cursor:pointer}.load-more:hover{background:#123a6b}.card-badges{display:flex;gap:6px;flex-wrap:wrap;margin:0 0 10px}.card-badges span{padding:4px 8px;border-radius:999px;background:#fff7d6;color:#7a5200;font-size:11.5px;font-weight:750}.category-card{background:#fff;border:1px solid var(--border);border-radius:18px;overflow:hidden;display:block;transition:.18s}.category-card:hover{transform:translateY(-3px);box-shadow:var(--shadow)}.category-icon{width:64px;height:64px;margin:22px auto 4px;border-radius:18px;background:linear-gradient(135deg,#fff7d6,#eaf2ff);display:flex;align-items:center;justify-content:center;font-size:32px}.category-card{text-align:center}.category-card div{padding:16px}.category-card strong{display:block;color:var(--ink);font-size:16px}.category-card span{color:var(--muted);font-size:13px}.trust-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:14px}.trust-item{background:#fff;border:1px solid var(--border);border-radius:16px;padding:18px;text-align:center}.trust-item strong{display:block;color:var(--navy);font-size:15px}.trust-item span{color:var(--muted);font-size:13px}@media(max-width:768px){.trust-grid{grid-template-columns:repeat(2,1fr)}.card-grid{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}}
  @media(prefers-reduced-motion:reduce){.product-card,.article-card{transition:none}.product-card:hover,.article-card:hover{transform:none}}
  `;
}

function assetVersion_(config) { var v=String((config && config.Asset_Version) || 'v3-2026-12-15'); if(v.indexOf('v3')<0)v+='-v3'; return encodeURIComponent(v); }
function renderHeadAssets(config) {
  const v = assetVersion_(config);
  return '<link rel="preconnect" href="https://fonts.googleapis.com">' +
    '<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>' +
    '<link rel="preconnect" href="https://img.thanhdatshop.com">' +
    '<link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700;800&display=swap" rel="stylesheet">' +
    '<link rel="stylesheet" href="/assets/site.css?v=' + v + '">';
}
function SITE_JS() {
  return `(function(){
    document.querySelectorAll('.gallery-thumbs img').forEach(function(thumb){
      thumb.addEventListener('click',function(){
        var main=document.getElementById('mainImage'); if(!main) return;
        main.src=thumb.src; if(thumb.alt) main.alt=thumb.alt;
        document.querySelectorAll('.gallery-thumbs img').forEach(function(x){x.classList.remove('active')});
        thumb.classList.add('active');
      });
    });
    document.querySelectorAll('[data-card-grid]').forEach(function(grid){
      var cards=[].slice.call(grid.children), limit=parseInt(grid.getAttribute('data-card-grid')||'24',10), shown=limit;
      var button=document.querySelector('[data-load-more="'+grid.id+'"]');
      function render(){cards.forEach(function(card,i){card.style.display=i<shown?'':'none'}); if(button)button.style.display=shown<cards.length?'block':'none';}
      if(button)button.addEventListener('click',function(){shown+=limit;render();});
      render();
      var searchId=grid.getAttribute('data-search'); var search=searchId&&document.getElementById(searchId);
      if(search)search.addEventListener('input',function(){var q=search.value.toLowerCase().trim(); if(!q){render();return;} cards.forEach(function(card){card.style.display=card.textContent.toLowerCase().includes(q)?'':'none'}); if(button)button.style.display='none';});
    });
  })();`;
}

function renderHeader(config) {
  const published = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published');
  const categories = getCategories().filter(c => published.some(p => getProductCategorySlugs(p).includes(c['Slug'])));
  const categoryLinks = categories.map(c => `<a href="/danh-muc/${escapeHtml(c['Slug'])}/" style="padding-left:24px; font-size:14px; background:#f8fafc; border-bottom:1px solid #f0f0f0;">- ${escapeHtml(c['Tên danh mục'])}</a>`).join('');
  const mobileNavLinks = `
    <a href="javascript:void(0)" onclick="const sub = document.getElementById('mobileCategorySub'); sub.style.display = sub.style.display === 'flex' ? 'none' : 'flex';" style="font-weight:700; display:flex; justify-content:space-between; align-items:center;">
      <span>Danh mục sản phẩm</span> <span>▾</span>
    </a>
    <div id="mobileCategorySub" style="display:none; flex-direction:column;">
      ${categoryLinks}
    </div>
    <a href="/gioi-thieu/">Giới thiệu</a>
    <a href="/bai-viet/">Bài viết</a>
  `;
  return `
  <header class="site-header">
    <a class="logo" href="https://${escapeHtml(config.Domain)}/">
      <img src="${escapeHtml(config.Logo)}" alt="${escapeHtml(config.Ten_thuong_hieu || 'Logo')}" width="44" height="44">
      <span class="brand-name">${escapeHtml(config.Ten_thuong_hieu || '')}</span>
    </a>
    <nav class="desktop-nav">
      <div class="nav-dropdown" tabindex="0">
        <span class="nav-dropdown-trigger">Danh mục sản phẩm ▾</span>
        <div class="nav-dropdown-panel">${categoryLinks}</div>
      </div>
      <a href="/gioi-thieu/">Giới thiệu</a>
      <a href="/bai-viet/">Bài viết</a>
    </nav>
    <button class="menu-toggle" aria-label="Mở menu" onclick="document.getElementById('mobileNav').classList.toggle('open')">☰</button>
    <div class="contact">
      <a class="hotline" href="tel:${escapeHtml(config.Hotline)}">📞 ${escapeHtml(config.Hotline)}</a>
      <a class="zalo" href="https://zalo.me/${escapeHtml(config.Zalo)}" target="_blank" rel="noopener">💬 Zalo</a>
    </div>
  </header>
  <nav id="mobileNav" class="mobile-nav">${mobileNavLinks}</nav>`;
}

function renderFooter(config) {
  const brand = escapeHtml(config.Ten_thuong_hieu || 'Thành Đạt LED');
  const tenCongTy = escapeHtml(config.Ten_cong_ty || config.Ten_thuong_hieu || 'Thành Đạt LED');
  const diaChi = escapeHtml(config.Dia_chi || 'Việt Nam');
  const hotline = escapeHtml(config.Hotline || '');
  const zalo = escapeHtml(config.Zalo || '');
  const domain = escapeHtml(config.Domain || '');
  const footerDesc = escapeHtml(config.Footer_mo_ta || 'Chuyên cung cấp nguồn LED driver Philips Xitanium chính hãng cho đèn pha, đèn đường và chiếu sáng công nghiệp. Giá sỉ, bảo hành rõ ràng, giao hàng toàn quốc.');

  // Icon Facebook/Youtube — SVG logo chuẩn, tự chứa trong code (không tải ngoài), chỉ hiện khi CONFIG có điền link
  const facebookSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5 3.66 9.15 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.5 1.49-3.89 3.77-3.89 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.77-1.63 1.56v1.88h2.78l-.44 2.91h-2.34V22c4.78-.79 8.44-4.94 8.44-9.94z"/></svg>`;
  const youtubeSvg = `<svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor"><path d="M23.5 6.2a3.02 3.02 0 0 0-2.12-2.14C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.38.56A3.02 3.02 0 0 0 .5 6.2 31.6 31.6 0 0 0 0 12a31.6 31.6 0 0 0 .5 5.8 3.02 3.02 0 0 0 2.12 2.14C4.5 20.5 12 20.5 12 20.5s7.5 0 9.38-.56a3.02 3.02 0 0 0 2.12-2.14A31.6 31.6 0 0 0 24 12a31.6 31.6 0 0 0-.5-5.8zM9.6 15.5v-7l6.3 3.5-6.3 3.5z"/></svg>`;

  const socialIcons = [];
  if (config.Facebook_Url) {
    socialIcons.push(`<a href="${escapeHtml(config.Facebook_Url)}" target="_blank" rel="noopener" aria-label="Facebook">${facebookSvg}</a>`);
  }
  if (config.Youtube_Url) {
    socialIcons.push(`<a href="${escapeHtml(config.Youtube_Url)}" target="_blank" rel="noopener" aria-label="Youtube">${youtubeSvg}</a>`);
  }
  const socialIconsHtml = socialIcons.length > 0 ? `<div class="footer-social">${socialIcons.join('')}</div>` : '';

  return `
  <footer class="site-footer" style="background:#0f172a; color:#cbd5e1; padding:40px 20px 30px; font-size:14px; margin-top:40px;">
    <div style="max-width:1200px; margin:0 auto; display:grid; grid-template-columns:repeat(auto-fit,minmax(250px,1fr)); gap:30px; margin-bottom:30px; text-align:left;">
      <div>
        <h3 style="color:#fff; font-size:16px; margin-bottom:12px;">${tenCongTy}</h3>
        <p style="margin-bottom:8px;">${footerDesc}</p>
        <p>📍 ${diaChi}</p>
        ${socialIconsHtml}
      </div>
      <div>
        <h3 style="color:#fff; font-size:16px; margin-bottom:12px;">Liên kết nhanh</h3>
        <p style="margin-bottom:6px;"><a href="https://${domain}/" style="color:#cbd5e1;">Trang chủ</a></p>
        <p style="margin-bottom:6px;"><a href="https://${domain}/gioi-thieu/" style="color:#cbd5e1;">Giới thiệu công ty</a></p>
        <p style="margin-bottom:6px;"><a href="https://${domain}/bai-viet/" style="color:#cbd5e1;">Tin tức & Bài viết</a></p>
      </div>
      <div>
        <h3 style="color:#fff; font-size:16px; margin-bottom:12px;">Hỗ trợ khách hàng</h3>
        <p style="margin-bottom:6px;">Hotline/Zalo: <strong style="color:#ffcc00;">${hotline}</strong></p>
        <p style="margin-bottom:6px;">Tư vấn kỹ thuật 24/7</p>
      </div>
    </div>
    <script src="/assets/site.js?v=${assetVersion_(config)}" defer></script>
    <div style="border-top:1px solid rgba(255,255,255,0.1); padding-top:20px; text-align:center;">
      <p>${escapeHtml(config.Footer || '© 2026 Thành Đạt LED. All rights reserved.')}</p>
    </div>
  </footer>
  <a href="https://khuyenmai.thanhdatled.com/tdl-chatbot/" target="_blank" rel="noopener" class="floating-chatbot-btn">
    <div class="floating-chatbot-icon">🤖</div>
    <div>
      <div style="font-size:11px; color:#ffcc00; font-weight:700;">TƯ VẤN 24/7</div>
      <div>Chat AI Báo Giá Sỉ</div>
    </div>
  </a>
  <div class="mobile-cta-bar">
    <a class="m-zalo" href="https://zalo.me/${zalo}" target="_blank" rel="noopener">💬 Zalo</a>
    <a class="m-call" href="tel:${hotline}">📞 Gọi ngay</a>
    <a class="m-chat" href="https://khuyenmai.thanhdatled.com/tdl-chatbot/" target="_blank" rel="noopener">💬 Chat AI</a>
  </div>`;
}

function renderProductCard(p) {
  const firstImg = parseImageList_(p['Ảnh R2'])[0] || '';
  const cardAlt = String(p['image_main_alt'] || '').trim() || buildProductAlt_(p, 0);
  const power = p['power_w'] || (String(p['Tên sản phẩm']||'').match(/(\d+(?:[.,]\d+)?)\s*w\b/i)||[])[1];
  const badges = [power ? power+'W' : '', p['ip_rating'] || '', p['SKU'] || ''].filter(Boolean).map(x=>'<span>'+escapeHtml(x)+'</span>').join('');
  return `
  <a class="product-card" href="/san-pham/${escapeHtml(p['Slug'])}/" style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:14px; display:flex; flex-direction:column;">
    <img src="${escapeHtml(firstImg)}" alt="${escapeHtml(cardAlt)}" width="600" height="450" loading="lazy" decoding="async" style="width:100%; object-fit:contain; margin-bottom:12px;">
    <div class="card-badges">${badges}</div><h3 style="font-size:15px; color:#222; margin-bottom:10px; min-height:40px;">${escapeHtml(p['Tên sản phẩm'])}</h3>
    <div style="margin-top:auto; display:flex; justify-content:space-between; align-items:center;">
      <span style="color:#d32f2f; font-weight:800; font-size:16px;">${escapeHtml(renderPriceText_(p))}</span>
      <span style="color:#0068ff; font-weight:700; font-size:13px;">Chi tiết &rarr;</span>
    </div>
  </a>`;
}