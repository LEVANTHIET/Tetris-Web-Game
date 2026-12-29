# 🕹️ Neon Tetris: Retro Arcade SPA

![Neon Tetris Background](background.gif)

## 📖 Giới thiệu Dự án
**Neon Tetris** là tựa game xếp gạch phong cách **Retro Cyberpunk / Synthwave** được xây dựng dưới dạng **Single Page Application (SPA)** bằng **Vanilla JavaScript (ES6 Modules)**, **HTML5 Canvas** và **CSS3** — không cần bundler. Dự án tích hợp xác thực tài khoản, bảng xếp hạng toàn cầu thời gian thực qua Firebase, cơ chế **Pro-Tetris** (`SRS`, `Hold`, `DAS/ARR`, `T-Spin`, `Ghost Block`) và hệ thống **15 Lõi Công Nghệ Neon** theo phong cách Roguelike.

## 🛠️ Công nghệ & Kiến trúc Phân tầng
- **Frontend:** HTML5 (Canvas API), CSS3 (Flexbox, Grid, Responsive `@media`), Vanilla JS (ES6 Modules).
- **Backend / BaaS:** Firebase SDK `10.8.1` (Authentication Email/Password & Cloud Firestore).
- **Kiểm thử & Chất lượng:** Node.js built-in test runner (`node --test`), ESLint (`eslint.config.mjs`), chốt chặn `verify.ps1` và GitHub Actions (`.github/workflows/verify.yml`).

```text
Tetris-Web-Game/
├── core/                        # Tầng lõi thuần túy (Zero DOM, chạy độc lập trên Node.js)
│   ├── pieces.js                # Ma trận 7 khối chuẩn + SINGLE, xoay SRS (JLSTZ_KICKS / I_KICKS), RNG
│   ├── board.js                 # Bàn cờ 20×10, va chạm, ghost, T-Spin, khóa/xóa hàng, top-out, Phoenix clear
│   ├── mode-config.js           # Cấu hình 5 chế độ, tốc độ TIME_ATTACK, sương mù, chu kỳ nhấp nháy EXTREME
│   ├── augments-data.js         # Dữ liệu 15 Lõi Neon, Fisher–Yates shuffle, mốc điểm & tính điểm
│   └── engine.js                # Máy trạng thái game loop (createGameEngine), Hold, Time Stasis, Phoenix
├── ui/                          # Tầng giao diện, âm thanh, điều khiển & Firebase
│   ├── renderer.js              # Render Canvas, ghost, Next/Hold stack (1–2 khối), sương mù, particles & text fit
│   ├── audio.js                 # 5 track SFX/BGM, volume localStorage (0.4/0.5/1.0), autoplay unlock
│   ├── controls.js              # 6 phím tùy chỉnh, chống trùng phím, Esc hủy gán, DAS/ARR động
│   ├── screens.js               # Điều hướng màn hình SPA & quản lý modal (Profile, Settings, Augment, Pause...)
│   └── firebase-service.js      # Auth (chờ setDoc khi đăng ký), Profile refresh 5 chế độ, Leaderboard chống XSS
├── tests/                       # Bộ kiểm thử tự động Node.js (30/30 tests pass)
│   ├── architecture-smoke.test.mjs
│   ├── bugfixes-security.test.mjs
│   ├── srs-hold.test.mjs
│   ├── modes-timeattack.test.mjs
│   └── augments-15.test.mjs
├── main.js                      # Composition root kết nối core/ với ui/ và vòng lặp rAF + timer 1s
├── index.html                   # Giao diện SPA Neon Retro
├── styles.css                   # Toàn bộ CSS tách riêng, tương thích màn hình 720p–768p
├── firebase-config.js           # Khởi tạo Firebase App, Auth, Firestore (export auth, db)
├── sfx/                         # standby.mp3, bgm.mp3, start.mp3, clear.mp3, gameover.mp3
├── background.gif               # Ảnh nền động Retro
├── eslint.config.mjs            # Quy tắc lint & giới hạn độ phức tạp
├── verify.ps1                   # Chốt kiểm định Trust Pyramid + chạy toàn bộ node --test
├── FEATURE_MAP.md               # Bản đồ tính năng, luồng FLOW-01..07 & bất biến hệ thống
└── firestore.rules              # (Cần bổ sung trước khi triển khai rules lên Firebase CLI)
```

> Lưu ý: Tầng `core/` tuyệt đối không truy cập DOM (`document`, `window`, `localStorage`) và không import từ `ui/`.

