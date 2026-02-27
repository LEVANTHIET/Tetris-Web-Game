document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    // Các màn hình
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const modeScreen = document.getElementById('modeScreen');

    // --- LẤY ID CÁC BẢNG AUTH MỚI ---
    const signInPanel = document.getElementById('signInPanel');
    const signUpPanel = document.getElementById('signUpPanel');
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

    function selectModeAndStart(speed, extremeFlag) {
        if (typeof playClickSound === 'function') playClickSound();
        if (typeof window.setGameMode === 'function') window.setGameMode(speed, extremeFlag);
        if (typeof window.showGameScreen === 'function') window.showGameScreen();
    }

    // Gắn sự kiện và truyền thông số tương ứng
    if (btnEasy) btnEasy.addEventListener('click', () => selectModeAndStart(700, false));
    if (btnNormal) btnNormal.addEventListener('click', () => selectModeAndStart(500, false));
    if (btnHard) btnHard.addEventListener('click', () => selectModeAndStart(350, false));
    if (btnExtreme) btnExtreme.addEventListener('click', () => selectModeAndStart(225, true));

    function playClickSound() {
        if (startSound) {
            startSound.currentTime = 0; // Reset lại đầu clip để bấm liên tục không bị kẹt
            startSound.play().catch(e => console.log("Trình duyệt chặn âm thanh"));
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
                alert("Tính năng Profile sẽ được phát triển ở Level 5!");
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
                    standbyMusic.play().catch(e => console.log("Trình duyệt chặn autoplay"));
                }
                if (typeof window.showModeScreen === 'function') window.showModeScreen();
            } else {
                // Chưa đăng nhập -> Hiện Alert và đá sang màn hình Login
                alert("CẢNH BÁO TỪ HỆ THỐNG: Vui lòng Đăng Nhập trước khi vào chơi Game nhé!");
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
});