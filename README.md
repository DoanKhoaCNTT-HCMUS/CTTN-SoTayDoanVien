# Sổ tay Đoàn viên thông minh — Đoàn Khoa Công nghệ Thông tin (ĐH KHTN, ĐHQG-HCM)

Ứng dụng web full-stack được xây dựng dựa trên **Đề án Công trình thanh niên “Sổ tay Đoàn viên thông minh” (Nhiệm kỳ 2025 - 2027, giai đoạn 2026 - 2027)** của Đoàn TNCS Hồ Chí Minh Khoa Công nghệ Thông tin, Trường Đại học Khoa học Tự nhiên, ĐHQG-HCM (FIT-HCMUS).

## Tính năng chính

- **Trang chủ (`/`)**: Khung hỏi nhanh Trợ lý AI RAG, 4 câu hỏi gợi ý phổ biến, lưới Truy cập nhanh theo số liệu thời gian thực và danh sách văn bản mới cập nhật.
- **Trợ lý AI RAG (`/assistant`)**:
  - Hỏi đáp đa lượt dựa trên kho văn bản thật đã được kiểm duyệt (`199-QĐ/ĐTN`, `273-TB/ĐTN`, `09-HD/ĐTN`, Quy chuẩn Truyền thông, Đoàn phí, Biên bản Phát triển Đảng/Chuyển Đảng chính thức...).
  - Tự động đính kèm **Thẻ Quy trình từng bước**, **Mẫu văn bản gốc** (xem trước, sao chép mẫu, tải trực tiếp file `.docx` / `.xlsx` / `.pdf` / `.md`) và **Thông tin Cán bộ phụ trách**.
  - Mọi câu trả lời đều gắn trích dẫn `[1]`, `[2]`, hỗ trợ phản hồi hữu ích và tự động điều hướng sang **Hộp thư thắc mắc** khi chưa đủ dữ liệu xác thực.
- **Kho tri thức văn bản Đoàn (`/knowledge`)**: Tìm kiếm toàn văn, lọc theo 6 danh mục, xem trước chi tiết và tải trực tiếp file gốc từ `kb-assets/` hoặc `../knowledge-base`.
- **Góc Chi đoàn (`/branch`)**:
  - **7 quy trình nghiệp vụ chuẩn**: Phát triển Đảng & Chuyển Đảng chính thức (Đảng bộ), Tổ chức hoạt động Chi đoàn, Thanh niên tiên tiến làm theo lời Bác, Ghi nhận Điểm rèn luyện, Đoàn phí, 5 Quy chuẩn Truyền thông, Đại hội Chi đoàn.
  - **Kho toàn bộ 22 mẫu văn bản & quy chuẩn đính kèm** (lọc theo nhóm, xem trước, sao chép nhanh, tải file gốc).
  - **Checklist tiến độ hồ sơ** lưu SQLite riêng theo từng quy trình và **Danh bạ Cán bộ Đoàn Khoa & Đoàn Trường phụ trách**.
- **Hộp thư thắc mắc (`/inbox`)**: Gửi câu hỏi kèm tệp đính kèm (PDF, DOCX, JPG, PNG tối đa 10MB), lọc theo trạng thái xử lý và xem phản hồi chính thức từ BCH Đoàn Khoa.
- **Địa chỉ đỏ (`/red-addresses`)**: Tra cứu di tích lịch sử – văn hóa TP.HCM, xem gợi ý sinh hoạt chuyên đề và đăng ký **Hành trình về nguồn** cho Chi đoàn.
- **Bảng điều khiển quản trị (`/admin`)**: Kiểm soát truy cập theo vai trò (RBAC), quản lý & duyệt văn bản, nút **Đồng bộ & Vectorize KB** (tự động lọc bỏ file chứa dữ liệu cá nhân/PII), trả lời Hộp thư (có tùy chọn chuyển thành FAQ), danh sách Ban Điều hành theo Đề án và nhật ký kiểm duyệt.

## Kiến trúc & Công nghệ

- **Frontend & Backend**: Next.js 15 (App Router, TypeScript), React 19, Tailwind CSS v3.4 (`@tailwindcss/forms`).
- **Cơ sở dữ liệu**: SQLite tích hợp sẵn trong Node.js 24 (`node:sqlite` `DatabaseSync`), tự động seed tại `data/sotay.db` (local) hoặc `/tmp/sotay-data/sotay.db` (trên Vercel).
- **AI & Hybrid RAG Engine**:
  - **Chạy Local**: Hybrid Retrieval kết hợp **BM25 + Bigram + Từ điển viết tắt HCMUS** và **Dense Vector Embedding** (`Xenova/multilingual-e5-small` 384 chiều lưu trong SQLite BLOB) qua Reciprocal Rank Fusion (`RRF_K = 20`).
  - **Chạy trên Vercel (`VERCEL=1`)**: Tự động chuyển sang chế độ siêu nhẹ **BM25 + Từ điển viết tắt HCMUS + Workflow Guide** (tắt ONNX local để tối ưu serverless), kết hợp **DeepSeek API (`deepseek-flash`)** với Context Caching.

## Tài khoản mẫu (Demo)

| Vai trò | Họ và tên | Email | Mật khẩu |
| --- | --- | --- | --- |
| Đoàn viên | Nguyễn Văn An | `an.nguyen@student.hcmus.edu.vn` | `doanvien2026` |
| Cán bộ Chi đoàn | Văn Quốc Thịnh | `thinh.van@fit.hcmus.edu.vn` | `canbo2026` |
| Trưởng ban Điều hành (Admin) | Lương Trung Kiên | `kien.luong@fit.hcmus.edu.vn` | `admin2026` |

## Cài đặt & Chạy Local

Yêu cầu **Node.js 24.x** (tích hợp `node:sqlite`).

```bash
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:3000`.

### Build Production & Đồng bộ `kb-assets/`

```bash
# Nếu cập nhật thêm tài liệu sạch ở thư mục ../knowledge-base
npm run sync:kb-assets

npm run build
npm run start
```

### Biến môi trường (`.env.local`)

Sao chép `.env.example` thành `.env.local` và điền `DEEPSEEK_API_KEY`:

```env
SESSION_SECRET=sotay-doanvien-fit-hcmus-2026-secret
DEEPSEEK_API_KEY=<your-deepseek-api-key>
DEEPSEEK_MODEL=deepseek-flash
DEEPSEEK_BASE_URL=https://api.deepseek.com
```

## Deploy lên Vercel

Repository này đã sẵn sàng deploy trực tiếp lên **Vercel** (không cần chỉnh Root Directory):

1. Import repository `DoanKhoaCNTT-HCMUS/CTTN-SoTayDoanVien` trên Vercel (Node.js `24.x` đã được khai báo trong `package.json`).
2. Vào **Project Settings -> Environment Variables** và thêm:
   - `DEEPSEEK_API_KEY`: API key DeepSeek của bạn
   - `DEEPSEEK_MODEL`: `deepseek-flash`
   - `SESSION_SECRET`: chuỗi bí mật ngẫu nhiên bất kỳ
3. Bấm **Deploy**. Toàn bộ 22 tài liệu/mẫu văn bản sạch trong `kb-assets/` sẽ được đóng gói cùng Serverless Function để tra cứu và tải file gốc trực tiếp.
