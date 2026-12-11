"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "~/hooks/api/auth";
import { ForFormsBrand, ForFormsLoading } from "~/components/forforms";
import { Button } from "~/components/ui/button";
import { WorkspaceHeader } from "~/components/workspace-header";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { session, refresh } = useSession();
  const router = useRouter();
  useEffect(() => {
    if (session.status === "anonymous")
      router.replace(
        "/login?next=" + encodeURIComponent(window.location.pathname + window.location.search),
      );
  }, [router, session.status]);
  if (session.status !== "authenticated")
    return (
      <main className="dark cinema-stage grid min-h-svh content-center justify-items-center gap-4 p-6">
        <ForFormsBrand />
        {session.status === "error" ? (
          <Button variant="outline" onClick={() => void refresh()}>
            Unable to check your session. Retry
          </Button>
        ) : (
          <ForFormsLoading>Checking your session...</ForFormsLoading>
        )}
      </main>
    );
  return (
    <div className="dark min-h-svh bg-background">
      <a
        href="#workspace-content"
        className="sr-only focus:not-sr-only focus:fixed focus:z-50 focus:rounded-md focus:bg-card focus:p-3"
      >
        Skip to content
      </a>
      <WorkspaceHeader
        user={{
          name: session.user.fullName,
          email: session.user.email,
          avatar: session.user.profileImageUrl ?? undefined,
        }}
      />
      <main id="workspace-content" tabIndex={-1} className="min-w-0 focus:outline-none">
        {children}
      </main>
    </div>
  );
}
