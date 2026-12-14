import React from "react";
import {
  AbsoluteFill,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";

const CLAMP = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

export const MOTION_PRESETS = {
  snappy: { damping: 14, stiffness: 165, mass: 0.8 },
  bouncy: { damping: 10, stiffness: 135, mass: 0.9 },
  smooth: { damping: 20, stiffness: 90, mass: 1 },
  dramatic: { damping: 16, stiffness: 75, mass: 1.2 },
} as const;

export function useStagger(index: number, delayPerItem = 6, startFrame = 0): number {
  const frame = useCurrentFrame();
  return Math.max(0, frame - startFrame - index * delayPerItem);
}

export const KineticText: React.FC<{
  text: string;
  variant?: "mask-up" | "pop-words" | "slide-in" | "scale-impact";
  delay?: number;
  stagger?: number;
  fontSize?: number;
  fontWeight?: number | string;
  color?: string;
  highlightWord?: string;
  highlightColor?: string;
  align?: "center" | "right" | "left";
  style?: React.CSSProperties;
}> = ({
  text,
  variant = "pop-words",
  delay = 0,
  stagger = 5,
  fontSize = 56,
  fontWeight = 800,
  color = "#FFFFFF",
  highlightWord,
  highlightColor = "#FACC15",
  align = "center",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const isArabic = /[\u0600-\u06FF]/.test(text);
  const words = text.split(/\s+/).filter(Boolean);

  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        justifyContent:
          align === "center" ? "center" : align === "right" ? "flex-end" : "flex-start",
        gap: Math.round(fontSize * 0.28),
        direction: isArabic ? "rtl" : "ltr",
        fontFamily: isArabic ? "'Cairo', 'Tajawal', sans-serif" : "Inter, sans-serif",
        fontSize,
        fontWeight,
        lineHeight: 1.28,
        textAlign: align,
        ...style,
      }}
    >
      {words.map((word, idx) => {
        const local = Math.max(0, frame - delay - idx * stagger);
        const prog = spring({
          frame: local,
          fps,
          config: variant === "scale-impact" ? MOTION_PRESETS.bouncy : MOTION_PRESETS.snappy,
        });
        const isHighlighted =
          highlightWord && word.toLowerCase().includes(highlightWord.toLowerCase());

        let transform = "none";
        if (variant === "mask-up") transform = `translateY(${(1 - prog) * 100}%)`;
        else if (variant === "pop-words")
          transform = `translateY(${(1 - prog) * 24}px) scale(${0.75 + prog * 0.25})`;
        else if (variant === "slide-in")
          transform = `translateX(${(1 - prog) * (isArabic ? 40 : -40)}px)`;
        else if (variant === "scale-impact") transform = `scale(${1.45 - prog * 0.45})`;

        return (
          <span
            key={idx}
            style={{
              display: "inline-block",
              overflow: variant === "mask-up" ? "hidden" : undefined,
              paddingBottom: variant === "mask-up" ? 4 : undefined,
            }}
          >
            <span
              style={{
                display: "inline-block",
                color: isHighlighted ? highlightColor : color,
                opacity: prog,
                transform,
              }}
            >
              {word}
            </span>
          </span>
        );
      })}
    </div>
  );
};

export const WordReveal: React.FC<React.ComponentProps<typeof KineticText>> = (props) => (
  <KineticText variant="mask-up" {...props} />
);

