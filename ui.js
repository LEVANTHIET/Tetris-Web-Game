document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');

    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.querySelector('.btn-red');

    function hideAllScreens() {
        screens.forEach(screen => {
            screen.classList.add('hidden');
        });
    }

    if (btnNewGame) {
        btnNewGame.addEventListener('click', () => {
            hideAllScreens();
            authScreen.classList.remove('hidden');
        });
    }

    if (btnHome) {
        btnHome.addEventListener('click', () => {
            hideAllScreens();
            introScreen.classList.remove('hidden');
        });
    }

    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) {
                window.showGameScreen();
            }
        });
    }

    window.showGameScreen = function () {
        hideAllScreens();
        gameScreen.classList.remove('hidden');
        if (typeof window.startTetrisGame === "function") {
            window.startTetrisGame();
        }
    };

    window.showGameOverScreen = function () {
        hideAllScreens();
        gameOverScreen.classList.remove('hidden');
    };
});
