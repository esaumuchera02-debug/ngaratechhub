<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

## Services
- Service detail content and the only allowed printing prices live in `src/lib/service-details.ts` (keyed by `SHOWCASE` names); why: one source for cards, the detail dialog, WhatsApp messages and tests in `src/test/service-details.test.ts`.
