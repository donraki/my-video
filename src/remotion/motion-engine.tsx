import React from "react";
import {
  AbsoluteFill,
  Img,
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
  snappy: { damping: 14, stiffness: 160, mass: 0.8 },
  bouncy: { damping: 10, stiffness: 130, mass: 0.9 },
  smooth: { damping: 20, stiffness: 90, mass: 1 },
  dramatic: { damping: 16, stiffness: 75, mass: 1.2 },
} as const;

export function useStagger(index: number, delayPerItem = 6, startFrame = 0): number {
  const frame = useCurrentFrame();
  return Math.max(0, frame - startFrame - index * delayPerItem);
}

export const CameraRig: React.FC<{
  children: React.ReactNode;
  zoomFrom?: number;
  zoomTo?: number;
  panXFrom?: number;
  panXTo?: number;
  panYFrom?: number;
  panYTo?: number;
  rotateFrom?: number;
  rotateTo?: number;
  shakeIntensity?: number;
  startFrame?: number;
  duration?: number;
  style?: React.CSSProperties;
}> = ({
  children,
  zoomFrom = 1,
  zoomTo = 1.08,
  panXFrom = 0,
  panXTo = 0,
  panYFrom = 0,
  panYTo = 0,
  rotateFrom = 0,
  rotateTo = 0,
  shakeIntensity = 0,
  startFrame = 0,
  duration,
  style,
}) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const total = Math.max(1, duration ?? durationInFrames - startFrame);
  const local = Math.max(0, Math.min(total, frame - startFrame));

  const scale = interpolate(local, [0, total], [zoomFrom, zoomTo], CLAMP);
  const tx = interpolate(local, [0, total], [panXFrom, panXTo], CLAMP);
  const ty = interpolate(local, [0, total], [panYFrom, panYTo], CLAMP);
  const rot = interpolate(local, [0, total], [rotateFrom, rotateTo], CLAMP);

  const shakeX = shakeIntensity > 0 ? Math.sin(frame * 1.7) * shakeIntensity : 0;
  const shakeY = shakeIntensity > 0 ? Math.cos(frame * 2.3) * shakeIntensity : 0;

  return (
    <AbsoluteFill
      style={{
        transform: `translate3d(${tx + shakeX}px, ${ty + shakeY}px, 0) scale(${scale}) rotate(${rot}deg)`,
        transformOrigin: "center center",
        willChange: "transform",
        ...style,
      }}
    >
      {children}
    </AbsoluteFill>
  );
};

export const ParticleField: React.FC<{
  count?: number;
  color?: string;
  secondaryColor?: string;
  type?: "bokeh" | "sparkles" | "embers" | "bubbles";
  speed?: number;
  opacity?: number;
}> = ({
  count = 18,
  color = "#38bdf8",
  secondaryColor,
  type = "bokeh",
  speed = 1,
  opacity = 0.45,
}) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const safeCount = Math.min(35, Math.max(4, count));

  const particles = Array.from({ length: safeCount }, (_, i) => {
    const seedX = ((i * 73 + 19) % 100) / 100;
    const seedY = ((i * 41 + 37) % 100) / 100;
    const sizeBase = type === "bokeh" ? 18 + (i % 5) * 14 : 4 + (i % 4) * 3;
    const dir = type === "embers" || type === "bubbles" ? -1 : 1;

    const driftY = (frame * speed * (0.4 + (i % 4) * 0.25) * dir) % height;
    const y = (seedY * height + driftY + height) % height;
    const x = seedX * width + Math.sin(frame * 0.03 * speed + i) * (type === "bokeh" ? 28 : 16);

    const pulse =
      type === "sparkles"
        ? 0.3 + 0.7 * Math.abs(Math.sin(frame * 0.12 + i * 1.3))
        : 0.6 + 0.4 * Math.sin(frame * 0.05 + i);

    const fill = secondaryColor && i % 2 === 1 ? secondaryColor : color;

    return (
      <div
        key={i}
        style={{
          position: "absolute",
          left: x,
          top: y,
          width: sizeBase,
          height: sizeBase,
          borderRadius: "50%",
          backgroundColor: type === "bubbles" ? "transparent" : fill,
          border: type === "bubbles" ? `2px solid ${fill}` : undefined,
          opacity: opacity * pulse,
          filter: type === "bokeh" ? "blur(6px)" : type === "sparkles" ? "blur(1px)" : undefined,
          pointerEvents: "none",
        }}
      />
    );
  });

  return <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>{particles}</AbsoluteFill>;
};

export const ProductStage: React.FC<{
  src: string;
  width?: number | string;
  height?: number | string;
  borderRadius?: number;
  glowColor?: string;
  shadow?: boolean;
  lightSweep?: boolean;
  floatIntensity?: number;
  entranceDelay?: number;
  objectFit?: "cover" | "contain";
  style?: React.CSSProperties;
}> = ({
  src,
  width = "82%",
  height = "52%",
  borderRadius = 28,
  glowColor = "rgba(255, 165, 0, 0.35)",
  shadow = true,
  lightSweep = true,
  floatIntensity = 8,
  entranceDelay = 0,
  objectFit = "contain",
  style,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const local = Math.max(0, frame - entranceDelay);
  const enter = spring({
    frame: local,
    fps,
    config: MOTION_PRESETS.snappy,
  });

  const floatY = Math.sin(frame * 0.06) * floatIntensity;
  const sweepPos = interpolate(frame % 110, Array(0, 65), Array(-120, 220), CLAMP);

  return (
    <div
      style={{
        position: "relative",
        width,
        height,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        transform: `translateY(${(1 - enter) * 45 + floatY}px) scale(${0.88 + enter * 0.12})`,
        opacity: enter,
        ...style,
      }}
    >
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          borderRadius,
          overflow: "hidden",
          filter: shadow
            ? `drop-shadow(0 22px 35px rgba(0, 0, 0, 0.5)) drop-shadow(0 0 28px ${glowColor})`
            : undefined,
        }}
      >
        <Img
          src={src}
          style={{ width: "100%", height: "100%", objectFit, display: "block" }}
        />
        {lightSweep && (
          <div
            style={{
              position: "absolute",
              top: 0,
              left: `${sweepPos}%`,
              width: "45%",
              height: "100%",
              background:
                "linear-gradient(105deg, transparent 0%, rgba(255,255,255,0.22) 50%, transparent 100%)",
              transform: "skewX(-20deg)",
              pointerEvents: "none",
            }}
          />
        )}
      </div>
      {shadow && (
        <div
          style={{
            width: "68%",
            height: 22,
            marginTop: 14,
            borderRadius: "50%",
            background: "radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, transparent 72%)",
            transform: `scaleX(${1 - Math.sin(frame * 0.06) * 0.06})`,
          }}
        />
      )}
    </div>
  );
};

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
        lineHeight: 1.25,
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
        if (variant === "mask-up") {
          transform = `translateY(${(1 - prog) * 100}%)`;
        } else if (variant === "pop-words") {
          transform = `translateY(${(1 - prog) * 24}px) scale(${0.75 + prog * 0.25})`;
        } else if (variant === "slide-in") {
          const dir = isArabic ? 40 : -40;
          transform = `translateX(${(1 - prog) * dir}px)`;
        } else if (variant === "scale-impact") {
          transform = `scale(${1.45 - prog * 0.45})`;
        }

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
