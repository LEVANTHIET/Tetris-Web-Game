# Bản Đồ Tính Năng & Bất Biến Hệ Thống (Feature Map & Invariants)

> AI Agent BẮT BUỘC đọc và cập nhật tài liệu này ở Bước 3 (Brainstorming), Bước 4 (Lập kế hoạch) và Bước 5 (Xác minh).

## 1. Kiến trúc Phân tầng & Ranh giới Thư mục (Profile: `web-js-ui`)

Dự án **Neon Tetris** tuân theo kiến trúc phân tầng ES6 Modules thuần túy (không cần bundler), tách biệt rõ ràng giữa logic trò chơi độc lập môi trường (`core/`) và tầng giao diện/dịch vụ trình duyệt (`ui/`):

| Tầng / Thành phần | Tệp tin thuộc phạm vi | Trách nhiệm chính | Ràng buộc phụ thuộc |
| :--- | :--- | :--- | :--- |
| **`core/`** (Lõi thuần túy) | `core/pieces.js`, `core/board.js`, `core/mode-config.js`, `core/augments-data.js`, `core/engine.js` | Định nghĩa 7 khối chuẩn + `SINGLE` và bảng xoay SRS (`JLSTZ_KICKS`/`I_KICKS`); bàn cờ `20×10`, va chạm, T-Spin, top-out, `triggerPhoenixClear`; cấu hình 5 chế độ (`TIME_ATTACK`, sương mù, blink `EXTREME`); dữ liệu 15 Lõi Neon, Fisher–Yates shuffle & tính điểm; máy trạng thái `createGameEngine`, `hold`, `ngung_dong`, `phuong_hoang`. | **Thuần túy thuật toán & trạng thái**: Cấm tuyệt đối truy cập DOM, `window`, `document`, `localStorage` và cấm import từ `ui/` hoặc `firebase-config.js`. |
| **`ui/`** (Giao diện & Dịch vụ) | `ui/renderer.js`, `ui/audio.js`, `ui/controls.js`, `ui/screens.js`, `ui/firebase-service.js` | Render Canvas (bàn cờ, ghost, stack `Next`/`Hold` 1–2 khối, nhãn `HIDDEN`, sương mù Neon, particles, Phoenix fire, co cỡ font chữ nổi `15px → 8px`); 5 track âm thanh & autoplay unlock; 6 phím tùy chỉnh, chống trùng, `Esc` hủy gán, DAS/ARR động; điều hướng SPA/modal; Firebase Auth & Firestore chống XSS. | Được phép import từ `core/` và `firebase-config.js`; không chứa thuật toán luật chơi lõi. |
| **Điểm ghép nối & Giao diện tĩnh** | `main.js`, `styles.css`, `index.html`, `background.gif`, `sfx/*.mp3` | `main.js` là composition root kết nối `core/` với `ui/` và chạy vòng lặp `requestAnimationFrame` + bộ đếm `1s` (reset `lastTime` khi đóng `augmentModal`). `styles.css` & `index.html` đảm nhiệm giao diện Neon Retro SPA tương thích màn hình `720p–768p`. Tài nguyên âm thanh: `standby.mp3`, `bgm.mp3`, `start.mp3`, `clear.mp3`, `gameover.mp3`. | Dùng đường dẫn tương đối; 4 file monolithic cũ (`game.js`, `ui.js`, `auth.js`, `augments.js`) đã được xóa bỏ hoàn toàn. |
| **Cấu hình & Bảo mật Firebase** | `firebase-config.js`, `firestore.rules` | `firebase-config.js` khởi tạo ứng dụng Firebase SDK `10.8.1` (Auth, Firestore). `firestore.rules` quy định quyền đọc bảng xếp hạng công khai, chỉ chủ tài khoản (`request.auth.uid == userId`) được tạo/cập nhật đúng schema 12 trường, khóa bất biến `email`/`username`, cấm xóa và chặn hạ điểm/số âm. | `firebase-config.js` chỉ export `auth` và `db`. |
| **Kiểm thử & Chốt chặn** | `tests/architecture-smoke.test.mjs`, `tests/bugfixes-security.test.mjs`, `tests/srs-hold.test.mjs`, `tests/modes-timeattack.test.mjs`, `tests/augments-15.test.mjs`, `eslint.config.mjs`, `verify.ps1`, `.github/workflows/verify.yml` | 5 bộ kiểm thử tự động Node.js (`node --test`, **30/30 tests pass**) kiểm tra trực tiếp `core/` và helper `ui/controls.js`, kèm kiểm tra tĩnh Trust Pyramid và CI GitHub Actions (`windows-latest`, `pwsh`). | Chạy tự động trên Node.js không phụ thuộc trình duyệt. |

