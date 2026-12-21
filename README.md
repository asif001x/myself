# Portfolio CMS on Vercel

Use **one Vercel project** for the React site and the Express API. The root build serves the portfolio at `/`, the editor at `/admin` and the MongoDB API at `/api`. The browser always uses its own domain, including preview and custom domains.

## 1. Prepare the database and credentials

The original upload contained credentials in an example file. Treat those values as exposed. Change the database user's password in Atlas, generate a new signing secret, and use a new admin password. If the old file was pushed to Git, remove it from tracked files and follow your provider's guidance on removing exposed secrets from history. The corrected archive contains placeholders only.

- In [MongoDB Atlas](https://cloud.mongodb.com/), create a dedicated database user with read and write access to the portfolio database. Use **Connect → Drivers** to copy its URI. Include the database name before the query string. Encode special characters in the username and password. The database login is separate from the website admin login.
- For **existing data**, confirm which database contains the `admins` and `portfolios` collections. A previous URI without a database name may have written to `test`. Use the actual database name to avoid starting with an empty portfolio. Back up the database before changing it.
- In **Network Access**, allow the outbound addresses used by Vercel Functions. A home IP alone covers local access only. Vercel uses dynamic outbound addresses by default. For a restricted IP access list, configure [Vercel Static IPs](https://vercel.com/docs/networking/static-ips) or a supported private connection and allow the assigned addresses. Avoid opening the database to the entire internet.

## 2. Import the whole project

1. Extract this archive. Commit the contents of the folder containing `vercel.json` to a Git repository. Keep private environment files out of Git.
2. Open [Vercel → New Project](https://vercel.com/new) and import that repository. For an existing project, change **Settings → Build and Deployment → Root Directory** to the folder containing `vercel.json`, `api/`, `backend/` and `frontend/`. Use `./` if those files are at the repository root. Selecting only `frontend/` excludes the backend.
3. Select the **Other** framework preset. Clear old build, install and output overrides. The included configuration runs `npm ci --include=dev` and `npm run build` on Node 24.x and serves `frontend/dist`. Leave the functions directory at the root.
4. In **Environment Variables**, add the following server-side settings to **Production**. Use a separate database and secrets for Preview if you enable it. Paste plain values without surrounding quotes.

| Variable | What to enter |
| --- | --- |
| `MONGO_URI` | The full Atlas URI, such as `mongodb+srv://USER:PASSWORD@CLUSTER.mongodb.net/portfolio_cms?retryWrites=true&w=majority` |
| `JWT_SECRET` | A new random secret of at least 32 characters. Use the generator below. |
| `ADMIN_EMAIL` | Your email for the first administrator account. |
| `ADMIN_PASSWORD` | A unique private password of 12–128 characters. |

Generate the signing secret locally with Node.js.

```sh
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

5. Remove an old `VITE_API_URL` or `CORS_ORIGIN` from this project. The combined build sets `/api` directly. Leave `PORT` and `TRUST_PROXY_HOPS` unset on Vercel. Never prefix a database URI, admin credential or signing key with `VITE_`.
6. Choose **Deploy**. After changing variables, make a new deployment. Saving a new value does not change existing deployments.

## 3. Check the deployed site

Open these paths on your deployed domain in this order.

| Path | Expected result |
| --- | --- |
| `/api/health` | HTTP 200 and `{"ok":true}` once MongoDB and the account are ready. The first request initializes missing data. |
| `/api/profile` | Portfolio JSON with a name and headline. |
| `/admin` | An empty sign-in form. Sign in, save an edit, then refresh the public page. |
| `/` | Public portfolio. Send a test contact message and verify it in **Admin → Inbox** from another browser. |

First-time setup inserts missing records only. New requests and deployments preserve saved content, the inbox and an existing account. After initial setup, you may remove `ADMIN_EMAIL` and `ADMIN_PASSWORD` from Vercel and redeploy. The sign-in uses the database account. Changing those variables alone **does not rotate an existing account**.

### Change an existing admin password

Install Node 24, run `npm ci` in the project root, then copy `backend/.env.example` to `backend/.env` locally. Fill in the correct database URI, new owner email and new password. Allow your current IP in Atlas for this operation. Run `npm run seed` once from the root. This command updates the owner and revokes old sessions while preserving saved portfolio content and messages. Keep the local file private. Remove any temporary network access afterward.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| `/api/health` returns HTML or 404 | Verify that the deployment includes the root `api/portfolio.js` and `vercel.json`. Remove any old SPA rewrite that sends `/api/*` to the home page. |
| `503 CONFIG_REQUIRED` | Inspect the function logs for missing setting names, check `MONGO_URI` and `JWT_SECRET`, remove stale CORS settings, then redeploy. |
| `503 OWNER_SETUP_REQUIRED` | The database has no owner. Set a valid admin email and password for this environment and redeploy. |
| `503 DATABASE_UNAVAILABLE` | Check Atlas cluster status, URI encoding, database user permissions, TLS and the IP access list. Inspect the function logs for the error class. |
| `401` on login | Check the existing owner account and the target database. Use the password rotation instructions above if needed. |
| Browser shows **Local demo** or requests `localhost:5000` | The wrong build is deployed. Use the root project, clear build overrides and redeploy. |
| Old demo edits are missing | Browser demo data is local. Export it from the original browser and origin, then import the backup in the server-backed editor. Export the current server data first. Import replaces the portfolio and inbox. |

The Vercel client checks for public changes once a minute while visible. It also refreshes on focus or reconnect. The inbox refreshes separately. The server stores messages in MongoDB and does not send email. Sign-in and contact rate limits use shared temporary MongoDB counters.

### Local full-stack development

Use Node 24 and run commands from the repository root. After making a private `backend/.env` with the values in its example, run the following.

```sh
npm ci
npm run seed
npm run dev
```

Use `http://localhost:5173` with the default API port 5000. Skip the seed step if the account is already initialized and you want to keep the existing password. To check the production client locally use `npm run build`. The server-backed Vercel build requires its API, so opening `index.html` from the filesystem will not work.


## Personalize before sharing

| Area | What to check |
| --- | --- |
| About & Profile | Replace “Your name” and hello@example.com. Verify availability, domain, location and social links. Editing the headline accepts plain text. The original wording has custom line breaks and gold emphasis. |
| MERN case study | Edit its title, overview and technologies under About & Profile. Clearing the title hides it. The interactive architecture covers the supplied MERN design. To change the service topology edit `frontend/src/components/ArchitectureDiagram.jsx` and the highlights in `Projects.jsx`. |
| Projects | All five supplied projects have original illustrative mockups. Only the ReissWear source link was confirmed. Add the relevant demo and repository URLs to show those links on cards. Choose the illustration and toggle the star to pin a project ahead of others. |
| Experience and education | The two project-based entries summarize the supplied projects. They are editable examples. Add actual roles, dates, and highlights. No employment dates or graduation dates were provided. |
| Blog posts | Five sample posts demonstrate the topic filters and reader. Edit or unpublish them. Select a topic, use Markdown or plain text, enter a reading time such as “3 min”, and optionally add an HTTPS cover image. The Published switch controls public visibility. |
| Articles & Journal | The supplied November 2026 title has a draft abstract and a neutral Manuscript badge. The date field uses the first day of that month as a placeholder. Confirm the real date, abstract, status, venue, PDF, DOI and external links before publication. Only month and year appear publicly. |
| Inbox | Send a test inquiry and check the unread count, message details and read toggle. Contact messages are stored in the CMS. Reply by email opens your own mail app. |

Use full HTTP or HTTPS links. For a DOI, enter the full https://doi.org/ URL. A missing link stays hidden. Empty data lists have an empty state. **Reset to default seed data** restores the bundled samples and clears messages after confirmation. A JSON backup can contain private messages and unpublished articles. Keep it outside the served files.

## Tests

Run `npm test` to test the browser code, the standalone Express API and the Vercel adapter. Run `npm run test:stack` to test the React data layer against Express and MongoDB. Integration tests start disposable MongoDB instances and use random credentials. They may download MongoDB 7.0.24 the first time. Set `MONGOMS_SYSTEM_BINARY` to a local `mongod` binary to skip this download.

## Further reading

- [Vercel Node.js Functions](https://vercel.com/docs/functions/runtimes/node-js) and [project configuration](https://vercel.com/docs/project-configuration/vercel-json)
- [Vercel environment variables](https://vercel.com/docs/environment-variables/managing-environment-variables)
- [MongoDB Atlas IP access lists](https://www.mongodb.com/docs/atlas/security/ip-access-list/) and [connection reuse](https://www.mongodb.com/docs/atlas/manage-connections-aws-lambda/)

## Source map

- `frontend/src/pages` holds the portfolio, article reader, journal, sign-in page and admin tabs.
- `frontend/src/components/three` contains the lazy-loaded React Three Fiber mesh, shaders and SVG/CSS fallback. Reduced motion, coarse pointers, smaller screens, data saver and limited WebGL support select the fallback. The pause control stops the animation.
- `frontend/src/features/api` connects RTK Query to the server or local adapter. `frontend/src/store` handles cache invalidation, storage events, server events and change checks. Fonts are packaged locally.
- `backend/src` separates configuration, schemas, routes, validation, controllers and middleware. Passwords use Argon2id. The admin session uses a short-lived bearer token in tab-scoped session storage.
- `frontend/src/data/seed.json` and `backend/src/seed.json` start identical. Keep their structures in sync when editing defaults. Make matching schema changes in both copies of `validators.js` and in the Mongoose model. 
