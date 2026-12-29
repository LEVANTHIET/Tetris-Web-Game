# Bản Đồ Tính Năng & Bất Biến Hệ Thống (Feature Map & Invariants)

> AI Agent BẮT BUỘC đọc và cập nhật tài liệu này ở Bước 3 (Brainstorming), Bước 4 (Lập kế hoạch) và Bước 5 (Xác minh).

## 1. Kiến trúc Phân tầng & Ranh giới Thư mục (Profile: `web-js-ui`)

Dự án **Neon Tetris** tuân theo kiến trúc phân tầng ES6 Modules thuần túy (không cần bundler), tách biệt rõ ràng giữa logic trò chơi độc lập môi trường (`core/`) và tầng giao diện/dịch vụ trình duyệt (`ui/`):

| Tầng / Thành phần | Tệp tin thuộc phạm vi | Trách nhiệm chính | Ràng buộc phụ thuộc |
| :--- | :--- | :--- | :--- |
| **`core/`** (Lõi thuần túy) | `core/pieces.js`, `core/board.js`, `core/augments-data.js`, `core/engine.js` | Định nghĩa khối Tetris & xoay SRS, bàn chơi `20×10` & va chạm/T-Spin/xóa dòng, dữ liệu & tính điểm Lõi Công Nghệ Neon, máy trạng thái game loop (`createGameEngine`). | **Thuần túy thuật toán & trạng thái**: Cấm tuyệt đối truy cập DOM, `window`, `document`, `localStorage` và cấm import từ `ui/` hoặc `firebase-config.js`. |
| **`ui/`** (Giao diện & Dịch vụ) | `ui/renderer.js`, `ui/audio.js`, `ui/controls.js`, `ui/screens.js`, `ui/firebase-service.js` | Render Canvas (bàn chơi, ghost, next/hold, particles, floating text, sương mù), quản lý âm thanh & mở khóa autoplay, gán phím & DAS/ARR, điều hướng SPA/modal, giao tiếp Firebase Auth & Firestore. | Được phép import từ `core/` và `firebase-config.js`; không chứa thuật toán luật chơi lõi. |
| **Điểm ghép nối & Giao diện tĩnh** | `main.js`, `styles.css`, `index.html`, `background.gif`, `sfx/*.mp3` | `main.js` là composition root kết nối `core/` với `ui/` và chạy vòng lặp `requestAnimationFrame` + bộ đếm `1s`. `styles.css` & `index.html` đảm nhiệm giao diện Neon Retro SPA. Tài nguyên âm thanh gồm `standby.mp3`, `bgm.mp3`, `start.mp3`, `clear.mp3`, `gameover.mp3`. | Dùng đường dẫn tương đối; không nhúng CSS/JS monolithic cũ (`game.js`, `ui.js`, `auth.js`, `augments.js` bị loại bỏ sau khi tái cấu trúc Wave 1). |
| **Cấu hình & Bảo mật Firebase** | `firebase-config.js`, `firestore.rules` | `firebase-config.js` khởi tạo ứng dụng Firebase SDK `10.8.1` (Auth, Firestore). `firestore.rules` quy định quyền đọc/ghi và ràng buộc dữ liệu Firestore ở phía server. | `firebase-config.js` chỉ export `auth` và `db`; `firestore.rules` bảo vệ tính toàn vẹn hồ sơ & bảng xếp hạng. |
| **Kiểm thử & Chốt chặn** | `tests/*.test.mjs`, `eslint.config.mjs`, `verify.ps1` | Kiểm thử tự động Node.js (`node --test`) trực tiếp trên `core/`, kiểm tra tĩnh ESLint/Trust Pyramid và script tổng hợp `verify.ps1`. | `tests/` kiểm thử API `core/` mà không phụ thuộc DOM trình duyệt. |

```mermaid
flowchart TD
    HTML["index.html + styles.css"] --> MAIN["main.js (Composition Root)"]
    MAIN --> UI["ui/ (renderer, audio, controls, screens, firebase-service)"]
    MAIN --> CORE["core/ (pieces, board, augments-data, engine)"]
    UI --> CORE
    UI --> FB["firebase-config.js"]
    FB --> RULES["firestore.rules"]
    TESTS["tests/*.test.mjs (node --test)"] --> CORE
```

