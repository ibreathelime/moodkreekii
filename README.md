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

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://moodkreek.lovable.app

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/9733c7c6-83d7-4f65-8ff4-f663779a3743).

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
