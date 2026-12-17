import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-primary text-sm font-medium">404</p>
      <h1 className="mt-1 text-xl font-semibold tracking-tight">Page not found</h1>
      <p className="text-muted-foreground mt-1 text-sm">The page or record you are looking for doesn&apos;t exist or was deleted.</p>
      <Link href="/overview" className={buttonVariants({ className: "mt-5" })}>
        Back to overview
      </Link>
    </div>
  );
}
