import type { VercelRequest, VercelResponse } from "@vercel/node";
import { cfg, sbHeaders } from "./rust-common.js";

// PC side: create a pending install request and return its id (shown as a QR code).
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const { url, serviceKey } = cfg();
  if (!url || !serviceKey) return res.status(500).json({ error: "Download not configured", hasUrl: !!url, hasServiceKey: !!serviceKey });
  const r = await fetch(`${url}/rest/v1/rust_install_requests`, {
    method: "POST",
    headers: sbHeaders(serviceKey, { Prefer: "return=representation" }),
    body: JSON.stringify({}),
  });
  if (!r.ok) return res.status(502).json({ error: "Could not create request" });
  const [row] = (await r.json()) as Array<{ id: string; expires_at: string }>;
  return res.status(200).json({ id: row.id, expires_at: row.expires_at });
}
