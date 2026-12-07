import type { VercelRequest, VercelResponse } from "@vercel/node";

// Shared helpers for the device-approval download flow.
export const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function cfg() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL || "";
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || "";
  const anonKey = process.env.VITE_SUPABASE_ANON_KEY || serviceKey;
  const allowed = (process.env.RUST_DOWNLOAD_ALLOWED_EMAILS || "")
    .split(",").map(s => s.trim().toLowerCase()).filter(Boolean);
  return { url, serviceKey, anonKey, allowed };
}

export function sbHeaders(key: string, extra: Record<string, string> = {}) {
  return { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json", ...extra };
}

export async function requireApprovedUser(req: VercelRequest, res: VercelResponse) {
  const { url, anonKey, allowed } = cfg();
  const auth = req.headers.authorization || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (!token) { res.status(401).json({ error: "Sign in required" }); return null; }
  const who = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anonKey, Authorization: `Bearer ${token}` } });
  if (!who.ok) { res.status(401).json({ error: "Session expired. Sign in again." }); return null; }
  const user = (await who.json()) as { email?: string };
  const email = (user.email || "").toLowerCase();
  if (!email || !allowed.includes(email)) {
    res.status(403).json({ error: "This account is not approved for downloads." });
    return null;
  }
  return email;
}
