import { useCallback, useMemo, useState } from "react";
import { renderMediaOnWeb } from "@remotion/web-renderer";
import { resolveUploadedAssets } from "../remotion/compiler";
import { runQualityGate } from "../remotion/quality-guard";

export type State =
  | { status: "init" }
  | { status: "invoking" }
  | { renderId: string; bucketName: string; progress: number; status: "rendering" }

  | { renderId: string | null; status: "error"; error: Error }
  | { url: string; size: number; status: "done" };

function extractImageSources(resolvedCode: string): string[] {
  const sources = new Set<string>();
  const unresolvedMatches = resolvedCode.match(/__UPLOADED_IMAGE_\d+__/g);
  if (unresolvedMatches) {
    unresolvedMatches.forEach((m) => sources.add(m));
  }
  const srcRegex = /src\s*=\s*(?:\{\s*)?["']([^"']+)["']/g;
  let match: RegExpExecArray | null;
  while ((match = srcRegex.exec(resolvedCode)) !== null) {
    const val = match[1].trim();
    if (
      val.startsWith("data:image/") ||
      val.startsWith("blob:") ||
      val.startsWith("http://") ||
      val.startsWith("https://") ||
      val.startsWith("/")
    ) {
      sources.add(val);
    }
  }
  return Array.from(sources);
}

function preloadAndVerifyImage(src: string): Promise<void> {
  if (src.startsWith("__UPLOADED_IMAGE_")) {
    return Promise.reject(
      new Error(`Missing uploaded image asset (${src}). Please re-upload your image before exporting.`),
    );
  }
  return new Promise((resolve, reject) => {
    const img = new window.Image();
    if (src.startsWith("http://") || src.startsWith("https://")) {
      img.crossOrigin = "anonymous";
    }
    const timeout = setTimeout(() => {
      reject(new Error(`Timed out loading image asset: ${src.slice(0, 80)}`));
    }, 15000);

    img.onload = () => {
      clearTimeout(timeout);
      if (img.naturalWidth === 0) {
        reject(new Error(`Image asset loaded with invalid dimensions: ${src.slice(0, 80)}`));
      } else {
        resolve();
      }
    };
    img.onerror = () => {
      clearTimeout(timeout);
      const label = src.startsWith("data:") ? "Uploaded image (data URL)" : src;
      reject(new Error(`Failed to load required image asset: ${label}`));
    };
    img.src = src;
  });
}

export const useRendering = (inputProps: {
  code: string;
  durationInFrames: number;
  fps: number;
  width?: number;
  height?: number;
  Component?: React.ComponentType | null;
}) => {
  const [state, setState] = useState<State>({ status: "init" });

  const renderMedia = useCallback(async () => {
    if (!inputProps.Component) {
      setState({
        status: "error",
        renderId: null,
        error: new Error("Component not ready for rendering"),
      });
      return;
    }

    setState({
      status: "rendering",
      renderId: "local",
      bucketName: "browser",
      progress: 0,
    });

    try {
      const resolvedCode = resolveUploadedAssets(inputProps.code || "");
      const hasUploadedImages =
        typeof window !== "undefined" &&
        Array.isArray((window as any).__VIDCODY_UPLOADED_IMAGES__) &&
        (window as any).__VIDCODY_UPLOADED_IMAGES__.length > 0;
      const gateReport = runQualityGate(resolvedCode, {
        hasUploadedImages,
        totalFrames: inputProps.durationInFrames,
      });
      const blockingErrors = gateReport.issues.filter((i) => i.severity === "error" && !i.autoFixed);
      if (blockingErrors.length > 0) {
        throw new Error(blockingErrors.map((e) => e.message).join(" | "));
      }
      const imageSources = extractImageSources(resolvedCode);
      if (imageSources.length > 0) {
        await Promise.all(imageSources.map(preloadAndVerifyImage));
      }

      const { getBlob } = await renderMediaOnWeb({
        composition: {
          component: inputProps.Component,
          durationInFrames: inputProps.durationInFrames,
          fps: inputProps.fps,
          width: inputProps.width || 1920,
          height: inputProps.height || 1080,
          id: "GeneratedVideo",
        },
        inputProps: {},
        onProgress: ({ renderedFrames, encodedFrames }) => {
          const total = inputProps.durationInFrames * 2;
          setState((prev) =>
            prev.status === "rendering"
              ? {
                  ...prev,
                  progress: Math.min(
                    0.99,
                    (renderedFrames + encodedFrames) / Math.max(1, total),
                  ),
                }
              : prev,
          );
        },
      });

      const blob = await getBlob();
      setState({
        status: "done",
        url: URL.createObjectURL(blob),
        size: blob.size,
      });
    } catch (err) {
      setState({
        status: "error",
        renderId: null,
        error: err instanceof Error ? err : new Error(String(err)),
      });
    }
  }, [inputProps]);

  const undo = useCallback(() => setState({ status: "init" }), []);

  return useMemo(
    () => ({ renderMedia, state, undo }),
    [renderMedia, state, undo],
  );
};
