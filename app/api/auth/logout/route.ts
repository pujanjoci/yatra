import {
  clearSessionCookie,
  getSessionTokenFromCookies,
} from "@/lib/server/auth";
import { mutateDb } from "@/lib/server/db";
import { handleApi, ok } from "@/lib/server/http";

export async function POST() {
  return handleApi(async () => {
    const token = await getSessionTokenFromCookies();
    if (token) {
      await mutateDb((db) => {
        db.sessions = db.sessions.filter((s) => s.token !== token);
      });
    }
    const response = ok({ ok: true });
    clearSessionCookie(response);
    return response;
  });
}
