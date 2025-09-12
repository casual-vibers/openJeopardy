# OpenJeopardy 🎮

An open-source, portable Jeopardy game with dual-window system, customizable themes, and JSON-based questions. Perfect for classrooms, events, and game nights!

🎯 **[Play Online](https://casual-vibers.github.io/openJeopardy)** - No installation required!

## Features

### Core Features
- **Dual-Window System**: Separate controller and presenter views for professional game management
- **Team Management**: Support for up to 10 teams with real-time score tracking
- **Dynamic Grid**: Configurable board size (3-8 categories, 3-6 questions per category)
- **JSON Questions**: Easy question management via structured JSON files
- **Theme System**: 6 built-in themes plus support for custom JSON themes
- **Offline-First**: No internet required - runs entirely in your browser
- **Daily Doubles**: Optional special high-value questions (can be toggled on/off)
- **Friendly Mode**: Optional no-negative-scores mode for casual play
- **Visual Feedback**: Confetti for correct answers, clear indicators for wrong answers

### Enhanced Features (Phase 2)
- **Custom Assets**: Upload background images, sound effects for complete customization
- **Audio System**: Built-in sound effects with Web Audio API (no files needed)
- **Keyboard Shortcuts**: Full keyboard navigation (H for help menu)
- **Fullscreen Mode**: Immersive gameplay (F11 or F key)
- **Embossed Tiles**: Professional 3D-style game board with shadows and gradients
- **Score Animations**: Visual feedback for score changes
- **Winner Celebration**: Enhanced end-game celebration with effects
- **Background Support**: Custom backgrounds with automatic tile transparency

### Themes
- Classic Jeopardy (traditional blue and gold)
- Dark Mode (reduced eye strain)
- Light Mode (bright environments)
- Muted Colors (easy viewing)
- Retro TV (1980s game show vibes)
- Neon Lights (vibrant colors)

## Quick Start

### Option 1: Play Online (Easiest)
Visit [https://casual-vibers.github.io/openJeopardy](https://casual-vibers.github.io/openJeopardy) - No installation needed!

### Option 2: Run Locally

1. Clone the repository:
```bash
git clone https://github.com/casual-vibers/openJeopardy.git
cd openJeopardy
```

2. Install dependencies:
```bash
npm install
```

3. Start the game:
```bash
npm start
```

4. Open your browser to `http://localhost:8080`

## How to Play

1. **Setup Phase**:
   - Add team names (up to 10 teams)
   - Configure board size and base scores
   - Load questions (use sample or upload JSON)
   - Select a theme
   - Optional: Upload custom background and sounds

2. **Game Phase**:
   - Click "Start Game" to open the controller
   - Click "Open Presenter View" for the display screen
   - Select questions from the board
   - Award/deduct points using +/- buttons
   - Reveal answers when ready

## Keyboard Shortcuts

Press **H** at any time to see the help menu, or use these shortcuts:

- **Navigation**: Arrow keys or number keys (1-6 for categories, rows)
- **Enter**: Select current question
- **Space**: Show answer
- **Escape**: Close question
- **C**: Mark correct (+points)
- **X**: Mark incorrect (-points)
- **Tab**: Switch teams
- **R**: Reset game
- **F/F11**: Toggle fullscreen
- **M**: Mute/unmute sounds

## Question Format

Questions use a simple JSON structure:

```json
{
  "title": "Game Title",
  "categories": [
    {
      "name": "Category Name",
      "questions": [
        {
          "question": "This is the question or clue",
          "answer": "The correct answer",
          "difficulty": 1  // Optional: 1-5, determines order and value
        }
      ]
    }
  ]
}
```

### Question Fields:
- **question** (required): The clue or question text
- **answer** (required): The correct answer
- **difficulty** (optional): 1-5 difficulty level, determines order and point value

If difficulty is not specified, questions are assumed to be in order from easiest to hardest (1-5). 
Point values are automatically calculated as: `base_score × difficulty_level`
- Difficulty 1 = base_score × 1 (e.g., $200)
- Difficulty 2 = base_score × 2 (e.g., $400)
- Difficulty 3 = base_score × 3 (e.g., $600)
- Difficulty 4 = base_score × 4 (e.g., $800)
- Difficulty 5 = base_score × 5 (e.g., $1000)

## Custom Themes

Create your own theme by providing a JSON file with color definitions:

```json
{
  "name": "My Custom Theme",
  "description": "Description of theme",
  "colors": {
    "primaryBlue": "#060CE9",
    "darkBlue": "#030A5C",
    "gold": "#FFD700",
    "white": "#FFFFFF",
    "black": "#000000",
    "gray": "#808080",
    "lightGray": "#E0E0E0",
    "success": "#4CAF50",
    "danger": "#F44336",
    "shadow": "rgba(0, 0, 0, 0.3)",
    "embossLight": "rgba(255, 255, 255, 0.5)",
    "embossDark": "rgba(0, 0, 0, 0.5)",
    "backgroundGradientStart": "rgba(3, 10, 92, 0.9)",
    "backgroundGradientEnd": "rgba(6, 12, 233, 0.9)"
  }
}
```

## Browser Support

- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

## Technologies

- Vanilla JavaScript (ES6+)
- HTML5 & CSS3
- LocalStorage for state persistence
- Window.postMessage for dual-window communication

## Development

### Project Structure
```
openJeopardy/
├── index.html           # Setup page
├── presenter.html       # Game board display
├── controller.html      # Host control panel
├── src/
│   ├── js/
│   │   ├── core/       # Core modules
│   │   ├── setup.js    # Setup logic
│   │   ├── presenter.js # Presenter logic
│   │   └── controller.js # Controller logic
│   └── css/            # Stylesheets
├── data/               # Question and theme data
└── assets/            # Images and sounds
```

### Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

## License

MIT License - feel free to use this for any purpose!

## Credits

Built with ❤️ for educators, event hosts, and trivia enthusiasts everywhere.

**Powered by [OpenJeopardy](https://github.com/casual-vibers/openJeopardy)**