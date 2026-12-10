import { EVENTS } from '/shared/events.js';
import { MESSAGE_MAX_LENGTH } from '/shared/limits.js';
import { validateMessage } from '/shared/validation.js';
import { els, escapeHtml, createAvatar } from './dom.js';
import { state } from './state.js';

const EMOJIS = [
    '😀', '😂', '🤣', '😊', '😍', '😘', '😎', '🤔',
    '😅', '😉', '🙃', '😴', '😢', '😭', '😡', '😱',
    '🥳', '🤩', '😬', '🙄', '🤗', '🤫', '😇', '🤯',
    '👍', '👎', '👏', '🙌', '🙏', '💪', '👋', '✌️',
    '❤️', '💔', '🔥', '✨', '🎉', '💯', '✅', '❌',
    '☕', '🍕', '🎂', '⚽', '🎮', '🎵', '📌', '🚀'
];
const PLACEHOLDER = 'Escribe tu mensaje... (@ para mencionar)';
const TYPING_IDLE_MS = 2500;
const TYPING_SAFETY_MS = 6000;

const { input, form, sendBtn, charCounter, emojiBtn, emojiPicker, mentionMenu } = els;

function updateComposerState() {
    const length = input.value.length;
    sendBtn.disabled = input.disabled || input.value.trim().length === 0;

    if (length >= MESSAGE_MAX_LENGTH - 100) {
        charCounter.textContent = `${length}/${MESSAGE_MAX_LENGTH}`;
        charCounter.classList.toggle('warn', length >= MESSAGE_MAX_LENGTH - 20);
    } else {
        charCounter.textContent = '';
        charCounter.classList.remove('warn');
    }
}

let isConnected = true;
let mutedUntil = 0;
let muteTimer = null;

function refreshInputState() {
    const remainingMs = mutedUntil - Date.now();
    const isMuted = remainingMs > 0;

    input.disabled = !isConnected || isMuted;
    form.classList.toggle('is-muted', isConnected && isMuted);

    if (!isConnected) input.placeholder = 'Sin conexión…';
    else if (isMuted) input.placeholder = `Escritura bloqueada por lenguaje ofensivo (${Math.ceil(remainingMs / 1000)} s)`;
    else input.placeholder = PLACEHOLDER;

    updateComposerState();
}

export function setComposerEnabled(enabled) {
    isConnected = enabled;
    refreshInputState();
}

export function isMuted() {
    return mutedUntil > Date.now();
}

/**
 * Desactiva la escritura durante `ms` con una cuenta atrás.
 * @param {number} ms
 * @param {() => void} [onEnd] se llama cuando termina el silencio
 */
export function setMuted(ms, onEnd) {
    clearInterval(muteTimer);
    mutedUntil = Date.now() + ms;
    stopTyping();
    refreshInputState();

    muteTimer = setInterval(() => {
        if (Date.now() < mutedUntil) {
            refreshInputState();
            return;
        }
        clearInterval(muteTimer);
        muteTimer = null;
        mutedUntil = 0;
        refreshInputState();
        if (isConnected) input.focus();
        onEnd?.();
    }, 1000);
}

function clearMute() {
    clearInterval(muteTimer);
    muteTimer = null;
    mutedUntil = 0;
    refreshInputState();
}

function insertAtCursor(text) {
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? input.value.length;
    const newValue = input.value.slice(0, start) + text + input.value.slice(end);
    if (newValue.length > MESSAGE_MAX_LENGTH) return;

    input.value = newValue;
    const caret = start + text.length;
    input.focus();
    input.setSelectionRange(caret, caret);
    input.dispatchEvent(new Event('input'));
}

let isTyping = false;
let typingStopTimer = null;

export function stopTyping() {
    clearTimeout(typingStopTimer);
    if (isTyping && state.socket?.connected) state.socket.emit(EVENTS.TYPING, false);
    isTyping = false;
}

function handleTypingInput() {
    if (!state.socket?.connected) return;

    if (!input.value.trim()) {
        stopTyping();
        return;
    }

    if (!isTyping) {
        isTyping = true;
        state.socket.emit(EVENTS.TYPING, true);
    }
    clearTimeout(typingStopTimer);
    typingStopTimer = setTimeout(stopTyping, TYPING_IDLE_MS);
}

const typingUsers = new Map();

function renderTypingIndicator() {
    const names = [...typingUsers.keys()];
    if (names.length === 0) {
        els.typingIndicator.innerHTML = '';
        return;
    }

    let text;
    if (names.length === 1) text = `${names[0]} está escribiendo`;
    else if (names.length === 2) text = `${names[0]} y ${names[1]} están escribiendo`;
    else text = 'Varias personas están escribiendo';

    els.typingIndicator.innerHTML =
        `<span class="typing-dots"><span></span><span></span><span></span></span>${escapeHtml(text)}`;
}

export function setUserTyping(user, typing) {
    clearTimeout(typingUsers.get(user));
    if (typing) {
        typingUsers.set(user, setTimeout(() => setUserTyping(user, false), TYPING_SAFETY_MS));
    } else {
        typingUsers.delete(user);
    }
    renderTypingIndicator();
}

