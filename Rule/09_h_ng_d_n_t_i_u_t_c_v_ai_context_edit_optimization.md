# QUY TẮC TỐI ƯU HÓA NGỮ CẢNH & CHỈNH SỬA CHO AI (AI OPTIMIZATION RULES)

*Bắt buộc đọc file này trước khi thực thi để tiết kiệm Token, tránh làm rối code cũ và tối ưu tốc độ sinh code.*

## 1. Quy tắc "Chỉ sửa những gì cần sửa" (Targeted Edits)
- **KHÔNG BAO GIỜ** in (output) lại toàn bộ nội dung của một file lớn nếu chỉ cần sửa vài dòng.
- Hãy sử dụng công cụ thay thế / diff / patch (nếu có) của IDE (như Cursor/Windsurf) hoặc chỉ in ra đoạn code cần sửa kèm theo một chút context trước/sau đoạn đó.
- Ví dụ:
  ```typescript
  // ... (giữ nguyên các import)
  export function summarizeAssignment() {
    // Sửa logic ở đây
  }
  // ... (giữ nguyên phần còn lại)
  ```

## 2. Quy tắc Tìm kiếm thay vì Đọc toàn bộ (Search over Scan)
- Trước khi thêm một tính năng mới, hãy dùng công cụ tìm kiếm trong file (grep/search AST) để xem hàm/component đó đã tồn tại chưa.
- **KHÔNG đọc toàn bộ** dự án hoặc những file không liên quan. Ví dụ: Đang sửa UI của `Button`, đừng đọc code của `docx-parser.ts`.

## 3. Quy tắc "Đọc Schema trước tiên" (Schema-First Approach)
- Bất cứ khi nào cần tạo Component UI mới hoặc API mới, **PHẢI** đọc qua file `src/schema/portfolio.schema.ts` (bản chính) và `beta/core/types.ts` + `beta/ARCHITECTURE_AND_TOPFOLIO.md` (bản v2 trong `beta/`) trước để chắc chắn prop types và data payload là chính xác.
- Tuyệt đối không tự bịa ra cấu trúc dữ liệu không khớp với Zod schema đã định nghĩa.

## 4. Quy tắc Từng Bước Nhỏ (Incremental Verification)
- Thay vì code liên tục 10 file rồi mới chạy thử, hãy:
  1. Code 1 logic hoặc 1 UI component.
  2. Dừng lại, tự kiểm tra bằng `npx.cmd tsc --noEmit` và bộ test tương ứng (`npm.cmd run test:e2e:beta` cho `beta/`, hoặc `npm.cmd run test:e2e` cho bản chính).
  3. Nếu ổn định (không có lỗi đỏ / TS error), mới chuyển sang file tiếp theo.
- Hãy luôn check TypeScript sau khi lưu file.

## 5. Xử lý Lỗi (Bug Fixing Protocol)
- Khi gặp một lỗi do người dùng paste vào, **ĐỪNG VỘI VÀNG ĐOÁN**.
- Hãy xin phép dùng tool đọc chính xác file đang bị lỗi, check lại types, in log, sau đó đề xuất đoạn code sửa cực kỳ tập trung.

## 6. Quy tắc tiếp tục công việc, bảo toàn R3 và an toàn Context
- Khi người dùng yêu cầu đọc/sửa/nâng cấp repo, được phép đọc các file liên quan và thực hiện thay đổi trong phạm vi đã yêu cầu; không xin phép lại cho từng file hoặc từng bước thông thường.
- Nếu người dùng yêu cầu cập nhật tài liệu, không dừng ở việc đề xuất: cập nhật trực tiếp task, handover và checkpoint cần thiết rồi ghi lại trạng thái thật.
- Với công việc nhiều phần hoặc có thể bị ngắt, cập nhật `Rule/10_live_progress_upgrade.md` sau mỗi mốc tích hợp/test để agent khác tiếp tục mà không phải suy đoán.
- **Khóa phạm vi R3 (`portfolio-v2` / `beta/`):** Khi phát triển Portfolio v2, **TUYỆT ĐỐI KHÔNG** sửa nhánh `main`, `src/` ngoài thin wrappers `src/app/beta/**`, `data/`, `public/`, `references/`, `tests/`, hay chạy `day-len-vercel.bat`.
- **An toàn cổng 3000 & `.next`:** Không dừng server người dùng đang dùng, không giải phóng cổng 3000, và không xóa/ghi đè `.next` (`Remove-Item .next` / `rm -rf .next`) khi server đang chạy. Dùng `reuseExistingServer: true` cho Playwright; nếu build production thì dùng output directory cô lập.
- **Vệ sinh ngữ cảnh (Context Hygiene):** **KHÔNG đọc toàn bộ `Rule/cong_viec.md`** (~16,7 MB nhật ký lịch sử kèm ảnh base64 đã đóng băng); chỉ đọc các tài liệu điều phối hiện hành `Rule/00`–`10` và `beta/ARCHITECTURE_AND_TOPFOLIO.md`.
- Phân biệt test đã chạy, test chưa chạy, test lỗi và trạng thái historical. Không ghi “hoàn tất” khi còn integration hoặc kiểm tra chưa xác nhận.
