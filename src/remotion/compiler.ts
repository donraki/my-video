import * as Babel from "@babel/standalone";
import { Lottie } from "@remotion/lottie";
import * as RemotionShapes from "@remotion/shapes";
import { ThreeCanvas } from "@remotion/three";
import {
  TransitionSeries,
  linearTiming,
  springTiming,
} from "@remotion/transitions";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { fade } from "@remotion/transitions/fade";
import { flip } from "@remotion/transitions/flip";
import { slide } from "@remotion/transitions/slide";
import { wipe } from "@remotion/transitions/wipe";
import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  AbsoluteFill,
  Img,
  Sequence,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import * as THREE from "three";
import { runQualityGate, type QualityIssue } from "./quality-guard";
import { CameraRig, ParallaxScene, ParticleField, ProductStage, ProductReveal, FloatingProductComposition, SmartphoneShowcase, KineticText, WordReveal, TextMaskReveal, AnimatedCounter, MaskReveal, ShapeWipeTransition, ZoomTransition, WhipTransition, LightSweep, BackgroundGrid, MOTION_PRESETS, useStagger } from "./motion-engine";

export interface CompilationResult {
  Component: React.ComponentType | null;
  error: string | null;
  warnings?: QualityIssue[];
  requiresVisualFrameCheck?: boolean;
}

