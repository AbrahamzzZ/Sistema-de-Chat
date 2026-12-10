import { els } from './dom.js';

const BASE_TITLE = document.title;
const STORAGE_KEY = 'chatSound';

let unreadCount = 0;
let soundEnabled = localStorage.getItem(STORAGE_KEY) !== 'off';
let audioContext = null;

export function unlockAudio() {
    if (!audioContext) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) audioContext = new AudioCtx();
    }
    if (audioContext?.state === 'suspended') audioContext.resume();
}

function playSound(isMention) {
    if (!soundEnabled || !audioContext) return;

    const now = audioContext.currentTime;
    const notes = isMention ? [880, 1175] : [660];

    notes.forEach((frequency, i) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        const start = now + i * 0.12;

        osc.type = 'sine';
        osc.frequency.value = frequency;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.15, start + 0.01);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.25);

        osc.connect(gain).connect(audioContext.destination);
        osc.start(start);
        osc.stop(start + 0.3);
    });
}

function updateTitle() {
    document.title = unreadCount > 0 ? `(${unreadCount}) ${BASE_TITLE}` : BASE_TITLE;
}

export function resetUnread() {
    unreadCount = 0;
    updateTitle();
}

export function notifyNewMessage(isMention) {
    if (document.hidden) {
        unreadCount++;
        updateTitle();
    }

    if (document.hidden || isMention) {
        playSound(isMention);
    }
}

function setSoundEnabled(enabled) {
    soundEnabled = enabled;
    localStorage.setItem(STORAGE_KEY, enabled ? 'on' : 'off');
    if (els.soundToggle) {
        els.soundToggle.setAttribute('aria-pressed', String(enabled));
        els.soundToggle.title = enabled ? 'Silenciar sonido' : 'Activar sonido';
    }
}

export function initNotifications() {
    setSoundEnabled(soundEnabled);

    els.soundToggle?.addEventListener('click', () => {
        unlockAudio();
        setSoundEnabled(!soundEnabled);
    });

    document.addEventListener('visibilitychange', () => {
        if (!document.hidden) resetUnread();
    });
}
