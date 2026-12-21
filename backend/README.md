# Portfolio API

For Vercel, follow the [root deployment guide](../README.md). The Vercel entry point uses this Express application without a persistent HTTP listener. The instructions below describe the optional standalone API.

## First run

Install Node.js 24 and make a MongoDB 7+ database available. Start at the project root.

```sh
npm ci
cd backend
cp .env.example .env
node -e "console.log(require('node:crypto').randomBytes(48).toString('base64url'))"
```

Put the generated value in `JWT_SECRET`. Set the remaining values in the local environment file or inject them through your hosting provider.

| Setting | Value |
| --- | --- |
| `PORT` | API port, default 5000 |
| `MONGO_URI` | Connection string including the database name, such as `mongodb://127.0.0.1:27017/portfolio_cms` |
| `CORS_ORIGIN` | Exact frontend origin, such as `http://localhost:5173`. Separate additional origins with commas. Omit URL paths and wildcards. |
| `JWT_SECRET` | Private random signing key with at least 32 characters |
| `ADMIN_EMAIL` | Owner sign-in address for the seed command |
| `ADMIN_PASSWORD` | Unique owner password of 12–128 characters for the seed command. Quote values containing a hash in the environment file. |
| `TRUST_PROXY_HOPS` | Defaults to 0. Set only when the service is reachable exclusively through a known number of trusted proxies. |

```sh
npm run seed
npm start
```

Use `npm run dev` for automatic restarts during development. Check `http://localhost:5000/api/health` for a JSON response with `ok` set to true. Configure the client with `VITE_API_URL=http://localhost:5000/api` and restart its development server or build it again.

### Credentials and deployment

- Seeding creates missing content and sets the owner credentials. Running it again preserves existing content and inbox messages, updates the credentials and revokes existing sessions. Use this to recover access or rotate a password. Keep it separate from the routine start command.
- The runtime needs only the database connection, signing key, allowed origins and optional port and proxy settings. Remove the two seed-only values from the runtime after setup. Store secrets outside the client, source repository and browser backups.
- Deploy with `npm ci --omit=dev` and `npm start` on a Node host that supports persistent connections. Use HTTPS, private database access with a dedicated database user, and encrypted backups. Set the published client origin in `CORS_ORIGIN` and its API URL in the frontend build.
- Passwords use Argon2id. Bearer tokens expire after two hours. Client logout discards the local token. Rotate the signing key and restart, or run the seed command, to invalidate all existing tokens early.
- Serve this app as one API process. Rate limits and the event stream are process-local. If you add replicas, use a shared rate-limit store and publish resource changes across instances. Configure the reverse proxy to stream `/api/events` without response buffering and allow an idle interval longer than the 20-second heartbeat. A process accepts up to 512 simultaneous event streams.
- The JSON export contains private inbox details and unpublished work. Store it securely and keep it out of public build directories. The export excludes login credentials. Import and reset each replace the entire portfolio and inbox. Export first and avoid concurrent edits while restoring.

## Data and request limits

The owner account is separate from the portfolio. Profile, projects, experience, education, posts, articles and messages each have their own embedded Mongoose schema. A single portfolio document permits atomic restores on standalone MongoDB. Ordinary writes use a revision check and retry concurrent changes. A persistent conflict returns HTTP 409.

| Limit | Amount |
| --- | --- |
| Portfolio including inbox, compact UTF-8 JSON | 4 MiB |
| Total portfolio threshold for new contact messages | 3.5 MiB, preserving 512 KiB for editing |
| Entries per public list | 300 |
| Inbox | 1,000 messages |
| Blog body and message length | 80,000 and 4,000 characters respectively |
| Uncompressed JSON request bodies | 4 KiB for login, 32 KiB for contact, 512 KiB for content edits, 6 MiB for an import before compact validation |
| Rate per client IP | 600 API requests per minute, 10 failed sign-ins and 8 contact attempts per 15 minutes |

Use remote HTTP or HTTPS links for media. When the inbox reaches a limit, export the data and remove older messages. Contact submissions are stored directly in the inbox. No email service is required.

## HTTP endpoints

All paths below start at `/api`. Use JSON request bodies and send `Authorization: Bearer <token>` for owner routes. Errors have a `message` field. Validation lives in [the Zod schemas](src/validators/validators.js). Use [the seed](src/seed.json) as a field reference. For ordinary writes omit the server-generated `id`.

| Request | Access | Result |
| --- | --- | --- |
| `GET /health` | Public | Database connection state |
| `GET /events` | Public | Server-sent events with a changed resource name or `all`. No message contents or inbox events are sent. |
| `POST /auth/login` | Public | Send `email` and `password` to receive `token` and `email` |
| `GET /auth/me` | Owner | Current account email |
| `GET /profile`, `PUT /profile` | Public read, owner write | Complete profile object |
| `GET /projects`, `/experience`, `/education`, `/blogs`, `/articles` | Public | Ordered lists, with drafts omitted |
| `GET /blogs?all=1` | Owner | All posts including drafts |
| `POST /{list}`, `PUT /{list}/{id}`, `DELETE /{list}/{id}` | Owner | Create, replace or remove one list item |
| `POST /messages` | Public | Save `name`, `email`, `subject` and `message` |
| `GET /messages` | Owner | Inbox, newest first |
| `PUT /messages/{id}`, `DELETE /messages/{id}` | Owner | Change the `read` boolean or delete the message |
| `GET /backup`, `PUT /backup` | Owner | Export or restore the full dataset |
| `POST /reset` | Owner | Restore the original seed and clear the inbox |

## Integration tests

Run `npm test` after installing development dependencies. The suite starts a disposable MongoDB process, binds an ephemeral HTTP port and uses generated test credentials. It ignores your application database and administrator configuration. On first use the test runner may download the MongoDB binary. Set `MONGOMS_SYSTEM_BINARY` to the absolute path of an installed `mongod` to use a local binary.

The tests cover configuration, CORS, owner authentication, public visibility, all CRUD flows, concurrent messages, backup recovery, rejected imports, storage headroom, password rotation and live change notifications.
