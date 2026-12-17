import { Info } from "lucide-react";

export const REPOSITORY_URL = "https://github.com/PRAVEENCHOURASIA01/OnboardHQ";

/** Shown on every app page of the public demo deployment. */
export function DemoBanner() {
  return (
    <div role="note" className="bg-primary/5 border-primary/15 text-foreground border-b px-4 py-2 text-xs sm:px-6">
      <p className="mx-auto flex max-w-[1400px] items-start gap-2">
        <Info className="text-primary mt-px size-3.5 shrink-0" aria-hidden />
        <span>
          <strong className="font-medium">Public demo.</strong> Fictional sample data that every visitor can see and change. It is reset
          every night at 03:00 UTC.{" "}
          <a href={`${REPOSITORY_URL}#use-it-for-your-team`} className="text-primary font-medium underline-offset-2 hover:underline">
            Run your own copy
          </a>
        </span>
      </p>
    </div>
  );
}
