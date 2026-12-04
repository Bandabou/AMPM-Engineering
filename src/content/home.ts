import type { HeroDrawingName } from "@/components/hero-drawings";

export const brandName = "AMPM Engineering";

export const navLinks = [
  { label: "Services", href: "/#services" },
  { label: "About", href: "/about" },
];

export const quoteCta = { label: "Request a Quote", href: "/quote" };
// The navbar's button. There is no separate contact page yet, so it opens the quote form.
export const contactCta = { label: "Contact", href: "/quote" };
export const servicesCta = { label: "Our Services", href: "#services" };
export const aboutCta = { label: "About Us", href: "/about" };

// Exact client copy from the homepage brief: do not reword.
export const hero = {
  // Split only so each part can animate in. Together they read as the exact client copy.
  // The client's motto, shown small above the headline. Their wording, without the full stop a label doesn't need.
  motto: "Additive and Precise, Day and Night",
  headlineLines: ["From idea to", "finished part."],
  // The same words in three lines, for phones: shorter lines let the headline be larger there.
  headlineLinesPhone: ["From idea", "to finished", "part."],
  // Client copy. One entry per line: the break is forced from lg up; smaller screens wrap naturally.
  subheadingLines: ["AMPM Engineering is a team of aeronautical engineers", "who design, prepare and 3D print your parts in-house."],
};

// Step titles and one-liners: exact client copy. PLACEHOLDER IMAGERY: swap for company photography when supplied.
export const processStages: { id: HeroDrawingName; label: string; summary: string; alt: string }[] = [
  {
    id: "consult",
    label: "Analyse & consult",
    summary: "We review your idea or file and advise on the best approach.",
    alt: "A sketch of a 20-tooth gear on a sheet, under a magnifying glass, next to a ticked checklist",
  },
  {
    id: "design",
    label: "Design & file repair",
    summary: "We design your part or fix files that aren’t print-ready.",
    alt: "Technical drawing of a gear with its diameter; part of its triangle mesh is marked as repaired",
  },
  {
    id: "prepare",
    label: "Print preparation",
    summary: "We optimise orientation, supports and settings for the best result.",
    alt: "A bracket standing upright would need support material under its shelf, so it is rotated 90° onto its back, where it prints without supports, with 0.2 mm layers and 20% honeycomb infill.",
  },
  {
    id: "print",
    label: "3D printing",
    summary: "Printed in-house, from small detailed parts to large parts in one piece.",
    alt: "Drawing of a 3D printer building a large gear layer by layer, next to a small finished gear",
  },
  {
    id: "finish",
    label: "Post-processing & assembly",
    summary: "Sanding, painting and assembly, delivered ready to use.",
    alt: "A raw 3D-printed dome with visible layer lines being sanded smooth with a sanding block, next to the same dome finished: smooth and painted blue.",
  },
];

export const services = {
  eyebrow: "What we do",
  statement: {
    lead: `${brandName} helps businesses `,
    highlight: "turn ideas into functional components",
    rest: ".",
  },
  // PLACEHOLDER: point at the full Services page once it exists.
  allServices: { label: "View all services", href: "#" },
};
