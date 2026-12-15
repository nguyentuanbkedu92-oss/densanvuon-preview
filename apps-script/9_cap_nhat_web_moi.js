// ================================================================
// 9_cap_nhat_web_moi.gs — CẬP NHẬT NHANH THÔNG TIN CHO WEBSITE ĐÈN SÂN VƯỜN
// Site: densanvuon.thanhdatled.com (bán đèn sân vườn LED thành phẩm)
// Cách dùng: sửa khối WEB_MOI bên dưới (nếu cần) → chọn hàm capNhatWebMoi → bấm Chạy (1 lần).
// LƯU Ý: hàm GHI ĐÈ giá trị CONFIG đang có (vì đây là site mới). Không đụng tới tab API.
// ================================================================

const WEB_MOI = {
  // ---------- 1. CONFIG: sửa các giá trị bên dưới cho đúng site ----------
  config: {
    Domain: 'densanvuon.thanhdatled.com',
    GitHub_Repo: 'nguyentuanbkedu92-oss/densanvuon.thanhdatled.com',
    GitHub_Branch: 'main',
    Ten_thuong_hieu: 'Đèn Sân Vườn Thành Đạt',       // SỬA nếu muốn tên khác
    Thuong_hieu_san_pham: 'Thành Đạt LED',           // thương hiệu dự phòng trong schema sản phẩm
    Logo: 'https://tdllighting.com/wp-content/uploads/2022/09/tdl-thanhdatled-1.png',
    Zalo: '0986474671',                              // SỬA nếu dùng số khác
    Hotline: '0986474671',                           // SỬA nếu dùng số khác (hàm sẽ ghi cùng số này vào prompt)
    Footer: '© 2026 Đèn Sân Vườn Thành Đạt. All rights reserved.',
    Footer_mo_ta: 'Chuyên cung cấp đèn sân vườn LED, đèn âm đất, đèn rọi cột và đèn chiếu sáng cảnh quan cho biệt thự, khuôn viên, công viên. Giá sỉ, bảo hành rõ ràng, giao hàng toàn quốc.',
    Dia_chi: 'Số 938 đường Quang Trung, Phường Yên Nghĩa, Thành Phố Hà Nội, Việt Nam',
    Ten_cong_ty: 'CÔNG TY TNHH TM & DV THÀNH ĐẠT LED',
    Ma_so_thue: '0109594143',
    Youtube_Url: 'https://www.youtube.com/@thanhdatled',
    Facebook_Url: 'https://www.facebook.com/thanhdatledsanxuatdenledcongnghiepdenleddandung/?locale=vi_VN',

    // Mọi khung giờ đều đã có site khác chạy. Chọn trùng giờ với các site Đèn nhà xưởng / Đèn đường (mỗi lượt chỉ 1 sản phẩm + 1 bài nên rất nhẹ).
    Gio_chay_tu_dong: '2;4;5;10;19;23',
    So_san_pham_moi_ngay: 1,                         // thực tế là số lượng MỖI LƯỢT chạy
    So_bai_viet_moi_ngay: 1,
    So_san_pham_trang_chu: 20,

    SEO_title_trang_chu: 'Đèn Sân Vườn LED Giá Sỉ - Giao Toàn Quốc | Thành Đạt',
    Meta_description_trang_chu: 'Đèn sân vườn LED chiếu sáng biệt thự, khuôn viên, công viên, lối đi. Giá sỉ, bảo hành rõ ràng, giao hàng toàn quốc, tư vấn chọn đèn miễn phí.',
    Hero_tieu_de: 'Đèn Sân Vườn LED - Giá Sỉ Toàn Quốc',
    Danh_muc_mo_ta: 'Chọn đèn sân vườn theo loại đèn hoặc theo ứng dụng: biệt thự, khuôn viên, công viên, lối đi',
    Trang_chu_tieu_de_gioi_thieu: 'Vì sao chọn Đèn Sân Vườn Thành Đạt?',
    Trang_chu_gioi_thieu:
      'Đèn Sân Vườn Thành Đạt cung cấp đèn sân vườn LED, đèn âm đất, đèn rọi cột và đèn chiếu sáng cảnh quan cho biệt thự, khuôn viên, công viên và các khu vực ngoài trời. Mỗi sản phẩm đều có thông số rõ ràng để bạn đối chiếu với diện tích và vị trí lắp đặt.\n' +
      'Đội ngũ tư vấn hỗ trợ chọn đúng loại đèn, đúng công suất và số lượng cho từng không gian. Liên hệ hotline 0986474671 hoặc nhắn Zalo để được báo giá sỉ và tư vấn miễn phí.',
    Gioi_thieu_chi_tiet:
      'Công Ty TNHH TM & DV Thành Đạt LED cung cấp đèn sân vườn LED, đèn âm đất, đèn rọi cột và đèn chiếu sáng cảnh quan cho biệt thự, khuôn viên, công viên và các công trình ngoài trời.\n' +
      'Khách hàng được tư vấn kỹ thuật, báo giá sỉ và hỗ trợ giao hàng toàn quốc. Hãy liên hệ hotline hoặc nhắn Zalo để được chọn đúng loại đèn sân vườn cho công trình của bạn.',
    Tam_nhin: 'Trở thành địa chỉ tin cậy cung cấp đèn sân vườn LED cho các công trình cảnh quan tại Việt Nam.',
    Su_menh: '- Cung cấp đèn sân vườn đúng thông số, rõ nguồn gốc.\n- Tư vấn đúng loại đèn, đúng công suất cho từng không gian.\n- Giữ giá sỉ cạnh tranh, giao hàng toàn quốc và hỗ trợ kỹ thuật nhanh.'
  },

  // ---------- 2. DANH MỤC (tab CATEGORY) — khóa phải trùng tên cột ở dòng 1 ----------
  // Cột "Danh mục" ở tab PRODUCT dùng các slug này, nhiều slug cách nhau bằng dấu phẩy.
  // Ví dụ: den-san-vuon,den-am-dat
  // 6 danh mục theo menu sân vườn của bạn + 1 danh mục tổng 'den-san-vuon'. Xóa dòng 'den-san-vuon' nếu không cần trang tổng.
  categories: [
    { 'Slug': 'den-san-vuon',            'Tên danh mục': 'Đèn sân vườn',            'Meta description': 'Đèn sân vườn LED chiếu sáng biệt thự, khuôn viên, công viên, lối đi. Thông số rõ ràng, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Tất cả đèn sân vườn các loại', 'Ảnh danh mục': '' },
    { 'Slug': 'den-am-dat',              'Tên danh mục': 'Đèn âm đất',              'Meta description': 'Đèn âm đất LED chiếu sáng lối đi, sân vườn, khuôn viên. Nhiều mẫu, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Đèn âm đất sân vườn', 'Ảnh danh mục': '' },
    { 'Slug': 'den-am-nuoc',             'Tên danh mục': 'Đèn âm nước',             'Meta description': 'Đèn âm nước LED cho hồ bơi, hồ cá, đài phun nước. Nhiều mẫu, giá sỉ, tư vấn chọn đèn miễn phí.', 'Mô tả ngắn': 'Đèn âm nước hồ bơi, hồ cá', 'Ảnh danh mục': '' },
    { 'Slug': 'den-roi-cot',             'Tên danh mục': 'Đèn rọi cột',             'Meta description': 'Đèn rọi cột LED chiếu sáng cột, mặt tiền, kiến trúc ngoài trời. Nhiều mẫu, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Đèn rọi cột ngoài trời', 'Ảnh danh mục': '' },
    { 'Slug': 'den-chieu-cay',           'Tên danh mục': 'Đèn chiếu cây',           'Meta description': 'Đèn chiếu cây LED chiếu sáng cây xanh, tiểu cảnh sân vườn. Nhiều mẫu, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Đèn chiếu cây sân vườn', 'Ảnh danh mục': '' },
    { 'Slug': 'den-nam-cot-den',         'Tên danh mục': 'Đèn nấm – cột đèn',       'Meta description': 'Đèn nấm và cột đèn sân vườn LED cho lối đi, khuôn viên, công viên. Nhiều mẫu, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Đèn nấm, cột đèn sân vườn', 'Ảnh danh mục': '' },
    { 'Slug': 'den-led-thanh-ngoai-troi', 'Tên danh mục': 'Đèn LED thanh ngoài trời', 'Meta description': 'Đèn LED thanh ngoài trời chiếu sáng viền, mặt tiền, hàng rào, cảnh quan. Nhiều mẫu, giá sỉ, giao hàng toàn quốc.', 'Mô tả ngắn': 'Đèn LED thanh ngoài trời', 'Ảnh danh mục': '' }
  ],

  // ---------- 3. Tùy chọn ----------
  // true = xóa mọi dòng dữ liệu ở PRODUCT, ARTICLE, INDEX_LOG, INDEXED_URLS (giữ dòng tiêu đề).
  // Để false vì bạn đã tự xóa dữ liệu cũ ở bước dọn dữ liệu. Chỉ đặt true nếu muốn hàm tự dọn giúp (và sau đó đổi lại false).
  xoaDuLieuCu: false
};

