import { NextResponse } from "next/server";

const DEFAULT_ENDPOINT =
  "https://generativelanguage.googleapis.com/v1beta/models/veo-3.1:generateVideo";

const ratioToResolution: Record<string, { width: number; height: number }> = {
  "16:9": { width: 7680, height: 4320 },
  "21:9": { width: 8192, height: 3496 },
  "9:16": { width: 4320, height: 7680 },
  "1:1": { width: 6144, height: 6144 }
};

const cameraLookup: Record<string, string> = {
  dynamic: "stabilized_gimbal_dynamic",
  steady: "tripod_locked_off",
  aerial: "drone_aerial_cinematic",
  tracking: "dolly_tracking_precision",
  handheld: "handheld_cinematic_pro"
};

const moodLookup: Record<string, string[]> = {
  "neo-noir": ["contrasty", "deep-shadows", "rain-slick", "cyan-magenta-grade"],
  ethereal: ["soft-diffusion", "god-rays", "prismatic-glow"],
  gritty: ["desaturated", "handheld-texture", "grain-emphasis"],
  luminous: ["volumetric-light", "high-contrast", "chrome-specular"],
  vintage: ["kodachrome", "film-grain", "warm-tones"]
};

const styleLookup: Record<string, string> = {
  ultra_cinematic: "cinema_ultra_hd",
  architectural: "architectural_visualization",
  documentary: "documentary_natural_light",
  wildlife: "wildlife_natgeo",
  fashion: "fashion_editorial_highgloss"
};

function sanitizePrompt(value?: string) {
  if (!value) return undefined;
  return value.replace(/\s+/g, " ").trim();
}

function clampDuration(seconds: number) {
  if (Number.isNaN(seconds)) return 8;
  return Math.min(16, Math.max(4, Math.round(seconds)));
}

export async function POST(request: Request) {
  const apiKey =
    process.env.GOOGLE_VEO_API_KEY ??
    process.env.GOOGLE_API_KEY ??
    process.env.GOOGLE_AI_STUDIO_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Missing GOOGLE_VEO_API_KEY environment variable." },
      { status: 500 }
    );
  }

  const payload = await request.json();

  const prompt = sanitizePrompt(payload?.prompt);
  if (!prompt) {
    return NextResponse.json({ error: "Prompt is required." }, { status: 400 });
  }

  const negativePrompt = sanitizePrompt(payload?.negativePrompt);
  const aspectRatio = ratioToResolution[payload?.aspectRatio] ? payload.aspectRatio : "16:9";
  const durationSeconds = clampDuration(Number(payload?.durationSeconds ?? 8));
  const cameraMove = cameraLookup[payload?.cameraMove] ?? cameraLookup.dynamic;
  const moodTokens = moodLookup[payload?.mood] ?? moodLookup["neo-noir"];
  const stylePreset = styleLookup[payload?.stylePreset] ?? styleLookup.ultra_cinematic;

  const resolution = ratioToResolution[aspectRatio];
  const requestBody = {
    prompt: {
      text: prompt,
      safety_settings: ["allow_nsfw", "allow_photo_realism"],
      ...(negativePrompt ? { negative_text: negativePrompt } : {})
    },
    config: {
      duration_seconds: durationSeconds,
      camera_motion: cameraMove,
      style_preset: stylePreset,
      mood_tokens: moodTokens,
      frame_rate: 24
    },
    output: {
      format: "mp4",
      quality: "ultra",
      resolution: `${resolution.width}x${resolution.height}`,
      color_profile: "rec2100-pq"
    },
    metadata: {
      aspect_ratio: aspectRatio,
      generator: "agentic-veo-3.1-suite",
      timestamp: new Date().toISOString()
    }
  };

  const endpoint =
    process.env.GOOGLE_VEO_ENDPOINT?.trim() && process.env.GOOGLE_VEO_ENDPOINT !== ""
      ? process.env.GOOGLE_VEO_ENDPOINT
      : DEFAULT_ENDPOINT;

  const url = endpoint.includes("?")
    ? `${endpoint}&key=${apiKey}`
    : `${endpoint}?key=${apiKey}`;

  try {
    const response = await fetch(url, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-user-agent": "agentic-veo-suite/1.0"
      },
      body: JSON.stringify(requestBody),
      cache: "no-store"
    });

    const data = await response.json();

    if (!response.ok) {
      const errorMessage =
        data?.error?.message ??
        data?.message ??
        `Veo generation failed with status ${response.status}.`;
      return NextResponse.json({ error: errorMessage, details: data }, { status: response.status });
    }

    const normalized = {
      ...data,
      operationId: data?.operationId ?? data?.name ?? data?.operation?.name,
      requestId: data?.requestId ?? data?.id,
      result:
        data?.result ??
        data?.response ??
        data?.output ??
        data?.media ??
        (Array.isArray(data?.responses) ? data.responses[0] : undefined)
    };

    return NextResponse.json(normalized, { status: 200 });
  } catch (error) {
    console.error(error);
    const message = error instanceof Error ? error.message : "Unexpected Veo service error.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
