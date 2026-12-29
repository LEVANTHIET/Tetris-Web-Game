import { createGameEngine } from './core/engine.js';
import { createAudioManager } from './ui/audio.js';
import { createRenderer } from './ui/renderer.js';
import { createControlsManager } from './ui/controls.js';
import { createScreenManager } from './ui/screens.js';
import { createFirebaseService } from './ui/firebase-service.js';

function resolveModeName(arg1, _extremeFlag, modeName) {
    return typeof arg1 === 'string' ? arg1 : (modeName || 'NORMAL');
}

function executeAction(engine, action) {
    const actions = {
        left: () => engine.moveHorizontal(-1),
        right: () => engine.moveHorizontal(1),
        down: () => engine.softDrop(),
        rotate: () => engine.rotate(1),
        drop: () => engine.hardDrop(),
        hold: () => engine.hold()
    };
    if (actions[action]) actions[action]();
}

function setPausedState(app, value) {
    app.isPaused = value;
    window.isPaused = value;
}

function stopLoops(app) {
    if (app.animationId) cancelAnimationFrame(app.animationId);
    if (app.timerInterval) clearInterval(app.timerInterval);
    app.animationId = null;
    app.timerInterval = null;
}

function showNextAugment(app) {
    if (app.pendingAugmentTiers.length === 0) {
        setPausedState(app, false);
        app.lastTime = performance.now();
        app.audio.resumeGameplayMusic();
        return;
    }
    const tier = app.pendingAugmentTiers.shift();
    app.controls.clearHeldKeys();
    setPausedState(app, true);
    app.audio.pauseGameplayMusic();
    app.screens.openAugmentModal(tier, (augment) => {
        app.engine.selectAugment(augment.id);
        showNextAugment(app);
    });
}

function handleGameOver(app) {
    stopLoops(app);
    app.controls.clearHeldKeys();
    app.audio.pauseGameplayMusic();
    app.audio.playGameOver();
    const snap = app.engine.getSnapshot();
    app.renderer.renderStatic(snap);
    app.screens.showGameOverScreen(snap.score);
    app.firebase.updateBestScore(snap.modeName, snap.score, snap.rawTimeRecord);
}

function runGameFrame(app, timestamp = 0) {
    const snap = app.engine.getSnapshot(timestamp);
    if (snap.gameOver) return;
    const deltaMs = Math.max(0, Math.min(timestamp - app.lastTime, 100));
    app.lastTime = timestamp;
    if (!app.isPaused) {
        app.controls.update(deltaMs);
        app.engine.tickFrame(deltaMs, timestamp);
        app.renderer.render(app.engine.getSnapshot(timestamp));
    }
    app.animationId = requestAnimationFrame((nextTs) => runGameFrame(app, nextTs));
}

function startTimer(app) {
    if (app.timerInterval) clearInterval(app.timerInterval);
    app.timerInterval = setInterval(() => {
        if (app.engine.getSnapshot().gameOver || app.isPaused) return;
        app.engine.tickSecond();
        app.screens.updateTimer(app.engine.getSnapshot().timeDisplay);
    }, 1000);
}

function setGameMode(app, arg1, extremeFlag, modeName) {
    const resolved = resolveModeName(arg1, extremeFlag, modeName);
    app.engine.setMode(resolved);
    window.currentModeName = resolved;
}

function startTetrisGame(app) {
    stopLoops(app);
    app.pendingAugmentTiers = [];
    app.controls.clearHeldKeys();
    setPausedState(app, false);
    app.renderer.resetEffects();
    app.screens.hidePauseModal();
    app.screens.closeAugmentModal();
    app.screens.setPauseButtonText('PAUSE');

    app.engine.startNewGame();
    const snap = app.engine.getSnapshot();
    app.screens.updateScore(snap.score);
    app.screens.updateTimer(snap.timeDisplay);
    app.firebase.loadBestScore(snap.modeName);
    app.renderer.renderStatic(snap);

    app.audio.stopGameOver();
    app.audio.startGameplayMusic();
    startTimer(app);
    app.lastTime = performance.now();
    app.animationId = requestAnimationFrame((nextTs) => runGameFrame(app, nextTs));
}

function showGameScreenAndStart(app) {
    app.screens.showGameScreen();
    app.audio.pauseStandbyMusic();
    startTetrisGame(app);
}

function pauseGame(app) {
    const snap = app.engine.getSnapshot();
    if (snap.gameOver || !app.screens.isGameScreenActive()) return;
    if (app.screens.isAugmentModalOpen() || app.screens.isQuitConfirmOpen()) return;
    app.controls.clearHeldKeys();
    setPausedState(app, true);
    app.audio.pauseGameplayMusic();
    app.screens.showPauseModal();
    app.screens.setPauseButtonText('RESUME');
}

function resumeGame(app) {
    const snap = app.engine.getSnapshot();
    if (snap.gameOver || app.screens.isAugmentModalOpen() || app.screens.isQuitConfirmOpen()) return;
    setPausedState(app, false);
    app.lastTime = performance.now();
    app.screens.hidePauseModal();
    app.screens.setPauseButtonText('PAUSE');
    app.audio.resumeGameplayMusic();
}

