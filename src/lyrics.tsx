import React from "react";
import {
  AbsoluteFill,
  Sequence,
  interpolate,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
  OffthreadVideo,
} from "remotion";
import { fitText } from "@remotion/layout-utils";
import { Audio } from "@remotion/media";

// ---- Change the look here ----
const fontFamily = "Outfit, sans-serif";
const TEXT = "#def2ff"; // Whiter ice blue for normal words (222,242,255)
const ACCENT = "#98D8FC"; // Slightly brighter ice blue for active word
const TEXT_TRANSFORM = "lowercase"; // lowercase like the reference
const WORDS_PER_SCREEN = 4; // More words per phrase for landscape
const MAX_SIZE = 150;
const SAFE_WIDTH = 1500; // Landscape safe width with even margins
const FPS = 30;

type Word = { text: string; start: number };
type Chunk = { words: Word[]; start: number; end: number; size: number };
type Props = { chunks: Chunk[] };

const toSeconds = (t: string) =>
  t
    .trim()
    .replace(",", ".")
    .split(":")
    .reduce((total, part) => total * 60 + Number(part), 0);

export const loadChunks = async (): Promise<Chunk[]> => {
  try {
    const srtResponse = await fetch(staticFile("song.edited.srt"));
    if (!srtResponse.ok) throw new Error("public/song.edited.srt not found");
    const srt = (await srtResponse.text()).replace(/\r/g, "");

    let timed: { start: number }[] = [];
    const jsonResponse = await fetch(staticFile("song.edited.json"));
    if (jsonResponse.ok) {
      const data = await jsonResponse.json();
      timed = data.segments.flatMap(
        (s: { words?: { start: number }[] }) => s.words ?? [],
      );
    }

    const chunks: Chunk[] = [];

    for (const block of srt.split(/\n\s*\n/)) {
      const lines = block.trim().split("\n");
      const timeLine = lines.findIndex((l) => l.includes("-->"));
      if (timeLine < 0) continue;
      const [start, end] = lines[timeLine].split("-->").map(toSeconds);
      // Remove commas and periods from displayed text
      const texts = lines
        .slice(timeLine + 1)
        .join(" ")
        .replace(/<[^>]+>/g, "")
        .replace(/[,.]/g, "")
        .split(/\s+/)
        .filter(Boolean);
      if (texts.length === 0) continue;

      const matches = timed.filter(
        (w) => w.start >= start - 0.05 && w.start < end,
      );
      const totalLength = texts.join("").length;
      let before = 0;
      const words = texts.map((text, i) => {
        const estimate = start + ((end - start) * before) / totalLength;
        before += text.length;
        return {
          text,
          start: matches.length === texts.length ? matches[i].start : estimate,
        };
      });

      for (let i = 0; i < words.length; i += WORDS_PER_SCREEN) {
        const group = words.slice(i, i + WORDS_PER_SCREEN);
        const next = words[i + WORDS_PER_SCREEN];
        const size = Math.min(
          MAX_SIZE,
          ...group.map(
            (w) =>
              fitText({
                text: w.text,
                withinWidth: SAFE_WIDTH,
                fontFamily,
                fontWeight: "900",
                textTransform: TEXT_TRANSFORM,
              }).fontSize,
          ),
        );
        chunks.push({
          words: group,
          start: group[0].start,
          end: next ? next.start : end + 0.4,
          size,
        });
      }
    }

    chunks.sort((a, b) => a.start - b.start);
    // Never show two phrases at once
    chunks.forEach((c, i) => {
      if (chunks[i + 1]) c.end = Math.min(c.end, chunks[i + 1].start);
    });
    return chunks;
  } catch (err) {
    console.error("Error loading chunks:", err);
    return [];
  }
};

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const Background: React.FC = () => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();

  // Video timing constants
  const fullVideoDuration = 10 * FPS; // 300 frames (bg.mp4 is 10s)
  const loopStartFrame = 5 * FPS; // 150 frames (loop starts at 5s)
  const loopSegmentDuration = 5 * FPS; // 150 frames (5-10s segment)

  // Zoom from 1.05 to 1.15 over entire duration
  const zoom = interpolate(frame, [0, durationInFrames], [1.05, 1.15], clamp);

  // Constant brightness throughout entire video
  const brightness = 0.6; // Much darker background
  const saturation = 0.75;
  const darkOverlay = 0.45; // Slightly more overlay with navy tint
  const vignetteStrength = 0.6; // Strong vignette

  // Build repeated loop blocks from 10s onward
  const numLoopBlocks = Math.ceil(
    (durationInFrames - fullVideoDuration) / loopSegmentDuration,
  );

  return (
    <AbsoluteFill style={{ backgroundColor: "#000" }}>
      {/* First 10 seconds: play bg.mp4 normally from start */}
      <Sequence durationInFrames={fullVideoDuration}>
        <AbsoluteFill
          style={{
            transform: `scale(${zoom})`,
            filter: `brightness(${brightness}) saturate(${saturation})`,
          }}
        >
          <OffthreadVideo
            src={staticFile("bg.mp4")}
            startFrom={0}
            muted
            style={{
              width: "100%",
              height: "100%",
              objectFit: "cover",
            }}
          />
        </AbsoluteFill>
      </Sequence>

      {/* After 10s: repeated 5s blocks (5-10s segment of bg.mp4) */}
      {Array.from({ length: numLoopBlocks }, (_, i) => {
        const blockStart = fullVideoDuration + i * loopSegmentDuration;
        const blockDuration = Math.min(
          loopSegmentDuration,
          durationInFrames - blockStart,
        );

        if (blockDuration <= 0) return null;

        return (
          <Sequence key={i} from={blockStart} durationInFrames={blockDuration}>
            <AbsoluteFill
              style={{
                transform: `scale(${zoom})`,
                filter: `brightness(${brightness}) saturate(${saturation})`,
              }}
            >
              <OffthreadVideo
                src={staticFile("bg.mp4")}
                startFrom={loopStartFrame}
                endAt={fullVideoDuration}
                muted
                style={{
                  width: "100%",
                  height: "100%",
                  objectFit: "cover",
                }}
              />
            </AbsoluteFill>
          </Sequence>
        );
      })}

      {/* Dark overlay for dark vibe with navy tint */}
      <AbsoluteFill
        style={{
          backgroundColor: `rgba(4, 16, 28, ${darkOverlay})`, // Navy tint #04101c
          pointerEvents: "none",
        }}
      />

      {/* Film grain overlay */}
      <svg
        style={{
          position: "absolute",
          width: "100%",
          height: "100%",
          pointerEvents: "none",
        }}
      >
        <filter id="grain">
          <feTurbulence
            type="fractalNoise"
            baseFrequency="2.5"
            numOctaves="4"
            seed={0}
          />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter="url(#grain)" opacity={0.04} />
      </svg>

      {/* Strong vignette for text legibility */}
      <AbsoluteFill
        style={{
          backgroundImage: `radial-gradient(ellipse at center, transparent 20%, rgba(0,0,0,${vignetteStrength}) 100%)`,
          pointerEvents: "none",
        }}
      />
    </AbsoluteFill>
  );
};

