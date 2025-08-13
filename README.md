# SynapseLink — Static MVP

This is a production-ready, indexable static MVP you can deploy in minutes.

## Features
- 💡 Post challenges (stored locally) and get AI-like heuristic matches
- 🔍 Full-text search on the client
- 📦 Export/Import JSON
- 📱 Installable PWA with offline support
- 🕷️ SEO ready: meta tags, OpenGraph, JSON-LD, manifest, robots.txt, sitemap.xml

## Quick Deploy (Vercel)
1. Create a new GitHub repo and add these files.
2. Connect the repo to Vercel (vercel.com/new).
3. Set the project as a Static Site. Build command: none. Output dir: `/`.
4. After deploy, update `robots.txt` and `sitemap.xml` with your real domain (`https://your-domain.com`). You can also search-replace `https://your-domain.com` across files.
5. Submit the site in Google Search Console and request indexing.

## Netlify
- Drag-and-drop the folder to app.netlify.com/drop or connect a repo.

## GitHub Pages
- Push to a repo and enable Pages on `main` branch, root.

## Optional Back End
For collaboration at global scale, add a simple API + DB (Supabase/Firebase) to store challenges and enable multi-user feeds. Replace localStorage calls in `app.js` with network requests.

## License
MIT
