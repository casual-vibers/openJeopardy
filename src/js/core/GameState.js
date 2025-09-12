export class GameState {
    constructor() {
        this.state = this.getInitialState();
        this.listeners = [];
    }

    getInitialState() {
        return {
            config: {
                categories: 6,
                questionsPerCategory: 5,
                baseScore: 200,
                background: null,
                sounds: {
                    correct: null,
                    incorrect: null,
                    theme: null,
                    dailyDouble: null
                }
            },
            teams: [],
            board: {
                categories: [],
                questions: []
            },
            currentQuestion: null,
            currentTeam: null,
            gameStatus: 'setup', // setup, active, paused, ended
            sessionId: this.generateSessionId()
        };
    }

    generateSessionId() {
        return 'game_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    }

    setState(updates) {
        const oldState = { ...this.state };
        this.state = { ...this.state, ...updates };
        this.notifyListeners(oldState, this.state);
        this.saveToStorage();
    }

    updateConfig(config) {
        this.setState({
            config: { ...this.state.config, ...config }
        });
    }

    addTeam(name) {
        const team = {
            id: 'team_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
            name: name,
            score: 0,
            history: []
        };
        this.setState({
            teams: [...this.state.teams, team]
        });
        return team;
    }

    removeTeam(teamId) {
        this.setState({
            teams: this.state.teams.filter(t => t.id !== teamId)
        });
    }

    updateTeamScore(teamId, points, reason = '') {
        const teams = this.state.teams.map(team => {
            if (team.id === teamId) {
                return {
                    ...team,
                    score: team.score + points,
                    history: [...team.history, {
                        points,
                        reason,
                        timestamp: Date.now()
                    }]
                };
            }
            return team;
        });
        this.setState({ teams });
    }

    initializeBoard(categories, questions) {
        const board = {
            categories: categories,
            questions: questions.map((categoryQuestions, categoryIndex) => 
                categoryQuestions.map((q, questionIndex) => ({
                    ...q,
                    id: `q_${categoryIndex}_${questionIndex}`,
                    categoryIndex,
                    questionIndex,
                    value: q.value || this.state.config.baseScore * (questionIndex + 1),
                    used: false,
                    dailyDouble: q.dailyDouble || false
                }))
            )
        };
        this.setState({ board, gameStatus: 'active' });
    }

    selectQuestion(categoryIndex, questionIndex) {
        const question = this.state.board.questions[categoryIndex][questionIndex];
        if (question && !question.used) {
            this.setState({ currentQuestion: question });
            return question;
        }
        return null;
    }

    markQuestionUsed(categoryIndex, questionIndex) {
        const questions = [...this.state.board.questions];
        questions[categoryIndex][questionIndex].used = true;
        this.setState({
            board: { ...this.state.board, questions },
            currentQuestion: null
        });
    }

    closeCurrentQuestion() {
        if (this.state.currentQuestion) {
            this.markQuestionUsed(
                this.state.currentQuestion.categoryIndex,
                this.state.currentQuestion.questionIndex
            );
        }
    }

    checkGameEnd() {
        const allUsed = this.state.board.questions.every(category =>
            category.every(q => q.used)
        );
        if (allUsed) {
            this.setState({ gameStatus: 'ended' });
            return true;
        }
        return false;
    }

    getWinner() {
        if (this.state.teams.length === 0) return null;
        return this.state.teams.reduce((max, team) => 
            team.score > max.score ? team : max
        );
    }

    resetGame() {
        this.state = this.getInitialState();
        this.saveToStorage();
        this.notifyListeners(null, this.state);
    }

    subscribe(listener) {
        this.listeners.push(listener);
        return () => {
            this.listeners = this.listeners.filter(l => l !== listener);
        };
    }

    notifyListeners(oldState, newState) {
        this.listeners.forEach(listener => listener(oldState, newState));
    }

    saveToStorage() {
        try {
            localStorage.setItem('openJeopardy_gameState', JSON.stringify(this.state));
        } catch (e) {
            console.error('Failed to save game state:', e);
        }
    }

    loadFromStorage() {
        try {
            const saved = localStorage.getItem('openJeopardy_gameState');
            if (saved) {
                this.state = JSON.parse(saved);
                this.notifyListeners(null, this.state);
                return true;
            }
        } catch (e) {
            console.error('Failed to load game state:', e);
        }
        return false;
    }

    exportState() {
        return JSON.stringify(this.state, null, 2);
    }

    importState(stateJson) {
        try {
            const newState = JSON.parse(stateJson);
            this.state = newState;
            this.saveToStorage();
            this.notifyListeners(null, this.state);
            return true;
        } catch (e) {
            console.error('Failed to import state:', e);
            return false;
        }
    }
}