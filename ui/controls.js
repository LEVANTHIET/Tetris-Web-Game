const KEY_DISPLAY_NAMES = { ' ': 'SPACE', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT', ArrowUp: 'UP', ArrowDown: 'DOWN' };
const NON_REPEAT_ACTIONS = new Set(['rotate', 'drop', 'hold']);
const HORIZONTAL_DIRS = { left: -1, right: 1 };
const CONTROL_FIELDS = [
    { action: 'left', storageKey: 'keyLeft', fallback: 'ArrowLeft', btnId: 'btnKeyLeft', instId: 'instLeft' },
    { action: 'right', storageKey: 'keyRight', fallback: 'ArrowRight', btnId: 'btnKeyRight', instId: 'instRight' },
    { action: 'down', storageKey: 'keyDown', fallback: 'ArrowDown', btnId: 'btnKeyDown', instId: 'instDown' },
    { action: 'rotate', storageKey: 'keyRotate', fallback: 'r', btnId: 'btnKeyRotate', instId: 'instRotate' },
    { action: 'drop', storageKey: 'keyDrop', fallback: ' ', btnId: 'btnKeyDrop', instId: 'instDrop' },
    { action: 'hold', storageKey: 'keyHold', fallback: 'c', btnId: 'btnKeyHold', instId: 'instHold' }
];

export function getDefaultKeys() {
    const defaults = {};
    CONTROL_FIELDS.forEach(({ action, fallback }) => { defaults[action] = fallback; });
    return defaults;
}

export function validateKeybindUpdate(currentKeys, actionName, newKey) {
    if (newKey === 'Escape') return { status: 'cancel', conflictAction: null };
    const target = String(newKey).toLowerCase();
    const conflictAction = Object.keys(currentKeys).find(
        (action) => action !== actionName && String(currentKeys[action]).toLowerCase() === target
    );
    return conflictAction ? { status: 'duplicate', conflictAction } : { status: 'ok', conflictAction: null };
}

export const isDuplicateKey = (keys, action, key) => validateKeybindUpdate(keys, action, key).status === 'duplicate';
export const isCancelBindKey = (key) => key === 'Escape';

const formatKeyName = (key) => KEY_DISPLAY_NAMES[key] || String(key).toUpperCase();
const setElementText = (id, text) => { const el = document.getElementById(id); if (el) el.innerText = text; };
const storageKeyForAction = (action) => (CONTROL_FIELDS.find((f) => f.action === action) || {}).storageKey || null;
const findMatchingAction = (lower, keys) => (CONTROL_FIELDS.find(({ action }) => keys[action].toLowerCase() === lower) || {}).action || null;

function loadKeysFromStorage() {
    const keys = {};
    CONTROL_FIELDS.forEach(({ action, storageKey, fallback }) => { keys[action] = localStorage.getItem(storageKey) || fallback; });
    return keys;
}

function syncControlUI(gameKeys) {
    CONTROL_FIELDS.forEach(({ action, btnId, instId }) => {
        const label = formatKeyName(gameKeys[action]);
        setElementText(btnId, label);
        setElementText(instId, label);
    });
}

function isTypingTarget(target) {
    if (!target || !target.tagName) return false;
    const tag = target.tagName.toUpperCase();
    return tag === 'INPUT' || tag === 'TEXTAREA';
}

function isPauseTrigger(event, gameKeys) {
    if (event.key === 'Escape') return true;
    const isPBound = Object.values(gameKeys).some((k) => k.toLowerCase() === 'p');
    return event.key.toLowerCase() === 'p' && !isPBound;
}

function styleKeyButton(btn, text, color, isListening) {
    btn.innerText = text;
    btn.classList.toggle('flashing', isListening);
    btn.style.color = color;
    btn.style.borderColor = color;
}

function clearRepeatState(repeat) {
    repeat.heldDirs = [];
    repeat.activeDir = 0;
    repeat.dasElapsed = 0;
    repeat.arrElapsed = 0;
    repeat.dasSatisfied = false;
}

function pressHorizontalDir(repeat, dir) {
    if (!repeat.heldDirs.includes(dir)) repeat.heldDirs.push(dir);
    repeat.activeDir = dir;
    repeat.dasElapsed = 0;
    repeat.arrElapsed = 0;
    repeat.dasSatisfied = false;
}

function releaseHorizontalDir(repeat, dir) {
    repeat.heldDirs = repeat.heldDirs.filter((item) => item !== dir);
    repeat.activeDir = repeat.heldDirs.length > 0 ? repeat.heldDirs[repeat.heldDirs.length - 1] : 0;
    repeat.dasElapsed = 0;
    repeat.arrElapsed = 0;
    repeat.dasSatisfied = false;
}

function stepHorizontalRepeat(repeat, deltaMs, timing, onStep) {
    if (repeat.activeDir === 0 || deltaMs <= 0) return;
    const das = Math.max(0, timing.das || 160);
    const arr = Math.max(1, timing.arr || 45);
    const action = repeat.activeDir < 0 ? 'left' : 'right';
    if (!repeat.dasSatisfied) {
        repeat.dasElapsed += deltaMs;
        if (repeat.dasElapsed < das) return;
        repeat.dasSatisfied = true;
        repeat.arrElapsed = repeat.dasElapsed - das;
        onStep(action);
    } else {
        repeat.arrElapsed += deltaMs;
    }
    let steps = 0;
    while (repeat.arrElapsed >= arr && steps < 10) {
        repeat.arrElapsed -= arr;
        onStep(action);
        steps += 1;
    }
}

function finishKeyCapture(state, btn, captureFn, keyToShow) {
    styleKeyButton(btn, formatKeyName(keyToShow), 'var(--neon-purple)', false);
    syncControlUI(state.gameKeys);
    document.removeEventListener('keydown', captureFn);
    state.listening = false;
    window.isListeningForKey = false;
}

function applyCapturedKey(state, btn, actionName, event, captureFn) {
    event.preventDefault();
    const prevKey = state.gameKeys[actionName];
    const check = validateKeybindUpdate(state.gameKeys, actionName, event.key);
    if (check.status === 'cancel') return finishKeyCapture(state, btn, captureFn, prevKey);
    if (check.status === 'duplicate') {
        state.opts.onError(`Key "${formatKeyName(event.key)}" is already assigned to "${check.conflictAction.toUpperCase()}"!`);
        return finishKeyCapture(state, btn, captureFn, prevKey);
    }
    const storageKey = storageKeyForAction(actionName);
    state.gameKeys[actionName] = event.key;
    if (storageKey) localStorage.setItem(storageKey, event.key);
    finishKeyCapture(state, btn, captureFn, event.key);
}

function bindKeyButton(state, btnId, actionName) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (state.listening) return;
        state.opts.onButtonClick();
        state.listening = true;
        window.isListeningForKey = true;
        styleKeyButton(btn, 'PRESS KEY...', 'var(--neon-red)', true);
        const capture = (event) => applyCapturedKey(state, btn, actionName, event, capture);
        document.addEventListener('keydown', capture);
    });
}

