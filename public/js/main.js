import { USERNAME_MAX_LENGTH } from '/shared/limits.js';
import { validateUsername } from '/shared/validation.js';
import { els } from './dom.js';
import { initTheme } from './theme.js';
import { initNotifications } from './notifications.js';
import { initMessages } from './messages.js';
import { initUsersPanel } from './users.js';
import { initComposer } from './composer.js';
import { showLoginError, clearLoginError } from './screens.js';
import { connectToChat, logout } from './connection.js';

initTheme();
initNotifications();
initMessages();
initUsersPanel();
initComposer();

els.usernameInput.maxLength = USERNAME_MAX_LENGTH;
els.usernameInput.addEventListener('input', clearLoginError);

els.loginForm.addEventListener('submit', (e) => {
    e.preventDefault();
    clearLoginError();

    const result = validateUsername(els.usernameInput.value);
    if (!result.ok) {
        showLoginError(result.error);
        return;
    }
    connectToChat(result.value);
});

els.logoutBtn.addEventListener('click', logout);
