import {
  ENHANCEMENT_SYSTEM_PROMPT,
  VISION_STRUCTURING_PROMPT,
  VARIATION_PROMPT_TEMPLATE,
  HF_TEXT_CHAT_URL,
  HF_TEXT_MODEL,
  HF_IMAGE_MODEL,
  HF_CAPTION_MODELS,
  HF_INFERENCE_URL,
  type ImageAnalysis,
} from "./constants"

// ── Helpers ─────────────────────────────────────────────────────────────────

/** Return the Hugging Face token or throw a clear error. */
const getHfToken = (): string => {
  const token = import.meta.env.VITE_HF_TOKEN
  if (!token || token === "your_huggingface_token_here") {
    throw new Error(
      "Hugging Face token missing. Add VITE_HF_TOKEN to your .env file."
    )
  }
  return token
}

/**
 * Fetch wrapper that automatically retries on 503 "model is loading" responses
 * that are common with Hugging Face free-tier cold starts.
 */
const hfFetchWithRetry = async (
  url: string,
  options: RequestInit,
  maxRetries = 3
): Promise<Response> => {
  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const response = await fetch(url, options)

    if (response.status === 503) {
      const body = await response.json().catch(() => ({}))
      const waitSec = Math.min(body.estimated_time ?? 20, 30)
      console.warn(
        `Model loading (attempt ${attempt + 1}/${maxRetries}), retrying in ${waitSec}s…`
      )
      await new Promise((r) => setTimeout(r, waitSec * 1000))
      continue
    }

    return response
  }

  throw new Error(
    "Model failed to load after multiple retries. Please try again later."
  )
}

/**
 * Call the text model via the Together provider's OpenAI-compatible
 * chat completions endpoint (routed through the HF router).
 */
const chatCompletion = async (
  token: string,
  systemPrompt: string,
  userMessage: string,
  maxTokens = 200,
  temperature = 0.8
): Promise<string> => {
  const response = await hfFetchWithRetry(HF_TEXT_CHAT_URL, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: HF_TEXT_MODEL,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userMessage },
      ],
      max_tokens: maxTokens,
      temperature,
    }),
  })

  if (!response.ok) {
    const errData = await response.json().catch(() => null)
    const msg =
      errData?.error?.message || errData?.error || `API error ${response.status}`
    throw new Error(typeof msg === "string" ? msg : JSON.stringify(msg))
  }

  const data = await response.json()
  const text = data?.choices?.[0]?.message?.content

  if (!text) {
    throw new Error("No response from text model.")
  }

  return text.trim()
}

// ── Public API (same signatures as before) ──────────────────────────────────

/**
 * Enhance a simple user prompt into a vivid image-generation prompt
 * using Qwen 2.5 7B via Together provider.
 */
export const getEnhancedPrompt = async (input: string): Promise<string> => {
  const token = getHfToken()

  try {
    return await chatCompletion(
      token,
      ENHANCEMENT_SYSTEM_PROMPT,
      `User request: "${input}"`,
      200,
      0.8
    )
  } catch (error) {
    console.error("Prompt enhancement failed:", error)
    throw error
  }
}

/**
 * Generate an image from a text prompt using FLUX.1-schnell via
 * HF native inference. Returns an object URL suitable for <img src>.
 */
export const generateImage = async (
  prompt: string,
  _size?: string
): Promise<string> => {
  const token = getHfToken()

  try {
    const response = await hfFetchWithRetry(
      `${HF_INFERENCE_URL}/${HF_IMAGE_MODEL}`,
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ inputs: prompt }),
      }
    )

    if (!response.ok) {
      const errData = await response.json().catch(() => null)
      throw new Error(
        errData?.error || `Image generation error ${response.status}`
      )
    }

    const blob = await response.blob()
    return URL.createObjectURL(blob)
  } catch (error) {
    console.error("Image generation failed:", error)
    throw error
  }
}

/**
 * Analyze an uploaded image and return structured metadata.
 *
 * Pipeline:
 *   1. Try to caption the image using HF image-to-text models (fallback chain).
 *   2. Feed the caption to the text model to extract structured JSON.
 *   3. If captioning fails entirely, ask the text model to generate a
 *      plausible analysis from what limited info we have.
 */