> Ghi chú trạng thái: Lõi `augments-data.js` ở Wave 1 chuyển giao đầy đủ 11 Lõi Công Nghệ hiện có (3 Bạc, 5 Vàng, 3 Kim Cương) và được mở rộng thêm 4 lõi mới lên tổng cộng **15 lõi** ở Wave 5; `firestore.rules` được thiết lập cùng đợt siết bảo mật dữ liệu Firestore.

---

## 2. Luồng Nghiệp Vụ Sống Còn (Critical User / System Flows)

| Mã luồng | Tên luồng tính năng | Điểm vào (Entry Point) | Kết quả kỳ vọng & Tiêu chí Runtime Verification |
| :--- | :--- | :--- | :--- |
| **FLOW-01** | Khởi động SPA & Tài nguyên nền | `index.html` → `main.js` | Tải đầy đủ `styles.css`, `main.js`, `background.gif`, `sfx/*.mp3` không có lỗi HTTP `404`, `console.error` hoặc `Uncaught Exception`. Màn hình Intro hiển thị đúng phong cách Neon Retro và tự động mở khóa phát nhạc chờ (`standby.mp3`) khi người dùng thực hiện tương tác đầu tiên. |
| **FLOW-02** | Xác thực & Hồ sơ người chơi (Auth & Profile) | `authScreen`, `profileModal`, `ui/firebase-service.js` | Đăng ký chờ hoàn tất ghi hồ sơ `setDoc` trước khi chuyển trạng thái; Đăng nhập hoạt động ổn định; Quên mật khẩu gửi email khôi phục qua Firebase Auth; nút `BACK TO MENU` quay đúng màn hình chính; mở Profile tự động làm mới dữ liệu kỷ lục của đủ **5 chế độ** (`EASY`, `NORMAL`, `HARD`, `EXTREME`, `TIME_ATTACK`). |
| **FLOW-03** | Cài đặt Âm thanh & Phím điều khiển | `settingsModal`, `ui/audio.js`, `ui/controls.js` | Điều chỉnh độc lập 3 thanh trượt âm lượng (`volStandby`, `volGameplay`, `volSFX`) lưu vào `localStorage`. Hỗ trợ tùy chỉnh **6 phím** (`left`, `right`, `down`, `rotate`, `drop`, và `HOLD`), chặn gán trùng phím, nhấn `Esc` để hủy thao tác gán phím đang chờ, và nút `RESET DEFAULTS` khôi phục đúng bộ phím & cấu hình mặc định. |
| **FLOW-04** | Gameplay chuẩn, SRS, Hold, DAS/ARR & Pause | `gameScreen`, `core/engine.js`, `ui/controls.js` | Rơi, khóa gạch, xóa hàng và tính điểm chính xác trên bàn `20×10`; xoay khối theo chuẩn **SRS Wall Kick** (`JLSTZ`/`I`); **Hold 1 slot** hoạt động đúng quy tắc mỗi lượt thả; di chuyển ngang mượt với cơ chế **DAS/ARR**; tạm dừng/tiếp tục ổn định bằng phím `P`/`Esc` hoặc nút Pause mà không bị nhảy khung hình. |
| **FLOW-05** | Độ khó cao & Chế độ `TIME_ATTACK` | `modeScreen`, `core/engine.js`, `ui/renderer.js` | `HARD` ẩn khối dự bị `Next`; `EXTREME` ẩn khối `Next` đồng thời làm nhấp nháy gạch đang rơi (`isPieceVisible`). `TIME_ATTACK` đếm ngược từ `05:00`, tăng tốc độ rơi sau mỗi `45s`, và kích hoạt hiệu ứng sương mù che khuất dần trong `120s` cuối (`fogStartRow`). |
| **FLOW-06** | Hệ thống 15 Lõi Công Nghệ Neon | `core/augments-data.js`, `augmentModal` | Đạt các mốc điểm `1500` (Bạc), `5000` (Vàng), `10000` (Kim Cương) mở modal chọn 3 thẻ ngẫu nhiên (Fisher–Yates, hỗ trợ không bỏ sót mốc nếu điểm nhảy vượt nhiều ngưỡng). Chọn thẻ xong phải **reset `lastTime`** để chống giật `deltaMs` khi resume game loop. Đầy đủ 15 lõi (11 lõi nền + 4 lõi mới bổ sung đúng hiệu ứng trong `core/` và `ui/`). |
| **FLOW-07** | Bảng xếp hạng 5 tab, Lưu kỷ lục & Game Over biên trên | `leaderboardScreen`, `gameOverScreen`, `core/board.js`, `ui/firebase-service.js` | Bảng xếp hạng hiển thị đủ **5 tab** tương ứng 5 chế độ, dựng DOM bằng `textContent` chống XSS tuyệt đối. Khi kết thúc ván, lưu cặp kỷ lục `(bestScore, bestTime)` nhất quán (cùng thuộc một lần lập kỷ lục). Điều kiện **Game Over biên trên** phát hiện chính xác khi khóa khối vượt biên (`pieceY < 0` hoặc tràn vùng sinh khối). |

