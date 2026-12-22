# Clink! CRM

The Clink team's CRM: events and leads, to-do lists, mega calendar, Telegram tasks and the cLINK library.
The site runs on Vercel and keeps its data in Supabase. Nobody sees anything without signing in.

## Set it up once

### 1. Database (Supabase)

1. Create a project in the **Singapore** region. Keep the database password in your password manager.
2. Open **SQL Editor > New query**, paste in `supabase/migrations/0001_crm.sql` and click **Run**.
3. Under **Authentication > Sign In / Providers**, switch off **Allow new users to sign up**.

### 2. Website (Vercel)

1. Click **Add New > Project** and import this repository.
2. Under **Environment Variables**, add these two values from Supabase (**Project Settings > API Keys**):
   `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
3. Click **Deploy**. To use `crm.clink.asia`, add it under **Settings > Domains** and create the DNS record Vercel shows.

Never add the Supabase *secret* key. This site doesn't need it.

### 3. Give someone access

1. In the SQL Editor, add their email to the team list (lower case):
   `insert into public.allowed_emails (email) values ('name@example.com');`
2. Under **Authentication > Users > Add user > Create new user**, enter the same email and a password, with **Auto Confirm User** on.
   Send them the password through your password manager.

To remove someone, delete their row from `allowed_emails`. They lose access straight away.

## How it works

- `crm/index.html` is the CRM page, the same file as the Claude version. `public/crm-bridge.js` connects it to `/api/docs`, which saves each record in the `crm_docs` table.
- Changes by teammates appear within about 15 seconds. If two people edit the same record at the same moment, the last save wins.
- The database checks every request against the team list (Row Level Security), so hiding a button is never the only protection.
- Don't store passwords in the cLINK library. Note where the login lives instead.
- Don't commit CRM data to this repository.

## For developers

`npm run dev`, `npx tsc --noEmit`, `npx eslint app components lib public` and `npm run build`.
To check the database rules on a local Postgres, run `supabase/tests/local_auth_stub.sql`, the migration, then `supabase/tests/rls_check.sql`.
