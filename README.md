# 🕹️ Neon Tetris: Retro Arcade SPA

## 📖 Giới thiệu Dự án (Overview)
Neon Tetris là một tựa game xếp gạch kinh điển được xây dựng dưới dạng **Single Page Application (SPA)** hoàn toàn bằng **Vanilla JavaScript, HTML5 Canvas và CSS3**. Dự án mang đậm phong cách Retro Cyberpunk / Synthwave của thập niên 80s với hiệu ứng Neon Glow đặc trưng.

Mục tiêu của dự án không chỉ là tái tạo lại cơ chế gameplay cốt lõi của Tetris mà còn xây dựng một hệ sinh thái người dùng hoàn chỉnh, bao gồm quản lý trạng thái đăng nhập (Authentication), lưu trữ dữ liệu thời gian thực (Real-time Database) và tối ưu hóa trải nghiệm người dùng (UX/UI).

## 🛠️ Công nghệ sử dụng (Tech Stack)
* **Frontend:** HTML5 (Canvas API), CSS3 (Flexbox, CSS Animations, Custom Properties), Vanilla JavaScript (ES6+ Modules).
* **Backend & BaaS:** Firebase Authentication (Email/Password Auth), Firebase Firestore (NoSQL Database).
* **Kiến trúc:** Modular JavaScript (`game.js`, `ui.js`, `auth.js`) đảm bảo tính đóng gói (Encapsulation) và dễ bảo trì.

## 🎮 Cơ chế Gameplay (Gameplay Mechanics)
* **Core Loop:** Sử dụng `setInterval` để quản lý Game Loop, kết hợp xử lý ma trận mảng 2 chiều (2D Array) cho Game Board (10x20) và các Tetrimino.
* **Collision Detection:** Thuật toán phát hiện va chạm linh hoạt cho các biên (trái, phải, đáy) và các khối gạch đã được khóa (Locked blocks).
* **Scoring System:** Hệ thống điểm thưởng cấp số nhân dựa trên số hàng phá được cùng lúc (Công thức: `100 * 2^(lines - 1)`).
* **Survival Timer:** Tích hợp đồng hồ đếm thời gian sinh tồn của người chơi trong mỗi lượt game.

## ✨ Tính năng đã triển khai (Implemented Features)
* **SPA Navigation:** Chuyển đổi mượt mà giữa các màn hình (Intro, Login, Select Mode, Gameplay, Game Over) thông qua DOM Manipulation mà không cần reload trang.
* **Hệ thống Đăng nhập / Đăng ký (Auth System):** * Kiểm tra tính hợp lệ của Form (Form Validation) ngay trên Frontend.
    * Hiển thị thông báo lỗi bằng Custom Neon MessageBox (thay thế `alert()` mặc định).
    * Tính năng Quên mật khẩu (Password Reset) qua liên kết an toàn của thư điện tử.
    * Bộ lắng nghe trạng thái `onAuthStateChanged` giúp bảo vệ các route chức năng (VD: Yêu cầu đăng nhập trước khi chơi).
* **Dynamic Difficulty (Chế độ chơi đa dạng):**
    * Khởi tạo 4 chế độ: Easy (700ms), Normal (500ms), Hard (350ms), Extreme (225ms).
    * Riêng chế độ **Extreme** tích hợp cơ chế tàng hình khối dự bị (Next Block) bằng cách thao tác CSS DOM động, tăng tính thử thách.
* **Cloud Data Storage:** Tự động đồng bộ Kỷ lục điểm số (`bestScore`) và Thời gian sinh tồn dài nhất (`bestTime`) của từng User lên Firebase Firestore.
* **Trải nghiệm Nghe - Nhìn (Audio/Visual Experience):**
    * Sử dụng Background Video động kết hợp CSS `backdrop-filter` để tự động làm mờ (blur) và tối nền khi vào màn hình Gameplay, giúp tăng sự tập trung.
    * Hệ thống âm thanh tương tác (SFX) & Nhạc chờ/Nhạc nền (BGM) được điều phối logic theo từng màn hình và sự kiện (Click, Clear Line, Game Over).

## 🚀 Lộ trình Phát triển (Future Roadmap)
Để tiếp tục hoàn thiện và mở rộng dự án, các tính năng sau đang được đưa vào lộ trình phát triển (Phase 2 & Phase 3):

1.  **Global Leaderboard (Bảng Xếp Hạng Toàn Cầu):** Truy vấn dữ liệu từ Firestore, sắp xếp theo `bestScore` và `bestTime` để vinh danh Top 10 người chơi xuất sắc nhất.
2.  **User Profile Modal:** Giao diện chi tiết cho phép người dùng xem thông tin tài khoản (Username, Email, Tỉ lệ thắng/thua) và thực hiện Đăng xuất (Sign Out).
3.  **Hỗ trợ đa nền tảng (Responsive & Touch Controls):** Bổ sung các phím điều hướng ảo trên màn hình để hỗ trợ chơi mượt mà trên các thiết bị di động (Mobile/Tablet).
4.  **Custom Keybinds:** Cho phép người chơi tự cài đặt lại các phím điều khiển theo sở thích cá nhân và lưu thiết lập vào `localStorage`.

---
*Dự án được phát triển với niềm đam mê dành cho lập trình web và khát khao tạo ra những sản phẩm có tính hoàn thiện cao.*
