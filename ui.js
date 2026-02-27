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