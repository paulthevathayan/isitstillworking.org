# is it still working?

A small, non-commercial website where people log the things they own (make, model, the year they got it, and whether it still works). Once a year, if they opt in, we ask again. Over time the answers show what really lasts.

Live at **[isitstillworking.org](https://isitstillworking.org)** once the steps below are done.

## How it's built

| Part | What it does | Cost |
| --- | --- | --- |
| [Next.js](https://nextjs.org) | The website itself (pages, forms) | Free |
| [Supabase](https://supabase.com) | The database, plus sign-in by email link | Free tier |
| [Vercel](https://vercel.com) | Hosts the website, rebuilds it on every push to GitHub | Free (Hobby) |
| Namecheap | The domain name | What you paid |
| [Resend](https://resend.com) (optional, recommended) | Sends the sign-in emails reliably | Free tier |

### Where things are

```
app/                    one folder per page
  page.tsx              Home (search, how it works, most logged)
  browse/               All products, filter by category
  p/[slug]/             A product page (totals only, once 5+ owners)
  signin/               Sign in with a code sent by email
  auth/confirm/         Handles a sign-in link, if an email template still has one
  my-stuff/             Your own list (private)
  add/                  Add an item
  item/[id]/            One of your items and its history; /edit to change it
  settings/             Yearly email opt-in, download your list, sign out, delete account
  actions.ts            Everything that saves to the database
components/             Pieces used on several pages (search box, item form, status dot)
lib/                    Supabase connection and shared words/labels
supabase/schema.sql     The database: tables, privacy rules, totals functions
supabase/seed.sql       Starter list of ~100 common products
supabase/reset.sql      Wipes the tables so you can start again (testing only)
proxy.ts                Keeps people signed in
```

### Privacy, enforced by the database

- Each person can only read and change their own items and answers (Supabase Row Level Security).
- Product pages read totals through database functions that return counts only, and only once **5 or more people** own that product (and 5 or more in each age group).
- Notes are private unless the owner ticks "share", and shared notes never show who wrote them. Anyone can press **Report**.
- Every "is it still working?" answer is kept as history and can't be edited or deleted (deleting an item or account removes them).
- The yearly email is off until someone ticks the box themselves. We store when they ticked it and the exact wording.

---

## Setup, step by step

You need accounts on GitHub, Supabase and Vercel. Sign in to Vercel with GitHub, which makes step 3 easier.

### 1. Supabase: create the database

1. In your Supabase project, open **SQL Editor** › **New query**.
2. Paste all of [`supabase/schema.sql`](supabase/schema.sql) and press **Run**. You should see "Success. No rows returned". (Only run this once. To start over while testing, run `reset.sql` first.)
3. If you ran `schema.sql` before 18 December 2026, also run [`supabase/grants.sql`](supabase/grants.sql) once (newer copies of `schema.sql` already include it).
4. **New query** again, paste all of [`supabase/seed.sql`](supabase/seed.sql), press **Run**. Check **Table Editor › products** shows the starter products.

### 2. Supabase: set up sign-in

1. **Authentication › URL Configuration**
   - **Site URL**: `https://isitstillworking.org`
   - **Redirect URLs**: add `https://isitstillworking.org/**`, `http://localhost:3000/**`, and `https://*.vercel.app/**` (that last one is for your Vercel test links).
2. **Authentication › Sign In / Providers › Email**: make sure Email is enabled. You can leave "Confirm email" on.
3. **Sending emails to other people.** Supabase's built-in email only sends to members of your Supabase team, and only a few an hour. That's enough to test with your own address. Before friends sign up, connect Resend (free):
   1. Sign up at [resend.com](https://resend.com), **Domains › Add domain** › `isitstillworking.org`. It shows a few DNS records: add each in Namecheap (**Domain List › Manage › Advanced DNS › Add new record**), then press **Verify** in Resend.
   2. **API Keys › Create API key** (Sending access). Copy it.
   3. In Supabase: **Authentication › Emails › SMTP Settings** › enable custom SMTP:
      - Sender email `hello@isitstillworking.org`, sender name `is it still working?`
      - Host `smtp.resend.com`, port `465`, username `resend`, password = the Resend API key.
   4. **Authentication › Rate Limits**: raise "emails sent per hour" (e.g. 30).

4. **Authentication › Emails › Templates** (after step 3, since Supabase only lets you edit these once custom SMTP is set up). People sign in by typing a code from the email, so the email must show `{{ .Token }}`. In both **Magic Link** and **Confirm signup**, set the subject to `Your sign-in code` and the body to:

   ```html
   <h2>Your sign-in code</h2>
   <p style="font-size:28px;letter-spacing:4px"><b>{{ .Token }}</b></p>
   <p>Type this code on isitstillworking.org to sign in. It works for one hour.</p>
   <p>If you didn't ask for this, you can ignore this email.</p>
   ```

   Without `{{ .Token }}` the email has no code in it and nobody can sign in. The code length (6 by default) is under **Authentication › Sign In / Providers › Email › Email OTP Length**; the sign-in page accepts 6 to 10 digits.

### 3. Vercel: put the site online

1. In Vercel, **Add New… › Project**, pick the `isitstillworking.org` GitHub repository, **Import**.
2. Framework is detected as Next.js. Leave the build settings alone.
3. Open **Environment Variables** and add these two (from Supabase: **Connect** button at the top of the project, or **Project Settings › API Keys**):

   | Name | Value |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Project URL, like `https://abcdefgh.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The **publishable** key (`sb_publishable_…`). On older projects use the **anon public** key. |

   Never put the **secret** / **service_role** key in Vercel or in the code: this site doesn't need it.
4. **Deploy**. After a minute you get a link like `isitstillworking-xyz.vercel.app`. Open it, sign in with your own email, add something.

From now on, every change merged into `main` on GitHub goes live by itself.

### 4. Namecheap: point the domain at Vercel

1. In Vercel: **Project › Settings › Domains › Add** › type `isitstillworking.org`. Choose the option that adds `www.isitstillworking.org` too and redirects one to the other. Vercel then shows the DNS records it wants. Keep that page open.
2. In Namecheap: **Domain List › Manage** next to the domain.
   - On the **Domain** tab, check **Nameservers** says **Namecheap BasicDNS**.
   - Open **Advanced DNS**. Under **Host Records**, delete the parking records Namecheap added (a `CNAME` for `www` pointing at `parkingpage.namecheap.com` and a `URL Redirect Record` for `@`).
   - **Add new record** for each one Vercel showed. Usually:

     | Type | Host | Value |
     | --- | --- | --- |
     | A Record | `@` | `76.76.21.21` |
     | CNAME Record | `www` | `cname.vercel-dns.com` |

     If Vercel shows different values for your project, use Vercel's.
3. Wait. It's often 5–30 minutes, occasionally a few hours. Vercel's Domains page turns green and sets up HTTPS by itself.
4. Back in Supabase › **URL Configuration**, check the Site URL is `https://isitstillworking.org`.

### 5. Working on it on your own computer (optional)

You need [Node.js](https://nodejs.org) 20 or newer.

```bash
git clone https://github.com/paulthevathayan/isitstillworking.org.git
cd isitstillworking.org
npm install
cp .env.example .env.local     # then paste your two Supabase values into .env.local
npm run dev                    # open http://localhost:3000
```

---

## Database updates

When a change needs the database updated, its SQL is in [`supabase/updates/`](supabase/updates). Run each file once in the SQL Editor, oldest first. A fresh setup from `schema.sql` already includes them.

- `2026-12-18-month-bought.sql`: optional month you got it

## Looking after it

- **Reported notes**: Supabase › **Table Editor › note_reports** lists each report with the item id. To hide a note, open **items**, find that id, set `notes_hidden` to `true`. The owner can't undo that.
- **Fix a product name or merge duplicates**: edit it in **Table Editor › products**. To merge two, move the items: in SQL Editor, `update items set product_id = '<keep id>' where product_id = '<duplicate id>';` then delete the duplicate product.
- **Add products**: copy a line in `seed.sql`, change it and run it again (existing products are skipped), or add rows in Table Editor. `aliases` is optional extra search words, like `sage` for Breville machines.
- **Who opted in to the yearly email**: **Table Editor › profiles**, `yearly_email = true`.

## Not built yet

- **The yearly email.** The database is ready for it: `profiles.yearly_email`, `consent_at`, `email_month` and `last_emailed_on`; `check_ins.source = 'email'`; and `checkin_links` for one-tap answer links that expire after 60 days. The next step is a scheduled job (e.g. a Vercel Cron) that sends one email per person through Resend, plus a small "Confirm" page for each link.
- A page for Paul to review reports without opening Supabase.
