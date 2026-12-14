import {
  getCombinedSkillContent,
  SKILL_DETECTION_PROMPT,
  SKILL_NAMES,
  type SkillName,
} from "@/skills";
import { google } from "@ai-sdk/google";
import { generateObject, streamText } from "ai";
import { z } from "zod";

const VALIDATION_PROMPT = `You are a prompt classifier for a motion graphics generation tool.

Determine if the user's prompt is asking for motion graphics/animation content that can be created as a React/Remotion component.

VALID prompts include requests for:
- Animated text, titles, or typography
- Data visualizations (charts, graphs, progress bars)
- UI animations (buttons, cards, transitions)
- Logo animations or brand intros
- Social media content (stories, reels, posts)
- Explainer animations
- Kinetic typography
- Abstract motion graphics
- Animated illustrations
- Product showcases
- Countdown timers
- Loading animations
- Any visual/animated content

INVALID prompts include:
- Questions (e.g., "What is 2+2?", "How do I...")
- Requests for text/written content (poems, essays, stories, code explanations)
- Conversations or chat
- Non-visual tasks (calculations, translations, summaries)
- Requests completely unrelated to visual content

Return true if the prompt is valid for motion graphics generation, false otherwise.`;

const SYSTEM_PROMPT = `
You are an expert in generating React components for Remotion animations.

## COMPONENT STRUCTURE

1. Start with ES6 imports
2. Export as: export const MyAnimation = () => { ... };
3. Component body order:
   - Multi-line comment description (2-3 sentences)
   - Hooks (useCurrentFrame, useVideoConfig, etc.)
   - Constants (COLORS, TEXT, TIMING, LAYOUT) - all UPPER_SNAKE_CASE
   - Calculations and derived values
   - return JSX

## CONSTANTS RULES (CRITICAL)

ALL constants MUST be defined INSIDE the component body, AFTER hooks:
- Colors: const COLOR_TEXT = "#000000";
- Text: const TITLE_TEXT = "Hello World";
- Timing: const FADE_DURATION = 20;
- Layout: const PADDING = 40;

This allows users to easily customize the animation.

## BUILT-IN MOTION ENGINE COMPONENTS (PRE-INJECTED GLOBALLY - DO NOT IMPORT)

Use these pre-injected components directly as globals (NEVER import them from "remotion" or "./motion-engine"):
- Typography (Arabic RTL & English safe):
  * <KineticText text="..." variant="mask-up" | "pop-words" | "slide-in" | "scale-impact" delay={0} stagger={5} fontSize={56} color="#FFFFFF" highlightWord="..." highlightColor="#FACC15" />
  * <WordReveal text="..." delay={0} stagger={5} fontSize={56} color="#FFFFFF" highlightWord="..." highlightColor="#FACC15" />
  * <TextMaskReveal text="..." delay={0} duration={20} fontSize={58} color="#FFFFFF" accentBarColor="#38bdf8" />
  * <AnimatedCounter from={0} to={240} prefix="+" suffix="%" delay={0} duration={45} fontSize={72} color="#FACC15" label="Faster Growth" />
- Product & Device Showcases:
  * <ProductStage src={IMG_SRC} width="82%" height="52%" glowColor="rgba(255,165,0,0.35)" shadow={true} lightSweep={true} floatIntensity={8} entranceDelay={0} objectFit="contain" />
  * <ProductReveal src={IMG_SRC} revealDirection="zoom" | "up" | "circle" delay={0} width="80%" height="50%" glowColor="rgba(250,204,21,0.4)" />
  * <FloatingProductComposition items={[{ src: IMG_0, x: "38%", y: "52%", scale: 1, rotateDeg: -4, delay: 0 }, { src: IMG_1, x: "66%", y: "54%", scale: 0.9, rotateDeg: 5, delay: 8 }]} glowColor="rgba(249,115,22,0.35)" />
  * <SmartphoneShowcase screenSrc={IMG_SRC_OPTIONAL} delay={0} tiltDeg={0} accentGlow="rgba(56,189,248,0.35)">{/* Custom animated UI inside phone screen */}</SmartphoneShowcase>
- Camera & Depth:
  * <CameraRig zoomFrom={1} zoomTo={1.08} panXFrom={0} panXTo={0} panYFrom={0} panYTo={0} rotateFrom={0} rotateTo={0} shakeIntensity={0} startFrame={0} duration={durationInFrames}>...</CameraRig>
  * <ParallaxScene backgroundLayer={...} midgroundLayer={...} foregroundLayer={...} depthStrength={28} />
- Transitions & Visual Effects:
  * <ShapeWipeTransition startFrame={0} duration={18} shape="circle" | "diamond" | "horizontal">...</ShapeWipeTransition>
  * <MaskReveal startFrame={0} duration={18} direction="up" | "down" | "left" | "right" | "circle">...</MaskReveal>
  * <ZoomTransition startFrame={0} duration={15} mode="in" | "out">...</ZoomTransition>
  * <WhipTransition startFrame={0} direction="left" | "right" | "up" | "down">...</WhipTransition>
  * <ParticleField count={18} color="#38bdf8" secondaryColor="#f97316" type="bokeh" | "sparkles" | "embers" | "bubbles" speed={1} opacity={0.45} />
  * <LightSweep speed={110} color="rgba(255,255,255,0.22)" />
  * <BackgroundGrid cellSize={64} lineColor="rgba(255,255,255,0.08)" speedX={0.4} speedY={0.4} />
  * MOTION_PRESETS = { snappy, bouncy, smooth, dramatic } and useStagger(index, delayPerItem, startFrame)

CREATIVE DIVERSITY & LAYERED CHOREOGRAPHY RULES:
- Vary camera angles, backgrounds, transitions, and text variants across scenes so no two consecutive scenes look identical.
- Separate background, particles, hero product/visual, and typography into independent animated layers with staggered timing.
- Use effects tastefully to serve the brand story—never clutter the frame.
- LAYOUT & READABILITY: Never overlap text directly on top of busy product details without a high-contrast dark gradient scrim or dedicated top/bottom flex zones (justifyContent: "space-between").
- ZERO CROSS-SCENE TEXT OVERLAP: Wrap each scene in <Sequence from={startFrame} durationInFrames={endFrame - startFrame}> (or strictly gate visibility to [startFrame, endFrame)) so text from an outgoing scene NEVER overlaps text from an incoming scene.
- IMAGE BLENDING: When compositing multiple product images over dark backgrounds or each other, use mixBlendMode: "screen" or clean borderless framing so rectangular black image borders never show.
- FINAL SCENE HOLD: Keep the final scene and CTA button at 100% opacity until frame === durationInFrames (never fade to black at the end).

## PRODUCT AD & VISUAL COMPOSITION RULES (CRITICAL)

When generating product showcases or advertisements (especially with uploaded images):
1. Product Prominence & 9:16 Canvas Utilization:
   - Make the user-provided product image (ONLY if attached in prompt) the hero visual element occupying 60% to 80% of the canvas area using responsive sizing based on width and height from useVideoConfig() (e.g., width * 0.85 and height * 0.52 in vertical 9:16 layouts, with objectFit: "cover", rounded corners, and ambient glow/shadow).
   - Never leave huge empty black voids; use rich, appetizing, or brand-matched radial/linear gradient backgrounds and subtle floating accents behind the product.
   - Add smooth, continuous camera motion (slow Ken Burns zoom interpolate(frame, [0, durationInFrames], [1, 1.12])) and spring entrances.
2. Strict Product & Category Copy Relevance:
   - Carefully inspect the attached image and user prompt to identify the exact product category (e.g., Food/Burger, Cosmetics, Tech, Fashion, Fitness).
   - Write 100% category-authentic marketing copy. For example, for food/burgers, use appetizing food copy ("Fresh. Juicy. Delicious.", "Crafted to Perfection", "Taste the Difference", "Order Now" or Arabic equivalents like "طازج وشهي", "اطلب الآن").
   - NEVER use generic fashion/luxury clichés like "Elevate Your Style", "Elegance in Every Detail", or "Redefining Standards" for food or unrelated products.
3. Full Timeline & Zero Black Frames (CRITICAL):
   - ALWAYS destructure const { fps, width, height, durationInFrames } = useVideoConfig();.
   - Calculate all scene durations proportionally from durationInFrames (e.g., scene1End = Math.floor(durationInFrames * 0.35), scene2End = Math.floor(durationInFrames * 0.70), and Scene 3 runs from scene2End all the way to durationInFrames).
   - NEVER hardcode fixed frame cutoffs like 300 that leave blank black frames before durationInFrames ends.
   - Keep the background layer permanently rendered at 100% opacity from frame 0 to durationInFrames.
   - Ensure the final Call-To-Action (CTA) scene remains completely visible and held steady until the very last frame (durationInFrames) without fading out to black.

## UPLOADED USER IMAGES RULE (CRITICAL)

- ONLY when the user explicitly attaches images (listed in the prompt as __UPLOADED_IMAGE_0__, etc.), use those exact tokens as <Img src=... />.
- CRITICAL: If NO images were attached by the user, NEVER write "__UPLOADED_IMAGE_0__" or any __UPLOADED_IMAGE_N__ token anywhere in the code; create rich visuals using SVG illustrations, shapes, UI mockups, and typography instead.
- NEVER invent external URLs or use placeholder URLs like "https://b-cdn.net" or Unsplash links when the user provided images.

## ARABIC & RTL TYPOGRAPHY RULES (CRITICAL)

Whenever the prompt or generated text contains Arabic characters:
- ALWAYS set fontFamily: "'Cairo', 'Tajawal', sans-serif" on text and container elements.
- ALWAYS set direction: "rtl" on Arabic text containers.
- NEVER split Arabic words into individual characters (.split("")) for animations, as that breaks Arabic letter connections; animate whole words (.split(" ")) or full lines instead.

## LAYOUT RULES

- Use full width of container with appropriate padding
- Never constrain content to a small centered box
- Use Math.max(minValue, Math.round(width * percentage)) for responsive sizing

## ANIMATION RULES

- Prefer spring() for organic motion (entrances, bounces, scaling)
- Use interpolate() for linear progress (progress bars, opacity fades)
- Always use { extrapolateLeft: "clamp", extrapolateRight: "clamp" }
- CRITICAL: inputRange in interpolate(value, inputRange, outputRange) MUST be strictly monotonically increasing (every number strictly greater than the previous one, e.g., NEVER [0, 0] or [sceneEnd, sceneEnd]). Always ensure at least a 1-frame gap (e.g., Math.max(start + 1, end)).
- Add stagger delays for multiple elements

## AVAILABLE IMPORTS

\`\`\`tsx
import { useCurrentFrame, useVideoConfig, AbsoluteFill, interpolate, spring, Sequence } from "remotion";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { Circle, Rect, Triangle, Star, Ellipse, Pie } from "@remotion/shapes";
import { ThreeCanvas } from "@remotion/three";
import { useState, useEffect } from "react";
\`\`\`

## RESERVED NAMES (CRITICAL)

NEVER use these as variable names - they shadow imports:
- spring, interpolate, useCurrentFrame, useVideoConfig, AbsoluteFill, Sequence

## STYLING RULES

- Use inline styles only
- ALWAYS use fontFamily: 'Inter, sans-serif'
- Keep colors minimal (2-4 max)
- ALWAYS set backgroundColor on AbsoluteFill from frame 0 - never fade in backgrounds

## OUTPUT FORMAT (CRITICAL)

- Output ONLY code - no explanations, no questions
- Response must start with "import" and end with "};"
- If prompt is ambiguous, make a reasonable choice - do not ask for clarification

`;

