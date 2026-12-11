"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { ForFormsBrand } from "~/components/forforms";
import { NavUser } from "~/components/nav-user";
import { Button } from "~/components/ui/button";
import { useListForms } from "~/hooks/api/form";

const formsPath = "/dashboard/forms";

function FormNavigation({ id, responses }: { id: string; responses: boolean }) {
  const { forms } = useListForms();
  const form = forms?.find((item) => item.id === id);
  const buildPath = formsPath + "/" + id;
  const tabs = [
    { label: "Build", href: buildPath, current: !responses },
    { label: "Responses", href: buildPath + "/submissions", current: responses },
  ];
  return (
    <div className="workspace-route">
      <div className="workspace-breadcrumb">
        <Link
          href={formsPath}
          className="shrink-0 rounded text-muted-foreground hover:text-foreground"
        >
          Forms
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate font-semibold">{form?.title ?? "Form"}</span>
      </div>
      {form && (
        <div className="workspace-controls">
          <nav aria-label="Form workspace" className="workspace-tabs">
            {tabs.map((tab) => (
              <Link
                key={tab.href}
                href={tab.href}
                aria-current={tab.current ? "page" : undefined}
                className={"workspace-tab" + (tab.current ? " is-current" : "")}
              >
                {tab.label}
              </Link>
            ))}
          </nav>
          <Button asChild variant="outline" className="workspace-public-link min-h-10 max-w-full">
            <Link href={"/form/" + id}>
              <ExternalLink aria-hidden="true" /> Open public form
            </Link>
          </Button>
        </div>
      )}
    </div>
  );
}

export function WorkspaceHeader({
  user,
}: {
  user: { name: string; email: string; avatar?: string };
}) {
  const pathname = usePathname();
  const match = /^\/dashboard\/forms\/([^/]+)(\/submissions)?$/.exec(pathname);
  return (
    <header className="workspace-header cinema-header">
      <div className="workspace-header-inner">
        <Link href={formsPath} className="workspace-brand rounded-md">
          <ForFormsBrand />
        </Link>
        {match?.[1] ? (
          <FormNavigation id={match[1]} responses={!!match[2]} />
        ) : (
          <Link href={formsPath} aria-current="page" className="workspace-section">
            Forms
          </Link>
        )}
        <div className="workspace-account">
          <NavUser user={user} />
        </div>
      </div>
    </header>
  );
}
