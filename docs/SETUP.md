# Environment Setup Guide

Complete instructions for setting up the Pear Media development environment from scratch.

---

## Table of Contents

- [Prerequisites](#prerequisites)
- [Installation](#installation)
- [API Key Configuration](#api-key-configuration)
- [Running the Application](#running-the-application)
- [VS Code Setup](#vs-code-setup)
- [Deployment](#deployment)
- [Troubleshooting](#troubleshooting)

---

## Prerequisites

| Requirement | Minimum Version | Check Command |
|---|---|---|
| Node.js | v18.0.0 | `node --version` |
| npm | v9.0.0 | `npm --version` |

---

## Installation

```bash
# Clone the repository
git clone <repo-url>
cd my-app

# Install dependencies
npm install
```

### Installed Dependencies

| Package | Purpose |
|---|---|
| `react` / `react-dom` | UI framework |
| `lucide-react` | Icon library (tree-shakeable SVG icons) |
| `typescript` | Type checking |
| `vite` | Build tool and dev server |
| `@vitejs/plugin-react` | React fast refresh and JSX transform |
| `eslint` + plugins | Code linting |

> **Note:** No AI SDK packages are required. All Hugging Face API calls use the browser's native `fetch`.

---

## API Key Configuration

### Step 1: Create the `.env` File

Create a file named `.env` in the project root directory:

```env
VITE_HF_TOKEN=your_huggingface_token_here
```

> **Important:** All Vite environment variables must be prefixed with `VITE_` to be accessible in client-side code.

### Step 2: Obtain a Hugging Face Access Token

1. Go to [Hugging Face Settings → Access Tokens](https://huggingface.co/settings/tokens).
2. Sign in or create a free account.
3. Click **New token** → choose **Read** permission → click **Generate**.
4. Copy the token and paste it as the value for `VITE_HF_TOKEN`.
5. The free Inference API has rate limits (~a few requests per minute) but costs **$0**.

> **Note:** Cold-started models may take 10-30 seconds to load on first request. The app automatically retries on 503 responses.

### Step 3: Verify `.gitignore`

Confirm that `.env` is listed in `.gitignore`:

```gitignore
node_modules
dist
dist-ssr
*.local
.env
```

### Step 4: Restart the Dev Server

Environment variables are read at startup. After changing `.env`, restart with:

```bash
# Stop the running server (Ctrl+C), then:
npm run dev
```

---

## Running the Application

### Development Mode

```bash
npm run dev
```

Opens a local server at `http://localhost:5173/` with hot module replacement (HMR).

### Production Build

```bash
npm run build
```

Runs TypeScript type-checking followed by a Vite production build. Output goes to `dist/`.

### Preview Production Build

```bash
npm run preview
```

Serves the `dist/` folder locally to test the production build.

### Lint

```bash
npm run lint
```

Runs ESLint across all source files.

---

## VS Code Setup

### Recommended Extensions

| Extension | ID | Purpose |
|---|---|---|
| Prettier | `esbenp.prettier-vscode` | Code formatting |
| ES7+ Snippets | `dsznajder.es7-react-js-snippets` | React component snippets |
| ESLint | `dbaeumer.vscode-eslint` | Inline lint errors |

### Recommended Settings

Add to `.vscode/settings.json`:

```json
{
  "editor.formatOnSave": true,
  "editor.defaultFormatter": "esbenp.prettier-vscode",
  "editor.codeActionsOnSave": {
    "source.fixAll.eslint": "explicit"
  }
}
```

---

## Deployment

### Vercel (Recommended)

1. Push the repository to GitHub.
2. Go to [vercel.com](https://vercel.com) and click **Import Project**.
3. Select the GitHub repository.
4. Under **Settings → Environment Variables**, add:
   - `VITE_HF_TOKEN` = your Hugging Face access token
5. Click **Deploy**.

### Netlify (Alternative)

1. Push the repository to GitHub.
2. Go to [netlify.com](https://netlify.com) and click **Add new site → Import an existing project**.
3. Set the build command to `npm run build` and publish directory to `dist`.
4. Add `VITE_HF_TOKEN` under **Site settings → Environment variables**.
5. Deploy.

---

## Troubleshooting

### "Hugging Face token missing"

- Verify `VITE_HF_TOKEN` exists in `.env` (not `.env.local` or `.env.example`).
- Confirm the token is not the placeholder value `your_huggingface_token_here`.
- Restart the dev server after editing `.env`.

### "Model failed to load after multiple retries"

- Some Hugging Face models take time to cold-start on the free tier.
- Wait a minute and try again — the model will remain warm for subsequent requests.
- If the issue persists, check [Hugging Face Status](https://status.huggingface.co/).

### Build Fails with Type Errors

```bash
npx tsc --noEmit
```

This runs the TypeScript compiler without emitting files, showing all type errors.

### Port Already in Use

Vite automatically tries the next available port. If `5173` is taken, it will use `5174`, etc.

### CORS Errors

Both Gemini and OpenAI APIs support direct browser requests. If you hit CORS issues, verify you're using the correct endpoint URLs from `apiHelpers.ts`.

### Image Upload Fails

- Check that the image is under 20MB (configurable in `constants.ts` via `APP_CONFIG.maxImageSizeMB`).
- Supported formats: PNG, JPG, JPEG, WEBP.
