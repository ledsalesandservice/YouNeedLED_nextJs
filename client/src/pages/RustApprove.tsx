import { useEffect, useState } from "react";
import SEOHead from "@/components/SEOHead";

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL as string;
const ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

// Phone page: sign in with the emailed link, then approve the computer's download request.
export default function RustApprove() {
  const params = new URLSearchParams(window.location.search);
  const id = params.get("id") || "";
  const [token, setToken] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState("");
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const t = hash.get("access_token");
    if (t) {
      sessionStorage.setItem("rust_approve_token", t);
      window.history.replaceState(null, "", `/rust/approve?id=${encodeURIComponent(id)}`);
      setToken(t);
    } else {
      setToken(sessionStorage.getItem("rust_approve_token"));
    }
  }, [id]);

  const sendLink = async () => {
    setBusy(true); setStatus("");
    try {
      const back = encodeURIComponent(`${window.location.origin}/rust/approve?id=${encodeURIComponent(id)}`);
      const r = await fetch(`${SUPABASE_URL}/auth/v1/otp?redirect_to=${back}`, {
        method: "POST",
        headers: { apikey: ANON_KEY, "Content-Type": "application/json" },
        body: JSON.stringify({ email, create_user: false }),
      });
      setStatus(r.ok ? "Check your email on this phone and tap the sign-in link." : "Could not send the link. Check the address and try again.");
    } finally { setBusy(false); }
  };

  const approve = async () => {
    setBusy(true); setStatus("");
    try {
      const r = await fetch("/api/rust-approve", {
        method: "POST",
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const j = await r.json();
      if (r.ok) { setDone(true); setStatus("Approved. The download will start on your computer."); return; }
      if (r.status === 401) { sessionStorage.removeItem("rust_approve_token"); setToken(null); }
      setStatus(j.error || "Could not approve.");
    } finally { setBusy(false); }
  };

  return (
    <>
      <SEOHead title="Approve Install | You Need L.E.D." description="Approve the remote support installer download." canonical="/rust/approve" />
      <section className="py-16 bg-white">
        <div className="container max-w-xl">
          <h1 className="font-heading text-3xl font-extrabold text-slate-900 mb-4">Approve Installer Download</h1>
          {!id ? (
            <p className="text-slate-600">This link is missing its code. Scan the code on the computer again.</p>
          ) : !token ? (
            <>
              <p className="text-slate-600 mb-6">Sign in on this phone to approve the download.</p>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="you@example.com"
                className="w-full px-4 py-3 rounded-lg border border-slate-300 text-sm mb-3" />
              <button onClick={sendLink} disabled={busy || !email}
                className="px-5 py-2.5 bg-[#0e319a] text-white text-sm font-semibold rounded-lg disabled:opacity-50">
                Send sign-in link
              </button>
            </>
          ) : !done ? (
            <>
              <p className="text-slate-600 mb-6">Approve the installer download for the computer that scanned this code.</p>
              <button onClick={approve} disabled={busy}
                className="px-5 py-2.5 bg-[#0e319a] text-white text-sm font-semibold rounded-lg disabled:opacity-50">
                Approve download
              </button>
            </>
          ) : null}
          {status && <p className="text-sm text-slate-700 mt-4">{status}</p>}
        </div>
      </section>
    </>
  );
}
