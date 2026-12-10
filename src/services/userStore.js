
export function createUserStore({ inactiveTimeoutMs }) {
    const users = new Map();

    function statusOf(user) {
        return Date.now() - user.lastActivity < inactiveTimeoutMs ? 'active' : 'inactive';
    }

    return {
        add(socketId, username) {
            users.set(socketId, { username, lastActivity: Date.now(), lastSentStatus: null });
        },

        remove(socketId) {
            users.delete(socketId);
        },

        isNameTaken(username) {
            const wanted = username.toLocaleLowerCase();
            for (const user of users.values()) {
                if (user.username.toLocaleLowerCase() === wanted) return true;
            }
            return false;
        },

        touch(socketId) {
            const user = users.get(socketId);
            if (user) user.lastActivity = Date.now();
        },

        snapshot() {
            return [...users.values()].map((user) => {
                user.lastSentStatus = statusOf(user);
                return { username: user.username, status: user.lastSentStatus };
            });
        },

        hasStatusChanges() {
            for (const user of users.values()) {
                if (user.lastSentStatus !== statusOf(user)) return true;
            }
            return false;
        }
    };
}
