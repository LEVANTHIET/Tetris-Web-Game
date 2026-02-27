import { auth } from "./firebase-config.js";
import {
     createUserWithEmailAndPassword, 
     signInWithEmailAndPassword, 
     onAuthStateChanged, 
     sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// --- XÓA CÁC ID CŨ (emailInput, passwordInput) VÀ THAY BẰNG DÀN ID MỚI NÀY ---

// DOM Elements cho Login
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const btnSignIn = document.getElementById("btnSignIn");

// DOM Elements cho Đăng ký
const registerUsername = document.getElementById("registerUsername");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");
const btnSignUp = document.getElementById("btnSignUp");

const btnForgotPassword = document.getElementById("btnForgotPassword");

btnSignUp.addEventListener("click", function () {
    const email = registerEmail.value;
    const password = registerPassword.value;

    if (email === "" || password === "") {
        alert("Em phải nhập đủ Email và Mật khẩu nhé!");
        return;
    }

    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log("Thông tin user:", user);
            if (typeof window.showGameScreen === "function") {
                window.showGameScreen();
            }
        })
        .catch((error) => {
            const errorMessage = error.message;
            alert("Lỗi rồi em ơi: " + errorMessage);
        });
});

// Cài đặt biến toàn cục để file ui.js biết user đã login chưa
window.isLoggedIn = false;
const btnNavAuth = document.getElementById("btnNavAuth");

// LẮNG NGHE TRẠNG THÁI: Firebase tự động kiểm tra xem user còn đăng nhập không
onAuthStateChanged(auth, (user) => {
    if (user) {
        window.isLoggedIn = true;
        // Cắt khúc đầu của email để làm tên Profile. VD: lvthiet288@... -> LVTHIET288
        const username = user.email.split('@')[0].toUpperCase();
        if (btnNavAuth) btnNavAuth.innerText = "PROFILE: " + username;
    } else {
        window.isLoggedIn = false;
        if (btnNavAuth) btnNavAuth.innerText = "SIGN IN";
    }
});

btnSignIn.addEventListener("click", function () {
    const email = emailInput.value;
    const password = passwordInput.value;

    if (email === "" || password === "") {
        alert("Em phải nhập đủ Email và Mật khẩu nhé!");
        return;
    }

    signInWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            console.log("Thông tin user:", user);
            if (typeof window.showIntroScreen === "function") {
                window.showIntroScreen();
            }
        })
        .catch((error) => {
            const errorMessage = error.message;
            alert("Lỗi rồi em ơi: " + errorMessage);
        });
});

// --- CODE MỚI: TÍNH NĂNG FORGOT PASSWORD ---
if (btnForgotPassword) {
    btnForgotPassword.addEventListener("click", () => {
        const email = emailInput.value;
        if (!email) {
            alert("Vui lòng gõ Email của bạn vào ô bên trên rồi mới bấm Quên Mật Khẩu nhé!");
            return;
        }

        // Gọi hàm của Firebase
        sendPasswordResetEmail(auth, email)
            .then(() => {
                alert("Thành công! Hệ thống đã gửi link đổi mật khẩu vào email: " + email);
            })
            .catch((error) => {
                alert("Lỗi gửi email: " + error.message);
            });
    });
}