// Prompt sản phẩm cho đèn sân vườn. {HOTLINE} được thay bằng số thật khi chạy hàm.
function webMoiProductPrompt_() {
  return [
    'Bạn là chuyên gia SEO và biên tập viên website bán đèn sân vườn LED (đèn âm đất, đèn âm nước, đèn rọi cột, đèn chiếu cây, đèn nấm, đèn LED thanh ngoài trời).',
    '',
    'Viết nội dung trang sản phẩm cho:',
    '- Tên sản phẩm: {TEN_SAN_PHAM}',
    '- SKU: {SKU}',
    '- Số ảnh sản phẩm: {SO_ANH}',
    '- Thông số kỹ thuật: {THONG_SO_KY_THUAT}',
    '- Giá bán: {GIA_BAN}',
    '- Danh mục (có thể gồm loại đèn và nhóm ứng dụng): {DANH_MUC}',
    '- Website: {DOMAIN}',
    '',
    'QUY TẮC BẮT BUỘC:',
    '- Chỉ dùng thông số có trong phần Thông số kỹ thuật ở trên. Tuyệt đối không bịa thêm công suất, quang thông, nhiệt độ màu, điện áp, chuẩn IP, chất liệu, chiều cao trụ, góc chiếu, tuổi thọ, thời gian bảo hành hay chứng nhận. Thông tin nào không có thì không nhắc đến.',
    '- Không tự đưa ra khoảng cách lắp đặt giữa các đèn hay số lượng đèn cho một diện tích cụ thể nếu thông số không ghi.',
    '- Chỉ nhắc tên hãng hoặc thương hiệu khi nó có sẵn trong tên sản phẩm hoặc thông số. Không so sánh với thương hiệu đối thủ.',
    '- Mỗi trang một góc riêng: dựa vào loại đèn, công suất và ứng dụng ghi trong tên sản phẩm và danh mục. Không viết chung chung kiểu dùng được cho mọi sản phẩm.',
    '- Câu đầu tiên của phần giới thiệu phải nêu thẳng sản phẩm này dùng cho khu vực nào (sân vườn biệt thự, khuôn viên, công viên, lối đi, hồ bơi, mặt tiền...) nếu thông số cho phép suy ra. Không mở đầu bằng các câu sáo rỗng như Trong thế giới hiện đại hay Trong bối cảnh.',
    '- Số điện thoại duy nhất được phép xuất hiện trong nội dung là {HOTLINE}.',
    '- Không chèn link, không chèn ảnh, không dùng thẻ h1, h2.',
    '- image_alts: mỗi ảnh một alt khác nhau, 25-125 ký tự, mô tả góc ảnh/bối cảnh, không nhồi từ khóa, không dùng giá rẻ/tốt nhất/hotline.',
    '- Bên trong nội dung chữ, không dùng dấu nháy kép. Cần trích dẫn thì dùng dấu nháy đơn.',
    '',
    'TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON HỢP LỆ, không bọc trong markdown, không thêm chữ nào ngoài JSON:',
    '{',
    '  "seo_title": "Dưới 50 ký tự, có loại đèn hoặc mã sản phẩm và công suất",',
    '  "meta_description": "Dưới 155 ký tự, nêu đúng thông số chính, kèm hotline {HOTLINE}",',
    '  "h1": "Tiêu đề chính của trang",',
    '  "short_description": "2-3 câu nêu ứng dụng và thông số chính đã xác thực",',
    '  "intro": "HTML gồm 3 đến 4 thẻ p, khoảng 250-350 từ, giới thiệu sản phẩm và cách chọn đèn cho đúng không gian, vị trí lắp đặt",',
    '  "advantages": "HTML dạng ul li, 4 đến 6 ý, mỗi ý dựa trên thông số có thật",',
    '  "applications": "HTML dạng ul li, 3 đến 5 ứng dụng thực tế phù hợp với thông số",',
    '  "image_alts": ["Alt ảnh 1 dài 25-125 ký tự, mô tả góc tổng thể", "Alt ảnh 2 khác alt 1", "Alt ảnh 3 khác các alt trước"],',
    '  "image_captions": ["Caption ngắn cho ảnh 1", "Caption ngắn cho ảnh 2", "Caption ngắn cho ảnh 3"],',
    '  "faq": [',
    '    {"question": "Câu hỏi thực tế về chọn hoặc lắp đèn này?", "answer": "Trả lời ngắn, đúng thông số."},',
    '    {"question": "Câu hỏi 2?", "answer": "Trả lời ngắn."},',
    '    {"question": "Câu hỏi 3?", "answer": "Trả lời ngắn."},',
    '    {"question": "Mua đèn này ở đâu, giá sỉ thế nào?", "answer": "Liên hệ hotline {HOTLINE} để được báo giá sỉ."}',
    '  ]',
    '}'
  ].join('\n');
}

