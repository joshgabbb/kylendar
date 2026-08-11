import NextAuth from "next-auth";
import { authConfig } from "@/auth.config";

// Built from the edge-safe config only (no Prisma adapter) — see the
// comment in src/auth.config.ts for why this must stay separate from
// the full config in src/lib/auth.ts.
const { auth } = NextAuth(authConfig);

export default auth;

export const config = {
  // Run on everything except static assets and Next.js internals.
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|webp)$).*)"],
};
