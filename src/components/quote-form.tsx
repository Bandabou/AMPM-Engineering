"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
  type FormEvent,
  type ReactNode,
} from "react";
import {
  ArrowRight,
  ChevronDown,
  CircleAlert,
  FileText,
  Upload,
  X,
} from "lucide-react";
import { upload } from "@vercel/blob/client";
import { contact } from "@/content/contact";
import { quote } from "@/content/quote";
import { quoteFilePath } from "@/lib/quote-files";
import { GlassFold } from "./glass-fold";
import { STILL_BLUE } from "./glass-presets";

const controlBase =
  "w-full rounded-[12px] bg-ink/8 text-[16px] ring-1 ring-line transition-shadow duration-300 placeholder:text-muted hover:ring-ink/30";
const control = `${controlBase} h-12 px-4`;
const optionalTag = <span className="text-muted"> (Optional)</span>;
const panelBackground = (
  <GlassFold {...STILL_BLUE} className="absolute inset-0 -z-10" />
);

function formatSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function FormSection({
  number,
  title,
  optional,
  children,
}: {
  number: number;
  title: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <fieldset className="border-t border-line pt-6 pb-12 first-of-type:border-t-0 first-of-type:pt-0">
      <legend className="contents">
        <span className="flex items-baseline gap-4 text-[18px] font-medium tracking-[-0.01em]">
          <span className="font-mono text-[13px] font-normal tracking-[0.08em] text-muted">
            {String(number).padStart(2, "0")}
          </span>
          <span>
            {title}
            {optional && <span className="font-normal">{optionalTag}</span>}
          </span>
        </span>
      </legend>
      <div className="mt-6 flex flex-col gap-5">{children}</div>
    </fieldset>
  );
}

function Field({
  label,
  htmlFor,
  error,
  errorId,
  children,
}: {
  label: ReactNode;
  htmlFor: string;
  error?: string;
  errorId?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={htmlFor} className="text-[15px]">
        {label}
      </label>
      {children}
      {error && (
        <p id={errorId} className="flex items-center gap-2 text-[14px]">
          <CircleAlert
            size={16}
            strokeWidth={1.5}
            className="flex-none text-accent"
            aria-hidden="true"
          />
          {error}
        </p>
      )}
    </div>
  );
}

function Select({
  id,
  name,
  children,
}: {
  id: string;
  name: string;
  children: ReactNode;
}) {
  return (
    <div className="relative">
      <select
        id={id}
        name={name}
        defaultValue=""
        className={`${control} appearance-none pr-11`}
      >
        {children}
      </select>
      <ChevronDown
        size={18}
        strokeWidth={1.5}
        className="pointer-events-none absolute top-1/2 right-4 -translate-y-1/2"
        aria-hidden="true"
      />
    </div>
  );
}

