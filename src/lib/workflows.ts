import path from "node:path";
import { plainAll, type SqliteDatabase } from "./db";
import type {
  AttachedTemplateDoc,
  HandbookDocument,
  OfficerProfile,
  WorkflowGuidePayload,
  WorkflowStep,
} from "./types";

function normalizeWorkflowText(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

export const OFFICERS: Record<string, OfficerProfile> = {
  "luong-trung-kien": {
    id: "luong-trung-kien",
    fullName: "Lương Trung Kiên",
    position: "Bí thư Đoàn Khoa · Trưởng ban Điều hành CTTN",
    unit: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    responsibility:
      "Phụ trách chung, Công tác Phát triển Đảng & Chuyển Đảng chính thức, Đại hội Chi đoàn",
    email: "kien.luong@fit.hcmus.edu.vn",
    office: "Văn phòng Đoàn Khoa CNTT, ĐH KHTN",
    scope: "faculty",
  },
  "van-quoc-thinh": {
    id: "van-quoc-thinh",
    fullName: "Văn Quốc Thịnh",
    position: "Phó Bí thư Đoàn Khoa · Phó ban Điều hành CTTN",
    unit: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    responsibility:
      "Phụ trách Tổ chức hoạt động Chi đoàn, Kế hoạch & Dự trù kinh phí, Điểm rèn luyện & Phát triển Đảng",
    email: "thinh.van@fit.hcmus.edu.vn · bch.doankhoa.itus@gmail.com",
    office: "Văn phòng Đoàn Khoa CNTT, ĐH KHTN",
    scope: "faculty",
  },
  "nguyen-thi-diem-thuy": {
    id: "nguyen-thi-diem-thuy",
    fullName: "Nguyễn Thị Diễm Thúy",
    position: "Ủy viên Ban Thường vụ Đoàn Khoa",
    unit: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    responsibility:
      "Phụ trách Tài chính – Thu/chi & Cấn trừ Đoàn phí, Quản lý hồ sơ Đoàn viên",
    email: "bch.doankhoa.itus@gmail.com",
    office: "Văn phòng Đoàn Khoa CNTT, ĐH KHTN",
    scope: "faculty",
  },
  "nguyen-xuan-huy": {
    id: "nguyen-xuan-huy",
    fullName: "Nguyễn Xuân Huy",
    position: "Ủy viên Ban Thường vụ Đoàn Khoa",
    unit: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    responsibility:
      "Phụ trách Phong trào tình nguyện, Tổ chức sự kiện Chi đoàn & Quy chuẩn Truyền thông",
    email: "bch.doankhoa.itus@gmail.com",
    office: "Văn phòng Đoàn Khoa CNTT, ĐH KHTN",
    scope: "faculty",
  },
  "nguyen-doan-nhu-y": {
    id: "nguyen-doan-nhu-y",
    fullName: "Nguyễn Đoàn Như Ý",
    position: "Ủy viên Ban Thường vụ Đoàn Khoa",
    unit: "Ban Chấp hành Đoàn Khoa CNTT, ĐH KHTN",
    responsibility:
      "Phụ trách Danh hiệu Thanh niên tiên tiến làm theo lời Bác, Tuyên giáo & Biểu mẫu",
    email: "bch.doankhoa.itus@gmail.com",
    office: "Văn phòng Đoàn Khoa CNTT, ĐH KHTN",
    scope: "faculty",
  },
  "huynh-khang": {
    id: "huynh-khang",
    fullName: "Huỳnh Khang",
    position: "Phó Trưởng Ban Tuyên giáo Đoàn Trường",
    unit: "Đoàn TNCS Hồ Chí Minh Trường ĐH KHTN, ĐHQG-HCM",
    responsibility:
      "Cán bộ trực tiếp thu nhận hồ sơ & giải đáp thắc mắc Danh hiệu Thanh niên tiên tiến làm theo lời Bác",
    office: "Văn phòng Đoàn Trường Cơ sở 1 (Phòng F.108) · khenthuong.hoisinhvienhcmus.io.vn",
    scope: "university",
  },
  "huynh-tuan-khuong": {
    id: "huynh-tuan-khuong",
    fullName: "Huỳnh Tuấn Khương",
    position: "Bí thư Đoàn Trường · Chủ tịch Hội đồng xét trao",
    unit: "Ban Thường vụ Đoàn Trường ĐH KHTN, ĐHQG-HCM",
    responsibility:
      "Chủ tịch Hội đồng xét trao Danh hiệu Thanh niên tiên tiến & Tập thể tiên tiến làm theo lời Bác cấp Trường",
    office: "Văn phòng Đoàn Trường Cơ sở 1 (Phòng F.108)",
    scope: "university",
  },
};

interface WorkflowDef {
  key: string;
  icon: string;
  badge: string;
  title: string;
  summary: string;
  keywords: string[];
  steps: WorkflowStep[];
  documentCodes: string[];
  officerIds: string[];
  defaultChecklist: string[];
}

const WORKFLOW_DEFINITIONS: WorkflowDef[] = [
  {
    key: "phat-trien-dang",
    icon: "flag",
    badge: "Đảng bộ · 5 mẫu",
    title: "Quy trình Phát triển Đảng & Chuyển Đảng chính thức",
    summary:
      "Trình tự từ Chi đoàn họp nhận xét giới thiệu Đoàn viên ưu tú đến Đoàn Khoa thẩm định, ra Nghị quyết gửi Chi bộ Sinh viên / Đảng ủy Trường ĐH KHTN và thủ tục chuyển Đảng chính thức.",
    keywords: [
      "dang bo",
      "chi bo",
      "phat trien dang",
      "chuyen dang",
      "dang vien uu tu",
      "dvut",
      "cdct",
      "vao dang",
      "len dang",
      "ket nap dang",
      "dang uy",
      "nghi quyet gioi thieu",
    ],
    steps: [
      {
        step: 1,
        title: "Họp Chi đoàn nhận xét & biểu quyết giới thiệu Đoàn viên ưu tú",
        description:
          "Chi đoàn tổ chức cuộc họp có đại diện Đoàn Khoa và Chi bộ tham dự, nhận xét quần chúng theo 4 nội dung (tư tưởng chính trị, đạo đức lối sống, năng lực công tác, quan hệ quần chúng) và tiến hành biểu quyết.",
        templateCodes: ["BM-PTĐ01/ĐCNT"],
      },
      {
        step: 2,
        title: "Họp BCH Đoàn Khoa xét phát triển Đảng",
        description:
          "Ban Chấp hành Đoàn Khoa CNTT họp thẩm định hồ sơ và biên bản của Chi đoàn, nhận xét bổ sung và biểu quyết thông qua danh sách Đoàn viên ưu tú giới thiệu phát triển Đảng.",
        templateCodes: ["BM-PTĐ02/ĐCNT"],
      },
      {
        step: 3,
        title: "Ban hành Nghị quyết giới thiệu Đoàn viên ưu tú vào Đảng",
        description:
          "Căn cứ điểm 1, Điều 4, Chương I Điều lệ Đảng và biên bản họp Chi đoàn, BCH Đoàn Khoa ban hành Nghị quyết kính gửi Chi bộ Sinh viên và Đảng ủy Trường ĐH KHTN, ĐHQG-HCM.",
        templateCodes: ["BM-PTĐ03/ĐCNT"],
      },
      {
        step: 4,
        title: "Họp Chi đoàn đề nghị xét chuyển Đảng chính thức (sau thời gian dự bị)",
        description:
          "Khi Đảng viên dự bị hoàn thành thời gian thử thách, BCH Chi đoàn họp với đại diện Chi ủy Chi bộ Sinh viên và Đoàn Khoa để nhận xét, lập biên bản đề nghị xét chuyển Đảng chính thức.",
        templateCodes: ["BM-CĐCT01/ĐCNT"],
      },
      {
        step: 5,
        title: "Họp Đoàn Khoa xác nhận chuyển Đảng chính thức gửi Chi bộ",
        description:
          "BCH Đoàn Khoa CNTT họp cùng đại diện Chi ủy Chi bộ Sinh viên lập biên bản đề nghị xét chuyển Đảng chính thức, hoàn tất hồ sơ gửi Đảng bộ Trường.",
        templateCodes: ["BM-CĐCT02/ĐCNT"],
      },
    ],
    documentCodes: [
      "BM-PTĐ01/ĐCNT",
      "BM-PTĐ02/ĐCNT",
      "BM-PTĐ03/ĐCNT",
      "BM-CĐCT01/ĐCNT",
      "BM-CĐCT02/ĐCNT",
    ],
    officerIds: ["luong-trung-kien", "van-quoc-thinh"],
    defaultChecklist: [
      "Hoàn thành Biên bản họp Chi đoàn xét phát triển Đảng ([Mau]_BB hop CD xet phat trien dang.docx)",
      "Gửi hồ sơ về BCH Đoàn Khoa lập Biên bản họp Đoàn Khoa xét phát triển Đảng",
      "Xin ban hành Nghị quyết giới thiệu ĐVƯT gửi Chi bộ Sinh viên & Đảng ủy Trường",
      "Theo dõi thời gian dự bị và lập Biên bản họp Chi đoàn xét chuyển Đảng chính thức",
      "Hoàn tất Biên bản họp Đoàn Khoa đề nghị chuyển Đảng chính thức ([Mẫu CĐCT]BBĐK-HoTen.docx)",
    ],
  },
  {
    key: "to-chuc-hoat-dong",
    icon: "event_available",
    badge: "4 bước · Trước 1 tuần",
    title: "Quy trình Tổ chức Hoạt động & Sự kiện Chi đoàn",
    summary:
      "Thủ tục lập Kế hoạch, Dự trù kinh phí, Timeline truyền thông gửi email Đoàn Khoa trước 1 tuần và nộp báo cáo sau khi kết thúc.",
    keywords: [
      "to chuc hoat dong",
      "chuong trinh su kien",
      "su kien",
      "giao ban",
      "ke hoach",
      "du tru kinh phi",
      "dtkp",
      "timeline truyen thong",
      "bch doankhoa itus",
    ],
    steps: [
      {
        step: 1,
        title: "Soạn Kế hoạch, Dự trù kinh phí & Timeline truyền thông",
        description:
          "Chuẩn bị đầy đủ văn bản theo đúng biểu mẫu chuẩn của Đoàn Khoa CNTT (nêu rõ mục đích, thời gian, địa điểm, dự trù chi tiết và lịch đăng bài).",
        templateCodes: ["BM-KH/ĐCNT", "BM-DTKP/ĐCNT", "BM-TLTT/ĐCNT"],
      },
      {
        step: 2,
        title: "Gửi mail Đoàn Khoa duyệt trước ít nhất 1 tuần",
        description:
          "Nộp Kế hoạch và Dự trù kinh phí về mail bch.doankhoa.itus@gmail.com ít nhất 1 tuần trước ngày diễn ra hoạt động (hoặc ngày đăng bài truyền thông đầu tiên). Trong vòng 2 ngày, Đoàn Khoa sẽ phản hồi kèm tên Cán bộ phụ trách.",
        templateCodes: ["BB-GB01/ĐCNT"],
      },
      {
        step: 3,
        title: "Tổ chức hoạt động & lưu trữ minh chứng",
        description:
          "Gửi mail mời đại diện BCH Đoàn Khoa và các Chi đoàn bạn tham dự; lập biên bản họp/điểm danh và chụp hình ảnh minh chứng trong quá trình tổ chức.",
        templateCodes: ["BM-BBH/ĐCNT"],
      },
      {
        step: 4,
        title: "Điền form báo cáo hoạt động trong vòng 1 tuần",
        description:
          "Chậm nhất 1 tuần sau khi hoạt động kết thúc, Chi đoàn điền biểu mẫu báo cáo tổng kết kèm hình ảnh minh chứng theo link trong Biên bản Giao ban.",
        templateCodes: ["BB-GB01/ĐCNT"],
      },
    ],
    documentCodes: [
      "BM-KH/ĐCNT",
      "BM-DTKP/ĐCNT",
      "BM-TLTT/ĐCNT",
      "BM-BBH/ĐCNT",
      "BB-GB01/ĐCNT",
    ],
    officerIds: ["van-quoc-thinh", "nguyen-xuan-huy"],
    defaultChecklist: [
      "Hoàn thiện MẪU KẾ HOẠCH.docx và MẪU DỰ TRÙ KINH PHÍ.xlsx",
      "Xây dựng Timeline truyền thông theo mẫu chuẩn",
      "Gửi hồ sơ về mail bch.doankhoa.itus@gmail.com trước ngày chạy ít nhất 7 ngày",
      "Nhận mail phản hồi & phân công Cán bộ phụ trách từ BCH Đoàn Khoa (trong 2 ngày)",
      "Gửi thư mời BCH, chụp ảnh minh chứng và nộp form báo cáo sau tối đa 7 ngày",
    ],
  },
  {
    key: "thanh-nien-tien-tien",
    icon: "workspace_premium",
    badge: "ĐRL ≥ 90 · ĐTB ≥ 7.0",
    title: "Quy trình Xét chọn Thanh niên tiên tiến làm theo lời Bác",
    summary:
      "Tiêu chuẩn chung (ĐRL >= 90, ĐTB >= 7.0), 11 lĩnh vực xét chọn, danh hiệu tiêu biểu và mốc thời gian nộp hồ sơ cấp Trường ĐH KHTN.",
    keywords: [
      "thanh nien tien tien",
      "lam theo loi bac",
      "tap the tien tien",
      "tntt",
      "tnttttlb",
      "199 qd",
      "273 tb",
      "hoisinhvienhcmus",
      "f 108",
    ],
    steps: [
      {
        step: 1,
        title: "Đối chiếu tiêu chuẩn chung & chọn 01 lĩnh vực đăng ký",
        description:
          "Sinh viên đạt ĐRL >= 90, ĐTB >= 7.0 (tiêu biểu >= 7.5 hoặc >= 8.0 với NCKH), Đoàn viên Hoàn thành Xuất sắc, có >= 01 phần việc làm theo lời Bác và đáp ứng điều kiện riêng của 01 lĩnh vực.",
        templateCodes: ["199-QĐ/ĐTN"],
      },
      {
        step: 2,
        title: "Chuẩn bị minh chứng PDF & khai hồ sơ trực tuyến",
        description:
          "Scan PDF Bảng điểm (Phòng Đào tạo), ĐRL (Phòng CTSV), bằng khen/giấy khen tô vàng tên cá nhân và khai báo không quá 100–200 chữ mỗi tiêu chí tại khenthuong.hoisinhvienhcmus.io.vn (01/12/2026 – 17/01/2027).",
        templateCodes: ["273-TB/ĐTN"],
      },
      {
        step: 3,
        title: "Thẩm định vòng 1 & bổ sung minh chứng loại B",
        description:
          "Đoàn cơ sở chấm chéo và Ban Tuyên giáo thẩm định vòng 1 (18/01 – 24/01/2027); các hồ sơ loại B bổ sung minh chứng từ 25/01 – 27/01/2027.",
        templateCodes: ["273-TB/ĐTN"],
      },
      {
        step: 4,
        title: "Nộp công văn đề xuất tiêu biểu tại Phòng F.108",
        description:
          "Đoàn cơ sở nộp công văn đề xuất cá nhân/tập thể tiêu biểu trực tiếp tại Văn phòng Đoàn Trường Cơ sở 1 (Phòng F.108) và cập nhật Cổng thông tin trước 31/01/2027.",
        templateCodes: ["273-TB/ĐTN"],
      },
      {
        step: 5,
        title: "Họp Hội đồng xét trao & Lễ tuyên dương 26/3",
        description:
          "Hội đồng họp 03/02 – 05/02/2027, dự kiến công bố kết quả tháng 02/2027 và tuyên dương dịp 26/3.",
        templateCodes: ["199-QĐ/ĐTN"],
      },
    ],
    documentCodes: ["199-QĐ/ĐTN", "273-TB/ĐTN"],
    officerIds: ["nguyen-doan-nhu-y", "huynh-khang", "huynh-tuan-khuong"],
    defaultChecklist: [
      "Kiểm tra ĐTB năm học gần nhất >= 7.0 và ĐRL >= 90 điểm",
      "Chuẩn bị bản scan PDF Bảng điểm (P.Đào tạo) và ĐRL (P.CTSV)",
      "Tô vàng họ tên trên Quyết định/Giấy khen/Chứng nhận minh chứng",
      "Nộp hồ sơ trực tuyến trên khenthuong.hoisinhvienhcmus.io.vn trước 17/01/2027",
      "Liên hệ BCH Đoàn Khoa để đưa vào công văn đề xuất nộp Phòng F.108 trước 31/01/2027",
    ],
  },
  {
    key: "diem-ren-luyen",
    icon: "verified",
    badge: "ĐRL · 3 mẫu",
    title: "Quy trình Ghi nhận Hoạt động & Điểm rèn luyện",
    summary:
      "Hướng dẫn ghi nhận sinh viên tham gia hoạt động Đoàn - Hội các cấp và biểu mẫu danh sách nhập liệu Điểm rèn luyện.",
    keywords: [
      "diem ren luyen",
      "ghi nhan hoat dong",
      "09 hd",
      "nhap hoat dong",
      "minh chung drl",
    ],
    steps: [
      {
        step: 1,
        title: "Lập danh sách sinh viên tham gia hoạt động theo mẫu chuẩn",
        description:
          "Ban Tổ chức / Chi đoàn sử dụng đúng biểu mẫu DOCX & XLSX quy chuẩn viết tắt tên đơn vị, mã mục hoạt động và cú pháp ngày DD/MM/YYYY.",
        templateCodes: ["BM-ĐRL01/ĐTN", "BM-ĐRL02/ĐTN"],
      },
      {
        step: 2,
        title: "Đối chiếu quy trình ghi nhận hoạt động Đoàn - Hội",
        description:
          "Thực hiện các bước rà soát MSSV, minh chứng điểm danh và xác nhận đơn vị theo Hướng dẫn 09-HD/ĐTN.",
        templateCodes: ["09-HD/ĐTN"],
      },
      {
        step: 3,
        title: "Trình Đoàn Khoa kiểm duyệt & tổng hợp",
        description:
          "Nộp file danh sách nhập liệu đúng định dạng về Ban Thường vụ Đoàn Khoa để kiểm tra hợp lệ trước khi chuyển về cấp Trường.",
        templateCodes: ["09-HD/ĐTN", "BM-ĐRL02/ĐTN"],
      },
      {
        step: 4,
        title: "Nhập hệ thống Điểm rèn luyện & công bố đối chiếu",
        description:
          "Dữ liệu hoạt động được cập nhật lên hệ thống Điểm rèn luyện Nhà trường để sinh viên kiểm tra và phản hồi đúng thời hạn.",
        templateCodes: ["09-HD/ĐTN"],
      },
    ],
    documentCodes: ["09-HD/ĐTN", "BM-ĐRL01/ĐTN", "BM-ĐRL02/ĐTN"],
    officerIds: ["van-quoc-thinh", "nguyen-doan-nhu-y"],
    defaultChecklist: [
      "Tải và kiểm tra định dạng [MẪU] Tên đơn vị - Tên hoạt động.xlsx",
      "Chuẩn hóa danh sách MSSV tham gia theo Mẫu 2_VIẾT TẮT TÊN ĐƠN VỊ",
      "Kiểm tra mục hoạt động và ngày tổ chức DD/MM/YYYY theo 09-HD/ĐTN",
      "Gửi danh sách về BCH Đoàn Khoa duyệt trước thời hạn tổng hợp HK",
    ],
  },
  {
    key: "doan-phi",
    icon: "account_balance_wallet",
    badge: "2.000đ/tháng · 1/3 - 2/3",
    title: "Quy trình Thu, Cấn trừ & Hoàn trả Đoàn phí",
    summary:
      "Mức thu 2.000đ/tháng, cơ chế giữ lại 2/3 quỹ hoạt động cho Chi đoàn và phương án cấn trừ riêng cho Chi đoàn khóa tuyển 2025.",
    keywords: [
      "doan phi",
      "tien doan",
      "quy doan",
      "can tru",
      "hoan tra",
      "khoa 2025",
      "19 12 2026",
    ],
    steps: [
      {
        step: 1,
        title: "Xác định nhóm Chi đoàn áp dụng phương án thu hoặc cấn trừ",
        description:
          "Chi đoàn khóa tuyển 2025 áp dụng phương án cấn trừ 2/3 Đoàn phí năm 2025-2026 sang 2 năm học 2026-2027 & 2027-2028; các Chi đoàn khác thu & nộp theo thông báo Thu Đoàn phí.",
        templateCodes: ["TB-ĐP/ĐCNT-01", "TB-ĐP/ĐCNT-02"],
      },
      {
        step: 2,
        title: "Thu Đoàn phí theo mức chuẩn sinh viên",
        description:
          "Mức thu 2.000 đồng/tháng (24.000 đồng/năm học). Chi đoàn lập danh sách xác nhận đóng đoàn phí đầy đủ.",
        templateCodes: ["15-HD/BTC"],
      },
      {
        step: 3,
        title: "Chuyển khoản & điền biểu mẫu tổng hợp trước hạn 19/12/2026",
        description:
          "Nộp phần Đoàn phí về Đoàn Khoa (Đoàn Khoa giữ 1/3, hoàn trả 2/3 cho Chi đoàn hoạt động; với khóa 2025 Chi đoàn giữ trực tiếp 100% quỹ hoạt động) và kê khai STK nhận hoàn trả theo hướng dẫn.",
        templateCodes: ["TB-ĐP/ĐCNT-01", "09-QC/ĐCNT"],
      },
      {
        step: 4,
        title: "Công khai tài chính Chi đoàn định kỳ mỗi học kỳ",
        description:
          "BCH Chi đoàn báo cáo công khai thu - chi quỹ hoạt động trước tập thể Đoàn viên theo Điều 5 Quy chế 09-QC/ĐCNT.",
        templateCodes: ["09-QC/ĐCNT"],
      },
    ],
    documentCodes: ["TB-ĐP/ĐCNT-01", "TB-ĐP/ĐCNT-02", "15-HD/BTC", "09-QC/ĐCNT"],
    officerIds: ["nguyen-thi-diem-thuy", "luong-trung-kien"],
    defaultChecklist: [
      "Kiểm tra Chi đoàn thuộc diện thu mới hay cấn trừ khóa tuyển 2025",
      "Lập danh sách Đoàn viên đóng Đoàn phí mức 2.000đ/tháng",
      "Hoàn tất nộp Đoàn phí & biểu mẫu tổng hợp trước hạn 19/12/2026",
      "Cung cấp thông tin STK hoàn trả 2/3 (nếu thuộc diện hoàn trả)",
      "Báo cáo công khai quỹ Chi đoàn vào cuối học kỳ",
    ],
  },
  {
    key: "quy-chuan-truyen-thong",
    icon: "campaign",
    badge: "5 Quy chuẩn",
    title: "Quy trình Áp dụng 5 Quy chuẩn Truyền thông Đoàn Khoa",
    summary:
      "Bộ quy chuẩn chính thức cho 5 mảng truyền thông: Content, Design, Form, Photo và Video của Ban Truyền thông Đoàn - Hội Khoa CNTT.",
    keywords: [
      "quy chuan",
      "truyen thong",
      "content",
      "design",
      "photo",
      "video",
      "form",
      "an pham",
    ],
    steps: [
      {
        step: 1,
        title: "Soạn nội dung & đặt tên theo Quy chuẩn Content",
        description:
          "Tuân thủ cấu trúc bài đăng, hashtag, cách xưng hô và quy ước đặt tên file/bài viết trong CONTENT QUY CHUẨN.docx.",
        templateCodes: ["QC-TT01/ĐCNT"],
      },
      {
        step: 2,
        title: "Thiết kế ấn phẩm theo Quy chuẩn Design",
        description:
          "Đảm bảo bộ nhận diện, vị trí logo Đoàn - Hội Khoa CNTT, font chữ và kích thước khung hình theo DESIGN QUY CHUẨN.docx.",
        templateCodes: ["QC-TT02/ĐCNT"],
      },
      {
        step: 3,
        title: "Tạo biểu mẫu đăng ký theo Quy chuẩn Form",
        description:
          "Chuẩn hóa các trường thu thập MSSV, email sinh viên và bố cục biểu mẫu trực tuyến theo FORM QUY CHUẨN.docx.",
        templateCodes: ["QC-TT03/ĐCNT"],
      },
      {
        step: 4,
        title: "Chụp ảnh & lưu tư liệu theo Quy chuẩn Photo",
        description:
          "Áp dụng quy chuẩn góc chụp, chất lượng ảnh và quy tắc đặt tên/lưu trữ thư mục tư liệu sự kiện theo PHOTO QUY CHUẨN.docx.",
        templateCodes: ["QC-TT04/ĐCNT"],
      },
      {
        step: 5,
        title: "Quay dựng & xuất bản theo Quy chuẩn Video",
        description:
          "Kiểm tra khung hình, âm thanh, intro/outro và thông số xuất file video trước khi phát hành theo VIDEO QUY CHUẨN.docx.",
        templateCodes: ["QC-TT05/ĐCNT"],
      },
    ],
    documentCodes: [
      "QC-TT01/ĐCNT",
      "QC-TT02/ĐCNT",
      "QC-TT03/ĐCNT",
      "QC-TT04/ĐCNT",
      "QC-TT05/ĐCNT",
    ],
    officerIds: ["nguyen-xuan-huy", "nguyen-doan-nhu-y"],
    defaultChecklist: [
      "Kiểm tra tên bài & cấu trúc nội dung theo CONTENT QUY CHUẨN.docx",
      "Kiểm tra bộ logo, kích thước ấn phẩm theo DESIGN QUY CHUẨN.docx",
      "Chuẩn hóa biểu mẫu đăng ký theo FORM QUY CHUẨN.docx",
      "Lưu ảnh minh chứng theo PHOTO QUY CHUẨN.docx",
    ],
  },
  {
    key: "dai-hoi-chi-doan",
    icon: "account_balance",
    badge: "5 bước · Nghiệp vụ",
    title: "Quy trình Tổ chức Đại hội Chi đoàn & Quản lý Đoàn viên",
    summary:
      "Quy trình 5 bước tổ chức Đại hội Chi đoàn nhiệm kỳ 2026 - 2027, chuyển sinh hoạt Đoàn (Mẫu M01), đánh giá xếp loại Đoàn viên và sinh hoạt Chi đoàn.",
    keywords: [
      "dai hoi chi doan",
      "chuyen sinh hoat doan",
      "sinh hoat chi doan",
      "so doan vien",
      "danh gia doan vien",
      "xep loai chi doan",
      "12 hd",
      "88 qd",
    ],
    steps: [
      {
        step: 1,
        title: "Xây dựng dự thảo văn kiện & báo cáo tổng kết",
        description:
          "Tổng hợp kết quả công tác Đoàn nhiệm kỳ qua, kết quả phong trào Thanh niên tiên tiến làm theo lời Bác và dự thảo nghị quyết nhiệm kỳ mới.",
        templateCodes: ["12-HD/ĐTN", "11-SH/ĐCNT"],
      },
      {
        step: 2,
        title: "Hiệp thương nhân sự Ban Chấp hành khóa mới",
        description:
          "Lập danh sách ứng cử viên Ban Chấp hành Chi đoàn (3 – 5 đồng chí) đảm bảo tiêu chuẩn học tập, rèn luyện và uy tín.",
        templateCodes: ["12-HD/ĐTN", "88-QĐ/ĐTN"],
      },
      {
        step: 3,
        title: "Trình duyệt hồ sơ Đại hội lên Đoàn Khoa CNTT",
        description:
          "Nộp đầy đủ hồ sơ xin tổ chức Đại hội về Văn phòng Đoàn Khoa trước ngày tổ chức ít nhất 07 ngày làm việc.",
        templateCodes: ["12-HD/ĐTN", "BM-BBH/ĐCNT"],
      },
      {
        step: 4,
        title: "Tổ chức Đại hội & bầu cử chính thức",
        description:
          "Thực hiện nghi thức chào cờ, thông qua báo cáo, thảo luận chỉ tiêu và bỏ phiếu kín theo nguyên tắc tập trung dân chủ.",
        templateCodes: ["12-HD/ĐTN"],
      },
      {
        step: 5,
        title: "Nộp biên bản, chuẩn y & quản lý hồ sơ Đoàn viên",
        description:
          "Gửi biên bản Đại hội và công văn chuẩn y trong 03 ngày làm việc; tiếp nhận/chuyển Sổ Đoàn viên theo mẫu M01 trong 30 ngày.",
        templateCodes: ["BM-BBH/ĐCNT", "07-BM/ĐCNT"],
      },
    ],
    documentCodes: ["12-HD/ĐTN", "BM-BBH/ĐCNT", "07-BM/ĐCNT", "88-QĐ/ĐTN", "11-SH/ĐCNT"],
    officerIds: ["luong-trung-kien", "van-quoc-thinh"],
    defaultChecklist: [
      "Dự thảo Báo cáo tổng kết nhiệm kỳ 2025 - 2026",
      "Đề án nhân sự Ban Chấp hành nhiệm kỳ mới",
      "Danh sách đoàn viên triệu tập tham dự Đại hội",
      "Phiếu bầu cử có đóng dấu treo của Đoàn Khoa",
      "Kịch bản điều hành chi tiết & phân công thư ký",
    ],
  },
];

function toAttachedTemplate(doc: HandbookDocument): AttachedTemplateDoc {
  const extFromSource = doc.source_file
    ? path.extname(doc.source_file).replace(".", "").toUpperCase()
    : "";
  const extFromLabel = doc.file_size.match(/\b(DOCX|XLSX|PDF|MD|TXT)\b/i)?.[1]?.toUpperCase() ?? "";
  return {
    id: doc.id,
    code: doc.code,
    title: doc.title,
    category: doc.category,
    issuer: doc.issuer,
    issued_date: doc.issued_date,
    file_size: doc.file_size,
    summary: doc.summary,
    content: doc.content,
    source_file: doc.source_file ?? null,
    fileExt: extFromSource || extFromLabel || "TXT",
  };
}

export function getAllOfficers(): OfficerProfile[] {
  return Object.values(OFFICERS);
}

/**
 * Lấy toàn bộ mẫu văn bản, biểu mẫu và quy chuẩn thật đã duyệt trong Kho tri thức.
 */
export function getAllFormTemplates(db: SqliteDatabase): AttachedTemplateDoc[] {
  const rows = plainAll<HandbookDocument>(
    db
      .prepare(
        `SELECT * FROM documents
         WHERE status = 'approved' AND (source_file IS NOT NULL OR category = 'Biểu mẫu và hồ sơ')
         ORDER BY id DESC`
      )
      .all()
  );
  return rows.map(toAttachedTemplate);
}

function hydrateDefinition(
  def: WorkflowDef,
  docsByCode: Map<string, HandbookDocument>
): WorkflowGuidePayload {
  const templates: AttachedTemplateDoc[] = [];
  for (const code of def.documentCodes) {
    const found = docsByCode.get(code);
    if (found) {
      templates.push(toAttachedTemplate(found));
    }
  }
  const officers = def.officerIds
    .map((id) => OFFICERS[id])
    .filter((o): o is OfficerProfile => Boolean(o));

  return {
    key: def.key,
    icon: def.icon,
    badge: def.badge,
    title: def.title,
    summary: def.summary,
    steps: def.steps,
    templates,
    officers,
    defaultChecklist: def.defaultChecklist,
  };
}

export function getHydratedWorkflows(db: SqliteDatabase): WorkflowGuidePayload[] {
  const docs = plainAll<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE status = 'approved'").all()
  );
  const docsByCode = new Map<string, HandbookDocument>();
  for (const d of docs) {
    docsByCode.set(d.code, d);
  }
  return WORKFLOW_DEFINITIONS.map((def) => hydrateDefinition(def, docsByCode));
}

