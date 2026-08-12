import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/terms")({
  head: () => ({
    meta: [
      { title: "Terms of Service — Moodkreek" },
      {
        name: "description",
        content:
          "The rules for using Moodkreek: your account, the content you upload, acceptable use, exports and how the service may change.",
      },
      { property: "og:title", content: "Terms of Service — Moodkreek" },
      {
        property: "og:description",
        content:
          "The rules for using Moodkreek: your account, the content you upload, acceptable use, exports and how the service may change.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: TermsPage,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function TermsPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-16 font-sans text-foreground">
      <div className="mx-auto max-w-2xl space-y-10">
        <header className="space-y-3">
          <Link to="/" className="text-xs font-medium text-muted-foreground hover:text-foreground">
            ← Back to Moodkreek
          </Link>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Terms of Service
          </h1>
          <p className="text-sm text-muted-foreground">
            By creating an account or using Moodkreek you agree to these terms.
          </p>
        </header>

        <Section title="Your account">
          <p>
            You need an account to save boards. Keep your credentials secure — you are responsible
            for activity that happens under your account. You must be old enough to enter a binding
            agreement in your country.
          </p>
        </Section>

        <Section title="Your content">
          <p>
            You keep ownership of every image, note and board you upload. You grant Moodkreek only
            the permission needed to store, process and display that content back to you and to
            generate thumbnails and exports.
          </p>
          <p>
            Only upload content you have the right to use. Reference images pulled from third-party
            services remain subject to those services' own terms.
          </p>
        </Section>

        <Section title="Acceptable use">
          <p>
            Do not use Moodkreek to store or share unlawful, infringing, hateful or sexually
            exploitative material, to attack the service or other users, or to attempt to access
            boards that are not yours.
          </p>
          <p>Accounts that breach these rules may be suspended or removed.</p>
        </Section>

        <Section title="Exports">
          <p>
            Exported images and PDFs are generated in your browser from the board you composed. You
            are responsible for how you distribute them, including any licensing of the underlying
            images.
          </p>
        </Section>

        <Section title="Service availability">
          <p>
            Moodkreek is provided "as is", without warranties. Features may change, and boards can
            be affected by outages. Keep your own copies of anything critical by exporting it.
          </p>
        </Section>

        <Section title="Ending your use">
          <p>
            You can delete your boards at any time. If you want your account and stored files
            removed entirely, contact the app owner and the data will be deleted.
          </p>
        </Section>

        <Section title="Changes to these terms">
          <p>
            These terms may be updated as the app evolves. Continued use after an update means you
            accept the revised terms.
          </p>
        </Section>

        <footer className="border-t border-border pt-6 text-xs text-muted-foreground">
          <Link to="/privacy" className="hover:text-foreground">
            Privacy Policy
          </Link>
        </footer>
      </div>
    </main>
  );
}
