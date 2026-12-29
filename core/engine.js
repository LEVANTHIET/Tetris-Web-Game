import { createEmptyBoard, hasCollision, getGhostY, lockAndClearBoard } from './board.js';
import { createPieceState, rotatePieceSRS, pickNextPieceType } from './pieces.js';
import { AUGMENTS_DATABASE, getReachedMilestones, calculateClearScore, getAugmentTierColor } from './augments-data.js';

const MODE_CONFIGS = {
    EASY: { baseDropSpeed: 700, visibleNextCount: 1, isTimeAttack: false },
    NORMAL: { baseDropSpeed: 500, visibleNextCount: 1, isTimeAttack: false },
    HARD: { baseDropSpeed: 350, visibleNextCount: 1, isTimeAttack: false },
    EXTREME: { baseDropSpeed: 225, visibleNextCount: 0, isTimeAttack: false },
    TIME_ATTACK: { baseDropSpeed: 500, visibleNextCount: 1, isTimeAttack: true }
};

const MOVEMENT_TIMING = { das: 160, arr: 45 };
const MAX_HOLD_SLOTS = 1;

function safeCall(fn, ...args) {
    if (typeof fn === 'function') fn(...args);
}

function clonePiece(piece) {
    return { ...piece, matrix: piece.matrix.map(row => [...row]) };
}

