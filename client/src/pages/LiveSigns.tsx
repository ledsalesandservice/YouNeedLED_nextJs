/*
 * LiveSigns — YouNeedLED
 * Route: /live-signs
 * Real customer signs with whatever each one is playing right now, straight from the Sign-Link
 * platform (signs.youneedled.com). Which signs appear is set in the Sign-Link dashboard
 * ("Show on website" on each screen). The feed is public and read-only: ad files, the sign photo
 * and its screen corners. It refreshes here every 5 minutes.
 */
import { useEffect, useState } from "react";
import { Link } from "wouter";
import SEOHead from "@/components/SEOHead";
import { SITE } from "@/lib/siteData";
import { Phone, CloudSun, Rss, Globe, Clock, Plug, Lock, CheckCircle2, MessageSquare } from "lucide-react";
import LiveSignPhoto, { type LiveItem } from "@/components/live/LiveSignPhoto";

const FEED_URL = "https://signs.youneedled.com/api/website/signs";
const REFRESH_MS = 5 * 60_000;
// Single source of truth for the license line — siteData already carries the state licence
// number used in the footer and elsewhere. Never hardcode it on one page.
const LICENSE = SITE.license;

interface LiveSign {
  name: string;
  place: string;
  note: string | null;
  photo: string;
  photoW: number;
  quad: [number, number][];
  items: LiveItem[];
}

const SOURCES = [
  { icon: CloudSun, title: "Weather", text: "Switch ads by the forecast, like the car wash, or show live conditions and a 3-day forecast on TV screens." },
  { icon: Rss, title: "News and blog feeds", text: "Headlines from a news site, a blog or your own posts, refreshed by themselves." },
  { icon: Globe, title: "Web pages", text: "An online menu, a Google Slides deck or a live dashboard, shown as it is right now." },
  { icon: Clock, title: "Clock and messages", text: "The time and date for your location, or a scrolling message across the bottom." },
];

const WHY = [
  ["One login for every screen", "Outdoor LED signs and indoor TVs, at one location or several."],
  ["Upload once", "Each picture or video is resized for every screen it plays on."],
  ["Scheduled by date, day and hour", "Seasonal and sale ads go on and come off by themselves."],
  ["One message everywhere", "Put one message on every screen at a location at once, then switch back."],
  ["Make ads in the dashboard", "Start from a template in the built-in design tool."],
  ["Alerts by email", "Hear within minutes if a screen goes offline, and again when it's back."],
  ["Proof it played", "Play reports for TV screens, and we can pull a picture from an LED sign to confirm a change landed."],
  ["Local service", "You Need LED installs, connects and services the hardware in South Jersey."],
];

const CHAT: [("me" | "ai"), string][] = [
  ["me", "What's playing on the car wash sign right now?"],
  ["ai", "Your sign is running 7 ads, about 10 seconds each, starting with After the Rain? and Hot Lava Wash $16."],
  ["me", "Keep Happy Holidays on through New Year's Day, then take it off."],
  ["ai", "Done. Happy Holidays now plays through January 1 and comes off by itself after that. Nothing else in the loop changed."],
  ["me", "Here's a video of our touchless bay. Put it on the sign at the start of the loop."],
  ["ai", "It's sized to your 240 by 120 sign and now plays first in the loop."],
  ["me", "Only run the Hot Lava ad on weekends, 7am to 7pm."],
  ["ai", "Hot Lava Wash $16 now plays Saturdays and Sundays from 7:00 AM to 7:00 PM, and the rest of the week it stays out of the loop."],
];

