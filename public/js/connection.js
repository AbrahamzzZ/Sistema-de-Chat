import { EVENTS } from '/shared/events.js';
import { els } from './dom.js';
import { state } from './state.js';
import { addMessage, addSystemMessage, clearMessages, renderHistory } from './messages.js';
import { updateUsersList } from './users.js';
import { setComposerEnabled, setUserTyping, pruneTypingUsers, resetTyping, stopTyping, setMuted, isMuted } from './composer.js';
import { unlockAudio } from './notifications.js';
import { showChatScreen, showLoginError, showLoginWithError, setLoginLoading, resetChatState } from './screens.js';

const ACTIVITY_THROTTLE_MS = 30 * 1000;
const MAX_REJOIN_ATTEMPTS = 10;
const REJOIN_DELAY_MS = 3000;

let lastActivitySent = 0;
let activityListenersAttached = false;

function emitUserActivity(force = false) {
    if (!state.socket?.connected) return;
    const now = Date.now();
    if (!force && now - lastActivitySent < ACTIVITY_THROTTLE_MS) return;
    lastActivitySent = now;
    state.socket.emit(EVENTS.USER_ACTIVITY);
}

function attachActivityListeners() {
    if (activityListenersAttached) return;
    ['mousemove', 'keydown', 'scroll', 'click', 'touchstart'].forEach((eventName) => {
        document.addEventListener(eventName, () => emitUserActivity(), { passive: true });
    });
    activityListenersAttached = true;
}

function setConnectionState(isConnected) {
    els.connectionBanner.hidden = isConnected;
    setComposerEnabled(isConnected);
}

export function connectToChat(username) {
    state.currentUser = username;
    clearMessages();
    attachActivityListeners();
    setLoginLoading(true);
    unlockAudio();

    state.socket?.disconnect();

    const socket = window.io();
    state.socket = socket;

    let hasJoined = false; 
    let isRejoin = false;  
    let rejoinAttempts = 0;
    let rejoinTimer = null;

    const sendJoin = () => socket.emit(EVENTS.JOIN, state.currentUser);

    socket.on('connect', sendJoin);

    socket.on('disconnect', (reason) => {
        clearTimeout(rejoinTimer);
        resetTyping();
        if (hasJoined && reason !== 'io client disconnect') {
            setConnectionState(false);
        }
    });

    socket.on('connect_error', () => {
        if (hasJoined) return;
        showLoginError('No se pudo conectar con el servidor. Intenta de nuevo.');
        setLoginLoading(false);
        socket.disconnect();
    });

    socket.on(EVENTS.AUTH_ERROR, (errorMessage) => {
        if (hasJoined && rejoinAttempts < MAX_REJOIN_ATTEMPTS) {
            rejoinAttempts++;
            rejoinTimer = setTimeout(sendJoin, REJOIN_DELAY_MS);
            return;
        }
        socket.disconnect();
        hasJoined = false;
        showLoginWithError(String(errorMessage));
    });

    socket.on(EVENTS.AUTH_SUCCESS, (username) => {
        state.currentUser = username;
        state.knownNames.add(username);
        rejoinAttempts = 0;
        setConnectionState(true);

        isRejoin = hasJoined;
        if (!hasJoined) {
            hasJoined = true;
            showChatScreen();
        }
        emitUserActivity(true);
    });

    socket.on(EVENTS.CHAT_HISTORY, (history) => {
        renderHistory(Array.isArray(history) ? history : [], { isRejoin });
    });

    socket.on(EVENTS.CHAT_MESSAGE, (message) => {
        setUserTyping(message.user, false);
        addMessage(message);
    });

    socket.on(EVENTS.SYSTEM_MESSAGE, (text) => addSystemMessage(String(text)));

    socket.on(EVENTS.TYPING, ({ user, isTyping }) => {
        if (user && user !== state.currentUser) setUserTyping(user, isTyping);
    });

    socket.on(EVENTS.MODERATION, (data) => {
        if (data?.status === 'warning') {
            addSystemMessage(
                `Aviso ${data.strikes} de ${data.maxStrikes}: evita el lenguaje ofensivo. ` +
                `Al llegar a ${data.maxStrikes} no podrás escribir durante un tiempo.`
            );
        } else if (data?.status === 'muted' && data.mutedForMs > 0) {
            // El servidor lo repite si intenta escribir estando silenciado: avisar una sola vez
            if (!isMuted()) {
                const seconds = Math.ceil(data.mutedForMs / 1000);
                addSystemMessage(`No puedes escribir durante ${seconds} s por lenguaje ofensivo.`);
            }
            setMuted(data.mutedForMs, () => addSystemMessage('Ya puedes volver a escribir.'));
        }
    });

    socket.on(EVENTS.USERS_LIST, (users) => {
        updateUsersList(Array.isArray(users) ? users : []);
        pruneTypingUsers(state.onlineNames);
    });
}

export function logout() {
    stopTyping();
    state.socket?.disconnect();
    state.socket = null;
    resetChatState();
}
