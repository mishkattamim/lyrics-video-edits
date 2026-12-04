# Lyric Video Generator

Automated Remotion-based lyric video creation. Upload your song, background, and lyrics—get a synchronized video.

## Quick Start

### With Claude Code

```bash
/lyric-video-create
```

The skill will guide you through uploading assets and render your video.

### Manual Setup

1. **Install dependencies**:
   ```bash
   npm install
   ```

2. **Add your assets** to `public/`:
   - `song.mp3` - Your audio track
   - `bg.mp4` - Background video (10+ seconds recommended)
   - `song.edited.srt` - Lyrics in SRT format
   - `fonts/YourFont.ttf` - (Optional) Custom font

3. **Preview**:
   ```bash
   npm run dev
   ```

4. **Render**:
   ```bash
   npx remotion render src/index.ts Lyrics out/video.mp4
   ```

## SRT Format

Your lyrics file should be standard SRT format:

```
1
00:00:00,000 --> 00:00:01,500
BEEN WAITING

2
00:00:01,500 --> 00:00:03,000
A MOVE
```

## Customization

Edit `src/lyrics.tsx` (lines 10-16):

```typescript
const fontFamily = "Outfit, sans-serif";
const TEXT = "#def2ff";      // Normal word color
const ACCENT = "#98D8FC";    // Active word color
const WORDS_PER_SCREEN = 4;  // Words per phrase
```

## Technical Details

- **Resolution**: 1920×1080 (landscape) or 1080×1920 (portrait)
- **FPS**: 30
- **Background**: Looping with crossfade, zoom animation, film grain
- **Text**: Spring-based entrance, word-by-word highlight

## Requirements

- Node.js ≥20.19.0
- Remotion 4.0.548+

## License

MIT
