<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Teacher demo data
- Keep teacher/class/student records backend-shaped with string IDs and ISO dates; room, level and teacher notes are explicitly demo-only presentation fields.
- Keep teaching records and other portal mutations in the browser mock store; school branding, authentication, assessment creation, list/details and assessment lifecycle actions use the existing API client so the bearer token applies, never a new backend.
- Use class-access.ts for the teacher-visible projection and active roster, and recheck ownership inside attendance writes; direct page URLs must not expose other classes.
- Treat attendanceRecords as the canonical registers and derive the UI attendance map from them; only present/absent and same-UTC-day writes match the reference backend.
- Version the mock storage key when the persisted model changes, preventing incompatible old demo records from loading.
- Keep classes and assessments as Outlet layouts with their list screens in index routes, so detail and creation pages render rather than being hidden by list screens.

## CBT demo builder
- Keep question creation, movement and completeness checks in question-builder.ts, shared by the editor and submission validation so large papers follow one set of rules.
- Use answerIsCorrect for all automatic scoring and review indicators to handle accepted answer variations consistently.
- Keep unfinished mock papers as drafts and validate their questions/scheduling locally; backend assessment transitions send only the ID and empty JSON, leaving validation to the existing API.
- Create CBT papers through the existing API; upload attached images to Cloudinary using the unsigned preset before serializing imageUrl, keeping Files in component memory and private credentials out of browser code. This avoids sending temporary image references or duplicating the backend.

## Portal layout
- Keep the desktop sidebar spacer non-shrinking and SidebarInset min-w-0 with flex-1 rather than w-full, so content fits beside the open sidebar without page-wide horizontal scrolling.

## Portal session
- Keep the API auth session in session.ts separate from demo data; sign-out clears auth and bearer token but retains demo records and the last school slug.
- Resolve school branding through the slug API; submit schoolId with login credentials and validate the returned teacher role and school before creating a session.