function bindResetKeysButton(state) {
    const resetBtn = document.getElementById('btnResetKeys');
    if (!resetBtn) return;
    resetBtn.addEventListener('click', () => {
        if (state.listening) return;
        state.opts.onButtonClick();
        const defaults = getDefaultKeys();
        CONTROL_FIELDS.forEach(({ action, storageKey }) => {
            state.gameKeys[action] = defaults[action];
            localStorage.setItem(storageKey, defaults[action]);
        });
        syncControlUI(state.gameKeys);
    });
}

function canAcceptGameInput(state) {
    return state.opts.isGameActive() && !state.opts.isGameOver() && !state.opts.isPaused() && !state.listening;
}

function handleKeydown(state, event) {
    const active = state.opts.isGameActive();
    if (active && Object.values(state.gameKeys).includes(event.key)) event.preventDefault();
    const canPause = active && !state.opts.isGameOver() && !state.listening && !isTypingTarget(event.target) && !event.repeat;
    if (canPause && isPauseTrigger(event, state.gameKeys)) {
        event.preventDefault();
        clearRepeatState(state.repeat);
        state.opts.onPauseKey(event.key);
        return;
    }
    if (!canAcceptGameInput(state)) return;
    const action = findMatchingAction(event.key.toLowerCase(), state.gameKeys);
    if (!action) return;
    if (HORIZONTAL_DIRS[action]) {
        if (event.repeat) return;
        pressHorizontalDir(state.repeat, HORIZONTAL_DIRS[action]);
        state.opts.onAction(action);
        return;
    }
    if (NON_REPEAT_ACTIONS.has(action) && event.repeat) return;
    state.opts.onAction(action);
}

function handleKeyup(state, event) {
    const action = findMatchingAction(event.key.toLowerCase(), state.gameKeys);
    if (action && HORIZONTAL_DIRS[action]) releaseHorizontalDir(state.repeat, HORIZONTAL_DIRS[action]);
}

function normalizeOptions(options) {
    const defaults = {
        onAction: () => {},
        onPauseKey: () => {},
        onButtonClick: () => {},
        onError: () => {},
        getMovementTiming: () => ({ das: 160, arr: 45 }),
        isGameActive: () => false,
        isGameOver: () => false,
        isPaused: () => false
    };
    return { ...defaults, ...options };
}

export function createControlsManager(options = {}) {
    const state = {
        opts: normalizeOptions(options),
        gameKeys: loadKeysFromStorage(),
        repeat: { heldDirs: [], activeDir: 0, dasElapsed: 0, arrElapsed: 0, dasSatisfied: false },
        listening: false
    };
    window.gameKeys = state.gameKeys;
    window.isListeningForKey = false;
    return {
        init: () => {
            syncControlUI(state.gameKeys);
            CONTROL_FIELDS.forEach(({ btnId, action }) => bindKeyButton(state, btnId, action));
            bindResetKeysButton(state);
            document.addEventListener('keydown', (event) => handleKeydown(state, event));
            document.addEventListener('keyup', (event) => handleKeyup(state, event));
            window.addEventListener('blur', () => clearRepeatState(state.repeat));
            document.addEventListener('visibilitychange', () => { if (document.hidden) clearRepeatState(state.repeat); });
        },
        update: (deltaMs) => {
            if (!canAcceptGameInput(state)) return clearRepeatState(state.repeat);
            stepHorizontalRepeat(state.repeat, deltaMs, state.opts.getMovementTiming(), state.opts.onAction);
        },
        clearHeldKeys: () => clearRepeatState(state.repeat),
        syncUI: () => syncControlUI(state.gameKeys),
        getKeys: () => ({ ...state.gameKeys }),
        isListening: () => state.listening
    };
}
