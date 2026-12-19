/*
 * Header — YouNeedLED
 * "Shield & Signal" design: Clean top bar with license info, main nav with dropdowns
 * Blue brand bar + white nav bar pattern matching original site
 */
import { useEffect, useRef, useState } from "react";
import { Link, useLocation } from "wouter";
import { SITE, NAV_ITEMS } from "@/lib/siteData";
import { Phone, Menu, X, ChevronDown } from "lucide-react";
import { YEARS_EXPERIENCE_LABEL } from "@/lib/business";

export default function Header() {
  const [dropdownOpen, setDropdownOpen] = useState<string | null>(null);
  const [location] = useLocation();
  // Desktop dropdown area only. The mobile menu does not use dropdownOpen.
  const navRef = useRef<HTMLDivElement | null>(null);
  // Whole <nav>, used to close the mobile menu on a tap outside it.
  const barRef = useRef<HTMLElement | null>(null);
  // Mobile menu is a native <details>, so it opens and closes with no JavaScript.
  // That keeps navigation working even if the script bundle fails or is still
  // loading on a slow phone connection.
  const mobileRef = useRef<HTMLDetailsElement | null>(null);
  // When the desktop menu was last opened by hover, so a click that follows a
  // hover doesn't immediately close what the pointer just revealed.
  const hoverOpenedAt = useRef(0);

  const closeMobile = () => {
    const menu = mobileRef.current;
    if (!menu) return;
    menu.querySelectorAll("details[open]").forEach((d) => d.removeAttribute("open"));
    menu.open = false;
  };

  // Hover only where a real pointer exists. On touch screens mouseenter fires
  // together with the tap and would open-then-immediately-close the menu.
  const canHover =
    typeof window !== "undefined" &&
    typeof window.matchMedia === "function" &&
    window.matchMedia("(hover: hover)").matches;

  // Close everything on route change.
  useEffect(() => {
    setDropdownOpen(null);
    closeMobile();
  }, [location]);

  // Desktop dropdown: close on outside click or Escape.
  useEffect(() => {
    if (!dropdownOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setDropdownOpen(null);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDropdownOpen(null);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [dropdownOpen]);

  // Mobile menu: close on a tap outside the nav bar, or Escape.
  useEffect(() => {
    const onPointerDown = (e: PointerEvent) => {
      if (mobileRef.current?.open && barRef.current && !barRef.current.contains(e.target as Node)) {
        closeMobile();
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeMobile();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 w-full">
      {/* Top utility bar */}
      <div className="bg-[#0e319a] text-white text-sm">
        <div className="container flex items-center justify-between py-2 gap-4 flex-wrap">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="font-medium">{YEARS_EXPERIENCE_LABEL} Experience</span>
            <span className="hidden sm:inline text-white/60">|</span>
            <span className="hidden sm:inline">{SITE.license}</span>
          </div>
          <div className="flex items-center gap-4 flex-wrap">
            <span className="hidden md:inline">24/7 Support Available</span>
            <span className="hidden md:inline text-white/60">|</span>
            <span>Serving Tri-State Area</span>
          </div>
        </div>
      </div>

      {/* Main navigation */}
      <nav ref={barRef} className="relative bg-white border-b border-slate-200 shadow-sm overflow-visible">
        <div className="container flex items-center justify-between py-2">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-3 shrink-0">
            <picture>
              <source srcSet="/logo-optimized.webp" type="image/webp" />
              <img
                src="/logo-optimized.png"
                alt="You Need L.E.D. Smart Automation Systems logo"
                className="shrink-0 object-contain max-w-full h-auto"
                width="56"
                height="56"
                loading="eager"
                fetchPriority="high"
              />
            </picture>
            <div>
              <div className="font-heading text-lg font-bold text-[#0e319a] leading-tight">You Need L.E.D.</div>
              <div className="text-xs text-slate-500 leading-tight">Professional Technology Services</div>
            </div>
          </Link>

          {/* Desktop nav */}
          <div ref={navRef} className="hidden lg:flex items-center gap-1">
            {NAV_ITEMS.map((item) =>
              item.children ? (
                <div
                  key={item.label}
                  className="relative"
                  onMouseEnter={
                    canHover
                      ? () => {
                          hoverOpenedAt.current = Date.now();
                          setDropdownOpen(item.label);
                        }
                      : undefined
                  }
                  onMouseLeave={canHover ? () => setDropdownOpen(null) : undefined}
                >
                  <button
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={dropdownOpen === item.label}
                    onClick={() => {
                      // Hover already opened it a moment ago: keep it open rather
                      // than closing what the pointer just revealed.
                      const justHovered = Date.now() - hoverOpenedAt.current < 800;
                      if (justHovered && dropdownOpen === item.label) return;
                      setDropdownOpen(dropdownOpen === item.label ? null : item.label);
                    }}
                    className="flex items-center gap-1 px-3 py-2 text-sm font-medium text-slate-700 hover:text-[#0e319a] transition-colors rounded-md hover:bg-slate-50"
                  >
                    {item.label}
                    <ChevronDown
                      className={`w-3.5 h-3.5 transition-transform ${
                        dropdownOpen === item.label ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  {dropdownOpen === item.label && (
                    <div className="absolute top-full left-0 w-56 bg-white rounded-lg shadow-lg border border-slate-200 py-2 z-50">
                      {item.children.map((child) => (
                        <Link
                          key={child.href}
                          href={child.href}
                          onClick={() => setDropdownOpen(null)}
                          className={`block px-4 py-2.5 text-sm hover:bg-slate-50 transition-colors ${
                            location === child.href ? "text-[#0e319a] font-semibold bg-blue-50/50" : "text-slate-700"
                          }`}
                        >
                          {child.label}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-2 text-sm font-medium rounded-md transition-colors ${
                    location === item.href
                      ? "text-[#0e319a] bg-blue-50/60"
                      : "text-slate-700 hover:text-[#0e319a] hover:bg-slate-50"
                  }`}
                >
                  {item.label}
                </Link>
              )
            )}
          </div>

          {/* Right side */}
          <div className="flex items-center gap-3">
            <a
              href={SITE.phoneTel}
              className="hidden md:flex items-center gap-2 text-[#0e319a] font-semibold text-sm"
            >
              <Phone className="w-4 h-4" />
              {SITE.phone}
            </a>
            <Link
              href="/contact"
              className="hidden sm:inline-flex items-center px-4 py-2 bg-[#f97015] text-[#0a1040] text-sm font-semibold rounded-lg hover:bg-[#e86510] transition-colors shadow-sm"
            >
              Request Quote
            </Link>

            {/* Mobile menu — native <details>, works with or without JavaScript */}
            <details ref={mobileRef} className="group/menu lg:hidden">
              <summary
                className="list-none [&::-webkit-details-marker]:hidden cursor-pointer p-2 text-slate-700 hover:bg-slate-100 rounded-md"
                aria-label="Toggle menu"
              >
                <Menu className="w-5 h-5 group-open/menu:hidden" />
                <X className="w-5 h-5 hidden group-open/menu:block" />
              </summary>
              <div className="absolute left-0 right-0 top-full border-t border-slate-200 bg-white shadow-lg max-h-[calc(100vh-7rem)] overflow-y-auto">
                <div className="container py-4 space-y-1">
                  {NAV_ITEMS.map((item) =>
                    item.children ? (
                      <details key={item.label} className="group/sub">
                        <summary className="list-none [&::-webkit-details-marker]:hidden cursor-pointer w-full flex items-center justify-between px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 rounded-md">
                          {item.label}
                          <ChevronDown className="w-4 h-4 transition-transform group-open/sub:rotate-180" />
                        </summary>
                        <div className="ml-4 space-y-1 mt-1">
                          {item.children.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              className="block px-3 py-2 text-sm text-slate-600 hover:text-[#0e319a] hover:bg-slate-50 rounded-md"
                              onClick={closeMobile}
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      </details>
                    ) : (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="block px-3 py-2.5 text-sm font-medium text-slate-700 hover:text-[#0e319a] hover:bg-slate-50 rounded-md"
                        onClick={closeMobile}
                      >
                        {item.label}
                      </Link>
                    )
                  )}
                  <div className="pt-3 border-t border-slate-200 mt-3">
                    <a href={SITE.phoneTel} className="flex items-center gap-2 px-3 py-2.5 text-[#0e319a] font-semibold text-sm">
                      <Phone className="w-4 h-4" />
                      {SITE.phone}
                    </a>
                  </div>
                </div>
              </div>
            </details>
          </div>
        </div>
      </nav>
    </header>
  );
}
