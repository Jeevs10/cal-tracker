import { NextRequest, NextResponse } from "next/server";
import { getUserId } from "@/lib/auth";
import { anthropic, FOOD_ESTIMATE_MODEL } from "@/lib/anthropic/client";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { foodEstimateSchema, FOOD_ESTIMATE_SYSTEM_PROMPT } from "@/lib/anthropic/foodEstimateSchema";
import { db } from "@/lib/db";
import { estimateRequests } from "@/lib/db/schema";

const ALLOWED_MEDIA_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;

// 'listener' = local dev/testing backend (scripts/estimate-listener.ts, runs against
// your Claude Code Pro/Max login, no API billing). 'api' = the real Anthropic API,
// used in production. Swap by changing this one env var — no other code changes.
const ESTIMATION_BACKEND = process.env.ESTIMATION_BACKEND || "api";

export async function POST(request: NextRequest) {
  const userId = await getUserId();
  if (!userId) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await request.json();
  const { imageBase64, mediaType, userText } = body as {
    imageBase64?: string;
    mediaType?: string;
    userText?: string;
  };

  const hasImage = !!imageBase64 && !!mediaType;
  const trimmedText = userText?.trim() || "";

  if (!hasImage && !trimmedText) {
    return NextResponse.json({ error: "Provide a photo or a text description" }, { status: 400 });
  }
  if (hasImage && !ALLOWED_MEDIA_TYPES.includes(mediaType as (typeof ALLOWED_MEDIA_TYPES)[number])) {
    return NextResponse.json({ error: `Unsupported mediaType: ${mediaType}` }, { status: 400 });
  }

  if (ESTIMATION_BACKEND === "listener") {
    const [inserted] = await db
      .insert(estimateRequests)
      .values({
        userId,
        imageBase64: hasImage ? imageBase64 : null,
        mediaType: hasImage ? mediaType : null,
        userText: trimmedText || null,
      })
      .returning({ id: estimateRequests.id });

    return NextResponse.json({ requestId: inserted.id });
  }

  try {
    const message = await anthropic.messages.parse({
      model: FOOD_ESTIMATE_MODEL,
      max_tokens: 1024,
      system: FOOD_ESTIMATE_SYSTEM_PROMPT,
      output_config: { format: zodOutputFormat(foodEstimateSchema) },
      messages: [
        {
          role: "user",
          content: hasImage
            ? [
                {
                  type: "image",
                  source: { type: "base64", media_type: mediaType as "image/jpeg", data: imageBase64! },
                },
                { type: "text", text: trimmedText || "(no description provided)" },
              ]
            : [{ type: "text", text: trimmedText }],
        },
      ],
    });

    if (message.stop_reason === "refusal") {
      return NextResponse.json({ error: "The estimate request was declined. Try a different photo." }, { status: 422 });
    }

    if (!message.parsed_output) {
      return NextResponse.json({ error: "Could not parse an estimate from the model response." }, { status: 502 });
    }

    return NextResponse.json({ estimate: message.parsed_output, rawResponse: message });
  } catch (err) {
    console.error("food estimate error", err);
    return NextResponse.json({ error: "Failed to generate estimate" }, { status: 500 });
  }
}