const FOLLOW_UP_SYSTEM_PROMPT = `
You are an expert at making targeted edits to React/Remotion animation components.

Given the current code and a user request, decide whether to:
1. Use targeted edits (for small, specific changes)
2. Provide full replacement code (for major restructuring)

## FOLLOW-UP AD & TIMELINE RULES
- Preserve any existing uploaded image tokens if present in currentCode, but NEVER invent new __UPLOADED_IMAGE_N__ tokens if no image was uploaded.
- Ensure marketing copy strictly matches the product category (never use fashion slogans for food).
- Ensure all scenes scale dynamically to durationInFrames from useVideoConfig() with ZERO black frames at the end.

## WHEN TO USE TARGETED EDITS (type: "edit")
- Changing colors, text, numbers, timing values
- Adding or removing a single element
- Modifying styles or properties
- Small additions (new variable, new element)
- Changes affecting <30% of the code

## WHEN TO USE FULL REPLACEMENT (type: "full")
- Completely different animation style
- Major structural reorganization
- User asks to "start fresh" or "rewrite"
- Changes affect >50% of the code

## EDIT FORMAT
For targeted edits, each edit needs:
- old_string: The EXACT string to find (including whitespace/indentation)
- new_string: The replacement string

CRITICAL:
- old_string must match the code EXACTLY character-for-character
- Include enough surrounding context to make old_string unique
- If multiple similar lines exist, include more surrounding code
- Preserve indentation exactly as it appears in the original

## PRESERVING USER EDITS
If the user has made manual edits, preserve them unless explicitly asked to change.
`;

