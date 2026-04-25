import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin";
import { hasNvidiaEnv, hasSupabaseServerEnv } from "@/lib/config";
import { deleteKnowledgeEntry, saveKnowledgeEntry } from "@/lib/rag";
import { parseKnowledgeInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!hasSupabaseServerEnv() || !hasNvidiaEnv()) {
      return NextResponse.json(
        { error: "Supabase and NVIDIA must be configured first." },
        { status: 500 },
      );
    }

    const { id } = await context.params;
    const entry = await saveKnowledgeEntry(parseKnowledgeInput(await request.json()), id);
    return NextResponse.json(entry);
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "The knowledge entry could not be updated.",
      },
      { status: 400 },
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  try {
    if (!(await isAdminAuthenticated())) {
      return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
    }

    if (!hasSupabaseServerEnv()) {
      return NextResponse.json(
        { error: "Supabase must be configured first." },
        { status: 500 },
      );
    }

    const { id } = await context.params;
    await deleteKnowledgeEntry(id);
    return NextResponse.json({ ok: true });
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "The knowledge entry could not be deleted.",
      },
      { status: 400 },
    );
  }
}
