import React from "react";
import {
  AbsoluteFill,
  Img,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  MOTION_PRESETS,
  useStagger,
  KineticText,
  WordReveal,
  TextMaskReveal,
  AnimatedCounter,
  MaskReveal,
  ShapeWipeTransition,
  ZoomTransition,
  WhipTransition,
  LightSweep,
  BackgroundGrid,
} from "./motion-primitives";

export {
  MOTION_PRESETS,
  useStagger,
  KineticText,
  WordReveal,
  TextMaskReveal,
  AnimatedCounter,
  MaskReveal,
  ShapeWipeTransition,
  ZoomTransition,
  WhipTransition,
  LightSweep,
  BackgroundGrid,
};

const CLAMP = {
  extrapolateLeft: "clamp" as const,
  extrapolateRight: "clamp" as const,
};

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

  const scale = interpolate(local, Array(0, total), Array(zoomFrom, zoomTo), CLAMP);
  const tx = interpolate(local, Array(0, total), Array(panXFrom, panXTo), CLAMP);
  const ty = interpolate(local, Array(0, total), Array(panYFrom, panYTo), CLAMP);
  const rot = interpolate(local, Array(0, total), Array(rotateFrom, rotateTo), CLAMP);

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

export const ParallaxScene: React.FC<{
  backgroundLayer: React.ReactNode;
  midgroundLayer?: React.ReactNode;
  foregroundLayer: React.ReactNode;
  depthStrength?: number;
}> = ({ backgroundLayer, midgroundLayer, foregroundLayer, depthStrength = 28 }) => {
  const frame = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const total = Math.max(1, durationInFrames);

  const bgX = interpolate(frame, Array(0, total), Array(-depthStrength * 0.35, depthStrength * 0.35), CLAMP);
  const midX = interpolate(frame, Array(0, total), Array(depthStrength * 0.65, -depthStrength * 0.65), CLAMP);
  const fgX = interpolate(frame, Array(0, total), Array(-depthStrength * 1.15, depthStrength * 1.15), CLAMP);

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      <AbsoluteFill style={{ transform: `translate3d(${bgX}px, 0, 0) scale(1.06)` }}>
        {backgroundLayer}
      </AbsoluteFill>
      {midgroundLayer && (
        <AbsoluteFill style={{ transform: `translate3d(${midX}px, 0, 0)` }}>
          {midgroundLayer}
        </AbsoluteFill>
      )}
      <AbsoluteFill style={{ transform: `translate3d(${fgX}px, 0, 0)` }}>
        {foregroundLayer}
      </AbsoluteFill>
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

export const ProductReveal: React.FC<{
  src: string;
  revealDirection?: "up" | "circle" | "zoom";
  delay?: number;
  width?: number | string;
  height?: number | string;
  glowColor?: string;
}> = ({
  src,
  revealDirection = "zoom",
  delay = 0,
  width = "80%",
  height = "50%",
  glowColor = "rgba(250, 204, 21, 0.4)",
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const local = Math.max(0, frame - delay);
  const prog = spring({ frame: local, fps, config: MOTION_PRESETS.bouncy });
  const rot = interpolate(prog, Array(0, 1), Array(-8, 0), CLAMP);

  return (
    <ProductStage
      src={src}
      width={width}
      height={height}
      glowColor={glowColor}
      entranceDelay={delay}
      style={{
        transform:
          revealDirection === "zoom"
            ? `scale(${0.65 + prog * 0.35}) rotate(${rot}deg)`
            : undefined,
      }}
    />
  );
};

export const FloatingProductComposition: React.FC<{
  items: Array<{
    src: string;
    x?: string;
    y?: string;
    scale?: number;
    rotateDeg?: number;
    delay?: number;
    zIndex?: number;
  }>;
  glowColor?: string;
}> = ({ items, glowColor = "rgba(249, 115, 22, 0.35)" }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  return (
    <div style={{ position: "relative", width: "100%", height: "100%" }}>
      {items.map((item, idx) => {
        const local = Math.max(0, frame - (item.delay ?? idx * 6));
        const enter = spring({ frame: local, fps, config: MOTION_PRESETS.snappy });
        const floatY = Math.sin(frame * 0.055 + idx * 1.4) * 10;
        const baseScale = item.scale ?? 1;

        return (
          <div
            key={idx}
            style={{
              position: "absolute",
              left: item.x ?? "50%",
              top: item.y ?? "50%",
              zIndex: item.zIndex ?? idx + 1,
              width: "56%",
              height: "46%",
              transform: `translate(-50%, -50%) translateY(${(1 - enter) * 40 + floatY}px) scale(${enter * baseScale}) rotate(${item.rotateDeg ?? 0}deg)`,
              opacity: enter,
              filter: `drop-shadow(0 20px 32px rgba(0,0,0,0.55)) drop-shadow(0 0 22px ${glowColor})`,
            }}
          >
            <Img
              src={item.src}
              style={{ width: "100%", height: "100%", objectFit: "contain", display: "block" }}
            />
          </div>
        );
      })}
    </div>
  );
};

export const SmartphoneShowcase: React.FC<{
  children?: React.ReactNode;
  screenSrc?: string;
  delay?: number;
  tiltDeg?: number;
  frameColor?: string;
  accentGlow?: string;
  scale?: number;
}> = ({
  children,
  screenSrc,
  delay = 0,
  tiltDeg = 0,
  frameColor = "#1E293B",
  accentGlow = "rgba(56, 189, 248, 0.35)",
  scale = 1,
}) => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const isVertical = height > width;

  const local = Math.max(0, frame - delay);
  const enter = spring({ frame: local, fps, config: MOTION_PRESETS.snappy });
  const floatY = Math.sin(frame * 0.05) * 7;

  const phoneW = isVertical ? Math.round(width * 0.62) : Math.round(height * 0.44);
  const phoneH = Math.round(phoneW * 2.02);

  return (
    <div
      style={{
        width: phoneW,
        height: phoneH,
        borderRadius: Math.round(phoneW * 0.14),
        backgroundColor: "#090D16",
        border: `${Math.max(6, Math.round(phoneW * 0.028))}px solid ${frameColor}`,
        boxShadow: `0 30px 70px rgba(0,0,0,0.65), 0 0 45px ${accentGlow}`,
        overflow: "hidden",
        position: "relative",
        display: "flex",
        flexDirection: "column",
        transform: `translateY(${(1 - enter) * 60 + floatY}px) scale(${(0.85 + enter * 0.15) * scale}) rotate(${tiltDeg}deg)`,
        opacity: enter,
      }}
    >
      {/* Dynamic Island Notch */}
      <div
        style={{
          position: "absolute",
          top: 10,
          left: "50%",
          transform: "translateX(-50%)",
          width: "32%",
          height: Math.max(14, Math.round(phoneW * 0.045)),
          borderRadius: 999,
          backgroundColor: "#000000",
          zIndex: 20,
        }}
      />
      {/* Screen Content */}
      <div style={{ position: "relative", width: "100%", height: "100%", overflow: "hidden" }}>
        {screenSrc ? (
          <Img
            src={screenSrc}
            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
          />
        ) : (
          children
        )}
      </div>
    </div>
  );
};
