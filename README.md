<h1 align="center">ForForms</h1>

<p align="center"><strong>Better questions. Clearer answers.</strong></p>

<p align="center">
  Create a form, share a public link, and review submissions in your private workspace.
</p>

<p align="center">
  <a href="https://forforms-seven.vercel.app/"><strong>Open live demo ↗</strong></a>
  · <a href="#tech-stack">Tech stack</a>
  · <a href="#architecture">Architecture</a>
  · <a href="#run-locally">Run locally</a>
</p>

<p align="center">
  <a href="https://forforms-seven.vercel.app/">
    <img src="./landing-page.png" alt="ForForms landing page showing an event feedback form and a response confirmation" width="100%">
  </a>
</p>

---

## Try it

**Explore without an account.** Open the [interactive walkthrough](https://forforms-seven.vercel.app/#build), edit the sample form, and submit a fictional answer in the public preview. Watch it appear in the response panel. The walkthrough keeps sample data in your browser for that visit.

**Create a shareable form.** [Create an account](https://forforms-seven.vercel.app/signup), then follow the same flow in your workspace.

| Step | What to do |
| --- | --- |
| **Build** | Go to **Forms → New form** and add a question. |
| **Share** | Choose **Open public form** and share the URL. Anyone with the link can respond without an account. |
| **Review** | Open **Responses** in your private workspace to see what was submitted. |

## Tech stack

| Layer | Technologies | What they handle |
| --- | --- | --- |
| Web | **Next.js App Router, React, TypeScript** | Landing page, interactive walkthrough, workspace, and public forms |
| UI | **Tailwind CSS, shadcn/ui, Radix UI** | Styling and interface components |
| API | **Express, tRPC, Zod** | HTTP server, typed procedures, and input validation |
| API documentation | **OpenAPI, Scalar** | API reference and interactive docs |
| Data | **PostgreSQL 15, Drizzle ORM** | Persistence, schema definitions, and checked-in SQL migrations |
| Tooling and hosting | **pnpm, Docker Compose, Vercel** | Workspace dependencies, local PostgreSQL, and the hosted web demo |

## Architecture

```mermaid
flowchart TD
    owner["Form owner"] --> workspace["Private workspace"]
    respondent["Respondent"] --> publicForm["Public form"]
    workspace -->|Signed-in requests| api["Express API"]
    publicForm -->|Account-free submissions| api
    api --> services["Validation and form services"]
    services --> db["PostgreSQL"]
```

| Repository path | Responsibility |
| --- | --- |
| [`apps/web`](apps/web) | Landing page, auth screens, private workspace, and public form pages |
| [`apps/api`](apps/api) | API entry point with tRPC, OpenAPI, interactive documentation, and a health endpoint |
| [`packages/trpc`](packages/trpc) · [`packages/services`](packages/services) | Shared procedures and validation contracts, account and session handling, and form operations |
| [`packages/database`](packages/database) | Database models and SQL migrations |

### Engineering decisions

- **Public forms, private responses.** Respondents can submit with a link. The API checks form ownership before allowing form management or access to responses.
- **Validation against the current form.** The server checks incoming answers against the form definition it has at submission time.
- **Sessions that can be revoked.** Account passwords are hashed with scrypt. Sessions use HttpOnly cookies, and signing out revokes the session on the server.

> **Demo data.** Use fictional data in portfolio demos. A masked field hides characters while typing, and its answers are stored and visible to the form owner. Avoid collecting credentials or other sensitive information through forms.

### API endpoints

| Path | Purpose |
| --- | --- |
| `/trpc` | Typed procedures used by the web app |
| `/api` | OpenAPI-backed HTTP endpoints |
| `/docs` | Interactive API documentation |
| `/health` | HTTP process health check |

## Run locally

Use **Node.js 20.9+**, **pnpm 9**, and **Docker with Compose**. Run all commands from the repository root. On Windows PowerShell, use `pnpm.cmd` in place of `pnpm`.

### 1. Install dependencies and start PostgreSQL

```sh
pnpm install --frozen-lockfile
docker compose up -d postgresdb
docker compose exec -T postgresdb pg_isready
```

Wait for PostgreSQL to report that it is accepting connections.

### 2. Configure the environment

Copy [`.env.example`](.env.example) to `.env`. Set `DATABASE_URL` using the database name and credentials in [`docker-compose.yml`](docker-compose.yml), with host `127.0.0.1` and port `5433`.

Generate a secret and paste the output into `JWT_SECRET` in your local `.env`.

```sh
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"
```

### 3. Apply migrations and start the app

```sh
pnpm db:migrate
pnpm dev:local
```

| Open | URL |
| --- | --- |
| ForForms | [localhost:3000](http://localhost:3000) |
| Interactive API docs | [localhost:8000/docs](http://localhost:8000/docs) |
| API health check | [localhost:8000/health](http://localhost:8000/health) |

Use `localhost` for both browser-facing origins so cookie and origin settings match.

## Verify a release

```sh
pnpm lint
pnpm check-types
pnpm build
pnpm --filter @repo/api test:auth
```

The auth suite uses Docker to run the built API against a disposable PostgreSQL database. It applies the Drizzle migrations and checks authentication, session revocation, form ownership, public submission validation, and password hashing limits.

**Browser smoke test.** Create a form, open its public link in a private browsing window, and submit a fictional answer. Verify the answer appears in **Responses** in the owner's workspace. Sign out and back in to check session handling.

## Deploy

Run the web app and API on the **same HTTPS site**, for example `forms.example.com` and `api.example.com`. Production session cookies use `Secure` and `SameSite=Strict`.

| Where | Variable | Value |
| --- | --- | --- |
| API runtime | `DATABASE_URL` | Connection string for your hosted PostgreSQL database |
| API runtime | `JWT_SECRET` | A strong, randomly generated server-side secret |
| API runtime | `WEB_ORIGIN` | Exact web origin, such as `https://forms.example.com` |
| API runtime | `BASE_URL` | API origin, such as `https://api.example.com` |
| API runtime | `NODE_ENV` | `production` |
| Web build | `NEXT_PUBLIC_API_URL` | Public tRPC endpoint, such as `https://api.example.com/trpc` |

Keep the database credentials and signing secret in the API environment and use the API port assigned by your host.

1. **Migrate.** Run `pnpm db:migrate` before serving traffic. If the host injects environment variables directly, run `pnpm --filter @repo/database db:migrate`.
2. **Build and start.** Set `NEXT_PUBLIC_API_URL` before the web build. Run each service's commands from the workspace root.

   | Service | Build | Start |
   | --- | --- | --- |
   | Web | `pnpm --filter web build` | `pnpm --filter web start` |
   | API | `pnpm --filter @repo/api build` | `pnpm --filter @repo/api start` |

3. **Verify.** Check `/health` to confirm the HTTP process is up. Read a known form at `/api/form/getForm?formId=<uuid>` to verify database access. Repeat the browser smoke test on the deployed HTTPS origins.

## Attribution

See [third-party notices and provenance](THIRD_PARTY_NOTICES.md) for included license terms and the current status of the original source permissions.
