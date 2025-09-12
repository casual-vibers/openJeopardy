# OpenJeopardy Features Specification

## Core Features (MVP)

### 1. Team Management
- **Add Teams**: Up to 10 teams supported
- **Team Names**: Custom names for each team
- **Score Tracking**: Real-time score updates
- **Score Adjustment**: Manual score correction by host
- **Team Colors**: Auto-assigned colors for visual distinction

### 2. Dynamic Game Board
- **Grid Configuration**: 
  - 3-8 categories (columns)
  - 3-6 questions per category (rows)
  - Total: 9-48 questions possible
- **Score Values**:
  - Configurable base score (100-1000)
  - Automatic multiplication by row (1x, 2x, 3x, etc.)
  - Custom value overrides via JSON

### 3. Question Management
- **Question Display**: Full-screen modal with clear typography
- **Answer Reveal**: Host-controlled answer display
- **Question States**: Available, Used, Current
- **Question Types**: Standard, Daily Double (Phase 2)

### 4. Dual-Window System
- **Setup Window**: Initial configuration
- **Presenter Window**: Public game board
- **Controller Window**: Private host controls
- **Real-time Sync**: Instant state updates

### 5. Data Input
- **JSON Loading**: Structured question data
- **Sample Data**: Built-in demo questions
- **Validation**: Schema checking for data integrity

## Enhanced Features (Phase 2)

### 6. Visual Customization
- **Background Images**: 
  - Custom upload support
  - Automatic contrast adjustment
  - Fallback to gradient
- **Embossed Effects**:
  - 3D tile appearance
  - Hover animations
  - Click feedback

### 7. Audio System
- **Sound Effects**:
  - Correct answer chime
  - Incorrect answer buzzer
  - Daily Double fanfare
  - Theme music
- **Custom Sounds**: User-uploadable audio files
- **Volume Control**: Adjustable levels

### 8. Daily Double
- **Random Placement**: 1-2 per game
- **Wager System**: Team bets points
- **Special Animation**: Dramatic reveal

### 9. Animations
- **Tile Flip**: Smooth question selection
- **Score Updates**: Animated point changes
- **Winner Celebration**: Confetti effect
- **Transitions**: Smooth state changes

## Advanced Features (Phase 3)

### 10. Game Modes
- **Classic Mode**: Standard Jeopardy rules
- **Speed Round**: Timer-based questions
- **Tournament**: Multi-round brackets
- **Practice Mode**: No scoring

### 11. Question Builder
- **In-app Editor**: Create questions directly
- **Import/Export**: Share question sets
- **Categories**: Pre-built topic libraries
- **Media Support**: Images in questions

### 12. Analytics
- **Game History**: Past game records
- **Statistics**: Team performance metrics
- **Leaderboard**: All-time high scores
- **Export Results**: CSV/PDF reports

### 13. Online Features
- **Remote Play**: Network multiplayer
- **Buzzer System**: Mobile device buzzers
- **Spectator Mode**: View-only access
- **Cloud Sync**: Save games online

## User Interface Elements

### Setup Screen
- Team name inputs with add/remove
- Grid size selectors
- Base score configuration
- File upload areas
- Start game button

### Presenter View
- Full-screen game board
- Category headers
- Question value tiles
- Score display bar
- Question/answer modal
- Attribution footer

### Controller Panel
- Current question display
- Answer reveal button
- Team score controls (+/- buttons)
- Board overview (mini-map)
- Game control buttons
- Status indicators

## Interaction Patterns

### Question Selection
1. Host clicks question on controller
2. Presenter shows question modal
3. Host reveals answer when ready
4. Host awards/deducts points
5. Question marked as used

### Score Adjustment
1. Click team name/score
2. Use +/- buttons or direct input
3. Confirm changes
4. Update reflected on presenter

### Game Flow
1. Setup → Configure game
2. Start → Open windows
3. Play → Select questions
4. Score → Award points
5. End → Declare winner

## Accessibility Features
- **Keyboard Navigation**: Full keyboard control
- **Screen Reader**: ARIA labels and live regions
- **High Contrast**: Optional high contrast mode
- **Font Scaling**: Adjustable text size
- **Color Blind Mode**: Alternative color schemes

## Technical Requirements

### Performance Targets
- Page load: < 2 seconds
- Question reveal: < 100ms
- Animation FPS: 60fps
- State sync: < 50ms

### Storage Limits
- Questions: 1000 max
- Teams: 10 max
- Custom assets: 50MB total
- Game history: 100 games

### Browser Features Used
- LocalStorage (5MB)
- IndexedDB (for assets)
- Web Audio API
- File API
- Fullscreen API
- Window.postMessage