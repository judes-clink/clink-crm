# Clink! CRM

Internal CRM for Clink! Pte. Ltd.: warm leads, the BD pipeline, projects and events, and the cLINK library.
Built with Next.js, Supabase and Vercel. The live site will be **crm.clink.asia**.

**Build status:** phase (a) of (h) is done: database, logins, roles, the dashboard and the cLINK library.
Pages marked "soon" in the menu arrive in later phases.

---

## 1. Set up the database (Supabase)

1. Create a Supabase project (region: **Singapore**). Save the database password in your password manager.
2. In Supabase, open **SQL Editor > New query**. Paste in each file below, **in this order**, and click **Run** each time:
   1. `supabase/migrations/0001_core_schema.sql`: creates the tables.
   2. `supabase/migrations/0002_row_level_security.sql`: locks the tables down so only signed-in team members can read them.
   3. `supabase/migrations/0003_reference_data.sql`: adds the team list and the Storage Box links.
3. Optional: run `supabase/seed/sample_data.sql` to add **fake** leads and projects (all named "[Sample] ...") so you can see the dashboard working.
   Run `supabase/seed/delete_sample_data.sql` to remove them all again. It never touches real records.
4. Turn off public sign-up: **Authentication > Sign In / Providers > Email**, then switch off **Allow new users to sign up**.
5. Under **Authentication > URL Configuration**, set **Site URL** to `https://crm.clink.asia` (use `http://localhost:3000` while testing on your computer).
6. Under **Authentication > Emails > Invite user**, change the link in the template to:
   `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=invite`
   Do the same for **Reset password**, but end the link with `type=recovery`.

## 2. Create the first admin

1. In Supabase, go to **Authentication > Users > Invite user** and enter your Clink email address.
2. Open the invite email and pick a password. You can now sign in as a member.
3. Make yourself an admin. In **SQL Editor**, run the query below with your own email address:
   ```sql
   update public.profiles set role = 'admin' where email = 'you@clink.asia';
   ```
4. Invite the rest of the team the same way. They start as members. Repeat step 3 for anyone else who should be an admin.

## 3. Environment variables

The app reads its keys from environment variables. They are never stored in the code.

| Name | Where to find it | Needed from |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase > Project Settings > API: the project URL | phase (a) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | Supabase > Project Settings > API Keys: the publishable (anon) key | phase (a) |
| `SUPABASE_SECRET_KEY` | Supabase secret (service-role) key. **Put it in Vercel only. Never paste it in chat.** | later phases |
| `ANTHROPIC_API_KEY` | Claude Console | phase (e) |
| `TELEGRAM_SHARED_SECRET` | You make this up (a long random string) and give the same value to n8n | phase (h) |
| `STORAGE_BOX_PASSCODE_HASH` | Created for you in phase (g) | phase (g) |

To run the app on your own computer, copy `.env.example` to `.env.local` and fill in the first two values.

## 4. Deploy to Vercel

1. In Vercel, click **Add New > Project** and import this GitHub repository.
2. Before you deploy, open **Environment Variables** and add `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Click **Deploy**.
4. Under **Settings > Domains**, add `crm.clink.asia`. Vercel shows a DNS record. Add that record wherever clink.asia is registered.

Vercel's free Hobby plan is for personal, non-commercial use, so a company tool may need the Pro plan.

## 5. Run it on your own computer (optional)

```bash
npm install      # downloads the libraries the app uses
npm run dev      # starts the app at http://localhost:3000
```

## Who can do what

| | Signed out | Member | Admin |
| --- | --- | --- | --- |
| See any data | no | yes | yes |
| Add and edit leads, contacts, projects, links | no | yes | yes |
| Delete anything | no | no | yes |
| Settings, team list, roles | no | no | yes |
| Storage Box | no | no | yes, plus a passcode |

These rules are enforced inside the database (Row Level Security), not just by hiding buttons.
The script `supabase/tests/rls_check.sql` checks them against a local test database.

## cLINK library

This page holds links only. **Don't store passwords in it.** Use the "Where the login lives" field to point to your password manager, for example "1Password > Clink Shared". The form refuses entries that look like a password.

## For developers

- Database changes go in a new numbered file in `supabase/migrations/`. Never edit a file that has already been run.
- `npm run lint`, `npx tsc --noEmit` and `npm run build` must all pass before each commit.
- Stage colours come from the Okabe-Ito palette, which stays readable with colour blindness. The brand palette is in `app/globals.css`.
