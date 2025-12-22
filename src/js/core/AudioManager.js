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

        this.initializeAudio();
    }
    
    initializeAudio() {
        // Create default sound effects using Web Audio API
        this.audioContext = new (window.AudioContext || window.webkitAudioContext)();
        
        // Generate default sounds
        this.createDefaultSounds();
        
        // Load custom sounds if available
        this.loadCustomSounds();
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
    
    play(soundName) {
        if (!this.enabled) return;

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
        const audio = this.audioElements[soundName];
        if (audio) {
            audio.pause();
            audio.currentTime = 0;
        }
    }

    stopAll() {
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