// Normalize top-level ES6 imports/exports into a clean module body and resolve the root component name
function prepareModuleSource(code: string): { moduleCode: string; componentName: string } {
  let cleaned = code;

  // Strip accidental imports of built-in Motion Engine helpers from any module
  cleaned = cleaned.replace(
    /import\s*\{[^}]*(?:CameraRig|ParallaxScene|ParticleField|ProductStage|ProductReveal|FloatingProductComposition|SmartphoneShowcase|KineticText|WordReveal|TextMaskReveal|AnimatedCounter|MaskReveal|ShapeWipeTransition|ZoomTransition|WhipTransition|LightSweep|BackgroundGrid|MOTION_PRESETS|useStagger)[^}]*\}\s*from\s*["'][^"']+["'];?/g,
    "",
  );

  // Remove type imports: import type { ... } from "...";
  cleaned = cleaned.replace(/import\s+type\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["'];?/g, "");
  // Remove combined default + named imports: import X, { ... } from "...";
  cleaned = cleaned.replace(/import\s+\w+\s*,\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["'];?/g, "");
  // Remove multi-line named imports: import { ... } from "...";
  cleaned = cleaned.replace(/import\s*\{[\s\S]*?\}\s*from\s*["'][^"']+["'];?/g, "");
  // Remove namespace imports: import * as X from "...";
  cleaned = cleaned.replace(/import\s+\*\s+as\s+\w+\s+from\s*["'][^"']+["'];?/g, "");
  // Remove default imports: import X from "...";
  cleaned = cleaned.replace(/import\s+\w+\s+from\s*["'][^"']+["'];?/g, "");
  // Remove side-effect imports: import "...";
  cleaned = cleaned.replace(/import\s*["'][^"']+["'];?/g, "");

  let detectedName = "";

  // 1. Check for standalone default export identifier: export default MyAnimation;
  const defaultIdentMatch = cleaned.match(/^\s*export\s+default\s+([A-Z][A-Za-z0-9_]*)\s*;?\s*$/m);
  if (defaultIdentMatch) {
    detectedName = defaultIdentMatch[1];
    cleaned = cleaned.replace(/^\s*export\s+default\s+[A-Z][A-Za-z0-9_]*\s*;?\s*$/gm, "");
  }

  // 2. Check for named export list: export { MyAnimation }; or export { MyAnimation as default };
  const namedListMatch = cleaned.match(/^\s*export\s*\{\s*([A-Z][A-Za-z0-9_]*)(?:\s+as\s+\w+)?\s*\}\s*;?\s*$/m);
  if (namedListMatch) {
    if (!detectedName) detectedName = namedListMatch[1];
    cleaned = cleaned.replace(/^\s*export\s*\{[^}]*\}\s*;?\s*$/gm, "");
  }

  // 3. Check for inline default export function/const: export default function Name(...) or export default const Name = ...
  cleaned = cleaned.replace(
    /^(\s*)export\s+default\s+(function|const)\s+([A-Z][A-Za-z0-9_]*)/gm,
    (_, indent, kind, name) => {
      if (!detectedName) detectedName = name;
      return `${indent}${kind} ${name}`;
    },
  );

  // 4. Check for anonymous default export: export default () => { ... } or export default function() { ... }
  if (/^\s*export\s+default\s+(?:function\s*\(|\()/m.test(cleaned)) {
    detectedName = "DynamicAnimation";
    cleaned = cleaned.replace(
      /^(\s*)export\s+default\s+(?=function\s*\(|\()/m,
      "$1const DynamicAnimation = ",
    );
  }

  // 5. Check for inline named export: export const MyAnimation = ... or export function MyAnimation(...)
  cleaned = cleaned.replace(
    /^(\s*)export\s+(const|function)\s+([A-Z][A-Za-z0-9_]*)/gm,
    (_, indent, kind, name) => {
      if (!detectedName) detectedName = name;
      return `${indent}${kind} ${name}`;
    },
  );

  // 6. Fallback when component has no export keyword at all
  if (!detectedName) {
    if (/\b(?:const|function)\s+MyAnimation\b/.test(cleaned)) {
      detectedName = "MyAnimation";
    } else {
      const topLevelComponents = Array.from(
        cleaned.matchAll(/^(?:const|function)\s+([A-Z][A-Za-z0-9_]*)\b/gm),
      ).map((m) => m[1]);
      detectedName =
        topLevelComponents.length > 0
          ? topLevelComponents[topLevelComponents.length - 1]
          : "MyAnimation";
    }
  }

  return {
    moduleCode: cleaned.trim(),
    componentName: detectedName,
  };
}

export function resolveUploadedAssets(code: string): string {
  if (typeof window === "undefined") return code;
  let images: string[] = (window as any).__VIDCODY_UPLOADED_IMAGES__ || [];
  if ((!images || images.length === 0) && window.sessionStorage) {
    try {
      const saved =
        sessionStorage.getItem("vidcodyUploadedImages") ||
        sessionStorage.getItem("initialAttachedImages");
      if (saved) {
        images = JSON.parse(saved);
        (window as any).__VIDCODY_UPLOADED_IMAGES__ = images;
      }
    } catch {
      // ignore storage errors
    }
  }
  if (!images || images.length === 0) return code;

  let resolved = code;
  images.forEach((dataUrl, idx) => {
    const token = `__UPLOADED_IMAGE_${idx}__`;
    resolved = resolved.split(token).join(dataUrl);
  });

  // Fallback: if AI still emitted remotion-assets.b-cdn.net placeholder while user uploaded an image, replace with user image
  resolved = resolved.replace(
    /https?:\/\/remotion-assets\.b-cdn\.net\/[^"'\s)]+/g,
    images[0],
  );
  return resolved;
}

// Standalone compile function for use outside React components
export function compileCode(code: string): CompilationResult {
  if (!code?.trim()) {
    return { Component: null, error: "No code provided" };
  }

  try {
    const resolvedCode = resolveUploadedAssets(code);
    const hasUploadedImages =
      typeof window !== "undefined" &&
      Array.isArray((window as any).__VIDCODY_UPLOADED_IMAGES__) &&
      (window as any).__VIDCODY_UPLOADED_IMAGES__.length > 0;
    const gateReport = runQualityGate(resolvedCode, { hasUploadedImages });
    const unfixedErrors = gateReport.issues.filter((i) => i.severity === "error" && !i.autoFixed);
    if (unfixedErrors.length > 0) {
      return {
        Component: null,
        error: unfixedErrors.map((e) => e.message).join(" | "),
        warnings: gateReport.issues.filter((i) => i.severity === "warning"),
        requiresVisualFrameCheck: gateReport.requiresVisualFrameCheck,
      };
    }
    const warnings = gateReport.issues.filter((i) => i.severity === "warning");
    if (warnings.length > 0) {
      console.warn("[Quality Gate Warnings - Visual frame inspection recommended]:", warnings);
    }
    const { moduleCode, componentName } = prepareModuleSource(gateReport.sanitizedCode);
    const wrappedSource = moduleCode;

    const transpiled = Babel.transform(wrappedSource, {
      presets: ["react", "typescript"],
      filename: "dynamic-animation.tsx",
    });

    if (!transpiled.code) {
      return { Component: null, error: "Transpilation failed" };
    }

    const safeInterpolate = (
      input: number,
      inputRange: readonly number[],
      outputRange: readonly number[],
      options?: Parameters<typeof interpolate>[3],
    ) => {
      if (!Array.isArray(inputRange) || inputRange.length < 2) {
        return interpolate(input, inputRange, outputRange, options);
      }
      const fixedInput = [...inputRange];
      for (let i = 1; i < fixedInput.length; i++) {
        if (fixedInput[i] <= fixedInput[i - 1]) {
          fixedInput[i] = fixedInput[i - 1] + 0.0001;
        }
      }
      return interpolate(input, fixedInput, outputRange, options);
    };

    const Remotion = {
      AbsoluteFill,
      interpolate: safeInterpolate,
      useCurrentFrame,
      useVideoConfig,
      spring,
      Sequence,
      Img,
    };

    const wrappedCode = `${transpiled.code}\nreturn typeof ${componentName} !== "undefined" ? ${componentName} : null;`;

    const createComponent = new Function(
      "React",
      "Remotion",
      "RemotionShapes",
      "Lottie",
      "ThreeCanvas",
      "THREE",
      "AbsoluteFill",
      "interpolate",
      "useCurrentFrame",
      "useVideoConfig",
      "spring",
      "Sequence",
      "Img",
      "useState",
      "useEffect",
      "useMemo",
      "useRef",
      "Rect",
      "Circle",
      "Triangle",
      "Star",
      "Polygon",
      "Ellipse",
      "Heart",
      "Pie",
      "makeRect",
      "makeCircle",
      "makeTriangle",
      "makeStar",
      "makePolygon",
      "makeEllipse",
      "makeHeart",
      "makePie",
      // Transitions
      "TransitionSeries",
      "linearTiming",
      "springTiming",
      "fade",
      "slide",
      "wipe",
      "flip",
      "clockWipe",
      "CameraRig",
      "ParallaxScene",
      "ParticleField",
      "ProductStage",
      "ProductReveal",
      "FloatingProductComposition",
      "SmartphoneShowcase",
      "KineticText",
      "WordReveal",
      "TextMaskReveal",
      "AnimatedCounter",
      "MaskReveal",
      "ShapeWipeTransition",
      "ZoomTransition",
      "WhipTransition",
      "LightSweep",
      "BackgroundGrid",
      "MOTION_PRESETS",
      "useStagger",
      wrappedCode,
    );

    const Component = createComponent(
      React,
      Remotion,
      RemotionShapes,
      Lottie,
      ThreeCanvas,
      THREE,
      AbsoluteFill,
      safeInterpolate,
      useCurrentFrame,
      useVideoConfig,
      spring,
      Sequence,
      Img,
      useState,
      useEffect,
      useMemo,
      useRef,
      RemotionShapes.Rect,
      RemotionShapes.Circle,
      RemotionShapes.Triangle,
      RemotionShapes.Star,
      RemotionShapes.Polygon,
      RemotionShapes.Ellipse,
      RemotionShapes.Heart,
      RemotionShapes.Pie,
      RemotionShapes.makeRect,
      RemotionShapes.makeCircle,
      RemotionShapes.makeTriangle,
      RemotionShapes.makeStar,
      RemotionShapes.makePolygon,
      RemotionShapes.makeEllipse,
      RemotionShapes.makeHeart,
      RemotionShapes.makePie,
      // Transitions
      TransitionSeries,
      linearTiming,
      springTiming,
      fade,
      slide,
      wipe,
      flip,
      clockWipe,
      CameraRig,
      ParallaxScene,
      ParticleField,
      ProductStage,
      ProductReveal,
      FloatingProductComposition,
      SmartphoneShowcase,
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
      MOTION_PRESETS,
      useStagger,
    );

    if (typeof Component !== "function") {
      return {
        Component: null,
        error: "Code must be a function that returns a React component",
      };
    }

    return { Component, error: null, warnings, requiresVisualFrameCheck: gateReport.requiresVisualFrameCheck };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown compilation error";
    return { Component: null, error: errorMessage };
  }
}
