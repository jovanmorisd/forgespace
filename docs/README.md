# ForgeSpace Docs: Start Here

## How this folder is organized

```
docs/
├── README.md                 ← you are here
├── 00-project/               ← the whole project, kept up to date
│   ├── project-plan.md       ← what we're building, the phases, status
│   ├── tech-stack.md         ← every tool we use and why
│   ├── architecture.md       ← how the pieces connect (diagrams)
│   ├── decisions.md          ← every big decision, why, and what we gave up
│   ├── changelog.md          ← what changed and when
│   ├── runbook.md            ← what to do when something goes wrong
│   └── learning-progress.md  ← your learning checklist
├── media/                    ← the moving preview of the launch video, for the project's front page on GitHub (the video itself is in `public/`)
├── phase-01-setup/           ← written after Phase 1 is built
├── phase-02-google-sign-in/
├── phase-03-workspaces-projects/
├── phase-04-byok-key-vault/
├── phase-05-chat-and-usage/
├── phase-06-project-planner/
├── phase-07-edit-approve-board/
├── phase-08-knowledge-hub-upload/
├── phase-09-knowledge-hub-ask/
├── phase-10-launch/
├── phase-11-redesign/        ← after the MVP: the 3D home page and the new look
├── phase-12-email-sign-in/   ← sign in with email and password, forgot password
├── phase-13-polish/          ← menu bar, profile button, three dots, windows
├── phase-14-appearance/      ← living backgrounds, and everybody chooses their own
├── phase-15-see-the-code/    ← look through the code of GitHub repos, next to the plan
└── phase-16-desktop/         ← a dock like on a Mac, and every page is a window on your background
```

## What's inside every phase folder

| File | What it gives you |
|---|---|
| `README.md` | What was built, how to run it, and the checklist that proves it works |
| `learn.md` | The concepts behind the phase in plain words, **including the JavaScript/TypeScript you need for it** |
| `code-walkthrough.md` | Every file that was added or changed, explained piece by piece |
| `design.md` | Diagrams, database tables and API routes for this phase |
| `claude-code-prompt.md` | The exact prompt used to build it, so you learn how to instruct an AI coding agent |
| `quiz.md` | Code review notes, plus questions to test yourself (answers hidden until you click) |

## How to learn from a phase

1. Read `README.md` to see what you got.
2. Read `learn.md` slowly and try the small examples.
3. Open the code next to `code-walkthrough.md`.
4. Answer `quiz.md` without peeking, then check.
5. Tick the phase in `00-project/learning-progress.md`.

## Viewing diagrams

Diagrams are written in Mermaid. On GitHub they show up automatically. In VS Code, install the extension
**"Markdown Preview Mermaid Support"** and press `Ctrl+Shift+V` on any `.md` file.
