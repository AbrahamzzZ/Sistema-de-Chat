// Nombres de los eventos de Socket.IO.
// Lo importan el servidor y el navegador: es el único lugar donde se escriben.
//
// Contrato de datos de cada evento:
//   JOIN            cliente → servidor   string (nombre de usuario)
//   AUTH_SUCCESS    servidor → cliente   string (nombre normalizado)
//   AUTH_ERROR      servidor → cliente   string (motivo)
//   CHAT_MESSAGE    cliente → servidor   string (texto)
//                   servidor → todos     { user, text, timestamp }
//   CHAT_HISTORY    servidor → cliente   Array<{ user, text, timestamp }>
//   SYSTEM_MESSAGE  servidor → cliente   string
//   USERS_LIST      servidor → todos     Array<{ username, status: 'active' | 'inactive' }>
//   USER_ACTIVITY   cliente → servidor   (sin datos)
//   TYPING          cliente → servidor   boolean
//                   servidor → otros     { user, isTyping }
//   MODERATION      servidor → cliente   { status: 'warning', strikes, maxStrikes }
//                                        { status: 'muted', mutedForMs }
export const EVENTS = Object.freeze({
    JOIN: 'user connected',
    AUTH_SUCCESS: 'auth success',
    AUTH_ERROR: 'auth error',
    CHAT_MESSAGE: 'chat message',
    CHAT_HISTORY: 'chat history',
    SYSTEM_MESSAGE: 'system message',
    USERS_LIST: 'users list',
    USER_ACTIVITY: 'user activity',
    TYPING: 'typing',
    MODERATION: 'moderation'
});
