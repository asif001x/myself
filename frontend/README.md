# Portfolio client

For Vercel, follow the [root setup](../README.md). Deploy the entire project. The root build selects `/api` automatically and keeps the full CMS behind `/admin`.

For a standalone browser demo, run `npm ci` and `npm run dev --workspace frontend` from the repository root using Node.js 24. The options below describe standalone client development.

- Leaving `VITE_API_URL` unset starts the browser demo with a prefilled sign-in. All edits and contact messages stay in this browser. Export JSON from Overview to back up local changes.
- For the server-backed app, copy `.env.example` to `.env`, set the API base URL and restart Vite. Sign in with the owner account created when seeding the API.
- Run `npm test` to check the browser adapter, cache, live updates and geometry. Use `npm run build` for a demo build or `npm run build:server` to require a configured API. Publish `dist` at the origin root with directory indexes enabled for `/admin`.
- Replace the sample identity, email, experience descriptions, posts, project URLs and manuscript metadata in the editor before a public release.
