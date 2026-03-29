# API Integration Reference

This document describes every external API used by Pear Media, including endpoints, request/response formats, error handling, and how to swap providers.

All models run on the **Hugging Face free Inference API** — no paid keys required.

---

## Table of Contents

- [Architecture](#architecture)
- [Hugging Face Inference API — Shared Details](#hugging-face-inference-api--shared-details)
- [Mistral 7B Instruct — Text Enhancement](#mistral-7b-instruct--text-enhancement)
- [BLIP-2 + Mistral 7B — Vision Analysis](#blip-2--mistral-7b--vision-analysis)
- [FLUX.1-schnell — Image Generation](#flux1-schnell--image-generation)
- [Error Handling Strategy](#error-handling-strategy)
- [Swapping API Providers](#swapping-api-providers)

---

## Architecture

All API calls are centralized in `src/utils/apiHelpers.ts`. No component makes direct network requests. This separation allows swapping providers without touching UI code.

```
User Input
    │
    ▼
Component (WorkflowText / WorkflowImage)
    │
    ▼
apiHelpers.ts  ──▶  Hugging Face Inference API
    │
    ▼
Component receives result and updates UI
```

---

## Hugging Face Inference API — Shared Details

### Authentication

All requests include:

```
Authorization: Bearer {VITE_HF_TOKEN}
```

Obtain a free token from [huggingface.co/settings/tokens](https://huggingface.co/settings/tokens).

### Base URL

```
https://api-inference.huggingface.co/models/{model_id}
```

### Cold Starts (503 Handling)

Free-tier models may be unloaded from memory. When a model is cold, the API returns:

```json
{ "error": "Model is currently loading", "estimated_time": 20.0 }
```

The `hfFetchWithRetry` helper in `apiHelpers.ts` automatically retries up to 3 times, waiting for the `estimated_time` (capped at 30 seconds per attempt).

### Rate Limits

The free tier allows approximately a few requests per minute. For heavier usage, consider a [Hugging Face Pro subscription](https://huggingface.co/pricing) ($9/month).

---

## Mistral 7B Instruct — Text Enhancement

**Function:** `getEnhancedPrompt(input: string): Promise<string>`

**Purpose:** Transforms a simple user description into a detailed, professional image generation prompt.

### Model

`mistralai/Mistral-7B-Instruct-v0.3`

### Endpoint

```
POST https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3
```

### Request Body

```json
{
  "inputs": "[INST] {ENHANCEMENT_SYSTEM_PROMPT}\n\nUser request: \"{input}\" [/INST]",
  "parameters": {
    "max_new_tokens": 200,
    "temperature": 0.8,
    "return_full_text": false
  }
}
```

### Response Format

```json
[{ "generated_text": "A breathtaking cinematic shot of..." }]
```

### Configuration

- **Temperature:** `0.8` — Higher creativity for prompt enhancement.
- **Max Tokens:** `200` — Keeps enhanced prompts concise (~50 words).
- **return_full_text:** `false` — Returns only the generated text, not the input prompt.
- **System Prompt:** Defined in `constants.ts` as `ENHANCEMENT_SYSTEM_PROMPT`.

---

## BLIP-2 + Mistral 7B — Vision Analysis

**Function:** `analyzeImage(base64Image: string, mimeType?: string): Promise<ImageAnalysis>`

**Purpose:** Analyzes an uploaded image and returns structured metadata about its visual properties.

### Two-Step Pipeline

#### Step 1: Image Captioning (BLIP-2)

**Model:** `Salesforce/blip2-opt-2.7b`

```
POST https://api-inference.huggingface.co/models/Salesforce/blip2-opt-2.7b
```

**Request:** Raw image bytes as the request body (the function converts base64 to a Blob).

**Headers:**

```
Authorization: Bearer {VITE_HF_TOKEN}
```

**Response:**

```json
[{ "generated_text": "a painting of a sunset over mountains with orange and purple hues" }]
```

#### Step 2: Structured Extraction (Mistral 7B)

The caption from Step 1 is fed into Mistral 7B with an instruction to extract JSON:

```
POST https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.3
```

**Request Body:**

```json
{
  "inputs": "[INST] Given this image description: \"{caption}\"\n\nExtract a JSON object with exactly these fields:\n- \"mainSubject\": ...\n- \"colorPalette\": ...\n- \"lighting\": ...\n- \"artisticStyle\": ...\n- \"mood\": ...\n- \"composition\": ...\n\nRespond ONLY with valid JSON. [/INST]",
  "parameters": {
    "max_new_tokens": 500,
    "temperature": 0.2,
    "return_full_text": false
  }
}
```

### Response Format

The function parses the generated text into an `ImageAnalysis` object:

```typescript
interface ImageAnalysis {
  mainSubject: string;      // "A sunset over mountains"
  colorPalette: string[];   // ["orange", "purple", "deep blue"]
  lighting: string;         // "Warm golden hour lighting"
  artisticStyle: string;    // "Impressionist"
  mood: string;             // "Serene and peaceful"
  composition: string;      // "Wide angle, horizontal"
}
```

### Fallback Behavior

If Mistral fails to produce valid JSON, the function constructs a minimal `ImageAnalysis` using the raw caption as `mainSubject` with sensible default values for other fields. This ensures the UI never breaks.

---

## FLUX.1-schnell — Image Generation

**Function:** `generateImage(prompt: string, size?: string): Promise<string>`

**Purpose:** Generates a high-quality image from a text prompt and returns an object URL for display.

### Model

`black-forest-labs/FLUX.1-schnell`

### Endpoint

```
POST https://api-inference.huggingface.co/models/black-forest-labs/FLUX.1-schnell
```

### Request Body

```json
{
  "inputs": "{enhanced_or_variation_prompt}"
}
```

### Response

Unlike DALL-E 3 (which returns a URL), the Hugging Face API returns **raw image bytes**. The function converts these to a browser object URL:

```typescript
const blob = await response.blob()
return URL.createObjectURL(blob)  // e.g., "blob:http://localhost:5173/abc123"
```

This URL works directly in `<img src={url}>`.

### Configuration

- **Size:** Not configurable via the free API. FLUX.1-schnell defaults to its trained resolution. The `size` parameter is accepted for API compatibility but ignored.
- **Count:** Always 1.

---

## Error Handling Strategy

Every API call in `apiHelpers.ts` follows this pattern:

1. **Token Validation:** Check that `VITE_HF_TOKEN` exists and is not the placeholder value.
2. **Retry on 503:** The `hfFetchWithRetry` helper automatically retries cold-start responses up to 3 times.
3. **HTTP Status Check:** Non-2xx responses are parsed for error messages from the API.
4. **Fallback (Vision):** If JSON parsing fails for structured analysis, a minimal `ImageAnalysis` is constructed from the raw caption.
5. **Throw to UI:** Errors are re-thrown so the calling component can display them in the status bar.
6. **Console Logging:** All errors and warnings are logged to the console for debugging.

### Common Error Scenarios

| Error | Cause | Resolution |
|---|---|---|
| `Hugging Face token missing` | Missing `VITE_HF_TOKEN` in `.env` | Add the token and restart the dev server |
| `Model failed to load after multiple retries` | Model is cold and HF infra is slow | Wait a minute and try again |
| `Hugging Face API error 401` | Invalid or expired token | Regenerate your token at huggingface.co/settings/tokens |
| `Hugging Face API error 429` | Rate limit exceeded | Wait and retry, or upgrade to HF Pro |
| `Image too large` | File exceeds 20MB limit | Use a smaller image |

---

## Swapping API Providers

The modular structure makes it straightforward to replace any API. Only `apiHelpers.ts` needs changes — all components remain untouched.

### Replace Mistral with a different text model

Change `HF_TEXT_MODEL` in `constants.ts` to any compatible model ID (e.g., `HuggingFaceH4/zephyr-7b-beta`). No other code changes needed if the model supports the same instruction format.

### Replace FLUX.1-schnell with Stable Diffusion XL

Change `HF_IMAGE_MODEL` in `constants.ts` to `stabilityai/stable-diffusion-xl-base-1.0`. The response format is the same (raw image bytes).

### Replace BLIP-2 with a different captioning model

Change `HF_CAPTION_MODEL` in `constants.ts` to any image-to-text model (e.g., `Salesforce/blip-image-captioning-large`). Ensure the response format matches `[{ "generated_text": "..." }]`.

### Switch back to paid APIs (Gemini + OpenAI)

See the git history for the previous implementation, or edit `apiHelpers.ts` to call the Gemini and OpenAI REST endpoints directly with `VITE_GEMINI_KEY` and `VITE_OPENAI_KEY`.
