import type { AuthMePayload } from "@/types";
import { getSessionUser } from "@/lib/server/auth";
import { handleApi, ok } from "@/lib/server/http";

export async function GET() {
  return handleApi(async () => {
    const user = await getSessionUser();
    return ok<AuthMePayload>({ user });
  });
}
