document.addEventListener('DOMContentLoaded', () => {
    const screens = document.querySelectorAll('.screen');

    const btnSettings = document.getElementById('btnSettings');
    const settingsModal = document.getElementById('settingsModal');
    const btnCloseSettings = document.getElementById('btnCloseSettings');

    const introScreen = document.getElementById('introScreen');
    const authScreen = document.getElementById('authScreen');
    const gameScreen = document.getElementById('gameScreen');
    const gameOverScreen = document.getElementById('gameOverScreen');
    const modeScreen = document.getElementById('modeScreen');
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
    const btnBackFromMode = document.getElementById('btnBackFromMode');
    const btnBackFromGame = document.getElementById('btnBackFromGame');
    const quitConfirmModal = document.getElementById('quitConfirmModal');
    const btnConfirmQuit = document.getElementById('btnConfirmQuit');
    const btnCancelQuit = document.getElementById('btnCancelQuit');

    const leaderboardScreen = document.getElementById('leaderboardScreen');
    const btnLeaderboard = document.getElementById('btnLeaderboard');
    const btnBackFromLeaderboard = document.getElementById('btnBackFromLeaderboard');
    const tabBtns = document.querySelectorAll('.tab-btn');

    const profileModal = document.getElementById('profileModal');
    const btnCloseProfile = document.getElementById('btnCloseProfile');
    const btnProfileSignOut = document.getElementById('btnProfileSignOut');
    const btnProfileResetPass = document.getElementById('btnProfileResetPass');

    const volStandby = document.getElementById('volStandby');
    const volGameplay = document.getElementById('volGameplay');
    const volSFX = document.getElementById('volSFX');

    const bgmMusic = document.getElementById('bgmMusic');
    const clearSound = document.getElementById('clearSound');
    const gameOverSound = document.getElementById('gameOverSound');

    const signInPanel = document.getElementById('signInPanel');
    const signUpPanel = document.getElementById('signUpPanel');
    const btnSignUp = document.getElementById('btnSignUp');
    const btnSignIn = document.getElementById('btnSignIn');
    const btnForgotPassword = document.getElementById('btnForgotPassword');
    const linkToSignUp = document.getElementById('linkToSignUp');
    const linkToSignIn = document.getElementById('linkToSignIn');

    const btnEasy = document.getElementById('btnEasy');
    const btnNormal = document.getElementById('btnNormal');
    const btnHard = document.getElementById('btnHard');
    const btnExtreme = document.getElementById('btnExtreme');

    const btnNewGame = document.getElementById('btnNewGame');
    const btnHome = document.getElementById('btnHome');
    const btnPlayAgain = document.getElementById('btnPlayAgain');
    const startSound = document.getElementById('startSound');
    const standbyMusic = document.getElementById('standbySound');

    const customAlertBox = document.getElementById('customAlertBox');
    const customAlertMessage = document.getElementById('customAlertMessage');
    const customAlertClose = document.getElementById('customAlertClose');

    if (linkToSignUp) {
        linkToSignUp.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            signInPanel.classList.add('hidden');
            signUpPanel.classList.remove('hidden');
        });
    }

    if (linkToSignIn) {
        linkToSignIn.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            signUpPanel.classList.add('hidden');
            signInPanel.classList.remove('hidden');
        });
    }

    function selectModeAndStart(speed, extremeFlag, modeName) {
        if (typeof playClickSound === 'function') playClickSound();
        if (typeof window.setGameMode === 'function') window.setGameMode(speed, extremeFlag, modeName);
        if (typeof window.showGameScreen === 'function') window.showGameScreen();
    }

    // ĐÃ FIX: TRUYỀN CHỮ IN HOA CHUẨN DATABASE
    if (btnEasy) btnEasy.addEventListener('click', () => selectModeAndStart(700, false, 'EASY'));
    if (btnNormal) btnNormal.addEventListener('click', () => selectModeAndStart(500, false, 'NORMAL'));
    if (btnHard) btnHard.addEventListener('click', () => selectModeAndStart(350, false, 'HARD'));
    if (btnExtreme) btnExtreme.addEventListener('click', () => selectModeAndStart(225, true, 'EXTREME'));

    function playClickSound() {
        if (startSound) {
            startSound.currentTime = 0;
            startSound.play().catch(e => console.log("Browser blocked audio"));
        }
    }

    function hideAllScreens() {
        screens.forEach(screen => screen.classList.add('hidden'));
        const bgVideo = document.getElementById('bgVideo');
        if (bgVideo) bgVideo.classList.remove('blur-bg');
    }

    const btnNavAuth = document.getElementById('btnNavAuth');

    if (btnNavAuth) {
        btnNavAuth.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (window.isLoggedIn) {
                if (profileModal) profileModal.classList.remove('hidden');
            } else {
                hideAllScreens();
                authScreen.classList.remove('hidden');
            }
        });
    }

    if (btnCloseProfile) {
        btnCloseProfile.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (profileModal) profileModal.classList.add('hidden');
        });
    }

    if (btnProfileSignOut) {
        btnProfileSignOut.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.signOutUser === 'function') window.signOutUser();
        });
    }

    if (btnProfileResetPass) {
        btnProfileResetPass.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.resetUserPassword === 'function') window.resetUserPassword();
        });
    }

    if (btnNewGame) {
        btnNewGame.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (window.isLoggedIn) {
                if (typeof window.showModeScreen === 'function') window.showModeScreen();
            } else {
                // ĐÃ FIX: DÙNG HỘP THÔNG BÁO NEON THAY VÌ ALERT
                window.showError("SYSTEM WARNING: Please Login before playing the game!");
                hideAllScreens();
                authScreen.classList.remove('hidden');
            }
        });
    }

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
    
    // 1. Back từ màn hình Mode
    if (btnBackFromMode) {
        btnBackFromMode.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (typeof window.showIntroScreen === 'function') window.showIntroScreen();
        });
    }

    // 2. Quit từ màn hình Game
    // Bấm nút Quit Game -> Bật Pause và Hiện Bảng Hỏi
    if (btnBackFromGame) {
        btnBackFromGame.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (quitConfirmModal) quitConfirmModal.classList.remove('hidden');
            
            // Đóng băng game và dừng nhạc
            window.isPaused = true;
            if (bgmMusic) bgmMusic.pause();
        });
    }

    // Bấm YES -> Thoát thật
    if (btnConfirmQuit) {
        btnConfirmQuit.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (quitConfirmModal) quitConfirmModal.classList.add('hidden');
            if (typeof window.quitGame === 'function') window.quitGame();
        });
    }

    // Bấm CANCEL -> Tắt bảng và chơi tiếp
    if (btnCancelQuit) {
        btnCancelQuit.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (quitConfirmModal) quitConfirmModal.classList.add('hidden');
            
            // Mở khóa game và bật lại nhạc
            window.isPaused = false;
            if (bgmMusic) bgmMusic.play().catch(e => console.log(e));
        });
    }

    if (btnPlayAgain) {
        btnPlayAgain.addEventListener('click', () => {
            if (window.showGameScreen) window.showGameScreen();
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

    function loadAudioSettings() {
        const savedStandby = localStorage.getItem('volStandby') || 0.4;
        const savedGameplay = localStorage.getItem('volGameplay') || 0.5;
        const savedSFX = localStorage.getItem('volSFX') || 1.0;

        // Cập nhật vị trí nút tròn trên giao diện
        if (volStandby) volStandby.value = savedStandby;
        if (volGameplay) volGameplay.value = savedGameplay;
        if (volSFX) volSFX.value = savedSFX;

        // Ép âm lượng thực tế cho các thẻ Audio
        if (standbyMusic) standbyMusic.volume = savedStandby;
        if (bgmMusic) bgmMusic.volume = savedGameplay;
        if (startSound) startSound.volume = savedSFX;
        if (clearSound) clearSound.volume = savedSFX;
        if (gameOverSound) gameOverSound.volume = savedSFX;
    }

    function formatKeyName(key) {
        if (key === ' ') return 'SPACE';
        if (key === 'ArrowLeft') return 'LEFT';
        if (key === 'ArrowRight') return 'RIGHT';
        if (key === 'ArrowUp') return 'UP';
        if (key === 'ArrowDown') return 'DOWN';
        return key.toUpperCase();
    }

    function loadControlSettings() {
        if (!window.gameKeys) return; // Chờ game.js khởi tạo
        if (btnKeyLeft) btnKeyLeft.innerText = formatKeyName(window.gameKeys.left);
        if (btnKeyRight) btnKeyRight.innerText = formatKeyName(window.gameKeys.right);
        if (btnKeyDown) btnKeyDown.innerText = formatKeyName(window.gameKeys.down);
        if (btnKeyRotate) btnKeyRotate.innerText = formatKeyName(window.gameKeys.rotate);
        if (btnKeyDrop) btnKeyDrop.innerText = formatKeyName(window.gameKeys.drop);
        // Đồng thời cập nhật luôn phần hướng dẫn trong Instructions để người chơi dễ nhớ
        if (instLeft) instLeft.innerText = formatKeyName(window.gameKeys.left);
        if (instRight) instRight.innerText = formatKeyName(window.gameKeys.right);
        if (instDown) instDown.innerText = formatKeyName(window.gameKeys.down);
        if (instRotate) instRotate.innerText = formatKeyName(window.gameKeys.rotate);
        if (instDrop) instDrop.innerText = formatKeyName(window.gameKeys.drop);
    }

    // Đợi 0.1s để file game.js chạy kịp rồi mới load
    setTimeout(loadControlSettings, 100);

    let isListeningForKey = false; // Cờ tránh lỗi spam click

    // Hàm "Gài bẫy" chờ user nhập phím
    function setupKeyBinding(btnElement, actionName) {
        if (!btnElement) return;
        btnElement.addEventListener('click', () => {
            if (isListeningForKey) return; // Đang chờ phím khác rồi thì bỏ qua
            if (typeof playClickSound === 'function') playClickSound();

            isListeningForKey = true;
            btnElement.innerText = "PRESS KEY...";
            btnElement.classList.add('flashing'); 
            btnElement.style.color = "var(--neon-red)";
            btnElement.style.borderColor = "var(--neon-red)";

            const keydownHandler = (e) => {
                e.preventDefault(); // Chặn cuộn trang khi đang nhập phím
                let newKey = e.key;
                
                // Cập nhật biến game và LocalStorage
                window.gameKeys[actionName] = newKey;
                let storageName = 'key' + actionName.charAt(0).toUpperCase() + actionName.slice(1);
                localStorage.setItem(storageName, newKey);

                // Trả UI về trạng thái bình thường
                btnElement.innerText = formatKeyName(newKey);
                btnElement.classList.remove('flashing');
                btnElement.style.color = "var(--neon-purple)";
                btnElement.style.borderColor = "var(--neon-purple)";
                
                // Gỡ bẫy
                document.removeEventListener('keydown', keydownHandler);
                isListeningForKey = false;
            };

            document.addEventListener('keydown', keydownHandler);
        });
    }

    setupKeyBinding(btnKeyLeft, 'left');
    setupKeyBinding(btnKeyRight, 'right');
    setupKeyBinding(btnKeyDown, 'down');
    setupKeyBinding(btnKeyRotate, 'rotate');
    setupKeyBinding(btnKeyDrop, 'drop');

    // Khởi chạy ngay khi vừa vào web
    loadAudioSettings();

    // 2. Lắng nghe người dùng kéo thanh trượt (Cập nhật Real-time & Lưu)
    if (volStandby) {
        volStandby.addEventListener('input', (e) => {
            const vol = e.target.value;
            if (standbyMusic) standbyMusic.volume = vol;
            localStorage.setItem('volStandby', vol);
        });
    }

    if (volGameplay) {
        volGameplay.addEventListener('input', (e) => {
            const vol = e.target.value;
            if (bgmMusic) bgmMusic.volume = vol;
            localStorage.setItem('volGameplay', vol);
        });
    }

    if (volSFX) {
        volSFX.addEventListener('input', (e) => {
            const vol = e.target.value;
            if (startSound) startSound.volume = vol;
            if (clearSound) clearSound.volume = vol;
            if (gameOverSound) gameOverSound.volume = vol;
            localStorage.setItem('volSFX', vol);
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

    window.showGameScreen = function () {
        hideAllScreens();
        gameScreen.classList.remove('hidden');
        const bgVideo = document.getElementById('bgVideo');
        if (bgVideo) bgVideo.classList.add('blur-bg');
        if (standbyMusic) standbyMusic.pause();
        if (typeof window.startTetrisGame === "function") window.startTetrisGame();
    };

    window.showGameOverScreen = function () {
        hideAllScreens();
        gameOverScreen.classList.remove('hidden');
    };
    // --- HỆ THỐNG AUTO-PLAY NHẠC CHỜ (Lách luật Browser) ---
    const startAudioOnInteract = () => {
        // Chỉ bật nhạc nếu đang ở ngoài sảnh (gameScreen đang ẩn) và nhạc đang tắt
        if (standbyMusic && standbyMusic.paused && gameScreen.classList.contains('hidden')) {
            standbyMusic.volume = localStorage.getItem('volStandby') || 0.8;
            standbyMusic.play().catch(e => console.log("Trình duyệt vẫn chặn: ", e));
        }

        // Bật xong rồi thì gỡ bẫy đi để không bị gọi lại nhiều lần gây lag
        document.removeEventListener('click', startAudioOnInteract);
        document.removeEventListener('keydown', startAudioOnInteract);
    };

    // Gài bẫy: Lắng nghe cái Click hoặc Bấm phím ĐẦU TIÊN của người dùng
    document.addEventListener('click', startAudioOnInteract);
    document.addEventListener('keydown', startAudioOnInteract);

    // ĐÃ FIX: CHẠM MẠCH LEADERBOARD (Mặc định tải EASY)
    if (btnLeaderboard) {
        btnLeaderboard.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            hideAllScreens();
            if (leaderboardScreen) leaderboardScreen.classList.remove('hidden');

            if (typeof window.loadLeaderboard === 'function') {
                window.loadLeaderboard('EASY');
            }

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

    // ĐÃ FIX: CHUYỂN TAB TẢI LEADERBOARD
    tabBtns.forEach(btn => {
        btn.addEventListener('click', (e) => {
            if (typeof playClickSound === 'function') playClickSound();
            tabBtns.forEach(b => b.classList.remove('active'));
            e.target.classList.add('active');

            const selectedMode = e.target.getAttribute('data-mode');
            if (typeof window.loadLeaderboard === 'function') {
                window.loadLeaderboard(selectedMode);
            }
        });
    });

    // Settings Modal Toggles
    if (btnSettings) {
        btnSettings.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (settingsModal) settingsModal.classList.remove('hidden');
        });
    }
    if (btnCloseSettings) {
        btnCloseSettings.addEventListener('click', () => {
            if (typeof playClickSound === 'function') playClickSound();
            if (settingsModal) settingsModal.classList.add('hidden');
        });
    }
});