import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  GOOGLE_STATE_COOKIE_NAME,
  generateToken,
  getAppUrl,
  isGoogleOAuthConfigured,
  sanitizeRedirectPath,
} from "@/lib/auth";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const nextPath = sanitizeRedirectPath(url.searchParams.get("next"));
  const appUrl = getAppUrl(request);

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl));
  }

  const state = generateToken();
  const cookieStore = await cookies();
  cookieStore.set(
    GOOGLE_STATE_COOKIE_NAME,
    JSON.stringify({ state, next: nextPath }),
    {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 10, // 10 minutes
    }
  );

  const googleAuthUrl = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  googleAuthUrl.searchParams.set("client_id", process.env.GOOGLE_CLIENT_ID!.trim());
  googleAuthUrl.searchParams.set("redirect_uri", `${appUrl}/api/auth/google/callback`);
  googleAuthUrl.searchParams.set("response_type", "code");
  googleAuthUrl.searchParams.set("scope", "openid email profile");
  googleAuthUrl.searchParams.set("state", state);
  googleAuthUrl.searchParams.set("prompt", "select_account");

  return NextResponse.redirect(googleAuthUrl.toString());
}