export function getDefaultChecklistForWorkflow(workflowKey: string): string[] {
  const found = WORKFLOW_DEFINITIONS.find((w) => w.key === workflowKey);
  return found?.defaultChecklist ?? WORKFLOW_DEFINITIONS[WORKFLOW_DEFINITIONS.length - 1].defaultChecklist;
}

/**
 * Khớp quy trình + mẫu văn bản + cán bộ phù hợp cho câu hỏi đã được RAG xác thực.
 */
export function matchWorkflowForQuery(
  db: SqliteDatabase,
  query: string,
  citedCodes: string[]
): WorkflowGuidePayload | null {
  const qNorm = normalizeWorkflowText(query);
  const citedSet = new Set(citedCodes);

  let bestDef: WorkflowDef | null = null;
  let bestScore = 0;

  for (const def of WORKFLOW_DEFINITIONS) {
    let score = 0;
    for (const kw of def.keywords) {
      if (qNorm.includes(kw)) {
        score += kw.includes(" ") ? 4 : 2.5;
      }
    }
    for (const code of def.documentCodes) {
      if (citedSet.has(code)) {
        score += 2;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestDef = def;
    }
  }

  if (!bestDef || bestScore < 2) {
    return null;
  }

  const docs = plainAll<HandbookDocument>(
    db.prepare("SELECT * FROM documents WHERE status = 'approved'").all()
  );
  const docsByCode = new Map<string, HandbookDocument>();
  for (const d of docs) {
    docsByCode.set(d.code, d);
  }

  return hydrateDefinition(bestDef, docsByCode);
}
