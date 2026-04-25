import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/lib/constants";
import { hasNvidiaEnv, hasSupabaseServerEnv } from "@/lib/config";
import { createChatReply, getSessionUsageStatus } from "@/lib/rag";
import { parseChatInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!hasSupabaseServerEnv() || !hasNvidiaEnv()) {
      return NextResponse.json(
        {
          error:
            "Supabase and NVIDIA credentials must be configured before the chat can run.",
        },
        { status: 500 },
      );
    }

    const { message, threadId } = parseChatInput(await request.json());
    const cookieStore = await cookies();
    const existingSessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const sessionId = existingSessionId || randomUUID();
    const result = await createChatReply({ sessionId, message, threadId });

    const response = NextResponse.json(result);
    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: sessionId,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 30,
    });

    return response;
  } catch (caughtError) {
    const message =
      caughtError instanceof Error
        ? caughtError.message
        : "The chat request failed.";
    const cookieStore = await cookies();
    const sessionId = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    const usage =
      sessionId && message.includes("daily question limit")
        ? await getSessionUsageStatus(sessionId)
        : null;

    return NextResponse.json(
      { error: message, usage },
      {
        status: message.includes("daily question limit") ? 429 : 400,
      },
    );
  }
}
