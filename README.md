# StillPoint — Meditation App (Next.js) - Fixed Build

This repository is a corrected, deploy-ready Next.js (pages router) app configured with TailwindCSS.
It has had problematic / missing dependencies removed so it builds cleanly on Vercel.

## Deploy on Vercel (simple)
1. Create a GitHub repo and upload the contents of this folder (all files & folders at root).
2. Go to https://vercel.com/new and import your GitHub repo.
3. Click Deploy — Vercel will install dependencies and build automatically.

## Local (optional)
```bash
npm install
npm run dev
# open http://localhost:3000
```

## Notes
- All user data (journal, check-ins) stored in browser localStorage.
- This project uses emojis instead of an icon package to avoid icon export mismatches during build.
- If you want analytics, voiceovers, or a backend, I can add them next.
