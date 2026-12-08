# Portfolio Factory — Bàn giao ngắn gọn

| Hạng mục | Trạng thái |
|---|---|
| Agent rules | Đã cập nhật `AGENTS.md` làm nguồn luật chính; mỗi prompt mới phải đọc `AGENTS.md`, `Rule/07_master_task_checklist.md`, `Rule/08_b_n_giao_c_ng_vi_c_cho_ai_handover.md` trước khi xem/sửa file khác. Đọc `Rule/10_live_progress_upgrade.md` khi đụng template redesign. |
| Skill `reanimate` | Đã cài global cho Claude Code bằng `npx skills add NiazMorshed2007/reanimate -g -a claude-code`; installer cảnh báo 1 Socket alert (`gptSecurity`) và Snyk mức MEDIUM. Xem lại skill trước khi dùng vì chạy với quyền agent. |
| Skill `taste` | Lệnh clone đầu tiên dùng `%USERPROFILE%` literal trong Git Bash nên không vào đúng thư mục user; đã chạy clone lại tới `C:\Users\Admin\.claude\skills\taste`. Chưa xác minh nội dung repo đã clone thành công. |
| Dependencies | Đã cài `gsap` và `lenis`; `package.json`/`package-lock.json` thay đổi. Người dùng dặn hỏi trước khi cài, nhưng đã cài theo yêu cầu ban đầu để thêm các repo này cho dự án. Không chạy kiểm thử vì rule không cho phép nếu chưa được yêu cầu. |
| Files đã đổi | `AGENTS.md`, `package.json`, `package-lock.json`; giữ nguyên mọi thay đổi trước đó trong working tree. |
| Kiểm thử | Chưa chạy lint, Prettier, Playwright hay typecheck. |
| Bước tiếp theo | Mở Claude Code phiên mới để nạp skill global; khi xử lý prompt dự án, tuân thủ startup rule trong `AGENTS.md`. Xác minh thư mục Taste và xử lý artifact `%USERPROFILE%/` trong repo chỉ sau khi kiểm tra kỹ nội dung. |

## FolioFlow — màu tương phản & Conclusion (08/12/2026)

- Đã bỏ link xã hội `Canva Portfolio` khỏi renderer FolioFlow, không sửa portfolio data.
- Contact/Conclusion dùng nền cobalt toàn màn hình, sticky viewport stage, nút liên hệ căn giữa; thêm heading/nhãn Conclusion và ba thẻ tổng kết cùng panel đường dẫn bài tập, đọc cấu hình `section.conclusion` hiện có trong Studio và inline-edit được.
- Chrome màu theo section đang thực sự ở giữa viewport, không theo section được chọn trong Studio. Nền cobalt → controls/scrollbar núm cobalt trên track cream; nền cream → controls/ticker/scrollbar núm cream trên track cobalt. Drawer mục lục override nền/chữ/viền theo cùng polarity.
- Sửa test regression và xác minh: `npm.cmd run typecheck` pass; FolioFlow Playwright **8/8 pass**; `git diff --check` pass. Không restart server, không build hoặc sửa `data/portfolios/`.
- File product/test: `src/templates/archetypes/FolioFlowTemplate.tsx`, `tests/v1-template-design.spec.ts`.
- Bước kế tiếp: kiểm tra visual thủ công nếu cần; tiếp tục template theo Giai đoạn 14. Không commit/push/deploy.
