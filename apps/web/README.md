# ForForms Web

The landing page at `/` includes a guided walkthrough with a browser-only sample form. A sample response lasts until you reload or leave the page.

- `/login` and `/signup` provide account access.
- `/dashboard/forms` lists the signed-in user's forms.
- `/dashboard/forms/[id]` opens the builder, and its Responses tab shows submissions.
- `/form/[form_id]` is the public respondent view.

Run `pnpm.cmd dev:local` from the workspace root to start the web app and API on Windows. See the [repository README](../../README.md) for database setup and verification commands.
