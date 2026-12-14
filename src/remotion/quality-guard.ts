export interface QualityIssue {
  severity: "error" | "warning";
  code: string;
  message: string;
  autoFixed: boolean;
}

export interface QualityReport {
  sanitizedCode: string;
  issues: QualityIssue[];
  requiresVisualFrameCheck: boolean;
}

const MOTION_GLOBALS = [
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
];

/**
 * Stage 3: Automatic Quality Gate
 * Separates confirmed errors from non-blocking warnings, applies ONLY guaranteed-safe auto-fixes,
 * and flags visual layout aspects that require human/frame inspection.
 */
export function runQualityGate(
  rawCode: string,
  options?: { hasUploadedImages?: boolean; totalFrames?: number },
): QualityReport {
  let code = rawCode || "";
  const issues: QualityIssue[] = [];

  // 1. [Safe Auto-Fix] Strip accidental imports of globally injected Motion Engine components
  const importRegex = new RegExp(
    `import\\s*\\{[^}]*(?:${MOTION_GLOBALS.join("|")})[^}]*\\}\\s*from\\s*["'][^"']+["'];?`,
    "g",
  );
  if (importRegex.test(code)) {
    code = code.replace(importRegex, "");
    issues.push({
      severity: "error",
      code: "INVALID_MOTION_IMPORT",
      message: "Removed invalid import of globally pre-injected Motion Engine components.",
      autoFixed: true,
    });
  }

  // 2. [Confirmed Error - Do NOT fabricate assets] Detect missing uploaded image placeholders
  const placeholderMatches = code.match(/__UPLOADED_IMAGE_\d+__/g);
  if (placeholderMatches && !options?.hasUploadedImages) {
    issues.push({
      severity: "error",
      code: "MISSING_UPLOADED_ASSET",
      message: `Code references ${Array.from(new Set(placeholderMatches)).join(", ")} but no image was uploaded.`,
      autoFixed: false,
    });
  }

  // 3. [Safe Auto-Fix] Ensure durationInFrames is destructured when referenced
  if (
    code.includes("durationInFrames") &&
    /const\s*\{([^}]*)\}\s*=\s*useVideoConfig\(\)/.test(code) &&
    !/const\s*\{[^}]*\bdurationInFrames\b[^}]*\}\s*=\s*useVideoConfig\(\)/.test(code)
  ) {
    code = code.replace(
      /const\s*\{([^}]*)\}\s*=\s*useVideoConfig\(\)/,
      (_, inner) => `const { ${inner.trim()}, durationInFrames } = useVideoConfig()`,
    );
    issues.push({
      severity: "error",
      code: "MISSING_DURATION_HOOK",
      message: "Added missing durationInFrames destructuring from useVideoConfig().",
      autoFixed: true,
    });
  }

  // 4. [Warning + Safe Clamp] High particle density check
  const highParticleMatch = code.match(/<ParticleField[^>]*\bcount\s*=\s*\{\s*(\d+)\s*\}/);
  if (highParticleMatch && parseInt(highParticleMatch[1], 10) > 40) {
    code = code.replace(
      /(<ParticleField[^>]*\bcount\s*=\s*\{)\s*(\d+)\s*(\})/g,
      (_, p1, num, p3) => `${p1}${Math.min(40, parseInt(num, 10))}${p3}`,
    );
    issues.push({
      severity: "warning",
      code: "HIGH_PARTICLE_DENSITY",
      message: `Clamped ParticleField count from ${highParticleMatch[1]} to 40 for smooth browser export.`,
      autoFixed: true,
    });
  }

  // 5. [Warning] Timeline coverage check (detects hardcoded Sequence durations ending early)
  const seqMatches = Array.from(
    code.matchAll(/<Sequence[^>]*\bfrom\s*=\s*\{\s*(\d+)\s*\}[^>]*\bdurationInFrames\s*=\s*\{\s*(\d+)\s*\}/g),
  );
  if (seqMatches.length > 0 && options?.totalFrames) {
    const maxEnd = seqMatches.reduce(
      (max, m) => Math.max(max, parseInt(m[1], 10) + parseInt(m[2], 10)),
      0,
    );
    if (maxEnd > 0 && maxEnd < options.totalFrames - 5) {
      issues.push({
        severity: "warning",
        code: "EARLY_TIMELINE_END",
        message: `Last hardcoded <Sequence> ends at frame ${maxEnd}, before video duration (${options.totalFrames} frames).`,
        autoFixed: false,
      });
    }
  }

  // 6. [Warning] Illogical negative or zero dimensions check
  if (/(?:width|height)\s*:\s*(?:0|-\d+)\b/.test(code)) {
    issues.push({
      severity: "warning",
      code: "ILLOGICAL_DIMENSIONS",
      message: "Detected zero or negative width/height style value.",
      autoFixed: false,
    });
  }

  return {
    sanitizedCode: code.trim(),
    issues,
    requiresVisualFrameCheck: true,
  };
}

export function runQualityControlGuard(rawCode: string): string {
  return runQualityGate(rawCode).sanitizedCode;
}