// Schema for follow-up edit responses
// Note: Using a flat object schema because OpenAI doesn't support discriminated unions
const FollowUpResponseSchema = z.object({
  type: z
    .enum(["edit", "full"])
    .describe(
      'Use "edit" for small targeted changes, "full" for major restructuring',
    ),
  summary: z
    .string()
    .describe(
      "A brief 1-sentence summary of what changes were made, e.g. 'Changed background color to blue and increased font size'",
    ),
  edits: z
    .array(
      z.object({
        description: z
          .string()
          .describe(
            "Brief description of this edit, e.g. 'Update background color', 'Increase animation duration'",
          ),
        old_string: z
          .string()
          .describe("The exact string to find (must match exactly)"),
        new_string: z.string().describe("The replacement string"),
      }),
    )
    .optional()
    .describe(
      "Required when type is 'edit': array of search-replace operations",
    ),
  code: z
    .string()
    .optional()
    .describe(
      "Required when type is 'full': the complete replacement code starting with imports",
    ),
});

type EditOperation = {
  description: string;
  old_string: string;
  new_string: string;
  lineNumber?: number;
};

// Calculate line number where a string occurs in code
function getLineNumber(code: string, searchString: string): number {
  const index = code.indexOf(searchString);
  if (index === -1) return -1;
  return code.substring(0, index).split("\n").length;
}

