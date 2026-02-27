import { auth } from "./firebase-config.js";
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

const emailInput = document.getElementById("emailInput");
const passwordInput = document.getElementById("passwordInput");
const btnSignUp = document.getElementById("btnSignUp");

btnSignUp.addEventListener("click", function () {
    const email = emailInput.value;
    const password = passwordInput.value;

    if (email === "" || password === "") {
        alert("Em phải nhập đủ Email và Mật khẩu nhé!");
        return;
    }

    createUserWithEmailAndPassword(auth, email, password)
        .then((userCredential) => {
            const user = userCredential.user;
            alert("Tuyệt vời! Đăng ký thành công tài khoản: " + user.email);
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

const btnSignIn = document.getElementById("btnSignIn");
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
            alert("Chào mừng bạn quay lại, " + user.email);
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