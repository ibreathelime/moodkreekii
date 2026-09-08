import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy: Moodkreek" },
      {
        name: "description",
        content:
          "How Moodkreek collects, stores and uses your account details, uploaded images and connected Pinterest data.",
      },
      { property: "og:title", content: "Privacy Policy: Moodkreek" },
      {
        property: "og:description",
        content:
          "How Moodkreek collects, stores and uses your account details, uploaded images and connected Pinterest data.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: PrivacyPage,
});

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="font-display text-lg font-semibold tracking-tight">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  );
}

function PrivacyPage() {
  return (
    <main className="min-h-screen bg-background px-6 py-16 font-sans text-foreground">
      <div className="mx-auto max-w-2xl space-y-10">
        <header className="space-y-3">
          <Link to="/" className="text-xs font-medium text-muted-foreground hover:text-foreground">
            ← Back to Moodkreek
          </Link>
          <h1 className="font-display text-3xl font-semibold tracking-tight sm:text-4xl">
            Privacy Policy
          </h1>
          <p className="text-sm text-muted-foreground">
            This policy explains what Moodkreek stores when you create moodboards. It reflects the
            app owner's own commitments.
          </p>
        </header>

        <Section title="Information we collect">
          <p>
            <strong>Account details.</strong> When you sign up we store your email address and, if
            you provide them, your display name and role.
          </p>
          <p>
            <strong>Board content.</strong> Moodboard names, descriptions, collaborator names,
            layout settings, per-image notes and the images you upload.
          </p>
          <p>
            <strong>Connected services.</strong> If you connect Pinterest, we import the boards and
            images you explicitly choose. We do not post on your behalf.
          </p>
        </Section>

        <Section title="How we use it">
          <p>
            Your data is used only to run the product: authenticating you, saving and reloading your
            boards, and generating exports and thumbnails. We do not sell your data or use it for
            advertising.
          </p>
        </Section>

        <Section title="Third-party API data and scope">
          <p>
            When you connect a third-party service, such as Pinterest, Moodkreek requests and
            processes only the boards and image assets you explicitly select for import. We do not
            access, scan, or process unselected private data, boards, messages, contacts, or other
            account details.
          </p>
          <p>
            Imported content is used to create and maintain your Moodkreek moodboards. We do not
            post content to connected services or use imported content for advertising, profiling,
            or unrelated purposes.
          </p>
        </Section>

        <Section title="Image caching and media storage">
          <p>
            Images you upload directly to Moodkreek are copied to a private, user-scoped storage
            bucket. Imported third-party images are retained only as source URLs and related
            metadata pointing to the original service. Moodkreek does not download or copy those
            images into its storage bucket.
          </p>
          <p>
            Moodkreek-stored assets are processed only to support canvas composition, thumbnail
            generation, and moodboard exports. We do not use these assets for any unrelated purpose.
          </p>
        </Section>

        <Section title="Authentication tokens and permissions">
          <p>
            When you connect a third-party account, OAuth or other authentication tokens are
            encrypted at rest and stored securely. We use them only to perform actions you initiate,
            such as listing the permitted boards and importing the boards and assets you select.
          </p>
          <p>
            Tokens are never used to post content, alter account settings, or access data that you
            have not approved. Disconnecting a third-party account revokes Moodkreek's API access
            and immediately purges the associated access tokens from our systems.
          </p>
        </Section>

        <Section title="Third-party platform terms">
          <p>
            Your use of imported media remains subject to the privacy policy, terms of service,
            developer terms, and usage guidelines of the service that supplied it, including the
            Pinterest Terms of Service and Pinterest Developer Guidelines where applicable. You
            are responsible for having the right to use and import content from those services.
          </p>
        </Section>

        <Section title="Storage and access">
          <p>
            Boards and uploaded images are stored in our managed backend. Images live in a private
            bucket scoped to your user account and are served through short-lived signed links.
            Access rules restrict every board and file to the account that created it.
          </p>
        </Section>

        <Section title="Retention and deletion">
          <p>
            Boards and assets are kept until you delete them. Deleting a board removes its stored
            record; removing an asset removes it from your library and from any board using it. To
            delete your account and all associated content, contact us using the address below.
          </p>
        </Section>

        <Section title="Your choices">
          <p>
            You can edit or delete your boards at any time, disconnect Pinterest, and request a copy
            or deletion of your data.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Questions about this policy or your data? Reach the app owner through the contact
            details published with this deployment.
          </p>
        </Section>
      </div>
    </main>
  );
}
