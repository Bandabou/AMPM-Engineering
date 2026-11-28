"use client";

import { useEffect, useState, type ReactNode } from "react";
import { contact } from "@/content/contact";
import { CopyEmail } from "./copy-email";

const label = "pt-1 font-mono text-[11px] tracking-[0.08em] text-muted uppercase";
const row = "grid grid-cols-[72px_1fr] gap-3 py-4 sm:grid-cols-[84px_1fr] sm:gap-4";

// Past this much scroll the card folds down to its heading and email, so it doesn't compete with the form.
const FOLD_AFTER = 80;
// Only where the card is pinned beside the form; phones and tablets keep the full card.
const PINNED = "(min-width: 1024px)";

/* Folds its content away by animating the row height to 0 and fading it out. inert keeps the hidden
   links out of the tab order and away from screen readers while folded. */
function Fold({ folded, children }: { folded: boolean; children: ReactNode }) {
  return (
    <div
      inert={folded}
      className={`grid transition-[grid-template-rows,opacity] duration-500 ease-brand motion-reduce:transition-none ${
        folded ? "grid-rows-[0fr] opacity-0" : "grid-rows-[1fr] opacity-100"
      }`}
    >
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

export function ContactCard() {
  const [scrolled, setScrolled] = useState(false);
  // Hovering or tabbing into the folded card opens it again, so phone and address stay one move away.
  const [opened, setOpened] = useState(false);
  const folded = scrolled && !opened;

  useEffect(() => {
    const pinned = window.matchMedia(PINNED);
    const update = () => setScrolled(pinned.matches && window.scrollY > FOLD_AFTER);
    update();
    window.addEventListener("scroll", update, { passive: true });
    pinned.addEventListener("change", update);
    return () => {
      window.removeEventListener("scroll", update);
      pinned.removeEventListener("change", update);
    };
  }, []);

  return (
    <section
      aria-labelledby="contact-heading"
      onMouseEnter={() => setOpened(true)}
      onMouseLeave={() => setOpened(false)}
      onFocus={() => setOpened(true)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpened(false);
      }}
      className={`max-w-[30rem] rounded-lg bg-surface px-6 transition-[padding] duration-500 ease-brand motion-reduce:transition-none md:px-8 ${
        folded ? "pt-5 pb-1" : "py-6 md:py-8"
      }`}
    >
      {/* The heading and the email stay when folded; the rest folds away. */}
      <h2 id="contact-heading" className="text-[clamp(22px,1.9vw,26px)] leading-tight tracking-[-0.015em] text-navy">
        {contact.heading}
      </h2>
      <Fold folded={folded}>
        <p className="mt-2 text-[16px] leading-snug text-ink/65">{contact.intro}</p>
        <div className="mt-6 border-t border-line" />
      </Fold>

      <dl className="text-[16px]">
        <div className={row}>
          <dt className={label}>Email</dt>
          <dd>
            <CopyEmail email={contact.email} className="text-navy" />
          </dd>
        </div>
      </dl>

      <Fold folded={folded}>
        <dl className="divide-y divide-line border-t border-line text-[16px]">
          <div className={row}>
            <dt className={label}>Phone</dt>
            <dd>
              <a href={contact.phone.href} className="nav-underline text-navy">
                {contact.phone.display}
              </a>
            </dd>
          </div>
          <div className={row}>
            <dt className={label}>Address</dt>
            <dd className="text-ink/80">
              {contact.address.map((line) => (
                <span key={line} className="block">
                  {line}
                </span>
              ))}
            </dd>
          </div>
          {contact.linkedin.href && (
            <div className={row}>
              <dt className={label}>LinkedIn</dt>
              <dd>
                <a href={contact.linkedin.href} className="nav-underline text-navy">
                  {contact.linkedin.label} →
                </a>
              </dd>
            </div>
          )}
        </dl>
      </Fold>
    </section>
  );
}
