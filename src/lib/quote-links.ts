import { createHash, createHmac, timingSafeEqual } from "node:crypto";

// Server only. Signed, time-limited download links for private quote files.
// A link names one file and an expiry date, plus a signature only this server can make. Changing any part
// of the link (another file, a later date) breaks the signature, so links can't be guessed or edited.

/** How long the download links in the email keep working. The files themselves are kept longer. */
export const QUOTE_LINK_DAYS = 30;

// The signing key is derived from the Blob token, which is already a server-only secret:
// no extra setting needed. Rotating the token simply invalidates old links.
function signingKey() {
  const token = process.env.BLOB_READ_WRITE_TOKEN;
  if (!token) throw new Error("BLOB_READ_WRITE_TOKEN is not set.");
  return createHash("sha256").update(`quote-download-links:${token}`).digest();
}

function signature(pathname: string, name: string, expires: number) {
  return createHmac("sha256", signingKey()).update(`${pathname}\n${name}\n${expires}`).digest("base64url");
}

/** A full download URL for one file, valid for QUOTE_LINK_DAYS. */
export function signedDownloadUrl(origin: string, pathname: string, name: string) {
  const expires = Date.now() + QUOTE_LINK_DAYS * 24 * 60 * 60 * 1000;
  const params = new URLSearchParams({ p: pathname, n: name, e: String(expires), s: signature(pathname, name, expires) });
  return `${origin}/api/quote/file?${params}`;
}

/** Checks a download link. Returns the file to serve, or why it was refused. */
export function verifyDownload(params: URLSearchParams) {
  const pathname = params.get("p") ?? "";
  const name = params.get("n") ?? "";
  const expires = Number(params.get("e"));
  const given = Buffer.from(params.get("s") ?? "");
  const expected = Buffer.from(signature(pathname, name, expires));
  if (!pathname || !Number.isFinite(expires) || given.length !== expected.length || !timingSafeEqual(given, expected)) {
    return { ok: false as const, reason: "This download link isn't valid." };
  }
  if (Date.now() > expires) {
    return { ok: false as const, reason: `This download link has expired (links work for ${QUOTE_LINK_DAYS} days).` };
  }
  return { ok: true as const, pathname, name };
}
