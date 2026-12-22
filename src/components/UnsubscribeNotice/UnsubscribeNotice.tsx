import type { Notice } from "@/lib/hooks/useUnsubscribeFromVideo";
import { cn } from "@/lib/utils";
import { XIcon } from "lucide-react";
import { useEffect, useRef } from "react";

const DISMISS_AFTER_MS = 6000;

/** Floats at the bottom of the window, since the video that was clicked disappears. */
export const UnsubscribeNotice = ({
  notice: { kind, text },
  onDismiss,
}: {
  notice: Notice;
  onDismiss: () => void;
}) => {
  const dismiss = useRef(onDismiss);
  useEffect(() => {
    dismiss.current = onDismiss;
  });

  useEffect(() => {
    if (kind !== "done") return;
    const timer = setTimeout(() => dismiss.current(), DISMISS_AFTER_MS);
    return () => clearTimeout(timer);
  }, [kind, text]);

  return (
    <div
      className="fixed bottom-6 left-1/2 z-40 flex max-w-lg -translate-x-1/2 items-center gap-3 rounded-lg border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-lg"
      role={kind === "failed" ? "alert" : "status"}
    >
      <p className={cn(kind === "failed" && "text-destructive")}>{text}</p>
      {kind !== "working" && (
        <button
          className="shrink-0 text-muted-foreground hover:text-foreground"
          onClick={onDismiss}
          aria-label="dismiss"
        >
          <XIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
};
