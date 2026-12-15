// ================================================================
// 5_Publish_GitHub.gs — ĐẨY GITHUB, SITEMAP, MENU CHUỘT PHẢI
// (Gồm: đẩy GitHub (đơn lẻ + gộp commit), Sitemap, Menu chuột phải)
// ================================================================

// ---------------- Đẩy 1 file (giữ nguyên — dùng cho sản phẩm/bài viết) ----------------

function pushToGitHub(path, content, message) {
  if (!canFetch_()) return 429;                       // hết quota/giới hạn urlfetch -> không gọi nữa
  const config = getConfig();
  const token = getManagedSecret_('GITHUB_TOKEN');
  const branch = config['GitHub_Branch'] || 'main';
  const apiUrl = `https://api.github.com/repos/${config['GitHub_Repo']}/contents/${path}`;
  const headers = { Authorization: `token ${token}` };
  let code = 0;
  try {
    // Thử tối đa 3 lần khi bị xung đột 409/422 (2 lần đẩy chạm repo cùng lúc); mỗi lần lấy lại sha mới
    for (let t = 0; t < 3; t++) {
      let sha = null;
      const getResp = fetchCounted_(apiUrl + `?ref=${branch}`, { headers: headers, muteHttpExceptions: true });
      if (getResp.getResponseCode() === 200) sha = JSON.parse(getResp.getContentText()).sha;
      const payload = { message: message, content: Utilities.base64Encode(content, Utilities.Charset.UTF_8), branch: branch };
      if (sha) payload.sha = sha;
      code = fetchCounted_(apiUrl, { method: 'put', contentType: 'application/json', headers: headers, payload: JSON.stringify(payload), muteHttpExceptions: true }).getResponseCode();
      if (code !== 409 && code !== 422) break;
      Utilities.sleep(2000 * (t + 1));
    }
  } catch (e) {
    Logger.log('❌ pushToGitHub lỗi: ' + e);
    return URLFETCH_DEAD ? 429 : 500;
  }
  return code;
}

// ---------------- Đẩy NHIỀU file cùng lúc trong 1 commit duy nhất (Git Trees API) ----------------

function pushMultipleFilesToGitHub(files, commitMessage) {
  if (!files || files.length === 0) return 200;
  if (!canFetch_()) return 429;
  const config = getConfig();
  const token = getManagedSecret_('GITHUB_TOKEN');
  const repo = config['GitHub_Repo'];
  const branch = config['GitHub_Branch'] || 'main';
  const headers = { Authorization: `token ${token}` };
  const base = `https://api.github.com/repos/${repo}`;

  try {
    const refResp = fetchCounted_(`${base}/git/refs/heads/${branch}`, { headers, muteHttpExceptions: true });
    if (refResp.getResponseCode() !== 200) return refResp.getResponseCode();
    const ref = JSON.parse(refResp.getContentText());
    const latestCommitSha = ref.object.sha;

    const commitResp = fetchCounted_(`${base}/git/commits/${latestCommitSha}`, { headers, muteHttpExceptions: true });
    if (commitResp.getResponseCode() !== 200) return commitResp.getResponseCode();
    const commit = JSON.parse(commitResp.getContentText());
    const baseTreeSha = commit.tree.sha;

    const treeItems = files.map(f => ({ path: f.path, mode: '100644', type: 'blob', content: f.content }));
    const treeResp = fetchCounted_(`${base}/git/trees`, {
      method: 'post', contentType: 'application/json', headers,
      payload: JSON.stringify({ base_tree: baseTreeSha, tree: treeItems }), muteHttpExceptions: true
    });
    if (treeResp.getResponseCode() !== 201) return treeResp.getResponseCode();
    const tree = JSON.parse(treeResp.getContentText());

    // 4. Tạo 1 commit duy nhất
    const newCommitResp = fetchCounted_(`${base}/git/commits`, {
      method: 'post', contentType: 'application/json', headers,
      payload: JSON.stringify({ message: commitMessage, tree: tree.sha, parents: [latestCommitSha] }), muteHttpExceptions: true
    });
    if (newCommitResp.getResponseCode() !== 201) return newCommitResp.getResponseCode();
    const newCommit = JSON.parse(newCommitResp.getContentText());

    // 5. Đẩy branch trỏ tới commit mới
    const patchResp = fetchCounted_(`${base}/git/refs/heads/${branch}`, {
      method: 'patch', contentType: 'application/json', headers,
      payload: JSON.stringify({ sha: newCommit.sha }), muteHttpExceptions: true
    });
    return patchResp.getResponseCode();
  } catch (e) {
    Logger.log('❌ Lỗi pushMultipleFilesToGitHub: ' + e);
    return URLFETCH_DEAD ? 429 : 500;
  }
}

