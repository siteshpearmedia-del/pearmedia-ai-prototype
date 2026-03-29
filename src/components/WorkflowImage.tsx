/**
 * @module WorkflowImage
 * @description Style Lab workflow (Workflow B). Implements the image analysis
 * and variation pipeline:
 *
 * 1. **Upload** — User selects an image file (validated for size and type).
 * 2. **Analyze** — BLIP-2 + Mistral 7B extract subject, palette, lighting, style, mood, and composition.
 * 3. **Generate** — FLUX.1-schnell creates a stylistic variation based on the analysis.
 *
 * Uses the FileReader API to convert uploaded files to base64 for the
 * Hugging Face Inference API, and displays a side-by-side comparison of original
 * vs. AI variation in the final step.
 *
 * @example
 * ```tsx
 * <WorkflowImage
 *   isLoading={isLoading}
 *   setIsLoading={setIsLoading}
 *   statusMessage={statusMessage}
 *   setStatusMessage={setStatusMessage}
 * />
 * ```
 */

import { useState, useRef } from "react";
import {
  Upload,
  Search,
  Palette,
  Image,
  AlertCircle,
  X,
} from "lucide-react";
import {
  analyzeImage,
  generateVariation,
  fileToBase64,
} from "../utils/apiHelpers";
import type { ImageAnalysis } from "../utils/constants";
import { APP_CONFIG } from "../utils/constants";
import ImageCard from "./ImageCard";

/** Props accepted by the {@link WorkflowImage} component. */
interface WorkflowImageProps {
  /** Whether a global API call is currently in progress. */
  isLoading: boolean;
  /** Callback to toggle the global loading state. */
  setIsLoading: (loading: boolean) => void;
  /** The current user-facing status or error message. */
  statusMessage: string;
  /** Callback to update the status message. */
  setStatusMessage: (msg: string) => void;
}

/** Possible states of the image workflow step progression. */
type Step = "upload" | "analyzing" | "analyzed" | "generating" | "complete";

