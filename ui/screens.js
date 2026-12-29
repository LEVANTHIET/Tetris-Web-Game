import { pickAugmentChoices } from '../core/augments-data.js';

const TIER_CLASSES = { silver: 'tier-silver', gold: 'tier-gold', prismatic: 'tier-prismatic' };
const MODE_BUTTONS = [
    ['btnEasy', 'EASY'],
    ['btnNormal', 'NORMAL'],
    ['btnHard', 'HARD'],
    ['btnExtreme', 'EXTREME'],
    ['btnTimeAttack', 'TIME_ATTACK']
];

const byId = (id) => document.getElementById(id);
const showEl = (id) => { const el = byId(id); if (el) el.classList.remove('hidden'); };
const hideEl = (id) => { const el = byId(id); if (el) el.classList.add('hidden'); };
const isElOpen = (id) => { const el = byId(id); return Boolean(el && !el.classList.contains('hidden')); };
const setText = (id, value) => { const el = byId(id); if (el) el.innerText = value; };
const onClick = (id, handler) => { const el = byId(id); if (el) el.addEventListener('click', handler); };

function createAugmentCard(augment, colorClass, onSelect) {
    const card = document.createElement('div');
    card.className = `augment-card ${colorClass}`;
    const icon = document.createElement('div');
    icon.style.cssText = 'font-size: 3rem; margin-bottom: 15px;';
    icon.textContent = augment.icon;
    const heading = document.createElement('h3');
    heading.style.cssText = 'font-size: 0.8rem; margin-bottom: 10px;';
    heading.textContent = augment.name;
    const desc = document.createElement('p');
    desc.style.cssText = 'font-size: 0.6rem; color: #fff; line-height: 1.5; font-family: sans-serif;';
    desc.textContent = augment.desc;
    card.append(icon, heading, desc);
    card.addEventListener('click', () => onSelect(augment));
    return card;
}

function setActiveLeaderboardTab(mode) {
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.classList.toggle('active', btn.getAttribute('data-mode') === mode);
    });
}

function hideAllScreens(bgVideo) {
    document.querySelectorAll('.screen').forEach((screen) => screen.classList.add('hidden'));
    if (bgVideo) bgVideo.classList.remove('blur-bg');
}

function showScreen(bgVideo, screenId, blur = false) {
    hideAllScreens(bgVideo);
    showEl(screenId);
    if (blur && bgVideo) bgVideo.classList.add('blur-bg');
}

function showErrorToast(message) {
    const msgEl = byId('customAlertMessage');
    if (!msgEl) return;
    msgEl.textContent = message;
    showEl('customAlertBox');
}

function updateProfilePanel(data, fallbackEmail = '') {
    const email = data.email || fallbackEmail;
    const emailPrefix = email ? email.split('@')[0] : 'PLAYER';
    const displayName = (data.username || emailPrefix).toUpperCase();
    setText('profileUsernameDisplay', displayName);
    setText('profileEmailDisplay', email);
    setText('statEasy', `${data.EASY_score || 0} pts | ${data.EASY_time || 0}s`);
    setText('statNormal', `${data.NORMAL_score || 0} pts | ${data.NORMAL_time || 0}s`);
    setText('statHard', `${data.HARD_score || 0} pts | ${data.HARD_time || 0}s`);
    setText('statExtreme', `${data.EXTREME_score || 0} pts | ${data.EXTREME_time || 0}s`);
    setText('statTimeAttack', `${data.TIME_ATTACK_score || 0} pts | ${data.TIME_ATTACK_time || 0}s`);
}

function openAugmentSelectionModal(tier, onPick) {
    const container = byId('augmentCards');
    const title = byId('augmentTitle');
    if (!container || !title) return;
    const colorClass = TIER_CLASSES[tier] || 'tier-silver';
    title.innerText = `${tier.toUpperCase()} AUGMENT`;
    title.className = colorClass;
    container.textContent = '';
    pickAugmentChoices(tier, 3).forEach((aug) => {
        const card = createAugmentCard(aug, colorClass, (picked) => {
            hideEl('augmentModal');
            if (typeof onPick === 'function') onPick(picked);
        });
        container.appendChild(card);
    });
    showEl('augmentModal');
}

function bindNavButtons(bgVideo, handlers, click) {
    onClick('btnNewGame', () => {
        click();
        if (handlers.isLoggedIn && handlers.isLoggedIn()) return showScreen(bgVideo, 'modeScreen');
        showErrorToast('SYSTEM WARNING: Please Login before playing the game!');
        showScreen(bgVideo, 'authScreen');
    });
    onClick('btnHome', () => { click(); showScreen(bgVideo, 'introScreen'); if (handlers.onHomeFromGameOver) handlers.onHomeFromGameOver(); });
    onClick('btnPlayAgain', () => { click(); if (handlers.onPlayAgain) handlers.onPlayAgain(); });
    onClick('btnBackFromMode', () => { click(); showScreen(bgVideo, 'introScreen'); });
    onClick('btnSettings', () => { click(); showEl('settingsModal'); });
    onClick('btnCloseSettings', () => { click(); hideEl('settingsModal'); });
    onClick('customAlertClose', () => { click(); hideEl('customAlertBox'); });
    MODE_BUTTONS.forEach(([id, mode]) => {
        onClick(id, () => { click(); if (handlers.onSelectMode) handlers.onSelectMode(mode); });
    });
}