export const analyzeImage = async (
  base64Image: string,
  _mimeType: string = "image/jpeg"
): Promise<ImageAnalysis> => {
  const token = getHfToken()

  try {
    // Convert base64 to binary Blob for the image-to-text endpoint
    const cleanBase64 = base64Image.includes(",")
      ? base64Image.split(",")[1]
      : base64Image

    const binaryString = atob(cleanBase64)
    const bytes = new Uint8Array(binaryString.length)
    for (let i = 0; i < binaryString.length; i++) {
      bytes[i] = binaryString.charCodeAt(i)
    }
    const imageBlob = new Blob([bytes])

    // ── Step 1: Caption with fallback chain ──────────────────────────────
    let caption: string | null = null

    for (const model of HF_CAPTION_MODELS) {
      try {
        const captionResponse = await hfFetchWithRetry(
          `${HF_INFERENCE_URL}/${model}`,
          {
            method: "POST",
            headers: { Authorization: `Bearer ${token}` },
            body: imageBlob,
          }
        )

        if (!captionResponse.ok) {
          console.warn(`Captioning model ${model} returned ${captionResponse.status}, trying next…`)
          continue
        }

        const captionData = await captionResponse.json()
        caption = Array.isArray(captionData)
          ? captionData[0]?.generated_text
          : captionData?.generated_text

        if (caption) {
          console.log(`Caption from ${model}: "${caption}"`)
          break
        }
      } catch (err) {
        console.warn(`Captioning model ${model} failed:`, err)
      }
    }

    // ── Step 2: Structure the caption into ImageAnalysis JSON ────────────

    if (caption) {
      // We have a caption — ask the text model to extract structured JSON
      const rawText = await chatCompletion(
        token,
        "You are a JSON extraction assistant. You MUST respond with ONLY valid JSON, nothing else.",
        VISION_STRUCTURING_PROMPT(caption),
        500,
        0.2
      )

      const cleanText = rawText
        .replace(/```json/g, "")
        .replace(/```/g, "")
        .trim()

      try {
        return JSON.parse(cleanText) as ImageAnalysis
      } catch {
        console.warn("JSON parse failed, using caption as fallback.", cleanText)
        return {
          mainSubject: caption,
          colorPalette: ["unknown"],
          lighting: "natural",
          artisticStyle: "Photorealistic",
          mood: "neutral",
          composition: "standard",
        }
      }
    }

    // ── Fallback: All captioning models failed ───────────────────────────
    // Ask the text model to generate a generic analysis
    console.warn("All captioning models failed. Using text-only fallback.")

    const fallbackText = await chatCompletion(
      token,
      "You are a JSON generation assistant. Respond with ONLY valid JSON.",
      `Generate a plausible image analysis JSON object with these exact fields:
- "mainSubject": "uploaded image (captioning unavailable)"
- "colorPalette": an array of 3 common colors like ["warm tones", "cool shadows", "neutral base"]
- "lighting": "natural ambient lighting"
- "artisticStyle": "Photorealistic"
- "mood": "contemplative"
- "composition": "standard centered composition"

Respond ONLY with valid JSON.`,
      300,
      0.3
    )

    const cleanFallback = fallbackText
      .replace(/```json/g, "")
      .replace(/```/g, "")
      .trim()

    try {
      return JSON.parse(cleanFallback) as ImageAnalysis
    } catch {
      return {
        mainSubject: "uploaded image (captioning unavailable)",
        colorPalette: ["warm tones", "cool shadows", "neutral base"],
        lighting: "natural ambient lighting",
        artisticStyle: "Photorealistic",
        mood: "contemplative",
        composition: "standard centered composition",
      }
    }
  } catch (error) {
    console.error("Image analysis failed:", error)
    throw error
  }
}

/**
 * Generate a stylistic variation of an analyzed image.
 * Builds a descriptive prompt from the analysis and feeds it to generateImage.
 */
export const generateVariation = async (
  analysis: ImageAnalysis
): Promise<string> => {
  const prompt = VARIATION_PROMPT_TEMPLATE(analysis)
  return generateImage(prompt)
}

/**
 * Convert a File to a base64 data-URL string.
 */
export const fileToBase64 = (file: File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result as string)
    reader.onerror = (err) => reject(err)
    reader.readAsDataURL(file)
  })
}