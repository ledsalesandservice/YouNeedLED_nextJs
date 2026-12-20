/*
 * LiveSignsGrid — the customer signs from the Sign-Link feed, as cards.
 * Shared by /live-signs (full page) and the top of /services/digital-signage, so there is one
 * implementation of the feed, the refresh timer and the empty/failed states.
 *
 * The feed (signs.youneedled.com/api/website/signs) is public and read-only and only answers
 * browsers on youneedled.com. Which signs appear is set in the Sign-Link dashboard, never here.
 */
import { useEffect, useState } from "react";
import LiveSignPhoto, { type LiveItem } from "./LiveSignPhoto";

export const FEED_URL = "https://signs.youneedled.com/api/website/signs";
export const REFRESH_MS = 5 * 60_000;

export interface LiveSign {
  name: string;
  place: string;
  note: string | null;
  photo: string;
  photoW: number;
  quad: [number, number][];
  items: LiveItem[];
}

/**
 * `limit` caps how many signs render. `hideWhenEmpty` is for pages where the block is a bonus
 * rather than the point: if the feed is unreachable or has no signs, the caller gets nothing
 * instead of an apology line. The full page shows the loading and error states.
 */
export default function LiveSignsGrid({ limit, hideWhenEmpty = false }: { limit?: number; hideWhenEmpty?: boolean }) {
  const [signs, setSigns] = useState<LiveSign[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let live = true;
    const load = () =>
      fetch(FEED_URL)
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((d: { signs?: LiveSign[] }) => { if (live) { setSigns(d.signs ?? []); setFailed(false); } })
        .catch(() => { if (live) setFailed(true); });
    load();
    const t = setInterval(load, REFRESH_MS);
    return () => { live = false; clearInterval(t); };
  }, []);

  const shown = signs ? (limit ? signs.slice(0, limit) : signs) : null;
  if (hideWhenEmpty && (failed || (shown && shown.length === 0))) return null;

  return (
    <>
      {shown === null && !failed && (
        <div className="grid gap-8 md:grid-cols-2" aria-label="Loading signs">
          {[0, 1].map((n) => <div key={n} className="aspect-[4/3] rounded-xl bg-slate-200 animate-pulse" />)}
        </div>
      )}
      {failed && shown === null && (
        <p className="text-slate-600">The live signs couldn&apos;t load just now. Please try again in a few minutes.</p>
      )}
      {shown && shown.length === 0 && (
        <p className="text-slate-600">Our customers&apos; signs will show here once they&apos;re playing. Check back soon.</p>
      )}
      {shown && shown.length > 0 && (
        <div className="grid gap-8 md:grid-cols-2">
          {shown.map((s, n) => (
            <figure key={n} className="bg-white rounded-2xl p-3 shadow-sm border border-slate-200">
              <LiveSignPhoto photo={s.photo} photoW={s.photoW} quad={s.quad} items={s.items} alt={`${s.name} sign`} />
              <figcaption className="px-2 pt-3 pb-1">
                <b className="block text-slate-900 text-lg">{s.name}</b>
                {s.place && <span className="block text-slate-500 text-sm">{s.place}</span>}
                <span className="inline-flex items-center gap-1.5 text-emerald-700 text-sm font-medium mt-1">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  Playing now: {s.items.length} {s.items.length === 1 ? "ad" : "ads"} in the loop
                </span>
                {s.note && <span className="block text-slate-600 text-sm mt-1">{s.note}</span>}
              </figcaption>
            </figure>
          ))}
        </div>
      )}
    </>
  );
}