const Phrase: React.FC<{ chunk: Chunk; length: number }> = ({
  chunk,
  length,
}) => {
  const frame = useCurrentFrame();
  const { fps, height } = useVideoConfig();
  const now = chunk.start + frame / fps;
  const exit = interpolate(frame, [length - 5, length], [0, 1], clamp);
  const drift = interpolate(frame, [0, length], [1, 1.05], clamp);

  // Scaled motion for landscape: float, rise, zoom, shake proportional to frame
  const floatDistance = (height / 1080) * 6; // 6px in portrait scales to frame height
  const float = Math.sin(frame / 10) * floatDistance;

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        opacity: 1 - exit,
        filter: `blur(${exit * 14}px)`,
        transform: `translateY(${float}px) scale(${drift + exit * 0.08})`,
      }}
    >
      {chunk.words.map((word, i) => {
        const local = frame - Math.round((word.start - chunk.start) * fps);
        const pop = spring({
          frame: local,
          fps,
          config: { damping: 14, stiffness: 180, mass: 0.6 },
        });
        const next = chunk.words[i + 1];
        const active = now >= word.start && (!next || now < next.start);

        // Smooth glow animation: interpolate from 0 to 1 as word becomes active
        const glowIntensity = active
          ? interpolate(local, [0, 3], [0, 1], clamp)
          : 0;

        return (
          <div
            key={i}
            style={{
              fontFamily,
              fontWeight: 900,
              fontSize: chunk.size,
              lineHeight: 0.9,
              letterSpacing: "-0.04em",
              textTransform: TEXT_TRANSFORM,
              whiteSpace: "nowrap",
              maxWidth: `${SAFE_WIDTH}px`,
              color: active ? ACCENT : TEXT,
              // Softer glow layers: 25-30% reduced opacity and smaller outer radii
              textShadow: active
                ? `0 0 6px ${active ? `rgba(92, 192, 255, ${glowIntensity * 0.42})` : "transparent"},
                 0 0 16px ${active ? `rgba(42, 155, 255, ${glowIntensity * 0.315})` : "transparent"},
                 0 0 28px ${active ? `rgba(20, 120, 224, ${glowIntensity * 0.245})` : "transparent"},
                 0 0 48px ${active ? `rgba(12, 76, 140, ${glowIntensity * 0.21})` : "transparent"}`
                : "none",
              opacity: interpolate(local, [0, 3], [0, 1], clamp),
              filter: `blur(${interpolate(local, [0, 6], [14, 0], clamp)}px)`,
              transform: `translateY(${(1 - pop) * (height / 1080) * 60}px) scale(${interpolate(pop, [0, 1], [1.25, 1])})`,
            }}
          >
            {word.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

export const Lyrics: React.FC<Props> = ({ chunks }) => {
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ width: "100%", height: "100%" }}>
      <Background />
      <Audio src={staticFile("song.mp3")} />
      {chunks.map((chunk, i) => {
        const from = Math.round(chunk.start * fps);
        const length = Math.max(6, Math.round(chunk.end * fps) - from);
        return (
          <Sequence key={i} from={from} durationInFrames={length}>
            <Phrase chunk={chunk} length={length} />
          </Sequence>
        );
      })}
    </AbsoluteFill>
  );
};
