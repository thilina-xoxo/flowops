import { createServerClient } from "@supabase/ssr";
import { type NextRequest, NextResponse } from "next/server";

import { getPublicEnv } from "@/lib/env";

const protectedRoutePrefixes = ["/dashboard", "/requests", "/approvals", "/admin"];

export async function updateSession(request: NextRequest) {
  const env = getPublicEnv();
  const requestHeaders = new Headers(request.headers);
  requestHeaders.delete("x-flowops-user-id");
  requestHeaders.delete("x-flowops-user-email");
  let cookiesToSet: Array<{
    name: string;
    value: string;
    options?: Parameters<NextResponse["cookies"]["set"]>[2];
  }> = [];

  function createResponse() {
    const nextResponse = NextResponse.next({
      request: {
        headers: requestHeaders,
      },
    });

    cookiesToSet.forEach(({ name, value, options }) => {
      nextResponse.cookies.set(name, value, options);
    });

    return nextResponse;
  }

  let response = createResponse();

  const supabase = createServerClient(
    env.NEXT_PUBLIC_SUPABASE_URL,
    env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(updatedCookies) {
          updatedCookies.forEach((cookie) => {
            request.cookies.set(cookie.name, cookie.value);
          });
          cookiesToSet = updatedCookies;
          response = createResponse();
        },
      },
    }
  );

  const isProtectedRoute = protectedRoutePrefixes.some((prefix) =>
    request.nextUrl.pathname.startsWith(prefix)
  );

  const {
    data: { session },
  } = await supabase.auth.getSession();

  if (isProtectedRoute && !session) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirectedFrom", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user?.id && user.email) {
    requestHeaders.set("x-flowops-user-id", user.id);
    requestHeaders.set("x-flowops-user-email", user.email);
    response = createResponse();
  }

  if (isProtectedRoute && !user) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    redirectUrl.searchParams.set("redirectedFrom", request.nextUrl.pathname);
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}
