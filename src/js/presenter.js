import { GameState } from './core/GameState.js';
import { WindowManager } from './core/WindowManager.js';
import { Storage } from './core/Storage.js';
import { ThemeManager } from './core/ThemeManager.js';
import { AudioManager } from './core/AudioManager.js';

class PresenterManager {
    constructor() {
        this.gameState = new GameState();
        this.windowManager = new WindowManager('presenter');
        this.storage = new Storage();
        this.themeManager = new ThemeManager();
        this.audioManager = new AudioManager();
        this.currentModal = null;
        
        this.init();
    }

    async init() {
        // Load game state from storage
        if (!this.gameState.loadFromStorage()) {
            console.error('No game state found');
            this.showError('No game found. Please start from setup.');
            return;
        }
        
        // Apply saved theme
        await this.themeManager.init();
        if (this.gameState.state.config.theme) {
            this.themeManager.applyTheme(this.gameState.state.config.theme);
        }
        
        this.setupWindowCommunication();
        this.setupModalEvents();
        this.renderBoard();
        this.renderScoreboard();
        this.loadCustomAssets();
        
        // Connect to controller
        this.windowManager.connectToController();
    }

    setupModalEvents() {
        const closeBtn = document.getElementById('close-modal');
        if (closeBtn) {
            closeBtn.addEventListener('click', () => {
                this.closeQuestion();
            });
        }
        
        // Also close on ESC key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && this.currentModal === 'question') {
                this.closeQuestion();
            }
        });
    }

    setupWindowCommunication() {
        // Connection events
        this.windowManager.on('CONNECTION_ESTABLISHED', () => {
            console.log('Connected to controller');
            this.windowManager.requestStateSync();
        });
        
        this.windowManager.on('CONNECTION_LOST', () => {
            console.log('Lost connection to controller');
        });
        
        // Game events
        this.windowManager.on('STATE_SYNC', (state) => {
            this.gameState.importState(JSON.stringify(state));
            this.renderBoard();
            this.renderScoreboard();
        });
        
        this.windowManager.on('SELECT_QUESTION', ({ categoryIndex, questionIndex }) => {
            this.showQuestion(categoryIndex, questionIndex);
        });
        
        this.windowManager.on('SHOW_ANSWER', () => {
            this.showAnswer();
        });
        
        this.windowManager.on('CLOSE_QUESTION', () => {
            this.closeQuestion();
        });
        
        this.windowManager.on('UPDATE_SCORE', ({ teamId, points }) => {
            this.gameState.updateTeamScore(teamId, points);
            this.renderScoreboard();
            this.gameState.saveToStorage();
            
            // Show visual feedback
            if (points > 0) {
                this.showFeedback('correct');
            } else {
                this.showFeedback('incorrect');
            }
        });
        
        this.windowManager.on('PLAY_SOUND', ({ soundType }) => {
            this.playSound(soundType);
        });
        
        this.windowManager.on('SHOW_DAILY_DOUBLE', () => {
            this.showDailyDouble();
        });
        
        this.windowManager.on('END_GAME', () => {
            this.endGame();
        });
        
        this.windowManager.on('RESET_GAME', () => {
            this.resetGame();
        });
    }

    renderBoard() {
        const board = document.getElementById('game-board');
        board.innerHTML = '';
        
        const { categories, questions } = this.gameState.state.board;
        const numCategories = categories.length;
        const numQuestions = questions[0]?.length || 0;
        
        // Set grid template
        board.style.gridTemplateColumns = `repeat(${numCategories}, 1fr)`;
        board.style.gridTemplateRows = `auto repeat(${numQuestions}, 1fr)`;
        
        // Render categories
        categories.forEach((category, catIndex) => {
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'category-header';
            categoryDiv.textContent = category;
            board.appendChild(categoryDiv);
        });
        
        // Render questions
        for (let row = 0; row < numQuestions; row++) {
            for (let col = 0; col < numCategories; col++) {
                const question = questions[col][row];
                const tile = document.createElement('div');
                tile.className = 'question-tile';
                
                if (question.used) {
                    tile.classList.add('used');
                }
                
                if (question.dailyDouble && !question.used) {
                    tile.classList.add('daily-double');
                }
                
                tile.textContent = question.value;
                tile.dataset.category = col;
                tile.dataset.question = row;
                
                tile.addEventListener('click', () => {
                    if (!question.used) {
                        // Show question directly when clicked on presenter
                        this.showQuestion(col, row);
                        // Also notify controller
                        this.windowManager.sendMessage('QUESTION_SELECTED', {
                            categoryIndex: col,
                            questionIndex: row
                        });
                    }
                });
                
                board.appendChild(tile);
            }
        }
    }

    renderScoreboard() {
        const scoreboard = document.getElementById('scoreboard');
        scoreboard.innerHTML = '';
        
        const teams = this.gameState.state.teams;
        teams.forEach(team => {
            const teamDiv = document.createElement('div');
            teamDiv.className = 'team-score';
            if (team.id === this.gameState.state.currentTeam) {
                teamDiv.classList.add('current-team');
            }
            
            teamDiv.innerHTML = `
                <div class="team-name">${team.name}</div>
                <div class="team-points">${team.score}</div>
            `;
            
            scoreboard.appendChild(teamDiv);
        });
    }

    showQuestion(categoryIndex, questionIndex) {
        const question = this.gameState.state.board.questions[categoryIndex][questionIndex];
        
        if (question.dailyDouble) {
            this.showDailyDouble(() => {
                this.displayQuestion(question);
            });
        } else {
            this.displayQuestion(question);
        }
    }

    displayQuestion(question) {
        const modal = document.getElementById('question-modal');
        const valueText = document.getElementById('modal-value');
        const questionText = document.getElementById('question-text');
        const answerText = document.getElementById('question-answer');
        
        valueText.textContent = `$${question.value}`;
        questionText.textContent = question.question;
        answerText.textContent = question.answer;
        answerText.style.display = 'none';
        
        modal.style.display = 'flex';
        this.currentModal = 'question';
    }

    showAnswer() {
        const answerText = document.getElementById('question-answer');
        if (answerText) {
            answerText.style.display = 'block';
        }
    }

    closeQuestion() {
        const modal = document.getElementById('question-modal');
        modal.style.display = 'none';
        this.currentModal = null;
        
        // Update board to show used question
        this.renderBoard();
    }

    showDailyDouble(callback) {
        const modal = document.getElementById('daily-double-modal');
        modal.style.display = 'flex';
        
        this.playSound('dailyDouble');
        
        setTimeout(() => {
            modal.style.display = 'none';
            if (callback) callback();
        }, 3000);
    }

    playSound(soundType) {
        let audioElement;
        
        switch(soundType) {
            case 'correct':
                audioElement = document.getElementById('sound-correct');
                break;
            case 'incorrect':
                audioElement = document.getElementById('sound-incorrect');
                break;
            case 'dailyDouble':
                audioElement = document.getElementById('sound-daily-double');
                break;
            case 'theme':
                audioElement = document.getElementById('sound-theme');
                break;
        }
        
        if (audioElement) {
            // Check if custom sound is loaded
            if (!audioElement.src) {
                const customSound = this.gameState.state.config.sounds[soundType];
                if (customSound) {
                    audioElement.src = customSound;
                } else {
                    // Use default sound if available
                    this.loadDefaultSound(soundType, audioElement);
                }
            }
            
            audioElement.play().catch(e => {
                console.log('Could not play sound:', e);
            });
        }
    }

    loadDefaultSound(soundType, audioElement) {
        // Default sound URLs (you would replace these with actual sound files)
        const defaultSounds = {
            correct: 'assets/sounds/correct.mp3',
            incorrect: 'assets/sounds/incorrect.mp3',
            dailyDouble: 'assets/sounds/daily-double.mp3',
            theme: 'assets/sounds/theme.mp3'
        };
        
        if (defaultSounds[soundType]) {
            audioElement.src = defaultSounds[soundType];
        }
    }

    loadCustomAssets() {
        // Load background image
        const background = this.gameState.state.config.background;
        if (background) {
            const container = document.querySelector('.game-container');
            container.style.backgroundImage = `url(${background})`;
        }
        
        // Load custom sounds
        const sounds = this.gameState.state.config.sounds;
        Object.keys(sounds).forEach(soundType => {
            if (sounds[soundType]) {
                const audioElement = document.getElementById(`sound-${soundType.replace(/([A-Z])/g, '-$1').toLowerCase()}`);
                if (audioElement) {
                    audioElement.src = sounds[soundType];
                }
            }
        });
    }

    endGame() {
        const winner = this.gameState.getWinner();
        if (winner) {
            const modal = document.getElementById('question-modal');
            const questionText = document.getElementById('question-text');
            const answerText = document.getElementById('question-answer');
            
            questionText.textContent = 'Game Over!';
            answerText.textContent = `Winner: ${winner.name} with $${winner.score}!`;
            answerText.style.display = 'block';
            
            modal.style.display = 'flex';
            
            // Add confetti or celebration effect here
            this.celebrate();
        }
    }

    showFeedback(type) {
        const overlay = document.getElementById('feedback-overlay');
        const content = document.getElementById('feedback-content');
        
        if (type === 'correct') {
            content.innerHTML = '✅';
            this.createConfetti();
        } else {
            content.innerHTML = '❌';
        }
        
        overlay.style.display = 'flex';
        
        setTimeout(() => {
            overlay.style.display = 'none';
        }, 1500);
    }

    createConfetti() {
        const colors = ['#FFD700', '#FF69B4', '#00CED1', '#98FB98', '#DDA0DD'];
        for (let i = 0; i < 50; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.background = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.animationDelay = Math.random() * 0.5 + 's';
                document.body.appendChild(confetti);
                
                setTimeout(() => confetti.remove(), 3000);
            }, i * 30);
        }
    }

    celebrate() {
        // Simple celebration animation
        this.createConfetti();
        document.body.style.animation = 'pulse 0.5s 5';
        setTimeout(() => {
            document.body.style.animation = '';
        }, 2500);
    }

    resetGame() {
        this.gameState.resetGame();
        window.location.href = 'index.html';
    }

    showError(message) {
        const board = document.getElementById('game-board');
        board.innerHTML = `
            <div style="grid-column: 1 / -1; text-align: center; padding: 40px; color: var(--gold);">
                <h2>${message}</h2>
                <button onclick="window.location.href='index.html'" class="btn-primary" style="margin-top: 20px;">
                    Go to Setup
                </button>
            </div>
        `;
    }
}

// Initialize when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    new PresenterManager();
});