const VOLUME_DEFAULTS = {
    volStandby: 0.4,
    volGameplay: 0.5,
    volSFX: 1.0
};

function getEl(id) {
    return document.getElementById(id);
}

function readStoredVolume(key) {
    const raw = localStorage.getItem(key);
    const parsed = raw === null ? NaN : parseFloat(raw);
    if (Number.isNaN(parsed)) return VOLUME_DEFAULTS[key];
    return Math.min(1, Math.max(0, parsed));
}

function setVolume(el, value) {
    if (el) el.volume = value;
}

function setSliderValue(el, value) {
    if (el) el.value = String(value);
}

function playSafe(el, restart = false) {
    if (!el) return;
    if (restart) el.currentTime = 0;
    el.play().catch(() => {});
}

function pauseSafe(el, resetTime = false) {
    if (!el) return;
    el.pause();
    if (resetTime) el.currentTime = 0;
}

function applySfxVolume(tracks, vol) {
    setVolume(tracks.start, vol);
    setVolume(tracks.clear, vol);
    setVolume(tracks.gameOver, vol);
}

function applyAllVolumes(tracks, sliders) {
    const standbyVol = readStoredVolume('volStandby');
    const gameplayVol = readStoredVolume('volGameplay');
    const sfxVol = readStoredVolume('volSFX');
    setSliderValue(sliders.standby, standbyVol);
    setSliderValue(sliders.gameplay, gameplayVol);
    setSliderValue(sliders.sfx, sfxVol);
    setVolume(tracks.standby, standbyVol);
    setVolume(tracks.bgm, gameplayVol);
    applySfxVolume(tracks, sfxVol);
}

function bindSlider(slider, storageKey, onApply) {
    if (!slider) return;
    slider.addEventListener('input', (event) => {
        const vol = parseFloat(event.target.value);
        localStorage.setItem(storageKey, String(vol));
        onApply(vol);
    });
}

function bindAutoplayUnlock(standbyTrack, isGameHiddenFn) {
    const unlock = () => {
        const shouldPlay = standbyTrack && standbyTrack.paused && isGameHiddenFn();
        if (shouldPlay) {
            setVolume(standbyTrack, readStoredVolume('volStandby'));
            playSafe(standbyTrack);
        }
        document.removeEventListener('click', unlock);
        document.removeEventListener('keydown', unlock);
    };
    document.addEventListener('click', unlock);
    document.addEventListener('keydown', unlock);
}

function initAudioBindings(tracks, sliders, isGameHiddenFn) {
    applyAllVolumes(tracks, sliders);
    bindSlider(sliders.standby, 'volStandby', (v) => setVolume(tracks.standby, v));
    bindSlider(sliders.gameplay, 'volGameplay', (v) => setVolume(tracks.bgm, v));
    bindSlider(sliders.sfx, 'volSFX', (v) => applySfxVolume(tracks, v));
    if (typeof isGameHiddenFn === 'function') {
        bindAutoplayUnlock(tracks.standby, isGameHiddenFn);
    }
}

export function createAudioManager() {
    const tracks = {
        bgm: getEl('bgmMusic'),
        standby: getEl('standbySound'),
        start: getEl('startSound'),
        clear: getEl('clearSound'),
        gameOver: getEl('gameOverSound')
    };
    const sliders = {
        standby: getEl('volStandby'),
        gameplay: getEl('volGameplay'),
        sfx: getEl('volSFX')
    };
    return {
        init: (isGameHiddenFn) => initAudioBindings(tracks, sliders, isGameHiddenFn),
        applySavedSettings: () => applyAllVolumes(tracks, sliders),
        playClick: () => playSafe(tracks.start, true),
        playClear: () => playSafe(tracks.clear, true),
        playGameOver: () => playSafe(tracks.gameOver, true),
        pauseGameOver: () => pauseSafe(tracks.gameOver, true),
        stopGameOver: () => pauseSafe(tracks.gameOver, true),
        startGameplayMusic: () => playSafe(tracks.bgm, true),
        resumeGameplayMusic: () => playSafe(tracks.bgm, false),
        pauseGameplayMusic: () => pauseSafe(tracks.bgm),
        startStandbyMusic: (restart = false) => playSafe(tracks.standby, restart),
        pauseStandbyMusic: () => pauseSafe(tracks.standby),
        stopAllForQuit: () => {
            pauseSafe(tracks.bgm);
            setVolume(tracks.standby, readStoredVolume('volStandby'));
            playSafe(tracks.standby);
        }
    };
}