// Prompt bài viết cho đèn sân vườn. Giữ nguyên các biến mà 6_Article_Generator.gs thay thế:
// {THUONG_HIEU} {TIEU_DE} {TU_KHOA} {SAN_PHAM_LIEN_QUAN} {DOMAIN} {HOTLINE}
function webMoiArticlePrompt_() {
  return [
    'Bạn là chuyên gia SEO đồng thời là biên tập viên Website cho thương hiệu {THUONG_HIEU}, website chuyên bán đèn sân vườn LED và đèn chiếu sáng cảnh quan ngoài trời.',
    '',
    'Nhiệm vụ: Viết một bài viết chuẩn SEO chất lượng cao để đăng lên website.',
    '',
    'Thông tin đầu vào:',
    '- Tiêu đề: {TIEU_DE}',
    '- Từ khóa chính: {TU_KHOA}',
    '- Sản phẩm nên nhắc tới trong bài (chỉ nhắc TÊN, không tự chèn link): {SAN_PHAM_LIEN_QUAN}',
    '- Website: {DOMAIN}',
    '',
    'Thông tin thương hiệu chính thức (bắt buộc dùng chính xác, không được tự đổi số khác):',
    '- Tên thương hiệu: {THUONG_HIEU}',
    '- Hotline tư vấn kỹ thuật và báo giá duy nhất: {HOTLINE}',
    '- Website chính thức: {DOMAIN}',
    '',
    'QUY TẮC VỀ THƯƠNG HIỆU VÀ THÔNG TIN (BẮT BUỘC):',
    '- Chỉ nhắc tên hãng hoặc thương hiệu khi nó có trong tên sản phẩm được cung cấp. Không so sánh, không gợi ý thương hiệu đối thủ.',
    '- Không bịa thông số, chứng nhận, thời gian bảo hành hay tuổi thọ cụ thể của sản phẩm nếu không có trong tên sản phẩm được cung cấp. Có thể nói về kiến thức chọn đèn sân vườn nói chung.',
    '',
    'YÊU CẦU NỘI DUNG:',
    '- Viết từ 1.000-1.500 từ, nội dung hoàn toàn mới, không sao chép.',
    '- Giọng văn chuyên nghiệp, đi thẳng vào vấn đề, viết cho người đọc trước, tối ưu SEO sau.',
    '- Chỉ có duy nhất 1 tiêu đề chính (H1).',
    '- Có từ 4-8 mục lớn (H2), mỗi H2 có thể có 0-5 mục nhỏ (H3) nếu cần.',
    '- Mỗi đoạn văn tối đa 4 dòng. Có danh sách gạch đầu dòng khi phù hợp.',
    '- Có ví dụ thực tế, lời khuyên thực tế, có thể dùng tình huống cụ thể (biệt thự, khuôn viên, công viên, quán cà phê sân vườn) thay vì nói chung chung.',
    '- Từ khóa chính xuất hiện tự nhiên, không nhồi nhét, rải đều hợp lý trong toàn bài.',
    '- Đoạn kết bài phải tóm tắt lại 2-3 ý chính của bài, không lặp nguyên văn câu đã viết ở trên.',
    '',
    'QUY TẮC CHỐNG VĂN SÁO RỖNG (BẮT BUỘC TUÂN THỦ):',
    '- TUYỆT ĐỐI KHÔNG mở đầu bài hoặc mở đầu bất kỳ mục nào bằng các cụm sáo rỗng kiểu: "Trong thế giới hiện đại...", "Trong bối cảnh...", "Không thể phủ nhận rằng...", "đóng vai trò quan trọng/quyết định...", "ngày càng trở nên phổ biến...". Nếu định viết câu dạng này, hãy thay bằng 1 câu nêu thẳng vấn đề, số liệu, hoặc tình huống cụ thể.',
    '- Câu mở đầu bài viết (ngay sau H1) phải chứa 1 con số, 1 vấn đề cụ thể, hoặc 1 câu hỏi thực tế người đọc đang gặp, không viết câu giới thiệu chung chung về ngành hay lĩnh vực.',
    '- Mỗi H2 phải mở đầu bằng ý chính trực tiếp liên quan tên mục đó, không diễn giải lại tên mục bằng câu văn hoa mỹ trước khi vào nội dung.',
    '- Tránh lặp cấu trúc câu "X đóng vai trò... trong việc Y" hoặc "X là yếu tố quan trọng giúp Y" quá 1 lần trong toàn bài.',
    '',
    'QUY TẮC SỐ LIỆU:',
    '- Mỗi H2 (trừ mục mở đầu và FAQ) nên có ít nhất 1 con số hoặc ví dụ tính toán kỹ thuật liên quan trực tiếp đến nội dung mục đó, không dồn hết số liệu vào 1-2 mục.',
    '- Ưu tiên số liệu về chiếu sáng sân vườn: công suất (W), chiều cao trụ đèn (m), khoảng cách giữa các đèn (m), diện tích sân vườn (m2), nhiệt độ màu (K), chuẩn chống nước IP, ví dụ tính chi phí điện hàng tháng (VNĐ/tháng).',
    '- Chỉ dùng số liệu kỹ thuật phổ thông, đúng và kiểm chứng được, hoặc số liệu nằm trong tên sản phẩm được cung cấp. Không tự bịa số liệu để cho có.',
    '- Khi so sánh 2 lựa chọn (ví dụ 2 mức công suất, đèn âm đất và đèn rọi cột), trình bày dạng gạch đầu dòng đối chiếu trực tiếp, không viết văn xuôi dài dòng để so sánh.',
    '',
    'QUY TẮC NHẮC SẢN PHẨM TRONG THÂN BÀI:',
    '- Với mỗi sản phẩm trong danh sách "Sản phẩm nên nhắc tới" ở trên, bắt buộc nhắc đến ĐÚNG NGUYÊN VĂN tên sản phẩm (không viết tắt, không đổi từ, không thêm/bớt chữ) ít nhất 1 lần trong phần thân bài, ở đoạn H2 nói về loại sản phẩm hoặc chủ đề liên quan.',
    '- Chỉ nhắc tên sản phẩm dưới dạng văn bản thường trong câu văn tự nhiên, KHÔNG tự chèn link, KHÔNG bọc trong dấu "**".',
    '- Không liệt kê tên sản phẩm khô khan, phải lồng vào câu có ngữ cảnh (ví dụ khi nói về ưu điểm, cách chọn, ứng dụng thực tế).',
    '- Nếu không có sản phẩm nào được cung cấp (ghi "không có"), bỏ qua quy tắc này.',
    '',
    'SEO ĐỊA PHƯƠNG: Chỉ nhắc khu vực giao hàng/tư vấn khi phù hợp với thương hiệu; không bịa công trình, khách hàng hay dự án tại địa phương.',
    '',
    'QUY TẮC HOTLINE TUYỆT ĐỐI: Mọi số điện thoại xuất hiện trong bài (kể cả trong FAQ) BẮT BUỘC là duy nhất số {HOTLINE}. Tuyệt đối không dùng bất kỳ số nào khác.',
    '',
    'ĐỊNH DẠNG BẮT BUỘC CHO TRƯỜNG "content" TRONG JSON TRẢ VỀ:',
    '- KHÔNG dùng thẻ HTML (không <h1><h2><p>...), KHÔNG dùng ba dấu backtick hay bất kỳ dấu backtick nào.',
    '- Chỉ dùng các ký hiệu sau, mỗi ký hiệu ở đầu dòng riêng:',
    '  # Tiêu đề chính (chỉ 1 dòng duy nhất, đây là H1)',
    '  ## Tên mục lớn (H2), BẮT BUỘC có ký hiệu "## " ở đầu dòng, không viết tiêu đề chay',
    '  ### Tên mục nhỏ (H3) nếu cần',
    '  - Nội dung gạch đầu dòng (nếu là danh sách)',
    '  Các dòng còn lại là đoạn văn bình thường, không thêm ký hiệu gì phía trước.',
    '- Dùng cặp dấu hai sao "**" để bọc cụm từ cần in đậm, ví dụ: **Tuổi thọ cao:**. Tuyệt đối KHÔNG viết ba dấu sao liền nhau "***" ở đầu dòng.',
    '- KHÔNG tự chèn ảnh, KHÔNG tự chèn video, KHÔNG viết câu "xem ảnh/video minh họa", hệ thống sẽ tự động chèn ảnh và video vào đúng vị trí phù hợp.',
    '- KHÔNG chèn bất kỳ thẻ <a href> hay đường link nào, hệ thống sẽ tự chèn link sản phẩm liên quan riêng.',
    '- Không thêm bất kỳ chữ nào khác ngoài nội dung bài viết (không lời chào, không ghi chú).',
    '- Bên trong nội dung chữ, không dùng dấu nháy kép làm hỏng JSON. Cần trích dẫn thì dùng dấu nháy đơn.',
    '',
    'TRẢ VỀ DUY NHẤT MỘT ĐỐI TƯỢNG JSON HỢP LỆ (KHÔNG bọc trong markdown code fence, không thêm chữ nào khác ngoài JSON):',
    '{',
    '  "seo_title": "Tiêu đề SEO hấp dẫn, chứa từ khóa chính, dưới 60 ký tự",',
    '  "meta_description": "Mô tả SEO thu hút, chứa từ khóa chính và hotline {HOTLINE}, dưới 155 ký tự",',
    '  "content": "Toàn bộ nội dung bài viết đúng định dạng quy định ở trên, dùng \\n để xuống dòng giữa các đoạn/mục",',
    '  "image_alts": ["Alt ảnh hero 25-125 ký tự", "Alt ảnh trong bài 2", "Alt ảnh trong bài 3"],',
    '  "image_captions": ["Caption ảnh hero", "Caption ảnh 2", "Caption ảnh 3"],',
    '  "faq": [',
    '    {"q": "Câu hỏi dạng hội thoại tự nhiên của người dùng thật, ví dụ: Mua đèn sân vườn LED giá sỉ ở đâu uy tín tại Hà Nội?", "a": "Trả lời trực diện, ngắn gọn, có tên {THUONG_HIEU} và hotline {HOTLINE}."},',
    '    {"q": "Câu hỏi 2?", "a": "Trả lời trực diện, ngắn gọn."},',
    '    {"q": "Câu hỏi 3?", "a": "Trả lời trực diện, ngắn gọn."},',
    '    {"q": "Câu hỏi 4?", "a": "Trả lời trực diện, ngắn gọn."},',
    '    {"q": "Câu hỏi 5?", "a": "Trả lời, kêu gọi hành động liên hệ hotline {HOTLINE}."}',
    '  ]',
    '}'
  ].join('\n');
}

