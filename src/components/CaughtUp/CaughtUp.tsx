import { CircleCheckBigIcon } from "lucide-react";
import { Link } from "react-router-dom";

export const CaughtUp = ({ days, hiddenCount }: { days: number; hiddenCount: number }) => (
  <section
    className="flex flex-col items-center gap-2 py-16 text-center"
    data-testid="caught-up"
  >
    <CircleCheckBigIcon className="h-10 w-10 text-primary" />
    <h2 className="text-xl font-semibold">You're all caught up</h2>
    <p className="text-muted-foreground font-light max-w-md text-balance">
      That's everything from the last {days === 1 ? "day" : `${days} days`}. There's no more
      to scroll, so go and do something else.
    </p>
    {hiddenCount > 0 && (
      <p className="text-xs text-muted-foreground">
        {hiddenCount} {hiddenCount === 1 ? "video was" : "videos were"} hidden by your{" "}
        <Link to="/settings" className="underline">
          filters
        </Link>
        .
      </p>
    )}
  </section>
);
