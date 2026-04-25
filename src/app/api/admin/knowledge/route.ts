import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin";
import { hasNvidiaEnv, hasSupabaseServerEnv } from "@/lib/config";
import { importKnowledgeEntries, saveKnowledgeEntry } from "@/lib/rag";
import {
  parseKnowledgeImportInput,
  parseKnowledgeInput,
} from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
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

    const entry = await saveKnowledgeEntry(parseKnowledgeInput(await request.json()));
    return NextResponse.json(entry);
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "The knowledge entry could not be saved.",
      },
      { status: 400 },
    );
  }
}

export async function PUT(request: Request) {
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

    const result = await importKnowledgeEntries(
      parseKnowledgeImportInput(await request.json()),
    );
    return NextResponse.json(result);
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error
            ? caughtError.message
            : "The bulk import could not be saved.",
      },
      { status: 400 },
    );
  }
}