// Chỉ ghi prompt bài viết vào tab PROMPT, KHÔNG đụng tới CONFIG hay CATEGORY.
// Dùng khi chỉ muốn cập nhật prompt bài viết: chọn hàm này rồi bấm Chạy.
function capNhatPromptBaiViet() {
  const ss = SpreadsheetApp.getActive();
  const pr = ss.getSheetByName('PROMPT') || ss.insertSheet('PROMPT');
  const last = pr.getLastRow();
  let row = 0;
  if (last > 0) {
    pr.getRange(1, 1, last, 1).getValues().forEach(function (r, i) {
      if (String(r[0]).trim() === 'ARTICLE_SEO_PROMPT') row = i + 1;
    });
  }
  if (!row) { row = Math.max(last, 0) + 1; pr.getRange(row, 1).setValue('ARTICLE_SEO_PROMPT'); }
  pr.getRange(row, 2).setValue(webMoiArticlePrompt_());
  const msg = '✅ Đã ghi ARTICLE_SEO_PROMPT (đèn sân vườn) vào tab PROMPT, dòng ' + row;
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}

function capNhatWebMoi() {
  const ss = SpreadsheetApp.getActive();
  const done = [], warns = [];
  const cfg = WEB_MOI.config;

  // ---------- 1. CONFIG ----------
  const sh = ss.getSheetByName('CONFIG') || ss.insertSheet('CONFIG');
  const last = sh.getLastRow();
  const rowOf = {};
  if (last > 0) {
    sh.getRange(1, 1, last, 1).getValues().forEach(function (r, i) {
      const k = String(r[0] || '').trim();
      if (k) rowOf[k] = i + 1;
    });
  }
  let written = 0;
  Object.keys(cfg).forEach(function (k) {
    const v = cfg[k];
    let row = rowOf[k];
    if (!row) { row = Math.max(sh.getLastRow(), 1) + 1; sh.getRange(row, 1).setValue(k); rowOf[k] = row; }
    const cell = sh.getRange(row, 2);
    if (typeof v === 'string') cell.setNumberFormat('@');   // giữ nguyên số 0 đầu của hotline, mã số thuế, giờ chạy
    cell.setValue(v);
    written++;
  });
  done.push('CONFIG: đã ghi ' + written + ' khóa');

  // ---------- 2. CATEGORY ----------
  const cat = ss.getSheetByName('CATEGORY');
  if (cat && cat.getLastColumn() > 0) {
    const lc = cat.getLastColumn();
    const headers = cat.getRange(1, 1, 1, lc).getValues()[0].map(function (h) { return String(h).trim(); });
    if (cat.getLastRow() > 1) cat.getRange(2, 1, cat.getLastRow() - 1, lc).clearContent();
    const rows = WEB_MOI.categories.map(function (c) {
      return headers.map(function (h) { return c[h] !== undefined ? c[h] : ''; });
    });
    cat.getRange(2, 1, rows.length, lc).setValues(rows);
    done.push('CATEGORY: đã ghi ' + rows.length + ' danh mục');
  } else {
    warns.push('Không thấy tab CATEGORY hoặc tab chưa có dòng tiêu đề.');
  }

  // ---------- 3. PROMPT ----------
  const pr = ss.getSheetByName('PROMPT') || ss.insertSheet('PROMPT');
  const prRow = {};
  const prLast = pr.getLastRow();
  if (prLast > 0) pr.getRange(1, 1, prLast, 1).getValues().forEach(function (r, i) { prRow[String(r[0]).trim()] = i + 1; });
  function setPrompt(key, text) {
    let row = prRow[key];
    if (!row) { row = Math.max(pr.getLastRow(), 0) + 1; pr.getRange(row, 1).setValue(key); }
    pr.getRange(row, 2).setValue(text);
  }
  setPrompt('PRODUCT_SEO_PROMPT', webMoiProductPrompt_().split('{HOTLINE}').join(String(cfg.Hotline)));
  setPrompt('ARTICLE_SEO_PROMPT', webMoiArticlePrompt_());   // prompt bài viết riêng cho đèn sân vườn
  done.push('PROMPT: đã ghi prompt sản phẩm và prompt bài viết đèn sân vườn');

  // ---------- 4. Xóa dữ liệu cũ (tùy chọn) ----------
  if (WEB_MOI.xoaDuLieuCu) {
    ['PRODUCT', 'ARTICLE', 'INDEX_LOG', 'INDEXED_URLS'].forEach(function (n) {
      const s = ss.getSheetByName(n);
      if (s && s.getLastRow() > 1) s.getRange(2, 1, s.getLastRow() - 1, s.getLastColumn()).clearContent();
    });
    done.push('Đã xóa dữ liệu cũ ở PRODUCT, ARTICLE, INDEX_LOG, INDEXED_URLS (nhớ đổi xoaDuLieuCu về false sau lần chạy đầu)');
  }

  // ---------- 5. Kiểm tra điều kiện chạy ----------
  const token = getManagedSecret_('GITHUB_TOKEN');
  if (!token) {
    warns.push('Chưa có GITHUB_TOKEN: thêm dòng GITHUB_TOKEN ở tab API, cột B dán token.');
  } else {
    try {
      const url = 'https://api.github.com/repos/' + cfg.GitHub_Repo + '/branches/' + cfg.GitHub_Branch;
      const code = UrlFetchApp.fetch(url, { headers: { Authorization: 'token ' + token }, muteHttpExceptions: true }).getResponseCode();
      if (code === 200) done.push('GitHub: truy cập repo và nhánh ' + cfg.GitHub_Branch + ' OK');
      else warns.push('GitHub trả mã ' + code + ' (404 = sai tên repo/nhánh hoặc token không có quyền với repo mới; 401/403 = token sai hoặc hết hạn).');
    } catch (e) { warns.push('Không kiểm tra được GitHub: ' + e); }
  }
  const nKeys = getAllApiKeysFromSheet().length;
  if (nKeys === 0) warns.push('Tab API chưa có key Gemini (cột A ghi GEMINI_KEY_1, GEMINI_KEY_2...; cột B là key).');
  else done.push('API: có ' + nKeys + ' key AI trong tab API');

  // ---------- Báo cáo ----------
  const msg = '✅ CẬP NHẬT WEB ĐÈN SÂN VƯỜN XONG\n\n' + done.join('\n') +
    (warns.length ? '\n\n⚠️ CẦN XỬ LÝ:\n- ' + warns.join('\n- ') : '') +
    '\n\nBước tiếp theo: nhập vài sản phẩm/bài thử → ⚙️ Tự động hóa → Chạy tay: Tạo tất cả → kiểm tra web → rồi mới bật trigger.';
  Logger.log(msg);
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) {}
  return msg;
}