import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { ADMIN_COOKIE_NAME } from "@/lib/constants";
import { requireAdminSecret } from "@/lib/config";

function getAdminCookieValue(secret: string) {
  return createHash("sha256")
    .update(`jahnavi-gpt:${secret}`)
    .digest("hex");
}

export function createAdminCookieValue() {
  return getAdminCookieValue(requireAdminSecret());
}

export async function isAdminAuthenticated() {
  try {
    const secret = requireAdminSecret();
    const cookieValue = (await cookies()).get(ADMIN_COOKIE_NAME)?.value;

    if (!cookieValue) {
      return false;
    }

    const expected = Buffer.from(getAdminCookieValue(secret));
    const actual = Buffer.from(cookieValue);

    if (expected.length !== actual.length) {
      return false;
    }

    return timingSafeEqual(expected, actual);
  } catch {
    return false;
  }
}
