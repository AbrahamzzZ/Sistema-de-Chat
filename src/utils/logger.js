// Registro con marca de tiempo (auditoría)
const timestamp = () => new Date().toISOString();

export const logger = {
    info: (message) => console.log(`[${timestamp()}] ${message}`),
    error: (message, err) => console.error(`[${timestamp()}] ❌ ${message}`, err ?? '')
};
