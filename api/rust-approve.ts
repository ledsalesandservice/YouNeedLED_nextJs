import type { VercelRequest, VercelResponse } from "@vercel/node";
import { cfg, sbHeaders, UUID, requireApprovedUser } from "./rust-common.js";

// Phone side: an approved signed-in user approves a pending request from the QR code.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const id = String((req.body && (req.body as { id?: string }).id) || "");
  if (!UUID.test(id)) return res.status(400).json({ error: "Bad request id" });
  const email = await requireApprovedUser(req, res);
  if (!email) return;
  const { url, serviceKey } = cfg();
  const now = new Date().toISOString();
  const r = await fetch(
    `${url}/rest/v1/rust_install_requests?id=eq.${id}&status=eq.pending&expires_at=gt.${encodeURIComponent(now)}`,
    {
      method: "PATCH",
      headers: sbHeaders(serviceKey, { Prefer: "return=representation" }),
      body: JSON.stringify({ status: "approved", approved_email: email, approved_at: now }),
    },
  );
  const rows = r.ok ? ((await r.json()) as unknown[]) : [];
  if (rows.length === 0) return res.status(409).json({ error: "This code expired or was already used. Refresh the PC page." });
  return res.status(200).json({ status: "approved" });
}
