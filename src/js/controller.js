import { GameState } from './core/GameState.js';
import { WindowManager } from './core/WindowManager.js';
import { Storage } from './core/Storage.js';
import { ThemeManager } from './core/ThemeManager.js';
import { KeyboardManager } from './core/KeyboardManager.js';
import { SessionManager } from './core/SessionManager.js';

class ControllerManager {
    constructor() {
        this.gameState = new GameState();
        this.windowManager = new WindowManager('controller');
        this.storage = new Storage();
        this.themeManager = new ThemeManager();
        this.keyboardManager = new KeyboardManager();
        this.sessionManager = new SessionManager(this.storage);
        this.presenterWindow = null;
        this.currentQuestion = null;
        this.currentTeamIndex = 0;
        this.isThemePlaying = false;
        this.pendingConfirmAction = null;

        this.init();
    }

    async init() {
        // Load game state from storage
        if (!this.gameState.loadFromStorage()) {
            console.error('No game state found');
            alert('No game found. Redirecting to setup...');
            window.location.href = 'index.html';
            return;
        }
        
        // Apply saved theme
        await this.themeManager.init();
        if (this.gameState.state.config.theme) {
            this.themeManager.applyTheme(this.gameState.state.config.theme);
        }
        
        this.setupEventListeners();
        this.setupWindowCommunication();
        this.renderTeams();
        this.renderBoardOverview();
        this.updateStatus('Disconnected');
        
        // Initialize keyboard manager with controller context
        this.keyboardManager.init(this);
        
        // Subscribe to state changes
        this.gameState.subscribe((oldState, newState) => {
            this.renderTeams();
            this.renderBoardOverview();
            if (this.presenterWindow && !this.presenterWindow.closed) {
                this.windowManager.syncState(newState);
            }
            // Save session for persistence
            this.sessionManager.saveSession(newState);
        });
    }

    setupEventListeners() {
        // Presenter window control
        document.getElementById('open-presenter').addEventListener('click', () => {
            this.openPresenterWindow();
        });

        // Question controls
        document.getElementById('show-answer').addEventListener('click', () => {
            this.showAnswer();
        });

        document.getElementById('close-question').addEventListener('click', () => {
            this.closeQuestion();
        });

        // Game controls - Theme song with play/pause toggle
        document.getElementById('play-theme').addEventListener('click', () => {
            this.toggleThemeSong();
        });

        // Danger zone with confirmation modals
        document.getElementById('reset-game').addEventListener('click', () => {
            this.showConfirmModal(
                'Reset Game Progress',
                'This will reset all scores to $0 and mark all questions as unanswered. Teams and configuration will be preserved. Are you sure?',
                () => this.resetGameProgress()
            );
        });

        document.getElementById('end-game').addEventListener('click', () => {
            this.showConfirmModal(
                'End Game',
                'This will declare the current leader as winner and end the game session. Are you sure?',
                () => this.endGame()
            );
        });

        // Confirmation modal buttons
        document.getElementById('confirm-cancel').addEventListener('click', () => {
            this.hideConfirmModal();
        });

        document.getElementById('confirm-ok').addEventListener('click', () => {
            if (this.pendingConfirmAction) {
                this.pendingConfirmAction();
                this.pendingConfirmAction = null;
            }
            this.hideConfirmModal();
        });
    }

    setupWindowCommunication() {
        this.windowManager.on('CONNECTION_ESTABLISHED', () => {
            this.updateStatus('Connected');
            // Send initial state sync
            this.windowManager.syncState(this.gameState.state);
        });
        
        this.windowManager.on('CONNECTION_LOST', () => {
            this.updateStatus('Disconnected');
        });
        
        this.windowManager.on('REQUEST_STATE', () => {
            this.windowManager.syncState(this.gameState.state);
        });
        
        this.windowManager.on('QUESTION_SELECTED', ({ categoryIndex, questionIndex }) => {
            this.selectQuestion(categoryIndex, questionIndex);
        });
    }

    openPresenterWindow() {
        if (this.presenterWindow && !this.presenterWindow.closed) {
            this.presenterWindow.focus();
        } else {
            this.presenterWindow = this.windowManager.openPresenterWindow();
            if (!this.presenterWindow) {
                alert('Please allow pop-ups to open the presenter window.');
            }
        }
    }

    updateStatus(status) {
        const indicator = document.querySelector('.status-indicator');
        indicator.textContent = status;
        indicator.className = 'status-indicator ' + (status === 'Connected' ? 'connected' : 'disconnected');
    }

