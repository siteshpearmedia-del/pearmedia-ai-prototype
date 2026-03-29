/**
 * @module constants
 * @description Prompt templates, TypeScript interfaces, and application configuration
 * for the Pear Media AI prototype. All AI system prompts and app-wide settings
 * are defined here to keep them centralized and easy to modify.
 *
 * Backend: Hugging Face free Inference API (no paid keys required).
 */

// ── Hugging Face Endpoint Configuration ─────────────────────────────────────

/**
 * Text generation uses the Together provider's OpenAI-compatible chat endpoint
 * routed through the HF router. This is the only free-tier text endpoint that
 * reliably works as of March 2026.
 */
export const HF_TEXT_CHAT_URL =
  "https://router.huggingface.co/together/v1/chat/completions";

/** Text generation model (Together serverless). */
export const HF_TEXT_MODEL = "Qwen/Qwen2.5-7B-Instruct-Turbo";

/** Base URL for HF native inference tasks (image gen, captioning). */
export const HF_INFERENCE_URL =
  "https://router.huggingface.co/hf-inference/models";

/** Text-to-image model (HF native inference). */
export const HF_IMAGE_MODEL = "black-forest-labs/FLUX.1-schnell";

/**
 * Image captioning models to try in order.  HF's image-to-text infra can be
 * flaky so we maintain a fallback chain.
 */
export const HF_CAPTION_MODELS = [
  "Salesforce/blip2-opt-2.7b",
  "Salesforce/blip-image-captioning-large",
  "nlpconnect/vit-gpt2-image-captioning",
];

// ── Prompt Templates ────────────────────────────────────────────────────────

/**
 * System prompt sent to the text model for prompt enhancement.
 * Instructs the model to transform a simple user request into a detailed,
 * 50-word image generation prompt including lighting, camera angle, and style.
 */
export const ENHANCEMENT_SYSTEM_PROMPT =
  "You are an expert prompt engineer for AI image generation. Transform the following simple request into a vivid, 50-word descriptive masterpiece. Include specific details about lighting (e.g., golden hour, soft ambient), camera angle (e.g., low angle, bird's eye view), and artistic style (e.g., cinematic, oil painting, cyberpunk). Output ONLY the enhanced prompt, no explanations.";

/**
 * Prompt template sent to the text model to convert a plain-text image caption
 * into a structured ImageAnalysis JSON object.
 *
 * @param caption - The caption produced by the captioning model.
 */
export const VISION_STRUCTURING_PROMPT = (caption: string): string =>
  `Given this image description: "${caption}"

Extract a JSON object with exactly these fields:
- "mainSubject": a short description of the main subject/objects
- "colorPalette": an array of 3-5 dominant colors as descriptive names
- "lighting": describe the lighting conditions
- "artisticStyle": the overall artistic style (e.g., Cyberpunk, Oil Painting, Minimalist, Photorealistic)
- "mood": the mood or atmosphere
- "composition": describe the composition and camera angle

Respond ONLY with valid JSON. No explanation, no markdown.`;

/**
 * Constructs an image-generation prompt from a completed image analysis.
 * Combines all analyzed properties into a single descriptive string
 * that requests a fresh stylistic variation of the original image.
 *
 * @param analysis - The structured analysis returned by vision analysis.
 * @returns A formatted prompt string for the image generation model.
 */
export const VARIATION_PROMPT_TEMPLATE = (analysis: ImageAnalysis): string =>
  `Create a stylistic variation of an image with the following characteristics: ` +
  `Subject: ${analysis.mainSubject}. ` +
  `Color palette: ${analysis.colorPalette.join(", ")}. ` +
  `Lighting: ${analysis.lighting}. ` +
  `Style: ${analysis.artisticStyle}. ` +
  `Mood: ${analysis.mood}. ` +
  `Composition: ${analysis.composition}. ` +
  `Create a fresh interpretation while preserving the core essence and style.`;

/**
 * Structured result returned by the image analysis pipeline.
 * Each field corresponds to a visual property of the analyzed image.
 */
export interface ImageAnalysis {
  mainSubject: string;
  colorPalette: string[];
  lighting: string;
  artisticStyle: string;
  mood: string;
  composition: string;
}

/**
 * Global application configuration. Controls branding, tab labels,
 * upload limits, and default image generation dimensions.
 */
export const APP_CONFIG = {
  appName: "Pear Media",
  tagline: "AI-Powered Creative Studio",
  tabs: {
    text: "Creative Studio",
    image: "Style Lab",
  },
  maxImageSizeMB: 20,
  defaultImageSize: "1024x1024" as const,
};
