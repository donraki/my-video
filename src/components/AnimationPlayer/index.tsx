"use client";

import { Player, type ErrorFallback, type PlayerRef } from "@remotion/player";
import React, { useEffect, useRef, useState } from "react";
import { ErrorDisplay, type ErrorType } from "../ErrorDisplay";
import { RenderControls } from "./RenderControls";
import { SettingsModal } from "./SettingsModal";

const errorTitles: Record<ErrorType, string> = {
  validation: "Invalid Prompt",
  api: "API Error",
  compilation: "Compilation Error",
};

const renderErrorFallback: ErrorFallback = ({ error }) => {
  return (
    <ErrorDisplay
      error={error.message || "An error occurred while rendering"}
      title="Runtime Error"
      variant="fullscreen"
      size="lg"
    />
  );
};

interface AnimationPlayerProps {
  Component: React.ComponentType | null;
  durationInFrames: number;
  fps: number;
  onDurationChange: (duration: number) => void;
  onFpsChange: (fps: number) => void;
  isCompiling: boolean;
  isStreaming: boolean;
  error: string | null;
  errorType?: ErrorType;
  code: string;
  onRuntimeError?: (error: string) => void;
  onFrameChange?: (frame: number) => void;
  aspectRatio?: "16:9" | "9:16" | "1:1";
  onAspectRatioChange?: (ratio: "16:9" | "9:16" | "1:1") => void;
}

export const AnimationPlayer: React.FC<AnimationPlayerProps> = ({
  Component,
  durationInFrames,
  fps,
  onDurationChange,
  onFpsChange,
  isCompiling,
  isStreaming,
  error,
  errorType = "compilation",
  code,
  onRuntimeError,
  onFrameChange,
  aspectRatio: controlledAspectRatio,
  onAspectRatioChange,
}) => {
  const playerRef = useRef<PlayerRef>(null);
  const [internalAspectRatio, setInternalAspectRatio] = useState<"16:9" | "9:16" | "1:1">("16:9");
  const aspectRatio = controlledAspectRatio ?? internalAspectRatio;
  const setAspectRatio = (ratio: "16:9" | "9:16" | "1:1") => {
    setInternalAspectRatio(ratio);
    onAspectRatioChange?.(ratio);
  };
  const dimensions = aspectRatio === "9:16" ? { width: 1080, height: 1920 } : aspectRatio === "1:1" ? { width: 1080, height: 1080 } : { width: 1920, height: 1080 };

  // Listen for runtime errors from the Player's error boundary
  // Component is included in deps because the Player remounts when Component changes (via key={Component.toString()})
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !onRuntimeError) return;

    const handleError = (e: { detail: { error: Error } }) => {
      onRuntimeError(e.detail.error.message);
    };

    player.addEventListener("error", handleError);
    return () => {
      player.removeEventListener("error", handleError);
    };
  }, [onRuntimeError, Component]);

  // Listen for frame changes and report to parent
  // Component is included in deps because the Player remounts when Component changes (via key={Component.toString()})
  useEffect(() => {
    const player = playerRef.current;
    if (!player || !onFrameChange) return;

    const handleFrameUpdate = (e: { detail: { frame: number } }) => {
      onFrameChange(e.detail.frame);
    };

    player.addEventListener("frameupdate", handleFrameUpdate);
    return () => {
      player.removeEventListener("frameupdate", handleFrameUpdate);
    };
  }, [onFrameChange, Component]);

  const renderContent = () => {
    if (isStreaming) {
      return (
        <div className="w-full aspect-video max-h-[calc(100%-80px)] flex flex-col justify-center items-center gap-4 bg-background-elevated rounded-lg overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.5)]">
          <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin" />
          <p className="text-muted-foreground text-sm">
            Waiting for code generation to finish...
          </p>
        </div>
      );
    }

    if (isCompiling) {
      return (
        <div className="w-full aspect-video max-h-[calc(100%-80px)] flex justify-center items-center bg-background-elevated rounded-lg overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.5)]">
          <div className="w-12 h-12 border-4 border-border border-t-primary rounded-full animate-spin" />
        </div>
      );
    }

    if (error) {
      return (
        <ErrorDisplay
          error={error}
          title={errorTitles[errorType]}
          variant="fullscreen"
          size="lg"
        />
      );
    }

    if (!Component) {
      return (
        <div className="w-full aspect-video max-h-[calc(100%-80px)] flex justify-center items-center bg-background-elevated rounded-lg overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.5)] text-muted-foreground-dim text-lg font-sans">
          Select an example to get started
        </div>
      );
    }

    return (
      <>
        <div className="w-full flex-1 min-h-0 flex items-center justify-center bg-black/40 rounded-lg overflow-hidden shadow-[0_0_60px_rgba(0,0,0,0.5)]">
          <Player
            ref={playerRef}
            key={Component.toString()}
            component={Component}
            durationInFrames={durationInFrames}
            fps={fps}
            compositionHeight={dimensions.height}
            compositionWidth={dimensions.width}
            style={{
              height: "100%",
              width: "auto",
              maxWidth: "100%",
              aspectRatio: `${dimensions.width}/${dimensions.height}`,
              backgroundColor: "transparent",
            }}
            controls
            autoPlay
            loop
            errorFallback={renderErrorFallback}
            spaceKeyToPlayOrPause={false}
            clickToPlay={false}
            initiallyMuted
          />
        </div>
        <div className="flex items-center justify-between gap-6 mt-4">
          <RenderControls Component={Component} width={dimensions.width} height={dimensions.height}
            code={code}
            durationInFrames={durationInFrames}
            fps={fps}
          />
          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-border bg-background-elevated p-0.5 text-xs">
              {(["16:9", "9:16", "1:1"] as const).map((ratio) => (
                <button
                  key={ratio}
                  type="button"
                  onClick={() => setAspectRatio(ratio)}
                  className={`px-2.5 py-1 rounded-md font-medium transition-colors ${
                    aspectRatio === ratio
                      ? "bg-cyan-500/20 text-cyan-400"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {ratio}
                </button>
              ))}
            </div>
            <SettingsModal
            durationInFrames={durationInFrames}
            onDurationChange={onDurationChange}
            fps={fps}
            onFpsChange={onFpsChange}
          />
          </div>
        </div>
      </>
    );
  };

  return (
    <div className="flex flex-col bg-background min-w-0 h-full">
      <div className="w-full h-full flex flex-col">{renderContent()}</div>
    </div>
  );
};
