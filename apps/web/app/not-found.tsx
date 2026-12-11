import Link from "next/link";
import { ForFormsBrand } from "~/components/forforms";
import { Button } from "~/components/ui/button";

export default function NotFound() {
  return (
    <main className="cinema-stage grid min-h-svh content-center justify-items-center gap-6 p-6 text-center">
      <ForFormsBrand />
      <div className="grid justify-items-center gap-4 rounded-xl border bg-card p-6">
        <h1 className="text-2xl font-bold tracking-tight">Page not found</h1>
        <Button asChild variant="outline">
          <Link href="/">Return to ForForms</Link>
        </Button>
      </div>
    </main>
  );
}
