import { NextResponse } from "next/server";
import { hasSupabaseServerEnv } from "@/lib/config";
import { getPublicKnowledgeMap } from "@/lib/rag";

export const runtime = "nodejs";

export async function GET() {
  try {
    if (!hasSupabaseServerEnv()) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 500 },
      );
    }

    const groups = await getPublicKnowledgeMap();
    return NextResponse.json(groups);
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load the knowledge map.",
      },
      { status: 400 },
    );
  }
}
