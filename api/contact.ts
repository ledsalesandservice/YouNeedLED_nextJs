import type { VercelRequest, VercelResponse } from "@vercel/node";
import { Resend } from "resend";

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { name, email, phone, service, message } = req.body as Record<string, string>;
  // Which page/form the lead came from (e.g. "cameras", "phone-systems").
  // Optional — the React /contact form doesn't send it. Sanitised to a short slug.
  const rawFormId = (req.body as Record<string, unknown>)?.form_id;
  const formId =
    typeof rawFormId === "string" && /^[a-z0-9-]{1,40}$/.test(rawFormId) ? rawFormId : undefined;

  if (!name || !email || !message) {
    return res.status(400).json({ error: "Missing required fields" });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  // Primary recipient: CONTACT_TO_EMAIL if set in Vercel, else the monitored
  // Gmail (youneedled@gmail.com) that Hermes' email-monitor watches.
  const primaryTo = process.env.CONTACT_TO_EMAIL || "youneedled@gmail.com";
  // Leads also go to service@youneedled.com (Derek, Dec 2026). To revert,
  // delete "service@youneedled.com" from this list.
  const toEmail = Array.from(new Set([primaryTo, "service@youneedled.com"]));
  // Use verified sender domain once youneedled.com is verified in Resend dashboard.
  // Until then, onboarding@resend.dev works without domain verification.
  const fromEmail = process.env.CONTACT_FROM_EMAIL || "YouNeedLED Website <onboarding@resend.dev>";

  if (!resendApiKey) {
    console.error("RESEND_API_KEY not configured");
    return res.status(500).json({ error: "Email service not configured" });
  }

  const resend = new Resend(resendApiKey);

  const subject = `New Contact Form Submission — ${service ? service.toUpperCase() : "General Inquiry"}`;
  const text = `
New contact form submission from youneedled.com

Name:    ${name}
Email:   ${email}
Phone:   ${phone || "Not provided"}
Service: ${service || "Not specified"}
Form:    ${formId || "Not specified"}

Message:
${message}
`.trim();

  const { data, error } = await resend.emails.send({
    from: fromEmail,
    to: toEmail,
    replyTo: email,
    subject,
    text,
  });

  if (error) {
    console.error("Resend error:", error);
    return res.status(500).json({ error: "Failed to send email" });
  }

  // Request Quote form → LED CRM lead (auto-creates the client, de-dups on
  // email/name, pings Derek on WhatsApp). Must never make the website form
  // fail for the visitor, so errors are logged and swallowed.
  await forwardLeadToCrm({ name, email, phone, service, message, form_id: formId });

  return res.status(200).json({ ok: true, id: data?.id });
}

async function forwardLeadToCrm(lead: Record<string, string | undefined>) {
  const base = process.env.CRM_LEAD_URL || "https://crm.youneedled.com/api/website-lead";
  const secret = process.env.CRM_LEAD_SECRET;
  if (!secret) {
    console.warn("CRM_LEAD_SECRET not set — lead not forwarded to CRM");
    return;
  }
  try {
    const url = `${base}${base.includes("?") ? "&" : "?"}secret=${encodeURIComponent(secret)}`;
    const resp = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...lead, source: "website_quote_form" }),
      signal: AbortSignal.timeout(8000),
    });
    if (!resp.ok) console.error("CRM lead forward failed:", resp.status, (await resp.text()).slice(0, 200));
  } catch (e) {
    console.error("CRM lead forward error:", e);
  }
}
