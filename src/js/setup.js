import { GameState } from './core/GameState.js';
import { Storage } from './core/Storage.js';
import { WindowManager } from './core/WindowManager.js';
import { ThemeManager } from './core/ThemeManager.js';
import { SessionManager } from './core/SessionManager.js';
import { ExportImportManager } from './core/ExportImportManager.js';

class SetupManager {
    constructor() {
        this.gameState = new GameState();
        this.storage = new Storage();
        this.windowManager = new WindowManager('controller');
        this.themeManager = new ThemeManager();
        this.sessionManager = new SessionManager(this.storage);
        this.exportImportManager = new ExportImportManager(this.storage);
        this.teams = [];
        this.questionData = null;

        this.init();
    }

    async init() {
        await this.themeManager.init();
        this.setupEventListeners();
        this.loadSavedConfig();
        this.renderSavedGames();        // Must render before checking resumable
        this.checkForResumableGame();   // Auto-select active session
        this.addInitialTeam();
    }

    setupEventListeners() {
        // Team management
        document.getElementById('add-team').addEventListener('click', () => this.addTeam());
        
        // Configuration inputs
        document.getElementById('categories').addEventListener('change', (e) => {
            this.updateConfig('categories', parseInt(e.target.value));
        });
        
        document.getElementById('questions').addEventListener('change', (e) => {
            this.updateConfig('questionsPerCategory', parseInt(e.target.value));
        });
        
        document.getElementById('base-score').addEventListener('change', (e) => {
            this.updateConfig('baseScore', parseInt(e.target.value));
        });
        
        // Question data
        document.getElementById('questions-file').addEventListener('change', (e) => {
            this.loadQuestionFile(e.target.files[0]);
        });
        
        document.getElementById('use-sample').addEventListener('click', () => {
            this.loadSampleQuestions();
        });
        
        // Theme selector
        document.getElementById('theme-selector').addEventListener('change', (e) => {
            this.themeManager.applyTheme(e.target.value);
        });
        
        // Custom theme loader
        document.getElementById('custom-theme').addEventListener('change', async (e) => {
            if (e.target.files[0]) {
                const addedThemes = await this.themeManager.loadThemeFromFile(e.target.files[0]);
                if (addedThemes.length > 0) {
                    // Apply the first loaded theme
                    this.themeManager.applyTheme(addedThemes[0]);
                    // Update the selector if needed
                    this.updateThemeSelector();
                }
            }
        });
        
        // Customization
        document.getElementById('background-image').addEventListener('change', (e) => {
            this.loadCustomAsset('background', e.target.files[0]);
        });
        
        document.getElementById('correct-sound').addEventListener('change', (e) => {
            this.loadCustomAsset('correctSound', e.target.files[0]);
        });
        
        document.getElementById('incorrect-sound').addEventListener('change', (e) => {
            this.loadCustomAsset('incorrectSound', e.target.files[0]);
        });
        
        // Winner sound
        const winnerSound = document.getElementById('winner-sound');
        if (winnerSound) {
            winnerSound.addEventListener('change', (e) => {
                this.loadCustomAsset('winnerSound', e.target.files[0]);
            });
        }
        
        // Daily Double sound
        const dailyDoubleSound = document.getElementById('daily-double-sound');
        if (dailyDoubleSound) {
            dailyDoubleSound.addEventListener('change', (e) => {
                this.loadCustomAsset('dailyDoubleSound', e.target.files[0]);
            });
        }
        
        // Theme song
        const themeSong = document.getElementById('theme-song');
        if (themeSong) {
            themeSong.addEventListener('change', (e) => {
                this.loadCustomAsset('themeSong', e.target.files[0]);
            });
        }

        // Start game
        document.getElementById('start-game').addEventListener('click', () => {
            this.startGame();
        });

        // Session management
        const sessionDropdown = document.getElementById('session-dropdown');
        if (sessionDropdown) {
            sessionDropdown.addEventListener('change', (e) => this.onSessionSelected(e.target.value));
        }

        const loadSessionBtn = document.getElementById('load-session-btn');
        if (loadSessionBtn) {
            loadSessionBtn.addEventListener('click', () => this.loadSelectedSession());
        }

        const deleteSessionBtn = document.getElementById('delete-session-btn');
        if (deleteSessionBtn) {
            deleteSessionBtn.addEventListener('click', () => this.deleteSelectedSession());
        }

        // Export/Import functionality
        const exportBtn = document.getElementById('export-game');
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportGame());
        }

        const importBtn = document.getElementById('import-game');
        const importFile = document.getElementById('import-file');
        if (importBtn && importFile) {
            importBtn.addEventListener('click', () => importFile.click());
            importFile.addEventListener('change', (e) => this.importGame(e.target.files[0]));
        }
    }

    addInitialTeam() {
        this.addTeam();
    }

    addTeam() {
        const container = document.getElementById('teams-container');
        const teamCount = container.children.length;
        
        if (teamCount >= 10) {
            alert('Maximum 10 teams allowed');
            return;
        }
        
        const teamDiv = document.createElement('div');
        teamDiv.className = 'team-input';
        teamDiv.innerHTML = `
            <input type="text" class="team-name" placeholder="Team ${teamCount + 1} Name" data-team-id="${teamCount + 1}">
            <button class="remove-team">Remove</button>
        `;
        
        const removeBtn = teamDiv.querySelector('.remove-team');
        removeBtn.addEventListener('click', () => {
            if (container.children.length > 1) {
                teamDiv.remove();
            }
        });
        
        container.appendChild(teamDiv);
        
        // Show remove buttons if more than one team
        if (container.children.length > 1) {
            container.querySelectorAll('.remove-team').forEach(btn => {
                btn.style.display = 'inline-block';
            });
        }
    }

    updateConfig(key, value) {
        this.gameState.updateConfig({ [key]: value });
    }

    async loadQuestionFile(file) {
        if (!file) return;
        
        try {
            const text = await file.text();
            const data = JSON.parse(text);
            
            if (this.validateQuestionData(data)) {
                this.questionData = data;
                document.getElementById('file-status').textContent = `Loaded: ${file.name}`;
                document.getElementById('file-status').style.color = 'var(--success)';
            } else {
                throw new Error('Invalid question data format');
            }
        } catch (error) {
            console.error('Failed to load questions:', error);
            document.getElementById('file-status').textContent = 'Invalid file format';
            document.getElementById('file-status').style.color = 'var(--danger)';
        }
    }

    async loadSampleQuestions() {
        try {
            const response = await fetch('data/sample-questions.json');
            const data = await response.json();
            
            if (this.validateQuestionData(data)) {
                this.questionData = data;
                document.getElementById('file-status').textContent = 'Sample questions loaded';
                document.getElementById('file-status').style.color = 'var(--success)';
            }
        } catch (error) {
            console.error('Failed to load sample questions:', error);
            document.getElementById('file-status').textContent = 'Failed to load samples';
            document.getElementById('file-status').style.color = 'var(--danger)';
        }
    }

    validateQuestionData(data) {
        if (!data || !data.categories || !Array.isArray(data.categories)) {
            return false;
        }
        
        const config = this.gameState.state.config;
        
        // Check category count
        if (data.categories.length < 3 || data.categories.length > 8) {
            alert('Question data must have 3-8 categories');
            return false;
        }
        
        // Check questions per category
        for (const category of data.categories) {
            if (!category.name || !category.questions || !Array.isArray(category.questions)) {
                return false;
            }
            if (category.questions.length < 3 || category.questions.length > 6) {
                alert(`Category "${category.name}" must have 3-6 questions`);
                return false;
            }
            
            // Validate each question
            for (const question of category.questions) {
                if (!question.question || !question.answer) {
                    return false;
                }
            }
        }
        
        return true;
    }

    async loadCustomAsset(type, file) {
        if (!file) return;

        const soundKeyMap = {
            correctSound: 'correct',
            incorrectSound: 'incorrect',
            winnerSound: 'winner',
            dailyDoubleSound: 'dailyDouble',
            themeSong: 'theme'
        };

        try {
            const dataUrl = await this.readFileAsDataUrl(file);

            if (type === 'background') {
                this.gameState.updateConfig({ background: dataUrl });
            } else if (soundKeyMap[type]) {
                this.gameState.updateConfig({
                    sounds: { ...this.gameState.state.config.sounds, [soundKeyMap[type]]: dataUrl }
                });
            }

            console.log(`Loaded ${type}: ${file.name}`);
        } catch (error) {
            console.error(`Failed to load ${type}:`, error);
            const isQuotaError = error.name === 'QuotaExceededError' ||
                (error.message && error.message.includes('quota'));
            if (isQuotaError) {
                alert(`File too large to store. Please use a smaller file (under 2MB recommended).`);
            } else {
                alert(`Failed to load ${type}: ${error.message || 'Unknown error'}`);
            }
        }
    }

    readFileAsDataUrl(file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => resolve(e.target.result);
            reader.onerror = reject;
            reader.onabort = () => reject(new Error('File read was aborted'));
            reader.readAsDataURL(file);
        });
    }

    loadSavedConfig() {
        const savedState = this.storage.get('lastGameConfig');
        if (savedState) {
            // Restore configuration values
            if (savedState.categories) {
                document.getElementById('categories').value = savedState.categories;
            }
            if (savedState.questionsPerCategory) {
                document.getElementById('questions').value = savedState.questionsPerCategory;
            }
            if (savedState.baseScore) {
                document.getElementById('base-score').value = savedState.baseScore;
            }
        }
    }

    collectTeams() {
        const teamInputs = document.querySelectorAll('.team-name');
        const teams = [];
        
        teamInputs.forEach(input => {
            const name = input.value.trim();
            if (name) {
                teams.push(name);
            }
        });
        
        return teams;
    }

    updateThemeSelector() {
        const selector = document.getElementById('theme-selector');
        const allThemes = this.themeManager.getAllThemes();
        
        // Clear and rebuild options
        selector.innerHTML = '';
        Object.entries(allThemes).forEach(([key, theme]) => {
            const option = document.createElement('option');
            option.value = key;
            option.textContent = theme.name;
            selector.appendChild(option);
        });
        
        // Set current theme as selected
        selector.value = this.themeManager.getCurrentThemeName();
    }

    startGame() {
        // Validate teams
        const teamNames = this.collectTeams();
        if (teamNames.length === 0) {
            alert('Please add at least one team');
            return;
        }
        
        // Validate questions
        if (!this.questionData) {
            alert('Please load question data');
            return;
        }
        
        // Get rule settings
        const enableDailyDouble = document.getElementById('enable-daily-double').checked;
        const friendlyMode = document.getElementById('friendly-mode').checked;

        // Get feedback delay settings
        const correctDelay = parseFloat(document.getElementById('correct-delay')?.value) || 0;
        const incorrectDelay = parseFloat(document.getElementById('incorrect-delay')?.value) || 0;

        // Update configuration based on loaded questions
        this.gameState.updateConfig({
            categories: this.questionData.categories.length,
            questionsPerCategory: this.questionData.categories[0].questions.length,
            theme: this.themeManager.getCurrentThemeName(),
            enableDailyDouble: enableDailyDouble,
            friendlyMode: friendlyMode,
            gameTitle: this.questionData.title || 'OpenJeopardy',
            correctFeedbackDelay: correctDelay,
            incorrectFeedbackDelay: incorrectDelay
        });
        
        // Add teams to game state
        teamNames.forEach(name => {
            this.gameState.addTeam(name);
        });
        
        // Initialize board with questions
        const categories = this.questionData.categories.map(c => c.name);
        const questions = this.questionData.categories.map(c => c.questions);
        this.gameState.initializeBoard(categories, questions);
        
        // Save configuration for next time
        this.storage.set('lastGameConfig', this.gameState.state.config);

        // Save the complete game state
        this.gameState.saveToStorage();

        // Save session for persistence
        this.sessionManager.saveSession(this.gameState.state);

        // Open controller window
        window.location.href = 'controller.html';
    }

    // Session Management Methods

    checkForResumableGame() {
        // Auto-select active session in dropdown if exists
        const resumable = this.sessionManager.getResumableSession();
        if (resumable && resumable.gameStatus === 'active') {
            const dropdown = document.getElementById('session-dropdown');
            if (dropdown) {
                dropdown.value = resumable.sessionId;
                this.onSessionSelected(resumable.sessionId);
            }
        }
    }

    renderSavedGames() {
        const sessions = this.sessionManager.getSavedSessions();
        const dropdown = document.getElementById('session-dropdown');

        if (!dropdown) return;

        // Clear existing options except "Create New Game"
        dropdown.innerHTML = '<option value="new">+ Create New Game</option>';

        // Add saved sessions to dropdown
        sessions.forEach(session => {
            const formatted = this.sessionManager.formatSessionForDisplay(session);
            const option = document.createElement('option');
            option.value = session.id;

            // Format: "Title - Date Time (Status)"
            const statusEmoji = {
                'active': '▶',
                'paused': '⏸',
                'ended': '✓',
                'setup': '○'
            };
            const emoji = statusEmoji[session.status] || '○';

            option.textContent = `${emoji} ${formatted.title} - ${formatted.formattedDate} (${formatted.progress}%)`;
            dropdown.appendChild(option);
        });
    }

    onSessionSelected(sessionId) {
        const detailsEl = document.getElementById('session-details');
        const loadBtn = document.getElementById('load-session-btn');
        const deleteBtn = document.getElementById('delete-session-btn');

        if (sessionId === 'new') {
            // New game selected - hide details, show "Start Game" behavior
            if (detailsEl) detailsEl.style.display = 'none';
            if (loadBtn) {
                loadBtn.textContent = 'Start Setup';
                loadBtn.style.display = 'none'; // Hide since we have "Start Game" at bottom
            }
            if (deleteBtn) deleteBtn.style.display = 'none';
            this.resetFormForNewGame();
        } else {
            // Existing session selected - show details
            const session = this.sessionManager.getSavedSessions().find(s => s.id === sessionId);
            if (session) {
                this.showSessionDetails(session);
                if (deleteBtn) deleteBtn.style.display = 'inline-block';
                if (loadBtn) {
                    loadBtn.style.display = 'inline-block';
                    // Contextual button text
                    if (session.status === 'active') {
                        loadBtn.textContent = 'Continue Game';
                    } else if (session.status === 'ended') {
                        loadBtn.textContent = 'View Results';
                    } else {
                        loadBtn.textContent = 'Load Game';
                    }
                }
            }
        }
    }

    showSessionDetails(session) {
        const detailsEl = document.getElementById('session-details');
        if (!detailsEl) return;

        const formatted = this.sessionManager.formatSessionForDisplay(session);

        // Build team scores HTML
        let teamsHtml = '';
        if (session.teams && session.teams.length > 0) {
            teamsHtml = `
                <div class="session-details-teams">
                    <h4>Teams</h4>
                    <div class="team-score-list">
                        ${session.teams.map(t => `
                            <span class="team-score-item">
                                <span class="name">${this.escapeHtml(t.name)}</span>
                                <span class="score">$${t.score.toLocaleString()}</span>
                            </span>
                        `).join('')}
                    </div>
                </div>
            `;
        }

        detailsEl.innerHTML = `
            <div class="session-details-title">${this.escapeHtml(formatted.title)}</div>
            <div class="session-details-meta">
                <span>Status: ${formatted.statusText}</span>
                <span>Progress: ${formatted.questionsAnswered}/${formatted.totalQuestions} questions (${formatted.progress}%)</span>
                <span>Last played: ${formatted.formattedDate}</span>
                <span>Categories: ${formatted.categories}</span>
            </div>
            ${teamsHtml}
            <div class="progress-bar" style="margin-top: 15px;">
                <div class="progress-bar-fill" style="width: ${formatted.progress}%"></div>
            </div>
        `;
        detailsEl.style.display = 'block';
    }

    loadSelectedSession() {
        const dropdown = document.getElementById('session-dropdown');
        if (!dropdown) return;

        const sessionId = dropdown.value;
        if (sessionId === 'new') {
            // Scroll down to setup form
            document.getElementById('teams-container').scrollIntoView({ behavior: 'smooth' });
            return;
        }

        const gameState = this.sessionManager.loadSession(sessionId);
        if (gameState) {
            this.gameState.state = gameState;
            this.gameState.saveToStorage();
            window.location.href = 'controller.html';
        }
    }

    deleteSelectedSession() {
        const dropdown = document.getElementById('session-dropdown');
        if (!dropdown) return;

        const sessionId = dropdown.value;
        if (sessionId === 'new') return;

        const session = this.sessionManager.getSavedSessions().find(s => s.id === sessionId);
        if (!session) return;

        const formatted = this.sessionManager.formatSessionForDisplay(session);
        if (confirm(`Delete "${formatted.title}" (${formatted.formattedDate})?\n\nThis will permanently remove this saved game.`)) {
            this.sessionManager.deleteSession(sessionId);
            this.renderSavedGames();
            // Reset to new game
            dropdown.value = 'new';
            this.onSessionSelected('new');
        }
    }

    resetFormForNewGame() {
        // Reset the form to defaults for new game
        this.gameState = new GameState();
        this.questionData = null;

        // Clear form fields
        const fileStatus = document.getElementById('file-status');
        if (fileStatus) {
            fileStatus.textContent = 'No file selected';
            fileStatus.style.color = '';
        }

        // Reset config values to defaults
        const categories = document.getElementById('categories');
        const questions = document.getElementById('questions');
        const baseScore = document.getElementById('base-score');
        const dailyDouble = document.getElementById('enable-daily-double');
        const friendlyMode = document.getElementById('friendly-mode');

        if (categories) categories.value = 6;
        if (questions) questions.value = 5;
        if (baseScore) baseScore.value = 200;
        if (dailyDouble) dailyDouble.checked = true;
        if (friendlyMode) friendlyMode.checked = false;
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    // Export/Import Methods

    exportGame() {
        // Get currently selected session or current game state
        const dropdown = document.getElementById('session-dropdown');
        let gameStateToExport = null;

        if (dropdown && dropdown.value !== 'new') {
            // Export selected session
            gameStateToExport = this.sessionManager.loadSession(dropdown.value);
        } else if (this.gameState.state.board &&
                   this.gameState.state.board.categories &&
                   this.gameState.state.board.categories.length > 0) {
            // Export current game state if available (and has actual data)
            gameStateToExport = this.gameState.state;
        }

        if (!gameStateToExport) {
            // If no game state, check if we have loaded question data
            if (this.questionData) {
                const teamNames = this.collectTeams();
                const exportData = {
                    config: this.gameState.state.config,
                    teams: teamNames.map((name, index) => ({
                        id: index + 1,
                        name: name,
                        score: 0
                    })),
                    board: {
                        categories: this.questionData.categories.map(c => c.name),
                        questions: this.questionData.categories.map(c => c.questions.map(q => ({
                            question: q.question,
                            answer: q.answer,
                            value: q.value || 200,
                            dailyDouble: q.dailyDouble || false,
                            used: false
                        })))
                    },
                    gameStatus: 'setup'
                };
                this.exportImportManager.exportGame(exportData);
            } else {
                alert('No game data to export. Please load questions or select a saved game first.');
            }
            return;
        }

        this.exportImportManager.exportGame(gameStateToExport);
    }

    async importGame(file) {
        if (!file) return;

        try {
            const importedState = await this.exportImportManager.importGame(file);

            // Check if this is an active or paused game that should be continued
            const isActiveGame = importedState.gameStatus === 'active' || importedState.gameStatus === 'paused';
            const hasProgress = importedState.board?.questions?.some(
                cat => cat?.some(q => q?.used === true)
            );

            if (isActiveGame || hasProgress) {
                // This is a game in progress - ask user what to do
                const continueGame = confirm(
                    'This appears to be a game in progress.\n\n' +
                    'Click "OK" to continue where you left off.\n' +
                    'Click "Cancel" to start fresh with these questions.'
                );

                if (continueGame) {
                    // Directly load the full game state and go to controller
                    this.gameState.state = {
                        config: importedState.config,
                        teams: importedState.teams || [],
                        board: importedState.board,
                        gameStatus: importedState.gameStatus || 'active',
                        currentTeam: importedState.currentTeam || null,
                        currentQuestion: importedState.currentQuestion || null,
                        sessionId: importedState.sessionId || this.gameState.generateSessionId()
                    };
                    this.gameState.saveToStorage();

                    // Also save as a session for persistence
                    this.sessionManager.saveSession(this.gameState.state);

                    // Go directly to controller
                    window.location.href = 'controller.html';
                    return;
                }
                // If user clicked Cancel, fall through to populate form for fresh start
            }

            // Populate the form with imported data for a fresh start
            if (importedState.teams && importedState.teams.length > 0) {
                // Clear existing teams
                const container = document.getElementById('teams-container');
                container.innerHTML = '';

                // Add imported teams
                importedState.teams.forEach((team, index) => {
                    const teamDiv = document.createElement('div');
                    teamDiv.className = 'team-input';
                    teamDiv.innerHTML = `
                        <input type="text" class="team-name" placeholder="Team ${index + 1} Name" data-team-id="${index + 1}" value="${this.escapeHtml(team.name)}">
                        <button class="remove-team">Remove</button>
                    `;

                    const removeBtn = teamDiv.querySelector('.remove-team');
                    removeBtn.addEventListener('click', () => {
                        if (container.children.length > 1) {
                            teamDiv.remove();
                        }
                    });

                    container.appendChild(teamDiv);
                });

                // Show remove buttons if more than one team
                if (container.children.length > 1) {
                    container.querySelectorAll('.remove-team').forEach(btn => {
                        btn.style.display = 'inline-block';
                    });
                }
            }

            // Convert board back to question data format (reset used status for fresh start)
            if (importedState.board) {
                this.questionData = {
                    title: importedState.config?.gameTitle || 'Imported Game',
                    categories: importedState.board.categories.map((name, index) => ({
                        name: name,
                        questions: importedState.board.questions[index].map(q => ({
                            question: q.question,
                            answer: q.answer,
                            value: q.value,
                            dailyDouble: q.dailyDouble
                        }))
                    }))
                };

                document.getElementById('file-status').textContent = `Imported: ${file.name}`;
                document.getElementById('file-status').style.color = 'var(--success)';
            }

            // Update config fields
            if (importedState.config) {
                const categories = document.getElementById('categories');
                const questions = document.getElementById('questions');
                const baseScore = document.getElementById('base-score');
                const dailyDouble = document.getElementById('enable-daily-double');
                const friendlyMode = document.getElementById('friendly-mode');
                const correctDelay = document.getElementById('correct-delay');
                const incorrectDelay = document.getElementById('incorrect-delay');

                if (categories && importedState.config.categories) {
                    categories.value = importedState.config.categories;
                }
                if (questions && importedState.config.questionsPerCategory) {
                    questions.value = importedState.config.questionsPerCategory;
                }
                if (baseScore && importedState.config.baseScore) {
                    baseScore.value = importedState.config.baseScore;
                }
                if (dailyDouble && importedState.config.enableDailyDouble !== undefined) {
                    dailyDouble.checked = importedState.config.enableDailyDouble;
                }
                if (friendlyMode && importedState.config.friendlyMode !== undefined) {
                    friendlyMode.checked = importedState.config.friendlyMode;
                }
                if (correctDelay && importedState.config.correctFeedbackDelay !== undefined) {
                    correctDelay.value = importedState.config.correctFeedbackDelay;
                }
                if (incorrectDelay && importedState.config.incorrectFeedbackDelay !== undefined) {
                    incorrectDelay.value = importedState.config.incorrectFeedbackDelay;
                }

                // Restore custom assets to game state config
                if (importedState.config.background) {
                    this.gameState.updateConfig({ background: importedState.config.background });
                }
                if (importedState.config.sounds) {
                    this.gameState.updateConfig({ sounds: importedState.config.sounds });
                }
            }

            alert('Game imported successfully! Review the settings and click "Start Game" to begin.');

        } catch (error) {
            alert('Import failed: ' + error.message);
            console.error('Import error:', error);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SetupManager();
});