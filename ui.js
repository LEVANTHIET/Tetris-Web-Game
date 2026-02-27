document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    // Các màn hình
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const modeScreen = document.getElementById('modeScreen');

    // Các nút bấm
    const btnEasy = document.getElementById('btnEasy');
    const btnNormal = document.getElementById('btnNormal');
    const btnHard = document.getElementById('btnHard');
    const btnExtreme = document.getElementById('btnExtreme');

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

    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.querySelector('.btn-red');
    const startSound = document.getElementById('startSound');
    const standbyMusic = document.getElementById('standbySound');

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

    // Nút New Game -> Chuyển sang Auth
    if (btnNewGame) {
        btnNewGame.addEventListener('click', () => {
            hideAllScreens();
            playClickSound();
            authScreen.classList.remove('hidden');
            if (standbyMusic) {
                standbyMusic.volume = 0.4; // Để âm lượng 40% cho nhẹ nhàng
                standbyMusic.play().catch(e => console.log("Trình duyệt chặn autoplay"));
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