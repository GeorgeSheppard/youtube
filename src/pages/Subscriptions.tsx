import type { Channel } from "@/api/types";
import { useAuth } from "@/auth/useAuth";
import { DisplayError } from "@/components/DisplayError";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { timeAgo } from "@/lib/duration";
import { useLastUploads } from "@/lib/hooks/useLastUploads";
import { useSettings } from "@/lib/hooks/useSettings";
import { useSubscriptions } from "@/lib/hooks/useSubscriptions";
import { useUnsubscribe } from "@/lib/hooks/useUnsubscribe";
import { cn } from "@/lib/utils";
import { useState } from "react";

type Sort = "lastUpload" | "name";

const MONTH = 30 * 24 * 60 * 60 * 1000;
const UNITS_PER_UNSUBSCRIBE = 50;

export const Subscriptions = () => {
  const { data: channels, error, isPending } = useSubscriptions();
  if (error) return <DisplayError error={error} />;
  if (isPending) return <p className="text-muted-foreground">Loading your subscriptions…</p>;
  return <SubscriptionManager channels={channels} />;
};

const SubscriptionManager = ({ channels }: { channels: Channel[] }) => {
  const { canManage, requestManageAccess, isSigningIn, error: authError } = useAuth();
  const { settings } = useSettings();
  const lastUploads = useLastUploads(channels);
  const unsubscribe = useUnsubscribe();
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [filter, setFilter] = useState("");
  const [sort, setSort] = useState<Sort>("lastUpload");
  const hidden = new Set(settings.hiddenChannels);

  const lastUploadTime = (id: string) => {
    const date = lastUploads.get(id)?.date;
    return date ? new Date(date).getTime() : 0;
  };

  const needle = filter.toLowerCase();
  const matching = channels.filter((c) => c.title.toLowerCase().includes(needle));
  const shown =
    sort === "name"
      ? matching
      : [...matching].sort((a, b) => lastUploadTime(a.id) - lastUploadTime(b.id));

  const toggle = (id: string, on: boolean) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });

  const selectInactive = (months: number) => {
    const cutoff = Date.now() - months * MONTH;
    setSelected(
      new Set(
        channels
          .filter((c) => {
            const info = lastUploads.get(c.id);
            return info && !info.isLoading && !info.failed && lastUploadTime(c.id) < cutoff;
          })
          .map((c) => c.id)
      )
    );
  };

  const selectExcluded = () => setSelected(new Set(channels.filter((c) => hidden.has(c.id)).map((c) => c.id)));

  const runUnsubscribe = async () => {
    const targets = channels.filter((c) => selected.has(c.id));
    const removed = await unsubscribe.run(targets);
    setSelected((prev) => new Set([...prev].filter((id) => !removed.has(id))));
  };

  const count = selected.size;

  return (
    <div className="flex flex-col gap-6 max-w-4xl pb-24">
      <div>
        <h1 className="text-2xl font-semibold">Subscriptions</h1>
        <p className="text-sm text-muted-foreground">
          {channels.length} channels. Pick the ones you don't want any more and unsubscribe from
          them on YouTube.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 items-center">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter channels"
          className="max-w-xs"
          aria-label="filter channels"
        />
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => setSort(sort === "name" ? "lastUpload" : "name")}
        >
          Sort: {sort === "name" ? "Name" : "Last upload, oldest first"}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 items-center text-sm">
        <span className="text-muted-foreground">Select:</span>
        <Button variant="secondary" size="sm" onClick={() => selectInactive(6)}>
          No uploads in 6 months
        </Button>
        <Button variant="secondary" size="sm" onClick={() => selectInactive(12)}>
          No uploads in a year
        </Button>
        {hidden.size > 0 && (
          <Button variant="secondary" size="sm" onClick={selectExcluded}>
            Excluded from feed
          </Button>
        )}
        <Button variant="ghost" size="sm" onClick={() => setSelected(new Set())} disabled={count === 0}>
          Clear selection
        </Button>
      </div>

      {unsubscribe.error ? <DisplayError error={unsubscribe.error} /> : null}
      {authError && <p className="text-destructive text-sm">{authError}</p>}
      {unsubscribe.lastResult !== null && unsubscribe.lastResult > 0 && (
        <p className="text-sm" role="status">
          Unsubscribed from {unsubscribe.lastResult}{" "}
          {unsubscribe.lastResult === 1 ? "channel" : "channels"}.
        </p>
      )}

      <ul className="flex flex-col">
        {shown.map((channel) => {
          const info = lastUploads.get(channel.id);
          const isSelected = selected.has(channel.id);
          return (
            <li key={channel.id} data-testid="subscription-row">
              <label
                className={cn(
                  "flex items-center gap-3 rounded-md p-2 cursor-pointer hover:bg-secondary",
                  isSelected && "bg-secondary"
                )}
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={(checked) => toggle(channel.id, checked === true)}
                  aria-label={channel.title}
                />
                <img src={channel.thumbnail} alt="" width={32} height={32} className="rounded-full" />
                <span className="flex-grow truncate">{channel.title}</span>
                {hidden.has(channel.id) && (
                  <span className="text-xs rounded bg-muted px-1.5 py-0.5 text-muted-foreground">
                    Not in feed
                  </span>
                )}
                <span className="w-40 text-right text-sm text-muted-foreground">
                  {info?.isLoading
                    ? "…"
                    : info?.failed
                      ? "Couldn't check"
                      : info?.date
                        ? `Uploaded ${timeAgo(info.date)}`
                        : "No public videos"}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <div className="fixed bottom-0 left-0 right-0 border-t bg-background/95 backdrop-blur">
          <div className="mx-auto max-w-screen-xl px-6 py-3 flex items-center justify-between gap-4">
            <p className="text-sm">
              {unsubscribe.progress
                ? `Unsubscribing ${unsubscribe.progress.done + 1} of ${unsubscribe.progress.total}…`
                : `${count} selected. Uses ${count * UNITS_PER_UNSUBSCRIBE} of your 10,000 daily API units.`}
            </p>
            {canManage ? (
              <Button variant="destructive" onClick={runUnsubscribe} disabled={unsubscribe.isRunning}>
                Unsubscribe from {count} {count === 1 ? "channel" : "channels"}
              </Button>
            ) : (
              <div className="flex items-center gap-3">
                <p className="text-xs text-muted-foreground max-w-xs text-right">
                  Google will ask to let this site manage your YouTube account. It lasts until you
                  sign out or the session ends.
                </p>
                <Button onClick={requestManageAccess} disabled={isSigningIn}>
                  Allow unsubscribing
                </Button>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
