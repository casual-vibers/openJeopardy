export class FullscreenManager {
    constructor() {
        this.isFullscreen = false;
        this.targetElement = null;
    }
    
    init(element = document.documentElement) {
        this.targetElement = element;
        
        // Add fullscreen change listeners
        document.addEventListener('fullscreenchange', () => {
            this.isFullscreen = !!document.fullscreenElement;
            this.onFullscreenChange(this.isFullscreen);
        });
        
        // Add keyboard shortcut (F11 or F key)
        document.addEventListener('keydown', (e) => {
            if (e.key === 'F11' || (e.key === 'f' && !e.ctrlKey && !e.metaKey)) {
                e.preventDefault();
                this.toggle();
            }
        });
    }
    
    enter() {
        if (!this.isFullscreen && this.targetElement.requestFullscreen) {
            this.targetElement.requestFullscreen().catch(err => {
                console.error('Error entering fullscreen:', err);
            });
        }
    }
    
    exit() {
        if (this.isFullscreen && document.exitFullscreen) {
            document.exitFullscreen().catch(err => {
                console.error('Error exiting fullscreen:', err);
            });
        }
    }
    
    toggle() {
        if (this.isFullscreen) {
            this.exit();
        } else {
            this.enter();
        }
    }
    
    onFullscreenChange(isFullscreen) {
        // Update UI or dispatch events
        const event = new CustomEvent('fullscreenChange', { 
            detail: { isFullscreen } 
        });
        document.dispatchEvent(event);
        
        // Add/remove fullscreen class for styling
        if (isFullscreen) {
            document.body.classList.add('fullscreen');
        } else {
            document.body.classList.remove('fullscreen');
        }
    }
    
    isSupported() {
        return document.fullscreenEnabled || 
               document.webkitFullscreenEnabled || 
               document.mozFullScreenEnabled ||
               document.msFullscreenEnabled;
    }
}