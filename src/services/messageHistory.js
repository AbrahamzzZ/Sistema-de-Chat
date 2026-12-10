export function createMessageHistory(limit) {
    const messages = [];

    return {
        add(message) {
            messages.push(message);
            if (messages.length > limit) messages.shift();
        },

        getAll() {
            return [...messages];
        }
    };
}