export const TextMaskReveal: React.FC<{
  text: string;
  delay?: number;
  duration?: number;
  fontSize?: number;
  fontWeight?: number | string;
  color?: string;
  accentBarColor?: string;
  style?: React.CSSProperties;
}> = ({
  text,
  delay = 0,
  duration = 20,
  fontSize = 58,
  fontWeight = 900,
  color = "#FFFFFF",
  accentBarColor = "#38bdf8",
  style,
}) => {
  const frame = useCurrentFrame();
  const isArabic = /[\u0600-\u06FF]/.test(text);
  const local = Math.max(0, Math.min(duration, frame - delay));
  const reveal = interpolate(local, Array(0, Math.max(1, duration)), Array(0, 100), CLAMP);

  return (
    <div
      style={{
        position: "relative",
        display: "inline-block",
        overflow: "hidden",
        padding: "8px 16px",
        direction: isArabic ? "rtl" : "ltr",
        fontFamily: isArabic ? "'Cairo', 'Tajawal', sans-serif" : "Inter, sans-serif",
        fontSize,
        fontWeight,
        lineHeight: 1.3,
        color,
        ...style,
      }}
    >
      <div
        style={{
          clipPath: isArabic
            ? `inset(0 0 0 ${100 - reveal}%)`
            : `inset(0 ${100 - reveal}% 0 0)`,
        }}
      >
        {text}
      </div>
      <div
        style={{
          position: "absolute",
          bottom: 0,
          right: isArabic ? 0 : undefined,
          left: isArabic ? undefined : 0,
          width: `${reveal}%`,
          height: 4,
          backgroundColor: accentBarColor,
          borderRadius: 2,
        }}
      />
    </div>
  );
};

export const AnimatedCounter: React.FC<{
  from?: number;
  to: number;
  prefix?: string;
  suffix?: string;
  delay?: number;
  duration?: number;
  fontSize?: number;
  color?: string;
  label?: string;
}> = ({
  from = 0,
  to,
  prefix = "",
  suffix = "",
  delay = 0,
  duration = 45,
  fontSize = 72,
  color = "#FACC15",
  label,
}) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, Math.min(duration, frame - delay));
  const val = Math.round(
    interpolate(local, Array(0, Math.max(1, duration)), Array(from, to), CLAMP),
  );
  const isArabic = label && /[\u0600-\u06FF]/.test(label);

  return (
    <div style={{ textAlign: "center", direction: isArabic ? "rtl" : "ltr" }}>
      <div
        style={{
          fontSize,
          fontWeight: 900,
          color,
          fontVariantNumeric: "tabular-nums",
          lineHeight: 1.1,
        }}
      >
        {prefix}
        {val.toLocaleString()}
        {suffix}
      </div>
      {label && (
        <div
          style={{
            marginTop: 10,
            fontSize: Math.max(20, Math.round(fontSize * 0.34)),
            fontWeight: 600,
            color: "#E2E8F0",
            fontFamily: isArabic ? "'Cairo', 'Tajawal', sans-serif" : "Inter, sans-serif",
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export const MaskReveal: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  duration?: number;
  direction?: "up" | "down" | "left" | "right" | "circle";
}> = ({ children, startFrame = 0, duration = 18, direction = "up" }) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, Math.min(duration, frame - startFrame));
  const p = interpolate(local, Array(0, Math.max(1, duration)), Array(0, 100), CLAMP);

  let clipPath = `inset(${100 - p}% 0% 0% 0%)`;
  if (direction === "down") clipPath = `inset(0% 0% ${100 - p}% 0%)`;
  if (direction === "left") clipPath = `inset(0% 0% 0% ${100 - p}%)`;
  if (direction === "right") clipPath = `inset(0% ${100 - p}% 0% 0%)`;
  if (direction === "circle") clipPath = `circle(${p * 0.75}% at 50% 50%)`;

  return <AbsoluteFill style={{ clipPath }}>{children}</AbsoluteFill>;
};

export const ShapeWipeTransition: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  duration?: number;
  shape?: "circle" | "diamond" | "horizontal";
}> = ({ children, startFrame = 0, duration = 18, shape = "circle" }) => {
  const frame = useCurrentFrame();
  const local = Math.max(0, Math.min(duration, frame - startFrame));
  const p = interpolate(local, Array(0, Math.max(1, duration)), Array(0, 100), CLAMP);

  if (shape === "diamond") {
    const r = p * 0.85;
    const clipPath = `polygon(50% ${50 - r}%, ${50 + r}% 50%, 50% ${50 + r}%, ${50 - r}% 50%)`;
    return <AbsoluteFill style={{ clipPath }}>{children}</AbsoluteFill>;
  }
  if (shape === "horizontal") {
    const half = (100 - p) / 2;
    return <AbsoluteFill style={{ clipPath: `inset(0% ${half}% 0% ${half}%)` }}>{children}</AbsoluteFill>;
  }
  return (
    <MaskReveal startFrame={startFrame} duration={duration} direction="circle">
      {children}
    </MaskReveal>
  );
};

export const ZoomTransition: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  duration?: number;
  mode?: "in" | "out";
}> = ({ children, startFrame = 0, duration = 15, mode = "in" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const prog = spring({ frame: local, fps, config: MOTION_PRESETS.snappy });

  const scale =
    mode === "in"
      ? interpolate(prog, Array(0, 1), Array(0.82, 1), CLAMP)
      : interpolate(local, Array(0, Math.max(1, duration)), Array(1, 1.18), CLAMP);
  const opacity =
    mode === "in"
      ? prog
      : interpolate(local, Array(0, Math.max(1, duration)), Array(1, 0), CLAMP);

  return <AbsoluteFill style={{ transform: `scale(${scale})`, opacity }}>{children}</AbsoluteFill>;
};

export const WhipTransition: React.FC<{
  children: React.ReactNode;
  startFrame?: number;
  direction?: "left" | "right" | "up" | "down";
}> = ({ children, startFrame = 0, direction = "left" }) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const local = Math.max(0, frame - startFrame);
  const prog = spring({ frame: local, fps, config: MOTION_PRESETS.snappy });

  const offset =
    direction === "left"
      ? `translateX(${(1 - prog) * width}px)`
      : direction === "right"
        ? `translateX(${-(1 - prog) * width}px)`
        : direction === "up"
          ? `translateY(${(1 - prog) * height}px)`
          : `translateY(${-(1 - prog) * height}px)`;

  return <AbsoluteFill style={{ transform: offset }}>{children}</AbsoluteFill>;
};

