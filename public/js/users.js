import { els, createAvatar } from './dom.js';
import { state } from './state.js';

/** @param {Array<{ username: string, status: 'active' | 'inactive' }>} users */
export function updateUsersList(users) {
    const sorted = [...users].sort((a, b) => {
        if (a.username === state.currentUser) return -1;
        if (b.username === state.currentUser) return 1;
        if (a.status !== b.status) return a.status === 'inactive' ? 1 : -1;
        return a.username.localeCompare(b.username);
    });

    state.onlineNames = sorted.map((user) => user.username);
    state.onlineNames.forEach((name) => state.knownNames.add(name));

    els.usersList.innerHTML = '';
    sorted.forEach(({ username, status }) => {
        const isInactive = status === 'inactive';

        const li = document.createElement('li');
        li.className = 'user-item';
        if (username === state.currentUser) li.classList.add('is-me');

        const avatar = createAvatar(username);
        const statusDot = document.createElement('span');
        statusDot.className = `user-status-dot ${isInactive ? 'inactive' : 'active'}`;
        avatar.appendChild(statusDot);

        const info = document.createElement('div');
        info.className = 'user-info';

        const name = document.createElement('span');
        name.className = 'user-name';
        name.textContent = username;

        const statusLabel = document.createElement('span');
        statusLabel.className = 'user-status-label';
        statusLabel.textContent = isInactive ? 'Inactivo' : 'Activo';

        info.append(name, statusLabel);
        li.append(avatar, info);
        els.usersList.appendChild(li);
    });

    const total = sorted.length;
    els.usersCount.textContent = total;
    els.headerSub.textContent = total === 1 ? '1 persona conectada' : `${total} personas conectadas`;
}

export function toggleUsersPanel(forceOpen) {
    const container = els.chatContainer;
    const shouldOpen = typeof forceOpen === 'boolean' ? forceOpen : !container.classList.contains('panel-open');
    container.classList.toggle('panel-open', shouldOpen);
}

export function initUsersPanel() {
    els.usersToggle?.addEventListener('click', () => toggleUsersPanel());
    els.panelBackdrop?.addEventListener('click', () => toggleUsersPanel(false));
    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') toggleUsersPanel(false);
    });
}
