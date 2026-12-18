# Connecting Resend to Vercel

This turns on Talkback's two emails:
- **The brief, for you.** Topic, details, the message, any link, the files attached, who sent it, and buttons to reply or WhatsApp them.
- **An auto-reply, for the visitor.** "It's in": the topic they picked, the time it reached you, and a link to your work. It never repeats what they typed, so nobody can use the form to send their words to a stranger's inbox.

Both are designed in the site's black and silver. They're built from tables and inline styles, so they hold up in Gmail, Outlook, Apple Mail and Yahoo, on phones and desktops, with images blocked and in dark mode.

You need about 30 minutes, plus however long DNS takes to update (usually minutes, up to a day or two).

## What a domain changes

| | Without your own domain | With a domain verified in Resend |
|---|---|---|
| Briefs reach you | Yes, if your Resend account uses the same address as `BRIEF_TO` | Yes |
| Auto-reply to the visitor | No: Resend's test sender only delivers to your own account's address | Yes |
| Sender shown | `onboarding@resend.dev` | `Talkback <hello@yourdomain.com>` for you, `Kingsley Nweke <hello@yourdomain.com>` for visitors |

A `*.vercel.app` address can't be verified, because only Vercel controls its DNS. So the auto-reply needs a domain you own.

Once you have one, tell me and I'll switch `site.url` in `content/site.ts` to it. The emails' links and fonts come from that value.

---

## Step 1. Add your domain to Vercel

Skip this if the domain already points at the site.

1. In Vercel, open the project, go to **Settings → Domains**, and add `yourdomain.com` (and `www.yourdomain.com`).
2. Follow Vercel's instructions. The simplest choice is to use Vercel's nameservers: your DNS records then live in Vercel, and step 3 happens there too. Vercel's dashboard has a **Domains** section that lists the domain's **DNS Records**.

## Step 2. Create a Resend account and add the domain

1. Sign up at resend.com with the inbox you want briefs to reach, for example your Gmail. That address can receive test sends before the domain is ready.
2. Go to **Domains → Add domain**.
   - **Name:** use the root domain `yourdomain.com`. That lets the site send from `hello@yourdomain.com`, and lets you send as that address from Gmail later (see "A proper address for you" below). Resend also suggests a subdomain such as `mail.yourdomain.com` to keep sending reputation separate. Either works at a portfolio's volume, but if you use a subdomain, every sender address must be on that subdomain.
   - **Region:** Ireland (`eu-west-1`) is closest to Lagos and London.
3. Resend shows a short list of DNS records: DKIM (a TXT record at `resend._domainkey`), SPF (an MX and a TXT record at `send`), and sometimes a CNAME instead. Keep the page open.

## Step 3. Add the records at your DNS host

If your DNS is on Vercel, start from **Domains → yourdomain.com → DNS Records → Add**. Elsewhere (Namecheap, Cloudflare, GoDaddy), use their DNS page. For each record in Resend:

1. Copy the **Type** (TXT, MX or CNAME).
2. Copy the **Name**. Most hosts add your domain for you, so enter `send`, not `send.yourdomain.com`, and `resend._domainkey`, not `resend._domainkey.yourdomain.com`.
3. Copy the **Value** exactly, with the copy button.
4. For MX, set the **Priority** Resend shows (usually 10). If your host appends the domain to MX values and verification fails, add a trailing dot to the value.

These records sit on `send` and `resend._domainkey`, so they don't touch any mail you receive at the root domain.

## Step 4. Verify, then add DMARC

1. In Resend, click **Verify DNS records**. It usually passes within 15 minutes. If it hasn't after an hour, use **Restart verification**. DNS changes can take up to 72 hours to spread.
2. Once it's verified, add one more TXT record at your DNS host. It tells inboxes what to do with mail that fails the checks, and it helps your emails land in the inbox rather than spam:
   - **Name:** `_dmarc`
   - **Value:** `v=DMARC1; p=none; rua=mailto:you@yourinbox.com`

   Start with `p=none`, which only reports. Once a few weeks of reports look clean, you can tighten it to `p=quarantine`.

## Step 5. Give Vercel the API key

Pick one of the two options.

**Option A: Resend's Vercel integration (simplest).**
1. Open **vercel.com/marketplace/resend** and click **Install**.
2. Choose this project.
3. It adds `RESEND_API_KEY` to the project's environment variables for you.

**Option B: by hand.**
1. In Resend, go to **API Keys → Create API key**. Set the permission to **Sending access**, limit it to your domain, and copy the key (it starts with `re_`).
2. In Vercel, open **Project → Settings → Environment Variables** and add `RESEND_API_KEY` with the key as its value. Tick **Production**, and **Preview** if you want test sends from preview deployments.

Never paste the key into the code or a commit.

## Step 6. The other settings

In the same Environment Variables page, add:

| Name | Value | Notes |
|---|---|---|
| `BRIEF_FROM` | `hello@yourdomain.com` | Any address on the verified domain; it doesn't need a mailbox. The display names ("Talkback" on yours, "Kingsley Nweke" on the auto-reply) are added in code. |
| `BRIEF_TO` | your inbox, e.g. your Gmail | Where briefs arrive, and where a visitor's reply to the auto-reply goes. Defaults to the email in `content/site.ts`. |
| `BRIEF_AUTOREPLY` | `off` | Optional. Only set it if you want the auto-reply off. |

## Step 7. Redeploy

Environment variables apply to new deployments only. Go to **Deployments**, open the latest one, choose **⋯ → Redeploy**, or push a commit.

## Step 8. Test it

1. On your phone, open `/contact/brief` and send a short brief from a different address than `BRIEF_TO`, for example a second Gmail.
2. Check that both emails arrive. Your copy should come from "Talkback", the visitor's from "Kingsley Nweke".
3. Reply to the auto-reply from the visitor's inbox, and check that the reply lands in `BRIEF_TO`.
4. In Resend, **Emails** shows each send and whether it was delivered, bounced or marked as spam.
5. If either lands in spam, check that DKIM, SPF and DMARC all show as verified, and send a few more. New domains build trust over the first days.

The form limits each visitor to 5 sends per 10 minutes, and each address to one auto-reply per 30 minutes.

---

## A proper address for you (optional)

At this point, briefs reach your Gmail and replies go back from it. To write from and receive at `hello@yourdomain.com` without paying for a mailbox:

1. **Receive.** Forward `hello@yourdomain.com` to your Gmail. Use **Cloudflare Email Routing** (free, if your DNS is on Cloudflare) or **ImprovMX** (has a free plan). Either adds MX records at the root domain. They don't clash with Resend's records, which sit on `send`.
2. **Send as it from Gmail.**
   1. In Gmail, go to **Settings → Accounts and Import → Send mail as → Add another email address**, enter `hello@yourdomain.com`,.
   2. Use these SMTP settings:
      - **Server:** `smtp.resend.com`
      - **Port:** 465 (SSL)
      - **Username:** `resend`
      - **Password:** a Resend API key with sending access
   3. Gmail emails a confirmation code to `hello@`, which forwards to you.
   4. Choose to reply from the same address a message was sent to.

   This only works if the root domain is the one verified in Resend (step 2).

If you'd rather have a real mailbox, Zoho Mail's free plan (as on the Imago site) or Google Workspace both work. Follow their DNS steps, and keep Resend's records as they are.