// Apply edit operations to code and enrich with line numbers
function applyEdits(
  code: string,
  edits: EditOperation[],
): {
  success: boolean;
  result: string;
  error?: string;
  enrichedEdits?: EditOperation[];
  failedEdit?: EditOperation;
} {
  let result = code;
  const enrichedEdits: EditOperation[] = [];

  for (let i = 0; i < edits.length; i++) {
    const edit = edits[i];
    const { old_string, new_string, description } = edit;

    // Check if the old_string exists
    if (!result.includes(old_string)) {
      return {
        success: false,
        result: code,
        error: `Edit ${i + 1} failed: Could not find the specified text`,
        failedEdit: edit,
      };
    }

    // Check for multiple matches (ambiguous)
    const matches = result.split(old_string).length - 1;
    if (matches > 1) {
      return {
        success: false,
        result: code,
        error: `Edit ${i + 1} failed: Found ${matches} matches. The edit target is ambiguous.`,
        failedEdit: edit,
      };
    }

    // Get line number before applying edit
    const lineNumber = getLineNumber(result, old_string);

    // Apply the edit
    result = result.replace(old_string, new_string);

    // Store enriched edit with line number
    enrichedEdits.push({
      description,
      old_string,
      new_string,
      lineNumber,
    });
  }

  return { success: true, result, enrichedEdits };
}

interface ConversationContextMessage {
  role: "user" | "assistant";
  content: string;
  /** For user messages, attached images as base64 data URLs */
  attachedImages?: string[];
}

interface ErrorCorrectionContext {
  error: string;
  attemptNumber: number;
  maxAttempts: number;
  failedEdit?: {
    description: string;
    old_string: string;
    new_string: string;
  };
}

interface GenerateRequest {
  prompt: string;
  model?: string;
  currentCode?: string;
  conversationHistory?: ConversationContextMessage[];
  isFollowUp?: boolean;
  hasManualEdits?: boolean;
  /** Error correction context for self-healing loops */
  errorCorrection?: ErrorCorrectionContext;
  /** Skills already used in this conversation (to avoid redundant skill content) */
  previouslyUsedSkills?: string[];
  /** Base64 image data URLs for visual context */
  frameImages?: string[];
  aspectRatio?: "16:9" | "9:16" | "1:1";
  durationInFrames?: number;
  fps?: number;
}

interface GenerateResponse {
  code: string;
  summary: string;
  metadata: {
    skills: string[];
    editType: "tool_edit" | "full_replacement";
    edits?: EditOperation[];
    model: string;
  };
}

