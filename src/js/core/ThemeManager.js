export class ThemeManager {
    constructor() {
        this.currentTheme = 'classic';
        this.themes = {};
        this.customThemes = {};
        this.init();
    }

    async init() {
        await this.loadDefaultThemes();
        this.loadCustomThemes();
        this.loadSavedTheme();
    }

    async loadDefaultThemes() {
        try {
            const response = await fetch('/data/themes.json');
            const data = await response.json();
            this.themes = data.themes;
        } catch (error) {
            console.error('Failed to load default themes:', error);
            // Fallback to classic theme
            this.themes = {
                classic: this.getClassicTheme()
            };
        }
    }

    getClassicTheme() {
        return {
            name: "Classic Jeopardy",
            description: "The traditional blue and gold theme",
            colors: {
                primaryBlue: "#060CE9",
                darkBlue: "#030A5C",
                gold: "#FFD700",
                white: "#FFFFFF",
                black: "#000000",
                gray: "#808080",
                lightGray: "#E0E0E0",
                success: "#4CAF50",
                danger: "#F44336",
                shadow: "rgba(0, 0, 0, 0.3)",
                embossLight: "rgba(255, 255, 255, 0.5)",
                embossDark: "rgba(0, 0, 0, 0.5)",
                backgroundGradientStart: "rgba(3, 10, 92, 0.9)",
                backgroundGradientEnd: "rgba(6, 12, 233, 0.9)"
            }
        };
    }

    loadCustomThemes() {
        try {
            const saved = localStorage.getItem('openJeopardy_customThemes');
            if (saved) {
                this.customThemes = JSON.parse(saved);
            }
        } catch (error) {
            console.error('Failed to load custom themes:', error);
        }
    }

    loadSavedTheme() {
        const savedTheme = localStorage.getItem('openJeopardy_currentTheme');
        if (savedTheme && this.themeExists(savedTheme)) {
            this.applyTheme(savedTheme);
        } else {
            this.applyTheme('classic');
        }
    }

    themeExists(themeName) {
        return this.themes.hasOwnProperty(themeName) || this.customThemes.hasOwnProperty(themeName);
    }

    getAllThemes() {
        return { ...this.themes, ...this.customThemes };
    }

    getTheme(themeName) {
        return this.themes[themeName] || this.customThemes[themeName];
    }

    applyTheme(themeName) {
        const theme = this.getTheme(themeName);
        if (!theme) {
            console.error(`Theme '${themeName}' not found`);
            return false;
        }

        this.currentTheme = themeName;
        
        // Apply CSS variables
        const root = document.documentElement;
        Object.entries(theme.colors).forEach(([key, value]) => {
            const cssVarName = `--${this.camelToKebab(key)}`;
            root.style.setProperty(cssVarName, value);
        });

        // Apply background gradient
        this.applyBackgroundGradient(theme.colors);

        // Save preference
        localStorage.setItem('openJeopardy_currentTheme', themeName);

        // Dispatch theme change event
        window.dispatchEvent(new CustomEvent('themeChanged', { 
            detail: { theme: themeName, colors: theme.colors }
        }));

        return true;
    }

    applyBackgroundGradient(colors) {
        const containers = document.querySelectorAll('.game-container, body');
        containers.forEach(container => {
            if (container) {
                // Update the gradient background
                const gradient = `linear-gradient(135deg, ${colors.backgroundGradientStart} 0%, ${colors.backgroundGradientEnd} 100%)`;
                container.style.background = gradient;
            }
        });
    }

    camelToKebab(str) {
        return str.replace(/([a-z0-9]|(?=[A-Z]))([A-Z])/g, '$1-$2').toLowerCase();
    }

    addCustomTheme(name, themeData) {
        // Validate theme data
        if (!this.validateTheme(themeData)) {
            console.error('Invalid theme data');
            return false;
        }

        this.customThemes[name] = themeData;
        this.saveCustomThemes();
        return true;
    }

    validateTheme(themeData) {
        const requiredColors = [
            'primaryBlue', 'darkBlue', 'gold', 'white', 'black',
            'gray', 'lightGray', 'success', 'danger', 'shadow',
            'embossLight', 'embossDark', 'backgroundGradientStart', 'backgroundGradientEnd'
        ];

        if (!themeData.name || !themeData.colors) {
            return false;
        }

        for (const color of requiredColors) {
            if (!themeData.colors[color]) {
                console.error(`Missing required color: ${color}`);
                return false;
            }
        }

        return true;
    }

    saveCustomThemes() {
        try {
            localStorage.setItem('openJeopardy_customThemes', JSON.stringify(this.customThemes));
        } catch (error) {
            console.error('Failed to save custom themes:', error);
        }
    }

    removeCustomTheme(name) {
        if (this.customThemes[name]) {
            delete this.customThemes[name];
            this.saveCustomThemes();
            
            // If current theme was removed, switch to classic
            if (this.currentTheme === name) {
                this.applyTheme('classic');
            }
            return true;
        }
        return false;
    }

    async loadThemeFromFile(file) {
        try {
            const text = await file.text();
            const themeData = JSON.parse(text);
            
            // Check if it's a single theme or multiple themes
            if (themeData.themes) {
                // Multiple themes
                let addedThemes = [];
                for (const [name, data] of Object.entries(themeData.themes)) {
                    if (this.addCustomTheme(name, data)) {
                        addedThemes.push(name);
                    }
                }
                return addedThemes;
            } else {
                // Single theme
                const name = themeData.id || `custom_${Date.now()}`;
                if (this.addCustomTheme(name, themeData)) {
                    return [name];
                }
            }
        } catch (error) {
            console.error('Failed to load theme from file:', error);
            return [];
        }
    }

    exportTheme(themeName) {
        const theme = this.getTheme(themeName);
        if (!theme) {
            return null;
        }

        return JSON.stringify({
            id: themeName,
            ...theme
        }, null, 2);
    }

    exportAllCustomThemes() {
        return JSON.stringify({
            themes: this.customThemes
        }, null, 2);
    }

    getCurrentThemeName() {
        return this.currentTheme;
    }

    getCurrentTheme() {
        return this.getTheme(this.currentTheme);
    }
}