```mermaid
flowchart TD
    HTML["index.html + styles.css"] --> MAIN["main.js (Composition Root)"]
    MAIN --> UI["ui/ (renderer, audio, controls, screens, firebase-service)"]
    MAIN --> CORE["core/ (pieces, board, mode-config, augments-data, engine)"]
    UI --> CORE
    UI --> FB["firebase-config.js"]
    FB --> RULES["firestore.rules"]
    TESTS["tests/*.test.mjs (30 tests)"] --> CORE
    TESTS --> CTRL["ui/controls.js (pure helpers)"]
```

---

## 2. Luồng Nghiệp Vụ Sống Còn (Critical User / System Flows)

| Mã luồng | Tên luồng tính năng | Điểm vào (Entry Point) | Trạng thái & Tiêu chí Runtime Verification |
| :--- | :--- | :--- | :--- |
| **FLOW-01** | Khởi động SPA & Tài nguyên nền | `index.html` → `main.js` | Tải đầy đủ `styles.css`, `main.js`, `background.gif`, `sfx/*.mp3` không có lỗi HTTP `404`, `console.error` hoặc `Uncaught Exception`. Màn hình Intro hiển thị đúng phong cách Neon Retro và tự động mở khóa phát nhạc chờ (`standby.mp3`) khi người dùng tương tác lần đầu. |
| **FLOW-02** | Xác thực & Hồ sơ người chơi (Auth & Profile) | `authScreen`, `profileModal`, `ui/firebase-service.js` | Đăng ký chờ `await setDoc(...)` rồi cập nhật Profile ngay; Đăng nhập & Quên mật khẩu qua Firebase Auth; nút `BACK TO MENU` (`#btnBackFromAuth`) quay về `introScreen`; mở `profileModal` gọi `refreshProfile()` tự làm mới thống kê đủ **5 chế độ** (`EASY`, `NORMAL`, `HARD`, `EXTREME`, `TIME_ATTACK`). |
| **FLOW-03** | Cài đặt Âm thanh & Phím điều khiển | `settingsModal`, `ui/audio.js`, `ui/controls.js` | Đồng bộ 3 thanh trượt âm lượng mặc định `0.4 / 0.5 / 1.0` lưu `localStorage`, dừng `gameOverSound` khi `Play Again`/`Home`. Tùy chỉnh **6 phím** (`ArrowLeft`, `ArrowRight`, `ArrowDown`, `R`, `Space`, `C` cho `HOLD`), chặn trùng phím không phân biệt hoa/thường, `Esc` hủy gán đang chờ, nút `RESET DEFAULTS` (`#btnResetKeys`) khôi phục mặc định. |
| **FLOW-04** | Gameplay chuẩn, SRS, Hold, DAS/ARR & Pause | `gameScreen`, `core/engine.js`, `core/pieces.js`, `ui/controls.js` | Bàn `20×10`; xoay chuẩn **SRS Wall Kick** (`JLSTZ_KICKS`/`I_KICKS`, 5 phép thử offset); **Hold 1 slot** (`C`, tối đa 1 lần/lượt rơi, nâng lên 2 với `kho_kep`); **DAS/ARR** động (`160ms/45ms`, nâng lên `85ms/18ms` với `gang_tay`, xóa phím giữ khi nhả/`blur`/Pause/modal); Pause bằng `P`/`Esc`. |
| **FLOW-05** | Độ khó cao & Chế độ `TIME_ATTACK` | `modeScreen`, `core/mode-config.js`, `ui/renderer.js` | `HARD` (`350ms`) ẩn `Next` (`HIDDEN`); `EXTREME` (`225ms`) ẩn `Next` + nhấp nháy khối rơi chu kỳ `900ms` (`550ms` hiện / `350ms` ẩn). `TIME_ATTACK` đếm ngược `05:00` (`300s`), giảm `55ms` mỗi `45s` (`500ms` → tối thiểu `160ms`, giữ hệ số `trong_luc`), sương mù che hàng `10..19` trong `120s` cuối (`fogStartRow = 10`). |
| **FLOW-06** | Hệ thống 15 Lõi Công Nghệ Neon | `core/augments-data.js`, `core/engine.js`, `augmentModal` | Đủ **15 lõi duy nhất** (5 Bạc: `thu_ngan`, `trong_luc`, `giai_toa`, `tam_nhin`, `gang_tay`; 6 Vàng: `ky_su`, `vu_cong`, `combo`, `luoi_dien`, `giai_toa_vang`, `kho_kep`; 4 Kim Cương: `thanh_i`, `ho_den`, `ngung_dong`, `phuong_hoang`). Mốc `1500/5000/10000`, Fisher–Yates shuffle, chọn thẻ reset `lastTime = performance.now()`, màu thông báo đúng bậc (`#c0c0c0` / `#ffd700` / `#bc13fe`), `ngung_dong` treo đúng `2000ms`, `phuong_hoang` cứu 1 lần xóa 6 hàng đáy kèm hạt lửa. |
| **FLOW-07** | Bảng xếp hạng 5 tab, Lưu kỷ lục & Game Over biên trên | `leaderboardScreen`, `gameOverScreen`, `core/board.js`, `ui/firebase-service.js` | Bảng xếp hạng **5 tab** dựng 100% bằng `createElement` + `textContent` chống XSS. Lưu cặp kỷ lục `(bestScore, bestTime)` nhất quán cùng ván (`>` ghi đè cặp, `===` lấy `Math.max` thời gian). Game Over biên trên phát hiện chính xác khi `pieceY + r < 0` hoặc va chạm ngay lúc spawn; đóng băng toàn bộ action/`tickFrame`/`tickSecond` sau khi `gameOver = true`. |