function togglePause(app) {
    if (app.screens.isPauseModalOpen()) resumeGame(app);
    else if (!app.isPaused) pauseGame(app);
}

function quitGame(app) {
    stopLoops(app);
    app.pendingAugmentTiers = [];
    app.controls.clearHeldKeys();
    setPausedState(app, false);
    app.screens.hidePauseModal();
    app.screens.closeAugmentModal();
    app.screens.setPauseButtonText('PAUSE');
    app.audio.stopAllForQuit();
    app.screens.showIntroScreen();
}

function handlePauseKey(app, key) {
    if (app.screens.isAugmentModalOpen()) return;
    if (app.screens.isQuitConfirmOpen() && key === 'Escape') {
        app.screens.hideQuitConfirmModal();
        resumeGame(app);
    } else if (!app.screens.isQuitConfirmOpen()) {
        togglePause(app);
    }
}

function createEngineCallbacks(app) {
    return {
        onLineClear: () => app.audio.playClear(),
        onParticles: (row) => app.renderer.addLineParticles(row),
        onFloatingText: (text, color) => app.renderer.addFloatingText(text, color),
        onPhoenixRebirth: (payload) => app.renderer.spawnPhoenixParticles(payload && payload.rowsCleared ? payload.rowsCleared : 6),
        onScoreChange: (score) => app.screens.updateScore(score),
        onAugmentMilestone: (tier) => {
            const wasIdle = app.pendingAugmentTiers.length === 0;
            app.pendingAugmentTiers.push(tier);
            if (wasIdle) showNextAugment(app);
        },
        onGameOver: () => handleGameOver(app)
    };
}

function createScreenHandlers(app) {
    return {
        onButtonClick: () => app.audio.playClick(),
        isLoggedIn: () => app.firebase.isLoggedIn(),
        onSelectMode: (mode) => { setGameMode(app, mode); showGameScreenAndStart(app); },
        onHomeFromGameOver: () => { app.audio.stopGameOver(); app.audio.startStandbyMusic(true); },
        onPlayAgain: () => { app.audio.stopGameOver(); showGameScreenAndStart(app); },
        onOpenProfile: () => app.firebase.refreshProfile(),
        onTogglePause: () => togglePause(app),
        onResume: () => resumeGame(app),
        onRestart: () => startTetrisGame(app),
        onOpenQuitModal: () => { app.controls.clearHeldKeys(); setPausedState(app, true); app.audio.pauseGameplayMusic(); },
        onConfirmQuit: () => quitGame(app),
        onCancelQuit: () => resumeGame(app),
        onLoadLeaderboard: (mode) => app.firebase.loadLeaderboard(mode),
        onSignOut: () => app.firebase.signOutUser(),
        onResetPassword: () => app.firebase.resetUserPassword()
    };
}

function exposeWindowApi(app) {
    Object.assign(window, {
        isPaused: app.isPaused,
        showIntroScreen: () => app.screens.showIntroScreen(),
        showModeScreen: () => app.screens.showModeScreen(),
        showGameScreen: () => showGameScreenAndStart(app),
        showGameOverScreen: () => app.screens.showGameOverScreen(),
        showError: (msg) => app.screens.showError(msg),
        setGameMode: (arg1, extremeFlag, modeName) => setGameMode(app, arg1, extremeFlag, modeName),
        startTetrisGame: () => startTetrisGame(app),
        pauseGame: () => pauseGame(app),
        resumeGame: () => resumeGame(app),
        togglePause: () => togglePause(app),
        quitGame: () => quitGame(app),
        loadLeaderboard: (mode) => app.firebase.loadLeaderboard(mode),
        signOutUser: () => app.firebase.signOutUser(),
        resetUserPassword: () => app.firebase.resetUserPassword()
    });
}

function bootstrap() {
    const app = {
        audio: createAudioManager(),
        renderer: createRenderer(
            document.getElementById('gameBoard'),
            document.getElementById('nextBoard'),
            document.getElementById('holdBoard')
        ),
        isPaused: false,
        animationId: null,
        timerInterval: null,
        lastTime: 0,
        pendingAugmentTiers: []
    };
    app.engine = createGameEngine(createEngineCallbacks(app));
    app.screens = createScreenManager(createScreenHandlers(app));
    app.firebase = createFirebaseService(app.screens);
    app.controls = createControlsManager({
        onButtonClick: () => app.audio.playClick(),
        onError: (msg) => app.screens.showError(msg),
        getMovementTiming: () => app.engine.getMovementTiming(),
        onAction: (action) => { executeAction(app.engine, action); app.renderer.renderStatic(app.engine.getSnapshot()); },
        onPauseKey: (key) => handlePauseKey(app, key),
        isGameActive: () => app.screens.isGameScreenActive(),
        isGameOver: () => app.engine.getSnapshot().gameOver,
        isPaused: () => app.isPaused
    });
    app.screens.bindEvents();
    app.firebase.init();
    app.audio.init(() => app.screens.isGameScreenHidden());
    app.controls.init();
    exposeWindowApi(app);
}

if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
} else {
    bootstrap();
}
