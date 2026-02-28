document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    // Các màn hình
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const modeScreen = document.getElementById('modeScreen');

    const leaderboardScreen = document.getElementById('leaderboardScreen');
    const btnLeaderboard = document.getElementById('btnLeaderboard');
    const btnBackFromLeaderboard = document.getElementById('btnBackFromLeaderboard');
    const tabBtns = document.querySelectorAll('.tab-btn');

    // --- LẤY ID CÁC BẢNG AUTH MỚI ---
    const signInPanel = document.getElementById('signInPanel');
    const signUpPanel = document.getElementById('signUpPanel');
    const registerConfirmPassword = document.getElementById('registerConfirmPassword');
    const btnSignUp = document.getElementById('btnSignUp');
    const btnSignIn = document.getElementById('btnSignIn');
    const btnForgotPassword = document.getElementById('btnForgotPassword');
    const linkToSignUp = document.getElementById('linkToSignUp');
    const linkToSignIn = document.getElementById('linkToSignIn');

    // Các nút bấm
    const btnEasy = document.getElementById('btnEasy');
    const btnNormal = document.getElementById('btnNormal');
    const btnHard = document.getElementById('btnHard');
    const btnExtreme = document.getElementById('btnExtreme');

    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.querySelector('.btn-red');
    const startSound = document.getElementById('startSound');
    const standbyMusic = document.getElementById('standbySound');

    // --- CUSTOM ALERT BOX ELEMENTS ---
    const customAlertBox = document.getElementById('customAlertBox');
    const customAlertMessage = document.getElementById('customAlertMessage');
    const customAlertClose = document.getElementById('customAlertClose');


    // --- LOGIC LẬT BẢNG QUA LẠI ---
    if (linkToSignUp) {
        linkToSignUp.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            signInPanel.classList.add('hidden'); // Giấu Login
            signUpPanel.classList.remove('hidden'); // Hiện Đăng ký
        });
    }

    if (linkToSignIn) {
        linkToSignIn.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            signUpPanel.classList.add('hidden'); // Giấu Đăng ký
            signInPanel.classList.remove('hidden'); // Hiện Login
        });
    }

    function selectModeAndStart(speed, extremeFlag, modeName) {
        if (typeof playClickSound === 'function') playClickSound();
        if (typeof window.setGameMode === 'function') window.setGameMode(speed, extremeFlag, modeName);
        if (typeof window.showGameScreen === 'function') window.showGameScreen();
    }

    // Gắn sự kiện và truyền thông số tương ứng
    if (btnEasy) btnEasy.addEventListener('click', () => selectModeAndStart(700, false, 'EASY'));
    if (btnNormal) btnNormal.addEventListener('click', () => selectModeAndStart(500, false, 'NORMAL'));
    if (btnHard) btnHard.addEventListener('click', () => selectModeAndStart(350, false, 'HARD'));
    if (btnExtreme) btnExtreme.addEventListener('click', () => selectModeAndStart(225, true, 'EXTREME'));

    function playClickSound() {
        if (startSound) {
            startSound.currentTime = 0; // Reset lại đầu clip để bấm liên tục không bị kẹt
            startSound.play().catch(e => console.log("The browser blocked autoplay: ", e));
        }
    }

    // Hàm giấu tất cả màn hình & Tháo kính râm (blur) cho video
    function hideAllScreens() {
        screens.forEach(screen => {
            screen.classList.add('hidden');
        });

        const bgVideo = document.getElementById('bgVideo');
        if (bgVideo) bgVideo.classList.remove('blur-bg');
    }

    // --- KHAI BÁO THÊM NÚT GÓC PHẢI ---
    const btnNavAuth = document.getElementById('btnNavAuth');

    // 1. Nút góc phải (Sign In / Profile)
    if (btnNavAuth) {
        btnNavAuth.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (window.isLoggedIn) {
                alert("Profile feature will be available in Level 5!");
            } else {
                hideAllScreens();
                authScreen.classList.remove('hidden');
            }
        });
    }

    if (btnNewGame) {
        btnNewGame.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();

            if (window.isLoggedIn) {
                // Đã đăng nhập -> Bật nhạc chờ & Cho vào chọn Mode
                if (standbyMusic) {
                    standbyMusic.volume = 0.4;
                    standbyMusic.play().catch(e => console.log("The browser blocked autoplay: ", e));
                }
                if (typeof window.showModeScreen === 'function') window.showModeScreen();
            } else {
                // Chưa đăng nhập -> Hiện Alert và đá sang màn hình Login
                alert("SYSTEM WARNING: Please Login before playing the game!");
                hideAllScreens();
                authScreen.classList.remove('hidden');
            }
        });
    }

    // Nút Home -> Về Intro
    if (btnHome) {
        btnHome.addEventListener('click', () => {
            hideAllScreens();
            playClickSound();
            introScreen.classList.remove('hidden');
            const gameOverSound = document.getElementById("gameOverSound");
            if (gameOverSound) gameOverSound.pause();

            if (standbyMusic) {
                standbyMusic.currentTime = 0;
                standbyMusic.play();
            }
        });
    }

    // Nút Play Again -> Chơi lại
    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) {
                window.showGameScreen();
            }
            playClickSound();
        });
    }

    if (btnSignUp) {
        btnSignUp.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.signUp === 'function') window.signUp();
        });
    }

    if (btnSignIn) {
        btnSignIn.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.signIn === 'function') window.signIn();
        });
    }

    if (btnForgotPassword) {
        btnForgotPassword.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.forgotPassword === 'function') window.forgotPassword();
        });
    }

    // --- CUSTOM ERROR MESSAGE LOGIC ---
    window.showError = function (message) {
        if (customAlertMessage && customAlertBox) {
            customAlertMessage.textContent = message;
            customAlertBox.classList.remove('hidden');
        }
    };

    if (customAlertClose) {
        customAlertClose.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            customAlertBox.classList.add('hidden');
        });
    }

    window.showIntroScreen = function () {
        hideAllScreens();
        introScreen.classList.remove('hidden');
    };

    window.showModeScreen = function () {
        hideAllScreens();
        if (modeScreen) modeScreen.classList.remove('hidden');
    };

    // Hàm chuyển vào Game (Sử dụng toàn cục cho auth.js gọi)
    window.showGameScreen = function () {
        hideAllScreens();
        gameScreen.classList.remove('hidden');

        // Đeo kính râm (làm mờ) cho video khi xếp gạch
        const bgVideo = document.getElementById('bgVideo');
        if (bgVideo) bgVideo.classList.add('blur-bg');
        if (standbyMusic) standbyMusic.pause();
        if (typeof window.startTetrisGame === "function") {
            window.startTetrisGame();
        }
    };

    // Hàm chuyển sang Game Over
    window.showGameOverScreen = function () {
        hideAllScreens();
        gameOverScreen.classList.remove('hidden');
    };

    // Navigation
    if (btnLeaderboard) {
        btnLeaderboard.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            hideAllScreens();
            if (leaderboardScreen) leaderboardScreen.classList.remove('hidden');
            if (typeof window.loadLeaderboard === 'function') {
                window.loadLeaderboard('EASY');
            }
            
            // Ép nút EASY sáng lên
            tabBtns.forEach(b => b.classList.remove('active'));
            const btnEasyTab = document.querySelector('.tab-btn[data-mode="EASY"]');
            if (btnEasyTab) btnEasyTab.classList.add('active');
        });
    }
    if (btnBackFromLeaderboard) {
        btnBackFromLeaderboard.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.showIntroScreen === 'function') window.showIntroScreen();
        });
    }

    // Tab switching logic
    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (typeof playClickSound === 'function') playClickSound();
            // Remove active class from all
            tabBtns.forEach(b => b.classList.remove('active'));
            // Add active class to clicked button
            e.target.classList.add('active');
            
            const selectedMode = e.target.getAttribute('data-mode');
            console.log("Switching to leaderboard: ", selectedMode);
            // Future: Call Firebase function here to load data for selectedMode
            if (typeof window.loadLeaderboard === 'function') {
                window.loadLeaderboard(selectedMode);
            }

        });
    });

});