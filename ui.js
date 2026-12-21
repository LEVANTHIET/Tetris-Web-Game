document.addEventListener('DOMContentLoaded', () => {
    // ==========================================
    // KHU VỰC 1: KHAI BÁO BIẾN DOM
    // ==========================================
    const screens = document.querySelectorAll('.screen');
    const bgVideo = document.getElementById('bgVideo');
    
    // Screens & Modals
    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const modeScreen = document.getElementById('modeScreen');
    const leaderboardScreen = document.getElementById('leaderboardScreen');
    const profileModal = document.getElementById('profileModal');
    const settingsModal = document.getElementById('settingsModal');
    const quitConfirmModal = document.getElementById('quitConfirmModal');
    const pauseModal = document.getElementById('pauseModal');
    const customAlertBox = document.getElementById('customAlertBox');
    const customAlertMessage = document.getElementById('customAlertMessage');

    // Buttons - Global & Nav
    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.getElementById('btnPlayAgain');
    const btnLeaderboard = document.getElementById('btnLeaderboard');
    const btnBackFromLeaderboard = document.getElementById('btnBackFromLeaderboard');
    const btnSettings = document.getElementById('btnSettings');
    const btnCloseSettings = document.getElementById('btnCloseSettings');
    const btnNavAuth = document.getElementById('btnNavAuth');
    const btnCloseProfile = document.getElementById('btnCloseProfile');
    const btnProfileSignOut = document.getElementById('btnProfileSignOut');
    const btnProfileResetPass = document.getElementById('btnProfileResetPass');
    const customAlertClose = document.getElementById('customAlertClose');
    const tabBtns = document.querySelectorAll('.tab-btn');

    // Buttons - Auth
    const signInPanel = document.getElementById('signInPanel');
    const signUpPanel = document.getElementById('signUpPanel');
    const btnSignUp = document.getElementById('btnSignUp');
    const btnSignIn = document.getElementById('btnSignIn');
    const btnForgotPassword = document.getElementById('btnForgotPassword');
    const linkToSignUp = document.getElementById('linkToSignUp');
    const linkToSignIn = document.getElementById('linkToSignIn');

    // Buttons - Game Modes & Actions
    const btnEasy = document.getElementById('btnEasy');
    const btnNormal = document.getElementById('btnNormal');
    const btnHard = document.getElementById('btnHard');
    const btnExtreme = document.getElementById('btnExtreme');
    const btnBackFromMode = document.getElementById('btnBackFromMode');
    const btnPauseGame = document.getElementById('btnPauseGame');
    const btnResumeGame = document.getElementById('btnResumeGame');
    const btnRestartFromPause = document.getElementById('btnRestartFromPause');
    const btnQuitFromPause = document.getElementById('btnQuitFromPause');
    const btnBackFromGame = document.getElementById('btnBackFromGame');
    const btnConfirmQuit = document.getElementById('btnConfirmQuit');
    const btnCancelQuit = document.getElementById('btnCancelQuit');

    // Key Settings & Instructions Elements
    const btnKeyLeft = document.getElementById('btnKeyLeft');
    const btnKeyRight = document.getElementById('btnKeyRight');
    const btnKeyDown = document.getElementById('btnKeyDown');
    const btnKeyRotate = document.getElementById('btnKeyRotate');
    const btnKeyDrop = document.getElementById('btnKeyDrop');
    const instLeft = document.getElementById('instLeft');
    const instRight = document.getElementById('instRight');
    const instDown = document.getElementById('instDown');
    const instRotate = document.getElementById('instRotate');
    const instDrop = document.getElementById('instDrop');

    // Audio & Volume Settings
    const bgmMusic = document.getElementById('bgmMusic');
    const clearSound = document.getElementById('clearSound');
    const gameOverSound = document.getElementById('gameOverSound');
    const startSound = document.getElementById('startSound');
    const standbyMusic = document.getElementById('standbySound');
    const volStandby = document.getElementById('volStandby');
    const volGameplay = document.getElementById('volGameplay');
    const volSFX = document.getElementById('volSFX');

    // ==========================================
    // KHU VỰC 2: HÀM HỖ TRỢ (UTILITIES & AUDIO)
    // ==========================================
    function playClickSound() {
        if (startSound) {
            startSound.currentTime = 0;
            startSound.play().catch(e => console.log("Browser blocked audio"));
        }
    }

    function hideAllScreens() {
        screens.forEach(screen => screen.classList.add('hidden'));
        if (bgVideo) bgVideo.classList.remove('blur-bg');
    }

    function selectModeAndStart(speed, extremeFlag, modeName) {
        playClickSound();
        if (typeof window.setGameMode === 'function') window.setGameMode(speed, extremeFlag, modeName);
        if (typeof window.showGameScreen === 'function') window.showGameScreen();
    }

    function formatKeyName(key) {
        if (key === ' ') return 'SPACE';
        if (key === 'ArrowLeft') return 'LEFT';
        if (key === 'ArrowRight') return 'RIGHT';
        if (key === 'ArrowUp') return 'UP';
        if (key === 'ArrowDown') return 'DOWN';
        return key.toUpperCase();
    }

    function loadAudioSettings() {
        const savedStandby = localStorage.getItem('volStandby') || 0.4;
        const savedGameplay = localStorage.getItem('volGameplay') || 0.5;
        const savedSFX = localStorage.getItem('volSFX') || 1.0;
        if (volStandby) volStandby.value = savedStandby;
        if (volGameplay) volGameplay.value = savedGameplay;
        if (volSFX) volSFX.value = savedSFX;
        if (standbyMusic) standbyMusic.volume = savedStandby;
        if (bgmMusic) bgmMusic.volume = savedGameplay;
        if (startSound) startSound.volume = savedSFX;
        if (clearSound) clearSound.volume = savedSFX;
        if (gameOverSound) gameOverSound.volume = savedSFX;
    }

    function loadControlSettings() {
        if (!window.gameKeys) return; 
        if (btnKeyLeft) btnKeyLeft.innerText = formatKeyName(window.gameKeys.left);
        if (btnKeyRight) btnKeyRight.innerText = formatKeyName(window.gameKeys.right);
        if (btnKeyDown) btnKeyDown.innerText = formatKeyName(window.gameKeys.down);
        if (btnKeyRotate) btnKeyRotate.innerText = formatKeyName(window.gameKeys.rotate);
        if (btnKeyDrop) btnKeyDrop.innerText = formatKeyName(window.gameKeys.drop);
        if (instLeft) instLeft.innerText = formatKeyName(window.gameKeys.left);
        if (instRight) instRight.innerText = formatKeyName(window.gameKeys.right);
        if (instDown) instDown.innerText = formatKeyName(window.gameKeys.down);
        if (instRotate) instRotate.innerText = formatKeyName(window.gameKeys.rotate);
        if (instDrop) instDrop.innerText = formatKeyName(window.gameKeys.drop);
    }

    let isListeningForKey = false;
    window.isListeningForKey = false;
    function setupKeyBinding(btnElement, actionName) {
        if (!btnElement) return;
        btnElement.addEventListener('click', () => {
            if (isListeningForKey) return; 
            playClickSound();
            isListeningForKey = true;
            window.isListeningForKey = true;
            btnElement.innerText = "PRESS KEY...";
            btnElement.classList.add('flashing'); 
            btnElement.style.color = "var(--neon-red)";
            btnElement.style.borderColor = "var(--neon-red)";

            const keydownHandler = (e) => {
                e.preventDefault(); 
                let newKey = e.key;
                window.gameKeys[actionName] = newKey;
                let storageName = 'key' + actionName.charAt(0).toUpperCase() + actionName.slice(1);
                localStorage.setItem(storageName, newKey);
                
                btnElement.innerText = formatKeyName(newKey);
                btnElement.classList.remove('flashing');
                btnElement.style.color = "var(--neon-purple)";
                btnElement.style.borderColor = "var(--neon-purple)";
                loadControlSettings();
                
                document.removeEventListener('keydown', keydownHandler);
                isListeningForKey = false;
                window.isListeningForKey = false;
            };
            document.addEventListener('keydown', keydownHandler);
        });
    }

    // ==========================================
    // KHU VỰC 3: API ĐIỀU HƯỚNG MÀN HÌNH (WINDOW API)
    // ==========================================
    window.showIntroScreen = function () {
        hideAllScreens();
        if (introScreen) introScreen.classList.remove('hidden');
    };

    window.showModeScreen = function () {
        hideAllScreens();
        if (modeScreen) modeScreen.classList.remove('hidden');
    };

    window.showGameScreen = function () {
        hideAllScreens();
        if (gameScreen) gameScreen.classList.remove('hidden');
        if (bgVideo) bgVideo.classList.add('blur-bg');
        if (standbyMusic) standbyMusic.pause();
        if (typeof window.startTetrisGame === "function") window.startTetrisGame();
    };

    window.showGameOverScreen = function () {
        hideAllScreens();
        if (gameOverScreen) gameOverScreen.classList.remove('hidden');
    };

    window.showError = function (message) {
        if (customAlertMessage && customAlertBox) {
            customAlertMessage.textContent = message;
            customAlertBox.classList.remove('hidden');
        }
    };

    // ==========================================
    // KHU VỰC 4: BỘ LẮNG NGHE SỰ KIỆN (EVENT LISTENERS)
    // ==========================================
    
    // --- Khởi tạo ---
    setTimeout(loadControlSettings, 100);
    loadAudioSettings();
    setupKeyBinding(btnKeyLeft, 'left');
    setupKeyBinding(btnKeyRight, 'right');
    setupKeyBinding(btnKeyDown, 'down');
    setupKeyBinding(btnKeyRotate, 'rotate');
    setupKeyBinding(btnKeyDrop, 'drop');

    // --- Autoplay Lách Luật ---
    const startAudioOnInteract = () => {
        if (standbyMusic && standbyMusic.paused && gameScreen.classList.contains('hidden')) {
            standbyMusic.volume = localStorage.getItem('volStandby') || 0.8;
            standbyMusic.play().catch(e => console.log("Trình duyệt vẫn chặn: ", e));
        }
        document.removeEventListener('click', startAudioOnInteract);
        document.removeEventListener('keydown', startAudioOnInteract);
    };
    document.addEventListener('click', startAudioOnInteract);
    document.addEventListener('keydown', startAudioOnInteract);

    // --- Điều hướng chính ---
    if (btnNewGame) {
        btnNewGame.addEventListener('click', () => {
            playClickSound();
            if (window.isLoggedIn) {
                if (typeof window.showModeScreen === 'function') window.showModeScreen();
            } else {
                window.showError("SYSTEM WARNING: Please Login before playing the game!");
                hideAllScreens();
                if (authScreen) authScreen.classList.remove('hidden');
            }
        });
    }

    if (btnHome) {
        btnHome.addEventListener('click', () => {
            hideAllScreens(); playClickSound();
            if (introScreen) introScreen.classList.remove('hidden');
            if (gameOverSound) gameOverSound.pause();
            if (standbyMusic) { standbyMusic.currentTime = 0; standbyMusic.play(); }
        });
    }

    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) window.showGameScreen();
            playClickSound();
        });
    }

    // --- Chọn Mode & Game Menu ---
    if (btnEasy) btnEasy.addEventListener('click', () => selectModeAndStart(700, false, 'EASY'));
    if (btnNormal) btnNormal.addEventListener('click', () => selectModeAndStart(500, false, 'NORMAL'));
    if (btnHard) btnHard.addEventListener('click', () => selectModeAndStart(350, false, 'HARD'));
    if (btnExtreme) btnExtreme.addEventListener('click', () => selectModeAndStart(225, true, 'EXTREME'));
    
    if (btnBackFromMode) {
        btnBackFromMode.addEventListener('click', () => {
            playClickSound(); if (typeof window.showIntroScreen === 'function') window.showIntroScreen();
        });
    }

    // --- Quit Game & Pause ---
    if (btnPauseGame) {
        btnPauseGame.addEventListener('click', () => {
            playClickSound();
            if (typeof window.togglePause === 'function') window.togglePause();
        });
    }
    if (btnResumeGame) {
        btnResumeGame.addEventListener('click', () => {
            playClickSound();
            if (typeof window.resumeGame === 'function') window.resumeGame();
        });
    }
    if (btnRestartFromPause) {
        btnRestartFromPause.addEventListener('click', () => {
            playClickSound();
            if (pauseModal) pauseModal.classList.add('hidden');
            if (typeof window.startTetrisGame === 'function') window.startTetrisGame();
        });
    }
    if (btnQuitFromPause) {
        btnQuitFromPause.addEventListener('click', () => {
            playClickSound();
            if (pauseModal) pauseModal.classList.add('hidden');
            if (quitConfirmModal) quitConfirmModal.classList.remove('hidden');
            window.isPaused = true;
            if (bgmMusic) bgmMusic.pause();
        });
    }
    if (btnBackFromGame) {
        btnBackFromGame.addEventListener('click', () => {
            playClickSound();
            if (pauseModal) pauseModal.classList.add('hidden');
            if (quitConfirmModal) quitConfirmModal.classList.remove('hidden');
            window.isPaused = true;
            if (bgmMusic) bgmMusic.pause();
        });
    }
    if (btnConfirmQuit) {
        btnConfirmQuit.addEventListener('click', () => {
            playClickSound();
            if (quitConfirmModal) quitConfirmModal.classList.add('hidden');
            if (typeof window.quitGame === 'function') window.quitGame();
        });
    }
    if (btnCancelQuit) {
        btnCancelQuit.addEventListener('click', () => {
            playClickSound();
            if (quitConfirmModal) quitConfirmModal.classList.add('hidden');
            if (typeof window.resumeGame === 'function') {
                window.resumeGame();
            } else {
                window.isPaused = false;
                if (bgmMusic) bgmMusic.play().catch(e => console.log(e));
            }
        });
    }

    // --- Leaderboard ---
    if (btnLeaderboard) {
        btnLeaderboard.addEventListener('click', () => {
            playClickSound(); hideAllScreens();
            if (leaderboardScreen) leaderboardScreen.classList.remove('hidden');
            if (typeof window.loadLeaderboard === 'function') window.loadLeaderboard('EASY');
            tabBtns.forEach(b => b.classList.remove('active'));
            const btnEasyTab = document.querySelector('.tab-btn[data-mode="EASY"]');
            if (btnEasyTab) btnEasyTab.classList.add('active');
        });
    }
    if (btnBackFromLeaderboard) {
        btnBackFromLeaderboard.addEventListener('click', () => {
            playClickSound(); if (typeof window.showIntroScreen === 'function') window.showIntroScreen();
        });
    }
    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            playClickSound();
            tabBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');
            const selectedMode = e.target.getAttribute('data-mode');
            if (typeof window.loadLeaderboard === 'function') window.loadLeaderboard(selectedMode);
        });
    });

    // --- Auth & Profile Modals ---
    if (linkToSignUp) linkToSignUp.addEventListener('click', () => { playClickSound(); signInPanel.classList.add('hidden'); signUpPanel.classList.remove('hidden'); });
    if (linkToSignIn) linkToSignIn.addEventListener('click', () => { playClickSound(); signUpPanel.classList.add('hidden'); signInPanel.classList.remove('hidden'); });
    
    if (btnNavAuth) {
        btnNavAuth.addEventListener('click', () => {
            playClickSound();
            if (window.isLoggedIn) {
                if (profileModal) profileModal.classList.remove('hidden');
            } else {
                hideAllScreens();
                if (authScreen) authScreen.classList.remove('hidden');
            }
        });
    }
    if (btnCloseProfile) btnCloseProfile.addEventListener('click', () => { playClickSound(); if (profileModal) profileModal.classList.add('hidden'); });
    if (btnProfileSignOut) btnProfileSignOut.addEventListener('click', () => { playClickSound(); if (typeof window.signOutUser === 'function') window.signOutUser(); });
    if (btnProfileResetPass) btnProfileResetPass.addEventListener('click', () => { playClickSound(); if (typeof window.resetUserPassword === 'function') window.resetUserPassword(); });

    // --- Settings Modal & Audio Sliders ---
    if (btnSettings) btnSettings.addEventListener('click', () => { playClickSound(); if (settingsModal) settingsModal.classList.remove('hidden'); });
    if (btnCloseSettings) btnCloseSettings.addEventListener('click', () => { playClickSound(); if (settingsModal) settingsModal.classList.add('hidden'); });
    
    if (customAlertClose) customAlertClose.addEventListener('click', () => { playClickSound(); if (customAlertBox) customAlertBox.classList.add('hidden'); });

    if (volStandby) volStandby.addEventListener('input', (e) => { const vol = e.target.value; if (standbyMusic) standbyMusic.volume = vol; localStorage.setItem('volStandby', vol); });
    if (volGameplay) volGameplay.addEventListener('input', (e) => { const vol = e.target.value; if (bgmMusic) bgmMusic.volume = vol; localStorage.setItem('volGameplay', vol); });
    if (volSFX) volSFX.addEventListener('input', (e) => {
        const vol = e.target.value;
        if (startSound) startSound.volume = vol; if (clearSound) clearSound.volume = vol; if (gameOverSound) gameOverSound.volume = vol;
        localStorage.setItem('volSFX', vol);
    });
});