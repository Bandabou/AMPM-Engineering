"use client";

import { useEffect, useRef, type RefObject } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, X } from "lucide-react";
import { contact } from "@/content/contact";
import { contactCta, navLinks } from "@/content/home";
import { RollText } from "./button-motion";
import { CopyEmail } from "./copy-email";
import { Wordmark, wordmarkText } from "./wordmark";

const links = [{ label: "Home", href: "/" }, ...navLinks];

// Each piece slides up into place a beat after the one above it.
function stagger(open: boolean, step: number) {
  return {
    className: `transition-[translate,opacity] duration-700 ease-brand motion-reduce:transition-none ${
      open ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
    }`,
    style: { transitionDelay: open ? `${140 + step * 70}ms` : "0ms" },
  };
}

/* Full-screen menu for phones and tablets: frosted glass over the page, large links, contact at the bottom.
   The top row mirrors the navbar exactly, so the logo stays put and the menu icon turns into the close button. */
export function MobileMenu({
  id,
  open,
  onClose,
  returnFocusTo,
}: {
  id: string;
  open: boolean;
  onClose: () => void;
  returnFocusTo: RefObject<HTMLButtonElement | null>;
}) {
  const pathname = usePathname();
  const closeRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(false);

  // While open: the page behind can't scroll, focus moves into the menu, and it closes on wide screens.
  useEffect(() => {
    if (open) {
      wasOpen.current = true;
      const root = document.documentElement;
      const previous = root.style.overflow;
      root.style.overflow = "hidden";
      // A frame later: the overlay has to be visible before it can take focus.
      const focusFrame = requestAnimationFrame(() => closeRef.current?.focus());
      const wide = window.matchMedia("(min-width: 1024px)");
      const onWide = () => wide.matches && onClose();
      wide.addEventListener("change", onWide);
      return () => {
        cancelAnimationFrame(focusFrame);
        root.style.overflow = previous;
        wide.removeEventListener("change", onWide);
      };
    }
    if (wasOpen.current) {
      wasOpen.current = false;
      returnFocusTo.current?.focus();
    }
  }, [open, onClose, returnFocusTo]);

  return (
    <div
      id={id}
      role="dialog"
      aria-modal="true"
      aria-label="Menu"
      inert={!open}
      // Visible at once when opening (so focus can move in), hidden only after the fade when closing.
      className={`menu-glass pointer-events-auto fixed inset-0 z-50 flex flex-col overflow-y-auto duration-500 ease-brand motion-reduce:transition-none lg:hidden ${
        open ? "visible opacity-100 transition-opacity" : "invisible opacity-0 transition-[opacity,visibility]"
      }`}
    >
      <div className="mx-5 mt-5 flex h-16 shrink-0 items-center justify-between gap-6 pr-2 pl-5 md:mx-7 md:mt-7">
        <Link href="/" onClick={onClose} aria-label="AMPM Engineering, home" className={wordmarkText}>
          <Wordmark gradientId="menu-logo-gradient" />
        </Link>
        <button
          ref={closeRef}
          type="button"
          aria-label="Close menu"
          onClick={onClose}
          className="grid size-11 place-items-center rounded-full transition-colors duration-300 hover:bg-navy/8"
        >
          <X size={22} strokeWidth={1.5} />
        </button>
      </div>

      <nav aria-label="Mobile" className="mt-10 px-10 md:mt-16 md:px-12">
        <ul>
          {links.map((link, index) => {
            const current = link.href === pathname;
            const { className, style } = stagger(open, index);
            return (
              <li key={link.label} style={style} className={`border-b border-navy/12 ${className}`}>
                <Link
                  href={link.href}
                  onClick={onClose}
                  aria-current={current ? "page" : undefined}
                  className="group flex items-center justify-between py-6 text-[clamp(34px,9vw,52px)] leading-none tracking-[-0.03em] text-navy"
                >
                  {link.label}
                  <ArrowRight
                    size={30}
                    strokeWidth={1.25}
                    aria-hidden="true"
                    className="flex-none transition-transform duration-500 ease-brand group-hover:translate-x-1.5"
                  />
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <div className="mt-auto px-10 pt-12 pb-10 md:px-12 md:pb-14">
        <div {...stagger(open, links.length)}>
          <Link
            href={contactCta.href}
            onClick={onClose}
            className="group inline-flex transition-[scale] duration-500 ease-brand active:scale-[0.98]"
          >
            <span className="inline-flex h-12 items-center rounded-full bg-[linear-gradient(90deg,var(--color-brand-deep),var(--color-brand))] px-7 text-bg">
              <RollText>{contactCta.label}</RollText>
            </span>
          </Link>
        </div>
        <div {...stagger(open, links.length + 1)}>
          <div className="mt-8 flex flex-col gap-2 text-[16px] text-navy">
            <CopyEmail email={contact.email} />
            <a href={contact.phone.href} className="nav-underline self-start">
              {contact.phone.display}
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
