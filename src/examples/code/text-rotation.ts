import { RemotionExample } from "./index";

export const textRotationExample: RemotionExample = {
  id: "vidcody-welcome",
  name: "vidcody AI Intro",
  description: "Animated brand intro for vidcody AI",
  category: "Text",
  durationInFrames: 150,
  fps: 30,
  code: `// Welcome to vidcody AI Code Editor!
// Edit the text/colors below, or select all (Ctrl+A) and paste your own Remotion code.

import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const TITLE_TEXT = "vidcody AI";
const SUBTITLE_TEXT = "Create Motion Graphics with Code & AI";
const ACCENT_COLOR = "#38bdf8";
const BG_COLOR = "#090d16";

export const MyAnimation = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const scale = spring({
    frame,
    fps,
    config: { damping: 12, stiffness: 120 },
  });

  const subtitleOpacity = interpolate(frame, [20, 45], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const subtitleY = interpolate(frame, [20, 45], [20, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const barWidth = interpolate(frame, [10, 70], [0, 320], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        backgroundColor: BG_COLOR,
        justifyContent: "center",
        alignItems: "center",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div
        style={{
          transform: \`scale(\${scale})\`,
          fontSize: 96,
          fontWeight: 800,
          color: "#ffffff",
          letterSpacing: "-0.03em",
        }}
      >
        vid<span style={{ color: ACCENT_COLOR }}>cody</span>{" "}
        <span
          style={{
            fontSize: 32,
            padding: "6px 16px",
            borderRadius: 999,
            backgroundColor: "rgba(56, 189, 248, 0.15)",
            color: ACCENT_COLOR,
            verticalAlign: "middle",
          }}
        >
          AI
        </span>
      </div>

      <div
        style={{
          width: barWidth,
          height: 4,
          borderRadius: 999,
          backgroundColor: ACCENT_COLOR,
          marginTop: 24,
          marginBottom: 24,
        }}
      />

      <div
        style={{
          opacity: subtitleOpacity,
          transform: \`translateY(\${subtitleY}px)\`,
          fontSize: 34,
          color: "#94a3b8",
          fontWeight: 500,
        }}
      >
        {SUBTITLE_TEXT}
      </div>
    </AbsoluteFill>
  );
};
`,
};
