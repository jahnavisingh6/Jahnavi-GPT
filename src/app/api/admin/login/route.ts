import { NextResponse } from "next/server";
import { ADMIN_COOKIE_NAME } from "@/lib/constants";
import { createAdminCookieValue } from "@/lib/admin";
import { hasAdminSecret, requireAdminSecret } from "@/lib/config";
import { parseAdminSecretInput } from "@/lib/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    if (!hasAdminSecret()) {
      return NextResponse.json(
        { error: "ADMIN_SECRET is not configured." },
        { status: 500 },
      );
    }

    const { secret } = parseAdminSecretInput(await request.json());

    if (secret !== requireAdminSecret()) {
      return NextResponse.json({ error: "Incorrect admin secret." }, { status: 401 });
    }

    const response = NextResponse.json({ ok: true });
    response.cookies.set({
      name: ADMIN_COOKIE_NAME,
      value: createAdminCookieValue(),
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 8,
    });

    return response;
  } catch (caughtError) {
    return NextResponse.json(
      {
        error:
          caughtError instanceof Error ? caughtError.message : "Login failed.",
      },
      { status: 400 },
    );
  }
}