    renderTeams() {
        const teamList = document.getElementById('team-list');
        teamList.innerHTML = '';
        
        this.gameState.state.teams.forEach(team => {
            const teamDiv = document.createElement('div');
            teamDiv.className = 'team-control';
            
            teamDiv.innerHTML = `
                <div class="team-info">
                    <div class="team-control-name">${team.name}</div>
                    <div class="team-control-score">${team.score}</div>
                </div>
                <div class="score-controls">
                    <button class="score-btn score-incorrect" data-team="${team.id}" data-points="-1">−</button>
                    <button class="score-btn score-correct" data-team="${team.id}" data-points="1">+</button>
                </div>
            `;
            
            // Add score control listeners
            teamDiv.querySelector('.score-correct').addEventListener('click', (e) => {
                const points = this.currentQuestion ? this.currentQuestion.value : 100;
                this.updateScore(team.id, points);
            });
            
            teamDiv.querySelector('.score-incorrect').addEventListener('click', (e) => {
                // In friendly mode, wrong answers don't deduct points
                if (this.gameState.state.config.friendlyMode) {
                    // Just show feedback without deducting
                    this.windowManager.playSound('incorrect');
                } else {
                    const points = this.currentQuestion ? -this.currentQuestion.value : -100;
                    this.updateScore(team.id, points);
                }
            });
            
            teamList.appendChild(teamDiv);
        });
    }

    renderBoardOverview() {
        const boardGrid = document.getElementById('board-grid');
        boardGrid.innerHTML = '';
        
        const { categories, questions } = this.gameState.state.board;
        const numCategories = categories.length;
        const numQuestions = questions[0]?.length || 0;
        
        // Set grid template
        boardGrid.style.gridTemplateColumns = `repeat(${numCategories}, 1fr)`;
        boardGrid.style.gridTemplateRows = `auto repeat(${numQuestions}, 1fr)`;
        
        // Render categories
        categories.forEach(category => {
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'mini-category';
            categoryDiv.textContent = category.substring(0, 10) + (category.length > 10 ? '...' : '');
            boardGrid.appendChild(categoryDiv);
        });
        
        // Render questions
        for (let row = 0; row < numQuestions; row++) {
            for (let col = 0; col < numCategories; col++) {
                const question = questions[col][row];
                const tile = document.createElement('div');
                tile.className = 'mini-question';
                
                if (question.used) {
                    tile.classList.add('used');
                }
                
                if (question.dailyDouble) {
                    tile.classList.add('daily-double');
                }
                
                if (this.currentQuestion && 
                    this.currentQuestion.categoryIndex === col && 
                    this.currentQuestion.questionIndex === row) {
                    tile.classList.add('current');
                }
                
                tile.textContent = question.dailyDouble && !question.used ? 'DD' : question.value;
                tile.dataset.category = col;
                tile.dataset.question = row;
                
                tile.addEventListener('click', () => {
                    if (!question.used) {
                        this.selectQuestion(col, row);
                    }
                });
                
                boardGrid.appendChild(tile);
            }
        }
    }

    selectQuestion(categoryIndex, questionIndex) {
        const question = this.gameState.selectQuestion(categoryIndex, questionIndex);
        
        if (question) {
            this.currentQuestion = question;
            
            // Update UI
            document.getElementById('current-category').textContent = 
                this.gameState.state.board.categories[categoryIndex];
            document.getElementById('current-value').textContent = 
                question.dailyDouble ? 'DAILY DOUBLE!' : question.value;
            document.getElementById('current-question').textContent = question.question;
            document.getElementById('current-answer').textContent = question.answer;
            
            // Enable control buttons
            document.getElementById('show-answer').disabled = false;
            document.getElementById('close-question').disabled = false;
            
            // Send to presenter
            this.windowManager.selectQuestion(categoryIndex, questionIndex);
            
            // Check for daily double
            if (question.dailyDouble) {
                this.windowManager.showDailyDouble();
            }
            
            // Update board overview
            this.renderBoardOverview();
        }
    }

    showAnswer() {
        this.windowManager.showAnswer();
        
        // Answer is already visible in controller, just highlight it
        const answerSection = document.querySelector('.answer-section');
        if (answerSection) {
            answerSection.style.background = 'rgba(255, 215, 0, 0.1)';
            setTimeout(() => {
                answerSection.style.background = 'rgba(0, 0, 0, 0.5)';
            }, 1000);
        }
    }

    closeQuestion() {
        if (this.currentQuestion) {
            this.gameState.closeCurrentQuestion();
            this.currentQuestion = null;
            
            // Reset UI
            document.getElementById('current-category').textContent = '-';
            document.getElementById('current-value').textContent = '-';
            document.getElementById('current-question').textContent = 'Select a question from the board';
            document.getElementById('current-answer').textContent = '-';
            document.getElementById('current-answer').style.display = 'none';
            
            // Disable control buttons
            document.getElementById('show-answer').disabled = true;
            document.getElementById('close-question').disabled = true;
            
            // Send to presenter
            this.windowManager.closeQuestion();
            
            // Check if game is over
            if (this.gameState.checkGameEnd()) {
                setTimeout(() => this.endGame(), 1000);
            }
            
            // Save state
            this.gameState.saveToStorage();
        }
    }

    updateScore(teamId, points) {
        this.gameState.updateTeamScore(teamId, points, 
            this.currentQuestion ? `Question: ${this.currentQuestion.value}` : 'Manual adjustment');
        
        // Send to presenter
        this.windowManager.updateScore(teamId, points);
        
        // Play sound
        this.playSound(points > 0 ? 'correct' : 'incorrect');
        
        // Save state
        this.gameState.saveToStorage();
    }

