import { GameState } from './core/GameState.js';
import { WindowManager } from './core/WindowManager.js';
import { Storage } from './core/Storage.js';
import { ThemeManager } from './core/ThemeManager.js';
import { AudioManager } from './core/AudioManager.js';
import { TextDirection } from './core/TextDirection.js';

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

            // Get feedback delay from config (defaults to 0)
            const config = this.gameState.state.config;
            const correctDelay = (config.correctFeedbackDelay || 0) * 1000; // Convert to ms
            const incorrectDelay = (config.incorrectFeedbackDelay || 0) * 1000;

            // Play audio immediately, delay visual feedback for dramatic effect
            if (points > 0) {
                this.audioManager.playCorrect();
                setTimeout(() => this.showFeedback('correct'), correctDelay);
            } else {
                this.audioManager.playIncorrect();
                setTimeout(() => this.showFeedback('incorrect'), incorrectDelay);
            }
        });
        
        this.windowManager.on('PLAY_SOUND', ({ soundType }) => {
            this.playSound(soundType);
        });

        this.windowManager.on('STOP_SOUND', ({ soundType }) => {
            this.audioManager.stop(soundType);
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
        
        // Update game title if available
        if (this.gameState.state.config.gameTitle) {
            const titleElement = document.getElementById('game-title');
            if (titleElement) {
                titleElement.textContent = this.gameState.state.config.gameTitle;
                // Apply text direction for RTL/CJK support on title
                TextDirection.applyDirection(titleElement, this.gameState.state.config.gameTitle);
            }
        }
        
        const { categories, questions } = this.gameState.state.board;
        const numCategories = categories.length;
        const numQuestions = questions[0]?.length || 0;
        
        // Set grid template
        board.style.gridTemplateColumns = `repeat(${numCategories}, 1fr)`;
        board.style.gridTemplateRows = `auto repeat(${numQuestions}, 1fr)`;
        
        // Render categories with RTL/CJK support
        categories.forEach((category, catIndex) => {
            const categoryDiv = document.createElement('div');
            categoryDiv.className = 'category-header';
            categoryDiv.textContent = category;
            // Apply text direction based on content
            TextDirection.applyDirection(categoryDiv, category);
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

            const nameDiv = document.createElement('div');
            nameDiv.className = 'team-name';
            nameDiv.textContent = team.name;
            TextDirection.applyDirection(nameDiv, team.name);

            const pointsDiv = document.createElement('div');
            pointsDiv.className = 'team-points';
            pointsDiv.textContent = team.score;

            teamDiv.appendChild(nameDiv);
            teamDiv.appendChild(pointsDiv);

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

        // Apply text direction for RTL/CJK support
        TextDirection.applyDirection(questionText, question.question);
        TextDirection.applyDirection(answerText, question.answer);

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
        
        this.audioManager.playDailyDouble();
        
        setTimeout(() => {
            modal.style.display = 'none';
            if (callback) callback();
        }, 3000);
    }

    playSound(soundType) {
        // Use the AudioManager to play sounds
        this.audioManager.play(soundType);
    }

    loadCustomAssets() {
        // Load background image
        const background = this.gameState.state.config.background;
        if (background) {
            const container = document.querySelector('.game-container');
            container.style.backgroundImage = `url(${background})`;
            container.style.backgroundSize = 'cover';
            container.style.backgroundPosition = 'center';
            container.style.backgroundRepeat = 'no-repeat';
            // Add class to indicate background is present
            document.body.classList.add('has-background');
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
            // Play winner sound
            this.audioManager.playWinner();
            
            // Show winner modal with enhanced styling
            const modal = document.getElementById('question-modal');
            const valueText = document.getElementById('modal-value');
            const questionText = document.getElementById('question-text');
            const answerText = document.getElementById('question-answer');
            
            valueText.textContent = 'GAME OVER!';
            valueText.style.fontSize = '60px';
            valueText.style.color = '#FFD700';
            
            questionText.textContent = 'WINNER!';
            questionText.style.fontSize = '72px';
            questionText.style.color = '#FFFFFF';
            
            answerText.textContent = `${winner.name} with $${winner.score}!`;
            answerText.style.display = 'block';
            answerText.style.fontSize = '64px';
            answerText.style.color = '#FFD700';
            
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
        // Enhanced celebration with multiple effects
        const confettiCount = 200;
        const colors = ['#FFD700', '#FFB347', '#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#FD79A8'];
        
        // Create massive confetti burst
        for (let i = 0; i < confettiCount; i++) {
            setTimeout(() => {
                const confetti = document.createElement('div');
                confetti.className = 'confetti';
                confetti.style.left = Math.random() * 100 + '%';
                confetti.style.backgroundColor = colors[Math.floor(Math.random() * colors.length)];
                confetti.style.width = (Math.random() * 15 + 5) + 'px';
                confetti.style.height = (Math.random() * 15 + 5) + 'px';
                confetti.style.animationDelay = Math.random() * 0.5 + 's';
                confetti.style.animationDuration = (Math.random() * 3 + 3) + 's';
                confetti.style.transform = `rotate(${Math.random() * 360}deg)`;
                document.body.appendChild(confetti);
                
                setTimeout(() => confetti.remove(), 6000);
            }, Math.random() * 3000);
        }
        
        // Add pulsing animation to the board
        document.body.style.animation = 'pulse 0.5s 10';
        setTimeout(() => {
            document.body.style.animation = '';
        }, 5000);
        
        // Create sparkle effects
        this.createSparkles();
    }
    
    createSparkles() {
        const sparkleCount = 30;
        
        for (let i = 0; i < sparkleCount; i++) {
            setTimeout(() => {
                const sparkle = document.createElement('div');
                sparkle.style.position = 'fixed';
                sparkle.style.left = Math.random() * 100 + '%';
                sparkle.style.top = Math.random() * 100 + '%';
                sparkle.style.width = '4px';
                sparkle.style.height = '4px';
                sparkle.style.backgroundColor = '#FFD700';
                sparkle.style.borderRadius = '50%';
                sparkle.style.boxShadow = '0 0 10px 5px rgba(255, 215, 0, 0.8)';
                sparkle.style.animation = 'twinkle 1s ease-out forwards';
                sparkle.style.zIndex = '10000';
                document.body.appendChild(sparkle);
                
                setTimeout(() => sparkle.remove(), 1000);
            }, i * 100);
        }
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