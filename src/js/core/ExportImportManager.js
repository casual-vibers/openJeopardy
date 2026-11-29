/**
 * ExportImportManager - Handles exporting and importing game configurations
 * Exports game state as JSON file for backup and sharing
 */
export class ExportImportManager {
    constructor(storage) {
        this.storage = storage;
    }

    /**
     * Export current game state to a downloadable JSON file
     * @param {Object} gameState - The current game state to export
     * @param {string} filename - Optional custom filename
     */
    exportGame(gameState, filename = null) {
        if (!gameState) {
            console.error('ExportImportManager: No game state to export');
            return false;
        }

        const exportData = {
            version: '1.0',
            exportedAt: new Date().toISOString(),
            gameTitle: gameState.config?.gameTitle || 'OpenJeopardy Game',
            config: gameState.config,
            teams: gameState.teams,
            board: gameState.board,
            gameStatus: gameState.gameStatus
        };

        const jsonString = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        // Generate filename with timestamp if not provided
        const defaultFilename = `openjeopardy-${this.formatDate(new Date())}.json`;
        const downloadFilename = filename || defaultFilename;

        // Create download link and trigger it
        const link = document.createElement('a');
        link.href = url;
        link.download = downloadFilename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        // Clean up the URL object
        URL.revokeObjectURL(url);

        return true;
    }

    /**
     * Export only the questions/board data (for sharing question sets)
     * @param {Object} board - The board data to export
     * @param {string} title - Game title
     */
    exportQuestions(board, title = 'OpenJeopardy Questions') {
        if (!board) {
            console.error('ExportImportManager: No board data to export');
            return false;
        }

        const exportData = {
            title: title,
            categories: board.categories,
            questions: this.convertBoardToQuestionFormat(board)
        };

        const jsonString = JSON.stringify(exportData, null, 2);
        const blob = new Blob([jsonString], { type: 'application/json' });
        const url = URL.createObjectURL(blob);

        const filename = `questions-${this.formatDate(new Date())}.json`;

        const link = document.createElement('a');
        link.href = url;
        link.download = filename;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);

        URL.revokeObjectURL(url);

        return true;
    }

    /**
     * Convert board format to standard questions JSON format
     */
    convertBoardToQuestionFormat(board) {
        const result = {};

        board.categories.forEach((category, catIndex) => {
            result[category] = board.questions[catIndex].map(q => ({
                question: q.question,
                answer: q.answer,
                value: q.value,
                dailyDouble: q.dailyDouble || false
            }));
        });

        return result;
    }

    /**
     * Import game state from a JSON file
     * @param {File} file - The file to import
     * @returns {Promise<Object>} - The imported game state
     */
    async importGame(file) {
        return new Promise((resolve, reject) => {
            if (!file) {
                reject(new Error('No file provided'));
                return;
            }

            if (!file.name.endsWith('.json')) {
                reject(new Error('Invalid file type. Please select a JSON file.'));
                return;
            }

            const reader = new FileReader();

            reader.onload = (event) => {
                try {
                    const data = JSON.parse(event.target.result);
                    const validated = this.validateImportData(data);

                    if (validated.valid) {
                        resolve(validated.data);
                    } else {
                        reject(new Error(validated.error));
                    }
                } catch (error) {
                    reject(new Error('Invalid JSON file: ' + error.message));
                }
            };

            reader.onerror = () => {
                reject(new Error('Error reading file'));
            };

            reader.readAsText(file);
        });
    }

    /**
     * Validate imported data structure
     * @param {Object} data - The imported data to validate
     * @returns {Object} - Validation result with valid flag and data/error
     */
    validateImportData(data) {
        // Check for required fields
        if (!data.board && !data.questions) {
            return {
                valid: false,
                error: 'Invalid game file: Missing board or questions data'
            };
        }

        // If it's a questions-only file, convert it
        if (data.questions && !data.board) {
            return {
                valid: true,
                data: this.convertQuestionsToGameState(data)
            };
        }

        // Validate full game state
        if (!data.config) {
            data.config = this.getDefaultConfig();
        }

        if (!data.teams) {
            data.teams = [];
        }

        // Ensure board has required structure
        if (!data.board.categories || !data.board.questions) {
            return {
                valid: false,
                error: 'Invalid game file: Board missing categories or questions'
            };
        }

        return {
            valid: true,
            data: {
                config: data.config,
                teams: data.teams,
                board: data.board,
                gameStatus: data.gameStatus || 'setup',
                sessionId: data.sessionId || null,
                currentTeam: data.currentTeam ?? null,
                currentQuestion: data.currentQuestion ?? null
            }
        };
    }

    /**
     * Convert questions-only format to full game state
     */
    convertQuestionsToGameState(data) {
        const categories = data.categories || Object.keys(data.questions);
        const questions = [];

        categories.forEach(category => {
            const categoryQuestions = data.questions[category] || [];
            questions.push(categoryQuestions.map(q => ({
                question: q.question,
                answer: q.answer,
                value: q.value,
                dailyDouble: q.dailyDouble || false,
                used: false
            })));
        });

        return {
            config: {
                ...this.getDefaultConfig(),
                gameTitle: data.title || 'Imported Game'
            },
            teams: [],
            board: {
                categories: categories,
                questions: questions
            },
            gameStatus: 'setup'
        };
    }

    /**
     * Get default game configuration
     */
    getDefaultConfig() {
        return {
            gameTitle: 'OpenJeopardy Game',
            categories: 6,
            questionsPerCategory: 5,
            baseScore: 200,
            enableDailyDouble: true,
            friendlyMode: false,
            theme: 'classic'
        };
    }

    /**
     * Format date for filenames
     */
    formatDate(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        const hours = String(date.getHours()).padStart(2, '0');
        const minutes = String(date.getMinutes()).padStart(2, '0');

        return `${year}${month}${day}-${hours}${minutes}`;
    }
}
