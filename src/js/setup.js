import { GameState } from './core/GameState.js';
import { Storage } from './core/Storage.js';
import { WindowManager } from './core/WindowManager.js';
import { ThemeManager } from './core/ThemeManager.js';

class SetupManager {
    constructor() {
        this.gameState = new GameState();
        this.storage = new Storage();
        this.windowManager = new WindowManager('controller');
        this.themeManager = new ThemeManager();
        this.teams = [];
        this.questionData = null;
        this.customAssets = {};
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadSavedConfig();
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
        document.getElementById('theme-selector').addEventListener('change', async (e) => {
            await this.themeManager.init();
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
        
        // Start game
        document.getElementById('start-game').addEventListener('click', () => {
            this.startGame();
        });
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
        
        try {
            const data = await this.storage.saveCustomAsset(type, file);
            this.customAssets[type] = data;
            
            // Update game state config
            if (type === 'background') {
                this.gameState.updateConfig({ background: data.data });
            } else if (type === 'correctSound') {
                this.gameState.updateConfig({ 
                    sounds: { ...this.gameState.state.config.sounds, correct: data.data }
                });
            } else if (type === 'incorrectSound') {
                this.gameState.updateConfig({ 
                    sounds: { ...this.gameState.state.config.sounds, incorrect: data.data }
                });
            } else if (type === 'winnerSound') {
                this.gameState.updateConfig({ 
                    sounds: { ...this.gameState.state.config.sounds, winner: data.data }
                });
            } else if (type === 'dailyDoubleSound') {
                this.gameState.updateConfig({ 
                    sounds: { ...this.gameState.state.config.sounds, dailyDouble: data.data }
                });
            }
            
            console.log(`Loaded ${type}: ${file.name}`);
        } catch (error) {
            console.error(`Failed to load ${type}:`, error);
        }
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
        
        // Update configuration based on loaded questions
        this.gameState.updateConfig({
            categories: this.questionData.categories.length,
            questionsPerCategory: this.questionData.categories[0].questions.length,
            theme: this.themeManager.getCurrentThemeName(),
            enableDailyDouble: enableDailyDouble,
            friendlyMode: friendlyMode,
            gameTitle: this.questionData.title || 'OpenJeopardy'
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
        
        // Open controller window
        window.location.href = 'controller.html';
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new SetupManager();
});