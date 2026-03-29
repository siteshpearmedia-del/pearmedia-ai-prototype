import { useState } from "react"
import { Wand2, Sparkles, Image, CheckCircle, AlertCircle } from "lucide-react"
import { getEnhancedPrompt, generateImage } from "../utils/apiHelpers"
import ImageCard from "./ImageCard"

interface WorkflowTextProps {
  isLoading: boolean
  setIsLoading: (loading: boolean) => void
  statusMessage: string
  setStatusMessage: (msg: string) => void
}

type Step = "input" | "enhanced" | "generating" | "complete"

export default function WorkflowText({
  isLoading,
  setIsLoading,
  statusMessage,
  setStatusMessage,
}: WorkflowTextProps) {

  const [userPrompt, setUserPrompt] = useState("")
  const [enhancedPrompt, setEnhancedPrompt] = useState("")
  const [generatedImageUrl, setGeneratedImageUrl] = useState("")
  const [currentStep, setCurrentStep] = useState<Step>("input")

  const handleEnhance = async () => {

    if (!userPrompt.trim()) {
      setStatusMessage("Please enter a prompt first.")
      return
    }

    try {

      setIsLoading(true)
      setStatusMessage("Enhancing prompt using AI...")

      const enhanced = await getEnhancedPrompt(userPrompt)

      setEnhancedPrompt(enhanced)
      setCurrentStep("enhanced")
      setStatusMessage("Prompt enhanced successfully!")

    } catch (error) {

      setStatusMessage(
        `Enhancement failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      )

    } finally {
      setIsLoading(false)
    }
  }

  const handleGenerate = async () => {

    if (!enhancedPrompt.trim()) {
      setStatusMessage("Enhanced prompt is empty.")
      return
    }

    try {

      setIsLoading(true)
      setCurrentStep("generating")
      setStatusMessage("Generating image using AI...")

      const imageUrl = await generateImage(enhancedPrompt)

      setGeneratedImageUrl(imageUrl)
      setCurrentStep("complete")
      setStatusMessage("Image generated successfully!")

    } catch (error) {

      setCurrentStep("enhanced")

      setStatusMessage(
        `Generation failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`
      )

    } finally {
      setIsLoading(false)
    }
  }

  const handleReset = () => {

    setUserPrompt("")
    setEnhancedPrompt("")
    setGeneratedImageUrl("")
    setCurrentStep("input")
    setStatusMessage("")
  }

  return (
    <div className="workflow">

      {/* Step Indicator */}

      <div className="step-indicator">

        <div className={`step ${currentStep === "input" ? "active" : ""}`}>
          <div className="step-dot">1</div>
          <span>Describe</span>
        </div>

        <div className="step-line" />

        <div className={`step ${currentStep === "enhanced" ? "active" : ""}`}>
          <div className="step-dot">2</div>
          <span>Enhance</span>
        </div>

        <div className="step-line" />

        <div className={`step ${currentStep === "generating" ? "active" : ""}`}>
          <div className="step-dot">3</div>
          <span>Generate</span>
        </div>

      </div>

      {/* Prompt Input */}

      <div className="workflow-section">

        <div className="section-header">
          <Wand2 size={20} />
          <h2>Describe Your Idea</h2>
        </div>

        <textarea
          className="prompt-input"
          placeholder="Example: A cat sitting on a mountain during sunset"
          value={userPrompt}
          onChange={(e) => setUserPrompt(e.target.value)}
          disabled={isLoading}
        />

        <button
          className="btn btn-primary"
          onClick={handleEnhance}
          disabled={isLoading}
        >
          <Sparkles size={18} />
          Enhance Prompt
        </button>

      </div>

      {/* Enhanced Prompt */}

      {currentStep !== "input" && (

        <div className="workflow-section">

          <div className="section-header">
            <CheckCircle size={20} />
            <h2>Review Enhanced Prompt</h2>
          </div>

          <textarea
            className="prompt-input"
            value={enhancedPrompt}
            onChange={(e) => setEnhancedPrompt(e.target.value)}
            disabled={isLoading}
          />

          <button
            className="btn btn-generate"
            onClick={handleGenerate}
            disabled={isLoading}
          >
            <Image size={18} />
            Generate Image
          </button>

        </div>
      )}

      {/* Generated Image */}

      {currentStep === "complete" && generatedImageUrl && (

        <div className="workflow-section">

          <ImageCard
            imageUrl={generatedImageUrl}
            title="Generated Image"
            subtitle={enhancedPrompt}
          />

          <button className="btn btn-secondary" onClick={handleReset}>
            Start Over
          </button>

        </div>
      )}

      {/* Status Bar */}

      {statusMessage && (

        <div
          className={`status-bar ${
            statusMessage.toLowerCase().includes("fail")
              ? "status-error"
              : "status-info"
          }`}
        >
          <AlertCircle size={16} />
          <span>{statusMessage}</span>
        </div>

      )}

    </div>
  )
}