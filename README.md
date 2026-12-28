# ForgeSpace

Your project's brain: turn software ideas into clear plans, move their tasks across a board, and ask questions about your
PDFs with answers that name the page. Free for everyone; users bring their own AI key.

**Live:** https://forgespaceai.vercel.app

[![Moving preview of the launch video: a city grows out of a drawing, the AI writes a plan, a task card moves across the board, a question about a PDF is answered with the page, and the background changes](docs/media/launch-video-preview.webp)](https://forgespaceai.vercel.app/launch-video.mp4)

**[▶ Watch the launch video](https://forgespaceai.vercel.app/launch-video.mp4)** (one minute, with captions and music)

## Run it on your computer

```powershell
npm install
Copy-Item .env.example .env.local   # first time only: then fill in the values, the file explains each one
npm run dev
```

Then open http://localhost:3000.

## Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | Starts the app locally and reloads when you save a file |
| `npm run build` | Builds the production version (Vercel runs this on every deploy) |
| `npm run lint` | Checks the code for common mistakes |
| `npm test` | Runs the small automated tests, including the data-isolation test |
| `npm run test:browser` | Builds the site and clicks through it in Edge or Chrome, with pretend services |

## Docs

Start at [docs/README.md](docs/README.md). The project plan and status are in
[docs/00-project/project-plan.md](docs/00-project/project-plan.md).
