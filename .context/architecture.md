# OpenJeopardy Architecture

## System Design

### Dual-Window Architecture
The game operates with two synchronized browser windows:

1. **Presenter Window** (`presenter.html`)
   - Public-facing game board display
   - Shows categories, questions, and scores
   - Handles animations and visual effects
   - Displays question modals
   - Audio playback for effects

2. **Controller Window** (`controller.html`)
   - Private host control panel
   - Question/answer management
   - Score adjustment controls
   - Game state management
   - Board overview

### Communication Model
```
[Controller] <---> [GameState] <---> [Presenter]
     |                 |                  |
     v                 v                  v
[LocalStorage]    [SharedState]    [Visual Display]
```

**Window Communication:**
- Uses `window.postMessage()` for cross-window messaging
- Controller opens presenter window via `window.open()`
- Bidirectional event-driven communication
- State synchronization through message passing

**Message Protocol:**
```javascript
{
  type: 'ACTION_TYPE',
  payload: {
    // Action-specific data
  },
  timestamp: Date.now()
}
```

### State Management

**Game State Object:**
```javascript
{
  config: {
    categories: 6,
    questionsPerCategory: 5,
    baseScore: 200,
    background: null,
    sounds: {
      correct: null,
      incorrect: null,
      theme: null
    }
  },
  teams: [
    {
      id: 'team_1',
      name: 'Team Name',
      score: 0,
      history: []
    }
  ],
  board: {
    categories: ['Category 1', ...],
    questions: [
      [
        {
          id: 'q_0_0',
          question: 'Question text',
          answer: 'Answer text',
          value: 200,
          used: false,
          dailyDouble: false
        }
      ]
    ]
  },
  currentQuestion: null,
  gameStatus: 'setup' | 'active' | 'ended'
}
```

### Data Flow

1. **Setup Phase:**
   - User configures teams and board settings
   - Loads question JSON or uses sample data
   - Optionally uploads custom assets
   - State initialized in LocalStorage

2. **Game Phase:**
   - Controller selects questions
   - State updates propagate to presenter
   - Presenter shows question modal
   - Controller manages scoring
   - State persists to LocalStorage

3. **End Game:**
   - Final scores calculated
   - Winner announcement
   - Option to reset or start new game

### Module Structure

```
src/js/
├── core/
│   ├── GameState.js      # Central state management
│   ├── WindowManager.js  # Window communication
│   └── Storage.js        # LocalStorage operations
├── components/
│   ├── Board.js          # Game board rendering
│   ├── Question.js       # Question modal logic
│   ├── Scoreboard.js     # Score display
│   └── TeamManager.js    # Team operations
├── utils/
│   ├── AudioManager.js   # Sound effect handling
│   ├── Animations.js     # Visual effects
│   └── DataLoader.js     # JSON parsing
├── setup.js              # Setup page logic
├── presenter.js          # Presenter window entry
└── controller.js         # Controller window entry
```

### Question JSON Schema

```json
{
  "$schema": "http://json-schema.org/draft-07/schema#",
  "type": "object",
  "required": ["categories"],
  "properties": {
    "title": {
      "type": "string",
      "description": "Game title"
    },
    "categories": {
      "type": "array",
      "minItems": 3,
      "maxItems": 8,
      "items": {
        "type": "object",
        "required": ["name", "questions"],
        "properties": {
          "name": {
            "type": "string",
            "description": "Category name"
          },
          "questions": {
            "type": "array",
            "minItems": 3,
            "maxItems": 6,
            "items": {
              "type": "object",
              "required": ["question", "answer"],
              "properties": {
                "question": {
                  "type": "string"
                },
                "answer": {
                  "type": "string"
                },
                "value": {
                  "type": "number",
                  "description": "Override default value"
                },
                "dailyDouble": {
                  "type": "boolean",
                  "default": false
                }
              }
            }
          }
        }
      }
    }
  }
}
```

### Browser Compatibility

**Required APIs:**
- LocalStorage API
- Window.postMessage API
- ES6 Modules
- CSS Grid/Flexbox
- Audio API
- File API

**Target Browsers:**
- Chrome 80+
- Firefox 75+
- Safari 13+
- Edge 80+

### Performance Considerations

1. **Animations:**
   - Use CSS transitions where possible
   - RequestAnimationFrame for smooth updates
   - Hardware acceleration via transform/opacity

2. **State Updates:**
   - Debounced LocalStorage writes
   - Minimal DOM manipulation
   - Virtual DOM diffing for board updates

3. **Asset Loading:**
   - Lazy load audio files
   - Optimize image sizes
   - Use data URIs for small assets

### Security Considerations

1. **Input Validation:**
   - Sanitize team names
   - Validate JSON structure
   - File type verification

2. **Cross-Window Security:**
   - Origin verification for messages
   - Structured message validation
   - No eval() or innerHTML with user data

3. **Storage:**
   - LocalStorage size limits
   - Data encryption not required (local only)
   - Clear sensitive data on reset

### Error Handling

1. **Graceful Degradation:**
   - Fallback for missing audio
   - Default values for invalid config
   - Recovery from corrupted state

2. **User Feedback:**
   - Clear error messages
   - Loading indicators
   - Success confirmations

3. **Debugging:**
   - Console logging levels
   - State inspection tools
   - Error boundary equivalent