CHATGPT TOOLBOX 1.2.0 — Một extension thay thế 3 công cụ

CÀI ĐẶT
1. Giải nén ZIP vào folder riêng.
2. Vào chrome://extensions hoặc edge://extensions.
3. Bật Developer mode → Load unpacked → chọn folder chứa manifest.json.
4. Pin icon ChatGPT Toolbox. Tắt extension Skill Patch Updater riêng cũ nếu còn,
   để tránh hai extension điều khiển cùng một trang. Hai bookmark cũ không cần dùng nữa.

SỬ DỤNG
• Update Skill: mở https://chatgpt.com/skills ở trang danh sách → click icon
  → Update Skill → chọn skill → chọn .patch → Apply & replace.
  Tự tải ZIP gốc (backup), apply đúng hunk/hash, upload ZIP mới, xác nhận
  Replace, đọc lại ZIP mới trong bộ nhớ và kiểm tra từng file thay đổi.
  Có Prepare ZIP only / Save updated ZIP; dừng nếu ngữ cảnh đổi hoặc hash sai.
  Chỉ hỗ trợ unified Git TEXT patch; không binary/rename/copy/symlink/fuzz.

• Dọn ảnh Space: mở Space → Images (English UI, dạng danh sách, bỏ tick mục cũ)
  → icon → Dọn ảnh Space. Thử xóa 1 ảnh hoặc Xóa tất cả ảnh You theo thứ tự.
  Chỉ nhận ảnh có owner You và metadata Image. Có hộp xác nhận trước khi
  bắt đầu, tự xác nhận đúng Delete của từng ảnh, kiểm tra ảnh biến mất.
  Nếu cần dọn hết, bỏ bộ lọc và cuộn lên đầu. Không xóa ảnh của người khác,
  document, folder hay mục không nhận diện được.

• Dọn chat lưu trữ: Settings → Archived chats (English UI) → icon
  → Dọn chat lưu trữ. Chọn từng chat hoặc tất cả chat đang hiển thị,
  nhấn Xóa và xác nhận. Không tự tick các chat mới tải sau khi chạy.
  Nếu click icon làm dialog Archived chats bị mất focus, dùng Alt+Shift+A
  để mở trực tiếp công cụ; có thể đổi phím ở chrome://extensions/shortcuts.

XÓA LÀ VĨNH VIỄN: không tự xóa khi mở công cụ. Esc hoặc nút Dừng chặn
các thao tác tiếp theo; lệnh đã gửi có thể vẫn hoàn tất. Sau khi dừng/lỗi,
kiểm tra lại danh sách, bỏ chọn và mở công cụ lại. Không chạy song song.

QUYỀN VÀ KIỂM THỬ
- activeTab, scripting; chỉ chạy khi người dùng chọn công cụ trên ChatGPT.
- Không thu cookie/token, không upload sang bên ngoài, không API ngầm.
- Không dùng Work/Codex. Tất cả thao tác qua UI hiện có, không thay đổi
  quyền xác nhận hoặc kiểm tra của dịch vụ.
- Đã kiểm thử 3 module trên Chromium fixture: Skill update + Replace +
  verification ZIP không tải dư, ảnh owner/type + cancel + 1/all, archived
  chat chọn riêng/all + cancel + xác minh xóa. Không xóa dữ liệu thật.
- UI ChatGPT có thể thay đổi, nếu không xác định đúng nút/đối tượng sẽ dừng.
  Module Skill dựa trên bản 1.1.1 và luồng v1.1.0 người dùng đã chạy.
- JSZip MIT option; license trong vendor.