export const LightSweep: React.FC<{
  speed?: number;
  color?: string;
  angleDeg?: number;
}> = ({ speed = 110, color = "rgba(255,255,255,0.22)", angleDeg = -20 }) => {
  const frame = useCurrentFrame();
  const cycle = Math.max(30, speed);
  const sweepPos = interpolate(frame % cycle, Array(0, Math.round(cycle * 0.65)), Array(-120, 220), CLAMP);

  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: `${sweepPos}%`,
        width: "45%",
        height: "100%",
        background: `linear-gradient(105deg, transparent 0%, ${color} 50%, transparent 100%)`,
        transform: `skewX(${angleDeg}deg)`,
        pointerEvents: "none",
      }}
    />
  );
};

export const BackgroundGrid: React.FC<{
  cellSize?: number;
  lineColor?: string;
  speedX?: number;
  speedY?: number;
  opacity?: number;
}> = ({
  cellSize = 64,
  lineColor = "rgba(255, 255, 255, 0.08)",
  speedX = 0.4,
  speedY = 0.4,
  opacity = 1,
}) => {
  const frame = useCurrentFrame();
  const offsetX = (frame * speedX) % cellSize;
  const offsetY = (frame * speedY) % cellSize;

  return (
    <AbsoluteFill
      style={{
        opacity,
        backgroundImage: `linear-gradient(to right, ${lineColor} 1px, transparent 1px), linear-gradient(to bottom, ${lineColor} 1px, transparent 1px)`,
        backgroundSize: `${cellSize}px ${cellSize}px`,
        backgroundPosition: `${offsetX}px ${offsetY}px`,
        pointerEvents: "none",
      }}
    />
  );
};
