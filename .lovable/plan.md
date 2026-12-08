# Admin-only portfolio management

## Scope

- Keep `/` completely unchanged: no edits to its route, content, layout, styling, footer, or contact behavior.
- Build `/admin` with the supplied starter password, secure session, sign-out, and an in-panel password-change setting.
- Add full Add/Edit/Delete controls for profile/contact/social details, hero/about summaries, credentials/highlights, skills, and projects; support project ordering and private image uploads.
- Add an inbox to view and delete messages already saved in the backend.
- Store edits in Lovable Cloud and prefill the admin tools with the current portfolio data.

## Technical approach

- Validate the encrypted shared-password session in every privileged server function; store changed passwords only as salted hashes.
- Keep uploaded images private and create temporary display links only for the saved portfolio records.
- Keep public content and private settings/messages in separate access-controlled backend tables.
- Add responsive, accessible styling scoped only to `/admin`; record the architecture rules and test session expiry after password changes.

## Important limitation

The existing Home contact form only opens an email and does not save submissions. Because `/` must remain untouched, the admin inbox can manage saved messages but cannot automatically receive new Home-form submissions in this change.