---

## 3. Các Bất Biến Kỹ Thuật (System Invariants - Không bao giờ được vi phạm)

1. **Giới hạn Quy mô & Độ phức tạp (Zero Code Debt)**:
   - Mỗi tệp mã nguồn (`.js`, `.mjs`, `.ts`): tối đa **350 dòng** (khuyến nghị `<= 300`).
   - Mỗi hàm: tối đa **50 dòng** (khuyến nghị `<= 40`).
   - Độ phức tạp nhánh (Cyclomatic Complexity): tối đa **10** (khuyến nghị `<= 8`).
   - Không để lại code cũ bị comment-out; không sử dụng thẻ tắt linter (`eslint-disable`).
2. **Cô lập tuyệt đối tầng lõi (`core/` Zero DOM)**:
   - Toàn bộ tệp trong `core/` tuyệt đối không tham chiếu `document`, `window`, `localStorage` và không import từ `ui/` hoặc module phụ thuộc trình duyệt (tránh cả việc nhắc trực tiếp chuỗi bị kiểm tra tĩnh trong comment).
   - Mọi logic trong `core/` phải chạy và kiểm thử được trực tiếp bằng Node.js (`node --test`).
3. **Zero Local Hardcode & An toàn XSS / Bảo mật**:
   - Không hardcode đường dẫn tuyệt đối của máy cá nhân (ví dụ `C:\Users\...`) hoặc secret/private key phía server trong mã nguồn.
   - Mọi dữ liệu người dùng và dữ liệu đọc từ Firestore (như tên hiển thị trên Leaderboard và Profile) phải được gắn qua `textContent` (không dùng `innerHTML` cho dữ liệu động) để chống XSS.
   - Truy cập dữ liệu Firestore tuân thủ ràng buộc trong `firestore.rules`.
4. **Đồng nhất Local–Production (Local–Prod Parity)**:
   - Không dùng thư viện ngoài chưa khóa phiên bản; Firebase SDK được ghim cố định phiên bản `10.8.1` qua URL chính thức.
   - Mọi đường dẫn tài nguyên nội bộ (`styles.css`, `main.js`, `background.gif`, `sfx/*.mp3`) là đường dẫn tương đối để chạy đồng nhất trên Live Server cục bộ lẫn static hosting production.
5. **Chốt chặn Xác minh Tự động (`verify.ps1` + `node --test`)**:
   - Mọi thay đổi mã nguồn trước khi hoàn tất phải vượt qua `verify.ps1` (`EXIT CODE 0`), bao gồm kiểm tra tĩnh Trust Pyramid và toàn bộ bộ test tự động `node --test tests/*.test.mjs`.
   - Các thay đổi giao diện và luồng tương tác phải được xác minh Runtime trên trình duyệt theo bảng `FLOW-01..FLOW-07` ở Mục 2.
