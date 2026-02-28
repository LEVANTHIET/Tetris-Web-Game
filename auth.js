import { auth, db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    sendPasswordResetEmail
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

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

// --- XỬ LÝ ĐĂNG KÝ (SIGN UP) ---
if (btnSignUp) {
    btnSignUp.addEventListener("click", () => {
        const email = registerEmail.value;
        const password = registerPassword.value;
        const confirmPassword = registerConfirmPassword.value;
        const username = registerUsername.value; // Lấy sẵn username để lát nữa dùng

        // 1. CHỐT CHẶN 1: KIỂM TRA RỖNG (Phải đặt lên đầu tiên)
        if (!username || !email || !password || !confirmPassword) {
            window.showError("Please fill in all details: Username, Email, Password, and Confirm Password!");
            return; // Dừng lại ngay nếu thiếu thông tin
        }

        // 2. CHỐT CHẶN 2: KIỂM TRA MẬT KHẨU KHỚP NHAU
        if (password !== confirmPassword) {
            window.showError("Passwords do not match. Please try again!");
            registerConfirmPassword.value = ''; // Xóa ô verify cho user nhập lại
            return;
        }

        // 2. QUA CỬA THÀNH CÔNG -> GỌI FIREBASE TẠO TÀI KHOẢN
        createUserWithEmailAndPassword(auth, email, password)
            .then(async (userCredential) => {
                const user = userCredential.user;
                try {
                    await setDoc(doc(db, "users", user.uid), {
                        username: username,
                        email: email,
                        // Khởi tạo điểm và thời gian cho 4 Mode
                        EASY_score: 0, EASY_time: 0,
                        NORMAL_score: 0, NORMAL_time: 0,
                        HARD_score: 0, HARD_time: 0,
                        EXTREME_score: 0, EXTREME_time: 0
                    });
                } catch (dbError) {
                    console.error("Lỗi tạo dữ liệu Firestore: ", dbError);
                }
                console.log("Tạo tài khoản thành công:", user);
                window.showIntroScreen(); // Đá thẳng vào Intro sau khi đăng ký thành công

                // Reset form cho đẹp
                registerEmail.value = '';
                registerPassword.value = '';
                registerConfirmPassword.value = '';
                registerUsername.value = '';

                // Tự động lật về bảng Sign In
                document.getElementById('signUpPanel').classList.add('hidden');
                document.getElementById('signInPanel').classList.remove('hidden');
            })
            .catch((error) => {
                // Gọi cái hàm mà thằng Antigravity vừa tạo trong ui.js
                if (typeof window.showError === 'function') {
                    window.showError("System error: " + error.message);
                }
            });
    });
}

// Cài đặt biến toàn cục để file ui.js biết user đã login chưa
window.isLoggedIn = false;
const btnNavAuth = document.getElementById("btnNavAuth");

// LẮNG NGHE TRẠNG THÁI: Firebase tự động kiểm tra xem user còn đăng nhập không
// LẮNG NGHE TRẠNG THÁI & LẤY USERNAME TỪ FIRESTORE VỀ
onAuthStateChanged(auth, async (user) => { // THÊM chữ async vào đây
    if (user) {
        window.isLoggedIn = true;
        
        // Hiện chữ Loading tạm thời trong lúc chờ lấy data từ mây về
        if (btnNavAuth) btnNavAuth.innerText = "PROFILE: LOADING...";

        try {
            // Chọc vào Firestore, tìm ngăn kéo của user này
            const userDoc = await getDoc(doc(db, "users", user.uid));
            
            if (userDoc.exists()) {
                // Lấy đúng cái username trong Database ra và in hoa lên
                const actualUsername = userDoc.data().username.toUpperCase();
                if (btnNavAuth) btnNavAuth.innerText = "PROFILE: " + actualUsername;
            } else {
                // Phòng hờ nếu rác cũ chưa xóa hết, nó sẽ lấy tạm email
                const emailPrefix = user.email.split('@')[0].toUpperCase();
                if (btnNavAuth) btnNavAuth.innerText = "PROFILE: " + emailPrefix;
            }
        } catch (error) {
            console.error("Lỗi lấy thông tin Profile:", error);
        }

    } else {
        window.isLoggedIn = false;
        if (btnNavAuth) btnNavAuth.innerText = "SIGN IN";
    }
});

btnSignIn.addEventListener("click", function () {
    const email = emailInput.value;
    const password = passwordInput.value;

    if (email === "" || password === "") {
        window.showError("Please enter your Email and Password to login!");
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
            window.showError("Login error: " + errorMessage);
        });
});

// --- CODE MỚI: TÍNH NĂNG FORGOT PASSWORD ---
if (btnForgotPassword) {
    btnForgotPassword.addEventListener("click", () => {
        const email = emailInput.value;
        if (!email) {
            window.showError("Please enter your Email in the box above before clicking Forgot Password!");
            return;
        }

        // Gọi hàm của Firebase
        sendPasswordResetEmail(auth, email)
            .then(() => {
                window.showSuccess("Success! A password reset link has been sent to your email: " + email);
            })
            .catch((error) => {
                window.showError("Error sending email: " + error.message);
            });
    });
}