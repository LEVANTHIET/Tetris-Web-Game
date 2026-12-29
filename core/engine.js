import { createEmptyBoard, hasCollision, getGhostY, lockAndClearBoard, triggerPhoenixClear } from './board.js';
import { createPieceState, rotatePieceSRS, pickNextPieceType } from './pieces.js';
import {
    getReachedMilestones, calculateClearScore, getAugmentTierColor,
    findAugmentById, getVisibleNextCount, getMovementTimingFor
} from './augments-data.js';
import {
    TIME_ATTACK_DURATION_SEC, normalizeModeName, getModeConfig,
    getTimeAttackSpeed, getFogStartRow, isExtremePieceVisible, getTimeDisplay
} from './mode-config.js';

const MAX_HOLD_SLOTS = 1;
const NEXT_QUEUE_SIZE = 3;
const PHOENIX_CLEAR_ROWS = 6;

export { getTimeAttackSpeed, getFogStartRow, isExtremePieceVisible };

function safeCall(fn, ...args) {
    if (typeof fn === 'function') fn(...args);
}

function clonePiece(piece) {
    return { ...piece, matrix: piece.matrix.map(row => [...row]) };
}

function syncDropSpeed(state) {
    const config = getModeConfig(state.modeName);
    const base = config.isTimeAttack
        ? getTimeAttackSpeed(state.timeElapsed, state.baseDropSpeed)
        : state.baseDropSpeed;
    state.currentDropSpeed = base * state.speedMultiplier;
}

function resetRunState(state) {
    const config = getModeConfig(state.modeName);
    Object.assign(state, {
        board: createEmptyBoard(), baseDropSpeed: config.baseDropSpeed,
        speedMultiplier: 1, currentDropSpeed: config.baseDropSpeed,
        dropCounter: 0, lastTimestampMs: 0,
        activePiece: null, nextPieces: [], holdPieces: [],
        maxHoldSlots: MAX_HOLD_SLOTS, holdsUsedThisTurn: 0, phoenixUsed: false,
        lastActionWasRotate: false, comboCount: 0, pieceCount: 0,
        score: 0, timeElapsed: 0, gameOver: false,
        activeAugments: [], augmentStage: 0
    });
}

function fillNextQueue(state, hasAugmentFn) {
    while (state.nextPieces.length < NEXT_QUEUE_SIZE) {
        state.nextPieces.push(createPieceState(pickNextPieceType(state.pieceCount, hasAugmentFn)));
    }
}

function spawnNextPiece(state, hasAugmentFn) {
    state.pieceCount += 1;
    fillNextQueue(state, hasAugmentFn);
    state.activePiece = state.nextPieces.shift();
    fillNextQueue(state, hasAugmentFn);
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
        score: state.score, timeElapsed: state.timeElapsed,
        modeName: state.modeName, rawTimeRecord: state.timeElapsed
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
        linesCleared: result.linesCleared, isTSpin: result.isTSpin,
        comboCount: state.comboCount, hasAugment: hasAugmentFn
    });
    safeCall(callbacks.onLineClear, {
        linesCleared: result.linesCleared, clearedRows: result.clearedRows,
        isTSpin: result.isTSpin, pointsEarned: scoreInfo.pointsEarned
    });
    emitClearTexts(scoreInfo, result, callbacks);
    applyScoreDelta(state, scoreInfo.pointsEarned, callbacks);
}

function tryPhoenixRebirth(state, hasAugmentFn, callbacks) {
    if (!hasAugmentFn('phuong_hoang') || state.phoenixUsed) return false;
    state.phoenixUsed = true;
    const rowsCleared = triggerPhoenixClear(state.board, PHOENIX_CLEAR_ROWS);
    state.dropCounter = 0;
    state.holdsUsedThisTurn = 0;
    state.comboCount = 0;
    spawnNextPiece(state, hasAugmentFn);
    safeCall(callbacks.onPhoenixRebirth, { rowsCleared });
    safeCall(callbacks.onFloatingText, 'PHOENIX REBIRTH!', '#ff6600');
    return true;
}

function handleTopOut(state, hasAugmentFn, callbacks) {
    if (tryPhoenixRebirth(state, hasAugmentFn, callbacks)) return;
    triggerGameOver(state, callbacks);
}

