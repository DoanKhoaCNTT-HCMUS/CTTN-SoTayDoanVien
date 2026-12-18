export interface PdfTranscriptEntry {
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date: string;
  summary: string;
  content: string;
}

/**
 * Bản phiên âm chính xác toàn văn từ 2 PDF scan chính thức trong `knowledge-base/TN&TTTTLTLB/`:
 * - `199-QD-DTN.pdf` (13 trang)
 * - `273-TB-DTN.pdf` (17 trang)
 */
export const KB_PDF_TRANSCRIPTS: Record<string, PdfTranscriptEntry> = {
  "TN&TTTTLTLB/199-QD-DTN.pdf": {
    code: "199-QĐ/ĐTN",
    title:
      "Quy chế Danh hiệu Thanh niên tiên tiến làm theo lời Bác và Tập thể tiên tiến làm theo lời Bác Trường ĐH KHTN, ĐHQG-HCM nhiệm kỳ 2025 - 2027",
    category: "Danh hiệu và khen thưởng",
    issuer: "Ban Thường vụ Đoàn Trường ĐH Khoa học tự nhiên, ĐHQG-HCM",
    issued_date: "09/11/2026",
    summary:
      "Quyết định 199-QĐ/ĐTN (ký ngày 09/11/2026) ban hành Quy chế xét trao danh hiệu Thanh niên tiên tiến và Tập thể tiên tiến làm theo lời Bác tại Trường ĐH KHTN, ĐHQG-HCM: tiêu chuẩn chung (ĐRL từ 90 điểm trở lên, ĐTB học tập từ 7.0 trở lên), 11 lĩnh vực xét chọn, tiêu chuẩn tiêu biểu và quy trình 7 bước.",
    content: `QUYẾT ĐỊNH SỐ 199-QĐ/ĐTN NGÀY 09/11/2026
V/v ban hành Quy chế Danh hiệu “Thanh niên tiên tiến làm theo lời Bác” và Danh hiệu “Tập thể tiên tiến làm theo lời Bác” Trường Đại học Khoa học tự nhiên, ĐHQG-HCM nhiệm kỳ 2025 – 2027 (TM. Ban Thường vụ Đoàn Trường, Bí thư Huỳnh Tuấn Khương ký ban hành).

Chương I: Quy định chung (Điều 1 - Điều 6)
Điều 1. Tên gọi: Danh hiệu “Thanh niên tiên tiến làm theo lời Bác” và Danh hiệu “Tập thể tiên tiến làm theo lời Bác” Trường Đại học Khoa học tự nhiên, ĐHQG-HCM (cụ thể hóa Kết luận số 01-KL/TW và Chỉ thị 07-CT/TW ngày 13/7/2026 của Bộ Chính trị).
Điều 2. Đối tượng xét trao:
- Cá nhân: Cán bộ, giảng viên trẻ có tuổi đời dưới 35 tuổi; Sinh viên hiện là Đoàn viên, thanh niên đang học tập và sinh hoạt Đoàn tại Trường Đại học Khoa học tự nhiên, ĐHQG-HCM.
- Tập thể: Các Chi Đoàn cơ sở, Đoàn cơ sở, Chi Đoàn, Câu lạc bộ - Đội - Nhóm trực thuộc Đoàn Trường và trực thuộc các Đoàn cơ sở.
Điều 3. Hội đồng xét trao:
- Chủ tịch Hội đồng: Bí thư Đoàn Trường.
- Phó Chủ tịch Hội đồng: Ủy viên Ban Thường vụ Đoàn Trường phụ trách mảng Tuyên giáo.
- Thư ký Hội đồng: Đại diện Ban Tuyên giáo Đoàn Trường.
- Các Ủy viên: Các Ủy viên Ban Thường vụ Đoàn Trường, Bí thư các Đoàn cơ sở, Chủ nhiệm các CLB trực thuộc Đoàn Trường.
Điều 4 - Điều 6. Số lượng, thời gian và hình thức trao thưởng:
- Danh hiệu được công bố định kỳ 01 lần/năm; việc xét chọn hoàn tất trước ngày 15/3 hằng năm và tổ chức lễ tuyên dương vào dịp kỷ niệm Ngày thành lập Đoàn TNCS Hồ Chí Minh 26/3.
- Cá nhân và tập thể đạt Danh hiệu “Thanh niên tiên tiến làm theo lời Bác” / “Tập thể tiên tiến làm theo lời Bác” tiêu biểu được đề nghị trao Giấy khen của Hiệu trưởng Trường ĐH KHTN, ĐHQG-HCM.

Chương II: Tiêu chuẩn xét chọn (Điều 7 - Điều 9)
Điều 7. Tiêu chuẩn chung
1. Đối với cá nhân:
- Được Ban Chấp hành Đoàn cơ sở giới thiệu xét chọn; kết quả phân tích chất lượng Đoàn viên năm học gần nhất đạt mức Hoàn thành Xuất sắc nhiệm vụ trở lên.
- Có ít nhất 01 phần việc làm thiết thực trong học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh gắn với chuyên môn hoặc công tác Đoàn.
1.1. Đối với Sinh viên:
- Điểm rèn luyện (ĐRL) năm học gần nhất đạt từ 90 điểm trở lên.
- Điểm trung bình học tập (ĐTB) năm học gần nhất đạt từ 7.0 trở lên (trường hợp học kỳ gần nhất chưa có điểm chính thức thì xét đến học kỳ liền kề trước đó).
1.2. Đối với Cán bộ, giáo viên, giảng viên trẻ:
- Tuổi đời dưới 35 tuổi, có thời gian công tác tại đơn vị từ 12 tháng trở lên (hoặc sinh hoạt Đoàn tại trường từ 12 tháng trở lên), kết quả phân loại viên chức/người lao động đạt từ Hoàn thành Tốt nhiệm vụ trở lên.
2. Đối với tập thể:
- Được Ban Chấp hành Đoàn cơ sở giới thiệu; kết quả phân loại tổ chức Đoàn đạt từ Hoàn thành Tốt nhiệm vụ trở lên.
- Đạt ít nhất 01 Giấy khen của Ban Chấp hành Đoàn Trường trở lên.
- Có công trình, phần việc thanh niên thiết thực học tập và làm theo lời Bác.

Điều 8. Tiêu chuẩn riêng (mỗi cá nhân chỉ đăng ký xét ở 01 lĩnh vực/đối tượng; mốc thời gian tính thành tích từ ngày 01/01 đến 31/12 của năm xét trao)
1.1. Lĩnh vực Học tập - Sáng tạo - Nghiên cứu khoa học (đạt ít nhất 01 trong 03 tiêu chí):
- Đạt giải Học sinh giỏi / Olympic toàn quốc, giải thưởng Ý tưởng sáng tạo hoặc Sinh viên Nghiên cứu khoa học (NCKH) từ cấp Trường trở lên.
- Đạt giải tại các cuộc thi học thuật từ cấp Khoa trở lên.
- Có ít nhất 01 bài báo khoa học hoặc công trình NCKH được đăng trên báo, tạp chí, kỷ yếu hội nghị khoa học từ cấp Trường trở lên.
1.2. Lĩnh vực Văn hóa văn nghệ - Thể dục thể thao:
- Có Giấy khen của Đoàn Trường hoặc Hội Sinh viên Trường trở lên về lĩnh vực văn hóa văn nghệ - TDTT và đóng góp tích cực cho phong trào từ cấp Chi Đoàn / Chi Hội trở lên.
1.3. Lĩnh vực Tình nguyện cộng đồng:
- Có Giấy khen của Ban Chấp hành Đoàn Trường hoặc Hội Sinh viên Trường trở lên; tham gia tích cực hoạt động phong trào từ cấp Chi Đoàn / Chi Hội trở lên.
- Tham gia ít nhất 01 chiến dịch tình nguyện trọng điểm (Hoa phượng đỏ, Tiếp sức mùa thi, Mùa hè xanh, Xuân tình nguyện...) và tích lũy tối thiểu 05 ngày tình nguyện trong năm học gần nhất.
1.4. Lĩnh vực Hội nhập (đạt ít nhất 01 trong 04 tiêu chí):
- Có chứng chỉ Ngoại ngữ đạt trình độ từ bậc 3/6 trở lên theo Thông tư 01/2014/TT-BGDĐT và Quy định 170/QĐ-ĐHQG.
- Tham gia giao lưu hoặc trại hè quốc tế từ cấp Khoa trở lên.
- Tham gia tổ chức, phục vụ từ 02 chương trình đón tiếp đoàn quốc tế trở lên.
- Đạt giải cuộc thi học thuật hoặc văn hóa văn nghệ được tổ chức hoàn toàn bằng ngoại ngữ.
1.5. Lĩnh vực Vượt khó:
- Có hoàn cảnh gia đình đặc biệt khó khăn nhưng nỗ lực vươn lên học tập tốt; từng được nhận học bổng Nghị lực VNU Will Run, Thắp sáng ước mơ, Nguyễn Điền - Bùi Minh Trực, Bạn giúp bạn hoặc các học bổng khuyến khích học tập cấp Trường trở lên.
1.6. Đối tượng Cán bộ Đoàn:
- Là Ủy viên Ban Chấp hành Chi Đoàn hoặc Ban Chủ nhiệm CLB trực thuộc Đoàn cơ sở trở lên; kết quả phân tích chất lượng Đoàn viên đạt Hoàn thành Xuất sắc nhiệm vụ; tổ chức Đoàn trực thuộc đạt Hoàn thành Tốt nhiệm vụ trở lên; tích cực thực hiện phong trào “Giỏi chuyên môn - Vững nghiệp vụ - Chuẩn tác phong”; có Giấy khen của Ban Chấp hành Đoàn Trường trở lên.
1.7 - 1.11. Các nhóm lĩnh vực/đối tượng khác:
- 1.7 Cán bộ Hội Sinh viên; 1.8 Đảng viên trẻ; 1.9 Cán bộ trẻ; 1.10 Giáo viên, Giảng viên trẻ; 1.11 Cá nhân có thành tích đặc biệt xuất sắc mang lại uy tín cho Trường.
2. Tập thể tiên tiến làm theo lời Bác:
- Có mô hình, giải pháp sáng tạo hiệu quả; thực hiện tốt cuộc vận động “Mỗi ngày một tin tốt, mỗi tuần một câu chuyện đẹp”; triển khai nghiêm túc chương trình Rèn luyện Đoàn viên và có ít nhất 01 cá nhân được giới thiệu xét chọn Danh hiệu Thanh niên tiên tiến làm theo lời Bác.

Điều 9. Tiêu chuẩn Danh hiệu tiêu biểu
1. Đương nhiên đạt danh hiệu tiêu biểu:
- Cá nhân đạt các giải thưởng cấp Thành phố và Trung ương: Công dân trẻ tiêu biểu TP.HCM, Gương mặt trẻ tiêu biểu Việt Nam, Nhà giáo trẻ tiêu biểu cấp Trung ương, Giải thưởng Quả cầu vàng, Nữ sinh viên tiêu biểu lĩnh vực Khoa học và Công nghệ, Giải thưởng Sao Tháng Giêng, Sinh viên 5 tốt cấp Trung ương.
2. Xét chọn danh hiệu tiêu biểu (01 cá nhân tiêu biểu/lĩnh vực; riêng lĩnh vực Học tập - Sáng tạo - NCKH trao tối đa 02 gương gồm 01 sinh viên và 01 cán bộ/giảng viên trẻ):
- Sinh viên đạt điểm trung bình tích lũy từ 7.5/10.0 trở lên (không nợ môn, điểm rèn luyện đạt loại Xuất sắc); riêng lĩnh vực Học tập - Sáng tạo - NCKH yêu cầu điểm trung bình tích lũy từ 8.0/10.0 trở lên.
- Đối với lĩnh vực Tình nguyện cộng đồng tiêu biểu: cần có Bằng khen của Thành Đoàn TP.HCM hoặc Hội Sinh viên Thành phố trở lên và tham gia từ 20 ngày tình nguyện trở lên.
- Tập thể tiêu biểu (tối đa 02 tập thể/đợt xét): Chi Đoàn đạt Hoàn thành Xuất sắc nhiệm vụ và có Giấy khen Đoàn Trường trở lên; Đoàn cơ sở đạt Hoàn thành Tốt nhiệm vụ trở lên và có Giấy khen Ban Cán sự Đoàn ĐHQG-HCM trở lên.

Chương III: Quy trình xét chọn, thu hồi và hiệu lực (Điều 10 - Điều 13)
Điều 10. Quy trình thực hiện gồm 7 bước:
1. Đoàn Trường ban hành Thông báo triển khai và Phụ lục yêu cầu minh chứng.
2. Cá nhân/Tập thể nộp hồ sơ minh chứng trực tuyến và qua Đoàn cơ sở.
3. Đoàn cơ sở rà soát, hiệp thương giới thiệu và nộp công văn đề cử tiêu biểu.
4. Thẩm định hồ sơ vòng 1 (chấm chéo giữa các Đoàn cơ sở và Ban Tuyên giáo thẩm định).
5. Cá nhân/Tập thể có hồ sơ loại B bổ sung minh chứng theo thông báo, sau đó thẩm định vòng 2.
6. Họp Hội đồng xét trao cấp Trường thống nhất danh sách công nhận và đề xuất tiêu biểu.
7. Công bố kết quả, trình Hiệu trưởng khen thưởng và tổ chức Lễ tuyên dương dịp 26/3.
Điều 11 - Điều 13: Quy định thu hồi danh hiệu nếu phát hiện kê khai không trung thực hoặc vi phạm kỷ luật nghiêm trọng; Quy chế có hiệu lực thi hành từ ngày ký 09/11/2026.`,
  },

  "TN&TTTTLTLB/273-TB-DTN.pdf": {
    code: "273-TB/ĐTN",
    title:
      "Thông báo triển khai xét chọn Danh hiệu Thanh niên tiên tiến làm theo lời Bác và Tập thể tiên tiến làm theo lời Bác Trường ĐH KHTN năm 2026",
    category: "Danh hiệu và khen thưởng",
    issuer: "Ban Thường vụ Đoàn Trường ĐH Khoa học tự nhiên, ĐHQG-HCM",
    issued_date: "09/11/2026",
    summary:
      "Thông báo 273-TB/ĐTN (ngày 09/11/2026) triển khai xét chọn danh hiệu năm 2026: cổng nộp hồ sơ khenthuong.hoisinhvienhcmus.io.vn đến hết 17/01/2027, nộp công văn đề xuất tiêu biểu tại Phòng F.108 trước 31/01/2027, cán bộ phụ trách Đ/c Huỳnh Khang và Phụ lục yêu cầu minh chứng.",
    content: `THÔNG BÁO SỐ 273-TB/ĐTN NGÀY 09/11/2026
V/v triển khai xét chọn Danh hiệu “Thanh niên tiên tiến làm theo lời Bác” và “Tập thể tiên tiến làm theo lời Bác” Trường Đại học Khoa học tự nhiên, ĐHQG-HCM năm 2026 (TM. Ban Thường vụ Đoàn Trường, Bí thư Huỳnh Tuấn Khương ký ban hành).

Phần I: Mốc thời gian, cổng đăng ký và địa điểm nộp hồ sơ năm 2026
1. Thời gian tính thành tích xét chọn: từ ngày 01/01/2026 đến ngày 31/12/2026.
2. Đăng ký trực tuyến và Đoàn cơ sở duyệt hồ sơ trên hệ thống:
- Từ ngày 01/12/2026 đến hết ngày 17/01/2027 tại Cổng thông tin khen thưởng: khenthuong.hoisinhvienhcmus.io.vn.
3. Thẩm định hồ sơ lần 1:
- Từ ngày 18/01/2027 đến 24/01/2027 (Đợt 1 các Đoàn cơ sở chấm chéo lẫn nhau; Đợt 2 Ban Tuyên giáo Đoàn Trường thẩm định).
4. Bổ sung minh chứng đối với các hồ sơ đạt loại B (cần hoàn thiện minh chứng):
- Từ ngày 25/01/2027 đến 27/01/2027.
5. Thẩm định hồ sơ lần 2:
- Từ ngày 28/01/2027 đến 31/01/2027.
6. Nộp công văn đề xuất danh hiệu tiêu biểu của Đoàn cơ sở:
- Đoàn cơ sở nộp công văn đề xuất cá nhân/tập thể tiêu biểu trực tiếp tại Văn phòng Đoàn Trường Cơ sở 1 (Phòng F.108) và cập nhật lên Cổng thông tin trước ngày 31/01/2027.
7. Họp Hội đồng xét trao và công bố kết quả:
- Họp Hội đồng: từ ngày 03/02/2027 đến 05/02/2027.
- Dự kiến công bố kết quả chính thức: tháng 02/2027; Lễ tuyên dương tổ chức vào dịp tháng 3/2027.
8. Đầu mối liên hệ, thu nhận hồ sơ và giải đáp thắc mắc:
- Đồng chí Huỳnh Khang – Phó Trưởng Ban Tuyên giáo Đoàn Trường ĐH Khoa học tự nhiên, ĐHQG-HCM.

Phần II: Phụ lục Yêu cầu minh chứng hồ sơ xét chọn năm 2026
1. Minh chứng tiêu chuẩn chung đối với Sinh viên:
- Bản scan PDF Bảng điểm học tập năm học gần nhất (hoặc học kỳ liền kề nếu chưa có điểm học kỳ mới) có dấu xác nhận của Phòng Đào tạo (hoặc xuất từ cổng thông tin đào tạo theo hướng dẫn), chứng minh ĐTB từ 7.0 trở lên (hoặc ĐTB tích lũy từ 7.5 / 8.0 trở lên nếu xét tiêu biểu).
- Bản scan PDF Bảng điểm rèn luyện (ĐRL) có xác nhận của Phòng Công tác Sinh viên (Phòng CTSV), chứng minh đạt từ 90 điểm trở lên.
- Xác nhận kết quả phân tích chất lượng Đoàn viên năm học gần nhất đạt Hoàn thành Xuất sắc nhiệm vụ trở lên của Ban Chấp hành Đoàn cơ sở.
- Bản mô tả ít nhất 01 phần việc thiết thực học tập và làm theo lời Bác kèm minh chứng hình ảnh, bài viết hoặc xác nhận đơn vị.
2. Minh chứng tiêu chuẩn riêng theo từng lĩnh vực:
- Tất cả Quyết định khen thưởng, Bằng khen, Giấy khen, Giấy chứng nhận tham gia hoạt động phải là bản scan PDF rõ nét; trường hợp văn bản có danh sách nhiều người phải tô vàng (highlight) đúng họ tên cá nhân đăng ký để Hội đồng đối chiếu.
- Đối với lĩnh vực Tình nguyện cộng đồng: nộp kèm giấy chứng nhận số ngày tình nguyện (tối thiểu 05 ngày cho danh hiệu thường; từ 20 ngày trở lên cho danh hiệu tiêu biểu) và giấy xác nhận tham gia chiến dịch tình nguyện trọng điểm.
- Đối với lĩnh vực Hội nhập: nộp bản scan chứng chỉ ngoại ngữ còn hiệu lực (bậc 3/6 trở lên theo Thông tư 01/2014/TT-BGDĐT và QĐ 170/QĐ-ĐHQG) hoặc giấy xác nhận giải thưởng/chương trình giao lưu quốc tế.
3. Quy cách kê khai thông tin trên hệ thống trực tuyến:
- Mỗi tiêu chí và phần mô tả thành tích cá nhân, phần việc làm theo lời Bác phải viết cô đọng, đúng trọng tâm, tuân thủ giới hạn độ dài từ 100 chữ đến tối đa 200 chữ cho từng ô khai hồ sơ trên hệ thống khenthuong.hoisinhvienhcmus.io.vn.`,
  },
};
