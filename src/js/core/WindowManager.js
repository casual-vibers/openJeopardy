export class WindowManager {
    constructor(role = 'controller') {
        this.role = role; // 'controller' or 'presenter'
        this.targetWindow = null;
        this.messageHandlers = new Map();
        this.isConnected = false;
        
        this.setupMessageListener();
    }

    setupMessageListener() {
        window.addEventListener('message', (event) => {
            if (event.origin !== window.location.origin) {
                console.warn('Ignoring message from unknown origin:', event.origin);
                return;
            }

            const { type, payload, timestamp } = event.data;
            
            if (type === 'PING') {
                this.handlePing(event.source);
                return;
            }

            if (type === 'PONG') {
                this.handlePong();
                return;
            }

            const handler = this.messageHandlers.get(type);
            if (handler) {
                handler(payload, timestamp);
            } else {
                console.warn('No handler for message type:', type);
            }
        });
    }

    openPresenterWindow() {
        if (this.role !== 'controller') {
            console.error('Only controller can open presenter window');
            return null;
        }

        const width = 1200;
        const height = 800;
        const left = (screen.width - width) / 2;
        const top = (screen.height - height) / 2;

        this.targetWindow = window.open(
            'presenter.html',
            'OpenJeopardy_Presenter',
            `width=${width},height=${height},left=${left},top=${top},resizable=yes`
        );

        if (this.targetWindow) {
            this.startHeartbeat();
        }

        return this.targetWindow;
    }

    connectToController() {
        if (this.role !== 'presenter') {
            console.error('Only presenter can connect to controller');
            return;
        }

        if (window.opener) {
            this.targetWindow = window.opener;
            this.sendMessage('PING', {});
            this.startHeartbeat();
        } else {
            console.error('No opener window found');
        }
    }

    sendMessage(type, payload) {
        if (!this.targetWindow) {
            console.error('No target window to send message to');
            return false;
        }

        try {
            this.targetWindow.postMessage({
                type,
                payload,
                timestamp: Date.now()
            }, window.location.origin);
            return true;
        } catch (e) {
            console.error('Failed to send message:', e);
            this.isConnected = false;
            return false;
        }
    }

    on(messageType, handler) {
        this.messageHandlers.set(messageType, handler);
    }

    off(messageType) {
        this.messageHandlers.delete(messageType);
    }

    handlePing(source) {
        this.targetWindow = source;
        this.isConnected = true;
        this.sendMessage('PONG', {});
        
        const handler = this.messageHandlers.get('CONNECTION_ESTABLISHED');
        if (handler) {
            handler();
        }
    }

    handlePong() {
        this.isConnected = true;
        
        const handler = this.messageHandlers.get('CONNECTION_ESTABLISHED');
        if (handler) {
            handler();
        }
    }

    startHeartbeat() {
        setInterval(() => {
            if (this.targetWindow && !this.targetWindow.closed) {
                this.sendMessage('HEARTBEAT', { timestamp: Date.now() });
            } else {
                this.isConnected = false;
                this.targetWindow = null;
                
                const handler = this.messageHandlers.get('CONNECTION_LOST');
                if (handler) {
                    handler();
                }
            }
        }, 5000);
    }

    syncState(state) {
        return this.sendMessage('STATE_SYNC', state);
    }

    requestStateSync() {
        return this.sendMessage('REQUEST_STATE', {});
    }

    selectQuestion(categoryIndex, questionIndex) {
        return this.sendMessage('SELECT_QUESTION', { categoryIndex, questionIndex });
    }

    showAnswer() {
        return this.sendMessage('SHOW_ANSWER', {});
    }

    closeQuestion() {
        return this.sendMessage('CLOSE_QUESTION', {});
    }

    updateScore(teamId, points) {
        return this.sendMessage('UPDATE_SCORE', { teamId, points });
    }

    playSound(soundType) {
        return this.sendMessage('PLAY_SOUND', { soundType });
    }

    showDailyDouble() {
        return this.sendMessage('SHOW_DAILY_DOUBLE', {});
    }

    endGame() {
        return this.sendMessage('END_GAME', {});
    }

    resetGame() {
        return this.sendMessage('RESET_GAME', {});
    }

    isPresenterConnected() {
        return this.isConnected && this.targetWindow && !this.targetWindow.closed;
    }

    closePresenter() {
        if (this.targetWindow && !this.targetWindow.closed) {
            this.targetWindow.close();
            this.targetWindow = null;
            this.isConnected = false;
        }
    }
}