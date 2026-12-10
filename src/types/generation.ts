export const MODELS = [
  { id: "gpt-5.2:none", name: "vidcody AI (Fast)" },
  { id: "gpt-5.2:low", name: "vidcody AI (Fast)" },
  { id: "gpt-5.2:medium", name: "vidcody AI (Fast)" },
  { id: "gpt-5.2:high", name: "vidcody AI (Fast)" },
  { id: "gpt-5.2-pro:medium", name: "vidcody AI Pro" },
  { id: "gpt-5.2-pro:high", name: "vidcody AI Pro" },
  { id: "gpt-5.2-pro:xhigh", name: "vidcody AI Pro" },
] as const;

export type ModelId = (typeof MODELS)[number]["id"];

export type StreamPhase = "idle" | "reasoning" | "generating";

export type GenerationErrorType = "validation" | "api";
