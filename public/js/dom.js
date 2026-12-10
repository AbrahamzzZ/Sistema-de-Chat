const byId = (id) => document.getElementById(id);

export const els = {
    // Login
    loginOverlay: byId('loginOverlay'),
    loginForm: byId('loginForm'),
    usernameInput: byId('usernameInput'),
    loginError: byId('loginError'),
    loginBtn: byId('loginBtn'),

    // Estructura y panel de usuarios
    chatContainer: byId('chatContainer'),
    usersList: byId('users-list'),
    usersCount: byId('usersCount'),
    currentUserAvatar: byId('currentUserAvatar'),
    currentUserName: byId('currentUserName'),
    logoutBtn: byId('logoutBtn'),
    usersToggle: byId('usersToggle'),
    panelBackdrop: byId('panelBackdrop'),

    // Cabecera
    headerSub: byId('headerSub'),
    soundToggle: byId('soundToggle'),
    themeToggle: byId('themeToggle'),
    connectionBanner: byId('connectionBanner'),

    // Mensajes
    messagesArea: document.querySelector('.messages-area'),
    messages: byId('messages'),
    emptyState: byId('emptyState'),
    newMessagesBtn: byId('newMessagesBtn'),
    newMessagesText: byId('newMessagesText'),

    // Barra de escritura
    form: byId('form'),
    input: byId('input'),
    sendBtn: byId('sendBtn'),
    charCounter: byId('charCounter'),
    typingIndicator: byId('typingIndicator'),
    emojiBtn: byId('emojiBtn'),
    emojiPicker: byId('emojiPicker'),
    mentionMenu: byId('mentionMenu')
};

const AVATAR_COLORS = ['#4f6bed', '#0ea5e9', '#14b8a6', '#22c55e', '#f59e0b', '#ef4444', '#ec4899', '#8b5cf6', '#6366f1', '#f97316'];

// Prevenir XSS: convertir texto en HTML seguro
export function escapeHtml(str) {
    const div = document.createElement('div');
    div.textContent = str;
    return div.innerHTML;
}

export function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function getAvatarColor(name) {
    let hash = 0;
    for (let i = 0; i < name.length; i++) {
        hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

export function getInitials(name) {
    const parts = name.trim().split(/\s+/);
    const initials = parts.length > 1 ? parts[0][0] + parts[1][0] : name.slice(0, 2);
    return initials.toUpperCase();
}

export function createAvatar(name, extraClass = '') {
    const avatar = document.createElement('span');
    avatar.className = `avatar ${extraClass}`.trim();
    avatar.style.background = getAvatarColor(name);
    avatar.textContent = getInitials(name);
    avatar.setAttribute('aria-hidden', 'true');
    return avatar;
}
