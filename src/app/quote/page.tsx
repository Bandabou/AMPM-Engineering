import type { Metadata } from "next";
import { ContactCard } from "@/components/contact-card";
import { QuoteForm } from "@/components/quote-form";
import { quote } from "@/content/quote";

export const metadata: Metadata = {
  title: "Request a Quote | AMPM Engineering",
  description: quote.intro,
};

export default function QuotePage() {
  return (
    <main id="main" className="page-shell pt-28 pb-24 md:pt-36 lg:pb-40">
      <div className="grid gap-12 px-1 lg:grid-cols-12 lg:gap-8 lg:px-8">
        {/* Just the contact card, its top level with the form panel's, staying in view while the form scrolls.
            The title and intro open the form panel. Very short windows scroll normally, so it's never cut off. */}
        <aside className="lg:col-span-5 lg:self-start lg:[@media(min-height:560px)]:sticky lg:[@media(min-height:560px)]:top-5">

          {/* Contact details in their own card: clearly visible next to the form without competing with it.
              Scrolling down folds it to its heading and email, pinned near the top of the window (the navbar scrolls away on this page); hover or scrolling back up opens it again.
              On phones it comes first, then the form: the navbar button that leads here says "Contact". */}
          <ContactCard />
        </aside>
        <div className="lg:col-span-7">
          <QuoteForm />
        </div>
      </div>
    </main>
  );
}
