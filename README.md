# Moodkreek

Build a modern, minimalist web application for creating moodboards.

The application should have:

• A left sidebar that acts as an asset library.

• A large central canvas workspace.

• Users can upload images from their computer into the asset library.

• Images can be dragged from the asset library onto the canvas.

• Canvas items must support:

- click and drag movement

- corner resizing

- maintaining z-index

- absolute positioning

Add a right sidebar called "Project Info".

The Project Info panel should contain editable fields for:

- Moodboard Name

- Project Description

- Collaborators (plain text)

- Current User Name

- Current User Role

Add a top navigation bar containing:

- Save Board

- Export as Image

Export should use html2canvas and export ONLY the canvas area as a high quality PNG named after the Moodboard Name.

The interface should be clean, responsive and built using React, TypeScript, TailwindCSS and shadcn/ui.

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```

## Collaboration and account recovery

Apply the SQL migrations in `supabase/migrations` to enable board sharing. Board owners can add
collaborators by email and assign Viewer or Editor access. Invitees sign in (or create an account)
with that same email; this flow does not send an invitation email. Editors' changes are saved to the
shared board and synchronized to other open sessions. Saves use the board's last-updated timestamp
to avoid silently replacing a newer saved version.

### Apply the collaboration migration

The Supabase project reference is set in `supabase/config.toml`. From the repository root, install
and authenticate the Supabase CLI if needed, then link the project and inspect its migration state:

```sh
npx supabase login
npx supabase link --project-ref ofgdpuvkumopfpragqiv
npx supabase migration list --linked
npx supabase db push --dry-run --linked
```

Before applying anything, confirm the dry run proposes only the expected pending migration,
`20261212114000_board_collaboration.sql`. If it reports other pending migrations or a migration
history mismatch, stop and resolve that with the project owner rather than resetting or repairing
remote migration history. Once the dry run is correct, apply and verify:

```sh
npx supabase db push --linked
npx supabase migration list --linked
```

Do not run the migration SQL in the Dashboard SQL Editor as a substitute for this process; doing so
does not record it in Supabase's migration history.

Password reset links use the `/auth?mode=reset` route. Add the deployed site URL and this reset
redirect URL to the Supabase Auth URL allow list.

## Installable app

The app includes a web manifest and service worker. When deployed over HTTPS, browsers that support
installation can offer **Install app** or **Add to Home Screen**. The service worker caches static
app resources; authenticated board data is not cached for offline use.
