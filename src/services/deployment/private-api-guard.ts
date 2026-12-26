import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { isPublicPortfolioMode, isUnavailableInPublicMode } from "@/services/deployment/public-mode";
import { isLocalEnvironment } from "./auth-config";

export async function privateApiUnavailableResponse(pathname: string) {
  if (isLocalEnvironment()) {
    return null;
  }

  const cookieStore = await cookies();
  const hasAuthCookie =
    cookieStore.get("studio_access_token")?.value === "unlocked_studio_session";

  if (hasAuthCookie) {
    return null;
  }

  if (isPublicPortfolioMode() && isUnavailableInPublicMode(pathname)) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  return null;
}
