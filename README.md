# 🕹️ Neon Tetris: Retro Arcade SPA

![Neon Tetris Background](background.gif)

## 📖 Giới thiệu Dự án (Overview)
**Neon Tetris** là một tựa game xếp gạch kinh điển được xây dựng dưới dạng **Single Page Application (SPA)** hoàn toàn bằng **Vanilla JavaScript, HTML5 Canvas và CSS3**. Dự án mang đậm phong cách Retro Cyberpunk / Synthwave của thập niên 80s với hiệu ứng Neon Glow đặc trưng.

Mục tiêu của dự án không chỉ là tái tạo lại cơ chế gameplay cốt lõi của Tetris mà còn xây dựng một hệ sinh thái người dùng hoàn chỉnh, bao gồm quản lý trạng thái đăng nhập (Authentication), lưu trữ dữ liệu thời gian thực (Real-time Database), Bảng xếp hạng toàn cầu (Leaderboard) và khả năng cá nhân hóa trải nghiệm (Settings/Controls).

## 🛠️ Công nghệ sử dụng (Tech Stack)
* **Frontend:** HTML5 (Canvas API), CSS3 (Flexbox, CSS Animations, Custom Properties), Vanilla JavaScript (ES6+ Modules).
* **Backend & BaaS:** Firebase Authentication (Email/Password Auth), Firebase Firestore (NoSQL Database).
* **Kiến trúc:** Modular JavaScript (`game.js`, `ui.js`, `auth.js`) đảm bảo tính đóng gói (Encapsulation) và dễ bảo trì. Thiết kế UI/UX theo hướng thẻ Modal và State Management cơ bản.

## ✨ Các Tính năng Đã Hoàn Thiện (Phase 1 & 2)
### 1. SPA Navigation & Giao diện Retro
* Chuyển đổi mượt mà giữa các màn hình (Intro, Login, Select Mode, Gameplay, Game Over) thông qua thao tác DOM mà không cần reload trang.
* Background GIF tự động làm mờ (`backdrop-filter`) khi vào game để tăng sự tập trung.
* Hệ thống Custom Alert Box phong cách Neon thay thế hoàn toàn `alert()` mặc định của trình duyệt.

### 2. Hệ thống Tài khoản (Auth System) & Hồ sơ (Profile)
* Đăng ký / Đăng nhập bằng Email & Password thông qua Firebase Auth.
* Tính năng Reset Password (Quên mật khẩu) gửi link an toàn qua email.
* **Profile Modal:** Hiển thị thẻ người chơi, theo dõi thống kê Kỷ lục (Best Score) & Thời gian sống sót (Best Time) cho từng chế độ chơi riêng biệt.

### 3. Gameplay Mechanics & Chế độ chơi đa dạng
* Cơ chế phát hiện va chạm linh hoạt, hệ thống tính điểm cấp số nhân dựa trên số hàng phá được cùng lúc: `100 * 2^(lines - 1)`.
* **4 Chế độ chơi:** EASY (700ms), NORMAL (500ms), HARD (350ms), EXTREME (225ms).
* Cơ chế ẩn khối dự bị (Next Block) ở chế độ Extreme để tăng độ khó.

### 4. Cơ sở Dữ liệu & Bảng vàng (Global Leaderboard)
* Tự động lưu trữ và đồng bộ điểm số/thời gian của người chơi lên **Firestore Database**.
* **Global Leaderboard:** Truy vấn thời gian thực top 10 người chơi xuất sắc nhất, phân chia minh bạch thành 4 Tab tương ứng với 4 độ khó (Easy, Normal, Hard, Extreme).

### 5. Hệ thống Cài đặt (Settings & LocalStorage)
* **Audio System:** Điều chỉnh âm lượng độc lập cho Nhạc chờ (Standby), Nhạc nền (Gameplay) và Hiệu ứng âm thanh (SFX). Tích hợp cơ chế lách luật Autoplay của trình duyệt.
* **Custom Keybinds:** Cho phép người chơi tự do cài đặt phím điều khiển (Trái, Phải, Rơi, Xoay, Hard Drop). Chặn hoàn toàn lỗi cuộn trang khi nhấn Space/Mũi tên.
* Tự động ghi nhớ toàn bộ cài đặt của người dùng vào `localStorage` của trình duyệt.

---

## 🚀 Lộ trình Phát triển Tiếp theo (Phase 3 & Phase 4)
Dự án không dừng lại ở một bản clone thông thường mà sẽ tiến hóa thành một tựa game **Roguelike Tetris** với các bản cập nhật sắp tới:

### ⚙️ Phase 3: Nâng cấp Lõi Kỹ thuật & Bổ sung Gameplay
* **Tối ưu Game Loop:** Chuyển đổi từ `setInterval` sang `requestAnimationFrame` để đồng bộ tần số quét màn hình, chống xé hình.
* **Cơ chế Pro-Tetris:** Tích hợp thuật toán Super Rotation System (SRS), T-Spin, Ghost Block (Bóng gạch) và hiệu ứng hạt (Particles) khi nổ gạch.
* **Nâng cấp Độ khó:** Tắt Next Block ở chế độ Hard, làm nhấp nháy khối đang rơi ở chế độ Extreme.
* **Chế độ mới:** Game Mode Đếm ngược (Time Attack 5 phút) với tốc độ tăng dần và giới hạn tầm nhìn.

### 💎 Phase 4: Hệ thống 15 Lõi Công Nghệ (Neon Augments)
Tích hợp cơ chế chọn "Lõi" (như Đấu Trường Chân Lý) ngay trong lúc chơi khi đạt đủ mốc điểm, chia làm 3 bậc:
* ⚪ **Bậc Bạc (Đạt 1,500 điểm) - Tiện ích nhẹ:** *Tầm Nhìn Cyber* (Xem 2 khối Next), *Găng Tay Ma Thuật* (Tăng tốc độ lướt ngang).
* 🟡 **Bậc Vàng (Đạt 5,000 điểm) - Đổi Chiến thuật:** *Kho Lưu Trữ Kép* (Hold 2 khối), *Vũ Công T-Spin* (Tăng mạnh điểm T-Spin nhưng giảm điểm Tetris).
* 🟣 **Bậc Kim Cương (Đạt 10,000 điểm) - Sức mạnh "Lỗi Game":** *Hố Đen Vũ Trụ* (Phá 4 hàng sẽ xóa 50% gạch trên sàn), *Thánh I-Ngắn* (Bảo hiểm RNG, chắc chắn ra gạch dọc).

## 💻 Hướng dẫn Cài đặt (How to run)
1. Clone repository này về máy.
2. Mở thư mục dự án bằng VS Code.
3. Cài đặt extension **Live Server**.
4. Chuột phải vào file `index.html` và chọn **"Open with Live Server"**.
5. Đảm bảo bạn có kết nối Internet để tải Font chữ, thư viện Firebase và đồng bộ dữ liệu Leaderboard.

---
*Dự án được phát triển với niềm đam mê dành cho lập trình web, thiết kế game (Game Design) và khát khao tạo ra những sản phẩm có tính hoàn thiện cao nhất.*
