export const TIME_ATTACK_DURATION_SEC = 300;
export const TIME_ATTACK_FOG_THRESHOLD_SEC = 120;
export const TIME_ATTACK_FOG_START_ROW = 10;
export const TIME_ATTACK_STEP_SEC = 45;
export const TIME_ATTACK_STEP_DROP_MS = 55;
export const TIME_ATTACK_MIN_SPEED_MS = 160;
export const EXTREME_BLINK_CYCLE_MS = 900;
export const EXTREME_BLINK_VISIBLE_MS = 550;

export const MODE_CONFIGS = {
    EASY: { baseDropSpeed: 700, visibleNextCount: 1, isTimeAttack: false },
    NORMAL: { baseDropSpeed: 500, visibleNextCount: 1, isTimeAttack: false },
    HARD: { baseDropSpeed: 350, visibleNextCount: 0, isTimeAttack: false },
    EXTREME: { baseDropSpeed: 225, visibleNextCount: 0, isTimeAttack: false },
    TIME_ATTACK: { baseDropSpeed: 500, visibleNextCount: 1, isTimeAttack: true }
};

export function normalizeModeName(modeName) {
    return MODE_CONFIGS[modeName] ? modeName : 'NORMAL';
}

export function getModeConfig(modeName) {
    return MODE_CONFIGS[modeName] || MODE_CONFIGS.NORMAL;
}

export function formatTime(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = String(Math.floor(safe / 60)).padStart(2, '0');
    const seconds = String(safe % 60).padStart(2, '0');
    return `${minutes}:${seconds}`;
}

export function getTimeAttackSpeed(elapsedSec, baseSpeed = 500) {
    const safeElapsed = Math.max(0, Math.floor(elapsedSec));
    const steps = Math.floor(safeElapsed / TIME_ATTACK_STEP_SEC);
    return Math.max(TIME_ATTACK_MIN_SPEED_MS, baseSpeed - steps * TIME_ATTACK_STEP_DROP_MS);
}

export function getFogStartRow(modeName, timeRemainingSec) {
    if (modeName !== 'TIME_ATTACK') {
        return null;
    }
    return timeRemainingSec <= TIME_ATTACK_FOG_THRESHOLD_SEC ? TIME_ATTACK_FOG_START_ROW : null;
}

export function isExtremePieceVisible(modeName, timestampMs = 0) {
    if (modeName !== 'EXTREME') {
        return true;
    }
    const safeTs = Number.isFinite(timestampMs) ? Math.max(0, timestampMs) : 0;
    return (safeTs % EXTREME_BLINK_CYCLE_MS) < EXTREME_BLINK_VISIBLE_MS;
}

export function getTimeDisplay(modeName, timeElapsed) {
    if (modeName === 'TIME_ATTACK') {
        return formatTime(Math.max(0, TIME_ATTACK_DURATION_SEC - timeElapsed));
    }
    return formatTime(timeElapsed);
}
