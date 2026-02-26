// ui.js

document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    // Screens
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');

    // Buttons
    const btnNewGame = document.getElementById('btnNewGame'); // On Intro Screen
    const btnHome = document.getElementById('btnHome'); // On Game Over Screen
    const btnPlayAgain = document.querySelector('.btn-red'); // "Play Again" on Game Over Screen

    // Helper to hide all screens
    function hideAllScreens() {
        screens.forEach(screen => {
            screen.classList.add('hidden');
        });
    }

    // Navigation Logic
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

    // Optional: Make Play Again button work (assuming it just restarts the game, it might show gameScreen)
    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) {
                window.showGameScreen();
                // If there's a reset game function, it should be called here or in game.js via another listener.
            }
        });
    }

    // Globally accessible function for auth.js
    window.showGameScreen = function () {
        hideAllScreens();
        gameScreen.classList.remove('hidden');
    };

    window.showGameOverScreen = function () {
        hideAllScreens();
        gameOverScreen.classList.remove('hidden');
    };
});
