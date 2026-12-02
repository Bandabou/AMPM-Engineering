import { get } from "@vercel/blob";
import { isAllowedQuoteFilePath } from "@/lib/quote-files";
import { verifyDownload } from "@/lib/quote-links";

// Download route for the links in the quote email. The files are private, so they can only be fetched
// here, with the server's Blob token, after the link's signature and expiry date check out.

function refuse(message: string, status: number) {
  return new Response(message, { status, headers: { "content-type": "text/plain; charset=utf-8" } });
}

export async function GET(request: Request) {
  const check = verifyDownload(new URL(request.url).searchParams);
  if (!check.ok) return refuse(check.reason, 403);
  if (!isAllowedQuoteFilePath(check.pathname)) return refuse("This download link isn't valid.", 403);

  const file = await get(check.pathname, { access: "private" });
  if (!file || file.statusCode !== 200) {
    return refuse("This file is no longer available. Files are deleted automatically after a while.", 404);
  }

  return new Response(file.stream, {
    headers: {
      "content-type": file.blob.contentType || "application/octet-stream",
      "content-length": String(file.blob.size),
      // Downloads under the customer's original file name.
      "content-disposition": `attachment; filename*=UTF-8''${encodeURIComponent(check.name)}`,
      // Never stored in shared caches: each link is personal.
      "cache-control": "private, no-store",
      "x-content-type-options": "nosniff",
    },
  });
}
