import { renderStillOnWeb } from "@remotion/web-renderer";
import type { ComponentType } from "react";

interface CaptureConfig {
  width: number;
  height: number;
  fps: number;
  durationInFrames: number;
}

export async function captureFrame(
  Component: ComponentType,
  frame: number,
  config: CaptureConfig,
): Promise<string> {
  const blob = await (
    await renderStillOnWeb({
      composition: {
        component: Component,
        id: "frame-capture",
        width: config.width,
        height: config.height,
        fps: config.fps,
        durationInFrames: config.durationInFrames,
      },
      frame,
      scale: 0.5,
      inputProps: {},
    })
  ).blob({ format: "jpeg" });

  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  const base64 = btoa(binary);
  return `data:image/jpeg;base64,${base64}`;
}

function autoCutoutStudioBackground(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
): boolean {
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;

  const borderSamples: Array<Array<number>> = [];
  const stepX = Math.max(1, Math.floor(width / 20));
  const stepY = Math.max(1, Math.floor(height / 20));

  for (let x = 0; x < width; x += stepX) {
    const topIdx = x * 4;
    const botIdx = ((height - 1) * width + x) * 4;
    borderSamples.push(Array(data[topIdx], data[topIdx + 1], data[topIdx + 2]));
    borderSamples.push(Array(data[botIdx], data[botIdx + 1], data[botIdx + 2]));
  }
  for (let y = 0; y < height; y += stepY) {
    const leftIdx = (y * width) * 4;
    const rightIdx = (y * width + (width - 1)) * 4;
    borderSamples.push(Array(data[leftIdx], data[leftIdx + 1], data[leftIdx + 2]));
    borderSamples.push(Array(data[rightIdx], data[rightIdx + 1], data[rightIdx + 2]));
  }

  const corners = Array(
    0,
    (width - 1) * 4,
    ((height - 1) * width) * 4,
    ((height - 1) * width + (width - 1)) * 4,
  );
  let bgR = 0, bgG = 0, bgB = 0;
  for (const idx of corners) {
    bgR += data[idx];
    bgG += data[idx + 1];
    bgB += data[idx + 2];
  }
  bgR = Math.round(bgR / 4);
  bgG = Math.round(bgG / 4);
  bgB = Math.round(bgB / 4);

  const colorDist = (r: number, g: number, b: number) =>
    Math.sqrt((r - bgR) ** 2 + (g - bgG) ** 2 + (b - bgB) ** 2);

  let matchingBorder = 0;
  for (const sample of borderSamples) {
    if (colorDist(sample[0], sample[1], sample[2]) < 42) matchingBorder++;
  }
  if (matchingBorder / borderSamples.length < 0.65) {
    return false;
  }

  const totalPixels = width * height;
  const visited = new Uint8Array(totalPixels);
  const bgMask = new Uint8Array(totalPixels);
  const queue = new Int32Array(totalPixels);
  let head = 0;
  let tail = 0;

  const hardThreshold = 34;
  const softThreshold = 62;

  const tryPush = (px: number, py: number) => {
    const pos = py * width + px;
    if (visited[pos]) return;
    visited[pos] = 1;
    const i = pos * 4;
    const d = colorDist(data[i], data[i + 1], data[i + 2]);
    if (d <= softThreshold) {
      bgMask[pos] = d <= hardThreshold ? 2 : 1;
      if (d <= hardThreshold) {
        queue[tail++] = pos;
      }
    }
  };

  for (let x = 0; x < width; x++) {
    tryPush(x, 0);
    tryPush(x, height - 1);
  }
  for (let y = 0; y < height; y++) {
    tryPush(0, y);
    tryPush(width - 1, y);
  }

  while (head < tail) {
    const pos = queue[head++];
    const x = pos % width;
    const y = (pos - x) / width;
    if (x > 0) tryPush(x - 1, y);
    if (x < width - 1) tryPush(x + 1, y);
    if (y > 0) tryPush(x, y - 1);
    if (y < height - 1) tryPush(x, y + 1);
  }

  for (let pos = 0; pos < totalPixels; pos++) {
    if (bgMask[pos] === 2) {
      data[pos * 4 + 3] = 0;
    } else if (bgMask[pos] === 1) {
      const i = pos * 4;
      const d = colorDist(data[i], data[i + 1], data[i + 2]);
      const alphaRatio = Math.min(1, Math.max(0, (d - hardThreshold) / (softThreshold - hardThreshold)));
      data[i + 3] = Math.round(data[i + 3] * alphaRatio);
    }
  }

  ctx.putImageData(imgData, 0, 0);
  return true;
}

export async function fileToBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      if (typeof window === "undefined" || !file.type.startsWith("image/")) {
        resolve(dataUrl);
        return;
      }
      const img = new window.Image();
      img.onload = () => {
        const MAX_DIM = 1100;
        let { width, height } = img;
        if (width > MAX_DIM || height > MAX_DIM) {
          if (width > height) {
            height = Math.round((height * MAX_DIM) / width);
            width = MAX_DIM;
          } else {
            width = Math.round((width * MAX_DIM) / height);
            height = MAX_DIM;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          resolve(dataUrl);
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);

        const wasCutout = autoCutoutStudioBackground(ctx, width, height);
        if (wasCutout) {
          resolve(canvas.toDataURL("image/png"));
          return;
        }

        const outputType = file.type === "image/png" ? "image/png" : "image/jpeg";
        const compressed = canvas.toDataURL(outputType, 0.85);
        if (compressed.length > 700000 && outputType === "image/png") {
          resolve(canvas.toDataURL("image/jpeg", 0.82));
        } else {
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl);
        }
      };
      img.onerror = () => resolve(dataUrl);
      img.src = dataUrl;
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