export function pruneTypingUsers(onlineNames) {
    [...typingUsers.keys()].forEach((name) => {
        if (!onlineNames.includes(name)) setUserTyping(name, false);
    });
}

export function resetTyping() {
    clearTimeout(typingStopTimer);
    isTyping = false;
    typingUsers.forEach((timer) => clearTimeout(timer));
    typingUsers.clear();
    renderTypingIndicator();
}

function buildEmojiPicker() {
    EMOJIS.forEach((emoji) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = emoji;
        btn.setAttribute('aria-label', emoji);
        btn.addEventListener('click', () => insertAtCursor(emoji));
        emojiPicker.appendChild(btn);
    });
}

function closeEmojiPicker() {
    emojiPicker.hidden = true;
    emojiBtn.setAttribute('aria-expanded', 'false');
}

function toggleEmojiPicker() {
    const willOpen = emojiPicker.hidden;
    closeMentionMenu();
    emojiPicker.hidden = !willOpen;
    emojiBtn.setAttribute('aria-expanded', String(willOpen));
    if (!willOpen) input.focus();
}

let mentionMatches = [];
let mentionIndex = 0;
let mentionStart = -1;

function closeMentionMenu() {
    mentionMenu.hidden = true;
    mentionMatches = [];
    mentionStart = -1;
}

function renderMentionMenu() {
    mentionMenu.innerHTML = '';
    mentionMatches.forEach((name, i) => {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = `mention-option${i === mentionIndex ? ' selected' : ''}`;
        btn.append(createAvatar(name, 'small'), document.createTextNode(name));
        btn.addEventListener('mousedown', (e) => {
            e.preventDefault();
            selectMention(name);
        });
        mentionMenu.appendChild(btn);
    });
    mentionMenu.hidden = false;
}

function updateMentionMenu() {
    const caret = input.selectionStart ?? input.value.length;
    const match = input.value.slice(0, caret).match(/(^|\s)@([^@\n]{0,20})$/);

    if (!match) {
        closeMentionMenu();
        return;
    }

    const query = match[2].toLowerCase();
    mentionMatches = state.onlineNames
        .filter((name) => name !== state.currentUser && name.toLowerCase().startsWith(query))
        .slice(0, 8);

    if (mentionMatches.length === 0) {
        closeMentionMenu();
        return;
    }

    mentionStart = caret - match[2].length - 1; // posición de la @
    mentionIndex = Math.min(mentionIndex, mentionMatches.length - 1);
    closeEmojiPicker();
    renderMentionMenu();
}

function selectMention(name) {
    const caret = input.selectionStart ?? input.value.length;
    const before = input.value.slice(0, mentionStart);
    const after = input.value.slice(caret);
    const inserted = `@${name} `;

    input.value = (before + inserted + after).slice(0, MESSAGE_MAX_LENGTH);
    const newCaret = Math.min(before.length + inserted.length, input.value.length);
    input.focus();
    input.setSelectionRange(newCaret, newCaret);

    closeMentionMenu();
    updateComposerState();
    handleTypingInput();
}

export function resetComposer() {
    closeEmojiPicker();
    closeMentionMenu();
    resetTyping();
    clearMute();
    input.value = '';
    updateComposerState();
}

export function focusComposer() {
    input.focus();
}

export function initComposer() {
    buildEmojiPicker();
    emojiBtn.addEventListener('click', toggleEmojiPicker);

    input.addEventListener('input', () => {
        updateComposerState();
        handleTypingInput();
        mentionIndex = 0;
        updateMentionMenu();
    });

    input.addEventListener('click', updateMentionMenu);

    input.addEventListener('keydown', (e) => {
        if (mentionMenu.hidden || mentionMatches.length === 0) return;

        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            const step = e.key === 'ArrowDown' ? 1 : -1;
            mentionIndex = (mentionIndex + step + mentionMatches.length) % mentionMatches.length;
            renderMentionMenu();
        } else if (e.key === 'Enter' || e.key === 'Tab') {
            e.preventDefault();
            selectMention(mentionMatches[mentionIndex]);
        }
    });

    document.addEventListener('click', (e) => {
        if (!emojiPicker.hidden && !emojiPicker.contains(e.target) && !emojiBtn.contains(e.target)) {
            closeEmojiPicker();
        }
        if (!mentionMenu.hidden && e.target !== input && !mentionMenu.contains(e.target)) {
            closeMentionMenu();
        }
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
            closeEmojiPicker();
            closeMentionMenu();
        }
    });

    form.addEventListener('submit', (e) => {
        e.preventDefault();
        const result = validateMessage(input.value);
        if (!result.ok || !state.socket?.connected) return;

        state.socket.emit(EVENTS.CHAT_MESSAGE, result.value);
        clearTimeout(typingStopTimer);
        isTyping = false;

        input.value = '';
        closeEmojiPicker();
        closeMentionMenu();
        updateComposerState();
        input.focus();
    });

    input.maxLength = MESSAGE_MAX_LENGTH;
    input.placeholder = PLACEHOLDER;
    updateComposerState();
}
