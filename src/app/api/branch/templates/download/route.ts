import { NextRequest, NextResponse } from "next/server";

const TEMPLATE_BUNDLES: Record<string, { filename: string; content: string }> = {
  "all": {
    filename: "Bo_Tai_Lieu_Nghiep_Vu_Chi_Doan_FIT_HCMUS.txt",
    content: `ĐOÀN TNCS HỒ CHÍ MINH — KHOA CÔNG NGHỆ THÔNG TIN, ĐH KHTN ĐHQG-HCM
TRỌN BỘ TÀI LIỆU NGHIỆP VỤ CÁN BỘ CHI ĐOÀN (GIAI ĐOẠN 2026 - 2027)
======================================================================

1. QUY TRÌNH 5 BƯỚC TỔ CHỨC ĐẠI HỘI CHI ĐOÀN:
- Bước 1: Xây dựng dự thảo văn kiện & báo cáo tổng kết nhiệm kỳ.
- Bước 2: Hiệp thương nhân sự Ban Chấp hành khóa mới (3 - 5 đồng chí).
- Bước 3: Trình duyệt hồ sơ lên Đoàn Khoa CNTT trước ít nhất 07 ngày làm việc.
- Bước 4: Tổ chức Đại hội & bầu cử bằng phiếu kín.
- Bước 5: Nộp biên bản Đại hội & công văn đề nghị chuẩn y kết quả trong 03 ngày làm việc.

2. MẪU BIÊN BẢN & ĐỀ ÁN NHÂN SỰ (M01 - M05):
- Mẫu M01: Phiếu tiếp nhận / Giấy giới thiệu chuyển sinh hoạt Đoàn.
- Mẫu M02: Đề án nhân sự Ban Chấp hành Chi đoàn nhiệm kỳ 2026 - 2027.
- Mẫu M03: Kịch bản điều hành Đại hội Chi đoàn chi tiết.
- Mẫu M04: Biên bản kiểm phiếu bầu Ban Chấp hành Chi đoàn.
- Mẫu M05: Sổ theo dõi thu - nộp Đoàn phí (2.000đ/tháng; trích giữ lại Chi đoàn 2/3, nộp Đoàn Khoa 1/3).`,
  },
  "sinh-hoat": {
    filename: "Kich_Ban_12_Chu_De_Sinh_Hoat_Chi_Doan.txt",
    content: `12 CHỦ ĐỀ SINH HOẠT CHI ĐOÀN ĐỊNH KỲ — KHOA CNTT, ĐH KHTN
- Tháng 9: Tự hào truyền thống KHTN & Định hướng tân sinh viên IT.
- Tháng 10: Thanh niên với học tập suốt đời và Nghiên cứu khoa học.
- Tháng 11: Tri ân Thầy Cô & Văn hóa ứng xử học đường.
- Tháng 12: Hành trình về nguồn & Giáo dục truyền thống lịch sử.
- Tháng 1 - 2: Xuân tình nguyện & Chia sẻ yêu thương.
- Tháng 3: Tháng Thanh niên & Khởi nghiệp đổi mới sáng tạo AI.
- Tháng 4: Chuyển đổi số trong công tác Đoàn & Rèn luyện đoàn viên.
- Tháng 5 - 8: Theo dấu chân Bác & Chiến dịch Mùa hè xanh.`,
  },
  "bieu-mau": {
    filename: "Bo_Bieu_Mau_Ke_Hoach_Bao_Cao_Chi_Doan.txt",
    content: `MẪU KẾ HOẠCH & BÁO CÁO CHI ĐOÀN KHOA CNTT
----------------------------------------------------------------------
ĐOÀN TRƯỜNG ĐH KHOA HỌC TỰ NHIÊN
ĐOÀN KHOA CÔNG NGHỆ THÔNG TIN
CHI ĐOÀN: ..........................

Số: .../KH-CĐ                 TP. Hồ Chí Minh, ngày ... tháng ... năm 2026

KẾ HOẠCH
Tổ chức hoạt động / Sinh hoạt chuyên đề ..........................

I. MỤC ĐÍCH, YÊU CẦU: ...
II. THỜI GIAN, ĐỊA ĐIỂM, ĐỐI TƯỢNG: ...
III. NỘI DUNG THỰC HIỆN: ...
IV. TỔ CHỨC THỰC HIỆN & DỰ TRÙ KINH PHÍ: ...

TM. BAN CHẤP HÀNH CHI ĐOÀN
BÍ THƯ`,
  },
};

export async function GET(req: NextRequest) {
  const topic = req.nextUrl.searchParams.get("topic") ?? "all";
  const bundle = TEMPLATE_BUNDLES[topic] ?? TEMPLATE_BUNDLES["all"];
  return new NextResponse(bundle.content, {
    status: 200,
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Content-Disposition": `attachment; filename="${bundle.filename}"`,
    },
  });
}