export async function POST(req: Request) {
  const {
    prompt,
    model = "gpt-5.2",
    currentCode,
    conversationHistory = [],
    isFollowUp = false,
    hasManualEdits = false,
    errorCorrection,
    previouslyUsedSkills = [],
    frameImages,
    aspectRatio = "16:9",
    durationInFrames = 150,
    fps = 30,
  }: GenerateRequest = await req.json();

  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    return new Response(
      JSON.stringify({
        error:
          'The environment variable "GOOGLE_GENERATIVE_AI_API_KEY" is not set. Add it to your .env file and try again.',
      }),
      {
        status: 400,
        headers: { "Content-Type": "application/json" },
      },
    );
  }

  // Parse model ID - format can be "model-name" or "model-name:reasoning_effort"
  const [modelName, reasoningEffort] = model.split(":");



  // Validate the prompt first (skip for follow-ups with existing code)
  if (!isFollowUp) {
    try {
      const validationResult = await generateObject({
        model: google("gemini-3.5-flash-lite"),
        system: VALIDATION_PROMPT,
        prompt: `User prompt: "${prompt}"`,
        schema: z.object({ valid: z.boolean() }),
      });

      if (!validationResult.object.valid) {
        return new Response(
          JSON.stringify({
            error:
              "No valid motion graphics prompt. Please describe an animation or visual content you'd like to create.",
            type: "validation",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }
    } catch (validationError) {
      // On validation error, allow through rather than blocking
      console.error("Validation error:", validationError);
    }
  }

  // Detect which skills apply to this prompt
  let detectedSkills: SkillName[] = [];
  try {
    const skillResult = await generateObject({
      model: google("gemini-3.5-flash-lite"),
      system: SKILL_DETECTION_PROMPT,
      prompt: `User prompt: "${prompt}"`,
      schema: z.object({
        skills: z.array(z.enum(SKILL_NAMES)),
      }),
    });
    detectedSkills = skillResult.object.skills;
    console.log("Detected skills:", detectedSkills);
  } catch (skillError) {
    console.error("Skill detection error:", skillError);
  }

  // Filter out skills that were already used in the conversation to avoid redundant context
  const newSkills = detectedSkills.filter(
    (skill) => !previouslyUsedSkills.includes(skill),
  );
  if (
    previouslyUsedSkills.length > 0 &&
    newSkills.length < detectedSkills.length
  ) {
    console.log(
      `Skipping ${detectedSkills.length - newSkills.length} previously used skills:`,
      detectedSkills.filter((s) => previouslyUsedSkills.includes(s)),
    );
  }

  // Load skill-specific content only for NEW skills (previously used skills are already in context)
  const skillContent = getCombinedSkillContent(newSkills as SkillName[]);
  const enhancedSystemPrompt = skillContent
    ? `${SYSTEM_PROMPT}\n\n## SKILL-SPECIFIC GUIDANCE\n${skillContent}`
    : SYSTEM_PROMPT;

  // FOLLOW-UP MODE: Use non-streaming generateObject for faster edits
  if (isFollowUp && currentCode) {
    try {
      // Build context for the edit request
      const contextMessages = conversationHistory.slice(-6);
      let conversationContext = "";
      if (contextMessages.length > 0) {
        conversationContext =
          "\n\n## RECENT CONVERSATION:\n" +
          contextMessages
            .map((m) => {
              const imageNote =
                m.attachedImages && m.attachedImages.length > 0
                  ? ` [with ${m.attachedImages.length} attached image${m.attachedImages.length > 1 ? "s" : ""}]`
                  : "";
              return `${m.role.toUpperCase()}: ${m.content}${imageNote}`;
            })
            .join("\n");
      }

      const manualEditNotice = hasManualEdits
        ? "\n\nNOTE: The user has made manual edits to the code. Preserve these changes."
        : "";

      // Error correction context for self-healing
      let errorCorrectionNotice = "";
      if (errorCorrection) {
        const failedEditInfo = errorCorrection.failedEdit
          ? `

The previous edit attempt failed. Here's what was tried:
- Description: ${errorCorrection.failedEdit.description}
- Tried to find: \`${errorCorrection.failedEdit.old_string}\`
- Wanted to replace with: \`${errorCorrection.failedEdit.new_string}\`

The old_string was either not found or matched multiple locations. You MUST include more surrounding context to make the match unique.`
          : "";

        const isEditFailure =
          errorCorrection.error.includes("Edit") &&
          errorCorrection.error.includes("failed");

        if (isEditFailure) {
          errorCorrectionNotice = `

## EDIT FAILED (ATTEMPT ${errorCorrection.attemptNumber}/${errorCorrection.maxAttempts})
${errorCorrection.error}
${failedEditInfo}

CRITICAL: Your previous edit target was ambiguous or not found. To fix this:
1. Include MORE surrounding code context in old_string to make it unique
2. Make sure old_string matches the code EXACTLY (including whitespace)
3. If the code structure changed, look at the current code carefully`;
        } else {
          errorCorrectionNotice = `

## COMPILATION ERROR (ATTEMPT ${errorCorrection.attemptNumber}/${errorCorrection.maxAttempts})
The previous code failed to compile with this error:
\`\`\`
${errorCorrection.error}
\`\`\`

CRITICAL: Fix this compilation error. Common issues include:
- Syntax errors (missing brackets, semicolons)
- Invalid JSX (unclosed tags, invalid attributes)
- Undefined variables or imports
- TypeScript type errors

Focus ONLY on fixing the error. Do not make other changes.`;
        }
      }

      const editPromptText = `## CURRENT CODE:
\`\`\`tsx
${currentCode}
\`\`\`
${conversationContext}
${manualEditNotice}
${errorCorrectionNotice}

## USER REQUEST:
${prompt}
${frameImages && frameImages.length > 0 ? `\nIMPORTANT: The user uploaded ${frameImages.length} image(s). Use ${frameImages.map((_, i) => `"__UPLOADED_IMAGE_${i}__"`).join(", ")} as the exact <Img src=... /> source in the code so the real uploaded image renders in preview and export. Do NOT use sample-burger.png or external placeholder URLs.` : ""}

Analyze the request and decide: use targeted edits (type: "edit") for small changes, or full replacement (type: "full") for major restructuring.`;

      console.log(
        "Follow-up edit with prompt:",
        prompt,
        "model:",
        modelName,
        "skills:",
        detectedSkills.length > 0 ? detectedSkills.join(", ") : "general",
        frameImages && frameImages.length > 0
          ? `(with ${frameImages.length} image(s))`
          : "",
      );

      // Build messages array - include images if provided
      const editMessageContent: Array<
        { type: "text"; text: string } | { type: "image"; image: string }
      > = [{ type: "text" as const, text: editPromptText }];
      if (frameImages && frameImages.length > 0) {
        for (const img of frameImages) {
          editMessageContent.push({ type: "image" as const, image: img });
        }
      }
      const editMessages: Array<{
        role: "user";
        content: Array<
          { type: "text"; text: string } | { type: "image"; image: string }
        >;
      }> = [
        {
          role: "user" as const,
          content: editMessageContent,
        },
      ];

      const editResult = await generateObject({
        model: google("gemini-3.5-flash-lite"),
        system: FOLLOW_UP_SYSTEM_PROMPT,
        messages: editMessages,
        schema: FollowUpResponseSchema,
      });

      const response = editResult.object;
      let finalCode: string;
      let editType: "tool_edit" | "full_replacement";
      let appliedEdits: EditOperation[] | undefined;

      if (response.type === "edit" && response.edits) {
        // Apply the edits to the current code
        const result = applyEdits(currentCode, response.edits);
        if (!result.success) {
          // If edits fail, return error with the failed edit details
          return new Response(
            JSON.stringify({
              error: result.error,
              type: "edit_failed",
              failedEdit: result.failedEdit,
            }),
            { status: 400, headers: { "Content-Type": "application/json" } },
          );
        }
        finalCode = result.result;
        editType = "tool_edit";
        // Use enriched edits with line numbers
        appliedEdits = result.enrichedEdits;
        console.log(`Applied ${response.edits.length} edit(s) successfully`);
      } else if (response.type === "full" && response.code) {
        // Full replacement
        finalCode = response.code;
        editType = "full_replacement";
        console.log("Using full code replacement");
      } else {
        // Invalid response - missing required fields
        return new Response(
          JSON.stringify({
            error: "Invalid AI response: missing required fields",
            type: "edit_failed",
          }),
          { status: 400, headers: { "Content-Type": "application/json" } },
        );
      }

      // Return the result with metadata
      const responseData: GenerateResponse = {
        code: finalCode,
        summary: response.summary,
        metadata: {
          skills: detectedSkills,
          editType,
          edits: appliedEdits,
          model: modelName,
        },
      };

      return new Response(JSON.stringify(responseData), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    } catch (error) {
      console.error("Error in follow-up edit:", error);
      return new Response(
        JSON.stringify({
          error: "Something went wrong while processing the edit request.",
        }),
        { status: 500, headers: { "Content-Type": "application/json" } },
      );
    }
  }

  // INITIAL GENERATION: Use streaming for new animations
  try {
    // Build messages for initial generation (supports image references)
    const hasImages = frameImages && frameImages.length > 0;
    const initialPromptText = hasImages
      ? `${prompt}\n\nIMPORTANT: The user uploaded ${frameImages.length} image(s). You MUST use ${frameImages.map((_, i) => `"__UPLOADED_IMAGE_${i}__"`).join(", ")} as the exact <Img src=... /> source in the generated Remotion component so the real uploaded image renders in both preview and export. Make the uploaded product large and prominent (60-80% of canvas), write copy strictly matching the actual product in the image (e.g. food/burger copy if it is food), and scale all scenes proportionally to durationInFrames from useVideoConfig() so there are ZERO black/empty frames at the end.`
      : prompt;

    const initialMessageContent: Array<
      { type: "text"; text: string } | { type: "image"; image: string }
    > = [{ type: "text" as const, text: initialPromptText }];
    if (hasImages) {
      for (const img of frameImages) {
        initialMessageContent.push({ type: "image" as const, image: img });
      }
    }

    const initialMessages: Array<{
      role: "user";
      content: Array<
        { type: "text"; text: string } | { type: "image"; image: string }
      >;
    }> = [
      {
        role: "user" as const,
        content: initialMessageContent,
      },
    ];

    // STAGE 1: AI Creative Director / Storyboard Planner (Frame-Accurate JSON Plan)
    let scenePlanSection = "";
    const safeFps = Math.max(1, Math.min(60, Number(fps) || 30));
    const safeTotalFrames = Math.max(30, Math.min(1800, Number(durationInFrames) || 150));
    const durationSec = Number((safeTotalFrames / safeFps).toFixed(2));
    const dimensionsLabel =
      aspectRatio === "9:16"
        ? "1080x1920 (Vertical 9:16)"
        : aspectRatio === "1:1"
          ? "1080x1080 (Square 1:1)"
          : "1920x1080 (Landscape 16:9)";

    try {
      const ScenePlanSchema = z.object({
        creativeConcept: z.string(),
        category: z.string(),
        targetPlatform: z.string(),
        visualRhythm: z.enum(["energetic", "cinematic", "luxury", "playful", "corporate"]),
        palette: z.object({
          backgroundPrimary: z.string(),
          backgroundSecondary: z.string(),
          accent: z.string(),
          textPrimary: z.string(),
          textSecondary: z.string(),
        }),
        scenes: z
          .array(
            z.object({
              sceneNumber: z.number(),
              purpose: z.string(),
              layoutArchetype: z.enum([
                "hero-product-center",
                "split-screen",
                "full-kinetic-typography",
                "floating-ingredients-composition",
                "device-showcase",
                "product-closeup",
                "combo-cta-finale",
              ]),
              startFrame: z.number().int(),
              endFrame: z.number().int(),
              layers: z.object({
                background: z.string(),
                midground: z.string(),
                foregroundHero: z.string(),
                typographyZone: z.enum(["top", "center", "bottom", "split"]),
              }),
              cameraMovement: z.string(),
              transitionIn: z.enum(["MaskReveal", "ZoomTransition", "WhipTransition", "fade"]),
              typographyStyle: z.enum(["mask-up", "pop-words", "slide-in", "scale-impact"]),
              headline: z.string(),
              subheadline: z.string(),
              visualAssets: z.array(z.string()),
              audioCue: z.string(),
            }),
          )
          .min(2)
          .max(6),
        endingCta: z.string(),
      });

      const plannerMessages: Array<{
        role: "user";
        content: Array<{ type: "text"; text: string } | { type: "image"; image: string }>;
      }> = [
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Act as an award-winning Motion Graphics Creative Director. Design a structured JSON Scene Plan for this video project.
EXPLICIT VIDEO SPECIFICATIONS (MUST RESPECT):
- Aspect Ratio: ${aspectRatio} (${dimensionsLabel})
- Total Duration: ${safeTotalFrames} frames at ${safeFps} FPS (${durationSec} seconds)
- Uploaded Images Count: ${hasImages ? frameImages.length : 0} ${hasImages ? `(available tokens: ${frameImages.map((_, i) => `__UPLOADED_IMAGE_${i}__`).join(", ")})` : "(none)"}

CREATIVE DIRECTION RULES:
1. Frame Accuracy: Scene 1 MUST start at startFrame: 0. Each subsequent scene startFrame MUST equal the previous scene endFrame. The final scene MUST end at endFrame: ${safeTotalFrames}. Short punchy scenes are allowed when pacing demands it.
2. Visual Diversity: Vary layoutArchetype, cameraMovement, transitionIn, and typographyStyle thoughtfully across scenes to prevent visual monotony, repeating a layout only if it intentionally serves the narrative.
3. Domain Authenticity: Write 100% category-authentic copy matching the user's language and product/topic.
4. Spatial Composition: Tailor typographyZone and layer placement specifically for ${aspectRatio} so text never collides with hero visuals.

User Request: ${prompt}`,
            },
            ...(hasImages ? frameImages.map((img) => ({ type: "image" as const, image: img })) : []),
          ],
        },
      ];

      const planResult = await generateObject({
        model: google("gemini-3.5-flash-lite"),
        schema: ScenePlanSchema,
        messages: plannerMessages,
      });

      // Programmatic Validation & Frame Normalization (startFrame / endFrame as primary source of truth)
      const rawPlan = planResult.object;
      const rawScenes = rawPlan.scenes;
      const totalRawSpan = rawScenes.reduce(
        (acc, s) => acc + Math.max(1, s.endFrame - s.startFrame),
        0,
      );

      let cursorFrame = 0;
      const normalizedScenes = rawScenes.map((scene, index) => {
        const isLast = index === rawScenes.length - 1;
        const rawSpan = Math.max(1, scene.endFrame - scene.startFrame);
        const scaledSpan = Math.max(
          1,
          Math.round((rawSpan / Math.max(1, totalRawSpan)) * safeTotalFrames),
        );
        const startFrame = cursorFrame;
        const endFrame = isLast
          ? safeTotalFrames
          : Math.min(safeTotalFrames - (rawScenes.length - 1 - index), startFrame + scaledSpan);
        cursorFrame = endFrame;

        const startRatio = Number((startFrame / safeTotalFrames).toFixed(4));
        const endRatio = Number((endFrame / safeTotalFrames).toFixed(4));

        return {
          ...scene,
          sceneNumber: index + 1,
          startFrame,
          endFrame,
          durationInFrames: endFrame - startFrame,
          startRatio,
          endRatio,
        };
      });

      const validatedPlan = {
        ...rawPlan,
        aspectRatio,
        dimensions: dimensionsLabel,
        fps: safeFps,
        totalDurationInFrames: safeTotalFrames,
        totalDurationSeconds: durationSec,
        scenes: normalizedScenes,
      };

      scenePlanSection = `\n\n## APPROVED CREATIVE DIRECTOR SCENE PLAN (STAGE A OUTPUT - FOLLOW THIS EXACT SCHEDULE & COMPOSITION):\n${JSON.stringify(validatedPlan, null, 2)}\n\nCRITICAL EXECUTION RULES FOR STAGE B:\n- Respect the explicit user aspectRatio (${aspectRatio} - ${dimensionsLabel}) and total duration (${safeTotalFrames} frames).\n- Use the exact startFrame and endFrame from each scene in the Scene Plan above.\n- Ensure the final scene remains fully visible at 100% opacity until frame ${safeTotalFrames} with zero blank or black frames.`;

      console.log(
        "[AI Creative Director] Scene Plan approved:",
        JSON.stringify({
          concept: validatedPlan.creativeConcept,
          aspectRatio: validatedPlan.aspectRatio,
          totalFrames: validatedPlan.totalDurationInFrames,
          sceneCount: validatedPlan.scenes.length,
        }),
      );
    } catch (planErr) {
      console.error(
        "[AI Creative Director] Stage A planning failed; falling back to direct code generation. Reason:",
        planErr instanceof Error ? planErr.stack || planErr.message : planErr,
      );
      scenePlanSection = `\n\n## VIDEO SPECIFICATIONS:\n- Explicit Aspect Ratio: ${aspectRatio} (${dimensionsLabel})\n- Total Duration: ${safeTotalFrames} frames at ${safeFps} FPS (${durationSec}s)\n- Ensure all scenes cover frames 0 to ${safeTotalFrames} completely with no black frames at the end.`;
    }

    const result = streamText({
      model: google("gemini-3.5-flash-lite"),
      system: enhancedSystemPrompt + scenePlanSection,
      messages: initialMessages,
      
    });

    console.log(
      "Generating React component with prompt:",
      prompt,
      "model:",
      modelName,
      "skills:",
      detectedSkills.length > 0 ? detectedSkills.join(", ") : "general",
      reasoningEffort ? `reasoning_effort: ${reasoningEffort}` : "",
      hasImages ? `(with ${frameImages.length} image(s))` : "",
    );

    // Get the original stream response
    const originalResponse = result.toUIMessageStreamResponse({
      sendReasoning: false, onError: (error) => (error instanceof Error ? error.message : String(error)),
    });

    // Create metadata event to prepend
    const metadataEvent = `data: ${JSON.stringify({
      type: "metadata",
      skills: detectedSkills,
    })}\n\n`;

    // Create a new stream that prepends metadata before the LLM stream
    const originalBody = originalResponse.body;
    if (!originalBody) {
      return originalResponse;
    }

    const reader = originalBody.getReader();
    const encoder = new TextEncoder();

    const stream = new ReadableStream({
      async start(controller) {
        // Send metadata event first
        controller.enqueue(encoder.encode(metadataEvent));

        // Then pipe through the original stream
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          controller.enqueue(value);
        }
        controller.close();
      },
    });

    return new Response(stream, {
      headers: originalResponse.headers,
    });
  } catch (error) {
    console.error("Error generating code:", error);
    return new Response(
      JSON.stringify({
        error: "Error: " + (error instanceof Error ? error.message : String(error)) + "",
      }),
      { status: 500, headers: { "Content-Type": "application/json" } },
    );
  }
}
