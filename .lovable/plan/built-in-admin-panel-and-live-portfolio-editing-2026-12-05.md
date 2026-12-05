# Built-in admin panel and live portfolio editing

## What will change

- Enable Lovable Cloud for the portfolio database and media storage; prefill it with the current profile, skills, projects, and social links.
- Add `/admin` with a shared-password login, secure session, logout, and a settings form to change the password. No separate admin profile is needed.
- Add editors for profile/hero details, skills, and projects, including reordering and image uploads.
- Save contact-form submissions and add a private inbox where the admin can read and delete them.
- Make the public portfolio read saved content, retain the current one-page anchor navigation, and add a subtle Admin link in the footer.
- Verify the key flows and record the architecture rules in the project notes.

## Technical approach

- Keep public content read-only for visitors; server functions verify the encrypted admin session before changing content, settings, or inbox data.
- Let visitors submit contact messages only; keep message reads and deletes behind the admin session.
- Store only a salted password hash when the admin changes the initial password. Keep the supplied initial password server-side, not in browser code.
- Use a public media bucket for profile and project images; use semantic design tokens for the new page.

## Assumptions

- Use the current portfolio values as the initial content and the shared-password-only login choice currently selected.
- The contact form continues opening a prepared email after it has saved the message.