// ---------------- Sitemap / Robots.txt — tách "tạo nội dung" và "đẩy lên" ----------------

function xmlEscape_(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function sitemapLastmod_(value) {
  if (!value) return '';
  const d = value instanceof Date ? value : new Date(value);
  return isNaN(d.getTime()) ? '' : '<lastmod>' + Utilities.formatDate(d, 'Asia/Ho_Chi_Minh', 'yyyy-MM-dd') + '</lastmod>';
}
function buildSitemapContent() {
  const config = getConfig();
  const domain = config.Domain;
  let urls = '  <url><loc>https://' + domain + '/</loc></url>\n';
  urls += '  <url><loc>https://' + domain + '/gioi-thieu/</loc></url>\n';
  urls += '  <url><loc>https://' + domain + '/bai-viet/</loc></url>\n';
  const products = getAllProducts().filter(p => String(p['Trạng thái']).trim() === 'Published' && p['Slug']);
  getCategories().forEach(function (c) {
    const count = products.filter(p => getProductCategorySlugs(p).includes(c['Slug'])).length;
    if (count >= 3) urls += '  <url><loc>https://' + domain + '/danh-muc/' + c['Slug'] + '/</loc></url>\n';
  });
  products.forEach(function (p) {
    const img = parseImageList_(p['Ảnh R2'])[0];
    urls += '  <url><loc>https://' + domain + '/san-pham/' + p['Slug'] + '/</loc>' + sitemapLastmod_(p['updated_at'] || p['Ngày cập nhật']) +
      (img ? '<image:image><image:loc>' + xmlEscape_(img) + '</image:loc><image:title>' + xmlEscape_(p['Tên sản phẩm']) + '</image:title></image:image>' : '') + '</url>\n';
  });
  getAllArticles().filter(a => String(a['Status']).trim() === 'Published' && a['Slug']).forEach(function (a) {
    const img = parseImageList_(a['Ảnh'])[0];
    urls += '  <url><loc>https://' + domain + '/bai-viet/' + a['Slug'] + '/</loc>' + sitemapLastmod_(a['date_modified'] || a['Ngày cập nhật']) +
      (img ? '<image:image><image:loc>' + xmlEscape_(img) + '</image:loc><image:title>' + xmlEscape_(a['Title']) + '</image:title></image:image>' : '') + '</url>\n';
  });
  return '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n' + urls + '</urlset>';
}

function buildRobotsContent() {
  return `User-agent: *\nAllow: /\n\nSitemap: https://${getConfig().Domain}/sitemap.xml\n`;
}

// Giữ 2 hàm này để menu / các chỗ khác gọi riêng lẻ vẫn hoạt động như cũ
function buildSitemap() { pushToGitHub('sitemap.xml', buildSitemapContent(), 'Update sitemap'); }
function buildRobotsTxt() { pushToGitHub('robots.txt', buildRobotsContent(), 'Update robots.txt'); }

// ---------------- GỘP: Trang chủ + Giới thiệu + Tất cả danh mục + Sitemap + Robots trong 1 COMMIT ----------------

function publishCoreFilesBatch() {
  clearRunCache_();   // đọc lại dữ liệu mới nhất từ Sheet (vừa có bài/sản phẩm mới được đăng)
  const config = getConfig();
  requireConfig(config, ['Domain', 'GitHub_Repo']);
  const files = [];

  // Trang chủ
  const home = generateHomepageHtml(config);
  files.push({ path: 'index.html', content: home.html });

  // Trang giới thiệu
  const about = generateAboutPageHtml(config);
  files.push({ path: 'gioi-thieu/index.html', content: about.html });

  // Tất cả trang danh mục
  getCategories().forEach(cat => {
    const catPage = generateCategoryPageHtml(cat, config);
    files.push({ path: `danh-muc/${cat['Slug']}/index.html`, content: catPage.html });
  });

  // Trang danh sách bài viết (trước đây đẩy riêng sau mỗi bài -> nay gộp vào đây)
  files.push({ path: 'bai-viet/index.html', content: generateArticleListHtml_().html });

  files.push({ path: 'assets/site.css', content: SHARED_CSS() });
  files.push({ path: 'assets/site.js', content: SITE_JS() });
  // Sitemap + robots.txt
  files.push({ path: 'sitemap.xml', content: buildSitemapContent() });
  files.push({ path: 'robots.txt', content: buildRobotsContent() });

  const code = pushMultipleFilesToGitHub(files, 'Update homepage + about + categories + article list + sitemap + robots (batch)');

  if (code < 300) {
    // Không gửi Index từng URL ở đây nữa (tốn thời gian) — dailyAutoIndex lúc 3h sáng lo việc này.
    Logger.log('✅ publishCoreFilesBatch xong, đã đẩy ' + files.length + ' file.');
  } else {
    Logger.log('❌ publishCoreFilesBatch thất bại, mã lỗi: ' + code);
  }
  return code;
}

// ---------------- Xuất bản toàn bộ ----------------

function publishAll() {
  // Chạy tay từ menu: 1 bài viết + 1 sản phẩm (nếu còn thời gian) + tổng hợp (nếu còn thời gian).
  // Không còn chạy hết một lượt dài như trước để tránh quá 6 phút.
  RUN_START_MS = Date.now();
  RUN_CACHE_ON_ = true;
  clearRunCache_();
  if (!canFetch_()) { SpreadsheetApp.getUi().alert('⏸ Đang tạm dừng vì hết hạn mức urlfetch. Xem menu "Xem số lần gọi urlfetch hôm nay".'); return; }

  const nA = generateAllArticles(1) || 0;
  const nP = isOutOfTime(140) ? 0 : (generateAllProducts(1) || 0);
  let coreMsg = 'chưa cập nhật trang chủ/danh mục/sitemap (sẽ do lượt tổng hợp hằng ngày lo; hoặc bấm menu "Chạy tổng hợp ngay")';
  if (!isOutOfTime(200) && canFetch_() && (nA + nP > 0 || isCoreDirty_())) {
    const code = publishCoreFilesBatch();
    if (code < 300) { clearCoreDirty_(); coreMsg = 'đã cập nhật trang chủ/danh mục/sitemap'; }
    else coreMsg = 'cập nhật trang chủ/danh mục/sitemap thất bại (mã ' + code + ')';
  }
  RUN_CACHE_ON_ = false;
  SpreadsheetApp.getUi().alert('Đã chạy xong: ' + nA + ' bài viết, ' + nP + ' sản phẩm; ' + coreMsg + '.');
}

function onOpen() {
  const ui = SpreadsheetApp.getUi();
  ui.createMenu('🚀 WEBSITE SEO')
    .addItem('🚀 XUẤT BẢN TẤT CẢ', 'publishAll')
    .addItem('🧭 Kiểm tra sức khỏe dữ liệu/SEO', 'kiemTraSucKhoeWebsite')
    .addItem('🧪 Test 4 model AI', 'testAiModels')
    .addItem('🔍 Kiểm tra trạng thái Key API', 'checkAllKeysStatus')
    .addItem('📊 Xem log gửi Google Index', 'viewIndexLog')
    .addItem('📈 Xem số lần gọi urlfetch hôm nay', 'viewFetchCount')
    .addItem('🔓 Mở khóa tạm dừng urlfetch', 'clearUrlfetchBlock')
    .addSeparator()
    .addItem('🔍 Kiểm tra JSON Service Account', 'testGoogleServiceAccountJson')
    .addItem('🔧 Tự sửa JSON Service Account', 'repairGoogleServiceAccountJson')
    .addSeparator()
    .addItem('⏰ Bật Indexing API (chỉ trang đủ điều kiện)', 'setupDailyIndexTrigger')
    .addItem('⏹ Tắt tự động Index', 'removeDailyIndexTrigger')
    .addItem('▶ Chạy thử Index ngay (10 link)', 'dailyAutoIndex')
    .addSeparator()
    .addItem('🔄 Tạo lại 1 trang sản phẩm (theo Slug)', 'regenerateOneProductPrompt')
    .addItem('🏢 Tạo lại trang Giới thiệu', 'generateAboutPage')
    .addSeparator()
    .addItem('📝 Viết bài viết mới (tab ARTICLE)', 'publishAllArticlesMenu')
    .addItem('🔄 Tạo lại 1 bài viết (theo Slug)', 'regenerateOneArticlePrompt')
    .addItem('📚 Cập nhật trang danh sách bài viết', 'generateArticleListPage')
    .addToUi();

  registerAutoTriggerMenu(ui); // ← tạo thêm menu "⚙️ Tự động hóa"
}