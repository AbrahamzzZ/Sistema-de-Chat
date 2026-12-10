import { els, escapeHtml, escapeRegExp, getAvatarColor, createAvatar } from './dom.js';
import { state } from './state.js';
import { notifyNewMessage } from './notifications.js';

let lastMessageSender = null;
let lastDateKey = null;
let lastMessageTimestamp = 0;
let pendingNewMessages = 0;

function isNearBottom() {
    const area = els.messagesArea;
    return area.scrollHeight - area.scrollTop - area.clientHeight < 80;
}

function updateNewMessagesButton() {
    if (!els.newMessagesBtn) return;
    els.newMessagesBtn.hidden = pendingNewMessages === 0;
    els.newMessagesText.textContent = pendingNewMessages === 1
        ? '1 mensaje nuevo'
        : `${pendingNewMessages} mensajes nuevos`;
}

export function scrollToBottom(smooth = false) {
    const area = els.messagesArea;
    area.scrollTo({ top: area.scrollHeight, behavior: smooth ? 'smooth' : 'auto' });
    pendingNewMessages = 0;
    updateNewMessagesButton();
}

function updateEmptyState() {
    els.emptyState.hidden = els.messages.children.length > 0;
}

function getDateKey(date) {
    return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function getDateLabel(date) {
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (getDateKey(date) === getDateKey(today)) return 'Hoy';
    if (getDateKey(date) === getDateKey(yesterday)) return 'Ayer';

    const options = { weekday: 'long', day: 'numeric', month: 'long' };
    if (date.getFullYear() !== today.getFullYear()) options.year = 'numeric';
    const label = date.toLocaleDateString('es', options);
    return label.charAt(0).toUpperCase() + label.slice(1);
}

function formatTime(timestamp) {
    return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function addDateSeparatorIfNeeded(timestamp) {
    const date = new Date(timestamp);
    const key = getDateKey(date);
    if (key === lastDateKey) return;

    lastDateKey = key;
    const li = document.createElement('li');
    li.className = 'date-separator';
    li.textContent = getDateLabel(date);
    els.messages.appendChild(li);
    lastMessageSender = null;
}

function mentionsUser(text, name) {
    if (!name) return false;
    return new RegExp(`@${escapeRegExp(name)}(?![\\p{L}\\p{N}])`, 'iu').test(text);
}

function renderMessageText(text) {
    const html = escapeHtml(text);
    if (state.knownNames.size === 0) return html;

    // Nombres largos primero para que "@Ana María" gane a "@Ana"
    const names = [...state.knownNames]
        .sort((a, b) => b.length - a.length)
        .map((name) => escapeRegExp(escapeHtml(name)));
    const regex = new RegExp(`@(${names.join('|')})(?![\\p{L}\\p{N}])`, 'giu');
    const me = escapeHtml(state.currentUser).toLowerCase();

    return html.replace(regex, (match, name) => {
        const isMe = name.toLowerCase() === me;
        return `<span class="mention${isMe ? ' mention-me' : ''}">${match}</span>`;
    });
}

export function clearMessages() {
    els.messages.innerHTML = '';
    lastMessageSender = null;
    lastDateKey = null;
    lastMessageTimestamp = 0;
    pendingNewMessages = 0;
    updateNewMessagesButton();
    updateEmptyState();
}

/**
 * @param {{ user: string, text: string, timestamp: number }} message
 * @param {{ silent?: boolean }} options  silent: sin notificación (historial)
 */
export function addMessage({ user, text, timestamp }, { silent = false } = {}) {
    const isMine = user === state.currentUser;
    const wasNearBottom = isNearBottom();

    state.knownNames.add(user);
    lastMessageTimestamp = Math.max(lastMessageTimestamp, timestamp);
    addDateSeparatorIfNeeded(timestamp);

    const isGroupStart = lastMessageSender !== user;
    const mentionsMe = !isMine && mentionsUser(text, state.currentUser);

    const li = document.createElement('li');
    li.className = isMine ? 'my-message' : 'other-message';
    if (isGroupStart) li.classList.add('group-start');
    if (mentionsMe) li.classList.add('mentions-me');

    if (!isMine) {
        const avatarSlot = document.createElement('span');
        avatarSlot.className = 'avatar-slot';
        if (isGroupStart) avatarSlot.appendChild(createAvatar(user, 'small'));
        li.appendChild(avatarSlot);
    }

    const bubble = document.createElement('div');
    bubble.className = 'bubble';
    const showName = !isMine && isGroupStart;
    bubble.innerHTML =
        (showName ? `<span class="message-user" style="color:${getAvatarColor(user)}">${escapeHtml(user)}</span>` : '') +
        `<div class="message-text">${renderMessageText(text)}</div>` +
        `<span class="message-time">${escapeHtml(formatTime(timestamp))}</span>`;

    li.appendChild(bubble);
    els.messages.appendChild(li);

    lastMessageSender = user;
    updateEmptyState();

    if (isMine || silent || wasNearBottom) {
        scrollToBottom();
    } else {
        pendingNewMessages++;
        updateNewMessagesButton();
    }

    if (!silent && !isMine) notifyNewMessage(mentionsMe);
}

export function addSystemMessage(text) {
    const wasNearBottom = isNearBottom();
    const li = document.createElement('li');
    li.className = 'system';
    li.textContent = text;
    els.messages.appendChild(li);

    lastMessageSender = null;
    updateEmptyState();
    if (wasNearBottom) scrollToBottom();
}

/**
 * Al entrar se muestra el historial completo; al reconectar solo se añaden
 * los mensajes perdidos (si el servidor se reinició, el historial llega vacío
 * y no debe borrar lo que ya está en pantalla).
 */
export function renderHistory(history, { isRejoin }) {
    if (!isRejoin) clearMessages();

    const toShow = isRejoin
        ? history.filter((message) => message.timestamp > lastMessageTimestamp)
        : history;

    toShow.forEach((message) => addMessage(message, { silent: true }));
    if (isRejoin) addSystemMessage('Conexión restablecida');
    scrollToBottom();
}

export function initMessages() {
    els.newMessagesBtn?.addEventListener('click', () => scrollToBottom(true));

    els.messagesArea.addEventListener('scroll', () => {
        if (pendingNewMessages > 0 && isNearBottom()) {
            pendingNewMessages = 0;
            updateNewMessagesButton();
        }
    }, { passive: true });

    updateEmptyState();
}
