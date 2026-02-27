document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    // Các màn hình
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');

    // Các nút bấm
    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.querySelector('.btn-red');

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
            authScreen.classList.remove('hidden');
        });
    }

    // Nút Home -> Về Intro
    if (btnHome) {
        btnHome.addEventListener('click', () => {
            hideAllScreens();
            introScreen.classList.remove('hidden');
        });
    }

    // Nút Play Again -> Chơi lại
    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) {
                window.showGameScreen();
            }
        });
    }

    // Hàm chuyển vào Game (Sử dụng toàn cục cho auth.js gọi)
    window.showGameScreen = function () {
        hideAllScreens();
        gameScreen.classList.remove('hidden');
        
        // Đeo kính râm (làm mờ) cho video khi xếp gạch
        const bgVideo = document.getElementById('bgVideo');
        if (bgVideo) bgVideo.classList.add('blur-bg');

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