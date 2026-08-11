import type { NextAuthConfig } from "next-auth";

const PUBLIC_ROUTES = ["/login", "/register", "/forgot-password", "/reset-password"];

/**
 * Split from lib/auth.ts on purpose. Middleware runs on Vercel's Edge
 * runtime, which can't load the Prisma adapter (it needs Node.js APIs
 * Prisma's engine relies on). This config has no adapter and no providers
 * that touch the database — it only carries the `authorized` callback,
 * which is all middleware needs to gate routes. The full config (adapter,
 * Google, credentials) lives in lib/auth.ts and only runs in Node contexts
 * (route handlers, server components) where Prisma is safe to use.
 */
export const authConfig = {
  pages: { signIn: "/login", error: "/login" },
  providers: [],
  callbacks: {
    authorized({ auth, request }) {
      const isLoggedIn = !!auth?.user;
      const { pathname } = request.nextUrl;
      const isPublicRoute = PUBLIC_ROUTES.some((route) => pathname.startsWith(route));
      const isApiAuthRoute = pathname.startsWith("/api/auth");

      if (isApiAuthRoute) return true;
      if (!isLoggedIn && !isPublicRoute) return false; // Auth.js redirects to pages.signIn with ?callbackUrl automatically
      if (isLoggedIn && isPublicRoute) {
        return Response.redirect(new URL("/dashboard", request.nextUrl));
      }
      return true;
    },
  },
} satisfies NextAuthConfig;
