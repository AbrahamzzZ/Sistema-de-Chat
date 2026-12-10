import { els, getAvatarColor, getInitials } from './dom.js';
import { state } from './state.js';
import { clearMessages } from './messages.js';
import { updateUsersList, toggleUsersPanel } from './users.js';
import { resetComposer, setComposerEnabled, focusComposer } from './composer.js';
import { resetUnread } from './notifications.js';

export function showLoginError(message) {
    els.loginError.textContent = message;
    els.loginError.hidden = false;
    els.usernameInput.classList.add('invalid');
    els.usernameInput.focus();
}

export function clearLoginError() {
    els.loginError.hidden = true;
    els.usernameInput.classList.remove('invalid');
}

export function setLoginLoading(isLoading) {
    els.loginBtn.disabled = isLoading;
    els.loginBtn.textContent = isLoading ? 'Conectando…' : 'Entrar al chat';
}

export function showChatScreen() {
    els.loginOverlay.style.display = 'none';
    els.chatContainer.style.display = 'flex';

    els.currentUserAvatar.style.background = getAvatarColor(state.currentUser);
    els.currentUserAvatar.textContent = getInitials(state.currentUser);
    els.currentUserName.textContent = state.currentUser;

    setLoginLoading(false);
    focusComposer();
}

/** Vuelve al login mostrando un error (el nombre ya escrito se conserva). */
export function showLoginWithError(message) {
    clearMessages();
    updateUsersList([]);
    els.loginOverlay.style.display = 'flex';
    els.chatContainer.style.display = 'none';
    setLoginLoading(false);
    showLoginError(message);
}

/** Cierre de sesión: limpia todo y vuelve al login vacío. */
export function resetChatState() {
    state.currentUser = '';
    state.knownNames.clear();
    clearMessages();
    resetComposer();
    setComposerEnabled(true);
    updateUsersList([]);
    toggleUsersPanel(false);
    resetUnread();
    els.connectionBanner.hidden = true;

    els.loginOverlay.style.display = 'flex';
    els.chatContainer.style.display = 'none';
    setLoginLoading(false);
    els.usernameInput.value = '';
    els.usernameInput.focus();
}
