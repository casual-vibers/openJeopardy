/**
 * SessionManager - Manages multiple game sessions with persistence
 */
export class SessionManager {
    constructor(storage) {
        this.storage = storage;
        this.SESSIONS_KEY = 'savedSessions';
        this.CURRENT_SESSION_KEY = 'currentSessionId';
    }

    /**
     * Get all saved sessions
     * @returns {Array} Array of session summaries
     */
    getSavedSessions() {
        return this.storage.get(this.SESSIONS_KEY, []);
    }

    /**
     * Get current session ID
     * @returns {string|null}
     */
    getCurrentSessionId() {
        return this.storage.get(this.CURRENT_SESSION_KEY, null);
    }

    /**
     * Set current session ID
     * @param {string} sessionId
     */
    setCurrentSessionId(sessionId) {
        this.storage.set(this.CURRENT_SESSION_KEY, sessionId);
    }

    /**
     * Save a game session
     * @param {Object} gameState - The complete game state
     * @returns {boolean} Success status
     */
    saveSession(gameState) {
        const sessions = this.getSavedSessions();
        const sessionId = gameState.sessionId;

        const sessionSummary = {
            id: sessionId,
            title: gameState.config.gameTitle || 'OpenJeopardy',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            teams: gameState.teams.map(t => ({
                name: t.name,
                score: t.score
            })),
            status: gameState.gameStatus,
            questionsAnswered: this.countAnsweredQuestions(gameState),
            totalQuestions: this.countTotalQuestions(gameState),
            categories: gameState.board.categories.length || 0
        };

        // Update existing or add new
        const existingIndex = sessions.findIndex(s => s.id === sessionId);
        if (existingIndex >= 0) {
            sessionSummary.createdAt = sessions[existingIndex].createdAt;
            sessions[existingIndex] = sessionSummary;
        } else {
            sessions.unshift(sessionSummary);
        }

        // Save session summary list
        this.storage.set(this.SESSIONS_KEY, sessions);

        // Save full game state separately
        this.storage.set(`session_${sessionId}`, gameState);

        // Set as current session
        this.setCurrentSessionId(sessionId);

        return true;
    }

    /**
     * Load a session by ID
     * @param {string} sessionId
     * @returns {Object|null} The full game state or null
     */
    loadSession(sessionId) {
        const gameState = this.storage.get(`session_${sessionId}`, null);
        if (gameState) {
            this.setCurrentSessionId(sessionId);
        }
        return gameState;
    }

    /**
     * Delete a session by ID
     * @param {string} sessionId
     * @returns {boolean}
     */
    deleteSession(sessionId) {
        const sessions = this.getSavedSessions();
        const filtered = sessions.filter(s => s.id !== sessionId);
        this.storage.set(this.SESSIONS_KEY, filtered);
        this.storage.remove(`session_${sessionId}`);

        // Clear current session if it was deleted
        if (this.getCurrentSessionId() === sessionId) {
            this.storage.remove(this.CURRENT_SESSION_KEY);
        }

        return true;
    }

    /**
     * Check if there's an active session that can be resumed
     * @returns {Object|null} Session info or null
     */
    getResumableSession() {
        const currentId = this.getCurrentSessionId();
        if (!currentId) return null;

        const gameState = this.loadSession(currentId);
        if (!gameState) return null;

        // Only resumable if game is active or setup
        if (gameState.gameStatus === 'ended') return null;

        return gameState;
    }

    /**
     * Clear all sessions
     */
    clearAllSessions() {
        const sessions = this.getSavedSessions();
        sessions.forEach(s => {
            this.storage.remove(`session_${s.id}`);
        });
        this.storage.set(this.SESSIONS_KEY, []);
        this.storage.remove(this.CURRENT_SESSION_KEY);
    }

    /**
     * Count answered questions in game state
     */
    countAnsweredQuestions(gameState) {
        if (!gameState.board || !gameState.board.questions) return 0;
        return gameState.board.questions.flat().filter(q => q && q.used).length;
    }

    /**
     * Count total questions in game state
     */
    countTotalQuestions(gameState) {
        if (!gameState.board || !gameState.board.questions) return 0;
        return gameState.board.questions.flat().length;
    }

    /**
     * Format session for display
     * @param {Object} session
     * @returns {Object}
     */
    formatSessionForDisplay(session) {
        const date = new Date(session.updatedAt);
        const formattedDate = date.toLocaleDateString() + ' ' + date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        const progress = session.totalQuestions > 0
            ? Math.round((session.questionsAnswered / session.totalQuestions) * 100)
            : 0;

        const statusText = {
            'setup': 'Setup',
            'active': 'In Progress',
            'paused': 'Paused',
            'ended': 'Completed'
        };

        return {
            ...session,
            formattedDate,
            progress,
            statusText: statusText[session.status] || session.status,
            teamCount: session.teams.length,
            leadingTeam: session.teams.reduce((max, t) => (!max || t.score > max.score) ? t : max, null)
        };
    }
}