export default function WorkflowImage({
  isLoading,
  setIsLoading,
  statusMessage,
  setStatusMessage,
}: WorkflowImageProps) {
  const [previewUrl, setPreviewUrl] = useState("");
  const [base64Image, setBase64Image] = useState("");
  const [mimeType, setMimeType] = useState("image/jpeg");
  const [analysis, setAnalysis] = useState<ImageAnalysis | null>(null);
  const [variationUrl, setVariationUrl] = useState("");
  const [currentStep, setCurrentStep] = useState<Step>("upload");
  const fileInputRef = useRef<HTMLInputElement>(null);

  /** Handles file selection, validates size, and converts to base64. */
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const sizeMB = file.size / (1024 * 1024);
    if (sizeMB > APP_CONFIG.maxImageSizeMB) {
      setStatusMessage(
        `Image too large (${sizeMB.toFixed(1)}MB). Max size is ${APP_CONFIG.maxImageSizeMB}MB.`
      );
      return;
    }

    try {
      const b64 = await fileToBase64(file);
      setBase64Image(b64);
      setPreviewUrl(b64);
      setMimeType(file.type || "image/jpeg");
      setCurrentStep("upload");
      setAnalysis(null);
      setVariationUrl("");
      setStatusMessage("");
    } catch {
      setStatusMessage("Failed to read the image file.");
    }
  };

  /** Sends the uploaded image to BLIP-2 + Mistral for analysis. */
  const handleAnalyze = async () => {
    if (!base64Image) {
      setStatusMessage("Please upload an image first.");
      return;
    }

    setIsLoading(true);
    setStatusMessage("Analyzing image with AI...");
    setCurrentStep("analyzing");

    try {
      const result = await analyzeImage(base64Image, mimeType);
      setAnalysis(result);
      setCurrentStep("analyzed");
      setStatusMessage("Analysis complete! Review the details below.");
    } catch (error) {
      setCurrentStep("upload");
      setStatusMessage(
        `Analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  /** Generates a stylistic variation from the analysis using FLUX.1-schnell. */
  const handleGenerateVariation = async () => {
    if (!analysis) {
      setStatusMessage("Please analyze the image first.");
      return;
    }

    setIsLoading(true);
    setStatusMessage("Generating stylistic variation with AI...");
    setCurrentStep("generating");

    try {
      const url = await generateVariation(analysis);
      setVariationUrl(url);
      setCurrentStep("complete");
      setStatusMessage("Variation generated successfully!");
    } catch (error) {
      setCurrentStep("analyzed");
      setStatusMessage(
        `Variation generation failed: ${error instanceof Error ? error.message : "Unknown error"}`
      );
    } finally {
      setIsLoading(false);
    }
  };

  /** Resets all state to return to the initial upload step. */
  const handleReset = () => {
    setPreviewUrl("");
    setBase64Image("");
    setAnalysis(null);
    setVariationUrl("");
    setCurrentStep("upload");
    setStatusMessage("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  /** Clears the uploaded image and resets the workflow. */
  const handleRemoveImage = () => {
    handleReset();
  };

  return (
    <div className="workflow">
      <div className="step-indicator">
        <div className={`step ${currentStep === "upload" ? "active" : ""} ${["analyzing", "analyzed", "generating", "complete"].includes(currentStep) ? "done" : ""}`}>
          <div className="step-dot">1</div>
          <span>Upload</span>
        </div>
        <div className="step-line" />
        <div className={`step ${["analyzing", "analyzed"].includes(currentStep) ? "active" : ""} ${["generating", "complete"].includes(currentStep) ? "done" : ""}`}>
          <div className="step-dot">2</div>
          <span>Analyze</span>
        </div>
        <div className="step-line" />
        <div className={`step ${currentStep === "generating" ? "active" : ""} ${currentStep === "complete" ? "done" : ""}`}>
          <div className="step-dot">3</div>
          <span>Generate</span>
        </div>
      </div>

      <div className="workflow-section">
        <div className="section-header">
          <Upload size={20} />
          <h2>Upload an Image</h2>
        </div>
        <p className="section-desc">
          Upload any image and our AI will reverse-engineer its style to create unique variations.
        </p>

        {!previewUrl ? (
          <label className="upload-zone">
            <input
              type="file"
              accept="image/*"
              onChange={handleFileSelect}
              ref={fileInputRef}
              hidden
            />
            <Upload size={40} className="upload-icon" />
            <span className="upload-text">
              Click or drag an image here
            </span>
            <span className="upload-hint">
              PNG, JPG, WEBP up to {APP_CONFIG.maxImageSizeMB}MB
            </span>
          </label>
        ) : (
          <div className="preview-container">
            <img src={previewUrl} alt="Preview" className="preview-image" />
            <button
              className="preview-remove"
              onClick={handleRemoveImage}
              title="Remove image"
            >
              <X size={18} />
            </button>
          </div>
        )}

        {previewUrl && !analysis && (
          <button
            className="btn btn-primary"
            onClick={handleAnalyze}
            disabled={isLoading}
          >
            <Search size={18} />
            Analyze Image
          </button>
        )}
      </div>

      {analysis && (
        <div className="workflow-section analysis-section">
          <div className="section-header">
            <Palette size={20} />
            <h2>Image Analysis</h2>
          </div>

          <div className="analysis-grid">
            <div className="analysis-item">
              <span className="analysis-label">Main Subject</span>
              <span className="analysis-value">{analysis.mainSubject}</span>
            </div>
            <div className="analysis-item">
              <span className="analysis-label">Artistic Style</span>
              <span className="analysis-value">{analysis.artisticStyle}</span>
            </div>
            <div className="analysis-item">
              <span className="analysis-label">Lighting</span>
              <span className="analysis-value">{analysis.lighting}</span>
            </div>
            <div className="analysis-item">
              <span className="analysis-label">Mood</span>
              <span className="analysis-value">{analysis.mood}</span>
            </div>
            <div className="analysis-item">
              <span className="analysis-label">Composition</span>
              <span className="analysis-value">{analysis.composition}</span>
            </div>
            <div className="analysis-item">
              <span className="analysis-label">Color Palette</span>
              <div className="color-tags">
                {analysis.colorPalette.map((color, i) => (
                  <span key={i} className="color-tag">
                    {color}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <button
            className="btn btn-generate"
            onClick={handleGenerateVariation}
            disabled={isLoading}
          >
            <Image size={18} />
            Generate Variation
          </button>
        </div>
      )}

      {currentStep === "complete" && variationUrl && (
        <div className="workflow-section result-section">
          <div className="comparison-grid">
            <div className="comparison-item">
              <h3>Original</h3>
              <img src={previewUrl} alt="Original" className="comparison-img" />
            </div>
            <div className="comparison-item">
              <h3>AI Variation</h3>
              <ImageCard
                imageUrl={variationUrl}
                title="Style Variation"
                subtitle={`Style: ${analysis?.artisticStyle || "AI Generated"}`}
              />
            </div>
          </div>
          <button className="btn btn-secondary" onClick={handleReset}>
            Start Over
          </button>
        </div>
      )}

      {statusMessage && (
        <div
          className={`status-bar ${statusMessage.toLowerCase().includes("fail") || statusMessage.toLowerCase().includes("error") ? "status-error" : "status-info"}`}
        >
          <AlertCircle size={16} />
          <span>{statusMessage}</span>
        </div>
      )}
    </div>
  );
}