## 🎮 5 Chế độ Chơi
| Chế độ | Tốc độ rơi khởi điểm | Hiển thị `Next` | Cơ chế đặc biệt |
| :--- | :---: | :---: | :--- |
| **EASY** | `700ms` | 1 khối | Nhịp độ nhẹ nhàng, phù hợp làm quen. |
| **NORMAL** | `500ms` | 1 khối | Trải nghiệm tiêu chuẩn cân bằng. |
| **HARD** | `350ms` | Ẩn (`HIDDEN`) | Không xem trước khối kế tiếp (khôi phục 1 khối khi chọn lõi *Cyber Vision*). |
| **EXTREME** | `225ms` | Ẩn (`HIDDEN`) | Ẩn `Next` và **nhấp nháy khối đang rơi** theo chu kỳ `900ms` (`550ms` hiện / `350ms` ẩn). |
| **TIME ATTACK** | `500ms` → tối thiểu `160ms` | 1 khối | Đếm ngược **`05:00`** (`300s`); cứ mỗi `45s` giảm `55ms` (`500 → 445 → 390 → 335 → 280 → 225 → 170 → 160ms`). Ở **`120s` cuối**, lớp sương mù Neon che khuất hàng `10..19`. |

## ✨ Tính năng & Cơ chế Pro-Tetris
- **Xoay chuẩn SRS (Super Rotation System):** 4 trạng thái xoay `0 / R / 2 / L` kèm bảng Wall Kick riêng biệt `JLSTZ_KICKS` và `I_KICKS` (5 phép thử offset).
- **Hold Block (`C`):** Cất/hoán đổi khối rơi (mặc định 1 slot, 1 lần/lượt rơi; mở rộng lên 2 slot / 2 lần/lượt với lõi *Dual Hold*).
- **Di chuyển mượt DAS/ARR:** Phản hồi ngang chuẩn `DAS = 160ms`, `ARR = 45ms` (đọc động từ engine; tự nâng cấp lên `85ms / 18ms` với lõi *Magic Gloves*). Tự xóa trạng thái phím giữ khi nhả phím, mất focus, mở modal, Pause hoặc Game Over.
- **T-Spin, Ghost Block & Particle Effects:** Phát hiện T-Spin, bóng chiếu đáy, hiệu ứng hạt nổ hàng, hạt lửa Phượng Hoàng và chữ nổi tự động co cỡ font (`15px → 8px`) vừa khung `284px`.
- **Pause & An toàn khung hình:** Tạm dừng/tiếp tục bằng phím **`P`** (khi không gán cho thao tác khác) hoặc **`Esc`**. Chọn xong Lõi Công Nghệ tự động reset `lastTime` để tránh nhảy `deltaMs`.
- **Phím mặc định & Tùy chỉnh (Settings):**
  - `ArrowLeft` (Trái), `ArrowRight` (Phải), `ArrowDown` (Rơi mềm), `R` (Xoay), `Space` (Hard Drop), `C` (Hold).
  - Chặn gán trùng phím không phân biệt hoa/thường, nhấn `Esc` để hủy thao tác chờ gán phím, nút **`RESET DEFAULTS`** khôi phục bộ phím mặc định.
  - 3 thanh trượt âm lượng lưu riêng trong `localStorage`: Standby (`0.4`), Gameplay (`0.5`), SFX (`1.0`).
- **Tài khoản, Hồ sơ & Bảo mật Bảng xếp hạng:**
  - Đăng ký chờ hoàn tất `setDoc` rồi cập nhật Profile ngay; Quên mật khẩu gửi email qua Firebase Auth; nút **`BACK TO MENU`** quay về Intro.
  - Profile tự làm mới thống kê Firestore cho đủ **5 chế độ** mỗi lần mở modal.
  - Khi lập kỷ lục mới, lưu cặp `(bestScore, bestTime)` nhất quán cùng ván chơi (chỉ lấy thời gian lớn hơn khi điểm bằng nhau).
  - **Leaderboard 5 tab** dựng 100% bằng `document.createElement` + `textContent` nhằm **chống XSS tuyệt đối**.
  - Phát hiện **Game Over biên trên** chính xác khi khóa khối có ô vượt trần (`pieceY + r < 0`) hoặc va chạm ngay lúc spawn.

## 💎 Hệ thống 15 Lõi Công Nghệ Neon
Khi đạt mốc điểm **`1,500` (Bạc)**, **`5,000` (Vàng)** và **`10,000` (Kim Cương)**, trò chơi tạm dừng và mở bảng chọn 3 thẻ ngẫu nhiên bằng thuật toán **Fisher–Yates Shuffle** (tự xếp hàng đầy đủ nếu điểm vượt nhiều mốc cùng lúc).

