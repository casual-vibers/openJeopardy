/**
 * TextDirection - Utility for detecting and handling RTL/CJK text
 */
export class TextDirection {
    // RTL Unicode ranges
    static RTL_RANGES = [
        [0x0590, 0x05FF], // Hebrew
        [0x0600, 0x06FF], // Arabic
        [0x0700, 0x074F], // Syriac
        [0x0750, 0x077F], // Arabic Supplement
        [0x08A0, 0x08FF], // Arabic Extended-A
        [0xFB50, 0xFDFF], // Arabic Presentation Forms-A
        [0xFE70, 0xFEFF], // Arabic Presentation Forms-B
        [0x10800, 0x10FFF], // Various RTL scripts
    ];

    // CJK Unicode ranges
    static CJK_RANGES = [
        [0x4E00, 0x9FFF],   // CJK Unified Ideographs
        [0x3400, 0x4DBF],   // CJK Unified Ideographs Extension A
        [0x20000, 0x2A6DF], // CJK Unified Ideographs Extension B
        [0x2A700, 0x2B73F], // CJK Unified Ideographs Extension C
        [0x2B740, 0x2B81F], // CJK Unified Ideographs Extension D
        [0x3000, 0x303F],   // CJK Symbols and Punctuation
        [0x3040, 0x309F],   // Hiragana
        [0x30A0, 0x30FF],   // Katakana
        [0xAC00, 0xD7AF],   // Hangul Syllables (Korean)
        [0x1100, 0x11FF],   // Hangul Jamo
    ];

    /**
     * Check if a character code is in the given ranges
     */
    static isInRanges(code, ranges) {
        return ranges.some(([start, end]) => code >= start && code <= end);
    }

    /**
     * Check if a character is RTL
     */
    static isRTLChar(char) {
        const code = char.codePointAt(0);
        return this.isInRanges(code, this.RTL_RANGES);
    }

    /**
     * Check if a character is CJK
     */
    static isCJKChar(char) {
        const code = char.codePointAt(0);
        return this.isInRanges(code, this.CJK_RANGES);
    }

    /**
     * Detect if text contains RTL characters
     */
    static hasRTL(text) {
        if (!text) return false;
        for (const char of text) {
            if (this.isRTLChar(char)) return true;
        }
        return false;
    }

    /**
     * Detect if text contains CJK characters
     */
    static hasCJK(text) {
        if (!text) return false;
        for (const char of text) {
            if (this.isCJKChar(char)) return true;
        }
        return false;
    }

    /**
     * Detect the predominant text direction
     * @returns 'rtl', 'ltr', or 'auto'
     */
    static detectDirection(text) {
        if (!text) return 'auto';

        let rtlCount = 0;
        let ltrCount = 0;

        for (const char of text) {
            const code = char.codePointAt(0);
            if (this.isInRanges(code, this.RTL_RANGES)) {
                rtlCount++;
            } else if (code >= 0x0041 && code <= 0x007A) {
                // Basic Latin letters
                ltrCount++;
            }
        }

        if (rtlCount > ltrCount) return 'rtl';
        if (ltrCount > rtlCount) return 'ltr';
        return 'auto';
    }

    /**
     * Get CSS class names for text content
     */
    static getTextClasses(text) {
        const classes = [];

        if (this.hasRTL(text)) {
            classes.push('rtl-text');
        }

        if (this.hasCJK(text)) {
            classes.push('cjk-text');
        }

        if (classes.length === 0) {
            classes.push('ltr-text');
        }

        return classes.join(' ');
    }

    /**
     * Apply text direction to an element based on its content
     */
    static applyDirection(element, text = null) {
        const content = text || element.textContent;
        const direction = this.detectDirection(content);

        if (direction === 'rtl') {
            element.setAttribute('dir', 'rtl');
            element.classList.add('rtl-text');
            element.classList.remove('ltr-text');
        } else if (direction === 'ltr') {
            element.setAttribute('dir', 'ltr');
            element.classList.add('ltr-text');
            element.classList.remove('rtl-text');
        } else {
            element.setAttribute('dir', 'auto');
        }

        if (this.hasCJK(content)) {
            element.classList.add('cjk-text');
        }

        return direction;
    }

    /**
     * Process all text elements in a container
     */
    static processContainer(container) {
        const textElements = container.querySelectorAll(
            '.question-text, .question-answer, .category-header, .team-name'
        );

        textElements.forEach(element => {
            this.applyDirection(element);
        });
    }

    /**
     * Create a text element with proper direction
     */
    static createElement(tagName, text, additionalClasses = '') {
        const element = document.createElement(tagName);
        element.textContent = text;

        const dirClasses = this.getTextClasses(text);
        element.className = `${dirClasses} ${additionalClasses}`.trim();

        const direction = this.detectDirection(text);
        element.setAttribute('dir', direction);

        return element;
    }
}