> Trạng thái kiểm thử tự động hiện tại: **30/30 tests pass** (`tests/*.test.mjs`) và `verify.ps1` đạt **`EXIT CODE 0`**. Trước khi phát hành, xác minh thêm Runtime trên trình duyệt cho đầy đủ luồng UI `FLOW-01..FLOW-07`.

---

## 3. Các Bất Biến Kỹ Thuật (System Invariants - Không bao giờ được vi phạm)

1. **Giới hạn Quy mô & Độ phức tạp (Zero Code Debt)**:
   - Mỗi tệp mã nguồn (`.js`, `.mjs`, `.ts`): tối đa **350 dòng** (khuyến nghị `<= 300`; riêng `core/engine.js` hiện `312` dòng).
   - Mỗi hàm: tối đa **50 dòng** (khuyến nghị `<= 40`).
   - Độ phức tạp nhánh (Cyclomatic Complexity): tối đa **10** (khuyến nghị `<= 8`).
   - Không để lại code cũ bị comment-out; không sử dụng thẻ tắt linter (`eslint-disable`).
2. **Cô lập tuyệt đối tầng lõi (`core/` Zero DOM)**:
   - Toàn bộ 5 tệp trong `core/` tuyệt đối không tham chiếu `document`, `window`, `localStorage` (kể cả trong comment) và không import từ `ui/` hoặc module phụ thuộc trình duyệt.
   - Mọi logic trong `core/` phải chạy và kiểm thử được trực tiếp bằng Node.js (`node --test`).
3. **Zero Local Hardcode & An toàn XSS / Bảo mật**:
   - Không hardcode đường dẫn tuyệt đối của máy cá nhân (ví dụ `C:\Users\...`) hoặc secret/private key phía server trong mã nguồn.
   - Mọi dữ liệu người dùng và dữ liệu đọc từ Firestore (như tên hiển thị trên Leaderboard và Profile) phải được gắn qua `textContent` (không dùng `innerHTML` cho dữ liệu động) để chống XSS.
   - Triển khai `firestore.rules` lên Firebase Console / CLI để bảo vệ quyền đọc/ghi hồ sơ và bảng xếp hạng. Lưu ý kiến trúc hiện tại để `email` chung trong `users/{userId}` phục vụ Leaderboard công khai; nên tách `users_public`/`users_private` trước khi mở rộng lớn.
4. **Đồng nhất Local–Production (Local–Prod Parity)**:
   - Không dùng thư viện ngoài chưa khóa phiên bản; Firebase SDK được ghim cố định phiên bản `10.8.1` qua URL chính thức.
   - Mọi đường dẫn tài nguyên nội bộ (`styles.css`, `main.js`, `background.gif`, `sfx/*.mp3`) là đường dẫn tương đối để chạy đồng nhất trên Live Server / `python -m http.server 5500` cục bộ lẫn static hosting production.
5. **Chốt chặn Xác minh Tự động (`verify.ps1` + `node --test`)**:
   - Mọi thay đổi mã nguồn trước khi hoàn tất phải vượt qua `verify.ps1` (`EXIT CODE 0`), bao gồm kiểm tra tĩnh Trust Pyramid và toàn bộ 5 tệp test `node --test tests/*.test.mjs` (**30/30 pass**).
   - Các thay đổi giao diện và luồng tương tác phải được xác minh Runtime trên trình duyệt theo bảng `FLOW-01..FLOW-07` ở Mục 2.
