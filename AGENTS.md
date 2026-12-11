# Repository Guidelines

## Purpose and Architecture

ForForms lets users create forms and review responses in a dashboard. Respondents open a public form link and submit without signing in. The pnpm/Turborepo workspace uses TypeScript, Next.js App Router, React, Express, tRPC, Zod, Drizzle, and PostgreSQL.

- `apps/web/app/` contains auth, dashboard, and public form routes. Reusable UI lives in `apps/web/components/ui/` (shadcn and Tailwind), API hooks in `apps/web/hooks/api/`, and static assets in `apps/web/public/`.
- `apps/api/src/` mounts tRPC at `/trpc` and OpenAPI routes at `/api`, with API docs at `/docs`. Procedures and their Zod input/output models live in `packages/trpc/server/routes/`. Business logic and queries live in `packages/services/`.
- `packages/database/models/` defines tables and enums. Export models through `packages/database/schema.ts` so Drizzle Kit can discover them. Generated migrations live in `packages/database/drizzle/`.

## Conventions and Constraints

- Format touched files with `pnpm exec prettier --write <paths>` (two spaces, double quotes, trailing commas). Use the web app's `~/` alias and existing tRPC hooks. Invalidate affected queries after mutations because the shared query client defaults to infinite stale time.
- Keep Zod contracts and OpenAPI metadata aligned with procedure changes. Use `authenticatedProcedure` for management and response access, and check form ownership against `ctx.user.id` server-side. Keep public form reads and submissions available without a session. Validate submitted field IDs and values against the target form on the server.
- Preserve field IDs in stored responses. The public form uses immutable field IDs for input registration, while submissions store `{ formFieldId, value }` pairs. Field ordering uses a decimal index that must be unique within each form.

## Local Development and Verification

- Use Node 20.9+ for Next.js 16 and pnpm 9. Run `pnpm install` and `docker compose up -d postgresdb` from the root. Set `DATABASE_URL` for PostgreSQL on port 5433 and `JWT_SECRET` in the root `.env`.
- Run `pnpm db:generate` after schema changes, review the SQL, and apply it locally with `pnpm db:migrate`.
- Run `pnpm dev:local` for web and API or `pnpm dev` to also start Drizzle Studio. Use `http://localhost:3000` for credentialed CORS. The API defaults to port 8000. If overriding `NEXT_PUBLIC_API_URL`, include `/trpc`.
- On Windows PowerShell, use `pnpm.cmd dev:local`. From the root, run `pnpm.cmd lint`, `pnpm.cmd check-types`, and `pnpm.cmd build`. These commands run without Turbo. Lint covers both apps, and type checking also covers the tRPC, services, database, and logger packages.
- To smoke-test the built API, run `pnpm.cmd exec dotenv -e .env -v NODE_ENV=production -- pnpm --filter @repo/api run start`. Check `/health` and a database-backed public form read. Use isolated Brave via Playwright for browser verification. Use disposable test data for smoke tests that write data.
