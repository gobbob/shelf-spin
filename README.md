# Shelf Spin

Pick a random book from a public Goodreads **Want to Read** shelf.

## Quick start

```bash
cp .npmrc.example .npmrc   # Roku Artifactory — required locally
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

`package-lock.json` is gitignored. Local installs use Roku Artifactory; Vercel installs from public npm via `vercel.json`.

## Setup

1. Make the Goodreads profile **public** (Account Settings → Privacy)
2. Open the app and enter your user ID or profile URL on first visit — it's saved in your browser
3. Find the ID from the profile URL:  
   `https://www.goodreads.com/user/show/12345678-name` → `12345678`

Optional: set `GOODREADS_USER_ID` as a server default (overridden by the stored browser ID).

## Deploy to Vercel

```bash
npx vercel
```

No env vars required — users enter their ID on first visit.

## Spec Kit (brownfield)

This repo uses [GitHub Spec Kit](https://github.com/github/spec-kit) for spec-driven changes on top of the existing app.

**Installed**: `.specify/`, `.cursor/skills/speckit-*`, baseline spec in `specs/001-shelf-spin-baseline/`.

**Workflow** (in Cursor Agent):

1. `/speckit-constitution` — project principles (see `.specify/memory/constitution.md`)
2. `/speckit-specify` — new feature spec
3. `/speckit-plan` → `/speckit-tasks` → `/speckit-implement` → `/speckit-converge`

Re-init or upgrade CLI (optional):

```bash
python3 -m venv .venv-specify && .venv-specify/bin/pip install specify-cli
.venv-specify/bin/specify init --here --force --non-interactive --integration cursor-agent --ignore-agent-tools
```

Ideas not yet specced live in `BACKLOG.md`.

## How it works

Fetches the Want to Read shelf live from Goodreads RSS, then picks a random book with a shuffle animation.