export function QuoteForm() {
  const uid = useId();
  const ids = {
    need: `${uid}-need`,
    upload: `${uid}-upload`,
    nda: `${uid}-nda`,
    software: `${uid}-software`,
    quantity: `${uid}-quantity`,
    material: `${uid}-material`,
    details: `${uid}-details`,
    name: `${uid}-name`,
    email: `${uid}-email`,
    company: `${uid}-company`,
    phone: `${uid}-phone`,
  };

  const [files, setFiles] = useState<File[]>([]);
  const [fileErrors, setFileErrors] = useState<string[]>([]);
  const [dragging, setDragging] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  // Upload progress per file, 0 to 100, while the files go to secure storage on submit.
  const [progress, setProgress] = useState<Record<string, number>>({});
  const [uploading, setUploading] = useState(false);
  const [sending, setSending] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  // Set once the request is sent: shows the thank-you message, addressed by first name.
  const [sentTo, setSentTo] = useState<string | null>(null);
  const thanksRef = useRef<HTMLDivElement>(null);
  // When the form was opened: the server drops submissions made faster than a person could fill it in.
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = Date.now();
  }, []);

  useEffect(() => {
    if (sentTo) thanksRef.current?.focus();
  }, [sentTo]);

  const addFiles = (incoming: File[]) => {
    const rejected: string[] = [];
    const accepted = incoming.filter((file) => {
      const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
      if (!quote.files.extensions.includes(extension)) {
        rejected.push(`${file.name}: this file type isn't accepted.`);
        return false;
      }
      if (file.size > quote.files.maxBytes) {
        rejected.push(`${file.name}: this file is larger than 50 MB.`);
        return false;
      }
      return true;
    });
    setFileErrors(rejected);
    setFiles((current) => {
      const isNew = (file: File) =>
        !current.some(
          (other) => other.name === file.name && other.size === file.size,
        );
      return [...current, ...accepted.filter(isNew)];
    });
  };

  const onFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    addFiles(Array.from(event.target.files ?? []));
    // Lets someone pick the same file again after removing it.
    event.target.value = "";
  };

  const onDrop = (event: DragEvent<HTMLLabelElement>) => {
    event.preventDefault();
    setDragging(false);
    addFiles(Array.from(event.dataTransfer.files));
  };

  const fileKey = (file: File) => `${file.name}-${file.size}`;
  // Overall progress for the button, weighted by file size.
  const totalBytes = files.reduce((sum, file) => sum + file.size, 0) || 1;
  const overallProgress = Math.round(
    files.reduce((sum, file) => sum + (progress[fileKey(file)] ?? 0) * file.size, 0) / totalBytes,
  );

  // Uploads every file straight to the private Blob store (not through this site's server),
  // in its own folder per request. Large files go in parts, which is faster and retries failed parts.
  const uploadFiles = async () => {
    const requestId = crypto.randomUUID();
    setProgress(Object.fromEntries(files.map((file) => [fileKey(file), 0])));
    return Promise.all(
      files.map(async (file) => {
        const blob = await upload(quoteFilePath(requestId, file.name), file, {
          access: "private",
          handleUploadUrl: "/api/quote/upload",
          multipart: file.size > 8 * 1024 * 1024,
          onUploadProgress: ({ percentage }) =>
            setProgress((current) => ({ ...current, [fileKey(file)]: percentage })),
        });
        return { name: file.name, size: file.size, pathname: blob.pathname };
      }),
    );
  };

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = event.currentTarget;
    const name = form.elements.namedItem("name") as HTMLInputElement;
    const email = form.elements.namedItem("email") as HTMLInputElement;

    const nextErrors: typeof errors = {};
    if (!name.value.trim()) nextErrors.name = "Please enter your name.";
    if (!email.value.trim())
      nextErrors.email = "Please enter your email address.";
    else if (!email.validity.valid)
      nextErrors.email = "Please enter a valid email address.";
    setErrors(nextErrors);

    if (nextErrors.name) name.focus();
    else if (nextErrors.email) email.focus();
    else {
      setSubmitError(null);
      const fail = (message: string) => {
        setSubmitError(message);
        setUploading(false);
        setSending(false);
      };

      let stored: { name: string; size: number; pathname: string }[] = [];
      if (files.length > 0) {
        setUploading(true);
        try {
          stored = await uploadFiles();
        } catch {
          return fail(
            `Your files couldn't be uploaded. Please check your connection and try again, or email them to ${contact.email}.`,
          );
        }
        setUploading(false);
      }

      setSending(true);
      const field = (fieldName: string) =>
        (form.elements.namedItem(fieldName) as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement | null)?.value ?? "";
      try {
        const response = await fetch("/api/quote/submit", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            need: field("need"),
            quantity: field("quantity"),
            material: field("material"),
            software: field("software"),
            details: field("details"),
            nda: (form.elements.namedItem("nda") as HTMLInputElement).checked,
            name: field("name"),
            email: field("email"),
            company: field("company"),
            phone: field("phone"),
            files: stored,
            website: field("website"),
            elapsedMs: Date.now() - openedAt.current,
          }),
        });
        if (!response.ok) {
          const { error } = (await response.json().catch(() => ({}))) as { error?: string };
          return fail(`${error ?? "Your request couldn't be sent."} If it keeps happening, email us at ${contact.email}.`);
        }
      } catch {
        return fail(`Your request couldn't be sent. Please check your connection and try again, or email us at ${contact.email}.`);
      }

      setSending(false);
      setSentTo(name.value.trim().split(/\s+/)[0]);
      form.reset();
      setFiles([]);
      setProgress({});
    }
  };

  return (
    // A navy panel with the About page's still glass background marks out the form.
    <div className="panel-dark relative isolate overflow-hidden rounded-lg">
      {panelBackground}
      {/* The page title and intro open the panel, above the form and the preview alike. */}
      <div className="mx-5 border-b border-line pt-8 pb-8 md:mx-10 md:pt-10 md:pb-10">
        <h1 className="type-display text-[clamp(32px,3.4vw,52px)]">{quote.title}</h1>
        <p className="mt-4 max-w-[34ch] text-[clamp(18px,1.5vw,22px)] leading-snug text-balance text-ink/85 md:mt-5">
          {quote.intro}
        </p>
      </div>
      {sentTo && (
        <div
          ref={thanksRef}
          tabIndex={-1}
          role="status"
          className="flex flex-col items-start gap-4 p-6 outline-none md:p-10"
        >
          <p className="type-eyebrow">Request received</p>
          <h2 className="type-statement max-w-[24ch] text-balance">Thank you, {sentTo}. Your request is with our engineers.</h2>
          <p className="max-w-[46ch] text-[15px] leading-snug text-ink/75">
            We&apos;ll review it and get back to you within one working day. Something to add in the meantime?
            Email us at {contact.email}.
          </p>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="mt-2 inline-flex h-12 items-center rounded-[8px] bg-ink px-6 text-[15px] text-navy transition-opacity duration-300 hover:opacity-85"
          >
            Send another request
          </button>
        </div>
      )}

      <form
        onSubmit={onSubmit}
        noValidate
        hidden={Boolean(sentTo)}
        className="p-5 md:p-10"
      >
        {/* Spam trap: hidden from people and screen readers; only bots fill it in. */}
        <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
          <label>
            Website
            <input type="text" name="website" tabIndex={-1} autoComplete="off" />
          </label>
        </div>
        <FormSection number={1} title={quote.need.heading}>
          <Field
            label={<span className="sr-only">{quote.need.heading}</span>}
            htmlFor={ids.need}
          >
            <Select id={ids.need} name="need">
              <option value="" disabled>
                {quote.need.placeholder}
              </option>
              {quote.need.options.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </Select>
          </Field>
        </FormSection>

        <FormSection number={2} title={quote.files.heading} optional>
          <label
            onDragEnter={(event) => {
              event.preventDefault();
              setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (
                !event.currentTarget.contains(
                  event.relatedTarget as Node | null,
                )
              )
                setDragging(false);
            }}
            onDrop={onDrop}
            className={`flex cursor-pointer flex-col items-start gap-4 rounded-md border border-dashed p-6 transition-colors duration-300 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent md:p-8 ${
              dragging
                ? "border-ink bg-ink/12"
                : "border-ink/25 bg-ink/5 hover:border-ink/50"
            }`}
          >
            <input
              id={ids.upload}
              type="file"
              name="files"
              multiple
              accept={quote.files.extensions
                .map((extension) => `.${extension}`)
                .join(",")}
              onChange={onFileInput}
              disabled={uploading || sending}
              className="sr-only"
            />
            <Upload size={24} strokeWidth={1.25} aria-hidden="true" />
            <span>
              <span className="block text-[16px]">{quote.files.prompt}</span>
              <span className="mt-1 block text-[14px] leading-snug text-ink/70">
                {quote.files.formats}
              </span>
            </span>
          </label>

          {fileErrors.length > 0 && (
            <ul role="alert" className="flex flex-col gap-2 text-[14px]">
              {fileErrors.map((message) => (
                <li key={message} className="flex items-start gap-2">
                  <CircleAlert
                    size={16}
                    strokeWidth={1.5}
                    className="mt-0.5 flex-none text-accent"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 break-words">{message}</span>
                </li>
              ))}
            </ul>
          )}

          {files.length > 0 && (
            <ul aria-label="Selected files" className="flex flex-col gap-2">
              {files.map((file) => (
                <li
                  key={fileKey(file)}
                  className="relative isolate flex items-center gap-3 overflow-hidden rounded-[12px] bg-ink/8 py-1 pr-1 pl-4"
                >
                  {uploading && (
                    // Fills the row from left to right as the file uploads.
                    <span
                      aria-hidden="true"
                      className="absolute inset-y-0 left-0 -z-10 bg-ink/12 transition-[width] duration-300"
                      style={{ width: `${progress[fileKey(file)] ?? 0}%` }}
                    />
                  )}
                  <FileText
                    size={18}
                    strokeWidth={1.25}
                    className="flex-none"
                    aria-hidden="true"
                  />
                  <span className="min-w-0 flex-1 truncate text-[15px]">
                    {file.name}
                  </span>
                  <span className="flex-none font-mono text-[13px] text-muted tabular-nums">
                    {uploading ? `${Math.round(progress[fileKey(file)] ?? 0)}%` : formatSize(file.size)}
                  </span>
                  <button
                    type="button"
                    disabled={uploading || sending}
                    aria-label={`Remove ${file.name}`}
                    onClick={() =>
                      setFiles((current) =>
                        current.filter((other) => other !== file),
                      )
                    }
                    className="grid size-11 flex-none place-items-center rounded-[8px] transition-colors duration-300 hover:bg-ink/10 disabled:opacity-40"
                  >
                    <X size={16} strokeWidth={1.5} />
                  </button>
                </li>
              ))}
            </ul>
          )}

          <Field label={<>{quote.files.softwareLabel}{optionalTag}</>} htmlFor={ids.software}>
            <Select id={ids.software} name="software">
              <option value="">{quote.files.softwarePlaceholder}</option>
              {quote.files.software.map((program) => (
                <option key={program}>{program}</option>
              ))}
            </Select>
          </Field>

          <label
            htmlFor={ids.nda}
            className="flex cursor-pointer items-center gap-3 text-[15px]"
          >
            <input
              id={ids.nda}
              type="checkbox"
              name="nda"
              className="size-5 flex-none accent-ink"
            />
            {quote.files.nda}
          </label>
        </FormSection>

        <FormSection number={3} title={quote.project.heading}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Quantity" htmlFor={ids.quantity}>
              <input
                id={ids.quantity}
                type="number"
                name="quantity"
                min={1}
                step={1}
                inputMode="numeric"
                className={control}
              />
            </Field>
            <Field label="Material" htmlFor={ids.material}>
              <Select id={ids.material} name="material">
                {/* "Not sure — advise me" is a real answer (please advise), so it's sent like the others. */}
                {quote.project.materials.map((material) => (
                  <option key={material} value={material}>
                    {material}
                  </option>
                ))}
              </Select>
            </Field>
          </div>
          <Field label={quote.project.detailsLabel} htmlFor={ids.details}>
            <textarea
              id={ids.details}
              name="details"
              rows={5}
              placeholder={quote.project.detailsPlaceholder}
              className={`${controlBase} resize-y px-4 py-3 leading-snug`}
            />
          </Field>
        </FormSection>

        <FormSection number={4} title={quote.contact.heading}>
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={
                <>
                  Name <span className="text-muted">(Required)</span>
                </>
              }
              htmlFor={ids.name}
              error={errors.name}
              errorId={`${ids.name}-error`}
            >
              <input
                id={ids.name}
                type="text"
                name="name"
                required
                autoComplete="name"
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? `${ids.name}-error` : undefined}
                onChange={() =>
                  errors.name &&
                  setErrors((current) => ({ ...current, name: undefined }))
                }
                className={control}
              />
            </Field>
            <Field
              label={
                <>
                  Email <span className="text-muted">(Required)</span>
                </>
              }
              htmlFor={ids.email}
              error={errors.email}
              errorId={`${ids.email}-error`}
            >
              <input
                id={ids.email}
                type="email"
                name="email"
                required
                autoComplete="email"
                aria-invalid={Boolean(errors.email)}
                aria-describedby={
                  errors.email ? `${ids.email}-error` : undefined
                }
                onChange={() =>
                  errors.email &&
                  setErrors((current) => ({ ...current, email: undefined }))
                }
                className={control}
              />
            </Field>
            <Field label={<>Company{optionalTag}</>} htmlFor={ids.company}>
              <input
                id={ids.company}
                type="text"
                name="company"
                autoComplete="organization"
                className={control}
              />
            </Field>
            <Field label={<>Phone{optionalTag}</>} htmlFor={ids.phone}>
              <input
                id={ids.phone}
                type="tel"
                name="phone"
                autoComplete="tel"
                className={control}
              />
            </Field>
          </div>
        </FormSection>

        <div className="flex flex-col items-start gap-5 border-t border-line pt-8">
          <button
            type="submit"
            disabled={uploading || sending}
            className="group inline-flex h-12 items-center gap-2 rounded-[8px] bg-ink pr-4 pl-6 text-[15px] text-navy transition-opacity duration-300 hover:opacity-85 disabled:cursor-wait disabled:opacity-70"
          >
            {uploading ? `Uploading files… ${overallProgress}%` : sending ? "Sending…" : quote.submit}
            <ArrowRight
              size={18}
              strokeWidth={1.5}
              className="transition-transform duration-500 ease-brand group-hover:translate-x-1"
            />
          </button>
          {submitError && (
            <p role="alert" className="flex items-start gap-2 text-[14px]">
              <CircleAlert size={16} strokeWidth={1.5} className="mt-0.5 flex-none text-accent" aria-hidden="true" />
              <span>{submitError}</span>
            </p>
          )}
          <div className="flex flex-col gap-1 text-[14px] leading-snug text-ink/70">
            {quote.notes.map((note) => (
              <p key={note}>{note}</p>
            ))}
          </div>
        </div>
      </form>
    </div>
  );
}
