import { useEffect, useRef, useState } from "react";
import SEOHead from "@/components/SEOHead";

// Computer page: shows a QR code, then downloads the installer after the phone approves.
export default function RustDownload() {
  const [id, setId] = useState<string | null>(null);
  const [status, setStatus] = useState("Preparing…");
  const [failed, setFailed] = useState(false);
  const timer = useRef<number | null>(null);

  const stop = () => { if (timer.current) window.clearInterval(timer.current); timer.current = null; };

  const start = async () => {
    stop(); setFailed(false); setStatus("Preparing…");
    try {
      const r = await fetch("/api/rust-request", { method: "POST" });
      const j = await r.json();
      if (!r.ok) { setStatus("Could not start. Try again."); setFailed(true); return; }
      setId(j.id);
      setStatus("Scan the code with your phone and approve.");
      timer.current = window.setInterval(async () => {
        const s = await fetch(`/api/rust-status?id=${j.id}`).then(x => x.json()).catch(() => ({ status: "error" }));
        if (s.status === "approved" && s.url) {
          stop(); setStatus("Approved. Downloading…");
          window.location.href = s.url;
        } else if (s.status === "expired" || s.status === "used" || s.status === "unknown") {
          stop(); setStatus("This code expired. Get a new one."); setFailed(true);
        } else if (s.status === "error") {
          stop(); setStatus("Something went wrong. Get a new code."); setFailed(true);
        }
      }, 2000);
    } catch {
      setStatus("Could not start. Try again."); setFailed(true);
    }
  };

  useEffect(() => { start(); return stop; }, []);

  const approveUrl = id ? `${window.location.origin}/rust/approve?id=${id}` : "";
  const qr = approveUrl
    ? `https://api.qrserver.com/v1/create-qr-code/?size=260x260&margin=10&data=${encodeURIComponent(approveUrl)}`
    : "";

  return (
    <>
      <SEOHead title="Support Installer | You Need L.E.D." description="Scan with your phone to approve the remote support installer download." canonical="/rust" />
      <section className="py-16 bg-white">
        <div className="container max-w-xl">
          <h1 className="font-heading text-3xl font-extrabold text-slate-900 mb-4">Remote Support Installer</h1>
          <p className="text-slate-600 mb-6">Scan this code with your phone and sign in there. The installer downloads to this computer. You don't sign in here.</p>
          {qr && <img src={qr} alt="Scan to approve the download" width={260} height={260} className="mb-4 border border-slate-200 rounded-lg" />}
          <p className="text-sm text-slate-700 mb-4">{status}</p>
          {failed && (
            <button onClick={start} className="px-5 py-2.5 bg-[#0e319a] text-white text-sm font-semibold rounded-lg">Get a new code</button>
          )}
        </div>
      </section>
    </>
  );
}
