'use client';

import { useEffect, useMemo, useState } from "react";

type AspectRatio = "16:9" | "9:16" | "21:9" | "1:1";
type CameraMove = "dynamic" | "steady" | "aerial" | "tracking" | "handheld";
type MoodPalette = "neo-noir" | "ethereal" | "gritty" | "luminous" | "vintage";
type StylePreset =
  | "ultra_cinematic"
  | "architectural"
  | "documentary"
  | "wildlife"
  | "fashion";

type GenerationStatus = "queued" | "running" | "completed" | "failed";

interface GenerationJob {
  id: string;
  prompt: string;
  negativePrompt?: string;
  aspectRatio: AspectRatio;
  durationSeconds: number;
  camera: CameraMove;
  mood: MoodPalette;
  stylePreset: StylePreset;
  status: GenerationStatus;
  progress: number;
  createdAt: string;
  updatedAt: string;
  error?: string;
  thumbnails?: string[];
  videoUrl?: string;
  downloadUrl?: string;
  operationId?: string;
  requestId?: string;
}

const aspectRatioOptions: { label: string; value: AspectRatio; description: string }[] = [
  { label: "16:9", value: "16:9", description: "Ultra HD Widescreen (8K 7680×4320)" },
  { label: "21:9", value: "21:9", description: "Anamorphic CinemaScope" },
  { label: "9:16", value: "9:16", description: "Vertical / Reels" },
  { label: "1:1", value: "1:1", description: "Square / Hero Shots" }
];

const cameraMoves: { label: string; value: CameraMove; description: string }[] = [
  { label: "Dynamic Gimbal", value: "dynamic", description: "Fluid, responsive motion" },
  { label: "Locked Off", value: "steady", description: "Perfectly stable high-end tripod" },
  { label: "Cinematic Drone", value: "aerial", description: "Sweeping aerial parallax" },
  { label: "Precision Tracking", value: "tracking", description: "Subject-focused dolly" },
  { label: "Handheld Pro", value: "handheld", description: "Organic intelligent shake" }
];

const moodPalettes: { label: string; value: MoodPalette; swatch: string }[] = [
  { label: "Neo Noir", value: "neo-noir", swatch: "linear-gradient(135deg,#0b0d2b,#43185d)" },
  { label: "Ethereal Dawn", value: "ethereal", swatch: "linear-gradient(135deg,#f7c8ff,#92cafb)" },
  { label: "Gritty Urban", value: "gritty", swatch: "linear-gradient(135deg,#1c2224,#5f6567)" },
  { label: "Luminous Future", value: "luminous", swatch: "linear-gradient(135deg,#3f8cff,#37d67a)" },
  { label: "Analog Vintage", value: "vintage", swatch: "linear-gradient(135deg,#ffe29f,#ffa99f)" }
];

const stylePresets: { label: string; value: StylePreset; description: string }[] = [
  { label: "Ultra Cinematic", value: "ultra_cinematic", description: "IMAX-graded 8K realism" },
  { label: "Architectural", value: "architectural", description: "Hyper-detailed environments" },
  { label: "Documentary", value: "documentary", description: "Natural lighting + subject focus" },
  { label: "Wildlife", value: "wildlife", description: "Telephoto realism & motion" },
  { label: "High Fashion", value: "fashion", description: "Editorial grade, flawless lighting" }
];

const presetPrompts: string[] = [
  "Establishing drone shot gliding over a cyberpunk city at dusk, neon reflections shimmering across rain-soaked rooftops, volumetric fog diffusing light, ultra real rendering, 8K IMAX lensing, cinematic depth of field, complex crowd motion.",
  "Slow tracking shot through an ancient rainforest waterfall, macro detail on droplets, god rays slicing through mist, creatures emerging subtly, hyper-real textures, Dolby Vision lighting, cinematic score energy.",
  "Handheld cinematic pursuit inside a futuristic fashion runway, reflective chrome fabrics, laser light beams, anamorphic lens flares, slow shutter streaks, hyper realistic materials, global illumination.",
  "Dynamic gimbal shot following a concept hypercar through winding alpine roads, sunrise golden hour, photoreal atmospherics, tire smoke interaction, 8K motion blur, ray-traced reflections."
];