function lockAndSpawn(state, hasAugmentFn, callbacks) {
    const result = lockAndClearBoard(state.board, state.activePiece, {
        lastActionWasRotate: state.lastActionWasRotate,
        hasAugment: hasAugmentFn
    });
    if (result.toppedOut) {
        handleTopOut(state, hasAugmentFn, callbacks);
        return;
    }
    handleLineClear(state, result, hasAugmentFn, callbacks);
    state.holdsUsedThisTurn = 0;
    spawnNextPiece(state, hasAugmentFn);
    const spawned = state.activePiece;
    if (hasCollision(state.board, spawned.x, spawned.y, spawned.matrix)) {
        handleTopOut(state, hasAugmentFn, callbacks);
    }
}

function applyTimeStasis(state, hasAugmentFn, callbacks) {
    if (state.gameOver || !hasAugmentFn('ngung_dong')) return;
    state.dropCounter = state.currentDropSpeed - 2000;
    safeCall(callbacks.onFloatingText, 'ZA WARUDO!', '#bc13fe');
}

function applyAugmentEffect(state, augmentId, callbacks) {
    if (augmentId === 'trong_luc') { state.speedMultiplier *= 1.15; syncDropSpeed(state); }
    else if (augmentId === 'giai_toa') applyScoreDelta(state, 2000, callbacks);
    else if (augmentId === 'giai_toa_vang') applyScoreDelta(state, 3500, callbacks);
    else if (augmentId === 'kho_kep') state.maxHoldSlots = 2;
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
    state.modeName = normalizeModeName(modeName);
    state.baseDropSpeed = getModeConfig(state.modeName).baseDropSpeed;
    syncDropSpeed(state);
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
    if (state.gameOver || !state.activePiece) return false;
    if (state.holdsUsedThisTurn >= state.maxHoldSlots) return false;
    const currentType = state.activePiece.type;
    state.holdsUsedThisTurn += 1;
    if (state.dropCounter > 0) state.dropCounter = 0;
    if (state.holdPieces.length < state.maxHoldSlots) {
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
        handleTopOut(state, hasAugment, callbacks);
    }
    return true;
}

function advanceFrame(state, deltaMs, timestampMs, hasAugment, callbacks) {
    if (state.gameOver || !Number.isFinite(deltaMs) || deltaMs <= 0) return;
    if (Number.isFinite(timestampMs)) state.lastTimestampMs = timestampMs;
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

function advanceSecond(state, callbacks) {
    if (state.gameOver) return;
    state.timeElapsed += 1;
    if (!getModeConfig(state.modeName).isTimeAttack) return;
    syncDropSpeed(state);
    if (state.timeElapsed >= TIME_ATTACK_DURATION_SEC) {
        triggerGameOver(state, callbacks);
    }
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

function buildSnapshot(state, hasAugment, timestampMs) {
    const config = getModeConfig(state.modeName);
    const active = state.activePiece;
    const ghostY = active ? getGhostY(state.board, active.x, active.y, active.matrix) : 0;
    const effectiveTs = timestampMs === undefined ? state.lastTimestampMs : timestampMs;
    const timeRemaining = TIME_ATTACK_DURATION_SEC - state.timeElapsed;
    return {
        board: state.board.map(row => [...row]),
        activePiece: active ? clonePiece(active) : null,
        ghostY, isPieceVisible: isExtremePieceVisible(state.modeName, effectiveTs),
        nextPieces: state.nextPieces.map(clonePiece),
        visibleNextCount: getVisibleNextCount(config.visibleNextCount, hasAugment),
        holdPieces: state.holdPieces.map(clonePiece), maxHoldSlots: state.maxHoldSlots,
        score: state.score, modeName: state.modeName,
        timeDisplay: getTimeDisplay(state.modeName, state.timeElapsed),
        rawTimeRecord: state.timeElapsed, isTimeAttack: config.isTimeAttack,
        fogStartRow: getFogStartRow(state.modeName, timeRemaining),
        currentDropSpeed: state.currentDropSpeed,
        gameOver: state.gameOver, activeAugments: [...state.activeAugments]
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
        tickFrame: (deltaMs, timestampMs) => advanceFrame(state, deltaMs, timestampMs, hasAugment, callbacks),
        tickSecond: () => advanceSecond(state, callbacks),
        selectAugment: augmentId => chooseAugment(state, augmentId, callbacks),
        addBonusScore: points => applyScoreDelta(state, points, callbacks),
        hasAugment,
        getMovementTiming: () => getMovementTimingFor(hasAugment),
        getSnapshot: timestampMs => buildSnapshot(state, hasAugment, timestampMs)
    };
}
