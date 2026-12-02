import { EMAIL_WORDMARK_CID } from "./email-wordmark";
import { QUOTE_LINK_DAYS } from "./quote-links";

// The emails for a quote request: one to AMPM with everything they need, and an optional confirmation
// to the customer. Plain HTML with inline styles, which is what email apps reliably render.

export type QuoteRequest = {
  need: string;
  quantity: string;
  material: string;
  software: string;
  details: string;
  nda: boolean;
  name: string;
  email: string;
  company: string;
  phone: string;
  files: { name: string; size: number; url: string }[];
};

const NAVY = "#1e3156";
const MUTED = "#5b6678";
const LINE = "#d9e0ea";
const BLUE = "#4777b1";

// The site's heading font. Apple Mail and iOS load it; Gmail and Outlook ignore web fonts and use the
// closest monospace font instead, which keeps the same technical look.
const MONO = "'Geist Mono',ui-monospace,'SF Mono',Menlo,Consolas,'Courier New',monospace";
const SANS = "-apple-system,'Segoe UI',Helvetica,Arial,sans-serif";

const head = `<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width,initial-scale=1">
  <link href="https://fonts.googleapis.com/css2?family=Geist+Mono:wght@400;500&display=swap" rel="stylesheet">
</head>`;

// The wordmark, as on the site's navbar: an inline image sent with the email (see email-wordmark.ts).
const wordmark = `<img src="cid:${EMAIL_WORDMARK_CID}" width="184" height="25" alt="AMPM Engineering" style="display:block;border:0;width:184px;height:25px">`;

function escape(value: string) {
  return value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);
}

function size(bytes: number) {
  return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

const orDash = (value: string) => value.trim() || "—";

export function quoteSubject(request: QuoteRequest) {
  return `Quote request: ${request.name}${request.company ? `, ${request.company}` : ""}`;
}

function rows(request: QuoteRequest): [string, string][] {
  return [
    ["Needs", request.need || "Not specified"],
    ["Quantity", request.quantity || "Not specified"],
    ["Material", request.material || "Not specified"],
    ["Design software", request.software || "Not specified"],
    ["NDA before sharing files", request.nda ? "Yes, requested" : "No"],
    ["Name", request.name],
    ["Email", request.email],
    ["Company", orDash(request.company)],
    ["Phone", orDash(request.phone)],
  ];
}

export function quoteEmailHtml(request: QuoteRequest) {
  const table = rows(request)
    .map(
      ([label, value]) => `
        <tr>
          <td style="padding:10px 16px 10px 0;border-top:1px solid ${LINE};color:${MUTED};font-size:13px;white-space:nowrap;vertical-align:top">${label}</td>
          <td style="padding:10px 0;border-top:1px solid ${LINE};color:${NAVY};font-size:15px">${escape(value)}</td>
        </tr>`,
    )
    .join("");

  const files = request.files.length
    ? request.files
        .map(
          (file) => `
        <tr>
          <td style="padding:10px 0;border-top:1px solid ${LINE}">
            <a href="${escape(file.url)}" style="color:${BLUE};font-size:15px;text-decoration:underline">${escape(file.name)}</a>
            <span style="color:${MUTED};font-size:13px">&nbsp;·&nbsp;${size(file.size)}</span>
          </td>
        </tr>`,
        )
        .join("")
    : `<tr><td style="padding:10px 0;border-top:1px solid ${LINE};color:${MUTED};font-size:15px">No files attached.</td></tr>`;

  return `<!DOCTYPE html>
<html>${head}<body style="margin:0;padding:0;background:#f3f5f9">
  <div style="max-width:620px;margin:0 auto;padding:32px 20px;font-family:${SANS}">
    <div style="padding:0 4px 18px">${wordmark}</div>
    <div style="background:#ffffff;border-radius:16px;padding:28px">
      <p style="margin:0;color:${BLUE};font-family:${MONO};font-size:12px;letter-spacing:1.5px;text-transform:uppercase">New quote request · website</p>
      <h1 style="margin:10px 0 6px;color:${NAVY};font-family:${MONO};font-size:24px;font-weight:400;letter-spacing:-0.3px;line-height:1.15;text-transform:uppercase">${escape(request.name)}${request.company ? ` · ${escape(request.company)}` : ""}</h1>
      <p style="margin:0 0 20px;color:${MUTED};font-size:14px">Reply to this email to answer ${escape(request.name)} directly.</p>
      <table role="presentation" style="width:100%;border-collapse:collapse">${table}</table>
      <h2 style="margin:28px 0 8px;color:${NAVY};font-family:${MONO};font-size:13px;font-weight:500;letter-spacing:1.2px;text-transform:uppercase">Project details</h2>
      <p style="margin:0;color:${NAVY};font-size:15px;line-height:1.5;white-space:pre-wrap">${escape(orDash(request.details))}</p>
      <h2 style="margin:28px 0 8px;color:${NAVY};font-family:${MONO};font-size:13px;font-weight:500;letter-spacing:1.2px;text-transform:uppercase">Files</h2>
      <table role="presentation" style="width:100%;border-collapse:collapse">${files}</table>
      ${request.files.length ? `<p style="margin:12px 0 0;color:${MUTED};font-size:12px">Download links work for ${QUOTE_LINK_DAYS} days. Files are stored privately and deleted automatically later.</p>` : ""}
    </div>
  </div>
</body></html>`;
}

export function quoteEmailText(request: QuoteRequest) {
  const lines = [
    `New quote request from the website`,
    ``,
    ...rows(request).map(([label, value]) => `${label}: ${value}`),
    ``,
    `Project details:`,
    orDash(request.details),
    ``,
    `Files:`,
    ...(request.files.length
      ? request.files.map((file) => `- ${file.name} (${size(file.size)}): ${file.url}`)
      : ["No files attached."]),
  ];
  if (request.files.length) lines.push("", `Download links work for ${QUOTE_LINK_DAYS} days.`);
  return lines.join("\n");
}

/** The confirmation to the customer: short, and only sent once the client's domain is verified. */
export function confirmationHtml(request: QuoteRequest) {
  return `<!DOCTYPE html>
<html>${head}<body style="margin:0;padding:0;background:#f3f5f9">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px;font-family:${SANS}">
    <div style="padding:0 4px 18px">${wordmark}</div>
    <div style="background:#ffffff;border-radius:16px;padding:28px;color:${NAVY}">
      <p style="margin:0;color:${BLUE};font-family:${MONO};font-size:12px;letter-spacing:1.5px;text-transform:uppercase">Request received</p>
      <h1 style="margin:10px 0 12px;font-family:${MONO};font-size:24px;font-weight:400;letter-spacing:-0.3px;line-height:1.15;text-transform:uppercase">Thanks, ${escape(request.name)}</h1>
      <p style="margin:0 0 12px;font-size:15px;line-height:1.5">We've received your quote request. Our engineers will review it and get back to you within one working day.</p>
      <p style="margin:0;font-size:15px;line-height:1.5">Questions in the meantime? Just reply to this email.</p>
      <p style="margin:20px 0 0;color:${MUTED};font-size:13px">AMPM Engineering · Delft</p>
    </div>
  </div>
</body></html>`;
}

export function confirmationText(request: QuoteRequest) {
  return `Thanks, ${request.name}\n\nWe've received your quote request. Our engineers will review it and get back to you within one working day.\n\nQuestions in the meantime? Just reply to this email.\n\nAMPM Engineering · Delft`;
}