function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = String(Math.floor(safe / 60)).padStart(2, '0');
    const seconds = String(safe % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

function findAugmentById(id) {
    for (const tier of Object.keys(AUGMENTS_DATABASE)) {
        const match = AUGMENTS_DATABASE[tier].find(item => item.id === id);
        if (match) return match;
    }
    return null;
}

function getModeConfig(modeName) {
    return MODE_CONFIGS[modeName] || MODE_CONFIGS.NORMAL;
}

function resetRunState(state) {
    const config = getModeConfig(state.modeName);
    Object.assign(state, {
        board: createEmptyBoard(), baseDropSpeed: config.baseDropSpeed,
        currentDropSpeed: config.baseDropSpeed, dropCounter: 0,
        activePiece: null, nextPieces: [], holdPieces: [],
        maxHoldSlots: MAX_HOLD_SLOTS, holdsUsedThisTurn: 0,
        lastActionWasRotate: false, comboCount: 0, pieceCount: 0,
        score: 0, timeElapsed: 0, gameOver: false,
        activeAugments: [], augmentStage: 0
    });
}

function spawnNextPiece(state, hasAugmentFn) {
    state.pieceCount += 1;
    if (state.nextPieces.length === 0) {
        state.nextPieces.push(createPieceState(pickNextPieceType(state.pieceCount, hasAugmentFn)));
    }
    state.activePiece = state.nextPieces.shift();
    state.nextPieces.push(createPieceState(pickNextPieceType(state.pieceCount, hasAugmentFn)));
    state.lastActionWasRotate = false;
}

function emitClearTexts(scoreInfo, result, callbacks) {
    if (scoreInfo.label) safeCall(callbacks.onFloatingText, scoreInfo.label, scoreInfo.labelColor);
    if (result.blackHoleCleared > 0) safeCall(callbacks.onFloatingText, 'BLACK HOLE!', '#bc13fe');
    if (scoreInfo.comboLabel) safeCall(callbacks.onFloatingText, scoreInfo.comboLabel, '#ff9900');
    if (result.shockTriggered) safeCall(callbacks.onFloatingText, 'NEON SHOCK!', '#00f3ff');
}

function applyScoreDelta(state, points, callbacks) {
    if (state.gameOver) return;
    state.score += points;
    safeCall(callbacks.onScoreChange, state.score);
    const reached = getReachedMilestones(state.score, state.augmentStage);
    state.augmentStage = reached.nextStage;
    reached.tiersToTrigger.forEach(tier => safeCall(callbacks.onAugmentMilestone, tier));
}

function triggerGameOver(state, callbacks) {
    state.gameOver = true;
    safeCall(callbacks.onGameOver, {
        score: state.score,
        timeElapsed: state.timeElapsed,
        modeName: state.modeName,
        rawTimeRecord: state.timeElapsed
    });
}

function handleLineClear(state, result, hasAugmentFn, callbacks) {
    if (result.linesCleared === 0) {
        state.comboCount = 0;
        return;
    }
    state.comboCount += 1;
    result.clearedRows.forEach(row => safeCall(callbacks.onParticles, row));
    const scoreInfo = calculateClearScore({
        linesCleared: result.linesCleared,
        isTSpin: result.isTSpin,
        comboCount: state.comboCount,
        hasAugment: hasAugmentFn
    });
    safeCall(callbacks.onLineClear, {
        linesCleared: result.linesCleared,
        clearedRows: result.clearedRows,
        isTSpin: result.isTSpin,
        pointsEarned: scoreInfo.pointsEarned
    });
    emitClearTexts(scoreInfo, result, callbacks);
    applyScoreDelta(state, scoreInfo.pointsEarned, callbacks);
}

function lockAndSpawn(state, hasAugmentFn, callbacks) {
    const result = lockAndClearBoard(state.board, state.activePiece, {
        lastActionWasRotate: state.lastActionWasRotate,
        hasAugment: hasAugmentFn
    });
    if (result.toppedOut) {
        triggerGameOver(state, callbacks);
        return;
    }
    handleLineClear(state, result, hasAugmentFn, callbacks);
    state.holdsUsedThisTurn = 0;
    spawnNextPiece(state, hasAugmentFn);
    const spawned = state.activePiece;
    if (hasCollision(state.board, spawned.x, spawned.y, spawned.matrix)) {
        triggerGameOver(state, callbacks);
    }
}

function applyTimeStasis(state, hasAugmentFn, callbacks) {
    if (state.gameOver || !hasAugmentFn('ngung_dong')) return;
    state.dropCounter = -2000;
    safeCall(callbacks.onFloatingText, 'ZA WARUDO!', '#bc13fe');
}

function applyAugmentEffect(state, augmentId, callbacks) {
    if (augmentId === 'trong_luc') state.currentDropSpeed *= 1.15;
    else if (augmentId === 'giai_toa') applyScoreDelta(state, 2000, callbacks);
    else if (augmentId === 'giai_toa_vang') applyScoreDelta(state, 3500, callbacks);
}

function tryMovePiece(state, dx, dy) {
    if (state.gameOver || !state.activePiece) return false;
    const nextX = state.activePiece.x + dx;
    const nextY = state.activePiece.y + dy;
    if (hasCollision(state.board, nextX, nextY, state.activePiece.matrix)) return false;
    state.activePiece.x = nextX;
    state.activePiece.y = nextY;
    state.lastActionWasRotate = false;
    return true;
}

function executeMoveHorizontal(state, dir) {
    if (!dir) return false;
    return tryMovePiece(state, dir < 0 ? -1 : 1, 0);
}

function executeStartNewGame(state, hasAugment, callbacks) {
    resetRunState(state);
    spawnNextPiece(state, hasAugment);
    safeCall(callbacks.onScoreChange, state.score);
}

function applyMode(state, modeName) {
    state.modeName = MODE_CONFIGS[modeName] ? modeName : 'NORMAL';
    const config = getModeConfig(state.modeName);
    state.baseDropSpeed = config.baseDropSpeed;
    state.currentDropSpeed = config.baseDropSpeed;
}

function executeHardDrop(state, hasAugment, callbacks) {
    if (state.gameOver || !state.activePiece) return false;
    const piece = state.activePiece;
    piece.y = getGhostY(state.board, piece.x, piece.y, piece.matrix);
    state.lastActionWasRotate = false;
    lockAndSpawn(state, hasAugment, callbacks);
    state.dropCounter = 0;
    applyTimeStasis(state, hasAugment, callbacks);
    return true;
}

function executeRotate(state, dir) {
    if (state.gameOver || !state.activePiece) return false;
    const res = rotatePieceSRS(state.board, state.activePiece, dir, hasCollision);
    if (!res.rotated) return false;
    state.activePiece = res.pieceState;
    state.lastActionWasRotate = true;
    return true;
}

function executeHold(state, hasAugment, callbacks) {
    if (state.gameOver || !state.activePiece || state.holdsUsedThisTurn >= 1) return false;
    const currentType = state.activePiece.type;
    state.holdsUsedThisTurn += 1;
    if (state.dropCounter > 0) state.dropCounter = 0;
    if (state.holdPieces.length === 0) {
        state.holdPieces.push(createPieceState(currentType));
        spawnNextPiece(state, hasAugment);
    } else {
        const held = state.holdPieces.shift();
        state.holdPieces.push(createPieceState(currentType));
        state.activePiece = createPieceState(held.type);
        state.lastActionWasRotate = false;
    }
    const spawned = state.activePiece;
    if (hasCollision(state.board, spawned.x, spawned.y, spawned.matrix)) {
        triggerGameOver(state, callbacks);
    }
    return true;
}

function advanceFrame(state, deltaMs, hasAugment, callbacks) {
    if (state.gameOver || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    state.dropCounter += deltaMs;
    if (state.dropCounter <= state.currentDropSpeed) return;
    state.dropCounter = 0;
    const piece = state.activePiece;
    if (!piece) return;
    if (!hasCollision(state.board, piece.x, piece.y + 1, piece.matrix)) {
        piece.y += 1;
        return;
    }
    lockAndSpawn(state, hasAugment, callbacks);
}

function advanceSecond(state) {
    if (!state.gameOver) state.timeElapsed += 1;
}

function chooseAugment(state, augmentId, callbacks) {
    if (state.gameOver) return;
    if (state.dropCounter > 0) state.dropCounter = 0;
    state.activeAugments.push(augmentId);
    applyAugmentEffect(state, augmentId, callbacks);
    const aug = findAugmentById(augmentId);
    if (!aug) return;
    safeCall(callbacks.onFloatingText, `${aug.name} ACTIVATED!`, getAugmentTierColor(aug.tier));
}

export function computeFittedFontSize(measuredWidth, maxWidth = 284, baseSize = 15, minSize = 8) {
    if (!Number.isFinite(measuredWidth) || measuredWidth <= maxWidth || measuredWidth <= 0) {
        return baseSize;
    }
    const scaled = Math.floor(baseSize * (maxWidth / measuredWidth));
    return Math.max(minSize, Math.min(baseSize, scaled));
}

function buildSnapshot(state) {
    const config = getModeConfig(state.modeName);
    const active = state.activePiece;
    const ghostY = active ? getGhostY(state.board, active.x, active.y, active.matrix) : 0;
    return {
        board: state.board.map(row => [...row]),
        activePiece: active ? clonePiece(active) : null,
        ghostY,
        isPieceVisible: true,
        nextPieces: state.nextPieces.map(clonePiece),
        visibleNextCount: config.visibleNextCount,
        holdPieces: state.holdPieces.map(clonePiece),
        maxHoldSlots: state.maxHoldSlots,
        score: state.score,
        modeName: state.modeName,
        timeDisplay: formatTime(state.timeElapsed),
        rawTimeRecord: state.timeElapsed,
        isTimeAttack: config.isTimeAttack,
        fogStartRow: null,
        gameOver: state.gameOver,
        activeAugments: [...state.activeAugments]
    };
}

export function createGameEngine(callbacks = {}) {
    const state = { modeName: 'NORMAL' };
    const hasAugment = id => state.activeAugments.includes(id);

    resetRunState(state);
    spawnNextPiece(state, hasAugment);

    return {
        setMode: modeName => applyMode(state, modeName),
        startNewGame: () => executeStartNewGame(state, hasAugment, callbacks),
        moveHorizontal: dir => executeMoveHorizontal(state, dir),
        softDrop: () => tryMovePiece(state, 0, 1),
        hardDrop: () => executeHardDrop(state, hasAugment, callbacks),
        rotate: (dir = 1) => executeRotate(state, dir),
        hold: () => executeHold(state, hasAugment, callbacks),
        tickFrame: deltaMs => advanceFrame(state, deltaMs, hasAugment, callbacks),
        tickSecond: () => advanceSecond(state),
        selectAugment: augmentId => chooseAugment(state, augmentId, callbacks),
        addBonusScore: points => applyScoreDelta(state, points, callbacks),
        hasAugment,
        getMovementTiming: () => ({ ...MOVEMENT_TIMING }),
        getSnapshot: () => buildSnapshot(state)
    };
}
