"use client";

import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { MagneticLink } from "~/components/magnetic-button";
import { useSession } from "~/hooks/api/auth";

export function LandingActions({ placement }: { placement?: "nav" }) {
  const { session } = useSession();
  const signedIn = session.status === "authenticated";

  if (session.status === "loading") {
    return placement === "nav" ? (
      <div className="landing-nav-actions" aria-hidden="true">
        <span className="landing-nav-action landing-action-placeholder">Sign in</span>
        <span className="landing-cta landing-nav-cta landing-action-placeholder">
          Get started <ArrowUpRight />
        </span>
      </div>
    ) : (
      <span className="landing-cta landing-action-placeholder" aria-hidden="true">
        Open workspace <ArrowUpRight />
      </span>
    );
  }

  if (placement === "nav") {
    return (
      <div className="landing-nav-actions">
        <Link className="landing-nav-action" href={signedIn ? "/dashboard" : "/login"}>
          {signedIn ? "Workspace" : "Sign in"}
        </Link>
        {!signedIn && (
          <MagneticLink className="landing-cta landing-nav-cta" href="/signup">
            Get started <ArrowUpRight aria-hidden="true" />
          </MagneticLink>
        )}
      </div>
    );
  }

  return (
    <MagneticLink className="landing-cta" href={signedIn ? "/dashboard" : "/signup"}>
      {signedIn ? "Open workspace" : "Build a form"} <ArrowUpRight aria-hidden="true" />
    </MagneticLink>
  );
}
