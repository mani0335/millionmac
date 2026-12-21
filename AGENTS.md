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

## MILLIONmac architecture
- The product is the Expo phone app in `expo/`; the web app at the root only serves its API (`src/routes/api/public/`) on Lovable Cloud. Why: the user asked for an iPhone and Android app.
- Productivity formulas live in `src/lib/productivity.ts` as pure functions with tests in `src/test/`, and are computed on the server from stored logs. Why: one transparent source for every score.
- The phone sends its local calendar date with each day request. Why: "today" must follow the person's timezone.
- Nutrition estimates live in `src/lib/nutrition.ts` beside the productivity formulas, with the same rule. Food values are stored per 100 g from their source and scaled on the server. Why: no figure is ever made up on the phone.
- Pictures the phone shows for reference data ship inside the app (`expo/assets/`, mapped by a stable key the API returns). Why: the phone cannot load Lovable asset links, and public storage is blocked in this workspace.
- Workout figures (volume, best set, one-rep estimate, week) live in `src/lib/workout.ts` with the same rule; records the phone creates carry a phone-made id and are saved with an ignore-duplicates upsert. Why: a retry after a lost answer must not double a set, workout or glass of water.
