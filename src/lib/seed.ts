import { formatVnDate, getRawDb, type SqliteDatabase } from "./db";
import { hashPassword } from "./auth";
import { syncDocumentToRag } from "./rag";
import { syncKnowledgeBaseFromDisk } from "./kb-importer";

interface SeedDoc {
  code: string;
  title: string;
  category: string;
  issuer: string;
  issued_date: string;
  summary: string;
  content: string;
  status: "approved" | "pending" | "draft";
  file_size: string;
  download_count: number;
  view_count: number;
  created_by: string;
  approved_by: string | null;
}

const SEED_DOCUMENTS: SeedDoc[] = [
  {
    code: "12-HD/ĐTN",
    title: "Hướng dẫn tổ chức Đại hội Chi đoàn nhiệm kỳ 2026 - 2027",
    category: "Nghiệp vụ công tác Đoàn",
    issuer: "Ban Chấp hành Đoàn trường ĐH KHTN, VNU-HCM",
    issued_date: "14/12/2026",
    summary:
      "Quy định quy trình 5 bước tổ chức Đại hội Chi đoàn, hồ sơ trình duyệt nhân sự Ban Chấp hành khóa mới và thời hạn nộp biên bản chuẩn y.",
    content: `Phần I: Mục đích và nguyên tắc tổ chức Đại hội Chi đoàn
Đại hội Chi đoàn nhiệm kỳ 2026 - 2027 là đợt sinh hoạt chính trị sâu rộng nhằm đánh giá kết quả công tác Đoàn và phong trào thanh niên nhiệm kỳ vừa qua, đề ra phương hướng nhiệm vụ mới và bầu Ban Chấp hành Chi đoàn đủ năng lực, phẩm chất.

Bước 1: Xây dựng dự thảo văn kiện và báo cáo tổng kết
Ban Chấp hành Chi đoàn đương nhiệm tổng hợp số liệu rèn luyện đoàn viên, kết quả phong trào Thanh niên tiên tiến làm theo lời Bác, hoạt động tình nguyện và dự thảo nghị quyết nhiệm kỳ mới.

Bước 2: Hiệp thương nhân sự Ban Chấp hành khóa mới
Lập danh sách ứng cử viên Ban Chấp hành Chi đoàn (từ 3 đến 5 đồng chí tùy quy mô Chi đoàn), đảm bảo tiêu chuẩn phẩm chất đạo đức, kết quả học tập và uy tín trong tập thể sinh viên.

Bước 3: Trình duyệt hồ sơ lên Đoàn Khoa CNTT
Chi đoàn nộp đầy đủ hồ sơ xin tổ chức Đại hội (Dự thảo báo cáo, Đề án nhân sự, Danh sách triệu tập, Kịch bản điều hành) về Văn phòng Đoàn Khoa Công nghệ Thông tin trước ngày tổ chức ít nhất 07 ngày làm việc.

Bước 4: Tổ chức Đại hội và bầu cử chính thức
Thực hiện nghiêm túc nghi thức chào cờ (Quốc ca, Đoàn ca), thông qua báo cáo tổng kết, thảo luận chỉ tiêu nhiệm kỳ mới và tiến hành bỏ phiếu kín bầu Ban Chấp hành theo nguyên tắc tập trung dân chủ.

Bước 5: Nộp biên bản và đề nghị chuẩn y kết quả
Hoàn tất biên bản Đại hội, biên bản kiểm phiếu và công văn đề nghị chuẩn y Ban Chấp hành Chi đoàn gửi về Văn phòng Đoàn Khoa CNTT trong vòng 03 ngày làm việc sau khi kết thúc Đại hội.`,
    status: "approved",
    file_size: "1.2 MB PDF",
    download_count: 456,
    view_count: 890,
    created_by: "Lương Trung Kiên",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "88-QĐ/ĐTN",
    title: "Quy định đánh giá chất lượng đoàn viên và xếp loại chi đoàn",
    category: "Nghiệp vụ công tác Đoàn",
    issuer: "Ban Thường vụ Đoàn TNCS Hồ Chí Minh ĐHQG-HCM",
    issued_date: "10/12/2026",
    summary:
      "Khung tiêu chí chấm điểm thi đua Chi đoàn theo thang điểm 100 và quy định 4 mức xếp loại chất lượng Đoàn viên cuối năm học.",
    content: `Điều 1: Nguyên tắc đánh giá xếp loại Đoàn viên
Việc đánh giá chất lượng Đoàn viên được thực hiện định kỳ vào cuối năm học trên cơ sở tự đánh giá của Đoàn viên, nhận xét của Chi đoàn và xác nhận của Đoàn Khoa.

Điều 2: Các mức xếp loại chất lượng Đoàn viên
1. Đoàn viên Xuất sắc: Hoàn thành tốt nghĩa vụ Đoàn viên, điểm rèn luyện đạt từ 85 điểm trở lên, tích cực tham gia ít nhất 02 hoạt động tình nguyện hoặc phong trào cấp Khoa/Trường, đóng đoàn phí đầy đủ.
2. Đoàn viên Khá: Hoàn thành nghĩa vụ Đoàn viên, tham gia sinh hoạt Chi đoàn đầy đủ, không vi phạm quy chế học tập và rèn luyện.
3. Đoàn viên Trung bình: Tham gia sinh hoạt Chi đoàn chưa đều hoặc còn hạn chế trong việc đóng góp phong trào chung.
4. Đoàn viên Yếu kém: Không tham gia sinh hoạt Chi đoàn quá 03 kỳ liên tiếp không có lý do chính đáng hoặc vi phạm kỷ luật của Nhà trường, của Đoàn.

Điều 3: Xếp loại Chi đoàn theo thang điểm 100
Chi đoàn được chấm điểm theo 4 nhóm tiêu chí: Công tác giáo dục chính trị tư tưởng (25 điểm), Phong trào hành động cách mạng (30 điểm), Công tác xây dựng Chi đoàn (25 điểm), và Thực hiện chế độ thông tin báo cáo – đoàn phí (20 điểm). Đạt từ 85 điểm trở lên và không có Đoàn viên vi phạm kỷ luật nghiêm trọng được xét công nhận Chi đoàn Vững mạnh.`,
    status: "approved",
    file_size: "940 KB PDF",
    download_count: 342,
    view_count: 710,
    created_by: "Văn Quốc Thịnh",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "04-KH/ĐCNT",
    title: "Kế hoạch tổ chức chiến dịch Mùa hè xanh năm 2027",
    category: "Văn bản hướng dẫn",
    issuer: "Đoàn Thanh niên - Hội Sinh viên Khoa CNTT",
    issued_date: "05/12/2026",
    summary:
      "Kế hoạch triển khai các đội hình tình nguyện chuyên ngành CNTT tại mặt trận TP.HCM và tỉnh Long An hè 2027.",
    content: `Phần I: Thời gian và địa bàn chiến dịch Mùa hè xanh 2027
Chiến dịch tình nguyện Mùa hè xanh Khoa Công nghệ Thông tin năm 2027 dự kiến diễn ra từ ngày 05/07/2027 đến ngày 02/08/2027 tại 02 mặt trận chính: Mặt trận thường trực huyện Đức Hòa - tỉnh Long An và Mặt trận thành phố Hồ Chí Minh (các quận nội thành và khu vực Thủ Đức).

Phần II: Các đội hình chuyên môn
1. Đội hình Chuyển đổi số cộng đồng: Hỗ trợ tập huấn tin học, cài đặt dịch vụ công trực tuyến cho thanh niên và người dân địa phương.
2. Đội hình Sửa chữa và phổ cập máy tính: Bảo trì phòng máy tính cho các trường tiểu học, trung học cơ sở vùng khó khăn.
3. Đội hình Truyền thông và Hậu cần chiến dịch: Ghi nhận tư liệu, sản xuất ấn phẩm truyền thông và điều phối nguồn lực.

Phần III: Quy trình đăng ký tham gia
Sinh viên, Đoàn viên đăng ký trực tuyến qua cổng thông tin Đoàn Khoa từ tháng 04/2027, tham gia vòng phỏng vấn xét chọn chiến sĩ và hoàn thành khóa tập huấn kỹ năng an toàn tình nguyện trước ngày xuất quân.`,
    status: "approved",
    file_size: "1.5 MB PDF",
    download_count: 512,
    view_count: 1120,
    created_by: "Nguyễn Xuân Huy",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "01-HD/TWĐTN",
    title: "Hướng dẫn thực hiện Điều lệ Đoàn TNCS Hồ Chí Minh khóa XII",
    category: "Điều lệ và hướng dẫn thực hiện Điều lệ Đoàn",
    issuer: "Trung ương Đoàn - Ban Bí thư",
    issued_date: "10/11/2026",
    summary:
      "Hướng dẫn chi tiết về quyền hạn, nhiệm vụ của Đoàn viên, nguyên tắc sinh hoạt Chi đoàn và độ tuổi sinh hoạt Đoàn.",
    content: `Điều 2: Quyền của Đoàn viên
Đoàn viên TNCS Hồ Chí Minh có 04 nhóm quyền cơ bản sau:
1. Yêu cầu tổ chức Đoàn đại diện, bảo vệ quyền và lợi ích hợp pháp, chính đáng của mình trước nhà trường và pháp luật.
2. Ứng cử, đề cử và bầu cử vào cơ quan lãnh đạo các cấp của Đoàn (Ban Chấp hành Chi đoàn, Đoàn Khoa, Đoàn Trường).
3. Được thông tin, thảo luận, chất vấn, phê bình, biểu quyết và bảo lưu ý kiến về công việc của tổ chức Đoàn; tham gia các hoạt động phong trào, học bổng, danh hiệu do Đoàn tổ chức.
4. Được bồi dưỡng, giúp đỡ, tạo điều kiện phát triển về chính trị, chuyên môn, nghề nghiệp và được xem xét giới thiệu kết nạp Đảng Cộng sản Việt Nam nếu đạt danh hiệu Đoàn viên ưu tú.

Điều 3: Nhiệm vụ và nghĩa vụ của Đoàn viên
Đoàn viên có 04 nhiệm vụ chính:
1. Luôn phấn đấu vì lý tưởng của Đảng và Bác Hồ; tích cực học tập, lao động rèn luyện, tham gia các hoạt động xã hội, xây dựng và bảo vệ Tổ quốc.
2. Gương mẫu chấp hành và vận động thanh thiếu nhi thực hiện đường lối, chủ trương của Đảng, chính sách, pháp luật của Nhà nước và nội quy nhà trường.
3. Tham gia sinh hoạt Đoàn, đóng đoàn phí đúng quy định (2.000 đồng/tháng đối với sinh viên); giữ gìn và nâng cao uy tín của tổ chức Đoàn.
4. Liên hệ mật thiết với thanh niên, tích cực xây dựng Hội Liên hiệp Thanh niên Việt Nam, Hội Sinh viên Việt Nam và phụ trách Đội Thiếu niên Tiền phong Hồ Chí Minh.`,
    status: "approved",
    file_size: "2.4 MB PDF",
    download_count: 980,
    view_count: 2340,
    created_by: "Lương Trung Kiên",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "15-HD/BTC",
    title: "Hướng dẫn quy trình thu, nộp và sử dụng Đoàn phí giai đoạn 2026-2027",
    category: "Đoàn phí và quản lý Đoàn viên",
    issuer: "Ban Tài chính Trung ương Đoàn",
    issued_date: "14/09/2026",
    summary:
      "Quy định chính thức mức đóng đoàn phí hàng tháng của Đoàn viên là học sinh, sinh viên (2.000 đồng/tháng), kỳ hạn thu và chứng từ quyết toán.",
    content: `Phần I: Đối tượng và trách nhiệm đóng đoàn phí
Tất cả Đoàn viên đang sinh hoạt tại các cơ sở Đoàn trực thuộc Đoàn Trường Đại học Khoa học Tự nhiên ĐHQG-HCM đều có nghĩa vụ đóng đoàn phí đầy đủ theo đúng định kỳ.

Phần II: Mức đóng đoàn phí đối với đoàn viên là học sinh, sinh viên
Mức đóng đoàn phí hàng tháng đối với đoàn viên là học sinh, sinh viên đang theo học tại các cơ sở giáo dục đại học, cao đẳng không hưởng lương là 2.000 đồng/tháng (tương đương 24.000 đồng/năm học 12 tháng).
Đoàn viên có thể đóng theo từng học kỳ (10.000 đồng cho học kỳ 1 gồm 5 tháng và 14.000 đồng cho phần còn lại của năm học) hoặc đóng trọn gói 24.000 đồng vào đầu năm học thông qua Bí thư Chi đoàn.

Phần III: Thời hạn nộp đoàn phí
1. Học kỳ 1: Chi đoàn thu và hoàn tất nộp về Văn phòng Đoàn Khoa trước ngày 30/11 hàng năm.
2. Học kỳ 2: Chi đoàn hoàn tất rà soát đoàn viên mới kết nạp, chuyển sinh hoạt và quyết toán đoàn phí cả năm trước ngày 30/04 hàng năm.
Khi thu đoàn phí, Thủ quỹ Chi đoàn phải lập danh sách ký nhận và cập nhật trạng thái lên hệ thống quản lý đoàn viên điện tử.`,
    status: "approved",
    file_size: "680 KB PDF",
    download_count: 745,
    view_count: 1650,
    created_by: "Nguyễn Thị Diễm Thúy",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "09-QC/ĐCNT",
    title: "Quy chế quản lý tài chính Chi đoàn cơ sở",
    category: "Đoàn phí và quản lý Đoàn viên",
    issuer: "Đoàn TN Khoa CNTT ĐH KHTN",
    issued_date: "18/09/2026",
    summary:
      "Quy định tỷ lệ phân bổ đoàn phí giữa quỹ hoạt động tại Chi đoàn cơ sở và Đoàn Khoa, nguyên tắc thu chi công khai minh bạch.",
    content: `Điều 4: Nguyên tắc trích giữ lại quỹ hoạt động tại Chi đoàn và nộp lên Đoàn cấp trên
Khoản kinh phí thu từ đoàn phí hàng tháng được phân bổ theo tỷ lệ quy định giữa Đoàn cấp trên và quỹ hoạt động của Chi đoàn cơ sở nhằm phục vụ công tác tổ chức phong trào:
1. Chi đoàn cơ sở được trích giữ lại 2/3 (tương đương 66,7%) tổng số đoàn phí thu được để làm quỹ sinh hoạt Chi đoàn, thăm hỏi đoàn viên ốm đau, mua sắm văn phòng phẩm và tổ chức chuyên đề tại lớp.
2. Phần còn lại là 1/3 (tương đương 33,3%) tổng số đoàn phí được Chi đoàn nộp lên Đoàn Khoa Công nghệ Thông tin để tổng hợp nộp về Đoàn Trường theo phân cấp tài chính.

Điều 5: Công khai và quyết toán tài chính Chi đoàn
Ban Chấp hành Chi đoàn có trách nhiệm báo cáo công khai thu - chi quỹ Chi đoàn định kỳ 01 lần/học kỳ trước toàn thể Đoàn viên tại buổi sinh hoạt Chi đoàn hoặc Đại hội Chi đoàn.`,
    status: "approved",
    file_size: "520 KB PDF",
    download_count: 410,
    view_count: 830,
    created_by: "Nguyễn Thị Diễm Thúy",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "22-HD/ĐTN",
    title: "Tiêu chuẩn và quy trình xét chọn danh hiệu Thanh niên tiên tiến làm theo lời Bác cấp Trường ĐH KHTN, ĐHQG-HCM năm 2026",
    category: "Danh hiệu và khen thưởng",
    issuer: "Ban Thường vụ Đoàn Trường ĐH KHTN, ĐHQG-HCM",
    issued_date: "02/08/2026",
    summary:
      "Khung tiêu chuẩn xét chọn danh hiệu Thanh niên tiên tiến làm theo lời Bác và Tập thể tiên tiến làm theo lời Bác theo Chỉ thị 05-CT/TW tại Trường ĐH KHTN, ĐHQG-HCM.",
    content: `Phần I: Tổng quan và đối tượng xét chọn danh hiệu Thanh niên tiên tiến làm theo lời Bác
Danh hiệu "Thanh niên tiên tiến làm theo lời Bác" (và "Tập thể tiên tiến làm theo lời Bác") là danh hiệu cao quý cấp Trường do Đoàn TNCS Hồ Chí Minh Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM (HCMUS) xét chọn và tuyên dương hằng năm, cụ thể hóa Chỉ thị số 05-CT/TW về học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh.
Đối tượng xét chọn bao gồm đoàn viên, sinh viên và cán bộ, giảng viên trẻ (từ 35 tuổi trở xuống) đang học tập, công tác tại các cơ sở Đoàn trực thuộc Trường ĐH KHTN, cùng các tập thể Chi đoàn, Câu lạc bộ - Đội - Nhóm trực thuộc.

Phần II: 04 nhóm tiêu chuẩn xét chọn tại ĐH KHTN, ĐHQG-HCM
1. Đạo đức, lối sống và tư tưởng chính trị: Có lập trường tư tưởng vững vàng, phẩm chất đạo đức tốt, lối sống lành mạnh, trung thực, gương mẫu; hoàn thành chương trình tìm hiểu lý luận chính trị cho đoàn viên; có công trình, phần việc hoặc hành động cụ thể làm theo lời Bác gắn với chuyên môn và công tác Đoàn.
2. Học tập, chuyên môn và nghiên cứu khoa học: Đối với sinh viên, đạt kết quả học tập và điểm rèn luyện từ loại Khá/Giỏi trở lên theo năm học; tích cực tham gia nghiên cứu khoa học sinh viên (NCKH), hội thi học thuật, cuộc thi tay nghề hoặc có sáng kiến, mô hình hay trong học tập.
3. Công tác Đoàn và phong trào thanh niên: Tích cực, xung kích tình nguyện tham gia các hoạt động, chiến dịch lớn do Đoàn Thanh niên - Hội Sinh viên phát động (Mùa hè xanh, Xuân tình nguyện, Tiếp sức mùa thi, hoạt động cộng đồng); có uy tín và sức lan tỏa tích cực trong Chi đoàn, Khoa CNTT.
4. Thành tích tiêu biểu, nổi bật: Là gương điển hình đạt thành tích xuất sắc trong ít nhất một lĩnh vực như Học tập - Sáng tạo - NCKH, Văn hóa văn nghệ - Thể dục thể thao, Tình nguyện cộng đồng hoặc Cán bộ Đoàn - Hội xuất sắc.

Phần III: Quy trình xét chọn và tuyên dương
Bước 1 (Đề cử từ cơ sở): Chi đoàn và Đoàn Khoa CNTT tiến hành bình chọn, lập hồ sơ giới thiệu các cá nhân và tập thể tiêu biểu nhất gửi về Văn phòng Đoàn Trường.
Bước 2 (Thẩm định hồ sơ): Hội đồng xét chọn cấp Trường (Ban Thường vụ Đoàn Trường ĐH KHTN, ĐHQG-HCM) thẩm định hồ sơ và thành tích thực tế.
Bước 3 (Quyết định và Tuyên dương): Ban hành quyết định công nhận và tổ chức lễ tuyên dương trọng thể vào dịp Tháng Thanh niên kỷ niệm ngày thành lập Đoàn TNCS Hồ Chí Minh 26/03 hằng năm.`,
    status: "approved",
    file_size: "1.1 MB PDF",
    download_count: 1120,
    view_count: 2980,
    created_by: "Nguyễn Đoàn Như Ý",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "07-BM/ĐCNT",
    title: "Hệ thống biểu mẫu hồ sơ chuyển sinh hoạt Đoàn và phát triển Đoàn viên mới",
    category: "Biểu mẫu và hồ sơ",
    issuer: "Đoàn TN Khoa CNTT ĐH KHTN",
    issued_date: "15/07/2026",
    summary:
      "Hướng dẫn thủ tục chuyển sinh hoạt Đoàn đi/đến, tiếp nhận Sổ Đoàn viên và kích hoạt thẻ Đoàn điện tử trên ứng dụng Thanh niên Việt Nam.",
    content: `Phần I: Thủ tục chuyển sinh hoạt Đoàn đến Khoa CNTT (dành cho Tân sinh viên hoặc chuyển cơ sở)
Bước 1: Đoàn viên nhận Giấy giới thiệu chuyển sinh hoạt Đoàn (mẫu M01) và Sổ Đoàn viên đã có dấu xác nhận từ Đoàn trường THPT hoặc cơ sở Đoàn cũ.
Bước 2: Nộp trực tiếp Sổ Đoàn viên kèm Giấy giới thiệu về Văn phòng Đoàn Khoa Công nghệ Thông tin (hoặc thông qua Ban Chấp hành Chi đoàn lớp) trong vòng 30 ngày kể từ ngày nhập học.
Bước 3: Cập nhật thông tin chuyển sinh hoạt trên hệ thống Phần mềm Quản lý Nghiệp vụ Đoàn viên (doanvien.vn) để Đoàn Khoa phê duyệt tiếp nhận.

Phần II: Thủ tục chuyển sinh hoạt Đoàn đi (khi tốt nghiệp, chuyển trường hoặc đi làm)
Bước 1: Đoàn viên hoàn thành nghĩa vụ đóng đoàn phí đến hết thời điểm chuyển và không còn nợ hồ sơ tại Chi đoàn.
Bước 2: Làm đơn đề nghị chuyển sinh hoạt Đoàn gửi Bí thư Chi đoàn xác nhận và trình Văn phòng Đoàn Khoa ký Giấy giới thiệu chuyển sinh hoạt Đoàn (trả kết quả sau 02 ngày làm việc).
Bước 3: Nhận lại Sổ Đoàn viên bản gốc và Giấy giới thiệu để nộp tại đơn vị mới trong thời hạn tối đa 30 ngày.`,
    status: "approved",
    file_size: "890 KB PDF",
    download_count: 685,
    view_count: 1540,
    created_by: "Văn Quốc Thịnh",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "19-QĐ/TWĐTN",
    title: "Quy định chuẩn hóa hồ sơ Đoàn viên trên hệ thống số",
    category: "Đoàn phí và quản lý Đoàn viên",
    issuer: "Trung ương Đoàn TNCS Hồ Chí Minh",
    issued_date: "10/12/2026",
    summary:
      "Hướng dẫn đồng bộ dữ liệu Đoàn viên điện tử, cấp thẻ Đoàn viên số và xác thực thông tin định danh trên cổng nghiệp vụ Đoàn.",
    content: `Điều 1: Chuẩn hóa dữ liệu Đoàn viên số
Mỗi Đoàn viên tại Khoa Công nghệ Thông tin được cấp 01 mã định danh điện tử gắn với Mã số sinh viên và cập nhật đầy đủ các trường thông tin: Họ tên, ngày vào Đoàn, Chi đoàn sinh hoạt, trình độ chuyên môn và lịch sử rèn luyện.

Điều 2: Thẻ Đoàn điện tử
Sau khi hồ sơ Đoàn viên được duyệt chuyển đến trên hệ thống, Đoàn viên sử dụng Thẻ Đoàn điện tử tích hợp mã QR để điểm danh các buổi sinh hoạt Chi đoàn, tham gia hội thảo học thuật và ghi nhận ngày tình nguyện tự động.`,
    status: "approved",
    file_size: "2.1 MB PDF",
    download_count: 890,
    view_count: 1420,
    created_by: "Lương Trung Kiên",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "11-SH/ĐCNT",
    title: "Cẩm nang sinh hoạt Chi đoàn định kỳ 12 chủ đề năm học 2026-2027",
    category: "Nghiệp vụ công tác Đoàn",
    issuer: "Đoàn TN Khoa CNTT ĐH KHTN",
    issued_date: "01/11/2026",
    summary:
      "Bộ 12 kịch bản sinh hoạt Chi đoàn theo chủ điểm hàng tháng kết hợp trò chơi tương tác và chuyên đề kỹ năng nghề nghiệp CNTT.",
    content: `Mục 1: Nguyên tắc tổ chức sinh hoạt Chi đoàn định kỳ
Chi đoàn sinh hoạt định kỳ ít nhất 01 lần/tháng với hình thức linh hoạt (trực tiếp tại giảng đường hoặc kết hợp trực tuyến), đảm bảo nội dung chính trị, chuyên môn và gắn kết tập thể.

Mục 2: 12 chủ đề gợi ý năm học 2026-2027
- Tháng 9: Tự hào truyền thống KHTN & Định hướng tân sinh viên IT.
- Tháng 10: Thanh niên với học tập suốt đời và Nghiên cứu khoa học.
- Tháng 11: Tri ân Thầy Cô & Văn hóa ứng xử học đường.
- Tháng 12: Hành trình về nguồn & Giáo dục truyền thống lịch sử.
- Tháng 1 - 2: Xuân tình nguyện & Chia sẻ yêu thương.
- Tháng 3: Tháng Thanh niên & Khởi nghiệp đổi mới sáng tạo AI.
- Tháng 4: Chuyển đổi số trong công tác Đoàn & Rèn luyện đoàn viên.
- Tháng 5 - 8: Theo dấu chân Bác & Chiến dịch Mùa hè xanh.`,
    status: "approved",
    file_size: "1.6 MB PDF",
    download_count: 378,
    view_count: 690,
    created_by: "Nguyễn Xuân Huy",
    approved_by: "Lương Trung Kiên",
  },
  {
    code: "31-HD/ĐTN",
    title: "Hướng dẫn đánh giá điểm rèn luyện đoàn viên học kỳ 1",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Chấp hành Đoàn Trường ĐH KHTN",
    issued_date: "14/12/2026",
    summary:
      "Khung điểm đánh giá rèn luyện đoàn viên học kỳ 1 năm học 2026-2027, quy đổi minh chứng hoạt động Đoàn - Hội và thời hạn phản hồi.",
    content: `Phần I: Khung đánh giá xếp loại điểm rèn luyện đoàn viên
Điểm rèn luyện được chấm trên thang điểm 100 theo quy chế chung của Trường ĐH KHTN, phân thành các mức:
1. Từ 90 đến 100 điểm: Xếp loại Xuất sắc.
2. Từ 80 đến 89 điểm: Xếp loại Tốt.
3. Từ 65 đến 79 điểm: Xếp loại Khá.
4. Từ 50 đến 64 điểm: Xếp loại Trung bình.
5. Dưới 50 điểm: Xếp loại Yếu, Kém.

Phần II: Điểm cộng từ hoạt động Đoàn - Hội Khoa CNTT
Đoàn viên tham gia hoạt động cấp Chi đoàn được cộng từ 3 đến 5 điểm/hoạt động; tham gia đội hình tình nguyện, ban tổ chức sự kiện cấp Khoa được cộng từ 8 đến 15 điểm vào mục III (Ý thức tham gia hoạt động chính trị - xã hội).

Phần III: Quy trình tự đánh giá trên hệ thống
Sinh viên tự chấm điểm và tải minh chứng (giấy chứng nhận hoặc mã QR điểm danh) trước ngày 25/12/2026 để Ban Chấp hành Chi đoàn đối chiếu và trình Hội đồng đánh giá cấp Khoa duyệt.`,
    status: "pending",
    file_size: "850 KB PDF",
    download_count: 42,
    view_count: 230,
    created_by: "Văn Quốc Thịnh",
    approved_by: null,
  },
  {
    code: "02-KH/ĐCNT",
    title: "Kế hoạch tổ chức hoạt động Tháng Thanh niên 2027",
    category: "Văn bản hướng dẫn",
    issuer: "Ban Thường vụ Đoàn Khoa CNTT",
    issued_date: "05/12/2026",
    summary:
      "Dự thảo chuỗi hoạt động Tháng Thanh niên tháng 3/2027: Ngày hội Chuyển đổi số FIT, Giải chạy Sức trẻ Tự nhiên và Lễ kết nạp Đoàn viên mới.",
    content: `Phần I: Chủ đề Tháng Thanh niên 2027 (Dự thảo)
Chủ đề dự kiến: "Tuổi trẻ Khoa CNTT tiên phong chuyển đổi số vì cộng đồng".

Phần II: Các hoạt động trọng tâm dự kiến
1. Tuần 1 (01/03 - 08/03/2027): Lễ khởi động Tháng Thanh niên và Ngày hội hiến máu nhân đạo.
2. Tuần 2 (09/03 - 15/03/2027): Cuộc thi học thuật Hackathon ứng dụng AI phục vụ cộng đồng.
3. Tuần 3 (16/03 - 26/03/2027): Ngày Đoàn viên 26/03, Lễ kết nạp Đoàn viên mới tại Địa chỉ đỏ và tuyên dương Gương mặt trẻ Khoa CNTT.`,
    status: "draft",
    file_size: "3.0 MB PDF",
    download_count: 0,
    view_count: 12,
    created_by: "Nguyễn Đoàn Như Ý",
    approved_by: null,
  },
];

