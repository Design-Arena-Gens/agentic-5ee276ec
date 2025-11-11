# Veo 3.1 Ultra 8K Generator

Agentic cinematic video generator that orchestrates Google Veo 3.1 to deliver 8K ultra realistic renders with professional-grade prompt controls, live telemetry, and production ready tooling.

## ✨ Capabilities

- 8K (7680×4320) delivery with Dolby HDR tone mapping
- Advanced prompt composer with negative prompts, mood palettes, camera rigs, and style presets
- Render queue with live polling, optimistic progress, and telemetry overlays
- Serverless API routes proxying Veo 3.1 `generateVideo` + operation polling
- Production ready Next.js 14 app router build, optimized for Vercel

## 🚀 Quickstart

```bash
npm install
npm run dev
# open http://localhost:3000
```

### Required environment

Create `.env.local` with your Google AI Studio credentials:

```bash
GOOGLE_VEO_API_KEY=xxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
# optional overrides
# GOOGLE_VEO_ENDPOINT=https://generativelanguage.googleapis.com/v1beta/models/veo-3.1:generateVideo
# GOOGLE_VEO_OPERATIONS_ENDPOINT=https://generativelanguage.googleapis.com/v1beta/operations
```

## 🧠 Architecture

- **UI**: React client components (App Router) with cinematic glassmorphism styling
- **API**: `app/api/generate-video` for job creation & `app/api/video-status/[operationId]` for polling
- **State**: Optimistic job queue management, progress smoothing, resilient polling strategy
- **Tooling**: Next.js 14.2, TypeScript, ESLint (core-web-vitals), ready for Vercel deployment

## 📦 Scripts

| Command        | Description                        |
| -------------- | ---------------------------------- |
| `npm run dev`  | Start local dev server             |
| `npm run build`| Production build                   |
| `npm run start`| Run production server              |
| `npm run lint` | Lint with Next.js/TypeScript rules |

## 🧪 Verification

```bash
npm run lint
npm run build
```

## 📄 License

MIT © Design Arena Gens
