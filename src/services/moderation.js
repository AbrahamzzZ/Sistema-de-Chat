export function createModeration({ maxStrikes, strikeWindowMs, muteDurationMs }) {
    const records = new Map();

    const keyOf = (username) => username.toLocaleLowerCase();

    function getRecord(key, now) {
        const record = records.get(key) ?? { strikes: [], mutedUntil: 0 };
        record.strikes = record.strikes.filter((time) => now - time < strikeWindowMs);
        return record;
    }

    return {
        /** Milisegundos de silencio que le quedan al usuario (0 si no está silenciado). */
        remainingMuteMs(username) {
            const record = records.get(keyOf(username));
            return record ? Math.max(0, record.mutedUntil - Date.now()) : 0;
        },

        /**
         * Registra un aviso. Al llegar a `maxStrikes` silencia al usuario
         * y reinicia el contador.
         * @returns {{ strikes: number, maxStrikes: number, mutedForMs: number }}
         */
        addStrike(username) {
            const now = Date.now();
            const key = keyOf(username);
            const record = getRecord(key, now);

            record.strikes.push(now);
            let strikes = record.strikes.length;
            let mutedForMs = 0;

            if (strikes >= maxStrikes) {
                record.mutedUntil = now + muteDurationMs;
                record.strikes = [];
                strikes = maxStrikes;
                mutedForMs = muteDurationMs;
            }

            records.set(key, record);
            return { strikes, maxStrikes, mutedForMs };
        },

        /** Borra usuarios sin avisos recientes ni silencio activo. */
        cleanup() {
            const now = Date.now();
            for (const key of records.keys()) {
                const record = getRecord(key, now);
                if (record.strikes.length === 0 && record.mutedUntil <= now) records.delete(key);
            }
        }
    };
}
