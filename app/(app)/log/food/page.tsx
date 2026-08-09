"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { compressForUpload, fileToBase64 } from "@/lib/image";
import { todayISO } from "@/lib/date";
import type { FoodEstimate } from "@/lib/anthropic/foodEstimateSchema";
import { useCelebrate } from "@/components/AchievementCelebration";

const editSchema = z.object({
  food_name: z.string().min(1, "Required"),
  serving_size: z.string().min(1, "Required"),
  calories: z.coerce.number().min(0),
  protein_g: z.coerce.number().min(0),
  carbs_g: z.coerce.number().min(0),
  fat_g: z.coerce.number().min(0),
  fiber_g: z.coerce.number().min(0).optional(),
  sugar_g: z.coerce.number().min(0).optional(),
});

type EditFormInput = z.input<typeof editSchema>;
type EditForm = z.output<typeof editSchema>;

type Stage = "capture" | "estimating" | "review" | "saving";
type Mode = "photo" | "describe";

export default function LogFoodPage() {
  const router = useRouter();
  const celebrate = useCelebrate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [mode, setMode] = useState<Mode>("photo");
  const [stage, setStage] = useState<Stage>("capture");
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageBase64, setImageBase64] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<string | null>(null);
  const [userText, setUserText] = useState("");
  const [estimate, setEstimate] = useState<FoodEstimate | null>(null);
  const [rawResponse, setRawResponse] = useState<unknown>(null);
  const [error, setError] = useState<string | null>(null);
  const [estimatingNote, setEstimatingNote] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<EditFormInput, unknown, EditForm>({ resolver: zodResolver(editSchema) });

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setError(null);
    const compressed = await compressForUpload(file);
    const base64 = await fileToBase64(compressed);

    setPreviewUrl(URL.createObjectURL(compressed));
    setImageBase64(base64);
    setMediaType(compressed.type);
  }

  async function handleEstimate() {
    if (mode === "photo" && (!imageBase64 || !mediaType)) return;
    if (mode === "describe" && !userText.trim()) return;
    setStage("estimating");
    setError(null);

    try {
      const res = await fetch("/api/food/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64, mediaType, userText }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to estimate.");
        setStage("capture");
        return;
      }

      if (data.requestId) {
        await pollEstimate(data.requestId);
        return;
      }

      setEstimate(data.estimate);
      setRawResponse(data.rawResponse);
      reset(data.estimate);
      setStage("review");
    } catch {
      setError("Failed to estimate. Check your connection and try again.");
      setStage("capture");
    }
  }

  async function pollEstimate(requestId: string) {
    setEstimatingNote("Waiting for the local Claude listener to pick this up…");
    const startedAt = Date.now();
    const timeoutMs = 120_000;

    while (Date.now() - startedAt < timeoutMs) {
      await new Promise((resolve) => setTimeout(resolve, 2000));

      const res = await fetch(`/api/food/estimate/${requestId}`);
      const data = await res.json();

      if (data.status === "done") {
        setEstimate(data.estimate);
        setRawResponse(data.rawResponse);
        reset(data.estimate);
        setStage("review");
        setEstimatingNote(null);
        return;
      }
      if (data.status === "error") {
        setError(data.error || "The listener failed to produce an estimate.");
        setStage("capture");
        setEstimatingNote(null);
        return;
      }
      if (data.status === "processing") {
        setEstimatingNote(mode === "photo" ? "Claude Code is analyzing your photo…" : "Claude Code is estimating your meal…");
      }
    }

    setError("Timed out waiting for the local listener. Is `npm run listener` running?");
    setStage("capture");
    setEstimatingNote(null);
  }

  async function onSave(values: EditForm) {
    setStage("saving");
    setError(null);

    const changed =
      estimate &&
      (values.food_name !== estimate.food_name ||
        values.serving_size !== estimate.serving_size ||
        values.calories !== estimate.calories ||
        values.protein_g !== estimate.protein_g ||
        values.carbs_g !== estimate.carbs_g ||
        values.fat_g !== estimate.fat_g ||
        values.fiber_g !== estimate.fiber_g ||
        values.sugar_g !== estimate.sugar_g);

    try {
      const res = await fetch("/api/food/log", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          imageBase64,
          mediaType,
          logDate: todayISO(),
          name: values.food_name,
          description: userText || null,
          servingSize: values.serving_size,
          calories: values.calories,
          proteinG: values.protein_g,
          carbsG: values.carbs_g,
          fatG: values.fat_g,
          fiberG: values.fiber_g,
          sugarG: values.sugar_g,
          source: changed ? "ai_edited" : "ai_estimate",
          aiConfidence: estimate?.confidence,
          aiRawResponse: rawResponse,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Failed to save.");
        setStage("review");
        return;
      }

      celebrate(data.newAchievements || []);
      router.push("/today");
      router.refresh();
    } catch {
      setError("Failed to save. Check your connection and try again.");
      setStage("review");
    }
  }

  function reset_() {
    setStage("capture");
    setPreviewUrl(null);
    setImageBase64(null);
    setMediaType(null);
    setUserText("");
    setEstimate(null);
    setRawResponse(null);
    setError(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  }

  return (
    <div className="px-4 pt-6">
      <h1 className="mb-4 font-display text-3xl font-bold text-foreground">📸 Log food</h1>

      {error && (
        <p className="clay-card mb-4 bg-destructive px-4 py-3 text-sm font-bold text-destructive-foreground">
          {error}
        </p>
      )}

      {(stage === "capture" || stage === "estimating") && (
        <div className="flex flex-col gap-4">
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => setMode("photo")}
              className={`clay-btn flex-1 py-2 text-sm font-bold ${
                mode === "photo" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              📸 Photo
            </button>
            <button
              type="button"
              onClick={() => setMode("describe")}
              className={`clay-btn flex-1 py-2 text-sm font-bold ${
                mode === "describe" ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
              }`}
            >
              ✏️ Describe
            </button>
          </div>

          {mode === "photo" ? (
            <>
              {previewUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={previewUrl}
                  alt="Selected food"
                  className="w-full rounded-3xl border-2 border-border object-cover"
                  style={{ maxHeight: 320 }}
                />
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="clay-card flex h-56 flex-col items-center justify-center gap-2 border-dashed text-muted-foreground"
                >
                  <span className="animate-float text-5xl">📷</span>
                  <span className="text-sm font-bold">Take or choose a photo</span>
                </button>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileChange}
                className="hidden"
              />
              {previewUrl && (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="text-sm font-bold text-muted-foreground underline"
                >
                  Choose a different photo
                </button>
              )}

              <div className="flex flex-col gap-1">
                <label htmlFor="userText" className="text-sm font-bold text-foreground">
                  Name or description (optional)
                </label>
                <input
                  id="userText"
                  type="text"
                  value={userText}
                  onChange={(e) => setUserText(e.target.value)}
                  placeholder="e.g. grilled chicken salad"
                  className="clay-input px-4 py-3 text-base"
                />
              </div>
            </>
          ) : (
            <div className="flex flex-col gap-1">
              <label htmlFor="userText" className="text-sm font-bold text-foreground">
                Describe what you ate
              </label>
              <textarea
                id="userText"
                value={userText}
                onChange={(e) => setUserText(e.target.value)}
                placeholder="e.g. 2 scrambled eggs, a slice of whole wheat toast with butter, and a medium banana"
                rows={4}
                className="clay-input px-4 py-3 text-base"
              />
            </div>
          )}

          <button
            type="button"
            disabled={(mode === "photo" ? !imageBase64 : !userText.trim()) || stage === "estimating"}
            onClick={handleEstimate}
            className="clay-btn bg-primary px-4 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
          >
            {stage === "estimating" ? "Estimating… ✨" : "Estimate calories ✨"}
          </button>
          {estimatingNote && (
            <p className="text-center text-xs font-semibold text-muted-foreground">{estimatingNote}</p>
          )}
        </div>
      )}

      {(stage === "review" || stage === "saving") && estimate && (
        <form onSubmit={handleSubmit(onSave)} className="animate-pop-in flex flex-col gap-4">
          {previewUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={previewUrl}
              alt="Selected food"
              className="w-full rounded-3xl border-2 border-border object-cover"
              style={{ maxHeight: 240 }}
            />
          )}

          <p className="clay-card bg-muted px-4 py-2 text-xs font-semibold text-muted-foreground">
            Confidence: {estimate.confidence}
            {estimate.notes ? ` — ${estimate.notes}` : ""}
          </p>

          <Field label="Food name" error={errors.food_name?.message}>
            <input {...register("food_name")} className={inputClass} />
          </Field>
          <Field label="Serving size" error={errors.serving_size?.message}>
            <input {...register("serving_size")} className={inputClass} />
          </Field>
          <Field label="Calories" error={errors.calories?.message}>
            <input type="number" step="1" {...register("calories")} className={inputClass} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Protein (g)" error={errors.protein_g?.message}>
              <input type="number" step="0.1" {...register("protein_g")} className={inputClass} />
            </Field>
            <Field label="Carbs (g)" error={errors.carbs_g?.message}>
              <input type="number" step="0.1" {...register("carbs_g")} className={inputClass} />
            </Field>
            <Field label="Fat (g)" error={errors.fat_g?.message}>
              <input type="number" step="0.1" {...register("fat_g")} className={inputClass} />
            </Field>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Fiber (g)" optional>
              <input type="number" step="0.1" {...register("fiber_g")} className={inputClass} />
            </Field>
            <Field label="Sugar (g)" optional>
              <input type="number" step="0.1" {...register("sugar_g")} className={inputClass} />
            </Field>
          </div>

          <div className="mt-2 flex gap-3">
            <button
              type="button"
              onClick={reset_}
              className="clay-btn flex-1 bg-muted px-4 py-3 text-base font-bold text-foreground"
            >
              {mode === "photo" ? "Retake" : "Start over"}
            </button>
            <button
              type="submit"
              disabled={stage === "saving"}
              className="clay-btn flex-1 bg-primary px-4 py-3 text-base font-bold text-primary-foreground disabled:opacity-50"
            >
              {stage === "saving" ? "Saving…" : "Save 🎉"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}

const inputClass = "clay-input px-4 py-3 text-base";

function Field({
  label,
  error,
  optional,
  children,
}: {
  label: string;
  error?: string;
  optional?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label className="text-sm font-bold text-foreground">
        {label}
        {optional && <span className="font-normal text-muted-foreground"> (optional)</span>}
      </label>
      {children}
      {error && <p className="text-xs font-semibold text-destructive">{error}</p>}
    </div>
  );
}
