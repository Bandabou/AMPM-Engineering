import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import {
  isAllowedQuoteFilePath,
  QUOTE_FILE_MAX_BYTES,
  QUOTE_FILE_RETENTION_DAYS,
} from "@/lib/quote-files";
import { fromThisSite } from "@/lib/same-site";

// Hands the quote form short-lived permission to upload one file straight to the private Blob store.
// Files never pass through this server: Vercel caps requests here at about 4.5 MB, and quote files go up to 50 MB.
// Uses the BLOB_READ_WRITE_TOKEN environment variable.

const NOT_ACCEPTED = "This file type isn't accepted.";

export async function POST(request: Request) {
  if (!fromThisSite(request)) {
    return Response.json({ error: "Uploads are only accepted from this website." }, { status: 403 });
  }

  let body: HandleUploadBody;
  try {
    body = (await request.json()) as HandleUploadBody;
  } catch {
    return Response.json({ error: "The request couldn't be read." }, { status: 400 });
  }

  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!isAllowedQuoteFilePath(pathname)) {
          throw new Error(NOT_ACCEPTED);
        }
        return {
          maximumSizeInBytes: QUOTE_FILE_MAX_BYTES,
          // A random suffix makes stored names unguessable and prevents two files overwriting each other.
          addRandomSuffix: true,
          // Deleted automatically after this many days.
          ttlDays: QUOTE_FILE_RETENTION_DAYS,
          // The permission is only valid long enough for one upload.
          validUntil: Date.now() + 30 * 60 * 1000,
        };
      },
    });
    return Response.json(result);
  } catch (error) {
    // Our own refusal is shown as is; anything else is logged here and kept from the visitor.
    if (error instanceof Error && error.message === NOT_ACCEPTED) {
      return Response.json({ error: NOT_ACCEPTED }, { status: 400 });
    }
    console.error("Quote upload: permission failed:", error);
    return Response.json({ error: "Upload permission could not be given." }, { status: 400 });
  }
}
