# ForForms

ForForms is a full-stack form builder with an interactive product walkthrough. Build a form, share a public link, and review the responses in a private workspace.

## Try it

1. At `/`, try the interactive walkthrough. Its sample data stays in the browser for that visit.
2. Create an account, open **Forms**, and select **New form**. Add a question in the builder.
3. Use **Open public form** and share that URL. Respondents can submit without an account.
4. Return to **Responses** in the workspace to see what was submitted.

## Architecture

| Area                                                                       | Stack and responsibility                                                                                                      |
| -------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| [`apps/web`](apps/web)                                                     | Next.js App Router, React, and TypeScript. Landing page, auth screens, workspace, and public forms.                           |
| [`apps/api`](apps/api)                                                     | Express hosts tRPC at `/trpc` and the OpenAPI API at `/api`. Interactive docs are at `/docs`.                                 |
| [`packages/trpc`](packages/trpc), [`packages/services`](packages/services) | Shared procedures and Zod contracts, account and session handling, ownership checks, and validation against the current form. |
| [`packages/database`](packages/database)                                   | PostgreSQL 15 with Drizzle models and checked-in SQL migrations.                                                              |

Account passwords use scrypt. Sessions use HTTP-only cookies, with server-side revocation on logout. Form and response management requires ownership. A masked form field hides characters while typing, and its answers are still stored and visible to the form owner. Use fictional data in a portfolio demo and avoid collecting credentials or other sensitive information through forms.

## Run locally

Use Node.js 20.9 or newer, pnpm 9, and Docker with Compose. Run from the repository root. On Windows PowerShell, use `pnpm.cmd` in the commands below.

```sh
pnpm install --frozen-lockfile
docker compose up -d postgresdb
docker compose exec -T postgresdb pg_isready
```

Copy [`.env.example`](.env.example) to `.env`. For the bundled local database, use the database name and credentials in [`docker-compose.yml`](docker-compose.yml), with host `127.0.0.1` and port `5433`. Set `JWT_SECRET` to a randomly generated secret. You can generate one with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"` and paste it into your local `.env`.

```sh
pnpm db:migrate
pnpm dev:local
```

Open [ForForms](http://localhost:3000), [API docs](http://localhost:8000/docs), or the [health check](http://localhost:8000/health). Use `localhost` for both browser-facing URLs so the session cookie and origin settings match.

## Verify a release

```sh
pnpm lint
pnpm check-types
pnpm build
pnpm --filter @repo/api test:auth
```

The auth suite requires Docker and runs the built API against disposable PostgreSQL. It applies all Drizzle migrations and checks authentication, session revocation, form ownership, public submission validation, and password hashing limits. For a browser smoke test, follow **Try it**, open the public link in an isolated browser context, and confirm the response is visible to the owner. Sign out and back in to check session handling.

## Deploy

- Provision PostgreSQL and set `DATABASE_URL` and a strong `JWT_SECRET` in the API environment. Keep the database credentials and signing secret server-side. Apply `pnpm db:migrate` before serving traffic. When hosting supplies environment variables directly, run `pnpm --filter @repo/database db:migrate`.
- Host the web and API under the same HTTPS site, for example `forms.example.com` and `api.example.com`. Set `WEB_ORIGIN` to the exact web origin and `BASE_URL` to the API origin. Production cookies use `Secure` and `SameSite=Strict`. Set `NODE_ENV=production` and use the API port supplied by the host.
- Set `NEXT_PUBLIC_API_URL` at **web build time** to the public API URL ending in `/trpc`. From the workspace root, build the packages with `pnpm --filter web build` and `pnpm --filter @repo/api build`, then start them with `pnpm --filter web start` and `pnpm --filter @repo/api start`.
- Verify `/health`, a real database-backed form read at `/api/form/getForm?formId=<uuid>`, and the full browser flow on the deployed HTTPS origins. `/health` checks that the HTTP process is up.

## Attribution

See [third-party notices and provenance](THIRD_PARTY_NOTICES.md) for included
license terms and the current status of the original source permissions.