function bindGameButtons(handlers, click) {
    onClick('btnPauseGame', () => { click(); if (handlers.onTogglePause) handlers.onTogglePause(); });
    onClick('btnResumeGame', () => { click(); if (handlers.onResume) handlers.onResume(); });
    onClick('btnRestartFromPause', () => { click(); hideEl('pauseModal'); if (handlers.onRestart) handlers.onRestart(); });
    const openQuit = () => { click(); hideEl('pauseModal'); showEl('quitConfirmModal'); if (handlers.onOpenQuitModal) handlers.onOpenQuitModal(); };
    onClick('btnQuitFromPause', openQuit);
    onClick('btnBackFromGame', openQuit);
    onClick('btnConfirmQuit', () => { click(); hideEl('quitConfirmModal'); if (handlers.onConfirmQuit) handlers.onConfirmQuit(); });
    onClick('btnCancelQuit', () => { click(); hideEl('quitConfirmModal'); if (handlers.onCancelQuit) handlers.onCancelQuit(); });
}

function bindAuthAndLeaderboard(bgVideo, handlers, click) {
    onClick('btnLeaderboard', () => {
        click();
        showScreen(bgVideo, 'leaderboardScreen');
        setActiveLeaderboardTab('EASY');
        if (handlers.onLoadLeaderboard) handlers.onLoadLeaderboard('EASY');
    });
    onClick('btnBackFromLeaderboard', () => { click(); showScreen(bgVideo, 'introScreen'); });
    document.querySelectorAll('.tab-btn').forEach((btn) => {
        btn.addEventListener('click', (event) => {
            click();
            const mode = event.currentTarget.getAttribute('data-mode');
            setActiveLeaderboardTab(mode);
            if (handlers.onLoadLeaderboard) handlers.onLoadLeaderboard(mode);
        });
    });
    onClick('linkToSignUp', () => { click(); hideEl('signInPanel'); showEl('signUpPanel'); });
    onClick('linkToSignIn', () => { click(); hideEl('signUpPanel'); showEl('signInPanel'); });
    onClick('btnBackFromAuth', () => { click(); hideEl('signUpPanel'); showEl('signInPanel'); showScreen(bgVideo, 'introScreen'); });
    onClick('btnNavAuth', () => {
        click();
        if (handlers.isLoggedIn && handlers.isLoggedIn()) {
            showEl('profileModal');
            if (handlers.onOpenProfile) handlers.onOpenProfile();
        } else {
            showScreen(bgVideo, 'authScreen');
        }
    });
    onClick('btnCloseProfile', () => { click(); hideEl('profileModal'); });
    onClick('btnProfileSignOut', () => { click(); if (handlers.onSignOut) handlers.onSignOut(); });
    onClick('btnProfileResetPass', () => { click(); if (handlers.onResetPassword) handlers.onResetPassword(); });
}

export function createScreenManager(handlers = {}) {
    const click = handlers.onButtonClick || (() => {});
    const bgVideo = byId('bgVideo');
    return {
        bindEvents: () => {
            bindNavButtons(bgVideo, handlers, click);
            bindGameButtons(handlers, click);
            bindAuthAndLeaderboard(bgVideo, handlers, click);
        },
        showIntroScreen: () => showScreen(bgVideo, 'introScreen'),
        showAuthScreen: () => showScreen(bgVideo, 'authScreen'),
        showModeScreen: () => showScreen(bgVideo, 'modeScreen'),
        showGameScreen: () => showScreen(bgVideo, 'gameScreen', true),
        showGameOverScreen: (score) => { if (score !== undefined) setText('finalScoreDisplay', score); showScreen(bgVideo, 'gameOverScreen'); },
        showLeaderboardScreen: () => { showScreen(bgVideo, 'leaderboardScreen'); setActiveLeaderboardTab('EASY'); if (handlers.onLoadLeaderboard) handlers.onLoadLeaderboard('EASY'); },
        showError: showErrorToast,
        setNavAuthText: (text) => setText('btnNavAuth', text),
        updateProfileUI: updateProfilePanel,
        hideProfileModal: () => hideEl('profileModal'),
        showPauseModal: () => showEl('pauseModal'),
        hidePauseModal: () => hideEl('pauseModal'),
        setPauseButtonText: (text) => setText('btnPauseGame', text),
        hideQuitConfirmModal: () => hideEl('quitConfirmModal'),
        isPauseModalOpen: () => isElOpen('pauseModal'),
        isQuitConfirmOpen: () => isElOpen('quitConfirmModal'),
        isAugmentModalOpen: () => isElOpen('augmentModal'),
        openAugmentModal: openAugmentSelectionModal,
        closeAugmentModal: () => hideEl('augmentModal'),
        isGameScreenActive: () => isElOpen('gameScreen'),
        isGameScreenHidden: () => !isElOpen('gameScreen'),
        updateScore: (score) => setText('scoreDisplay', score),
        updateBestScore: (score) => setText('bestScoreDisplay', score),
        updateTimer: (text) => setText('timerDisplay', text),
        resetAuthPanels: () => { hideEl('signUpPanel'); showEl('signInPanel'); },
        getLeaderboardBody: () => byId('leaderboardBody')
    };
}
