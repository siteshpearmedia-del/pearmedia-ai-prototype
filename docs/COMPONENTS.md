# Component Architecture

This document describes every React component in the application, including its purpose, props interface, internal state, and usage examples.

---

## Table of Contents

- [Component Tree](#component-tree)
- [App](#app)
- [Navbar](#navbar)
- [WorkflowText](#workflowtext)
- [WorkflowImage](#workflowimage)
- [ImageCard](#imagecard)

---

## Component Tree

```
App
├── Navbar
├── Loading Bar (conditional)
├── Loading Overlay (conditional)
├── WorkflowText (Tab 1)
│   └── ImageCard
└── WorkflowImage (Tab 2)
    └── ImageCard
```

---

## App

**File:** `src/App.tsx`

The root component that manages global application state and renders the tabbed layout.

### Responsibilities

- Manages which tab is active (`"text"` or `"image"`)
- Owns the shared `isLoading` and `statusMessage` state
- Renders the global loading bar and spinner overlay during API calls
- Passes state and setters down to workflow components

### Internal State

| State | Type | Purpose |
|---|---|---|
| `activeTab` | `"text" \| "image"` | Controls which workflow is visible |
| `isLoading` | `boolean` | Global loading flag shared by all workflows |
| `statusMessage` | `string` | User-facing status/error message |

### Usage

```tsx
// Rendered once in main.tsx
<App />
```

---

## Navbar

**File:** `src/components/Navbar.tsx`

Top navigation bar displaying the brand identity and tab switcher.

### Props

| Prop | Type | Description |
|---|---|---|
| `activeTab` | `"text" \| "image"` | Currently selected tab |
| `onTabChange` | `(tab: "text" \| "image") => void` | Callback when a tab is clicked |

### Usage

```tsx
<Navbar activeTab={activeTab} onTabChange={setActiveTab} />
```

### Visual Structure

```
┌──────────────────────────────────────────────┐
│  ✨ Pear Media           [Creative Studio] [Style Lab] │
│     AI-Powered Creative Studio                        │
└──────────────────────────────────────────────┘
```

---

## WorkflowText

**File:** `src/components/WorkflowText.tsx`

Implements the full text-to-image pipeline (Workflow A): describe → enhance → approve → generate.

### Props

| Prop | Type | Description |
|---|---|---|
| `isLoading` | `boolean` | Whether a global API call is in progress |
| `setIsLoading` | `(loading: boolean) => void` | Toggle the global loading state |
| `statusMessage` | `string` | Current status message |
| `setStatusMessage` | `(msg: string) => void` | Update the status message |

### Internal State

| State | Type | Purpose |
|---|---|---|
| `userPrompt` | `string` | Raw user input text |
| `enhancedPrompt` | `string` | AI-enhanced prompt (editable) |
| `generatedImageUrl` | `string` | URL of the generated image |
| `currentStep` | `"input" \| "enhanced" \| "generating" \| "complete"` | Current position in the workflow |

### Step Flow

```
Step 1: Describe          Step 2: Enhance & Approve     Step 3: Generate
┌─────────────────┐       ┌─────────────────────┐       ┌──────────────┐
│ Textarea input   │──▶   │ Editable textarea    │──▶   │ ImageCard     │
│ [Enhance Prompt] │       │ [Generate Image]     │       │ [Start Over]  │
└─────────────────┘       └─────────────────────┘       └──────────────┘
```

### Usage

```tsx
<WorkflowText
  isLoading={isLoading}
  setIsLoading={setIsLoading}
  statusMessage={statusMessage}
  setStatusMessage={setStatusMessage}
/>
```

---

## WorkflowImage

**File:** `src/components/WorkflowImage.tsx`

Implements the image analysis and variation pipeline (Workflow B): upload → analyze → generate variation.

### Props

| Prop | Type | Description |
|---|---|---|
| `isLoading` | `boolean` | Whether a global API call is in progress |
| `setIsLoading` | `(loading: boolean) => void` | Toggle the global loading state |
| `statusMessage` | `string` | Current status message |
| `setStatusMessage` | `(msg: string) => void` | Update the status message |

### Internal State

| State | Type | Purpose |
|---|---|---|
| `previewUrl` | `string` | Data URL for the uploaded image preview |
| `base64Image` | `string` | Full base64 encoding of the uploaded file |
| `mimeType` | `string` | MIME type of the uploaded image |
| `analysis` | `ImageAnalysis \| null` | Structured analysis returned by Gemini Vision |
| `variationUrl` | `string` | URL of the generated variation image |
| `currentStep` | `"upload" \| "analyzing" \| "analyzed" \| "generating" \| "complete"` | Current position in the workflow |

### Step Flow

```
Step 1: Upload             Step 2: Analyze               Step 3: Generate
┌─────────────────┐       ┌─────────────────────┐       ┌───────────────────┐
│ Drag/drop zone   │──▶   │ Analysis grid        │──▶   │ Original vs       │
│ or file picker   │       │ [Generate Variation] │       │ AI Variation      │
│ [Analyze Image]  │       │                     │       │ [Start Over]      │
└─────────────────┘       └─────────────────────┘       └───────────────────┘
```

### File Handling

1. User selects a file via the hidden `<input type="file">` inside a styled label.
2. File size is validated against `APP_CONFIG.maxImageSizeMB` (default: 20MB).
3. `FileReader.readAsDataURL()` converts the file to a base64 data URL.
4. The data URL prefix is stripped before sending to Gemini (handled in `apiHelpers.ts`).

### Usage

```tsx
<WorkflowImage
  isLoading={isLoading}
  setIsLoading={setIsLoading}
  statusMessage={statusMessage}
  setStatusMessage={setStatusMessage}
/>
```

---

## ImageCard

**File:** `src/components/ImageCard.tsx`

A reusable display card for AI-generated images with hover overlay actions.

### Props

| Prop | Type | Required | Description |
|---|---|---|---|
| `imageUrl` | `string` | Yes | URL of the image to display |
| `title` | `string` | Yes | Title text shown below the image |
| `subtitle` | `string` | No | Optional subtitle/description text |

### Features

- Renders the image with rounded corners and a shadow
- On hover, reveals an overlay with two action buttons:
  - **Open full size** — Opens the image URL in a new tab
  - **Download** — Triggers a download with a sanitized filename

### Usage

```tsx
<ImageCard
  imageUrl="https://example.com/image.png"
  title="AI Generated Image"
  subtitle="A cat sitting in a garden at sunset with golden hour lighting..."
/>
```
