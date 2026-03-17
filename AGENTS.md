# AGENTS.md

## Cursor Cloud specific instructions

### Product overview

Single Next.js 15 application serving two products:

- **Cursor Curious blog** — markdown-powered dev blog at `/`
- **Presenter Docs** — Cursor demo documentation at `/presenter-docs`

### Key commands

See `package.json` `scripts` for the full list. Highlights:

| Task         | Command                           |
| ------------ | --------------------------------- |
| Dev server   | `pnpm dev` (port 3000, Turbopack) |
| Lint         | `pnpm lint`                       |
| Type-check   | `pnpm type-check`                 |
| Format check | `pnpm format:check`               |
| Build        | `pnpm build`                      |

### Caveats

- **No automated test suite exists** — there are no unit/integration test scripts. Validation relies on `pnpm lint`, `pnpm type-check`, and manual browser testing.
- **PostgreSQL and Vercel KV are optional** — analytics (`/api/analytics/*`) requires `DATABASE_URL`; visitor counter (`/api/stats`) requires Vercel KV env vars. The blog and docs work fully without them.
- **Blog comments** — when `DATABASE_URL` is set, run `pnpm exec prisma db push` (or apply migrations) so `User`, `Post`, and `Comment` tables exist. Demo sign-in uses a signed cookie; set `COMMENTS_SESSION_SECRET` (or `AUTH_SECRET`) in production instead of the dev default.
- **`prisma generate` runs automatically** via the `postinstall` hook. If you see Prisma client errors after installing dependencies, run `npx prisma generate` manually.
- **No `.env` file is required for basic dev** — the app starts and serves content without any environment variables.
