// 1. Nhập cái "chìa khóa" auth từ file config anh em mình tạo lúc nãy
import { auth } from "./firebase-config.js";

// 2. Nhập hàm "Tạo tài khoản" từ thư viện của Google
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// Lấy các thẻ HTML trên giao diện ra
const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const btnSignUp = document.getElementById("btnSignUp");

// Thuê "anh bảo vệ" canh nút Đăng Ký
btnSignUp.addEventListener("click", function() {
    const email = emailInput.value;
    const password = passwordInput.value;

    // Kiểm tra sơ bộ xem có nhập thiếu không
    if(email === "" || password === "") {
        alert("Em phải nhập đủ Email và Mật khẩu nhé!");
        return;
    }

    // Gọi hàm phép thuật của Firebase
    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // Thành công!
            const user = userCredential.user;
            alert("Tuyệt vời! Đăng ký thành công tài khoản: " + user.email);
            console.log("Thông tin user:", user);
        })
        .catch((error) => {
            // Thất bại (ví dụ pass ngắn quá, email trùng...)
            const errorMessage = error.message;
            alert("Lỗi rồi em ơi: " + errorMessage);
        });
});

// Thuê "anh bảo vệ" canh nút Đăng Nhập
const btnSignIn = document.getElementById("btnSignIn");
btnSignIn.addEventListener("click", function() {
    const email = emailInput.value;
    const password = passwordInput.value;

    // Kiểm tra sơ bộ xem có nhập thiếu không
    if(email === "" || password === "") {
        alert("Em phải nhập đủ Email và Mật khẩu nhé!");
        return;
    }

    // Gọi hàm phép thuật của Firebase để đăng nhập
    signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            // Thành công!
            const user = userCredential.user;
            alert("Chào mừng bạn quay lại, " + user.email);
            console.log("Thông tin user:", user);
        })
        .catch((error) => {
            // Thất bại (ví dụ sai mật khẩu hoặc email chưa đăng ký)
            const errorMessage = error.message;
            alert("Lỗi rồi em ơi: " + errorMessage);
        });
});