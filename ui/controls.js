const KEY_DISPLAY_NAMES = {
    ' ': 'SPACE',
    ArrowLeft: 'LEFT',
    ArrowRight: 'RIGHT',
    ArrowUp: 'UP',
    ArrowDown: 'DOWN'
};

const CONTROL_FIELDS = [
    { action: 'left', storageKey: 'keyLeft', fallback: 'ArrowLeft', btnId: 'btnKeyLeft', instId: 'instLeft' },
    { action: 'right', storageKey: 'keyRight', fallback: 'ArrowRight', btnId: 'btnKeyRight', instId: 'instRight' },
    { action: 'down', storageKey: 'keyDown', fallback: 'ArrowDown', btnId: 'btnKeyDown', instId: 'instDown' },
    { action: 'rotate', storageKey: 'keyRotate', fallback: 'r', btnId: 'btnKeyRotate', instId: 'instRotate' },
    { action: 'drop', storageKey: 'keyDrop', fallback: ' ', btnId: 'btnKeyDrop', instId: 'instDrop' }
];

function formatKeyName(key) {
    return KEY_DISPLAY_NAMES[key] || String(key).toUpperCase();
}

function loadKeysFromStorage() {
    const keys = {};
    CONTROL_FIELDS.forEach(({ action, storageKey, fallback }) => {
        keys[action] = localStorage.getItem(storageKey) || fallback;
    });
    return keys;
}

function storageKeyForAction(action) {
    const found = CONTROL_FIELDS.find((field) => field.action === action);
    return found ? found.storageKey : null;
}

function setElementText(id, text) {
    const el = document.getElementById(id);
    if (el) el.innerText = text;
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

function findMatchingAction(pressedLower, gameKeys) {
    const match = CONTROL_FIELDS.find(({ action }) => gameKeys[action].toLowerCase() === pressedLower);
    return match ? match.action : null;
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

function setListeningState(state, value) {
    state.listening = value;
    window.isListeningForKey = value;
}

function bindKeyButton(state, btnId, actionName) {
    const btn = document.getElementById(btnId);
    if (!btn) return;
    btn.addEventListener('click', () => {
        if (state.listening) return;
        state.opts.onButtonClick();
        setListeningState(state, true);
        styleKeyButton(btn, 'PRESS KEY...', 'var(--neon-red)', true);
        const capture = (event) => {
            event.preventDefault();
            const storageKey = storageKeyForAction(actionName);
            state.gameKeys[actionName] = event.key;
            if (storageKey) localStorage.setItem(storageKey, event.key);
            styleKeyButton(btn, formatKeyName(event.key), 'var(--neon-purple)', false);
            syncControlUI(state.gameKeys);
            document.removeEventListener('keydown', capture);
            setListeningState(state, false);
        };
        document.addEventListener('keydown', capture);
    });
}

function canCheckPause(state, event, active) {
    if (!active || state.opts.isGameOver() || state.listening) return false;
    return !isTypingTarget(event.target) && !event.repeat;
}

function handleKeydown(state, event) {
    const active = state.opts.isGameActive();
    if (active && Object.values(state.gameKeys).includes(event.key)) {
        event.preventDefault();
    }
    if (canCheckPause(state, event, active) && isPauseTrigger(event, state.gameKeys)) {
        event.preventDefault();
        state.opts.onPauseKey(event.key);
        return;
    }
    if (!active || state.opts.isGameOver() || state.opts.isPaused() || state.listening) return;
    const action = findMatchingAction(event.key.toLowerCase(), state.gameKeys);
    if (action) state.opts.onAction(action);
}

export function createControlsManager(options = {}) {
    const state = {
        opts: {
            onAction: options.onAction || (() => {}),
            onPauseKey: options.onPauseKey || (() => {}),
            onButtonClick: options.onButtonClick || (() => {}),
            isGameActive: options.isGameActive || (() => false),
            isGameOver: options.isGameOver || (() => false),
            isPaused: options.isPaused || (() => false)
        },
        gameKeys: loadKeysFromStorage(),
        listening: false
    };
    window.gameKeys = state.gameKeys;
    window.isListeningForKey = false;
    return {
        init: () => {
            syncControlUI(state.gameKeys);
            CONTROL_FIELDS.forEach(({ btnId, action }) => bindKeyButton(state, btnId, action));
            document.addEventListener('keydown', (event) => handleKeydown(state, event));
        },
        syncUI: () => syncControlUI(state.gameKeys),
        getKeys: () => ({ ...state.gameKeys }),
        isListening: () => state.listening
    };
}
