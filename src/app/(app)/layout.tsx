import { redirect } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { SignOutButton } from "@/components/shared/sign-out-button";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const session = await auth();
  if (!session) redirect("/login");

  return (
    <div className="min-h-screen bg-background">
      <header className="glass sticky top-0 z-10 flex items-center justify-between px-4 py-3 sm:px-6">
        <div className="flex items-center gap-3 sm:gap-6">
          <span className="font-display text-base sm:text-lg">Planner</span>
          <nav className="flex items-center gap-3 text-sm text-muted-foreground sm:gap-4">
            <Link href="/dashboard" className="hover:text-foreground">
              Dashboard
            </Link>
            <Link href="/calendar" className="hover:text-foreground">
              Calendar
            </Link>
          </nav>
        </div>
        <div className="flex items-center gap-2 sm:gap-3">
          <span className="hidden truncate text-sm text-muted-foreground sm:inline sm:max-w-[160px] lg:max-w-none">
            {session.user.email}
          </span>
          <SignOutButton />
        </div>
      </header>
      <main>{children}</main>
    </div>
  );
}
