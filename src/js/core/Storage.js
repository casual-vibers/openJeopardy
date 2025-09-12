export class Storage {
    constructor(prefix = 'openJeopardy') {
        this.prefix = prefix;
        this.cache = new Map();
    }

    getKey(key) {
        return `${this.prefix}_${key}`;
    }

    set(key, value) {
        const fullKey = this.getKey(key);
        try {
            const serialized = JSON.stringify(value);
            localStorage.setItem(fullKey, serialized);
            this.cache.set(fullKey, value);
            return true;
        } catch (e) {
            console.error(`Failed to save ${key}:`, e);
            return false;
        }
    }

    get(key, defaultValue = null) {
        const fullKey = this.getKey(key);
        
        if (this.cache.has(fullKey)) {
            return this.cache.get(fullKey);
        }

        try {
            const item = localStorage.getItem(fullKey);
            if (item === null) {
                return defaultValue;
            }
            const value = JSON.parse(item);
            this.cache.set(fullKey, value);
            return value;
        } catch (e) {
            console.error(`Failed to load ${key}:`, e);
            return defaultValue;
        }
    }

    remove(key) {
        const fullKey = this.getKey(key);
        try {
            localStorage.removeItem(fullKey);
            this.cache.delete(fullKey);
            return true;
        } catch (e) {
            console.error(`Failed to remove ${key}:`, e);
            return false;
        }
    }

    clear() {
        try {
            const keys = Object.keys(localStorage);
            keys.forEach(key => {
                if (key.startsWith(this.prefix)) {
                    localStorage.removeItem(key);
                }
            });
            this.cache.clear();
            return true;
        } catch (e) {
            console.error('Failed to clear storage:', e);
            return false;
        }
    }

    exists(key) {
        const fullKey = this.getKey(key);
        return localStorage.getItem(fullKey) !== null;
    }

    getSize() {
        let size = 0;
        const keys = Object.keys(localStorage);
        keys.forEach(key => {
            if (key.startsWith(this.prefix)) {
                size += localStorage.getItem(key).length;
            }
        });
        return size;
    }

    async saveFile(key, file) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const data = {
                    name: file.name,
                    type: file.type,
                    size: file.size,
                    lastModified: file.lastModified,
                    data: e.target.result
                };
                const success = this.set(key, data);
                if (success) {
                    resolve(data);
                } else {
                    reject(new Error('Failed to save file'));
                }
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    }

    getFile(key) {
        const data = this.get(key);
        if (data && data.data) {
            return data;
        }
        return null;
    }

    saveGameHistory(gameState) {
        const history = this.get('gameHistory', []);
        const summary = {
            id: gameState.sessionId,
            date: new Date().toISOString(),
            teams: gameState.teams.map(t => ({
                name: t.name,
                score: t.score
            })),
            winner: gameState.teams.reduce((max, team) => 
                !max || team.score > max.score ? team : max, null
            ),
            questionsAnswered: gameState.board.questions.flat().filter(q => q.used).length,
            totalQuestions: gameState.board.questions.flat().length
        };
        
        history.unshift(summary);
        if (history.length > 100) {
            history.pop();
        }
        
        return this.set('gameHistory', history);
    }

    getGameHistory() {
        return this.get('gameHistory', []);
    }

    saveCustomAsset(type, file) {
        const key = `customAsset_${type}`;
        return this.saveFile(key, file);
    }

    getCustomAsset(type) {
        const key = `customAsset_${type}`;
        return this.getFile(key);
    }

    saveQuestionSet(name, questions) {
        const sets = this.get('questionSets', {});
        sets[name] = {
            name,
            created: new Date().toISOString(),
            questions
        };
        return this.set('questionSets', sets);
    }

    getQuestionSets() {
        return this.get('questionSets', {});
    }

    deleteQuestionSet(name) {
        const sets = this.get('questionSets', {});
        delete sets[name];
        return this.set('questionSets', sets);
    }
}