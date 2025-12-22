export class AudioManager {
    constructor() {
        this.sounds = {
            correct: null,
            incorrect: null,
            dailyDouble: null,
            theme: null,
            winner: null,
            tick: null
        };

        // Track audio elements for stop functionality
        this.audioElements = {};

        this.enabled = true;
        this.volume = 0.7;
        this.audioContext = null;
        this.isInitialized = false;

        // Defer initialization until user interaction
        this.initializeAudio();
    }

    initializeAudio() {
        try {
            // Create AudioContext (may be suspended until user interaction)
            this.audioContext = new (window.AudioContext || window.webkitAudioContext)();

            // Generate default sounds
            this.createDefaultSounds();

            // Load custom sounds if available
            this.loadCustomSounds();

            this.isInitialized = true;

            // Set up user interaction listener to resume context
            this.setupUserInteractionHandler();
        } catch (error) {
            console.warn('AudioManager: Could not initialize audio:', error.message);
        }
    }

    setupUserInteractionHandler() {
        // Resume AudioContext on first user interaction
        const resumeOnInteraction = async () => {
            await this.resumeContext();
            // Remove listeners after first interaction
            document.removeEventListener('click', resumeOnInteraction);
            document.removeEventListener('keydown', resumeOnInteraction);
            document.removeEventListener('touchstart', resumeOnInteraction);
        };

        document.addEventListener('click', resumeOnInteraction, { once: true });
        document.addEventListener('keydown', resumeOnInteraction, { once: true });
        document.addEventListener('touchstart', resumeOnInteraction, { once: true });
    }

    async resumeContext() {
        if (this.audioContext && this.audioContext.state === 'suspended') {
            try {
                await this.audioContext.resume();
                console.log('AudioManager: AudioContext resumed');
            } catch (error) {
                console.warn('AudioManager: Could not resume AudioContext:', error.message);
            }
        }
    }
    
    createDefaultSounds() {
        // Create a simple success sound (ascending tones)
        this.sounds.correct = this.createToneSequence([261.63, 329.63, 392.00], 0.15);

        // Create an error sound (descending tones)
        this.sounds.incorrect = this.createToneSequence([392.00, 329.63, 261.63], 0.15);

        // Create daily double sound (dramatic chord)
        this.sounds.dailyDouble = this.createChord([261.63, 329.63, 392.00, 523.25], 0.5);

        // Create winner fanfare (triumphant sequence)
        this.sounds.winner = this.createToneSequence(
            [261.63, 261.63, 293.66, 329.63, 329.63, 293.66, 329.63, 392.00],
            0.2
        );

        // Create tick sound (short click)
        this.sounds.tick = this.createClick();

        // Create theme music (Jeopardy-style thinking music pattern)
        this.sounds.theme = this.createThemeMusic();
    }
    
    createToneSequence(frequencies, duration) {
        return () => {
            if (!this.enabled) return;
            
            const context = this.audioContext;
            const gainNode = context.createGain();
            gainNode.connect(context.destination);
            gainNode.gain.value = this.volume;
            
            let time = context.currentTime;
            
            frequencies.forEach((freq, index) => {
                const oscillator = context.createOscillator();
                oscillator.connect(gainNode);
                oscillator.frequency.value = freq;
                oscillator.type = 'sine';
                
                oscillator.start(time + index * duration);
                oscillator.stop(time + (index + 1) * duration);
                
                // Add envelope
                gainNode.gain.setValueAtTime(this.volume, time + index * duration);
                gainNode.gain.exponentialRampToValueAtTime(
                    0.01,
                    time + (index + 1) * duration
                );
            });
        };
    }
    
    createChord(frequencies, duration) {
        return () => {
            if (!this.enabled) return;
            
            const context = this.audioContext;
            const gainNode = context.createGain();
            gainNode.connect(context.destination);
            gainNode.gain.value = this.volume / frequencies.length;
            
            const time = context.currentTime;
            
            frequencies.forEach(freq => {
                const oscillator = context.createOscillator();
                oscillator.connect(gainNode);
                oscillator.frequency.value = freq;
                oscillator.type = 'sine';
                
                oscillator.start(time);
                oscillator.stop(time + duration);
            });
            
            // Add envelope
            gainNode.gain.setValueAtTime(this.volume / frequencies.length, time);
            gainNode.gain.exponentialRampToValueAtTime(0.01, time + duration);
        };
    }
    
    createClick() {
        return () => {
            if (!this.enabled) return;

            const context = this.audioContext;
            const buffer = context.createBuffer(1, context.sampleRate * 0.01, context.sampleRate);
            const channel = buffer.getChannelData(0);

            for (let i = 0; i < channel.length; i++) {
                channel[i] = Math.random() * 2 - 1;
            }

            const source = context.createBufferSource();
            source.buffer = buffer;

            const gainNode = context.createGain();
            gainNode.gain.value = this.volume * 0.3;

            source.connect(gainNode);
            gainNode.connect(context.destination);

            source.start();
        };
    }

    createThemeMusic() {
        // Store reference to stop the theme
        let isPlaying = false;
        let scheduledOscillators = [];

        const playTheme = () => {
            if (!this.enabled || isPlaying) return;

            const context = this.audioContext;
            isPlaying = true;
            scheduledOscillators = [];

            // Jeopardy-style thinking music notes (simplified pattern)
            // Notes: C4, F4, C4, F4 pattern with slight variations
            const pattern = [
                { freq: 261.63, duration: 0.25 }, // C4
                { freq: 349.23, duration: 0.25 }, // F4
                { freq: 261.63, duration: 0.25 }, // C4
                { freq: 349.23, duration: 0.25 }, // F4
                { freq: 261.63, duration: 0.25 }, // C4
                { freq: 293.66, duration: 0.25 }, // D4
                { freq: 329.63, duration: 0.25 }, // E4
                { freq: 349.23, duration: 0.5 },  // F4 (held)
            ];

            const gainNode = context.createGain();
            gainNode.connect(context.destination);
            gainNode.gain.value = this.volume * 0.4;

            let time = context.currentTime;

            // Play the pattern in a loop (3 times for ~7.5 seconds)
            for (let loop = 0; loop < 3; loop++) {
                pattern.forEach(note => {
                    const oscillator = context.createOscillator();
                    oscillator.connect(gainNode);
                    oscillator.frequency.value = note.freq;
                    oscillator.type = 'sine';

                    oscillator.start(time);
                    oscillator.stop(time + note.duration * 0.9);
                    scheduledOscillators.push(oscillator);

                    // Add subtle envelope
                    gainNode.gain.setValueAtTime(this.volume * 0.4, time);
                    gainNode.gain.exponentialRampToValueAtTime(0.01, time + note.duration * 0.9);
                    gainNode.gain.setValueAtTime(this.volume * 0.4, time + note.duration);

                    time += note.duration;
                });
            }

            // Reset playing state after the theme completes
            setTimeout(() => {
                isPlaying = false;
                scheduledOscillators = [];
            }, (time - context.currentTime) * 1000);
        };

        // Store reference for stopping
        this.themeState = {
            stop: () => {
                isPlaying = false;
                scheduledOscillators.forEach(osc => {
                    try { osc.stop(); } catch(e) { /* already stopped */ }
                });
                scheduledOscillators = [];
            },
            isPlaying: () => isPlaying
        };

        return playTheme;
    }
    
    loadCustomSounds() {
        // Check for custom sound files in assets/sounds/
        const soundFiles = {
            correct: 'assets/sounds/correct.mp3',
            incorrect: 'assets/sounds/incorrect.mp3',
            dailyDouble: 'assets/sounds/daily-double.mp3',
            theme: 'assets/sounds/theme.mp3',
            winner: 'assets/sounds/winner.mp3'
        };

        Object.entries(soundFiles).forEach(([key, path]) => {
            this.loadAudioFile(path).then(audio => {
                if (audio) {
                    // Store the audio element for stop functionality
                    this.audioElements[key] = audio;
                    this.sounds[key] = () => {
                        if (this.enabled) {
                            audio.volume = this.volume;
                            audio.currentTime = 0;
                            audio.play().catch(() => {});
                        }
                    };
                }
            }).catch(() => {
                // Use default sounds if custom not available
                console.log(`Using default sound for ${key}`);
            });
        });
    }

    /**
     * Load custom sounds from game config (uploaded by user as data URLs)
     * This overrides any default or file-based sounds
     */
    loadSoundsFromConfig(config) {
        if (!config || !config.sounds) return;

        const soundMapping = {
            correct: 'correct',
            incorrect: 'incorrect',
            dailyDouble: 'dailyDouble',
            theme: 'theme',
            winner: 'winner'
        };

        Object.entries(soundMapping).forEach(([configKey, soundKey]) => {
            const dataUrl = config.sounds[configKey];
            if (dataUrl && dataUrl.startsWith('data:')) {
                this.loadSoundFromDataUrl(soundKey, dataUrl);
            }
        });
    }

    /**
     * Load a sound from a base64 data URL
     */
    loadSoundFromDataUrl(soundKey, dataUrl) {
        try {
            const audio = new Audio(dataUrl);
            audio.volume = this.volume;

            // Store the audio element for stop functionality
            this.audioElements[soundKey] = audio;

            // Override the sound function
            this.sounds[soundKey] = () => {
                if (this.enabled) {
                    audio.volume = this.volume;
                    audio.currentTime = 0;
                    audio.play().catch((err) => {
                        console.warn(`Failed to play ${soundKey}:`, err.message);
                    });
                }
            };

            console.log(`Loaded custom sound: ${soundKey}`);
        } catch (error) {
            console.error(`Failed to load custom sound ${soundKey}:`, error);
        }
    }
    
    async loadAudioFile(path) {
        try {
            const response = await fetch(path);
            if (!response.ok) return null;
            
            const audio = new Audio(path);
            audio.volume = this.volume;
            return audio;
        } catch {
            return null;
        }
    }
    
    async play(soundName) {
        if (!this.enabled || !this.isInitialized) return;

        // Ensure AudioContext is running
        await this.resumeContext();

        const sound = this.sounds[soundName];
        if (sound && typeof sound === 'function') {
            try {
                sound();
            } catch (error) {
                console.error(`Error playing sound ${soundName}:`, error);
            }
        }
    }

    stop(soundName) {
        // Handle theme music specially
        if (soundName === 'theme' && this.themeState) {
            this.themeState.stop();
            return;
        }

        const audio = this.audioElements[soundName];
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    }

    stopAll() {
        // Stop theme music
        if (this.themeState) {
            this.themeState.stop();
        }

        // Stop all loaded audio elements
        Object.values(this.audioElements).forEach(audio => {
            if (audio) {
                audio.pause();
                audio.currentTime = 0;
            }
        });
    }
    
    playCorrect() {
        this.play('correct');
    }
    
    playIncorrect() {
        this.play('incorrect');
    }
    
    playDailyDouble() {
        this.play('dailyDouble');
    }
    
    playWinner() {
        this.play('winner');
    }
    
    playTick() {
        this.play('tick');
    }

    playTheme() {
        this.play('theme');
    }

    stopTheme() {
        this.stop('theme');
    }

    isThemePlaying() {
        return this.themeState ? this.themeState.isPlaying() : false;
    }
    
    setVolume(volume) {
        this.volume = Math.max(0, Math.min(1, volume));
        
        // Store volume preference
        if (typeof localStorage !== 'undefined') {
            localStorage.setItem('gameVolume', this.volume);
        }
        
        // Dispatch volume change event
        const event = new CustomEvent('volumeChange', { 
            detail: { volume: this.volume } 
        });
        document.dispatchEvent(event);
    }
    
    getVolume() {
        return this.volume;
    }
    
    loadVolumePreference() {
        if (typeof localStorage !== 'undefined') {
            const savedVolume = localStorage.getItem('gameVolume');
            if (savedVolume !== null) {
                this.volume = parseFloat(savedVolume);
            }
        }
    }
    
    toggle() {
        this.enabled = !this.enabled;
        return this.enabled;
    }
    
    enable() {
        this.enabled = true;
    }
    
    disable() {
        this.enabled = false;
    }
}