import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin";
import { hasSupabaseServerEnv } from "@/lib/config";
import { listConversationBundles } from "@/lib/rag";

export const runtime = "nodejs";

export async function GET() {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!hasSupabaseServerEnv()) {
      return NextResponse.json(
        { error: "Supabase is not configured." },
        { status: 500 },
      );
    }

    const bundles = await listConversationBundles();
    return NextResponse.json(bundles);
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "Could not load conversations.",
      },
      { status: 400 },
    );
  }
}
