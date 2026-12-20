/*
 * LiveSignPhoto — a customer's sign photo with what the sign is playing right now laid onto its screen.
 * The ads come from the Sign-Link feed (signs.youneedled.com/api/website/signs). The overlay is drawn
 * at 240x120 and warped onto the photo's screen corners with a CSS perspective transform.
 */
import { useEffect, useRef, useState, type CSSProperties } from "react";

export interface LiveItem { url: string; kind: "image" | "video"; ms: number }

const BOX_W = 240, BOX_H = 120;

type M = number[];
const adj = (m: M): M => [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]];
const mul = (a: M, b: M): M => { const c: M = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k]*b[3*k+j]; c[3*i+j] = s; } return c; };
const mv = (m: M, v: M): M => [m[0]*v[0]+m[1]*v[1]+m[2]*v[2], m[3]*v[0]+m[4]*v[1]+m[5]*v[2], m[6]*v[0]+m[7]*v[1]+m[8]*v[2]];
// p = 4 points in the order top-left, top-right, bottom-left, bottom-right
const basis = (p: M): M => { const m: M = [p[0], p[2], p[4], p[1], p[3], p[5], 1, 1, 1]; const v = mv(adj(m), [p[6], p[7], 1]); return mul(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); };

/** CSS matrix3d that maps the BOX_W x BOX_H overlay onto the quad (TL, TR, BR, BL in display pixels). */
function warp(q: [number, number][]): string {
  const [tl, tr, br, bl] = q;
  const t = mul(basis([tl[0], tl[1], tr[0], tr[1], bl[0], bl[1], br[0], br[1]]), adj(basis([0, 0, BOX_W, 0, 0, BOX_H, BOX_W, BOX_H])));
  const n = t.map((x) => x / t[8]);
  return `matrix3d(${n[0]},${n[3]},0,${n[6]},${n[1]},${n[4]},0,${n[7]},0,0,1,0,${n[2]},${n[5]},0,${n[8]})`;
}

// Inline so it beats the site-wide "img, video { height: auto }" rule in index.html, which would
// otherwise shrink a wide ad (like a 256x64 or 2640x120 sign) to a strip at the top of the screen.
const FILL: CSSProperties = { display: "block", width: "100%", height: "100%", maxWidth: "none", objectFit: "fill" };

export default function LiveSignPhoto({ photo, photoW, quad, items, alt }: {
  photo: string; photoW: number; quad: [number, number][]; items: LiveItem[]; alt: string;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const img = useRef<HTMLImageElement>(null);
  const [transform, setTransform] = useState<string | null>(null);
  const [visible, setVisible] = useState(false);
  const [i, setI] = useState(0);
  const item = items.length ? items[i % items.length] : null;

  // keep the overlay on the photo's screen at any width
  useEffect(() => {
    const el = img.current;
    if (!el) return;
    const fit = () => {
      const k = el.clientWidth / photoW;
      if (k > 0) setTransform(warp(quad.map(([x, y]) => [x * k, y * k] as [number, number])));
    };
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    fit();
    return () => ro.disconnect();
  }, [photoW, quad]);

  // only load and play the ads while the photo is on screen (saves data on phones)
  useEffect(() => {
    const el = wrap.current;
    if (!el || typeof IntersectionObserver === "undefined") { setVisible(true); return; }
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting), { rootMargin: "200px" });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // pictures stay up for their set time; videos move on when they end (with a safety timer)
  useEffect(() => {
    if (!item || items.length < 2 || !visible) return;
    const t = setTimeout(() => setI((n) => n + 1), item.kind === "image" ? item.ms : Math.max(item.ms, 1000) + 4000);
    return () => clearTimeout(t);
  }, [i, item, items.length, visible]);

  return (
    <div ref={wrap} className="relative overflow-hidden rounded-xl bg-slate-900">
      <img ref={img} src={photo} alt={alt} loading="lazy" className="block w-full h-auto" />
      {transform && item && visible && (
        <div
          aria-hidden="true"
          className="absolute left-0 top-0 overflow-hidden bg-black"
          style={{ width: BOX_W, height: BOX_H, transformOrigin: "0 0", transform }}
        >
          {item.kind === "video" ? (
            <video
              key={item.url + i}
              src={item.url}
              autoPlay
              muted
              playsInline
              loop={items.length < 2}
              preload="metadata"
              onEnded={() => setI((n) => n + 1)}
              style={FILL}
            />
          ) : (
            <img key={item.url + i} src={item.url} alt="" style={FILL} />
          )}
        </div>
      )}
    </div>
  );
}
