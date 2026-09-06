# Shelf Spin

Pick a random book from a public Goodreads **Want to Read** shelf.

## Quick start

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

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

## How it works

Fetches the Want to Read shelf live from Goodreads RSS, then picks a random book with a shuffle animation.
