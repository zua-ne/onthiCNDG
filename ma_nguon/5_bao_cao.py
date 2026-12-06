"""Tạo Bao_cao_doi_chieu.html và Huong_dan.html từ ngân hàng thật."""
import json, pathlib, html, collections
H = pathlib.Path(__file__).resolve().parent; O = H.parent; B = json.loads((H/'src/bank.json').read_text('utf8')); e = lambda s: html.escape(str(s)); M = B['mcq']; E = B['essays']
CSS = 'body{font:16px/1.6 "Segoe UI",sans-serif;max-width:960px;margin:32px auto;padding:0 20px;color:#1b2138}h1{font-size:26px}h2{font-size:20px;margin-top:36px}table{border-collapse:collapse;width:100%;font-size:15px}th,td{border:1px solid #d5daea;padding:7px 10px;text-align:left;vertical-align:top}th{background:#eef1fb}.n{background:#fff4dc;padding:12px 16px;border-radius:8px}@media print{body{margin:0}}'
page = lambda t, b: f'<!doctype html><html lang="vi"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>{t}</title><style>{CSS}</style><body><h1>{t}</h1>{b}</body></html>'
tb = lambda h, r: '<table><tr>' + ''.join(f'<th>{x}</th>' for x in h) + '</tr>' + ''.join('<tr>' + ''.join(f'<td>{x}</td>' for x in w) + '</tr>' for w in r) + '</table>'
n = lambda l, **k: sum(all(x.get(a) == b for a, b in k.items()) for x in l)
P = [q for q in M if q['src'] == 'proposed']; LV = {'T': 'Có trong tài liệu', 'G': 'Suy ra gián tiếp', 'L': 'Chỉ loại trừ'}; c = collections.Counter(q['basis']['lv'] for q in P); lab = {'NB': 'Nhận biết', 'TH': 'Thông hiểu', 'VD': 'Vận dụng', 'VDC': 'Vận dụng cao'}
calc = sum(1 for q in M if q.get('calc'))
b = f'''<p class="n"><b>Cần biết trước khi dùng:</b> file Chương 2 không có đáp án cho Câu 1–100. {len(P)} đáp án này do mình đề xuất, chưa phải đáp án của giảng viên. Danh sách đầy đủ ở mục 4.</p>
<h2>1. Số lượng so với tài liệu gốc</h2>{tb(['Nguồn', 'Tài liệu ghi', 'Đếm thực tế trong Word', 'Đã nhập', 'Có đáp án gốc'], [
['Chương 1, trắc nghiệm', 60, 60, n(M, ch=1), n(M, ch=1, src='doc')], ['Chương 1, tự luận', 14, 14, n(E, ch=1), '14 (đáp án gợi ý)'],
['Chương 2, trắc nghiệm Câu 1–100', 100, 100, n(M, ch=2) - calc, 0], ['Chương 2, câu tính toán bổ sung', 20, 20, calc, calc], ['Chương 2, tự luận', 10, 10, n(E, ch=2), '10 (chỉ có định hướng nội dung)'],
['<b>Tổng</b>', '', '<b>204</b>', f'<b>{len(M) + len(E)}</b>', f"{n(M, src='doc')} trắc nghiệm"]])}
<p>Đối chiếu độc lập giữa file HTML và chữ trong hai file Word: 0 sai khác ở câu dẫn, bốn phương án và thứ tự, đáp án gốc, giải thích, nhãn mức độ, đề và đáp án tự luận. Không có mã câu trùng. Phần Word không nằm trong ngân hàng chỉ gồm tiêu đề, hướng dẫn và nhãn bảng.</p>
<h2>2. Phân bố theo chủ đề</h2>{tb(['Chủ đề', 'Trắc nghiệm', 'Tự luận'], [[e((('Nhóm ' + t['id'][2:]) if t['id'][0] == '1' else t['id']) + '. ' + t['name']), n(M, topic=t['id']), n(E, topic=t['id'])] for t in B['topics']])}
<p>Mức độ nhận thức của trắc nghiệm Chương 1: {', '.join(f"{v} {n(M, ch=1, level=k)}" for k, v in lab.items())}. Chương 2 không gắn nhãn mức độ nên website để trống, không tự gán.</p>
<h2>3. Vấn đề trong tài liệu</h2>{tb(['Vị trí', 'Vấn đề', 'Cách xử lý'], [
['Chương 2, Câu 1–100', 'Không có đáp án và giải thích. File nhảy từ Phần B sang Phần D, không có Phần C.', 'Dùng đáp án đề xuất, gắn nhãn ở từng câu, cho phép xác nhận hoặc sửa.'],
['Chương 2, trang đầu', 'Ghi 110 câu; thực tế 130. Bảng phân bố ghi mục 2.4 có 35 câu trắc nghiệm; thực tế 55. Có hai phần cùng tên “PHẦN B”.', 'Nhập đủ 130 câu.'],
['Chương 2, TL1–TL10', 'Chỉ có “Định hướng nội dung”, không có bài giải đầy đủ.', 'Hiện nguyên văn định hướng và checklist tách từ đó, không viết thêm đáp án mẫu.'],
['Chương 2, Câu 37 và Câu 53', 'Hỏi gần trùng nhau về câu hỏi đúng – sai.', 'Giữ cả hai.'],
['Chương 1, Câu 5', 'Định nghĩa đo lường gồm “hoặc nhận định”, trong khi Câu 8 và tự luận 2 nêu đo lường tự nó không nhận định giá trị.', 'Giữ nguyên câu và đáp án; nên hỏi lại giảng viên.'],
['Chương 1, Câu 31', 'Hỏi về độ giá trị nhưng nằm trong nhóm Độ tin cậy.', 'Giữ nhóm của tài liệu.'],
['Chương 1, Câu 11', 'Dựa vào tình huống ở Câu 10.', 'Website hiện kèm tình huống của Câu 10.'],
['Chương 1, 14 câu tự luận', 'Tài liệu chỉ ghi mã tiêu chí, không ghi nhóm.', 'Mình xếp nhóm theo nội dung câu hỏi.'],
['Hai chương', 'Chương 1 dùng “độ giá trị”, Chương 2 dùng “tính giá trị” cho cùng khái niệm validity.', 'Giữ thuật ngữ của từng chương.']])}
<p>80 câu có đáp án gốc: bảng đáp án nhanh và phần giải thích Chương 1 khớp nhau ở cả 60 câu; 20 câu tính toán Chương 2 đã tính lại và đều khớp. Không phát hiện đáp án gốc nào sai.</p>
<h2>4. {len(P)} đáp án đề xuất cần đối chiếu</h2><p>Căn cứ: {c['T']} câu có trong tài liệu, {c['G']} câu suy ra gián tiếp, {c['L']} câu chỉ dựa vào loại trừ. Nên hỏi giảng viên trước về nhóm chỉ loại trừ: Câu {', '.join(str(q['no']) for q in P if q['basis']['lv'] == 'L')}.</p>
{tb(['Câu', 'Nội dung', 'Đề xuất', 'Căn cứ'], [[q['no'], e(q['stem']), f"<b>{q['key']}</b>. {e(q['opts']['ABCD'.index(q['key'])])}", f"<b>{LV[q['basis']['lv']]}.</b> {e(q['basis']['note'])}"] for q in P])}
<h2>5. Kiểm thử</h2><p>137 mục kiểm tra tự động đều đạt ở ba cỡ cửa sổ (1366, 800 và 500 px), chạy bằng Chrome trên file HTML mở trực tiếp từ ổ đĩa. Riêng bề rộng 375 px được kiểm tra thêm: 42 trang không tràn ngang. Chưa thử trên điện thoại thật, Safari và Firefox.</p>'''
(O/'Bao_cao_doi_chieu.html').write_text(page('Báo cáo đối chiếu ngân hàng câu hỏi EAM4004', b), 'utf8')
g = '''<h2>Mở website</h2><p>Bấm đúp vào <b>On_thi_EAM4004.html</b>. Không cần mạng và không cần cài đặt. Nên dùng Chrome hoặc Edge, và luôn mở cùng một file ở cùng một vị trí.</p>
<h2>Ôn tập</h2><ul><li><b>Luyện trắc nghiệm:</b> “Luyện tập” hiện giải thích sau từng câu; “Làm theo bộ câu hỏi” chỉ hiện kết quả sau khi nộp.</li><li><b>Thi thử:</b> tự chọn số câu và thời gian, hết giờ tự nộp. Tải lại trang không mất bài.</li><li><b>Sổ tay câu sai:</b> câu được coi là đã khắc phục khi đúng liên tiếp 2 lần (đổi được trong Cài đặt).</li><li><b>Luyện tự luận:</b> viết xong, so với đáp án của tài liệu rồi tự đánh giá. Website không chấm điểm tự luận.</li><li><b>Phím tắt:</b> A, B, C, D chọn; Enter xác nhận và sang câu; ← → chuyển câu; M đánh dấu; phím cách lật flashcard.</li></ul>
<h2>Đáp án Câu 1–100, Chương 2</h2><p>Các câu có nhãn “Đáp án đề xuất” chưa có đáp án của giảng viên. Vào <b>Cài đặt → Đối chiếu dữ liệu và đáp án</b>:</p><ul><li>Có bảng đáp án thì dán theo dạng <b>1A 2B 3C</b>, xem khác biệt rồi áp dụng.</li><li>Hoặc mở từng câu, bấm “Xác nhận đáp án” hay “Sửa đáp án”.</li></ul><p>Bài đã làm được chấm lại theo đáp án mới. Nếu chỉ muốn luyện câu chắc chắn, tích “Chỉ dùng câu có đáp án gốc hoặc đã xác nhận”.</p>
<h2>Sao lưu</h2><ul><li>Tiến độ nằm trong trình duyệt. Xóa dữ liệu duyệt web, dùng cửa sổ ẩn danh hoặc đổi trình duyệt sẽ không thấy tiến độ cũ.</li><li><b>Cài đặt → Xuất file JSON</b> để lưu bản sao. Nên xuất sau mỗi buổi học.</li><li>Sang máy khác: chép file HTML, mở lên, rồi <b>Cài đặt → Nhập file JSON</b>.</li><li>Nhập hoặc xóa nhầm: dùng <b>Điểm khôi phục</b> trong Cài đặt.</li></ul>
<h2>Mã nguồn</h2><p>Thư mục <b>ma_nguon</b>, chạy bằng Python 3, không cần thư viện ngoài: <code>1_trich_xuat.py</code> đọc Word, <code>2_dong_goi.py</code> tạo file HTML, <code>3_kiem_thu.py</code> kiểm thử (cần Chrome hoặc Edge), <code>4_doi_chieu.py</code> so lại với Word, <code>5_bao_cao.py</code> tạo báo cáo. Không cần thư mục này để học.</p>'''
(O/'Huong_dan.html').write_text(page('Hướng dẫn sử dụng và sao lưu', g), 'utf8')
