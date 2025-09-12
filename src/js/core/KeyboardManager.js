export class KeyboardManager {
    constructor() {
        this.shortcuts = new Map();
        this.enabled = true;
        this.setupDefaultShortcuts();
    }
    
    setupDefaultShortcuts() {
        // Navigation shortcuts
        this.register('ArrowUp', 'Navigate up', () => this.navigate('up'));
        this.register('ArrowDown', 'Navigate down', () => this.navigate('down'));
        this.register('ArrowLeft', 'Navigate left', () => this.navigate('left'));
        this.register('ArrowRight', 'Navigate right', () => this.navigate('right'));
        this.register('Enter', 'Select current item', () => this.select());
        this.register(' ', 'Select current item (Space)', () => this.select());
        
        // Game control shortcuts
        this.register('Escape', 'Close modal/Cancel', () => this.escape());
        this.register('a', 'Show answer', () => this.showAnswer());
        this.register('c', 'Mark correct', () => this.markCorrect());
        this.register('x', 'Mark incorrect', () => this.markIncorrect());
        this.register('n', 'Next team', () => this.nextTeam());
        this.register('p', 'Previous team', () => this.previousTeam());
        
        // Score adjustments (with Shift modifier)
        this.register('Shift+Plus', 'Add points to current team', () => this.adjustScore(100));
        this.register('Shift+Minus', 'Subtract points from current team', () => this.adjustScore(-100));
        
        // Sound control
        this.register('m', 'Toggle mute', () => this.toggleMute());
        
        // Help
        this.register('?', 'Show keyboard shortcuts', () => this.showHelp());
        this.register('h', 'Show keyboard shortcuts', () => this.showHelp());
    }
    
    register(key, description, callback) {
        this.shortcuts.set(key, { description, callback });
    }
    
    unregister(key) {
        this.shortcuts.delete(key);
    }
    
    init(context) {
        this.context = context;
        
        document.addEventListener('keydown', (e) => {
            if (!this.enabled) return;
            
            // Don't handle shortcuts when typing in input fields
            if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') {
                return;
            }
            
            // Build key string
            let key = '';
            if (e.shiftKey && e.key !== 'Shift') key += 'Shift+';
            if (e.ctrlKey && e.key !== 'Control') key += 'Ctrl+';
            if (e.altKey && e.key !== 'Alt') key += 'Alt+';
            if (e.metaKey && e.key !== 'Meta') key += 'Meta+';
            
            // Handle special keys
            if (e.key === '+') key += 'Plus';
            else if (e.key === '-') key += 'Minus';
            else key += e.key;
            
            const shortcut = this.shortcuts.get(key);
            if (shortcut) {
                e.preventDefault();
                shortcut.callback.call(this);
            }
        });
    }
    
    navigate(direction) {
        if (!this.context) return;
        
        // For presenter view - navigate question tiles
        if (this.context.navigateBoard) {
            this.context.navigateBoard(direction);
        }
    }
    
    select() {
        if (!this.context) return;
        
        // Select current tile or button
        if (this.context.selectCurrent) {
            this.context.selectCurrent();
        }
    }
    
    escape() {
        if (!this.context) return;
        
        // Close any open modals
        if (this.context.closeQuestion) {
            this.context.closeQuestion();
        }
    }
    
    showAnswer() {
        if (!this.context) return;
        
        if (this.context.showAnswer) {
            this.context.showAnswer();
        }
    }
    
    markCorrect() {
        if (!this.context) return;
        
        if (this.context.markCorrect) {
            this.context.markCorrect();
        }
    }
    
    markIncorrect() {
        if (!this.context) return;
        
        if (this.context.markIncorrect) {
            this.context.markIncorrect();
        }
    }
    
    nextTeam() {
        if (!this.context) return;
        
        if (this.context.nextTeam) {
            this.context.nextTeam();
        }
    }
    
    previousTeam() {
        if (!this.context) return;
        
        if (this.context.previousTeam) {
            this.context.previousTeam();
        }
    }
    
    adjustScore(points) {
        if (!this.context) return;
        
        if (this.context.adjustCurrentTeamScore) {
            this.context.adjustCurrentTeamScore(points);
        }
    }
    
    toggleMute() {
        if (!this.context) return;
        
        if (this.context.audioManager) {
            const enabled = this.context.audioManager.toggle();
            console.log(`Sound ${enabled ? 'enabled' : 'muted'}`);
        }
    }
    
    showHelp() {
        const helpModal = document.createElement('div');
        helpModal.style.cssText = `
            position: fixed;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: var(--dark-blue);
            border: 3px solid var(--gold);
            border-radius: 10px;
            padding: 30px;
            max-width: 600px;
            max-height: 80vh;
            overflow-y: auto;
            z-index: 10000;
            color: var(--white);
            box-shadow: 0 10px 50px rgba(0, 0, 0, 0.5);
        `;
        
        let helpHTML = '<h2 style="color: var(--gold); margin-bottom: 20px;">Keyboard Shortcuts</h2>';
        helpHTML += '<table style="width: 100%; border-collapse: collapse;">';
        
        this.shortcuts.forEach((shortcut, key) => {
            helpHTML += `
                <tr style="border-bottom: 1px solid rgba(255, 215, 0, 0.2);">
                    <td style="padding: 8px; color: var(--gold); font-weight: bold;">${key}</td>
                    <td style="padding: 8px;">${shortcut.description}</td>
                </tr>
            `;
        });
        
        helpHTML += '</table>';
        helpHTML += '<p style="margin-top: 20px; text-align: center; color: rgba(255, 255, 255, 0.7);">Press ESC to close</p>';
        
        helpModal.innerHTML = helpHTML;
        document.body.appendChild(helpModal);
        
        const closeHelp = () => {
            helpModal.remove();
            document.removeEventListener('keydown', handleEsc);
        };
        
        const handleEsc = (e) => {
            if (e.key === 'Escape') {
                closeHelp();
            }
        };
        
        document.addEventListener('keydown', handleEsc);
        helpModal.addEventListener('click', closeHelp);
    }
    
    enable() {
        this.enabled = true;
    }
    
    disable() {
        this.enabled = false;
    }
}