export const config = Object.freeze({
    port: Number(process.env.PORT) || 3000,

    // Tamaño máximo de un paquete de Socket.IO (bloquea envíos gigantes)
    maxPayloadBytes: 16 * 1024,

    // Un usuario pasa a "inactivo" tras este tiempo sin actividad
    inactiveTimeoutMs: 2 * 60 * 1000,
    statusCheckIntervalMs: 15 * 1000,

    // Mensajes guardados en memoria para quien entra
    historyLimit: 50,

    // Mensajes de chat: 5 cada 5 segundos
    messageRateLimit: { max: 5, windowMs: 5 * 1000 },
    // Eventos ligeros ("escribiendo", actividad): 30 cada 10 segundos
    signalRateLimit: { max: 30, windowMs: 10 * 1000 },
    rateLimitCleanupMs: 60 * 1000,

    // Lenguaje ofensivo: 3 avisos en 10 minutos = silenciado 1 minuto
    moderation: {
        maxStrikes: 3,
        strikeWindowMs: 10 * 60 * 1000,
        muteDurationMs: 60 * 1000
    }
});
