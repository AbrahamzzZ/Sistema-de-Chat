import { EVENTS } from '../../shared/events.js';
import { validateUsername, validateMessage } from '../../shared/validation.js';
import { config } from '../config.js';
import { logger } from '../utils/logger.js';
import { moderateText } from '../utils/profanityFilter.js';
import { createUserStore } from '../services/userStore.js';
import { createMessageHistory } from '../services/messageHistory.js';
import { createRateLimiter } from '../services/rateLimiter.js';
import { createModeration } from '../services/moderation.js';

function formatDuration(ms) {
    const seconds = Math.ceil(ms / 1000);
    if (seconds < 60) return `${seconds} segundos`;
    const minutes = Math.ceil(seconds / 60);
    return minutes === 1 ? '1 minuto' : `${minutes} minutos`;
}

export function registerChatHandlers(io) {
    const userStore = createUserStore({ inactiveTimeoutMs: config.inactiveTimeoutMs });
    const history = createMessageHistory(config.historyLimit);
    const messageLimiter = createRateLimiter(config.messageRateLimit);
    const signalLimiter = createRateLimiter(config.signalRateLimit);
    const moderation = createModeration(config.moderation);

    function broadcastUsersList() {
        io.emit(EVENTS.USERS_LIST, userStore.snapshot());
    }

    // Reenviar la lista solo si alguien pasó de activo a inactivo o al revés
    function broadcastIfStatusChanged() {
        if (userStore.hasStatusChanges()) broadcastUsersList();
    }

    io.on('connection', (socket) => {
        logger.info(`🟢 Nueva conexión: ${socket.id}`);

        const on = (event, handler) => {
            socket.on(event, (...args) => {
                try {
                    handler(...args);
                } catch (err) {
                    logger.error(`Error en el evento "${event}" (${socket.id})`, err);
                }
            });
        };

        const currentUsername = () => socket.data.username;

        on(EVENTS.JOIN, (rawUsername) => {
            if (currentUsername()) return;

            const result = validateUsername(rawUsername);
            if (!result.ok) {
                socket.emit(EVENTS.AUTH_ERROR, result.error);
                return;
            }

            const username = result.value;
            if (userStore.isNameTaken(username)) {
                socket.emit(EVENTS.AUTH_ERROR, `El nombre "${username}" ya está en uso. Elige otro.`);
                return;
            }

            userStore.add(socket.id, username);
            socket.data.username = username;
            logger.info(`Autenticación exitosa: ${username} (${socket.id})`);

            socket.emit(EVENTS.AUTH_SUCCESS, username);
            socket.emit(EVENTS.CHAT_HISTORY, history.getAll());

            // Si salió y volvió a entrar estando silenciado, el silencio continúa
            const mutedForMs = moderation.remainingMuteMs(username);
            if (mutedForMs > 0) socket.emit(EVENTS.MODERATION, { status: 'muted', mutedForMs });

            broadcastUsersList();
            socket.broadcast.emit(EVENTS.SYSTEM_MESSAGE, `✨ ${username} se unió al chat`);
        });

        on(EVENTS.USER_ACTIVITY, () => {
            if (!currentUsername() || !signalLimiter.tryConsume(socket.id)) return;
            userStore.touch(socket.id);
            broadcastIfStatusChanged();
        });

        on(EVENTS.TYPING, (isTyping) => {
            if (!currentUsername() || typeof isTyping !== 'boolean') return;
            if (isTyping && moderation.remainingMuteMs(currentUsername()) > 0) return;
            if (!signalLimiter.tryConsume(socket.id)) return;
            socket.broadcast.emit(EVENTS.TYPING, { user: currentUsername(), isTyping });
        });

        on(EVENTS.CHAT_MESSAGE, (rawText) => {
            const username = currentUsername();
            if (!username) {
                socket.emit(EVENTS.SYSTEM_MESSAGE, 'Debes identificarte para enviar mensajes');
                return;
            }

            const remainingMuteMs = moderation.remainingMuteMs(username);
            if (remainingMuteMs > 0) {
                socket.emit(EVENTS.MODERATION, { status: 'muted', mutedForMs: remainingMuteMs });
                return;
            }

            if (!messageLimiter.tryConsume(socket.id)) {
                socket.emit(EVENTS.SYSTEM_MESSAGE, 'Estás enviando mensajes demasiado rápido. Espera un momento.');
                return;
            }

            const result = validateMessage(rawText);
            if (!result.ok) {
                if (result.error) socket.emit(EVENTS.SYSTEM_MESSAGE, result.error);
                return;
            }

            const moderated = moderateText(result.value);
            const message = {
                user: username,
                text: moderated.text,
                timestamp: Date.now()
            };

            userStore.touch(socket.id);
            broadcastIfStatusChanged();

            logger.info(`💬 ${username}: ${message.text.substring(0, 100)}`);

            history.add(message);
            socket.broadcast.emit(EVENTS.TYPING, { user: username, isTyping: false });
            io.emit(EVENTS.CHAT_MESSAGE, message);

            // El mensaje se envía censurado, pero suma un aviso
            if (moderated.hasProfanity) {
                const { strikes, maxStrikes, mutedForMs } = moderation.addStrike(username);

                if (mutedForMs > 0) {
                    logger.info(`🔇 Silencio de ${formatDuration(mutedForMs)} por lenguaje ofensivo: ${username}`);
                    socket.emit(EVENTS.MODERATION, { status: 'muted', mutedForMs });
                    socket.broadcast.emit(
                        EVENTS.SYSTEM_MESSAGE,
                        `🔇 ${username} no podrá escribir durante ${formatDuration(mutedForMs)} por lenguaje ofensivo`
                    );
                } else {
                    socket.emit(EVENTS.MODERATION, { status: 'warning', strikes, maxStrikes });
                }
            }
        });

        socket.on('disconnect', () => {
            const username = currentUsername();
            messageLimiter.remove(socket.id);
            signalLimiter.remove(socket.id);

            if (!username) {
                logger.info(`🔴 Conexión sin identificar cerrada: ${socket.id}`);
                return;
            }

            logger.info(`🔴 Usuario desconectado: ${username} (${socket.id})`);
            userStore.remove(socket.id);

            socket.broadcast.emit(EVENTS.TYPING, { user: username, isTyping: false });
            io.emit(EVENTS.SYSTEM_MESSAGE, `${username} abandonó el chat`);
            broadcastUsersList();
        });
    });

    setInterval(broadcastIfStatusChanged, config.statusCheckIntervalMs);

    setInterval(() => {
        messageLimiter.cleanup();
        signalLimiter.cleanup();
        moderation.cleanup();
    }, config.rateLimitCleanupMs);
}
