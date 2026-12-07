import type { VercelRequest, VercelResponse } from "@vercel/node";
import { cfg, sbHeaders, UUID } from "./rust-common.js";

// PC side: polled until approved. The first approved poll gets a 5-minute download link and marks the request used.
export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "GET") return res.status(405).json({ error: "Method not allowed" });
  const id = String(req.query.id || "");
  if (!UUID.test(id)) return res.status(400).json({ error: "Bad request id" });
  const { url, serviceKey } = cfg();
  const get = await fetch(`${url}/rest/v1/rust_install_requests?id=eq.${id}&select=status,expires_at`, { headers: sbHeaders(serviceKey) });
  const rows = get.ok ? ((await get.json()) as Array<{ status: string; expires_at: string }>) : [];
  if (rows.length === 0) return res.status(404).json({ status: "unknown" });
  const row = rows[0];
  if (row.status === "pending") {
    return res.status(200).json({ status: new Date(row.expires_at) < new Date() ? "expired" : "pending" });
  }
  if (row.status !== "approved") return res.status(200).json({ status: "used" });
  // Claim it atomically so the link is handed out once.
  const claim = await fetch(`${url}/rest/v1/rust_install_requests?id=eq.${id}&status=eq.approved`, {
    method: "PATCH",
    headers: sbHeaders(serviceKey, { Prefer: "return=representation" }),
    body: JSON.stringify({ status: "used" }),
  });
  const claimed = claim.ok ? ((await claim.json()) as unknown[]) : [];
  if (claimed.length === 0) return res.status(200).json({ status: "used" });
  const sign = await fetch(`${url}/storage/v1/object/sign/installers/YNLED_Support.zip`, {
    method: "POST",
    headers: sbHeaders(serviceKey),
    body: JSON.stringify({ expiresIn: 300 }),
  });
  if (!sign.ok) return res.status(502).json({ status: "error", error: "Could not prepare the download" });
  const data = (await sign.json()) as { signedURL: string };
  return res.status(200).json({ status: "approved", url: `${url}/storage/v1${data.signedURL}` });
}
