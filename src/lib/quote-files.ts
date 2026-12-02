import { quote } from "@/content/quote";

// Rules for files attached to a quote request, shared by the form (browser) and the upload route (server),
// so the two can never disagree.

/** Where quote files live in the Blob store. Each request gets its own folder below this. */
export const QUOTE_FILES_FOLDER = "quote-requests";

/** Files are deleted automatically after this many days. Customer drawings shouldn't be kept forever. */
export const QUOTE_FILE_RETENTION_DAYS = 90;

export const QUOTE_FILE_EXTENSIONS: readonly string[] = quote.files.extensions;
export const QUOTE_FILE_MAX_BYTES = quote.files.maxBytes;

export function fileExtension(name: string) {
  return name.split(".").pop()?.toLowerCase() ?? "";
}

/** A storage path for one file: quote-requests/<request id>/<cleaned file name>. */
export function quoteFilePath(requestId: string, fileName: string) {
  const cleaned = fileName
    .normalize("NFKD")
    .replace(/[^\w.-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[-.]+|-+$/g, "")
    .slice(0, 120);
  return `${QUOTE_FILES_FOLDER}/${requestId}/${cleaned || "file"}`;
}

/** The only paths the upload route will hand out permission for. */
export function isAllowedQuoteFilePath(pathname: string) {
  const match = pathname.match(/^quote-requests\/[0-9a-f-]{36}\/[\w.-]+$/);
  return Boolean(match) && QUOTE_FILE_EXTENSIONS.includes(fileExtension(pathname));
}