export function ensureSeeded(): void {
  if (globalThis.__sotaySeeded) return;
  const db = getRawDb();

  const userCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM users").get() as { cnt: number }
  ).cnt;

  if (userCount === 0) {
    const insertUser = db.prepare(
      `INSERT INTO users (email, student_id, full_name, branch_name, role, position_title, password_hash, avatar_url)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertUser.run(
      "an.nguyen@student.hcmus.edu.vn",
      "24120001",
      "Nguyễn Văn An",
      "Chi đoàn KTTT2024",
      "member",
      "Đoàn viên",
      hashPassword("doanvien2026"),
      "/images/avatar-default.png"
    );
    insertUser.run(
      "thinh.van@fit.hcmus.edu.vn",
      "22120315",
      "Văn Quốc Thịnh",
      "Ban Chấp hành Đoàn Khoa CNTT",
      "branch_officer",
      "Phó Bí thư · Phó ban Điều hành",
      hashPassword("canbo2026"),
      "/images/avatar-default.png"
    );
    insertUser.run(
      "kien.luong@fit.hcmus.edu.vn",
      "21120108",
      "Lương Trung Kiên",
      "Ban Chấp hành Đoàn Khoa CNTT",
      "admin",
      "Bí thư Đoàn Khoa · Trưởng ban Điều hành",
      hashPassword("admin2026"),
      "/images/avatar-default.png"
    );
  }

  const docCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM documents").get() as { cnt: number }
  ).cnt;

  if (docCount === 0) {
    const insertDoc = db.prepare(
      `INSERT INTO documents (
        code, title, category, issuer, issued_date, summary, content,
        status, rag_indexed, file_size, download_count, view_count,
        created_by, approved_by, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`
    );

    for (const d of SEED_DOCUMENTS) {
      const res = insertDoc.run(
        d.code,
        d.title,
        d.category,
        d.issuer,
        d.issued_date,
        d.summary,
        d.content,
        d.status,
        d.file_size,
        d.download_count,
        d.view_count,
        d.created_by,
        d.approved_by,
        d.issued_date
      );
      if (d.status === "approved") {
        syncDocumentToRag(db, Number(res.lastInsertRowid));
      }
    }
  }

  const sessionCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM chat_sessions").get() as { cnt: number }
  ).cnt;

  if (sessionCount === 0) {
    const now = formatVnDate();
    const sRes = db
      .prepare("INSERT INTO chat_sessions (user_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)")
      .run(1, "Quy định đóng và phân bổ Đoàn phí 2026-2027", "15/12/2026", now);
    const sid = Number(sRes.lastInsertRowid);

    const doc1 = db
      .prepare("SELECT id, code, title, issuer, issued_date, content FROM documents WHERE code = ?")
      .get("15-HD/BTC") as {
      id: number;
      code: string;
      title: string;
      issuer: string;
      issued_date: string;
      content: string;
    };
    const doc2 = db
      .prepare("SELECT id, code, title, issuer, issued_date, content FROM documents WHERE code = ?")
      .get("09-QC/ĐCNT") as {
      id: number;
      code: string;
      title: string;
      issuer: string;
      issued_date: string;
      content: string;
    };

    const citations = [
      {
        index: 1,
        documentId: doc1.id,
        documentCode: doc1.code,
        documentTitle: doc1.title,
        issuer: doc1.issuer,
        issuedDate: doc1.issued_date,
        sectionLabel: "Phần II: Mức đóng đoàn phí đối với đoàn viên là học sinh, sinh viên",
        excerpt:
          "Mức đóng đoàn phí hàng tháng đối với đoàn viên là học sinh, sinh viên đang theo học tại các cơ sở giáo dục đại học, cao đẳng không hưởng lương là 2.000 đồng/tháng (tương đương 24.000 đồng/năm học 12 tháng).",
        fullContent: doc1.content,
      },
      {
        index: 2,
        documentId: doc2.id,
        documentCode: doc2.code,
        documentTitle: doc2.title,
        issuer: doc2.issuer,
        issuedDate: doc2.issued_date,
        sectionLabel: "Điều 4: Nguyên tắc trích giữ lại quỹ hoạt động tại Chi đoàn và nộp lên Đoàn cấp trên",
        excerpt:
          "Chi đoàn cơ sở được trích giữ lại 2/3 (tương đương 66,7%) tổng số đoàn phí thu được để làm quỹ sinh hoạt Chi đoàn; phần còn lại 1/3 nộp lên Đoàn Khoa Công nghệ Thông tin.",
        fullContent: doc2.content,
      },
    ];

    const insertMsg = db.prepare(
      `INSERT INTO chat_messages (session_id, role, content, status, citations_json, followups_json, feedback, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertMsg.run(
      sid,
      "user",
      "Mức đóng đoàn phí hàng tháng của đoàn viên sinh viên là bao nhiêu?",
      null,
      "[]",
      "[]",
      null,
      "15/12/2026"
    );
    insertMsg.run(
      sid,
      "assistant",
      "Căn cứ theo **Hướng dẫn quy trình thu, nộp và sử dụng Đoàn phí giai đoạn 2026-2027** (15-HD/BTC) và **Quy chế quản lý tài chính Chi đoàn cơ sở** (09-QC/ĐCNT):\n\n• **Mức đóng chính thức:** Đoàn viên sinh viên đang theo học tại các cơ sở giáo dục đại học đóng **2.000 đồng/tháng** (24.000 đồng/năm học) [1].\n• **Tỷ lệ phân bổ:** Chi đoàn cơ sở trích giữ lại **2/3** để phục vụ quỹ hoạt động phong trào tại chi đoàn và nộp **1/3** lên Đoàn Khoa CNTT [2].",
      "verified",
      JSON.stringify(citations),
      JSON.stringify([
        "Hạn nộp đoàn phí học kỳ 1 là khi nào?",
        "Chi đoàn được giữ lại bao nhiêu phần trăm đoàn phí?",
      ]),
      "up",
      "15/12/2026"
    );
    insertMsg.run(
      sid,
      "user",
      "Trường hợp đoàn viên có hoàn cảnh khó khăn có được miễn giảm đoàn phí không?",
      null,
      "[]",
      "[]",
      null,
      "15/12/2026"
    );
    insertMsg.run(
      sid,
      "assistant",
      "Tôi không tìm thấy văn bản quy định cụ thể về việc miễn giảm đoàn phí cho đoàn viên có hoàn cảnh khó khăn trong kho dữ liệu hiện tại. Bạn vui lòng gửi câu hỏi này đến Hộp thư thắc mắc để Ban Chấp hành Đoàn Khoa và Đoàn Trường giải đáp trực tiếp nhé.",
      "insufficient",
      "[]",
      JSON.stringify([
        "Hạn nộp đoàn phí học kỳ 1 là khi nào?",
        "Chi đoàn được giữ lại bao nhiêu phần trăm đoàn phí?",
      ]),
      null,
      "15/12/2026"
    );
  }

  const ticketCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM tickets").get() as { cnt: number }
  ).cnt;

  if (ticketCount === 0) {
    const insertTicket = db.prepare(
      `INSERT INTO tickets (
        code, user_id, sender_name, sender_branch, category, title, description,
        status, admin_reply, replied_by, replied_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertTicket.run(
      "#TK-8492",
      1,
      "Nguyễn Văn An",
      "Chi đoàn KTTT2024",
      "Công tác phát triển Đảng",
      "Quy trình xét kết nạp Đảng cho Đoàn viên ưu tú năm học 2026-2027",
      "Em muốn hỏi điều kiện điểm học tập, điểm rèn luyện và thời gian sinh hoạt Đoàn tối thiểu để được Chi đoàn giới thiệu xét kết nạp Đảng viên mới trong năm học 2026-2027.",
      "Chờ tiếp nhận",
      null,
      null,
      null,
      "16/12/2026"
    );

    insertTicket.run(
      "#TK-8475",
      1,
      "Nguyễn Văn An",
      "Chi đoàn KTTT2024",
      "Phong trào tình nguyện",
      "Thủ tục đăng ký tham gia Chiến dịch Mùa hè xanh 2027 tại mặt trận tỉnh Long An",
      "Cho em hỏi thời gian mở đơn đăng ký đội hình Chuyển đổi số tại mặt trận Long An và có cần giấy xác nhận của phụ huynh trước khi xuất quân không ạ?",
      "Đang xử lý",
      null,
      null,
      null,
      "14/12/2026"
    );

    insertTicket.run(
      "#TK-8410",
      1,
      "Nguyễn Văn An",
      "Chi đoàn KTTT2024",
      "Tài chính Đoàn & Đoàn phí",
      "Hướng dẫn đóng Đoàn phí học kỳ 1 năm học 2026-2027 và cấp thẻ Đoàn điện tử",
      "Em đã chuyển sinh hoạt Đoàn từ trường THPT lên Khoa CNTT nhưng chưa thấy cập nhật thẻ Đoàn điện tử trên ứng dụng, vậy em đóng đoàn phí qua Bí thư Chi đoàn hay trực tiếp tại Văn phòng Đoàn Khoa ạ?",
      "Đã phản hồi",
      "Chào bạn Văn An, bạn vui lòng đóng đoàn phí HK1 (10.000đ cho 5 tháng) trực tiếp cho Bí thư hoặc Thủ quỹ Chi đoàn KTTT2024 trước ngày 30/11. Về Thẻ Đoàn điện tử, Văn phòng Đoàn Khoa đã tiếp nhận Sổ Đoàn của bạn và sẽ đồng bộ mã QR lên hệ thống trong 48 giờ tới.",
      "Lương Trung Kiên (Bí thư Đoàn Khoa CNTT)",
      "11/12/2026",
      "10/12/2026"
    );
  }

  const checklistCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM branch_checklist_items").get() as { cnt: number }
  ).cnt;

  if (checklistCount === 0) {
    const insertCheck = db.prepare(
      `INSERT INTO branch_checklist_items (branch_name, workflow_key, title, is_completed, sort_order, updated_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    const items = [
      { title: "Dự thảo Báo cáo tổng kết nhiệm kỳ 2025 - 2026", done: 1, order: 1 },
      { title: "Đề án nhân sự Ban Chấp hành nhiệm kỳ mới", done: 1, order: 2 },
      { title: "Danh sách đoàn viên triệu tập tham dự Đại hội", done: 0, order: 3 },
      { title: "Phiếu bầu cử có đóng dấu treo của Đoàn Khoa", done: 0, order: 4 },
      { title: "Kịch bản điều hành chi tiết & phân công thư ký", done: 0, order: 5 },
    ];
    for (const it of items) {
      insertCheck.run(
        "Chi đoàn KTTT2024",
        "dai-hoi-chi-doan",
        it.title,
        it.done,
        it.order,
        "15/12/2026"
      );
    }
  }

  const redCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM red_addresses").get() as { cnt: number }
  ).cnt;

  if (redCount === 0) {
    const insertPlace = db.prepare(
      `INSERT INTO red_addresses (
        name, badge, district, address, distance_km, summary, history_detail,
        ticket_info, opening_hours, suggested_activity, image_url, visit_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );

    insertPlace.run(
      "Bảo tàng Chứng tích Chiến tranh",
      "Lịch sử",
      "Quận 3, TP. Hồ Chí Minh",
      "28 Võ Văn Tần, Phường Võ Thị Sáu, Quận 3, TP. HCM",
      2.5,
      "Lưu giữ tư liệu lịch sử quý giá về giai đoạn kháng chiến, phù hợp cho sinh hoạt chuyên đề truyền thống.",
      "Bảo tàng Chứng tích Chiến tranh lưu giữ hơn 20.000 tài liệu, hiện vật và phim ảnh phản ánh chân thực giai đoạn đấu tranh bảo vệ độc lập dân tộc của nhân dân Việt Nam. Đây là điểm đến quen thuộc trong hành trình giáo dục lý tưởng cách mạng cho sinh viên ĐHQG-HCM.",
      "Vé miễn phí SV",
      "07:30 - 17:30 hằng ngày",
      "Tổ chức tham quan theo tổ, ghi cảm nhận số và thảo luận chuyên đề 'Tuổi trẻ CNTT giữ gìn hòa bình'.",
      "/images/place-war-museum.png",
      18
    );

    insertPlace.run(
      "Dinh Độc Lập",
      "Di tích Quốc gia",
      "Quận 1, TP. Hồ Chí Minh",
      "135 Nam Kỳ Khởi Nghĩa, Phường Bến Thành, Quận 1, TP. HCM",
      3.0,
      "Di tích quốc gia đặc biệt gắn liền với dấu mốc lịch sử thống nhất đất nước ngày 30/04/1975.",
      "Hội trường Thống Nhất (Dinh Độc Lập) là công trình kiến trúc - lịch sử tiêu biểu chứng kiến thời khắc lịch sử trọng đại trưa ngày 30/04/1975, giải phóng hoàn toàn miền Nam, thống nhất đất nước.",
      "Vé 20.000đ",
      "08:00 - 15:30 hằng ngày",
      "Tham quan khu di tích kết hợp chụp ảnh lưu niệm truyền thống và tìm hiểu lịch sử Chiến dịch Hồ Chí Minh.",
      "/images/place-independence-palace.png",
      24
    );

    insertPlace.run(
      "Bảo tàng Tôn Đức Thắng",
      "Văn hóa",
      "Quận 1, TP. Hồ Chí Minh",
      "5 Tôn Đức Thắng, Phường Bến Nghé, Quận 1, TP. HCM",
      3.2,
      "Trưng bày cuộc đời và sự nghiệp cách mạng của Chủ tịch Tôn Đức Thắng với không gian hiện đại.",
      "Bảo tàng giới thiệu gần 1.000 tư liệu, hiện vật về cuộc đời hoạt động cách mạng kiên trung, đức tính giản dị và tinh thần công nhân Ba Son của Chủ tịch Tôn Đức Thắng — người bạn chiến đấu thân thiết của Chủ tịch Hồ Chí Minh.",
      "Vé miễn phí",
      "08:00 - 17:00 (Thứ 3 - Chủ nhật)",
      "Sinh hoạt chuyên đề 'Học tập phong cách lao động sáng tạo của Bác Tôn' và tổ chức lễ tuyên dương Đoàn viên tiêu biểu.",
      "/images/place-ton-duc-thang.png",
      14
    );

    insertPlace.run(
      "Khu di tích lịch sử Địa đạo Củ Chi",
      "Đặc biệt",
      "Huyện Củ Chi, TP. Hồ Chí Minh",
      "Tỉnh lộ 15, Xã Phú Mỹ Hưng, Huyện Củ Chi, TP. HCM",
      45.0,
      "Hệ thống địa đạo kỳ vĩ dưới lòng đất, điểm đến lý tưởng cho hành trình dã ngoại kết nạp Đoàn viên.",
      "Hệ thống địa đạo dài hơn 250 km được quân và dân Củ Chi đào bằng tay suốt hai thập kỷ kháng chiến, trở thành biểu tượng của ý chí quật cường và trí tuệ sáng tạo Việt Nam.",
      "Vé 35.000đ",
      "07:00 - 17:00 hằng ngày",
      "Hành trình về nguồn 1 ngày: Dâng hương Đền Bến Dược, trải nghiệm địa đạo và Lễ kết nạp Đoàn viên mới tại Chi đoàn.",
      "/images/place-cu-chi.png",
      31
    );

    insertPlace.run(
      "Bảo tàng Hồ Chí Minh - Chi nhánh TP.HCM (Bến Nhà Rồng)",
      "Di tích Quốc gia",
      "Quận 4, TP. Hồ Chí Minh",
      "01 Nguyễn Tất Thành, Phường 13, Quận 4, TP. HCM",
      2.8,
      "Nơi người thanh niên Nguyễn Tất Thành ra đi tìm đường cứu nước ngày 05/06/1911.",
      "Bến Nhà Rồng là di tích lịch sử đặc biệt gắn liền với sự kiện Chủ tịch Hồ Chí Minh khởi đầu hành trình 30 năm tìm đường cứu nước, giải phóng dân tộc.",
      "Vé miễn phí SV",
      "07:30 - 17:00 (Thứ 3 - Chủ nhật)",
      "Lễ dâng hoa tưởng niệm Bác, sinh hoạt chuyên đề 'Học tập và làm theo tư tưởng, đạo đức, phong cách Hồ Chí Minh'.",
      "/images/place-ton-duc-thang.png",
      22
    );

    insertPlace.run(
      "Khu di tích lịch sử Ngã Ba Giồng",
      "Lịch sử",
      "Huyện Hóc Môn, TP. Hồ Chí Minh",
      "Xã Xuân Thới Thượng, Huyện Hóc Môn, TP. HCM",
      21.5,
      "Di tích tưởng niệm các chiến sĩ Nam Kỳ Khởi Nghĩa 1940, không gian rộng lớn phù hợp hội trại truyền thống.",
      "Ngã Ba Giồng là nơi ghi dấu cuộc khởi nghĩa Nam Kỳ bất khuất năm 1940 và tưởng niệm nhiều đồng chí lãnh đạo tiền bối của Đảng.",
      "Vé miễn phí",
      "07:30 - 17:00 hằng ngày",
      "Tổ chức Lễ kết nạp Đoàn viên mới, trò chơi lớn tìm hiểu lịch sử Đoàn TNCS Hồ Chí Minh.",
      "/images/place-cu-chi.png",
      9
    );
  }

  const logCount = (
    db.prepare("SELECT COUNT(*) AS cnt FROM audit_logs").get() as { cnt: number }
  ).cnt;

  if (logCount === 0) {
    const insertLog = db.prepare(
      `INSERT INTO audit_logs (actor_name, actor_role, action, target_type, target_label, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`
    );
    insertLog.run(
      "Lương Trung Kiên",
      "admin",
      "Duyệt & Đồng bộ RAG",
      "document",
      "12-HD/ĐTN — Hướng dẫn tổ chức Đại hội Chi đoàn nhiệm kỳ 2026 - 2027",
      "14/12/2026"
    );
    insertLog.run(
      "Lương Trung Kiên",
      "admin",
      "Phản hồi Hộp thư",
      "ticket",
      "#TK-8410 — Hướng dẫn đóng Đoàn phí HK1 và cấp thẻ Đoàn điện tử",
      "11/12/2026"
    );
    insertLog.run(
      "Văn Quốc Thịnh",
      "branch_officer",
      "Trình duyệt văn bản",
      "document",
      "31-HD/ĐTN — Hướng dẫn đánh giá điểm rèn luyện đoàn viên học kỳ 1",
      "14/12/2026"
    );
  }

  // Đồng bộ tự động nếu DB hiện có bản ghi danh hiệu cũ (22-TL/HSV) -> Thanh niên tiên tiến làm theo lời Bác (22-HD/ĐTN)
  const legacyAwardDoc = db
    .prepare("SELECT id FROM documents WHERE code = ?")
    .get("22-TL/HSV") as { id: number } | undefined;
  const updatedAwardSeed = SEED_DOCUMENTS.find((d) => d.code === "22-HD/ĐTN");
  if (legacyAwardDoc && updatedAwardSeed) {
    db.prepare(
      `UPDATE documents
       SET code = ?, title = ?, category = ?, issuer = ?, summary = ?, content = ?, updated_at = ?
       WHERE id = ?`
    ).run(
      updatedAwardSeed.code,
      updatedAwardSeed.title,
      updatedAwardSeed.category,
      updatedAwardSeed.issuer,
      updatedAwardSeed.summary,
      updatedAwardSeed.content,
      formatVnDate(),
      legacyAwardDoc.id
    );
    syncDocumentToRag(db, legacyAwardDoc.id);
  }

  // Đồng bộ tự động toàn bộ văn bản thật từ thư mục knowledge-base (nếu tồn tại)
  syncKnowledgeBaseFromDisk(db);

  globalThis.__sotaySeeded = true;
}

export function getDb(): SqliteDatabase {
  ensureSeeded();
  return getRawDb();
}
