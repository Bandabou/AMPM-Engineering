import { head } from "@vercel/blob";
import { Resend } from "resend";
import { quote } from "@/content/quote";
import {
  confirmationHtml,
  confirmationText,
  quoteEmailHtml,
  quoteEmailText,
  quoteSubject,
  type QuoteRequest,
} from "@/lib/quote-email";
import { emailWordmarkAttachment } from "@/lib/email-wordmark";
import { isAllowedQuoteFilePath } from "@/lib/quote-files";
import { signedDownloadUrl } from "@/lib/quote-links";
import { fromThisSite } from "@/lib/same-site";

// Receives a submitted quote request, checks it again on the server (the browser's checks can be bypassed),
// and emails it to AMPM via Resend. Files were already uploaded to private Blob storage by the browser;
// this route only receives their storage paths and turns them into signed download links.
//
// Settings: RESEND_API_KEY, QUOTE_TO_EMAIL, QUOTE_FROM_EMAIL, BLOB_READ_WRITE_TOKEN.
// QUOTE_SEND_CONFIRMATION=true also emails the customer: only once the client's domain is verified in Resend
// (Resend's test sender can only deliver to the account owner's own address).

const MAX_FILES = 20;
// Real people take longer than this to fill in the form; bots submit almost instantly.
const MIN_FILL_MS = 3000;

const text = (value: unknown, max: number) => (typeof value === "string" ? value.trim().slice(0, max) : "");
// For one-line fields (name, company, ...): line breaks and control characters removed, so they can't
// break out of an email subject or header.
const line = (value: unknown, max: number) =>
  text(value, max * 2).replace(/[\u0000-\u001f\u007f]+/g, " ").replace(/\s+/g, " ").trim().slice(0, max);
const oneOf = (value: unknown, options: readonly string[]) =>
  typeof value === "string" && options.includes(value) ? value : "";
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  if (!fromThisSite(request)) {
    return Response.json({ error: "Requests are only accepted from this website." }, { status: 403 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return Response.json({ error: "The request couldn't be read." }, { status: 400 });
  }

  // Spam traps: a hidden field only bots fill in, and a form submitted faster than a person could.
  // Bots get a normal-looking success, so they don't learn to work around it.
  if (text(body.website, 200) || Number(body.elapsedMs) < MIN_FILL_MS) {
    return Response.json({ ok: true });
  }

  const name = line(body.name, 200);
  const email = line(body.email, 320);
  if (!name) return Response.json({ error: "Please enter your name." }, { status: 400 });
  if (!EMAIL.test(email)) return Response.json({ error: "Please enter a valid email address." }, { status: 400 });

  // Files: only paths in the quote folder, and only files that really exist in the store.
  const origin = new URL(request.url).origin;
  const listed = Array.isArray(body.files) ? body.files.slice(0, MAX_FILES) : [];
  const files: QuoteRequest["files"] = [];
  for (const item of listed) {
    const pathname = text((item as { pathname?: unknown })?.pathname, 400);
    const fileName = line((item as { name?: unknown })?.name, 200) || pathname.split("/").pop() || "file";
    if (!isAllowedQuoteFilePath(pathname)) {
      return Response.json({ error: "One of the files couldn't be found. Please upload it again." }, { status: 400 });
    }
    const stored = await head(pathname).catch(() => null);
    if (!stored) {
      return Response.json({ error: "One of the files couldn't be found. Please upload it again." }, { status: 400 });
    }
    files.push({ name: fileName, size: stored.size, url: signedDownloadUrl(origin, pathname, fileName) });
  }

  const quoteRequest: QuoteRequest = {
    need: oneOf(body.need, quote.need.options),
    quantity: line(body.quantity, 50),
    material: oneOf(body.material, quote.project.materials),
    software: oneOf(body.software, quote.files.software),
    details: text(body.details, 5000),
    nda: body.nda === true,
    name,
    email,
    company: line(body.company, 200),
    phone: line(body.phone, 50),
    files,
  };

  const to = process.env.QUOTE_TO_EMAIL;
  const from = process.env.QUOTE_FROM_EMAIL;
  if (!process.env.RESEND_API_KEY || !to || !from) {
    console.error("Quote form: RESEND_API_KEY, QUOTE_TO_EMAIL or QUOTE_FROM_EMAIL is not set.");
    return Response.json({ error: "The form isn't set up to send yet." }, { status: 500 });
  }

  const resend = new Resend(process.env.RESEND_API_KEY);
  const sent = await resend.emails.send({
    from: `AMPM Engineering website <${from}>`,
    to,
    // Only the plain address: putting the visitor's own "name" in front of it would let a crafted name
    // add extra addresses to Reply-To.
    replyTo: quoteRequest.email,
    subject: quoteSubject(quoteRequest),
    html: quoteEmailHtml(quoteRequest),
    text: quoteEmailText(quoteRequest),
    attachments: [emailWordmarkAttachment],
  });
  if (sent.error) {
    console.error("Quote form: Resend refused the email:", sent.error.name, sent.error.message);
    return Response.json({ error: "Your request couldn't be sent." }, { status: 502 });
  }

  // The confirmation is a courtesy: if it fails, the request itself still went through.
  if (process.env.QUOTE_SEND_CONFIRMATION === "true") {
    const confirmation = await resend.emails.send({
      from: `AMPM Engineering <${from}>`,
      to: quoteRequest.email,
      replyTo: to,
      subject: "We've received your quote request",
      html: confirmationHtml(quoteRequest),
      text: confirmationText(quoteRequest),
      attachments: [emailWordmarkAttachment],
    });
    if (confirmation.error) console.error("Quote form: confirmation not sent:", confirmation.error.message);
  }

  return Response.json({ ok: true });
}