const statusCopy: Record<GenerationStatus, { label: string; accentClass: string }> = {
  queued: { label: "Queued", accentClass: "status-badge active" },
  running: { label: "Rendering", accentClass: "status-badge active" },
  completed: { label: "Ready", accentClass: "status-badge success" },
  failed: { label: "Failed", accentClass: "status-badge error" }
};

function generateTempId() {
  return `local-${Math.random().toString(36).slice(2, 10)}`;
}

function nowIso() {
  return new Date().toISOString();
}

function LoadingDots() {
  return (
    <span className="loading-dots">
      <span />
      <span />
      <span />
    </span>
  );
}

export default function HomePage() {
  const [prompt, setPrompt] = useState(presetPrompts[0]);
  const [negativePrompt, setNegativePrompt] = useState(
    "Avoid unrealistic physics, low-resolution textures, artifacts, flickering, or watermarked content."
  );
  const [durationSeconds, setDurationSeconds] = useState(12);
  const [aspectRatio, setAspectRatio] = useState<AspectRatio>("16:9");
  const [camera, setCamera] = useState<CameraMove>("dynamic");
  const [mood, setMood] = useState<MoodPalette>("neo-noir");
  const [stylePreset, setStylePreset] = useState<StylePreset>("ultra_cinematic");
  const [jobs, setJobs] = useState<GenerationJob[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [pollCount, setPollCount] = useState(0);

  useEffect(() => {
    if (!jobs.some((job) => job.status === "running")) {
      return;
    }

    const interval = setInterval(async () => {
      setJobs((existingJobs) =>
        existingJobs.map((job) => {
          if (job.status !== "running" || !job.operationId) {
            return job;
          }
          return { ...job, progress: Math.min(job.progress + 6, 92) };
        })
      );

      setPollCount((prev) => prev + 1);
      const activeJobs = jobs.filter((job) => job.status === "running" && job.operationId);
      await Promise.all(
        activeJobs.map(async (job) => {
          try {
            const response = await fetch(`/api/video-status/${job.operationId}`);
            if (!response.ok) {
              throw new Error("Status polling failed");
            }
            const payload = await response.json();
            if (payload?.done) {
              const videoUrl =
                payload?.response?.output?.video?.uri ??
                payload?.response?.result?.media?.[0]?.uri ??
                payload?.response?.media?.[0]?.uri ??
                payload?.response?.videoUri ??
                payload?.result?.media?.[0]?.uri;
              const downloadUrl =
                payload?.response?.output?.media?.find((item: { name?: string }) =>
                  item?.name?.toLowerCase()?.includes("download")
                )?.uri ?? videoUrl;
              const thumbs =
                payload?.response?.output?.thumbnails ??
                payload?.response?.thumbnails ??
                payload?.response?.preview?.frames ??
                payload?.metadata?.previewImages;

              setJobs((prev) =>
                prev.map((existing) =>
                  existing.id === job.id
                    ? {
                        ...existing,
                        status: videoUrl ? "completed" : "failed",
                        progress: videoUrl ? 100 : existing.progress,
                        updatedAt: nowIso(),
                        videoUrl,
                        downloadUrl,
                        thumbnails: Array.isArray(thumbs)
                          ? thumbs
                              .map((item) => {
                                if (typeof item === "string") return item;
                                if (item?.uri) return item.uri;
                                if (item?.url) return item.url;
                                return undefined;
                              })
                              .filter(Boolean)
                          : existing.thumbnails,
                        error: videoUrl ? undefined : "Generation finished without a usable stream."
                      }
                    : existing
                )
              );
            } else if (payload?.error) {
              setJobs((prev) =>
                prev.map((existing) =>
                  existing.id === job.id
                    ? {
                        ...existing,
                        status: "failed",
                        updatedAt: nowIso(),
                        progress: 100,
                        error: payload.error.message ?? "Unknown error from Veo status polling."
                      }
                    : existing
                )
              );
            } else if (payload?.metadata?.progressPercent) {
              setJobs((prev) =>
                prev.map((existing) =>
                  existing.id === job.id
                    ? {
                        ...existing,
                        progress: Math.max(existing.progress, payload.metadata.progressPercent),
                        updatedAt: nowIso()
                      }
                    : existing
                )
              );
            }
          } catch (error) {
            console.error(error);
          }
        })
      );
    }, 8000);

    return () => clearInterval(interval);
  }, [jobs]);

  const activeJob = useMemo(
    () => jobs.find((job) => job.status === "running") ?? jobs[0],
    [jobs]
  );

  const handlePresetClick = (value: string) => {
    setPrompt(value);
  };

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    setIsSubmitting(true);
    const newJobId = generateTempId();
    const createdAt = nowIso();
    const optimisticJob: GenerationJob = {
      id: newJobId,
      prompt,
      negativePrompt,
      aspectRatio,
      durationSeconds,
      camera,
      mood,
      stylePreset,
      status: "queued",
      progress: 4,
      createdAt,
      updatedAt: createdAt
    };

    setJobs((prev) => [optimisticJob, ...prev]);

    try {
      const response = await fetch("/api/generate-video", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          negativePrompt,
          aspectRatio,
          durationSeconds,
          cameraMove: camera,
          mood,
          stylePreset
        })
      });

      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload?.error ?? "Veo generation request failed.");
      }

      const operationId =
        payload?.operationId ||
        payload?.name ||
        payload?.operation?.name ||
        payload?.operation?.operationId ||
        payload?.metadata?.operationId;

      const videoUrl =
        payload?.result?.media?.[0]?.uri ??
        payload?.videoUri ??
        payload?.response?.output?.video?.uri ??
        payload?.output?.video?.uri ??
        payload?.media?.[0]?.uri;

      const downloadUrl =
        payload?.result?.media?.find?.((item: { name?: string }) =>
          item?.name?.toLowerCase()?.includes("download")
        )?.uri ?? videoUrl;

      const thumbnailsRaw =
        payload?.result?.thumbnails ??
        payload?.response?.output?.thumbnails ??
        payload?.thumbnails ??
        payload?.preview?.frames;

      setJobs((prev) =>
        prev.map((job) =>
          job.id === newJobId
            ? {
                ...job,
                status: videoUrl ? "completed" : operationId ? "running" : "failed",
                progress: videoUrl ? 100 : 12,
                updatedAt: nowIso(),
                operationId,
                requestId: payload?.requestId ?? payload?.id,
                videoUrl,
                downloadUrl,
                thumbnails: Array.isArray(thumbnailsRaw)
                  ? thumbnailsRaw
                      .map((item) => {
                        if (typeof item === "string") return item;
                        if (item?.uri) return item.uri;
                        if (item?.url) return item.url;
                        if (item?.imageUri) return item.imageUri;
                        return undefined;
                      })
                      .filter(Boolean)
                  : undefined
              }
            : job
        )
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Unexpected Veo API error.";
      setJobs((prev) =>
        prev.map((job) =>
          job.id === newJobId
            ? {
                ...job,
                status: "failed",
                progress: 100,
                updatedAt: nowIso(),
                error: message
              }
            : job
        )
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const runningCount = jobs.filter((job) => job.status === "running").length;

  return (
    <main>
      <section className="grid" style={{ gap: 36 }}>
        <header className="glass-panel neon-border" style={{ padding: 36, position: "relative" }}>
          <div
            style={{
              position: "absolute",
              inset: "0",
              background:
                "radial-gradient(circle at top right, rgba(63,140,255,0.20), transparent 55%)",
              opacity: 0.65,
              mixBlendMode: "screen"
            }}
          />
          <div style={{ position: "relative", zIndex: 3 }}>
            <div className="tag">
              <span>🎬</span>
              <strong>Google Veo 3.1</strong>
              <span>8K Ultra Cinematic</span>
            </div>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 24, flexWrap: "wrap", marginTop: 24 }}>
              <div style={{ flex: "1 1 420px" }}>
                <h1 style={{ fontSize: 42, lineHeight: 1.04, letterSpacing: -0.4 }}>
                  Directorial-grade video generation for the next wave of storytellers.
                </h1>
                <p style={{ marginTop: 18, maxWidth: 640 }}>
                  Tailor every frame with engineered camera moves, mood palettes, cinematic grade
                  tonemapping, and Veo 3.1&apos;s industry-leading 8K Ultra HD diffusion model. Craft,
                  iterate, and deliver agentic video pipelines ready for production.
                </p>
              </div>
              <div
                className="glass-panel"
                style={{
                  padding: 24,
                  borderRadius: 20,
                  background: "rgba(12,18,28,0.9)",
                  border: "1px solid rgba(118,168,255,0.18)",
                  minWidth: 280
                }}
              >
                <h3 style={{ fontSize: 18, marginBottom: 12 }}>Realtime Telemetry</h3>
                <div className="timeline">
                  <span>Active renders</span>
                  <strong>{runningCount}</strong>
                </div>
                <div className="timeline">
                  <span>Successful deliveries</span>
                  <strong>{jobs.filter((job) => job.status === "completed").length}</strong>
                </div>
                <div className="timeline">
                  <span>Polling cycles</span>
                  <strong>{pollCount}</strong>
                </div>
              </div>
            </div>
          </div>
        </header>

        <section className="grid grid-2">
          <form className="glass-panel" style={{ padding: 32 }} onSubmit={handleSubmit}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <h2 style={{ fontSize: 24 }}>Construct your world</h2>
              <button
                type="button"
                className="button button-secondary"
                onClick={() => handlePresetClick(presetPrompts[Math.floor(Math.random() * presetPrompts.length)])}
              >
                Shuffle Inspiration
              </button>
            </div>

            <label style={{ display: "block", marginTop: 24 }}>
              <span style={{ fontSize: 14, fontWeight: 600, letterSpacing: 0.3 }}>Hero Prompt</span>
              <textarea
                className="textarea"
                value={prompt}
                onChange={(event) => setPrompt(event.target.value)}
                placeholder="Describe the scene, motion, atmosphere, and camera direction..."
                required
              />
            </label>

            <label style={{ display: "block", marginTop: 18 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Negative Prompt</span>
              <textarea
                className="textarea"
                value={negativePrompt}
                onChange={(event) => setNegativePrompt(event.target.value)}
                placeholder="Specify artifacts, compositional issues, or styles to avoid..."
              />
            </label>

            <div style={{ marginTop: 24 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Aspect Ratio</span>
              <div className="chip-row" style={{ marginTop: 10 }}>
                {aspectRatioOptions.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    className={`chip ${aspectRatio === option.value ? "active" : ""}`}
                    onClick={() => setAspectRatio(option.value)}
                  >
                    <strong>{option.label}</strong>&nbsp;·&nbsp;
                    <span className="text-muted">{option.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Camera Direction</span>
              <div className="chip-row" style={{ marginTop: 10 }}>
                {cameraMoves.map((move) => (
                  <button
                    key={move.value}
                    type="button"
                    className={`chip ${camera === move.value ? "active" : ""}`}
                    onClick={() => setCamera(move.value)}
                  >
                    <strong>{move.label}</strong>&nbsp;·&nbsp;
                    <span className="text-muted">{move.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Mood Palette</span>
              <div className="chip-row" style={{ marginTop: 10 }}>
                {moodPalettes.map((palette) => (
                  <button
                    key={palette.value}
                    type="button"
                    className={`chip ${mood === palette.value ? "active" : ""}`}
                    onClick={() => setMood(palette.value)}
                    style={{
                      border: "1px solid rgba(255,255,255,0.12)",
                      background: mood === palette.value ? palette.swatch : palette.swatch,
                      opacity: mood === palette.value ? 1 : 0.6
                    }}
                  >
                    <strong>{palette.label}</strong>
                  </button>
                ))}
              </div>
            </div>

            <div style={{ marginTop: 24 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Style Modules</span>
              <div className="chip-row" style={{ marginTop: 10 }}>
                {stylePresets.map((preset) => (
                  <button
                    key={preset.value}
                    type="button"
                    className={`chip ${stylePreset === preset.value ? "active" : ""}`}
                    onClick={() => setStylePreset(preset.value)}
                  >
                    <strong>{preset.label}</strong>&nbsp;·&nbsp;
                    <span className="text-muted">{preset.description}</span>
                  </button>
                ))}
              </div>
            </div>

            <label style={{ display: "block", marginTop: 28 }}>
              <span style={{ fontSize: 14, fontWeight: 600 }}>Duration (seconds)</span>
              <input
                className="input"
                type="number"
                min={4}
                max={16}
                step={1}
                value={durationSeconds}
                onChange={(event) => setDurationSeconds(Number(event.target.value))}
              />
            </label>

            <div style={{ marginTop: 32, display: "flex", gap: 12, flexWrap: "wrap" }}>
              <button className="button" type="submit" disabled={isSubmitting}>
                {isSubmitting ? (
                  <>
                    <LoadingDots />
                    Rendering with Veo 3.1
                  </>
                ) : (
                  <>
                    <span>🚀</span>
                    Launch Render
                  </>
                )}
              </button>
              <div className="pill">
                <strong>8K</strong>&nbsp;render depth · 32-bit color volume · Dolby HDRX tone map
              </div>
            </div>
          </form>

          <aside className="glass-panel" style={{ padding: 32 }}>
            <h2 style={{ fontSize: 24 }}>Cinematic Playbooks</h2>
            <p style={{ marginTop: 14 }}>
              Deploy curated prompt matrices tuned for Veo&apos;s cinematic latent space. Tap to use
              instantly, then customize tone, motion, and finishing.
            </p>

            <div style={{ display: "grid", gap: 16, marginTop: 32 }}>
              {presetPrompts.map((preset) => (
                <button
                  key={preset.slice(0, 20)}
                  type="button"
                  onClick={() => handlePresetClick(preset)}
                  className="glass-panel"
                  style={{
                    padding: 20,
                    textAlign: "left",
                    borderRadius: 16,
                    border: "1px solid rgba(118,168,255,0.12)",
                    background: "rgba(12,18,28,0.85)",
                    cursor: "pointer"
                  }}
                >
                  <strong style={{ display: "block", marginBottom: 10, fontSize: 16 }}>
                    {preset.split(",")[0]}
                  </strong>
                  <p style={{ color: "var(--muted)", fontSize: 14, lineHeight: 1.5 }}>
                    {preset}
                  </p>
                </button>
              ))}
            </div>

            <div
              className="glass-panel"
              style={{
                marginTop: 32,
                padding: 24,
                borderRadius: 18,
                border: "1px solid rgba(63,140,255,0.2)",
                background:
                  "linear-gradient(120deg, rgba(63, 140, 255, 0.18), rgba(12, 18, 28, 0.75))"
              }}
            >
              <strong style={{ fontSize: 16 }}>Pro tip</strong>
              <p style={{ marginTop: 8, fontSize: 14 }}>
                Pair your primary prompt with production-grade references. Veo hoists keywords like
                lens type, motion verbs, and lighting anchors into the latent camera solver for
                consistent shot-to-shot fidelity.
              </p>
            </div>
          </aside>
        </section>

        <section className="glass-panel" style={{ padding: 32 }}>
          <header style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div>
              <h2 style={{ fontSize: 24 }}>Render Queue</h2>
              <p style={{ marginTop: 6 }}>
                Monitor live progress, inspect previews, and download 8K masters once finalised.
              </p>
            </div>
          </header>

          <div style={{ display: "grid", gap: 18, marginTop: 24 }}>
            {jobs.length === 0 ? (
              <div
                className="glass-panel"
                style={{
                  padding: 32,
                  borderRadius: 18,
                  textAlign: "center",
                  border: "1px dashed rgba(255,255,255,0.08)",
                  background: "rgba(12,18,28,0.7)"
                }}
              >
                <p style={{ fontSize: 15 }}>
                  No renders queued yet. Shape a scene and launch your first Veo 3.1 cinematic.
                </p>
              </div>
            ) : (
              jobs.map((job) => (
                <article key={job.id} className="video-card">
                  <div className="video-preview">
                    {job.videoUrl ? (
                      <video src={job.videoUrl} controls preload="metadata" />
                    ) : job.thumbnails?.length ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={job.thumbnails[0]} alt="Preview frame" />
                    ) : (
                      <span style={{ color: "var(--muted)", fontSize: 13 }}>
                        {job.status === "failed" ? "No preview" : "Awaiting preview"}
                      </span>
                    )}
                  </div>

                  <div style={{ flex: 1 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                      <div>
                        <div className={statusCopy[job.status].accentClass}>
                          <span>{statusCopy[job.status].label}</span>
                          {job.status === "running" && <LoadingDots />}
                          {job.status === "completed" && <span>🎞</span>}
                          {job.status === "failed" && <span>⚠️</span>}
                        </div>
                        <p style={{ marginTop: 10, color: "#f7faff", fontSize: 15, lineHeight: 1.5 }}>
                          {job.prompt}
                        </p>
                      </div>
                      <div style={{ minWidth: 180, textAlign: "right" }}>
                        <div className="pill">
                          {job.aspectRatio} · {job.durationSeconds}s · {job.camera}
                        </div>
                        <p style={{ marginTop: 8, fontSize: 13 }}>
                          Created {new Date(job.createdAt).toLocaleTimeString()}
                        </p>
                      </div>
                    </div>

                    {job.negativePrompt && (
                      <p style={{ marginTop: 12, fontSize: 13 }}>
                        <span style={{ color: "var(--muted)" }}>Avoid:</span>&nbsp;
                        {job.negativePrompt}
                      </p>
                    )}

                    <div
                      style={{
                        marginTop: 16,
                        display: "flex",
                        gap: 12,
                        flexWrap: "wrap",
                        alignItems: "center"
                      }}
                    >
                      <span className="pill">Mood · {job.mood}</span>
                      <span className="pill">Style · {job.stylePreset}</span>
                      {job.requestId && <span className="pill">Request · {job.requestId}</span>}
                      {job.operationId && <span className="pill">Operation · {job.operationId}</span>}
                    </div>

                    {job.status === "failed" && job.error && (
                      <p style={{ marginTop: 16, color: "var(--danger)", fontSize: 14 }}>{job.error}</p>
                    )}

                    <div style={{ marginTop: 18, display: "flex", gap: 12, flexWrap: "wrap" }}>
                      {job.videoUrl && (
                        <a
                          href={job.videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="button"
                          style={{ padding: "10px 18px", fontSize: 14 }}
                        >
                          View 8K Stream
                        </a>
                      )}
                      {job.downloadUrl && job.downloadUrl !== job.videoUrl && (
                        <a
                          href={job.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="button button-secondary"
                          style={{ padding: "10px 18px", fontSize: 14 }}
                        >
                          Download Master
                        </a>
                      )}
                      {job.status !== "failed" && !job.videoUrl && (
                        <div className="pill">In-flight · {job.progress}%</div>
                      )}
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </section>

      {activeJob && (activeJob.status === "running" || activeJob.status === "queued") && (
        <aside className="floating-progress">
          <strong>Rendering &ldquo;{activeJob.prompt.slice(0, 46)}&rdquo;</strong>
          <div className="progress-bar">
            <span style={{ width: `${Math.min(activeJob.progress, 99)}%` }} />
          </div>
          <p style={{ fontSize: 13 }}>
            Veo 3.1 is synthesizing 8K frames · {activeJob.progress}% complete. You&apos;ll receive a
            streaming preview immediately, followed by the full ProRes deliverable.
          </p>
        </aside>
      )}
    </main>
  );
}