export default function LiveSigns() {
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

  return (
    <>
      <SEOHead
        title="Live Customer LED Signs | Sign-Link by You Need LED"
        description="See what our customers' LED signs are playing right now. Sign-Link lets business owners change their own sign ads, even by asking ChatGPT or Claude. Installed and serviced by You Need LED in South Jersey."
        canonical="/live-signs"
      />

      {/* Hero */}
      <section className="bg-[#0a1040] text-white py-14 lg:py-20">
        <div className="container">
          <p className="text-[#f97316] text-sm font-semibold uppercase tracking-widest mb-2">Sign-Link by LED</p>
          <h1 className="font-heading text-3xl sm:text-4xl lg:text-5xl font-bold max-w-3xl">Live on our customers&apos; signs right now</h1>
          <p className="text-white/80 mt-4 max-w-2xl text-lg">
            Each photo below shows what that sign is playing right now. When an ad changes, comes off on schedule, or the next
            season&apos;s ads go up, this page follows along by itself.
          </p>
        </div>
      </section>

      {/* Live signs */}
      <section className="py-14 lg:py-16 bg-slate-50">
        <div className="container">
          {signs === null && !failed && (
            <div className="grid gap-8 md:grid-cols-2" aria-label="Loading signs">
              {[0, 1].map((n) => <div key={n} className="aspect-[4/3] rounded-xl bg-slate-200 animate-pulse" />)}
            </div>
          )}
          {failed && signs === null && (
            <p className="text-slate-600">The live signs couldn&apos;t load just now. Please try again in a few minutes.</p>
          )}
          {signs && signs.length === 0 && (
            <p className="text-slate-600">Our customers&apos; signs will show here once they&apos;re playing. Check back soon.</p>
          )}
          {signs && signs.length > 0 && (
            <div className="grid gap-8 md:grid-cols-2">
              {signs.map((s, n) => (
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
          <p className="text-slate-500 text-sm mt-6">The ads are laid onto photos of each sign, so you can see what&apos;s playing without driving by.</p>
        </div>
      </section>

      {/* Ask ChatGPT or Claude */}
      <section className="py-14 lg:py-16">
        <div className="container grid gap-10 lg:grid-cols-2 items-start">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl font-heading">Change your sign by asking ChatGPT or Claude</h2>
            <p className="text-slate-600 mt-4">
              Every sign here runs on Sign-Link. Connect your AI assistant once, then type what you want: add a photo, run an ad
              weekends only, or take one off. Your sign updates on its own. Customers turn it on from their own Sign-Link account,
              and we walk you through it.
            </p>
            <div className="mt-6 rounded-xl border border-slate-200 bg-slate-50 p-5">
              <p className="flex items-center gap-2 font-semibold text-slate-900"><Lock className="w-5 h-5 text-[#0e319a]" /> You stay in charge with the AI padlock</p>
              <p className="text-slate-600 text-sm mt-2">
                Lock AI access for one location or all of them from your dashboard, any time. Your sign keeps playing either way, and
                the assistant only ever sees your own locations.
              </p>
            </div>
          </div>
          <div className="rounded-2xl bg-slate-100 p-4 sm:p-6">
            <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-slate-500 mb-3">
              <MessageSquare className="w-4 h-4" /> Example conversation
            </p>
            <div className="flex flex-col gap-3">
              {CHAT.map(([who, text], n) => (
                <div key={n} className={who === "me"
                  ? "self-end max-w-[85%] rounded-2xl rounded-br-sm bg-[#0e319a] text-white px-4 py-2 text-sm"
                  : "self-start max-w-[85%] rounded-2xl rounded-bl-sm bg-white text-slate-800 px-4 py-2 text-sm shadow-sm"}>
                  {text}
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Weather + outside sources + custom connections */}
      <section className="py-14 lg:py-16 bg-slate-50">
        <div className="container">
          <h2 className="font-heading text-2xl sm:text-3xl font-bold text-slate-900">More than your own ads</h2>
          <p className="text-slate-600 mt-3 max-w-3xl">
            Sign-Link can pull in information from outside sources and use it to decide what plays, so the sign keeps itself current.
            The car wash sign checks the Atlantic City forecast every morning at 6 and again at noon: Beat the Salt goes on for snow
            or icy roads, After the Rain for rain, and the regular ads on dry days.
          </p>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-8">
            {SOURCES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="rounded-xl bg-white border border-slate-200 p-5">
                <Icon className="w-6 h-6 text-[#0e319a]" />
                <h3 className="font-semibold text-slate-900 mt-3">{title}</h3>
                <p className="text-slate-600 text-sm mt-1">{text}</p>
              </div>
            ))}
          </div>
          <p className="text-slate-500 text-sm mt-4">
            Live feeds play on TV screens. LED signs play pictures and video, so for an LED sign the outside data decides which ads run.
          </p>
          <div className="mt-8 rounded-2xl bg-white border-l-4 border-[#f97316] border-y border-r border-slate-200 p-6">
            <h3 className="flex items-center gap-2 font-heading text-xl font-bold text-slate-900"><Plug className="w-5 h-5 text-[#f97316]" /> Need your sign to follow something else? We build the connection.</h3>
            <p className="text-slate-600 mt-2">
              The car wash&apos;s weather switching is a custom connection You Need LED set up for that customer. If you&apos;d like your
              screens tied to your own information, such as a price list, an event calendar or what&apos;s in stock, tell us and
              we&apos;ll build it for your account.
            </p>
          </div>
        </div>
      </section>

      {/* Why Sign-Link */}
      <section className="py-14 lg:py-16">
        <div className="container">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl font-heading">Why owners choose Sign-Link</h2>
          <ul className="grid gap-x-10 gap-y-4 sm:grid-cols-2 mt-8">
            {WHY.map(([h, p]) => (
              <li key={h} className="flex gap-3">
                <CheckCircle2 className="w-5 h-5 text-[#0e319a] shrink-0 mt-0.5" />
                <span><b className="block text-slate-900">{h}</b><span className="text-slate-600 text-sm">{p}</span></span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* CTA */}
      <section className="bg-[#0e319a] py-12">
        <div className="container flex flex-col sm:flex-row items-center justify-between gap-6 text-center sm:text-left">
          <div>
            <h2 className="text-2xl font-bold text-white font-heading">Want your sign to work like this?</h2>
            <p className="text-white/80 mt-1">We install the sign or take over the one you have, and put it on Sign-Link.</p>
            <p className="text-white/60 text-xs mt-2">{LICENSE}</p>
          </div>
          <div className="flex flex-wrap gap-2 justify-center">
            <a href={SITE.phoneTel} className="inline-flex items-center gap-2 bg-[#f97316] hover:bg-[#f97316]/90 text-[#0a1040] font-semibold px-6 py-3 rounded-lg text-sm">
              <Phone className="w-4 h-4" /> Call {SITE.phone}
            </a>
            <Link href="/contact" className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 text-white font-semibold px-6 py-3 rounded-lg text-sm">
              Ask about Sign-Link
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
