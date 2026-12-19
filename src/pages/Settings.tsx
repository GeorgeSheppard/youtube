import { DisplayError } from "@/components/DisplayError";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Settings as SettingsType, useSettings } from "@/lib/hooks/useSettings";
import { useSubscriptions } from "@/lib/hooks/useSubscriptions";
import { useWatched } from "@/lib/hooks/useWatched";
import { cn } from "@/lib/utils";
import { PropsWithChildren, useState } from "react";
import { Link } from "react-router-dom";

const WINDOW_OPTIONS = [1, 3, 7, 14, 30];

type BooleanKey = {
  [K in keyof SettingsType]: SettingsType[K] extends boolean ? K : never;
}[keyof SettingsType];

const Section = ({ title, children }: PropsWithChildren<{ title: string }>) => (
  <Card className="flex flex-col gap-4 p-6">
    <h2 className="text-lg font-semibold">{title}</h2>
    {children}
  </Card>
);

const Toggle = ({ name, label, hint }: { name: BooleanKey; label: string; hint?: string }) => {
  const { settings, update } = useSettings();
  return (
    <div className="flex items-start gap-3">
      <Checkbox
        id={name}
        checked={settings[name]}
        onCheckedChange={(checked) => update({ [name]: checked === true })}
        className="mt-0.5"
      />
      <div className="grid gap-0.5">
        <Label htmlFor={name}>{label}</Label>
        {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      </div>
    </div>
  );
};

const NumberField = ({
  name,
  label,
  hint,
}: {
  name: "minMinutes" | "maxMinutes" | "dailySearchLimit";
  label: string;
  hint?: string;
}) => {
  const { settings, update } = useSettings();
  return (
    <div className="grid gap-1.5 max-w-xs">
      <Label htmlFor={name}>{label}</Label>
      <Input
        id={name}
        type="number"
        min={0}
        value={settings[name]}
        onChange={(e) => update({ [name]: Math.max(0, Math.floor(Number(e.target.value) || 0)) })}
      />
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
};

const Channels = () => {
  const { settings, update } = useSettings();
  const { data: channels, error, isPending, refetch, isFetching } = useSubscriptions();
  const [filter, setFilter] = useState("");
  const hidden = new Set(settings.hiddenChannels);

  if (error) return <DisplayError error={error} />;
  if (isPending) return <p className="text-muted-foreground">Loading your subscriptions…</p>;

  const shown = channels.filter((c) => c.title.toLowerCase().includes(filter.toLowerCase()));
  const toggle = (id: string, include: boolean) => {
    const next = new Set(hidden);
    if (include) next.delete(id);
    else next.add(id);
    update({ hiddenChannels: [...next] });
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {channels.length - channels.filter((c) => hidden.has(c.id)).length} of {channels.length}{" "}
        channels are in your feed. New subscriptions are included automatically. To unsubscribe
        on YouTube, use{" "}
        <Link to="/subscriptions" className="underline">
          Subscriptions
        </Link>
        .
      </p>
      <div className="flex flex-wrap gap-2">
        <Input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter channels"
          className="max-w-xs"
          aria-label="filter channels"
        />
        <Button variant="outline" size="sm" className="h-9" onClick={() => update({ hiddenChannels: [] })}>
          Include all
        </Button>
        <Button
          variant="outline"
          size="sm"
          className="h-9"
          onClick={() => update({ hiddenChannels: channels.map((c) => c.id) })}
        >
          Exclude all
        </Button>
        <Button variant="ghost" size="sm" className="h-9" onClick={() => refetch()} disabled={isFetching}>
          {isFetching ? "Refreshing…" : "Refresh list"}
        </Button>
      </div>
      <ul className="grid gap-1 grid-cols-[repeat(auto-fill,minmax(240px,1fr))]">
        {shown.map((channel) => {
          const included = !hidden.has(channel.id);
          return (
            <li key={channel.id}>
              <label
                className={cn(
                  "flex items-center gap-3 rounded-md p-2 cursor-pointer hover:bg-secondary",
                  !included && "opacity-50"
                )}
              >
                <Checkbox
                  checked={included}
                  onCheckedChange={(checked) => toggle(channel.id, checked === true)}
                  aria-label={channel.title}
                />
                <img src={channel.thumbnail} alt="" width={28} height={28} className="rounded-full" />
                <span className="truncate text-sm">{channel.title}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export const Settings = () => {
  const { settings, update } = useSettings();
  const { watched, clear } = useWatched();
  const watchedCount = Object.keys(watched).length;

  return (
    <div className="flex flex-col gap-6 max-w-4xl">
      <h1 className="text-2xl font-semibold">Settings</h1>
      <p className="text-sm text-muted-foreground -mt-4">
        Saved in this browser only. Changes apply straight away.
      </p>

      <Section title="Feed">
        <div className="grid gap-1.5">
          <Label>Show videos from the last</Label>
          <div className="flex flex-wrap gap-2">
            {WINDOW_OPTIONS.map((days) => (
              <Button
                key={days}
                size="sm"
                variant={settings.windowDays === days ? "default" : "outline"}
                onClick={() => update({ windowDays: days })}
              >
                {days === 1 ? "1 day" : `${days} days`}
              </Button>
            ))}
          </div>
          <p className="text-xs text-muted-foreground">The feed ends after this.</p>
        </div>
        <Toggle name="hideShorts" label="Hide Shorts" />
        <Toggle name="hideLive" label="Hide live and upcoming streams" />
        <Toggle
          name="hidePastStreams"
          label="Hide recordings of past live streams"
          hint="Can also hide premieres, which YouTube treats like streams."
        />
        <Toggle name="hideWatched" label="Hide videos you've watched" />
        <div className="flex flex-wrap gap-6">
          <NumberField name="minMinutes" label="Minimum length (minutes)" hint="0 for no minimum" />
          <NumberField name="maxMinutes" label="Maximum length (minutes)" hint="0 for no maximum" />
        </div>
      </Section>

      <Section title="Search">
        <NumberField
          name="dailySearchLimit"
          label="Searches per day"
          hint="Each new search uses 100 of the 10,000 daily YouTube API units."
        />
      </Section>

      <Section title="Channels">
        <Channels />
      </Section>

      <Section title="Watched history">
        <p className="text-sm text-muted-foreground">
          {watchedCount} {watchedCount === 1 ? "video" : "videos"} marked as watched. Videos
          count as watched once you've seen 90% of them.
        </p>
        <Button variant="outline" className="w-fit" onClick={clear} disabled={watchedCount === 0}>
          Clear watched history
        </Button>
      </Section>
    </div>
  );
};
