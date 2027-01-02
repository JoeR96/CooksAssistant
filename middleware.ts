import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse, type NextFetchEvent, type NextRequest } from "next/server";

// Routes that require authentication. Checked BEFORE public matchers so that
// e.g. /recipes/new isn't accidentally treated as public via /recipes.
const isProtectedRoute = createRouteMatcher([
  '/recipes/new',
  '/recipes/:id/edit',
  '/meal-plans(.*)',
  '/shopping-list(.*)',
  '/ingredients(.*)',
  '/seed',
  '/connect',
]);

// Routes that are completely public (no auth required)
const isPublicRoute = createRouteMatcher([
  '/sign-in(.*)',
  '/sign-up(.*)',
  '/',
  '/recipes',
  '/recipes/:id', // recipe detail (single segment)
  '/recipes/:id/cook',
]);

const withClerk = clerkMiddleware(async (auth, request) => {
  if (isProtectedRoute(request)) {
    await auth.protect();
    return;
  }

  if (isPublicRoute(request)) {
    return;
  }

  if (request.nextUrl.pathname.startsWith('/api/')) {
    if (request.method !== 'GET') {
      await auth.protect();
    }
  }
});

const RECIPE_PAGE = /^\/recipes\/[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

/**
 * Apps that import a recipe from its link don't run JavaScript or keep cookies. Clerk sends them off to its own
 * site and the normal page is empty without JavaScript, so they get a plain one. Browsers always send Sec-Fetch-Mode.
 */
export default function middleware(request: NextRequest, event: NextFetchEvent) {
  const isReader = ["GET", "HEAD"].includes(request.method) && !request.headers.has("sec-fetch-mode") && !request.headers.has("rsc") && !request.cookies.has("__client_uat");
  if (isReader && RECIPE_PAGE.test(request.nextUrl.pathname)) {
    const plain = request.nextUrl.clone();
    plain.pathname += "/plain";
    return NextResponse.rewrite(plain);
  }
  return withClerk(request, event);
}

export const config = {
  matcher: [
    // /mcp checks its own key, which Clerk would take for a broken sign-in.
    '/((?!_next|mcp$|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
};
