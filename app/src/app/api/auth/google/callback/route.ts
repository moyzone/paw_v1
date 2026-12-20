import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import {
  GOOGLE_STATE_COOKIE_NAME,
  createSession,
  getAppUrl,
  getRequestMeta,
  isGoogleOAuthConfigured,
  sanitizeRedirectPath,
  setSessionCookie,
} from "@/lib/auth";

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
}

interface GoogleUserInfo {
  id: string;
  email: string;
  verified_email?: boolean;
  name?: string;
  picture?: string;
}

export async function GET(request: Request) {
  const appUrl = getAppUrl(request);
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const returnedState = url.searchParams.get("state");
  const oauthError = url.searchParams.get("error");

  const cookieStore = await cookies();
  const rawStateCookie = cookieStore.get(GOOGLE_STATE_COOKIE_NAME)?.value;
  cookieStore.delete(GOOGLE_STATE_COOKIE_NAME);

  if (oauthError) {
    return NextResponse.redirect(new URL("/login?error=google_cancelled", appUrl));
  }

  if (!isGoogleOAuthConfigured()) {
    return NextResponse.redirect(new URL("/login?error=google_not_configured", appUrl));
  }

  if (!code || !returnedState || !rawStateCookie) {
    return NextResponse.redirect(new URL("/login?error=google_invalid_state", appUrl));
  }

  let nextPath = "/account";
  try {
    const parsedState = JSON.parse(rawStateCookie) as { state?: string; next?: string };
    if (!parsedState.state || parsedState.state !== returnedState) {
      return NextResponse.redirect(new URL("/login?error=google_invalid_state", appUrl));
    }
    nextPath = sanitizeRedirectPath(parsedState.next);
  } catch {
    return NextResponse.redirect(new URL("/login?error=google_invalid_state", appUrl));
  }

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code,
        client_id: process.env.GOOGLE_CLIENT_ID!.trim(),
        client_secret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        redirect_uri: `${appUrl}/api/auth/google/callback`,
        grant_type: "authorization_code",
      }),
    });

    const tokenData = (await tokenRes.json()) as GoogleTokenResponse;
    if (!tokenRes.ok || !tokenData.access_token) {
      console.error("Google token exchange failed:", tokenData);
      return NextResponse.redirect(new URL("/login?error=google_auth_failed", appUrl));
    }

    const userInfoRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
    });

    if (!userInfoRes.ok) {
      return NextResponse.redirect(new URL("/login?error=google_auth_failed", appUrl));
    }

    const googleUser = (await userInfoRes.json()) as GoogleUserInfo;
    if (!googleUser.email || !googleUser.id) {
      return NextResponse.redirect(new URL("/login?error=google_no_email", appUrl));
    }

    if (googleUser.verified_email === false) {
      return NextResponse.redirect(new URL("/login?error=google_unverified_email", appUrl));
    }

    const normalizedEmail = googleUser.email.trim().toLowerCase();

    let user = await prisma.user.findFirst({
      where: {
        OR: [{ googleId: googleUser.id }, { email: normalizedEmail }],
      },
    });

    if (user) {
      if (!user.isActive) {
        return NextResponse.redirect(new URL("/login?error=account_suspended", appUrl));
      }

      user = await prisma.user.update({
        where: { id: user.id },
        data: {
          googleId: user.googleId ?? googleUser.id,
          avatarUrl: googleUser.picture ?? user.avatarUrl,
          emailVerified: user.emailVerified ?? new Date(),
        },
      });
    } else {
      user = await prisma.user.create({
        data: {
          email: normalizedEmail,
          name: googleUser.name?.trim() || normalizedEmail.split("@")[0],
          googleId: googleUser.id,
          avatarUrl: googleUser.picture ?? null,
          role: "CUSTOMER",
          isActive: true,
          emailVerified: new Date(),
        },
      });
    }

    const { token, expiresAt } = await createSession(user.id, getRequestMeta(request));
    await setSessionCookie(token, expiresAt);

    return NextResponse.redirect(new URL(nextPath, appUrl));
  } catch (error) {
    console.error("Google OAuth callback error:", error);
    return NextResponse.redirect(new URL("/login?error=google_auth_failed", appUrl));
  }
}