### ⚪ Bậc Bạc (`silver` — Mốc `1,500` điểm, 5 lõi)
| ID | Tên lõi | Hiệu ứng (từ `core/augments-data.js`) |
| :--- | :--- | :--- |
| `thu_ngan` | 💰 **Score Booster** | Tăng `20%` điểm cho Single / Double Clear. |
| `trong_luc` | 🪶 **Low Gravity** | Giảm `15%` tốc độ rơi tự động (giữ nguyên hệ số qua các bậc tăng tốc `TIME_ATTACK`). |
| `giai_toa` | 🎁 **Care Package** | Nhận ngay `2,000` điểm thưởng. |
| `tam_nhin` | 👁️ **Cyber Vision** | Xem trước `2` khối Next (khôi phục `1` khối Next ở `HARD` / `EXTREME`). |
| `gang_tay` | 🧤 **Magic Gloves** | Tăng tốc độ phản hồi ngang: `DAS 85ms`, `ARR 18ms`. |

### 🟡 Bậc Vàng (`gold` — Mốc `5,000` điểm, 6 lõi)
| ID | Tên lõi | Hiệu ứng (từ `core/augments-data.js`) |
| :--- | :--- | :--- |
| `ky_su` | 🛠️ **Structural Engineer** | `15%` cơ hội khối kế tiếp là gạch `1×1`. |
| `vu_cong` | 💃 **T-Spin Dancer** | T-Spin nhân `×3` điểm, đổi lại điểm Tetris (4 hàng) giảm `20%`. |
| `combo` | 🔥 **Frenzy Combo** | Mỗi cấp Combo liên tiếp cộng thêm `+20%` điểm thưởng. |
| `luoi_dien` | ⚡ **Neon Power Grid** | Phá `2` hàng cùng lúc sẽ phá hủy thêm hàng dưới đáy. |
| `giai_toa_vang` | 🏆 **Care Package (Gold)** | Nhận ngay `3,500` điểm thưởng. |
| `kho_kep` | 🗂️ **Dual Hold** | Mở rộng Hold thành hàng đợi `2` slot với tối đa `2` lần đổi mỗi lượt gạch. |

### 🟣 Bậc Kim Cương (`prismatic` — Mốc `10,000` điểm, 4 lõi)
| ID | Tên lõi | Hiệu ứng (từ `core/augments-data.js`) |
| :--- | :--- | :--- |
| `thanh_i` | 🪄 **Saint of I-Blocks** | Cứ mỗi `7` khối thả xuống, khối kế tiếp chắc chắn là thanh **`I`**. |
| `ho_den` | 🌌 **Cosmic Black Hole** | Phá `4` hàng cùng lúc sẽ xóa ngẫu nhiên `50%` gạch trên bàn cờ. |
| `ngung_dong` | ⏳ **Time Stasis** | Sau Hard Drop (Space), khối kế tiếp lơ lửng chính xác `2` giây (`2000ms`) trước khi rơi. |
| `phuong_hoang` | 🔥 **Phoenix Rebirth** | Bảo hiểm sinh tử `1` lần/ván: khi chạm trần sẽ xóa sạch `6` hàng đáy kèm hiệu ứng lửa Phượng Hoàng và tiếp tục chơi. |

## 💻 Hướng dẫn Chạy Local, Kiểm thử & Triển khai
### 1. Chạy ứng dụng cục bộ
Vì dự án dùng ES6 Modules, hãy phục vụ qua HTTP server thay vì mở trực tiếp `file://`:
- **Cách 1 (VS Code Live Server):** Cài extension *Live Server* → chuột phải `index.html` → **Open with Live Server**.
- **Cách 2 (Python):** Chạy tại thư mục gốc dự án rồi mở `http://localhost:5500`:
  ```powershell
  python -m http.server 5500
  ```
Đảm bảo có kết nối Internet để tải Google Font và Firebase SDK `10.8.1`.

### 2. Chạy kiểm định tự động (Trust Pyramid + 30 Unit/Property Tests)
```powershell
./verify.ps1
```
Lệnh này kiểm tra giới hạn file/hàm/độ phức tạp, ranh giới `core/` Zero DOM, không `eslint-disable`, không hardcode đường dẫn máy cá nhân và thực thi toàn bộ **5 bộ test (30/30 tests)** bằng `node --test`.

### 3. Triển khai quy tắc bảo mật Firestore
Khi tệp `firestore.rules` đã được cấu hình trong dự án và bạn đã đăng nhập Firebase CLI, triển khai bằng:
```powershell
firebase deploy --only firestore:rules
```
