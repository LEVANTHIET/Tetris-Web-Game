// firebase-config.js

// 1. Import các hàm cần thiết từ máy chủ Google (CDN) thay vì dùng npm
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";

// 2. Chìa khóa của em đây (Anh đã giữ nguyên các mã key của em)
const firebaseConfig = {
  apiKey: "AIzaSyBEp2bfufgsrgLhlXLq1n2T_2ocbK_fr9o",
  authDomain: "tetris-web-game-cf7ef.firebaseapp.com",
  projectId: "tetris-web-game-cf7ef",
  storageBucket: "tetris-web-game-cf7ef.firebasestorage.app",
  messagingSenderId: "1043781287770",
  appId: "1:1043781287770:web:7755111aa432b150ce7d63"
  // (Anh đã bỏ dòng analytics đi vì đồ án mình không cần đo lường, cho nhẹ mượt)
};

// 3. Khởi tạo Firebase
const app = initializeApp(firebaseConfig);

// 4. Bật 2 "vũ khí" hạng nặng: Auth (Quản lý tài khoản) và Firestore (Database lưu điểm)
export const auth = getAuth(app);
export const db = getFirestore(app);