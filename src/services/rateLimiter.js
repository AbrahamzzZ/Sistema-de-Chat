export function createRateLimiter({ max, windowMs }) {
    const hits = new Map();

    function recent(key, now) {
        return (hits.get(key) || []).filter((time) => now - time < windowMs);
    }

    return {
        tryConsume(key) {
            const now = Date.now();
            const times = recent(key, now);
            if (times.length >= max) {
                hits.set(key, times);
                return false;
            }
            times.push(now);
            hits.set(key, times);
            return true;
        },

        remove(key) {
            hits.delete(key);
        },

        cleanup() {
            const now = Date.now();
            for (const key of hits.keys()) {
                const times = recent(key, now);
                if (times.length === 0) hits.delete(key);
                else hits.set(key, times);
            }
        }
    };
}