    playSound(soundType) {
        this.windowManager.playSound(soundType);
    }

    endGame() {
        // Save game to history
        this.storage.saveGameHistory(this.gameState.state);

        // Update game status first
        this.gameState.setState({ gameStatus: 'ended' });
        this.gameState.saveToStorage();

        // Save final session state
        this.sessionManager.saveSession(this.gameState.state);

        // Show winner
        const winner = this.gameState.getWinner();
        if (winner) {
            alert(`Game Over! Winner: ${winner.name} with $${winner.score}!`);
        }

        // Send to presenter
        this.windowManager.endGame();
    }

    resetGame() {
        this.gameState.resetGame();
        this.windowManager.resetGame();
        
        // Close presenter window
        if (this.presenterWindow && !this.presenterWindow.closed) {
            this.presenterWindow.close();
        }
        
        // Redirect to setup
        window.location.href = 'index.html';
    }
    
    // Keyboard support methods
    markCorrect() {
        if (this.currentQuestion) {
            const currentTeam = this.gameState.state.teams[this.currentTeamIndex];
            if (currentTeam) {
                const points = this.currentQuestion.value;
                this.updateScore(currentTeam.id, points);
                this.closeQuestion();
            }
        }
    }
    
    markIncorrect() {
        if (this.currentQuestion) {
            const currentTeam = this.gameState.state.teams[this.currentTeamIndex];
            if (currentTeam && !this.gameState.state.config.friendlyMode) {
                const points = -this.currentQuestion.value;
                this.updateScore(currentTeam.id, points);
            }
            this.nextTeam();
        }
    }
    
    nextTeam() {
        const teams = this.gameState.state.teams;
        if (teams.length > 0) {
            this.currentTeamIndex = (this.currentTeamIndex + 1) % teams.length;
            this.highlightCurrentTeam();
        }
    }
    
    previousTeam() {
        const teams = this.gameState.state.teams;
        if (teams.length > 0) {
            this.currentTeamIndex = (this.currentTeamIndex - 1 + teams.length) % teams.length;
            this.highlightCurrentTeam();
        }
    }
    
    highlightCurrentTeam() {
        // Remove previous highlights
        document.querySelectorAll('.team-card').forEach((card, index) => {
            card.classList.toggle('current-team', index === this.currentTeamIndex);
        });
        
        // Update presenter
        const currentTeam = this.gameState.state.teams[this.currentTeamIndex];
        if (currentTeam) {
            this.windowManager.sendMessage('SET_CURRENT_TEAM', { teamId: currentTeam.id });
        }
    }
    
    adjustCurrentTeamScore(points) {
        const currentTeam = this.gameState.state.teams[this.currentTeamIndex];
        if (currentTeam) {
            this.updateScore(currentTeam.id, points);
        }
    }

    // Confirmation modal methods
    showConfirmModal(title, message, onConfirm) {
        document.getElementById('confirm-title').textContent = title;
        document.getElementById('confirm-message').textContent = message;
        document.getElementById('confirm-modal').style.display = 'flex';
        this.pendingConfirmAction = onConfirm;
    }

    hideConfirmModal() {
        document.getElementById('confirm-modal').style.display = 'none';
        this.pendingConfirmAction = null;
    }

    // Theme song toggle
    toggleThemeSong() {
        const button = document.getElementById('play-theme');
        const btnText = document.getElementById('theme-btn-text');

        if (this.isThemePlaying) {
            // Stop theme
            this.windowManager.sendMessage('STOP_SOUND', { soundType: 'theme' });
            btnText.textContent = 'Play Theme Music';
            button.classList.remove('theme-playing');
            this.isThemePlaying = false;
        } else {
            // Play theme
            this.playSound('theme');
            btnText.textContent = 'Stop Theme Music';
            button.classList.add('theme-playing');
            this.isThemePlaying = true;
        }
    }

    // Reset game progress (preserves teams and config)
    resetGameProgress() {
        // Reset all team scores to 0
        this.gameState.state.teams.forEach(team => {
            team.score = 0;
        });

        // Mark all questions as unused
        this.gameState.state.board.questions.forEach(category => {
            category.forEach(question => {
                question.used = false;
            });
        });

        // Reset current question
        this.currentQuestion = null;
        document.getElementById('current-category').textContent = '-';
        document.getElementById('current-value').textContent = '-';
        document.getElementById('current-question').textContent = 'Select a question from the board';
        document.getElementById('current-answer').textContent = '-';
        document.getElementById('show-answer').disabled = true;
        document.getElementById('close-question').disabled = true;

        // Update game status
        this.gameState.setState({ gameStatus: 'playing' });

        // Save and sync
        this.gameState.saveToStorage();
        this.renderTeams();
        this.renderBoardOverview();

        // Sync with presenter
        if (this.presenterWindow && !this.presenterWindow.closed) {
            this.windowManager.syncState(this.gameState.state);
        }
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new ControllerManager();
});