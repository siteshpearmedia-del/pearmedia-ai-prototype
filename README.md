# Pear Media — AI-Powered Creative Studio

A responsive web application that bridges simple user inputs and advanced AI outputs through two creative workflows: text-based prompt engineering with image generation, and image-based style analysis with variation creation.

## Overview

| Workflow | Tab | Description |
|---|---|---|
| **A — Creative Studio** | Text | Enter a simple description → AI enhances it into a professional prompt → review/edit → generate an image with DALL-E 3 |
| **B — Style Lab** | Image | Upload any image → AI analyzes subject, palette, lighting, style → generates a stylistic variation with DALL-E 3 |

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | React 19 + TypeScript |
| Build Tool | Vite 8 |
| Icons | Lucide React |
| Text Enhancement | Google Gemini 1.5 Flash |
| Vision Analysis | Google Gemini 1.5 Flash (Multimodal) |
| Image Generation | OpenAI DALL-E 3 |

## Project Structure

```
src/
├── main.tsx                    Application entry point
├── App.tsx                     Root component — layout, tabs, global state
├── App.css                     Component-level styles
├── index.css                   Global CSS variables and resets
├── components/
│   ├── Navbar.tsx              Top navigation bar with tab switching
│   ├── WorkflowText.tsx        Creative Studio — text-to-image pipeline
│   ├── WorkflowImage.tsx       Style Lab — image analysis and variation pipeline
│   └── ImageCard.tsx           Reusable card for displaying generated images
└── utils/
    ├── constants.ts            Prompt templates, interfaces, and app configuration
    └── apiHelpers.ts           All API integration logic (Gemini + DALL-E)
```

## Getting Started

### Prerequisites

- Node.js v18+
- npm or yarn

### Installation

```bash
git clone <repo-url>
cd my-app
npm install
```

### Configuration

Create a `.env` file in the project root:

```env
VITE_GEMINI_KEY=your_gemini_api_key_here
VITE_OPENAI_KEY=your_openai_api_key_here
```

> **Important:** The `.env` file is listed in `.gitignore` and must never be committed.

#### Obtaining API Keys

1. **Gemini API Key:** Visit [Google AI Studio](https://aistudio.google.com/apikey) and create a key.
2. **OpenAI API Key:** Visit [OpenAI Platform](https://platform.openai.com/api-keys) and generate a secret key.

### Running Locally

```bash
npm run dev
```

Opens the app at `http://localhost:5173/`.

### Building for Production

```bash
npm run build
npm run preview
```

## Deployment (Vercel)

1. Push the repository to GitHub.
2. Import the repo on [Vercel](https://vercel.com).
3. Add `VITE_GEMINI_KEY` and `VITE_OPENAI_KEY` under **Settings → Environment Variables**.
4. Deploy.

## Documentation

| Document | Description |
|---|---|
| [docs/SETUP.md](docs/SETUP.md) | Detailed environment setup and configuration guide |
| [docs/API.md](docs/API.md) | API integration reference for all external services |
| [docs/COMPONENTS.md](docs/COMPONENTS.md) | Component architecture, props, and usage examples |

## License

Private — Pear Media
