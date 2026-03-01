// ==========================================
// --- NHẬP KHẨU FIREBASE ---
// ==========================================
import { auth, db } from "./firebase-config.js";
import { doc, getDoc, setDoc } from "https://www.gstatic.com/firebasejs/10.8.1/firebase-firestore.js";
import {
    createUserWithEmailAndPassword,
    signInWithEmailAndPassword,
    onAuthStateChanged,
    sendPasswordResetEmail,
    signOut
} from "https://www.gstatic.com/firebasejs/10.8.1/firebase-auth.js";

// ==========================================
// --- KHAI BÁO BIẾN DOM ---
// ==========================================
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const btnSignIn = document.getElementById("btnSignIn");

const registerUsername = document.getElementById("registerUsername");
const registerEmail = document.getElementById("registerEmail");
const registerPassword = document.getElementById("registerPassword");
const registerConfirmPassword = document.getElementById("registerConfirmPassword");
const btnSignUp = document.getElementById("btnSignUp");
const btnForgotPassword = document.getElementById("btnForgotPassword");
const btnNavAuth = document.getElementById("btnNavAuth");

// ==========================================
// --- TRẠNG THÁI NGƯỜI DÙNG (STATE) ---
// ==========================================
window.isLoggedIn = false;

// Bộ lắng nghe trạng thái đăng nhập (Observer)
onAuthStateChanged(auth, async (user) => { 
    if (user) {
        window.isLoggedIn = true;
        if (btnNavAuth) btnNavAuth.innerText = "PROFILE: LOADING...";

        try {
            const userDoc = await getDoc(doc(db, "users", user.uid));
            if (userDoc.exists()) {
                const data = userDoc.data();
                const actualUsername = data.username.toUpperCase();
                
                if (btnNavAuth) btnNavAuth.innerText = "PROFILE: " + actualUsername;

                document.getElementById("profileUsernameDisplay").innerText = actualUsername;
                document.getElementById("profileEmailDisplay").innerText = data.email;
                
                document.getElementById("statEasy").innerText = `${data.EASY_score || 0} pts | ${data.EASY_time || 0}s`;
                document.getElementById("statNormal").innerText = `${data.NORMAL_score || 0} pts | ${data.NORMAL_time || 0}s`;
                document.getElementById("statHard").innerText = `${data.HARD_score || 0} pts | ${data.HARD_time || 0}s`;
                document.getElementById("statExtreme").innerText = `${data.EXTREME_score || 0} pts | ${data.EXTREME_time || 0}s`;
            } else {
                const emailPrefix = user.email.split('@')[0].toUpperCase();
                if (btnNavAuth) btnNavAuth.innerText = "PROFILE: " + emailPrefix;
            }
        } catch (error) {
            console.error("Error fetching Profile data:", error);
        }
    } else {
        window.isLoggedIn = false;
        if (btnNavAuth) btnNavAuth.innerText = "SIGN IN";
    }
});

// ==========================================
// --- BỘ LẮNG NGHE SỰ KIỆN (EVENT LISTENERS) ---
// ==========================================

// 1. Đăng ký (Sign Up)
if (btnSignUp) {
    btnSignUp.addEventListener("click", () => {
        const email = registerEmail.value;
        const password = registerPassword.value;
        const confirmPassword = registerConfirmPassword.value;
        const username = registerUsername.value; 

        if (!username || !email || !password || !confirmPassword) {
            window.showError("SYSTEM: Please fill in all details (Username, Email, Password)!");
            return; 
        }

        if (password !== confirmPassword) {
            window.showError("SYSTEM: Passwords do not match. Please try again!");
            registerConfirmPassword.value = ''; 
            return;
        }

        createUserWithEmailAndPassword(auth, email, password)
            .then(async (userCredential) => {
                const user = userCredential.user;
                try {
                    await setDoc(doc(db, "users", user.uid), {
                        username: username,
                        email: email,
                        EASY_score: 0, EASY_time: 0,
                        NORMAL_score: 0, NORMAL_time: 0,
                        HARD_score: 0, HARD_time: 0,
                        EXTREME_score: 0, EXTREME_time: 0
                    });
                } catch (dbError) {
                    console.error("Firestore data error: ", dbError);
                }
                console.log("User created:", user);
                window.showIntroScreen(); 

                registerEmail.value = '';
                registerPassword.value = '';
                registerConfirmPassword.value = '';
                registerUsername.value = '';

                document.getElementById('signUpPanel').classList.add('hidden');
                document.getElementById('signInPanel').classList.remove('hidden');
            })
            .catch((error) => {
                if (typeof window.showError === 'function') window.showError("SYSTEM ERROR: " + error.message);
            });
    });
}

// 2. Đăng nhập (Sign In)
if (btnSignIn) {
    btnSignIn.addEventListener("click", function () {
        const email = loginEmail.value; 
        const password = loginPassword.value; 

        if (email === "" || password === "") {
            window.showError("SYSTEM: Please enter your Email and Password to login!");
            return;
        }

        signInWithEmailAndPassword(auth, email, password)
            .then((userCredential) => {
                console.log("Logged in user:", userCredential.user);
                if (typeof window.showIntroScreen === "function") window.showIntroScreen();
            })
            .catch((error) => {
                window.showError("LOGIN ERROR: " + error.message);
            });
    });
}

// 3. Quên mật khẩu
if (btnForgotPassword) {
    btnForgotPassword.addEventListener("click", () => {
        const email = loginEmail.value;
        if (!email) {
            window.showError("SYSTEM: Please enter your Email in the box above before clicking Forgot Password!");
            return;
        }

        sendPasswordResetEmail(auth, email)
            .then(() => window.showError("SUCCESS: A password reset link has been sent to your email!"))
            .catch((error) => window.showError("EMAIL ERROR: " + error.message));
    });
}

// ==========================================
// --- API XUẤT KHẨU (GLOBAL FUNCTIONS) ---
// ==========================================
window.signOutUser = function() {
    signOut(auth).then(() => {
        const profileModal = document.getElementById('profileModal');
        if (profileModal) profileModal.classList.add('hidden');
        if (typeof window.showError === 'function') window.showError("SYSTEM: Successfully signed out!");
        if (typeof window.showIntroScreen === 'function') window.showIntroScreen();
    }).catch((error) => {
        if (typeof window.showError === 'function') window.showError("SIGNOUT ERROR: " + error.message);
    });
};

window.resetUserPassword = function() {
    const user = auth.currentUser;
    if (user && user.email) {
        sendPasswordResetEmail(auth, user.email)
            .then(() => {
                if (typeof window.showError === 'function') window.showError("SUCCESS: A password reset link has been sent to your email: " + user.email);
            })
            .catch((error) => {
                if (typeof window.showError === 'function') window.showError("EMAIL ERROR: " + error.message);
            });
    }
};